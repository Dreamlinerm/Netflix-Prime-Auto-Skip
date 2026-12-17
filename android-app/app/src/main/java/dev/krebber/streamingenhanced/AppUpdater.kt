package dev.krebber.streamingenhanced

import android.app.PendingIntent
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.content.pm.PackageInstaller
import android.os.Handler
import android.os.Looper
import android.util.Log
import android.widget.Toast
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import androidx.core.content.IntentCompat
import org.json.JSONArray
import java.io.File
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
 * it only when it is signed with the same key as the installed app, after the user confirms.
 */
object AppUpdater {
    sealed interface State {
        data object UpToDate : State
        data class Available(val release: AppRelease) : State
        data class Downloading(val release: AppRelease, val percent: Int) : State
        data class Installing(val release: AppRelease) : State
        data class Failed(val release: AppRelease, val message: String) : State
    }

    var state: State by mutableStateOf(State.UpToDate)
        private set

    private const val TAG = "AppUpdater"
    private const val TAG_PREFIX = "android-v"
    private const val TIMEOUT_MS = 30_000
    private const val CHECK_INTERVAL_MS = 60 * 60 * 1000L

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

    /** Looks for a newer release when the last check is an hour old. Called when the app resumes. */
    fun checkIfDue(context: Context) {
        val prefs = context.getSharedPreferences("updater", Context.MODE_PRIVATE)
        if (System.currentTimeMillis() - prefs.getLong("lastCheck", 0) < CHECK_INTERVAL_MS) return
        check(context, manual = false)
    }

    /** Looks for a newer release now, as requested in the settings. */
    fun checkNow(context: Context) = check(context, manual = true)

    private fun check(context: Context, manual: Boolean) {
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
                if (release != null && newer && state !is State.Failed) state = State.Available(release)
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

    /** Downloads [release] and starts the installation, which the user confirms. */
    fun install(context: Context, release: AppRelease) {
        if (state is State.Downloading || state is State.Installing) return
        val appContext = context.applicationContext
        state = State.Downloading(release, 0)
        executor.execute {
            try {
                val apk = File(appContext.cacheDir, "update.apk")
                download(release, apk) { percent -> main.post { state = State.Downloading(release, percent) } }
                main.post {
                    try {
                        state = State.Installing(release)
                        startInstall(appContext, apk)
                    } catch (e: Exception) {
                        fail(release, e)
                    }
                }
            } catch (e: Exception) {
                main.post { fail(release, e) }
            }
        }
    }

    private fun fail(release: AppRelease, error: Exception) {
        Log.w(TAG, "Update to ${release.version} failed", error)
        state = State.Failed(release, error.message ?: error.javaClass.simpleName)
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
        (state as? State.Installing)?.let { state = State.Available(it.release) }
    }

    /** The newest release with an APK, from the GitHub API's list of releases. */
    private fun newestRelease(): AppRelease? {
        val releases = JSONArray(fetch(BuildConfig.UPDATE_FEED_URL).bufferedReader().use { it.readText() })
        return (0 until releases.length())
            .map { releases.getJSONObject(it) }
            .filter { !it.optBoolean("draft") && !it.optBoolean("prerelease") }
            .filter { it.optString("tag_name").startsWith(TAG_PREFIX) }
            .mapNotNull { release ->
                val assets = release.optJSONArray("assets") ?: return@mapNotNull null
                val apk = (0 until assets.length()).map { assets.getJSONObject(it) }
                    .firstOrNull { it.optString("name").endsWith(".apk") } ?: return@mapNotNull null
                AppRelease(
                    version = release.getString("tag_name").removePrefix(TAG_PREFIX),
                    apkUrl = apk.getString("browser_download_url"),
                    sha256 = apk.optString("digest").takeIf { it.startsWith("sha256:") }?.removePrefix("sha256:"),
                )
            }
            .filter { versionParts(it.version) != null }
            .maxWithOrNull { a, b -> compareVersions(a.version, b.version) }
    }

    private fun download(release: AppRelease, target: File, onProgress: (Int) -> Unit) {
        val connection = open(release.apkUrl)
        val total = connection.contentLengthLong
        val digest = MessageDigest.getInstance("SHA-256")
        connection.inputStream.use { input ->
            target.outputStream().use { output ->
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
            }
        }
        val actual = digest.digest().joinToString("") { "%02x".format(it) }
        if (release.sha256 != null && !release.sha256.equals(actual, ignoreCase = true)) {
            target.delete()
            throw SecurityException("The download does not match the release (SHA-256)")
        }
    }

    private fun startInstall(context: Context, apk: File) {
        val installer = context.packageManager.packageInstaller
        val params = PackageInstaller.SessionParams(PackageInstaller.SessionParams.MODE_FULL_INSTALL)
            .apply { setAppPackageName(context.packageName) }
        val sessionId = installer.createSession(params)
        installer.openSession(sessionId).use { session ->
            session.openWrite("update.apk", 0, apk.length()).use { output ->
                apk.inputStream().use { it.copyTo(output) }
                session.fsync(output)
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
        apk.delete()
    }

    private fun fetch(url: String) = open(url).inputStream

    /** Opens [url], following redirects only to [allowedHosts] over https. */
    private fun open(url: String): HttpURLConnection {
        var current = URL(url)
        repeat(5) {
            check(isAllowed(current)) { "Not an allowed update address: ${current.host}" }
            val connection = current.openConnection() as HttpURLConnection
            connection.instanceFollowRedirects = false
            connection.connectTimeout = TIMEOUT_MS
            connection.readTimeout = TIMEOUT_MS
            connection.setRequestProperty("Accept", "application/vnd.github+json, application/octet-stream")
            connection.setRequestProperty("User-Agent", "StreamingEnhanced-Android/${BuildConfig.VERSION_NAME}")
            when (val code = connection.responseCode) {
                in 200..299 -> return connection
                in 300..399 -> {
                    current = URL(current, connection.getHeaderField("Location") ?: error("Redirect without a location"))
                    connection.disconnect()
                }
                else -> {
                    connection.disconnect()
                    error("HTTP $code from ${current.host}")
                }
            }
        }
        error("Too many redirects")
    }

    // Debug builds may test with a local server (-PupdateFeedUrl), see android-app/README.md.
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
        when (intent.getIntExtra(PackageInstaller.EXTRA_STATUS, PackageInstaller.STATUS_FAILURE)) {
            PackageInstaller.STATUS_PENDING_USER_ACTION -> {
                // The installer's confirmation, which also asks to allow this source the first time.
                val confirm = IntentCompat.getParcelableExtra(intent, Intent.EXTRA_INTENT, Intent::class.java)
                confirm?.let { context.startActivity(it.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)) }
            }
            PackageInstaller.STATUS_SUCCESS -> Unit // The app restarts as the new version.
            PackageInstaller.STATUS_FAILURE_ABORTED -> AppUpdater.installCancelled()
            else -> {
                val message = intent.getStringExtra(PackageInstaller.EXTRA_STATUS_MESSAGE) ?: "Installation failed"
                AppUpdater.installFailed(message)
                Toast.makeText(context, message, Toast.LENGTH_LONG).show()
            }
        }
    }
}
