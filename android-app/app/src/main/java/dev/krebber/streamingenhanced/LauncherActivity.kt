package dev.krebber.streamingenhanced

import android.content.Context
import android.content.Intent
import android.net.Uri
import android.os.Bundle
import android.os.Looper
import android.webkit.WebSettings
import androidx.activity.ComponentActivity
import androidx.activity.compose.BackHandler
import androidx.activity.compose.setContent
import androidx.compose.foundation.Image
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.LazyRow
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.lazy.itemsIndexed
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.focus.FocusRequester
import androidx.compose.ui.focus.focusRequester
import androidx.compose.ui.focus.onFocusChanged
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.tv.material3.Button
import androidx.tv.material3.Card
import androidx.tv.material3.CardDefaults
import androidx.tv.material3.ListItem
import androidx.tv.material3.MaterialTheme
import androidx.tv.material3.Surface
import androidx.tv.material3.Switch
import androidx.tv.material3.Text
import androidx.tv.material3.darkColorScheme
import kotlin.math.roundToInt

/** Home screen with the streaming services, the settings screen and the site picker. */
class LauncherActivity : ComponentActivity() {
    /** Bumped on resume, so the statistics are read again after watching. */
    private var resumes by mutableIntStateOf(0)

    override fun onResume() {
        super.onResume()
        resumes++
        AppUpdater.onResume(this)
    }

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        // Loading WebView's code takes a while on TVs. Do it while the user picks a service, so
        // the site opens sooner.
        Looper.myQueue().addIdleHandler {
            WebSettings.getDefaultUserAgent(this)
            false
        }
        val storage = ExtensionStorage(this)
        val schema = SettingsSchema.load(this)
        val settingsFor = intent.getStringExtra(EXTRA_SETTINGS_FOR)

        setContent {
            MaterialTheme(colorScheme = darkColorScheme(primary = Color(0xFF00AEEF))) {
                Surface(modifier = Modifier.fillMaxSize()) {
                    var showSettings by remember { mutableStateOf(settingsFor != null) }
                    var settingsGroup by remember {
                        mutableStateOf(StreamingService.byId(settingsFor)?.settingsGroup ?: SettingsSchema.VIDEO_GROUP)
                    }
                    // The service whose site is being picked, and whether to open it afterwards.
                    var pickSiteFor by remember { mutableStateOf<StreamingService?>(null) }
                    var openAfterPick by remember { mutableStateOf(false) }
                    val open = { service: StreamingService ->
                        startActivity(BrowserActivity.intent(this@LauncherActivity, service))
                    }

                    val picking = pickSiteFor
                    when {
                        picking != null -> {
                            SitePicker(picking, storage.site(picking)) { site ->
                                storage.setSite(picking, site)
                                pickSiteFor = null
                                if (openAfterPick) open(picking)
                            }
                            BackHandler { pickSiteFor = null }
                        }
                        showSettings -> {
                            SettingsScreen(
                                storage = storage,
                                schema = schema,
                                selected = settingsGroup,
                                onSelect = { settingsGroup = it },
                                onPickSite = {
                                    openAfterPick = false
                                    pickSiteFor = it
                                },
                                onCheckUpdates = { AppUpdater.checkNow(this@LauncherActivity) },
                            )
                            BackHandler {
                                // Opened from a site with the Menu button: go back to it.
                                if (settingsFor != null) finish() else showSettings = false
                            }
                        }
                        else -> HomeScreen(
                            storage = storage,
                            resumes = resumes,
                            onOpen = { service ->
                                // The first time, ask which site the account is on.
                                if (service.hasSiteChoice && storage.site(service) == null) {
                                    openAfterPick = true
                                    pickSiteFor = service
                                } else {
                                    open(service)
                                }
                            },
                            onSettings = { showSettings = true },
                        )
                    }
                }
            }
        }
    }

    companion object {
        private const val EXTRA_SETTINGS_FOR = "settingsFor"

        fun settingsIntent(context: Context, serviceId: String): Intent =
            Intent(context, LauncherActivity::class.java).putExtra(EXTRA_SETTINGS_FOR, serviceId)
    }
}

@Composable
private fun HomeScreen(storage: ExtensionStorage, resumes: Int, onOpen: (StreamingService) -> Unit, onSettings: () -> Unit) {
    val firstCard = remember { FocusRequester() }
    LaunchedEffect(Unit) { runCatching { firstCard.requestFocus() } }

    val inset = 58.dp
    // The row of cards spans the full width, so focused cards can grow without being clipped.
    Column(modifier = Modifier.fillMaxSize().padding(vertical = 40.dp)) {
        Row(verticalAlignment = Alignment.CenterVertically, modifier = Modifier.padding(horizontal = inset)) {
            Image(painterResource(R.drawable.logo), contentDescription = null, modifier = Modifier.size(56.dp))
            Spacer(Modifier.width(16.dp))
            Column {
                Text(stringResource(R.string.app_name), style = MaterialTheme.typography.headlineMedium)
                Text(
                    statisticsText(storage, resumes),
                    style = MaterialTheme.typography.bodyMedium,
                    color = MaterialTheme.colorScheme.onSurfaceVariant,
                )
            }
        }
        Spacer(Modifier.height(48.dp))
        Text(
            stringResource(R.string.choose_service),
            style = MaterialTheme.typography.titleMedium,
            modifier = Modifier.padding(horizontal = inset),
        )
        Spacer(Modifier.height(16.dp))
        LazyRow(
            horizontalArrangement = Arrangement.spacedBy(20.dp),
            contentPadding = PaddingValues(horizontal = inset, vertical = 12.dp),
        ) {
            itemsIndexed(StreamingService.all) { index, service ->
                Card(
                    onClick = { onOpen(service) },
                    modifier = Modifier
                        .size(width = 220.dp, height = 124.dp)
                        .then(if (index == 0) Modifier.focusRequester(firstCard) else Modifier),
                    colors = CardDefaults.colors(containerColor = Color(service.color)),
                ) {
                    Box(Modifier.fillMaxSize(), contentAlignment = Alignment.Center) {
                        Text(
                            service.name,
                            style = MaterialTheme.typography.headlineSmall,
                            fontWeight = FontWeight.Bold,
                            color = Color.White,
                        )
                    }
                }
            }
        }
        Spacer(Modifier.height(32.dp))
        Row(horizontalArrangement = Arrangement.spacedBy(16.dp), modifier = Modifier.padding(horizontal = inset)) {
            Button(onClick = onSettings) {
                Text(stringResource(R.string.settings))
            }
            UpdateButton()
        }
        Spacer(Modifier.weight(1f))
        Text(
            stringResource(R.string.remote_help),
            style = MaterialTheme.typography.bodySmall,
            color = MaterialTheme.colorScheme.onSurfaceVariant,
            modifier = Modifier.padding(horizontal = inset),
        )
    }
}

@Composable
private fun statisticsText(storage: ExtensionStorage, resumes: Int): String {
    val statistics = storage.settings().also { resumes }.optJSONObject("Statistics")
    val adSeconds = listOf("AmazonAdTimeSkipped", "DisneyAdTimeSkipped", "ParamountAdTimeSkipped")
        .sumOf { statistics?.optDouble(it, 0.0) ?: 0.0 }
    val segments = statistics?.optInt("SegmentsSkipped", 0) ?: 0
    return stringResource(R.string.statistics, (adSeconds / 60).roundToInt(), segments)
}

@Composable
private fun groupName(id: String): String = when (id) {
    SettingsSchema.VIDEO_GROUP -> stringResource(R.string.general_settings)
    else -> StreamingService.all.firstOrNull { it.settingsGroup == id }?.name ?: id
}

@Composable
private fun SettingsScreen(
    storage: ExtensionStorage,
    schema: SettingsSchema,
    selected: String?,
    onSelect: (String) -> Unit,
    onPickSite: (StreamingService) -> Unit,
    onCheckUpdates: () -> Unit,
) {
    // General first: the switches for all services, like the extension's Shared Settings.
    val groupIds = listOf(SettingsSchema.VIDEO_GROUP) + schema.serviceGroups.map { it.id }
    // Bumped on every change so the switches read the stored values again.
    var version by remember { mutableIntStateOf(0) }
    val initialFocus = remember { FocusRequester() }
    LaunchedEffect(Unit) { runCatching { initialFocus.requestFocus() } }

    Row(modifier = Modifier.fillMaxSize().padding(horizontal = 48.dp, vertical = 32.dp)) {
        Column(modifier = Modifier.width(260.dp)) {
            Text(
                stringResource(R.string.settings),
                style = MaterialTheme.typography.headlineSmall,
                modifier = Modifier.padding(start = 12.dp, bottom = 16.dp),
            )
            LazyColumn(modifier = Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(4.dp)) {
                items(groupIds) { id ->
                    ListItem(
                        selected = id == selected,
                        onClick = { onSelect(id) },
                        headlineContent = { Text(groupName(id)) },
                        modifier = Modifier
                            .onFocusChanged { if (it.isFocused) onSelect(id) }
                            .then(if (id == selected) Modifier.focusRequester(initialFocus) else Modifier),
                    )
                }
            }
            // A found update replaces the search, as on the home screen.
            Box(modifier = Modifier.padding(top = 16.dp)) {
                if (AppUpdater.state == AppUpdater.State.UpToDate) {
                    Button(onClick = onCheckUpdates) {
                        Text(stringResource(R.string.update_search))
                    }
                } else {
                    UpdateButton(stacked = true)
                }
            }
        }
        Spacer(Modifier.width(32.dp))
        LazyColumn(
            modifier = Modifier.fillMaxWidth(),
            verticalArrangement = Arrangement.spacedBy(4.dp),
            contentPadding = PaddingValues(top = 52.dp, bottom = 32.dp),
        ) {
            val service = StreamingService.all.firstOrNull { it.settingsGroup == selected }
            if (service != null && service.hasSiteChoice) {
                item(key = "$selected.site") {
                    val site = storage.startUrl(service)
                    ListItem(
                        selected = false,
                        onClick = { onPickSite(service) },
                        headlineContent = { Text(stringResource(R.string.site)) },
                        supportingContent = { Text(stringResource(R.string.site_description)) },
                        trailingContent = { Text(siteName(site)) },
                    )
                }
            }
            val settings = storage.settings().also { version }
            fun isOn(group: String, key: String, default: Boolean): Boolean =
                settings.optJSONObject(group)?.opt(key) as? Boolean ?: default
            if (selected == SettingsSchema.VIDEO_GROUP) {
                items(schema.shared(), key = { "shared.${it.key}" }) { setting ->
                    // On when it is on for every service, like the extension's Shared Settings.
                    val checked = setting.targets.all { isOn(it.group, setting.key, it.default) }
                    SettingRow(setting.title, setting.description, checked) {
                        storage.setSetting(setting.targets.map { it.group }, setting.key, !checked)
                        version++
                    }
                }
                return@LazyColumn
            }
            val group = selected?.let { schema.group(it) } ?: return@LazyColumn
            items(group.settings, key = { "${group.id}.${it.key}" }) { setting ->
                val checked = isOn(group.id, setting.key, setting.default)
                SettingRow(setting.title, setting.description, checked) {
                    storage.setSetting(group.id, setting.key, !checked)
                    version++
                }
            }
        }
    }
}

@Composable
private fun SettingRow(title: String, description: String, checked: Boolean, onToggle: () -> Unit) {
    ListItem(
        selected = false,
        onClick = onToggle,
        headlineContent = { Text(title) },
        supportingContent = {
            if (description.isNotBlank()) {
                Text(description, maxLines = 2, overflow = TextOverflow.Ellipsis)
            }
        },
        trailingContent = { Switch(checked = checked, onCheckedChange = null) },
    )
}

private fun siteName(site: String): String = Uri.parse(site).host?.removePrefix("www.") ?: site

/** Asks which of the service's sites the account is on. */
@Composable
private fun SitePicker(service: StreamingService, current: String?, onPick: (String) -> Unit) {
    val focus = remember { FocusRequester() }
    LaunchedEffect(service) { runCatching { focus.requestFocus() } }
    val focused = current ?: service.sites.first()

    Column(modifier = Modifier.fillMaxSize().padding(horizontal = 58.dp, vertical = 48.dp)) {
        Text(stringResource(R.string.pick_site_title, service.name), style = MaterialTheme.typography.headlineSmall)
        Spacer(Modifier.height(8.dp))
        Text(
            stringResource(R.string.pick_site_description),
            style = MaterialTheme.typography.bodyMedium,
            color = MaterialTheme.colorScheme.onSurfaceVariant,
        )
        Spacer(Modifier.height(24.dp))
        LazyColumn(modifier = Modifier.width(560.dp), verticalArrangement = Arrangement.spacedBy(4.dp)) {
            items(service.sites) { site ->
                ListItem(
                    selected = site == current,
                    onClick = { onPick(site) },
                    headlineContent = { Text(siteName(site)) },
                    trailingContent = if (site == current) {
                        { Text("✓") }
                    } else {
                        null
                    },
                    modifier = if (site == focused) Modifier.focusRequester(focus) else Modifier,
                )
            }
        }
    }
}

/**
 * Offers a newer release (see [AppUpdater]) and shows how its installation goes. [stacked]
 * puts an error below the button instead of beside it, for the narrow column of the settings.
 */
@Composable
private fun UpdateButton(stacked: Boolean = false) {
    val context = LocalContext.current
    when (val state = AppUpdater.state) {
        AppUpdater.State.UpToDate -> Unit
        is AppUpdater.State.Available -> Button(onClick = { AppUpdater.install(context, state.release) }) {
            Text(stringResource(R.string.update_available, state.release.version))
        }
        is AppUpdater.State.Downloading -> Button(onClick = {}, enabled = false) {
            Text(stringResource(R.string.update_downloading, state.percent))
        }
        // The installer's confirmation does not open while the app is in the background: offer it here.
        is AppUpdater.State.Installing -> if (state.confirm != null) {
            Button(onClick = { AppUpdater.confirm(context) }) {
                Text(stringResource(R.string.update_confirm, state.release.version))
            }
        } else {
            Button(onClick = {}, enabled = false) {
                Text(stringResource(R.string.update_installing))
            }
        }
        is AppUpdater.State.Failed -> {
            val button = @Composable {
                Button(onClick = { AppUpdater.install(context, state.release) }) {
                    Text(stringResource(R.string.update_failed))
                }
            }
            val message = @Composable {
                Text(
                    state.message,
                    style = MaterialTheme.typography.bodySmall,
                    color = MaterialTheme.colorScheme.onSurfaceVariant,
                    maxLines = 2,
                    overflow = TextOverflow.Ellipsis,
                )
            }
            if (stacked) {
                Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                    button()
                    message()
                }
            } else {
                Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(16.dp)) {
                    button()
                    message()
                }
            }
        }
    }
}
