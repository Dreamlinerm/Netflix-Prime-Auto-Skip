package dev.krebber.streamingenhanced

import android.app.PendingIntent
import android.content.ActivityNotFoundException
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.content.pm.PackageInstaller
import android.os.Build
import android.os.Handler
import android.os.Looper
import android.util.Log
import android.widget.Toast
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import androidx.core.content.IntentCompat
import org.json.JSONArray
import org.json.JSONObject
import java.io.IOException
import java.net.HttpURLConnection
import java.net.URL
import java.security.MessageDigest
import java.util.concurrent.Executors

/** A release of the app on GitHub, tagged android-v<version>. */
data class AppRelease(val version: String, val apkUrl: String, val sha256: String?)

/**
 * Updates for sideloaded installs. Reads the GitHub releases tagged android-v<version>
 * at most once an hour when the app resumes (or on request), downloads the APK of a newer one when the user asks,
 * checks its SHA-256 from GitHub and hands it to the package installer. Android installs
 * it only when it is signed with the same key as the installed app. Before Android 12 the user
 * confirms each update; from Android 12 it installs without asking (see [downloadAndInstall]).
 */
object AppUpdater {
    sealed interface State {
        data object UpToDate : State
        data class Available(val release: AppRelease) : State
        data class Downloading(val release: AppRelease, val percent: Int) : State

        /** Committed to the installer session [sessionId]; [confirm] is the installer's confirmation, once it asks. */
        data class Installing(val release: AppRelease, val sessionId: Int, val confirm: Intent? = null) : State
        data class Failed(val release: AppRelease, val message: String) : State
    }

    private var current: State by mutableStateOf(State.UpToDate)

    /** Read by Compose on the home screen; views follow it with [addListener]. */
    var state: State
        get() = current
        private set(value) {
            current = value
            listeners.toList().forEach { it(value) }
        }

    private val listeners = mutableSetOf<(State) -> Unit>()

    /** Calls [listener] on the main thread whenever [state] changes. */
    fun addListener(listener: (State) -> Unit) {
        listeners += listener
    }

    fun removeListener(listener: (State) -> Unit) {
        listeners -= listener
    }

    /**
     * Whether to point out [release] on a streaming site: once a day at most, so it does not
     * nag while the user keeps returning to the site. Counts as shown when it returns true.
     */
    fun takeSiteHint(context: Context, release: AppRelease): Boolean {
        val prefs = context.getSharedPreferences("updater", Context.MODE_PRIVATE)
        val now = System.currentTimeMillis()
        if (prefs.getString("hintVersion", null) == release.version &&
            now - prefs.getLong("hintTime", 0) < HINT_INTERVAL_MS
        ) {
            return false
        }
        prefs.edit().putString("hintVersion", release.version).putLong("hintTime", now).apply()
        return true
    }

    private const val TAG = "AppUpdater"
    private const val TAG_PREFIX = "android-v"
    private const val TIMEOUT_MS = 30_000
    private const val CHECK_INTERVAL_MS = 60 * 60 * 1000L
    private const val HINT_INTERVAL_MS = 24 * 60 * 60 * 1000L

    /** Tags to try when the newest ones have no release (yet). */
    private const val MAX_TAGS = 3

    /** Hosts of GitHub's API and release downloads, including the redirects to its storage. */
    private val allowedHosts = setOf(
        "api.github.com",
        "github.com",
        "objects.githubusercontent.com",
        "release-assets.githubusercontent.com",
    )

    private val executor = Executors.newSingleThreadExecutor()
    private val main = Handler(Looper.getMainLooper())
    private var checking = false

    /**
     * Called when the app resumes: notices installations that ended without a result
     * (the installer's confirmation can be blocked while the app is in the background)
     * and looks for a newer release when the last check is an hour old.
     */
    fun onResume(context: Context) {
        (state as? State.Installing)?.let { installing ->
            if (context.packageManager.packageInstaller.getSessionInfo(installing.sessionId) == null) {
                state = State.Available(installing.release)
            }
        }
        val prefs = context.getSharedPreferences("updater", Context.MODE_PRIVATE)
        if (System.currentTimeMillis() - prefs.getLong("lastCheck", 0) < CHECK_INTERVAL_MS) return
        startCheck(context, manual = false)
    }

    /** Looks for a newer release now, as requested in the settings. */
    fun checkNow(context: Context) = startCheck(context, manual = true)

    private fun startCheck(context: Context, manual: Boolean) {
        if (!BuildConfig.UPDATE_CHECKS || checking || state is State.Downloading || state is State.Installing) return
        checking = true
        val appContext = context.applicationContext
        executor.execute {
            val result = runCatching { newestRelease() }
            result.exceptionOrNull()?.let { Log.w(TAG, "Update check failed", it) }
            main.post {
                checking = false
                val release = result.getOrNull()
                val newer = release != null && isNewer(release.version, BuildConfig.VERSION_NAME)
                if (result.isSuccess) {
                    appContext.getSharedPreferences("updater", Context.MODE_PRIVATE).edit()
                        .putLong("lastCheck", System.currentTimeMillis()).apply()
                }
                if (release != null && newer) offer(release)
                if (manual) {
                    val text = when {
                        result.isFailure -> appContext.getString(R.string.update_check_failed)
                        release != null && newer -> appContext.getString(R.string.update_available, release.version)
                        else -> appContext.getString(R.string.update_up_to_date)
                    }
                    Toast.makeText(appContext, text, Toast.LENGTH_LONG).show()
                }
            }
        }
    }

    /** Offers [release], unless an update is running. A failed one stays, so its error stays visible, until a newer release replaces it. */
    private fun offer(release: AppRelease) {
        when (val current = state) {
            is State.Downloading, is State.Installing -> Unit
            is State.Failed -> if (isNewer(release.version, current.release.version)) state = State.Available(release)
            else -> state = State.Available(release)
        }
    }

    /** Downloads [release] and starts the installation. */
    fun install(context: Context, release: AppRelease) {
        if (state is State.Downloading || state is State.Installing) return
        val appContext = context.applicationContext
        state = State.Downloading(release, 0)
        executor.execute {
            try {
                val sessionId = downloadAndInstall(appContext, release) { percent ->
                    main.post { if (state is State.Downloading) state = State.Downloading(release, percent) }
                }
                // Unless InstallResultReceiver already had a result for the session.
                main.post { if (state is State.Downloading) state = State.Installing(release, sessionId) }
            } catch (e: Exception) {
                main.post { fail(release, e) }
            }
        }
    }

    /** Opens the installer's confirmation again, when it did not show or was left. */
    fun confirm(context: Context) {
        val installing = state as? State.Installing ?: return
        val confirm = installing.confirm ?: return
        try {
            context.startActivity(confirm)
        } catch (e: ActivityNotFoundException) {
            fail(installing.release, e)
        }
    }

    private fun fail(release: AppRelease, error: Exception) {
        Log.w(TAG, "Update to ${release.version} failed", error)
        state = State.Failed(release, error.message ?: error.javaClass.simpleName)
    }

    /** Called by [InstallResultReceiver] when the installer asks the user to confirm. */
    internal fun confirmationNeeded(context: Context, sessionId: Int, confirm: Intent) {
        val installing = state as? State.Installing
        // The broadcast can come before the main thread marks the session as installing.
        val release = installing?.release ?: (state as? State.Downloading)?.release ?: return
        state = State.Installing(release, sessionId, confirm)
        // Android blocks this while the app is in the background; then the button opens it later.
        runCatching { context.startActivity(confirm) }.onFailure { Log.w(TAG, "Could not open the confirmation", it) }
    }

    /** Called by [InstallResultReceiver] when the installation did not go through. */
    internal fun installFailed(message: String) {
        val release = when (val current = state) {
            is State.Installing -> current.release
            is State.Downloading -> current.release
            else -> return
        }
        state = State.Failed(release, message)
    }

    internal fun installCancelled() {
        when (val current = state) {
            is State.Installing -> state = State.Available(current.release)
            is State.Downloading -> state = State.Available(current.release)
            else -> Unit
        }
    }

    /**
     * The newest release with an APK. Reads the android-v… tags first (about 1 KB, where the list
     * of releases is about 300 KB, mostly extension releases), then the release of the newest.
     * A tag can come before its release, while the release workflow runs or when it failed:
     * then the next tag counts.
     */
    private fun newestRelease(): AppRelease? {
        val refs = JSONArray(fetchText("${BuildConfig.UPDATE_API_URL}/git/matching-refs/tags/$TAG_PREFIX"))
        val versions = (0 until refs.length())
            .map { refs.getJSONObject(it).optString("ref").removePrefix("refs/tags/$TAG_PREFIX") }
            .filter { versionParts(it) != null }
            .sortedWith { a, b -> compareVersions(b, a) }
        for (version in versions.take(MAX_TAGS)) {
            val release = try {
                JSONObject(fetchText("${BuildConfig.UPDATE_API_URL}/releases/tags/$TAG_PREFIX$version"))
            } catch (e: HttpException) {
                if (e.code == HttpURLConnection.HTTP_NOT_FOUND) continue else throw e
            }
            appRelease(release)?.let { return it }
        }
        return null
    }

    /** The release with its APK, unless it is a draft or prerelease or has no APK. */
    private fun appRelease(release: JSONObject): AppRelease? {
        if (release.optBoolean("draft") || release.optBoolean("prerelease")) return null
        val version = release.optString("tag_name").removePrefix(TAG_PREFIX).takeIf { versionParts(it) != null } ?: return null
        val assets = release.optJSONArray("assets") ?: return null
        val apk = (0 until assets.length()).map { assets.getJSONObject(it) }
            .firstOrNull { it.optString("name").endsWith(".apk") } ?: return null
        return AppRelease(
            version = version,
            apkUrl = apk.getString("browser_download_url"),
            sha256 = apk.optString("digest").takeIf { it.startsWith("sha256:") }?.removePrefix("sha256:"),
        )
    }

    /**
     * Streams the APK of [release] into a new installer session while hashing it, and commits
     * the session when the hash matches the release. Returns the session's id.
     */
    private fun downloadAndInstall(context: Context, release: AppRelease, onProgress: (Int) -> Unit): Int {
        val installer = context.packageManager.packageInstaller
        // Sessions of earlier attempts that ended with the app, e.g. when it was closed while downloading.
        installer.mySessions.forEach { runCatching { installer.abandonSession(it.sessionId) } }

        val params = PackageInstaller.SessionParams(PackageInstaller.SessionParams.MODE_FULL_INSTALL).apply {
            setAppPackageName(context.packageName)
            // Needs UPDATE_PACKAGES_WITHOUT_USER_ACTION. Android still asks once to allow installing from this app.
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
                setRequireUserAction(PackageInstaller.SessionParams.USER_ACTION_NOT_REQUIRED)
            }
        }
        val sessionId = installer.createSession(params)
        try {
            installer.openSession(sessionId).use { session ->
                val connection = open(release.apkUrl)
                val total = connection.contentLengthLong
                val digest = MessageDigest.getInstance("SHA-256")
                connection.inputStream.use { input ->
                    session.openWrite("update.apk", 0, total).use { output ->
                        val buffer = ByteArray(64 * 1024)
                        var done = 0L
                        var lastPercent = -1
                        while (true) {
                            val read = input.read(buffer)
                            if (read < 0) break
                            output.write(buffer, 0, read)
                            digest.update(buffer, 0, read)
                            done += read
                            val percent = if (total > 0) (done * 100 / total).toInt() else 0
                            if (percent != lastPercent) {
                                lastPercent = percent
                                onProgress(percent)
                            }
                        }
                        session.fsync(output)
                    }
                }
                val actual = digest.digest().joinToString("") { "%02x".format(it) }
                if (release.sha256 == null) {
                    // GitHub lists digests for assets uploaded since mid-2025; Android still checks the signature.
                    Log.w(TAG, "No SHA-256 listed for ${release.apkUrl}, relying on the signature check")
                } else if (!release.sha256.equals(actual, ignoreCase = true)) {
                    throw SecurityException("The download does not match the release (SHA-256)")
                }
                // Mutable: the installer adds the result to the intent.
                val callback = PendingIntent.getBroadcast(
                    context,
                    sessionId,
                    Intent(context, InstallResultReceiver::class.java),
                    PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_MUTABLE,
                )
                session.commit(callback.intentSender)
            }
            return sessionId
        } catch (e: Exception) {
            runCatching { installer.abandonSession(sessionId) }
            throw e
        }
    }

    private class HttpException(val code: Int, host: String) : IOException("HTTP $code from $host")

    private fun fetchText(url: String): String {
        val connection = open(url)
        try {
            return connection.inputStream.bufferedReader().use { it.readText() }
        } finally {
            connection.disconnect()
        }
    }

    /** Opens [url], following redirects only to [allowedHosts] over https. */
    private fun open(url: String): HttpURLConnection {
        var current = URL(url)
        repeat(5) {
            if (!isAllowed(current)) throw SecurityException("Not an allowed update address: ${current.host}")
            val connection = current.openConnection() as HttpURLConnection
            connection.instanceFollowRedirects = false
            connection.connectTimeout = TIMEOUT_MS
            connection.readTimeout = TIMEOUT_MS
            connection.setRequestProperty("Accept", "application/vnd.github+json, application/octet-stream")
            connection.setRequestProperty("User-Agent", "StreamingEnhanced-Android/${BuildConfig.VERSION_NAME}")
            when (val code = connection.responseCode) {
                in 200..299 -> return connection
                in 300..399 -> {
                    val location = connection.getHeaderField("Location")
                    connection.disconnect()
                    current = URL(current, location ?: throw IOException("Redirect without a location"))
                }
                else -> {
                    connection.disconnect()
                    throw HttpException(code, current.host)
                }
            }
        }
        throw IOException("Too many redirects")
    }

    // Debug builds may test with a local server (-PupdateApiUrl), see android-app/README.md.
    private fun isAllowed(url: URL) =
        (url.protocol == "https" && url.host in allowedHosts) || (BuildConfig.DEBUG && url.host == "10.0.2.2")

    private fun versionParts(version: String): List<Int>? =
        version.split(".").map { it.toIntOrNull() ?: return null }.takeIf { it.size == 3 }

    private fun compareVersions(a: String, b: String): Int {
        val x = versionParts(a) ?: return -1
        val y = versionParts(b) ?: return 1
        return x.zip(y).map { (i, j) -> i.compareTo(j) }.firstOrNull { it != 0 } ?: 0
    }

    fun isNewer(version: String, than: String) = compareVersions(version, than) > 0
}

/** Receives the result of an installation started by [AppUpdater]. */
class InstallResultReceiver : BroadcastReceiver() {
    override fun onReceive(context: Context, intent: Intent) {
        val sessionId = intent.getIntExtra(PackageInstaller.EXTRA_SESSION_ID, -1)
        when (intent.getIntExtra(PackageInstaller.EXTRA_STATUS, PackageInstaller.STATUS_FAILURE)) {
            PackageInstaller.STATUS_PENDING_USER_ACTION -> {
                // The installer's confirmation, which also asks to allow this source the first time.
                val confirm = IntentCompat.getParcelableExtra(intent, Intent.EXTRA_INTENT, Intent::class.java)
                confirm?.let { AppUpdater.confirmationNeeded(context, sessionId, it.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)) }
            }
            // Android stops the app to replace it. It cannot open the new version itself:
            // Android blocks activity starts from MY_PACKAGE_REPLACED.
            PackageInstaller.STATUS_SUCCESS -> Unit
            PackageInstaller.STATUS_FAILURE_ABORTED -> AppUpdater.installCancelled()
            else -> {
                val message = intent.getStringExtra(PackageInstaller.EXTRA_STATUS_MESSAGE) ?: "Installation failed"
                AppUpdater.installFailed(message)
                Toast.makeText(context, message, Toast.LENGTH_LONG).show()
            }
        }
    }
}

