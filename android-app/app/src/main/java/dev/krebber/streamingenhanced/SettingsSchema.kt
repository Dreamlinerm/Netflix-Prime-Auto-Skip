package dev.krebber.streamingenhanced

import android.content.Context
import java.util.Locale
import org.json.JSONObject

/** One switch of the extension settings, with the extension's own labels. */
data class SettingDefinition(val key: String, val default: Boolean, val title: String, val description: String)

data class SettingsGroup(val id: String, val settings: List<SettingDefinition>)

/** A switch of the General page: one setting for all services that have it, like the extension's Shared Settings. */
data class SharedSetting(val key: String, val title: String, val description: String, val targets: List<Target>) {
    /** One group with the setting, and its default there. */
    data class Target(val group: String, val default: Boolean)
}

/**
 * The extension's switches per settings group, read from assets/extension/settings.json,
 * which `npm run build:android` writes from defaultSettings and src/locales.
 */
class SettingsSchema(val groups: List<SettingsGroup>, private val defaults: JSONObject) {
    fun group(id: String): SettingsGroup? = groups.firstOrNull { it.id == id }

    /** The groups of the streaming services, without the general video settings. */
    val serviceGroups: List<SettingsGroup> get() = groups.filter { it.id != VIDEO_GROUP }

    /**
     * The General page: the settings several services share, in the order of the extension's
     * Shared Settings, then the rest of the general video settings.
     */
    fun shared(): List<SharedSetting> {
        val keys = SHARED_ORDER + (group(VIDEO_GROUP)?.settings?.map { it.key } ?: emptyList())
        return keys.distinct().mapNotNull { key ->
            val owners = groups.filter { group -> group.settings.any { it.key == key } }
            // A setting of one service only stays on that service's page.
            if (owners.isEmpty() || (owners.size == 1 && owners[0].id != VIDEO_GROUP)) return@mapNotNull null
            val definition = owners[0].settings.first { it.key == key }
            SharedSetting(
                key = key,
                title = definition.title,
                description = definition.description,
                targets = owners.map { group -> SharedSetting.Target(group.id, group.settings.first { it.key == key }.default) },
            )
        }
    }

    fun statisticsDefault(key: String): Double = defaults.optJSONObject("Statistics")?.optDouble(key, 0.0) ?: 0.0

    companion object {
        /** The group of the general video settings, which the General page shows. */
        const val VIDEO_GROUP = "Video"

        /** The order of src/ui/action-popup/pages/SharedOptions.vue. */
        private val SHARED_ORDER = listOf(
            "skipIntro", "skipCredits", "watchCredits", "skipAd",
            "speedSlider", "playOnFullScreen", "doubleClick", "scrollVolume",
            "hideTitles", "showRating", "showYear",
        )

        fun load(context: Context, locale: Locale = Locale.getDefault()): SettingsSchema {
            val json = JSONObject(
                context.assets.open("extension/settings.json").bufferedReader().use { it.readText() },
            )
            val labels = json.getJSONObject("labels")
            val localeKeys = listOf(
                "${locale.language}_${locale.country}",
                locale.language,
                "en",
            )
            fun label(key: String): JSONObject? =
                localeKeys.firstNotNullOfOrNull { labels.optJSONObject(it)?.optJSONObject(key) }

            val groupsJson = json.getJSONArray("groups")
            val groups = List(groupsJson.length()) { index ->
                val group = groupsJson.getJSONObject(index)
                val settingsJson = group.getJSONArray("settings")
                SettingsGroup(
                    id = group.getString("id"),
                    settings = List(settingsJson.length()) {
                        val setting = settingsJson.getJSONObject(it)
                        val key = setting.getString("key")
                        val text = label(key)
                        SettingDefinition(
                            key = key,
                            default = setting.getBoolean("default"),
                            title = text?.optString("title")?.takeIf(String::isNotBlank) ?: key,
                            description = text?.optString("description") ?: "",
                        )
                    },
                )
            }
            return SettingsSchema(groups, json.getJSONObject("defaults"))
        }
    }
}
