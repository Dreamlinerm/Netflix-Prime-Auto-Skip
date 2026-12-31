package dev.krebber.streamingenhanced

import android.graphics.Color
import android.graphics.Typeface
import android.media.MediaCodecList
import android.media.MediaDrm
import android.os.Build
import android.util.TypedValue
import android.view.Gravity
import android.view.ViewGroup
import android.webkit.WebSettings
import android.webkit.WebView
import android.widget.FrameLayout
import android.widget.TextView
import androidx.webkit.WebViewCompat
import java.util.UUID
import kotlin.concurrent.thread
import org.json.JSONTokener

/**
 * Shows details of the device and the playing video over the site, for reports of playback
 * problems (a photo of the TV is enough). Off by default, see [ExtensionStorage.diagnostics].
 * The page's part comes from src/android/diagnostics.ts. A native view, so it is also visible
 * when the page itself is not drawn correctly.
 */
class PlaybackDiagnostics(private val root: FrameLayout, private val webView: () -> WebView) {
    private var overlay: TextView? = null
    private var device = ""
    private val update = object : Runnable {
        override fun run() {
            val target = webView()
            target.evaluateJavascript("window.__seDiagnostics ? window.__seDiagnostics() : null") { result ->
                val page = runCatching { JSONTokener(result).nextValue() as? String }.getOrNull()
                overlay?.text = listOf(
                    device,
                    // Only known once the view is in the window.
                    "Hardware accelerated: ${if (target.isHardwareAccelerated) "yes" else "no"}",
                    page ?: "Page: no data",
                ).joinToString("\n")
            }
            root.postDelayed(this, INTERVAL_MS)
        }
    }

    fun start() {
        if (overlay != null) return
        val dp = root.resources.displayMetrics.density
        val view = TextView(root.context).apply {
            setTextColor(Color.WHITE)
            setTextSize(TypedValue.COMPLEX_UNIT_SP, 11f)
            typeface = Typeface.MONOSPACE
            setBackgroundColor(0xCC000000.toInt())
            setPadding((10 * dp).toInt(), (8 * dp).toInt(), (10 * dp).toInt(), (8 * dp).toInt())
            maxWidth = (640 * dp).toInt()
            isFocusable = false
        }
        // Inside the TV's safe area.
        root.addView(
            view,
            FrameLayout.LayoutParams(ViewGroup.LayoutParams.WRAP_CONTENT, ViewGroup.LayoutParams.WRAP_CONTENT, Gravity.TOP or Gravity.START)
                .apply { setMargins((48 * dp).toInt(), (27 * dp).toInt(), 0, 0) },
        )
        overlay = view
        if (device.isEmpty()) loadDeviceInfo()
        update.run()
    }

    fun stop() {
        root.removeCallbacks(update)
        overlay?.let { root.removeView(it) }
        overlay = null
    }

    /** Above the player, which is added on top of everything when it goes fullscreen. */
    fun bringToFront() {
        overlay?.bringToFront()
    }

    /** Asking for codecs and DRM can take a moment on slow devices. */
    private fun loadDeviceInfo() {
        val webViewPackage = WebViewCompat.getCurrentWebViewPackage(root.context)
        // The app sends a desktop user agent instead; this one tells the real Chromium version.
        val originalUserAgent = WebSettings.getDefaultUserAgent(root.context)
        thread {
            val text = listOf(
                "App ${BuildConfig.VERSION_NAME}, ${Build.MANUFACTURER} ${Build.MODEL}, " +
                    "Android ${Build.VERSION.RELEASE} (${Build.DISPLAY})",
                "WebView: ${webViewPackage?.packageName} ${webViewPackage?.versionName}",
                "Original UA: $originalUserAgent",
                "Device Widevine: ${widevineLevel()}",
                "Decoders: ${decoders()}",
            ).joinToString("\n")
            root.post { device = text }
        }
    }

    private fun widevineLevel(): String = runCatching {
        val drm = MediaDrm(WIDEVINE)
        try {
            drm.getPropertyString("securityLevel")
        } finally {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.P) {
                drm.close()
            } else {
                @Suppress("DEPRECATION")
                drm.release()
            }
        }
    }.getOrElse { "unavailable (${it.javaClass.simpleName})" }

    /** The device's preferred decoder for each video format. */
    private fun decoders(): String = runCatching {
        val infos = MediaCodecList(MediaCodecList.REGULAR_CODECS).codecInfos.filter { !it.isEncoder }
        listOf("video/avc", "video/hevc").joinToString(", ") { type ->
            infos.firstOrNull { info -> info.supportedTypes.any { it.equals(type, ignoreCase = true) } }?.name ?: "no $type"
        }
    }.getOrElse { "unavailable (${it.javaClass.simpleName})" }

    companion object {
        const val SCRIPT = "diagnostics.js"
        private const val INTERVAL_MS = 1_000L
        private val WIDEVINE = UUID.fromString("edef8ba9-79d6-4ace-a3c8-27dcd51d21ed")
    }
}
