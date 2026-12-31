package dev.krebber.streamingenhanced

import android.annotation.SuppressLint
import android.content.Context
import android.content.Intent
import android.graphics.Color
import android.graphics.drawable.GradientDrawable
import android.os.Bundle
import android.util.Log
import android.util.TypedValue
import android.view.Gravity
import android.view.KeyEvent
import android.view.View
import android.view.ViewGroup
import android.webkit.CookieManager
import android.webkit.PermissionRequest
import android.webkit.RenderProcessGoneDetail
import android.webkit.WebChromeClient
import android.net.http.SslError
import android.webkit.SslErrorHandler
import android.webkit.WebResourceError
import android.webkit.WebResourceRequest
import android.webkit.WebResourceResponse
import android.webkit.WebSettings
import android.webkit.WebView
import android.webkit.WebViewClient
import android.widget.FrameLayout
import android.widget.TextView
import androidx.activity.ComponentActivity
import androidx.activity.OnBackPressedCallback
import androidx.core.view.WindowCompat
import androidx.core.view.WindowInsetsCompat
import androidx.core.view.WindowInsetsControllerCompat
import androidx.webkit.ScriptHandler
import androidx.webkit.WebViewCompat
import androidx.webkit.WebViewFeature

/** Shows one streaming site in a WebView with the extension's content scripts. */
class BrowserActivity : ComponentActivity() {
    private lateinit var storage: ExtensionStorage
    private lateinit var bridge: ExtensionBridge
    private lateinit var service: StreamingService
    private lateinit var root: FrameLayout
    private lateinit var webView: WebView
    private var fullscreenView: View? = null
    private var fullscreenCallback: WebChromeClient.CustomViewCallback? = null
    private var loadedRevision = 0
    private var loadedStartUrl = ""
    private val injectAfterLoad = !WebViewFeature.isFeatureSupported(WebViewFeature.DOCUMENT_START_SCRIPT)
    private var updateHint: TextView? = null
    private lateinit var diagnostics: PlaybackDiagnostics
    private var diagnosticsScript: ScriptHandler? = null

    /** Shows the update hint when a check that started on resume finds one. */
    private val updateListener: (AppUpdater.State) -> Unit = { showUpdateHint() }

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        service = StreamingService.byId(intent.getStringExtra(EXTRA_SERVICE)) ?: run {
            finish()
            return
        }
        storage = ExtensionStorage(this)
        bridge = ExtensionBridge(storage)
        loadedRevision = storage.revision
        loadedStartUrl = storage.startUrl(service)

        root = FrameLayout(this)
        setContentView(root)
        hideSystemBars()
        diagnostics = PlaybackDiagnostics(root) { webView }
        createWebView()
        onBackPressedDispatcher.addCallback(this, object : OnBackPressedCallback(true) {
            override fun handleOnBackPressed() = goBack()
        })

        if (savedInstanceState == null || webView.restoreState(savedInstanceState) == null) {
            webView.loadUrl(storage.startUrl(service))
        }
    }

    @SuppressLint("SetJavaScriptEnabled")
    private fun createWebView() {
        webView = WebView(this)
        // Below the update hint. Black like the sites, instead of a white flash while loading.
        webView.setBackgroundColor(Color.BLACK)
        root.addView(webView, 0, FrameLayout.LayoutParams(MATCH, MATCH))
        // The site fills the screen: its renderer gets the same priority as the app, so Android
        // kills it later when memory runs low. Not while the app is in the background.
        webView.setRendererPriorityPolicy(WebView.RENDERER_PRIORITY_IMPORTANT, true)
        WebView.setWebContentsDebuggingEnabled(BuildConfig.DEBUG)
        CookieManager.getInstance().setAcceptThirdPartyCookies(webView, true)
        with(webView.settings) {
            javaScriptEnabled = true
            domStorageEnabled = true
            mediaPlaybackRequiresUserGesture = false
            allowFileAccess = false
            allowContentAccess = false
            mixedContentMode = WebSettings.MIXED_CONTENT_NEVER_ALLOW
            useWideViewPort = true
            loadWithOverviewMode = true
            // The sites only offer their players to desktop browsers.
            userAgentString = desktopUserAgent(WebSettings.getDefaultUserAgent(this@BrowserActivity))
        }

        val allOrigins = StreamingService.all.flatMap { it.originRules }.toSet()
        if (WebViewFeature.isFeatureSupported(WebViewFeature.WEB_MESSAGE_LISTENER)) {
            WebViewCompat.addWebMessageListener(webView, ExtensionBridge.JS_OBJECT_NAME, allOrigins, bridge)
            // The remote's cursor works on every page, also sign-in pages on other domains.
            WebViewCompat.addWebMessageListener(
                webView,
                MousePointer.JS_OBJECT_NAME,
                setOf("*"),
                MousePointer(getSharedPreferences("app", MODE_PRIVATE)) { fullscreenView ?: webView },
            )
        } else {
            Log.e(TAG, "WebView does not support WEB_MESSAGE_LISTENER: the content scripts cannot run")
        }
        if (!injectAfterLoad) {
            WebViewCompat.addDocumentStartJavaScript(webView, asset("tv-navigation.js"), setOf("*"))
            for (each in StreamingService.all) {
                each.startScript?.let { WebViewCompat.addDocumentStartJavaScript(webView, asset(it), each.originRules) }
                WebViewCompat.addDocumentStartJavaScript(webView, asset(each.script), each.originRules)
            }
        }
        // The new WebView has no scripts yet.
        diagnosticsScript = null
        updateDiagnosticsScript()

        webView.webViewClient = object : WebViewClient() {
            /** The page being loaded: SslError does not tell whether it is for the page or for a part of it. */
            @Volatile
            private var pageUrl: String? = null

            // Runs on a background thread, and not for redirects (see shouldOverrideUrlLoading).
            override fun shouldInterceptRequest(view: WebView, request: WebResourceRequest): WebResourceResponse? {
                if (request.isForMainFrame) pageUrl = request.url.toString()
                return null
            }

            override fun shouldOverrideUrlLoading(view: WebView, request: WebResourceRequest): Boolean {
                val scheme = request.url.scheme
                // Some sites redirect to http:// (Disney+ to http://www.disneyplus.com/home),
                // which the app does not load. Browsers upgrade those, so do the same.
                if (scheme == "http" && request.isForMainFrame) {
                    view.loadUrl(request.url.buildUpon().scheme("https").build().toString())
                    return true
                }
                // Links to apps (intent:, market:, …) would leave the app.
                if (scheme != "https") return true
                if (request.isForMainFrame) pageUrl = request.url.toString()
                return false
            }

            override fun onReceivedError(view: WebView, request: WebResourceRequest, error: WebResourceError) {
                if (!request.isForMainFrame) return
                Log.w(TAG, "Could not load ${request.url}: ${error.description}")
                showError("${error.description} (${error.errorCode})")
            }

            override fun onReceivedSslError(view: WebView, handler: SslErrorHandler, error: SslError) {
                handler.cancel()
                Log.w(TAG, "Insecure connection to ${error.url} (error ${error.primaryError})")
                // The page works without a third-party script (cookie banner, tracker, …).
                if (error.url != pageUrl) return
                showError(getString(R.string.ssl_error, error.url))
            }

            override fun onRenderProcessGone(view: WebView, detail: RenderProcessGoneDetail): Boolean {
                // TVs have little memory, and Android kills the renderer first when it runs out.
                // Without this, the whole app would crash with it.
                Log.w(TAG, "WebView renderer gone (crashed: ${detail.didCrash()}), starting a new one")
                replaceWebView(view)
                return true
            }

            override fun onPageFinished(view: WebView, url: String) {
                if (!injectAfterLoad) return
                if (storage.diagnostics) view.evaluateJavascript(asset(PlaybackDiagnostics.SCRIPT), null)
                // Old WebViews: the scripts guard against running twice per page.
                view.evaluateJavascript(asset("tv-navigation.js"), null)
                val host = android.net.Uri.parse(url).host ?: return
                StreamingService.all.firstOrNull { s -> s.hosts.any { host == it || host.endsWith(".$it") } }
                    ?.let { view.evaluateJavascript(asset(it.script), null) }
            }
        }
        webView.webChromeClient = object : WebChromeClient() {
            override fun onPermissionRequest(request: PermissionRequest) {
                // Only DRM playback, nothing else (camera, microphone, …).
                if (PermissionRequest.RESOURCE_PROTECTED_MEDIA_ID in request.resources) {
                    request.grant(arrayOf(PermissionRequest.RESOURCE_PROTECTED_MEDIA_ID))
                } else {
                    request.deny()
                }
            }

            override fun onShowCustomView(view: View, callback: CustomViewCallback) {
                exitFullscreen()
                fullscreenView = view
                fullscreenCallback = callback
                root.addView(view, FrameLayout.LayoutParams(MATCH, MATCH))
                diagnostics.bringToFront()
                view.requestFocus()
            }

            override fun onHideCustomView() = removeFullscreenView()
        }
        webView.requestFocus()
    }

    /** Adds or removes the script of the diagnostics; it takes effect when a page loads. */
    private fun updateDiagnosticsScript() {
        if (injectAfterLoad) return
        if (!storage.diagnostics) {
            diagnosticsScript?.remove()
            diagnosticsScript = null
        } else if (diagnosticsScript == null) {
            val origins = StreamingService.all.flatMap { it.originRules }.toSet()
            diagnosticsScript =
                WebViewCompat.addDocumentStartJavaScript(webView, asset(PlaybackDiagnostics.SCRIPT), origins)
        }
    }

    /** A WebView whose renderer is gone cannot be used anymore: reloads its page in a new one. */
    private fun replaceWebView(dead: WebView) {
        if (dead !== webView) return
        val url = dead.url?.takeIf { it.startsWith("https://") } ?: storage.startUrl(service)
        fullscreenView?.let { root.removeView(it) }
        fullscreenView = null
        fullscreenCallback = null
        root.removeView(dead)
        dead.destroy()
        createWebView()
        webView.loadUrl(url)
    }

    /** WebView shows an empty page when loading fails; the user would only see black. */
    private fun showError(message: String) {
        val html = "<html><body style='background:#000;color:#fff;font:24px sans-serif;padding:48px'>" +
            "<h2>${getString(R.string.load_error)}</h2><p>${android.text.Html.escapeHtml(message)}</p></body></html>"
        webView.loadDataWithBaseURL(null, html, "text/html", "utf-8", null)
    }

    private fun removeFullscreenView() {
        fullscreenView?.let { root.removeView(it) }
        fullscreenView = null
        fullscreenCallback = null
        webView.requestFocus()
    }

    private fun exitFullscreen() {
        val callback = fullscreenCallback
        removeFullscreenView()
        callback?.onCustomViewHidden()
    }

    private fun goBack() {
        // In the player, Back hides the cursor, then closes the player with Escape. Elsewhere
        // it leaves fullscreen, then goes back in history.
        webView.evaluateJavascript("window.__seTv ? window.__seTv.back() : 'history'") { result ->
            when {
                result == "\"handled\"" -> Unit
                result == "\"escape\"" -> pressEscape()
                fullscreenView != null -> exitFullscreen()
                webView.canGoBack() -> webView.goBack()
                else -> finish()
            }
        }
    }

    /** A real key press, which the sites' players handle like on a computer. */
    private fun pressEscape() {
        val target = fullscreenView ?: webView
        target.dispatchKeyEvent(KeyEvent(KeyEvent.ACTION_DOWN, KeyEvent.KEYCODE_ESCAPE))
        target.dispatchKeyEvent(KeyEvent(KeyEvent.ACTION_UP, KeyEvent.KEYCODE_ESCAPE))
    }

    /** Set while Back is held after a long press, so its release does not also go back. */
    private var backLongPressed = false

    override fun dispatchKeyEvent(event: KeyEvent): Boolean {
        if (event.keyCode == KeyEvent.KEYCODE_BACK) {
            // Holding Back returns to the service selection.
            if (event.action == KeyEvent.ACTION_DOWN && event.repeatCount > 0) {
                if (!backLongPressed && event.isLongPress) {
                    backLongPressed = true
                    openServiceSelection()
                }
                return true
            }
            if (event.action == KeyEvent.ACTION_UP && backLongPressed) {
                backLongPressed = false
                return true
            }
        }
        return super.dispatchKeyEvent(event)
    }

    private fun openServiceSelection() {
        startActivity(
            Intent(this, LauncherActivity::class.java)
                .addFlags(Intent.FLAG_ACTIVITY_CLEAR_TOP or Intent.FLAG_ACTIVITY_SINGLE_TOP),
        )
        finish()
    }

    override fun onKeyDown(keyCode: Int, event: KeyEvent): Boolean {
        if (keyCode == KeyEvent.KEYCODE_MENU || keyCode == KeyEvent.KEYCODE_SETTINGS) {
            startActivity(LauncherActivity.settingsIntent(this, service.id))
            return true
        }
        return super.onKeyDown(keyCode, event)
    }

    override fun onResume() {
        super.onResume()
        webView.onResume()
        hideSystemBars()
        // The app often returns to a site rather than to the home screen with the update button.
        AppUpdater.addListener(updateListener)
        AppUpdater.onResume(this)
        showUpdateHint()
        if (storage.diagnostics) diagnostics.start() else diagnostics.stop()
        // Most settings only take effect when the scripts start.
        if (storage.revision != loadedRevision) {
            loadedRevision = storage.revision
            updateDiagnosticsScript()
            // A different site for this service (changed in the settings) starts over there.
            val startUrl = storage.startUrl(service)
            if (startUrl != loadedStartUrl) {
                loadedStartUrl = startUrl
                webView.loadUrl(startUrl)
            } else {
                webView.reload()
            }
        }
    }

    override fun onPause() {
        AppUpdater.removeListener(updateListener)
        diagnostics.stop()
        webView.onPause()
        CookieManager.getInstance().flush()
        super.onPause()
    }

    override fun onSaveInstanceState(outState: Bundle) {
        super.onSaveInstanceState(outState)
        webView.saveState(outState)
    }

    override fun onDestroy() {
        if (::webView.isInitialized) {
            (webView.parent as? ViewGroup)?.removeView(webView)
            webView.destroy()
        }
        super.onDestroy()
    }

    /** Points out an available update for a few seconds; it installs from the home screen. */
    private fun showUpdateHint() {
        val release = (AppUpdater.state as? AppUpdater.State.Available)?.release ?: return
        // Not over a playing video.
        if (fullscreenView != null || updateHint != null || !AppUpdater.takeSiteHint(this, release)) return
        val dp = resources.displayMetrics.density
        val hint = TextView(this).apply {
            text = getString(R.string.update_hint, release.version)
            setTextColor(Color.WHITE)
            setTextSize(TypedValue.COMPLEX_UNIT_SP, 18f)
            setPadding((20 * dp).toInt(), (12 * dp).toInt(), (20 * dp).toInt(), (12 * dp).toInt())
            background = GradientDrawable().apply {
                setColor(0xE6202024.toInt())
                cornerRadius = 12 * dp
                setStroke((2 * dp).toInt(), 0xFF00AEEF.toInt())
            }
            elevation = 8 * dp
            isFocusable = false
        }
        // Inside the TV's safe area.
        root.addView(
            hint,
            FrameLayout.LayoutParams(ViewGroup.LayoutParams.WRAP_CONTENT, ViewGroup.LayoutParams.WRAP_CONTENT, Gravity.TOP or Gravity.END)
                .apply { setMargins(0, (27 * dp).toInt(), (48 * dp).toInt(), 0) },
        )
        updateHint = hint
        hint.postDelayed({
            hint.animate().alpha(0f).withEndAction {
                root.removeView(hint)
                updateHint = null
            }
        }, HINT_DURATION_MS)
    }

    private fun hideSystemBars() {
        WindowCompat.setDecorFitsSystemWindows(window, false)
        WindowInsetsControllerCompat(window, window.decorView).apply {
            hide(WindowInsetsCompat.Type.systemBars())
            systemBarsBehavior = WindowInsetsControllerCompat.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE
        }
    }

    private val assetCache = HashMap<String, String>()

    private fun asset(name: String): String = assetCache.getOrPut(name) {
        assets.open("extension/$name").bufferedReader().use { it.readText() }
    }

    companion object {
        private const val TAG = "BrowserActivity"
        private const val EXTRA_SERVICE = "service"
        private const val MATCH = ViewGroup.LayoutParams.MATCH_PARENT
        private const val HINT_DURATION_MS = 8_000L

        fun intent(context: Context, service: StreamingService): Intent =
            Intent(context, BrowserActivity::class.java).putExtra(EXTRA_SERVICE, service.id)

        /** Desktop Chrome with the WebView's own Chrome version. */
        fun desktopUserAgent(webViewUserAgent: String): String {
            val chrome = Regex("Chrome/[\\d.]+").find(webViewUserAgent)?.value ?: "Chrome/131.0.0.0"
            return "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) $chrome Safari/537.36"
        }
    }
}
