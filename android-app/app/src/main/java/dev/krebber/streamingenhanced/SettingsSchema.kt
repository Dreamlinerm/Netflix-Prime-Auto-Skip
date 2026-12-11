package dev.krebber.streamingenhanced

import android.content.Context
import java.util.Locale
import org.json.JSONObject

/** One switch of the extension settings, with the extension's own labels. */
data class SettingDefinition(val key: String, val default: Boolean, val title: String, val description: String)

data class SettingsGroup(val id: String, val settings: List<SettingDefinition>)

/**
 * The extension's switches per settings group, read from assets/extension/settings.json,
 * which `npm run build:android` writes from defaultSettings and src/locales.
 */
class SettingsSchema(val groups: List<SettingsGroup>, private val defaults: JSONObject) {
    fun group(id: String): SettingsGroup? = groups.firstOrNull { it.id == id }

    fun statisticsDefault(key: String): Double = defaults.optJSONObject("Statistics")?.optDouble(key, 0.0) ?: 0.0

    companion object {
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
