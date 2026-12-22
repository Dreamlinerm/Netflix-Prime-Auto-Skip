package dev.krebber.streamingenhanced

import android.net.Uri

/**
 * A streaming site the app opens, and the content script from src/content-script
 * (bundled into assets/extension by `npm run build:android`) that runs on it.
 * [hosts] match the host and its subdomains, like the extension manifest's match patterns.
 */
data class StreamingService(
    val id: String,
    val name: String,
    /** Settings group in the extension's settings (src/stores/storeTypes.ts). */
    val settingsGroup: String,
    val script: String,
    val hosts: List<String>,
    /**
     * Start pages of the service's sites, the default first, which opens until the user picks
     * another in the settings: accounts often only work on the site of their country.
     */
    val sites: List<String>,
    val color: Long,
    /**
     * Start of the paths, after an optional country (/de/account/…), that get the WebView's own
     * user agent: the site refuses the desktop one there.
     */
    val webViewUserAgentPath: String? = null,
) {
    val originRules: Set<String>
        get() = hosts.flatMap { listOf("https://$it", "https://*.$it") }.toSet()

    val hasSiteChoice: Boolean
        get() = sites.size > 1

    fun needsWebViewUserAgent(url: String): Boolean {
        val uri = Uri.parse(url)
        val host = uri.host ?: return false
        return webViewUserAgentPath != null &&
            hosts.any { host == it || host.endsWith(".$it") } &&
            uri.pathSegments.let { path ->
                path.firstOrNull() == webViewUserAgentPath ||
                    (path.firstOrNull()?.length == 2 && path.getOrNull(1) == webViewUserAgentPath)
            }
    }

    companion object {
        val all = listOf(
            StreamingService(
                id = "prime",
                name = "Prime Video",
                settingsGroup = "Amazon",
                script = "amazon.js",
                hosts = listOf("primevideo.com", "amazon.com", "amazon.co.jp", "amazon.de", "amazon.co.uk"),
                // Accounts of these marketplaces only work on their own site.
                sites = listOf(
                    "https://www.primevideo.com/",
                    "https://www.amazon.com/gp/video/storefront",
                    "https://www.amazon.de/gp/video/storefront",
                    "https://www.amazon.co.uk/gp/video/storefront",
                    "https://www.amazon.co.jp/gp/video/storefront",
                ),
                color = 0xFF00A8E1,
            ),
            StreamingService(
                id = "disney",
                name = "Disney+",
                settingsGroup = "Disney",
                script = "disney.js",
                hosts = listOf("disneyplus.com", "hotstar.com", "starplus.com", "jiostar.com", "jiocinema.com"),
                // JioHotstar is Disney+ in India.
                sites = listOf("https://www.disneyplus.com/", "https://www.hotstar.com/"),
                color = 0xFF113CCF,
            ),
            StreamingService(
                id = "crunchyroll",
                name = "Crunchyroll",
                settingsGroup = "Crunchyroll",
                script = "crunchyroll.js",
                hosts = listOf("crunchyroll.com"),
                sites = listOf("https://www.crunchyroll.com/"),
                color = 0xFFF47521,
            ),
            StreamingService(
                id = "max",
                name = "HBO Max",
                settingsGroup = "HBO",
                script = "max.js",
                hosts = listOf("max.com", "hbomax.com"),
                sites = listOf("https://play.hbomax.com/"),
                color = 0xFF002BE7,
            ),
            StreamingService(
                id = "paramount",
                name = "Paramount+",
                settingsGroup = "Paramount",
                script = "paramount.js",
                hosts = listOf("paramountplus.com"),
                sites = listOf("https://www.paramountplus.com/"),
                color = 0xFF0064FF,
                // Sign-in and registration answer 403 to the desktop user agent.
                webViewUserAgentPath = "account",
            ),
        )

        fun byId(id: String?): StreamingService? = all.firstOrNull { it.id == id }
    }
}
