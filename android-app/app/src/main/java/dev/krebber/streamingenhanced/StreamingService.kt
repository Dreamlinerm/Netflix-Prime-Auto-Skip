package dev.krebber.streamingenhanced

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
    val startUrl: String,
    val color: Long,
) {
    val originRules: Set<String>
        get() = hosts.flatMap { listOf("https://$it", "https://*.$it") }.toSet()

    companion object {
        val all = listOf(
            StreamingService(
                id = "prime",
                name = "Prime Video",
                settingsGroup = "Amazon",
                script = "amazon.js",
                hosts = listOf("primevideo.com", "amazon.com", "amazon.co.jp", "amazon.de", "amazon.co.uk"),
                startUrl = "https://www.primevideo.com/",
                color = 0xFF00A8E1,
            ),
            StreamingService(
                id = "netflix",
                name = "Netflix",
                settingsGroup = "Netflix",
                script = "netflix.js",
                hosts = listOf("netflix.com", "netflix.ca", "netflix.com.au"),
                startUrl = "https://www.netflix.com/browse",
                color = 0xFFE50914,
            ),
            StreamingService(
                id = "disney",
                name = "Disney+",
                settingsGroup = "Disney",
                script = "disney.js",
                hosts = listOf("disneyplus.com", "hotstar.com", "starplus.com", "jiostar.com", "jiocinema.com"),
                startUrl = "https://www.disneyplus.com/",
                color = 0xFF113CCF,
            ),
            StreamingService(
                id = "crunchyroll",
                name = "Crunchyroll",
                settingsGroup = "Crunchyroll",
                script = "crunchyroll.js",
                hosts = listOf("crunchyroll.com"),
                startUrl = "https://www.crunchyroll.com/",
                color = 0xFFF47521,
            ),
            StreamingService(
                id = "max",
                name = "HBO Max",
                settingsGroup = "HBO",
                script = "max.js",
                hosts = listOf("max.com", "hbomax.com"),
                startUrl = "https://play.hbomax.com/",
                color = 0xFF002BE7,
            ),
            StreamingService(
                id = "paramount",
                name = "Paramount+",
                settingsGroup = "Paramount",
                script = "paramount.js",
                hosts = listOf("paramountplus.com"),
                startUrl = "https://www.paramountplus.com/",
                color = 0xFF0064FF,
            ),
        )

        fun byId(id: String?): StreamingService? = all.firstOrNull { it.id == id }

        /** Sites for Prime Video: accounts of these marketplaces only work on their own site. */
        val primeVideoSites = listOf(
            "https://www.primevideo.com/",
            "https://www.amazon.com/gp/video/storefront",
            "https://www.amazon.de/gp/video/storefront",
            "https://www.amazon.co.uk/gp/video/storefront",
            "https://www.amazon.co.jp/gp/video/storefront",
        )
    }
}
