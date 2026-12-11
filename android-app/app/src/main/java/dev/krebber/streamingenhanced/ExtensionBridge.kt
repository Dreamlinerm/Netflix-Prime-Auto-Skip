package dev.krebber.streamingenhanced

import android.net.Uri
import android.os.Handler
import android.os.Looper
import android.util.Log
import android.webkit.WebView
import androidx.webkit.JavaScriptReplyProxy
import androidx.webkit.WebMessageCompat
import androidx.webkit.WebViewCompat
import java.net.HttpURLConnection
import java.net.URL
import java.util.concurrent.Executors
import org.json.JSONArray
import org.json.JSONObject
import org.json.JSONTokener

/**
 * Answers the content scripts' calls (src/android/native-bridge.ts): extension storage and the
 * background script's handlers. Registered only for the streaming services' origins.
 */
class ExtensionBridge(private val storage: ExtensionStorage) : WebViewCompat.WebMessageListener {
    private val executor = Executors.newSingleThreadExecutor()
    private val mainHandler = Handler(Looper.getMainLooper())

    /** Number of segments the scripts skipped in this session (the extension's badge). */
    var skippedSegments = 0
        private set

    override fun onPostMessage(
        view: WebView,
        message: WebMessageCompat,
        sourceOrigin: Uri,
        isMainFrame: Boolean,
        replyProxy: JavaScriptReplyProxy,
    ) {
        val request = runCatching { JSONObject(message.data ?: return) }.getOrNull() ?: return
        val id = request.optInt("id")
        val params = request.optJSONObject("params") ?: JSONObject()

        fun reply(result: Any?, error: String? = null) {
            val response = JSONObject().put("id", id)
            if (error != null) response.put("error", error) else response.put("result", result ?: JSONObject.NULL)
            replyProxy.postMessage(response.toString())
        }

        try {
            when (val method = request.optString("method")) {
                "storage.get" -> reply(storage.get(params.getString("area"), params.optJSONArray("keys")?.toStringList()))
                "storage.set" -> reply(storage.set(params.getString("area"), params.getJSONObject("items")))
                "storage.remove" -> reply(storage.remove(params.getString("area"), params.getJSONArray("keys").toStringList()))
                "increaseBadge" -> {
                    skippedSegments++
                    reply(null)
                }
                "fetch" -> executor.execute {
                    // Like the background script, failures are returned as { error } results.
                    val result = runCatching { fetchJson(params.getString("url"), params.optString("type")) }
                        .getOrElse { JSONObject().put("error", it.message ?: it.toString()) }
                    mainHandler.post { reply(result) }
                }
                else -> reply(null, "Unknown method: $method")
            }
        } catch (e: Exception) {
            Log.w(TAG, "Request from $sourceOrigin failed", e)
            reply(null, e.message ?: e.toString())
        }
    }

    /** The background script's "fetch": only the rating and anime APIs, with their credentials. */
    private fun fetchJson(url: String, type: String): Any {
        val headers = when {
            type == "tmdb" && url.startsWith("https://api.themoviedb.org/") ->
                mapOf("Authorization" to "Bearer ${BuildConfig.TMDB_TOKEN}")
            type == "mal" && url.startsWith("https://api.myanimelist.net/") ->
                mapOf("X-MAL-CLIENT-ID" to BuildConfig.MAL_CLIENT_ID)
            else -> throw IllegalArgumentException("Fetch not allowed: $type $url")
        }
        val connection = URL(url).openConnection() as HttpURLConnection
        try {
            connection.connectTimeout = 15_000
            connection.readTimeout = 15_000
            connection.setRequestProperty("Accept", "application/json")
            headers.forEach { (name, value) -> connection.setRequestProperty(name, value) }
            val stream = if (connection.responseCode < 400) connection.inputStream else connection.errorStream
            val body = stream?.bufferedReader()?.use { it.readText() } ?: ""
            return JSONTokener(body).nextValue()
        } finally {
            connection.disconnect()
        }
    }

    private fun JSONArray.toStringList(): List<String> = List(length()) { getString(it) }

    companion object {
        const val JS_OBJECT_NAME = "seNative"
        private const val TAG = "ExtensionBridge"
    }
}
