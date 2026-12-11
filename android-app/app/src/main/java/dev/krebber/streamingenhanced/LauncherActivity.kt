package dev.krebber.streamingenhanced

import android.content.Context
import android.content.Intent
import android.net.Uri
import android.os.Bundle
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

/** Home screen with the streaming services, and the settings screen. */
class LauncherActivity : ComponentActivity() {
    /** Bumped on resume, so the statistics are read again after watching. */
    private var resumes by mutableIntStateOf(0)

    override fun onResume() {
        super.onResume()
        resumes++
    }

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        val storage = ExtensionStorage(this)
        val schema = SettingsSchema.load(this)
        val settingsFor = intent.getStringExtra(EXTRA_SETTINGS_FOR)

        setContent {
            MaterialTheme(colorScheme = darkColorScheme(primary = Color(0xFF00AEEF))) {
                Surface(modifier = Modifier.fillMaxSize()) {
                    var showSettings by remember { mutableStateOf(settingsFor != null) }
                    if (showSettings) {
                        val initialGroup = StreamingService.byId(settingsFor)?.settingsGroup
                        SettingsScreen(storage, schema, initialGroup)
                        BackHandler {
                            // Opened from a site with the Menu button: go back to it.
                            if (settingsFor != null) finish() else showSettings = false
                        }
                    } else {
                        HomeScreen(
                            storage = storage,
                            resumes = resumes,
                            onOpen = { startActivity(BrowserActivity.intent(this@LauncherActivity, it)) },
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
        Button(onClick = onSettings, modifier = Modifier.padding(horizontal = inset)) {
            Text(stringResource(R.string.settings))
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
    val adSeconds = listOf("AmazonAdTimeSkipped", "NetflixAdTimeSkipped", "DisneyAdTimeSkipped", "ParamountAdTimeSkipped")
        .sumOf { statistics?.optDouble(it, 0.0) ?: 0.0 }
    val segments = statistics?.optInt("SegmentsSkipped", 0) ?: 0
    return stringResource(R.string.statistics, (adSeconds / 60).roundToInt(), segments)
}

private const val APP_GROUP = "app"

@Composable
private fun groupName(id: String): String = when (id) {
    APP_GROUP -> stringResource(R.string.app_settings)
    "Video" -> stringResource(R.string.general_settings)
    else -> StreamingService.all.firstOrNull { it.settingsGroup == id }?.name ?: id
}

@Composable
private fun SettingsScreen(storage: ExtensionStorage, schema: SettingsSchema, initialGroup: String?) {
    val groupIds = schema.groups.map { it.id } + APP_GROUP
    var selected by remember { mutableStateOf(initialGroup?.takeIf { it in groupIds } ?: groupIds.first()) }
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
            LazyColumn(verticalArrangement = Arrangement.spacedBy(4.dp)) {
                items(groupIds) { id ->
                    ListItem(
                        selected = id == selected,
                        onClick = { selected = id },
                        headlineContent = { Text(groupName(id)) },
                        modifier = Modifier
                            .onFocusChanged { if (it.isFocused) selected = id }
                            .then(if (id == selected) Modifier.focusRequester(initialFocus) else Modifier),
                    )
                }
            }
        }
        Spacer(Modifier.width(32.dp))
        LazyColumn(
            modifier = Modifier.fillMaxWidth(),
            verticalArrangement = Arrangement.spacedBy(4.dp),
            contentPadding = PaddingValues(top = 52.dp, bottom = 32.dp),
        ) {
            if (selected == APP_GROUP) {
                item {
                    val site = storage.primeVideoSite.also { version }
                    ListItem(
                        selected = false,
                        onClick = {
                            val sites = StreamingService.primeVideoSites
                            storage.primeVideoSite = sites[(sites.indexOf(site) + 1) % sites.size]
                            version++
                        },
                        headlineContent = { Text(stringResource(R.string.prime_video_site)) },
                        supportingContent = { Text(stringResource(R.string.prime_video_site_description)) },
                        trailingContent = { Text(Uri.parse(site).host ?: site) },
                    )
                }
            } else {
                val group = schema.group(selected)
                val values = storage.settings().also { version }.optJSONObject(selected)
                items(group?.settings ?: emptyList(), key = { "$selected.${it.key}" }) { setting ->
                    val checked = values?.opt(setting.key) as? Boolean ?: setting.default
                    ListItem(
                        selected = false,
                        onClick = {
                            storage.setSetting(selected, setting.key, !checked)
                            version++
                        },
                        headlineContent = { Text(setting.title) },
                        supportingContent = {
                            if (setting.description.isNotBlank()) {
                                Text(setting.description, maxLines = 2, overflow = TextOverflow.Ellipsis)
                            }
                        },
                        trailingContent = { Switch(checked = checked, onCheckedChange = null) },
                    )
                }
            }
        }
    }
}
