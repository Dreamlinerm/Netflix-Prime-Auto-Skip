package dev.krebber.streamingenhanced

import android.content.Context
import android.content.SharedPreferences
import org.json.JSONArray
import org.json.JSONObject

/**
 * The extension's `browser.storage.sync` and `browser.storage.local`, used by the content
 * scripts through the bridge and by the settings screen. Each key holds a JSON value.
 */
class ExtensionStorage(context: Context) {
    private val appContext = context.applicationContext
    private val app: SharedPreferences = appContext.getSharedPreferences("app", Context.MODE_PRIVATE)

    private fun area(name: String): SharedPreferences {
        require(name == "sync" || name == "local") { "Unknown storage area: $name" }
        return appContext.getSharedPreferences("extension_storage_$name", Context.MODE_PRIVATE)
    }

    private fun decode(raw: String?): Any? = raw?.let { JSONArray(it).opt(0) }

    private fun encode(value: Any?): String = JSONArray().put(value ?: JSONObject.NULL).toString()

    /** Values of [keys], or of all keys when null. Missing keys are left out, like in the extension. */
    fun get(areaName: String, keys: List<String>?): JSONObject {
        val prefs = area(areaName)
        val result = JSONObject()
        for (key in keys ?: prefs.all.keys.toList()) {
            prefs.getString(key, null)?.let { result.put(key, decode(it)) }
        }
        return result
    }

    /** Stores [items] and returns the previous values. */
    fun set(areaName: String, items: JSONObject): JSONObject {
        val prefs = area(areaName)
        val oldValues = JSONObject()
        val editor = prefs.edit()
        for (key in items.keys()) {
            prefs.getString(key, null)?.let { oldValues.put(key, decode(it)) }
            editor.putString(key, encode(items.opt(key)))
        }
        editor.apply()
        return oldValues
    }

    /** Removes [keys] and returns their previous values. */
    fun remove(areaName: String, keys: List<String>): JSONObject {
        val prefs = area(areaName)
        val oldValues = JSONObject()
        val editor = prefs.edit()
        for (key in keys) {
            prefs.getString(key, null)?.let { oldValues.put(key, decode(it)) }
            editor.remove(key)
        }
        editor.apply()
        return oldValues
    }

    /** The extension settings object as stored; values missing here use the defaults. */
    fun settings(): JSONObject = get("sync", listOf("settings")).optJSONObject("settings") ?: JSONObject()

    fun setSetting(group: String, key: String, value: Boolean) = setSetting(listOf(group), key, value)

    /** Sets [key] in each of [groups] at once, for the switches of the General page. */
    fun setSetting(groups: List<String>, key: String, value: Boolean) {
        val settings = settings()
        for (group in groups) {
            val groupObject = settings.optJSONObject(group) ?: JSONObject()
            groupObject.put(key, value)
            settings.put(group, groupObject)
        }
        set("sync", JSONObject().put("settings", settings))
        markChangedByApp()
    }

    /** Increases when the app changes something that open pages have to reload for. */
    val revision: Int
        get() = app.getInt("revision", 0)

    /** Whether to show the playback diagnostics over the sites (see [PlaybackDiagnostics]). */
    var diagnostics: Boolean
        get() = app.getBoolean("diagnostics", false)
        set(value) {
            app.edit().putBoolean("diagnostics", value).apply()
            markChangedByApp()
        }

    private fun markChangedByApp() = app.edit().putInt("revision", revision + 1).apply()

    /** The site the user picked for [service], or null when not picked yet. */
    fun site(service: StreamingService): String? =
        app.getString("site_${service.id}", null)?.takeIf { it in service.sites }

    fun setSite(service: StreamingService, site: String) {
        require(site in service.sites) { "Unknown site for ${service.id}: $site" }
        app.edit().putString("site_${service.id}", site).apply()
        markChangedByApp()
    }

    /** The start page to open for [service]. */
    fun startUrl(service: StreamingService): String = site(service) ?: service.sites.first()
}
