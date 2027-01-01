# Streaming Enhanced for Android TV

An Android TV app that opens the streaming sites in a WebView and runs the extension's own content scripts (`src/content-script`) on them, so ad skipping and the other features work like in the browser.

> [!WARNING]
> The app is in beta. Expect bugs, and please report them in the [issues](https://github.com/Dreamlinerm/Netflix-Prime-Auto-Skip/issues).

### Device support

- **Supported:** TVs, sticks and boxes with Android TV or Google TV, version 8.0 or newer.
- **Not supported:** TVs without Android, such as Samsung (Tizen), LG (webOS) and Apple TV. You can connect an Android TV stick or box to them.

## Supported Streaming Services
<p align="center">
  <img src="../docs/Logos/prime-video.svg" width="18%" align="middle" alt="Prime Video">&ensp;
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="../docs/Logos/disney.svg">
    <img src="../docs/Logos/disney-dark.svg" width="18%" align="middle" alt="Disney+">
  </picture>&ensp;
  <img src="../docs/Logos/crunchyroll.svg" width="18%" align="middle" alt="Crunchyroll">&ensp;
  <img src="../docs/Logos/max.svg" width="18%" align="middle" alt="HBO Max">&ensp;
</p>

## Install
> [!IMPORTANT]
> Only download the app from this repository's releases. It is not in any app store, and copies on other sites may contain malware.

[**⬇ Download the latest APK**](https://github.com/Dreamlinerm/Netflix-Prime-Auto-Skip/releases/latest) (`StreamingEnhanced-<version>.apk`, under "Assets")

### 1. Allow unknown apps

Android blocks apps from outside the Play Store until you allow the app you install with (Downloader or the file manager). The names of the menus differ between devices:

1. Go to _Settings > Apps > Security & restrictions > Unknown sources_ and turn on the app you install with.
2. If that setting is missing or grayed out, such as on the Chromecast with Google TV, turn on the developer options first: go to _Settings > System > About_ and press OK on _Android TV OS build_ until a message says that you are a developer.

### 2. Ways to download and install

<details open>
  <summary><b>Downloader app (no other device needed)</b></summary>

1. Install [Downloader by AFTVnews](https://play.google.com/store/apps/details?id=com.esaba.downloader) from the Play Store on your TV.
2. Open it and enter this address:

   ```text
   github.com/Dreamlinerm/Netflix-Prime-Auto-Skip/releases/latest
   ```

3. On the page that opens, select `StreamingEnhanced-<version>.apk` under "Assets". If Downloader cannot open web pages on your TV, enter the full link of the APK instead.
4. Select "Install". If Android blocks it, [allow Downloader to install unknown apps](#allow-unknown-apps) and try again.

Tip: with the Google TV app on your phone as the remote, you can use the phone's keyboard to enter the address.

</details>

<details>
  <summary><b>Send the APK from your phone or computer</b></summary>

1. Install [Send Files to TV](https://sendfilestotv.app/) on your TV and on your phone or computer. Both must be in the same network.
2. Download the APK on your phone or computer and send it to the TV.
3. Open the received file on the TV. If nothing happens, open it with a file manager such as [X-plore](https://play.google.com/store/apps/details?id=com.lonelycatgames.Xplore).
4. If Android blocks it, [allow the app you opened the file with to install unknown apps](#allow-unknown-apps) and try again.

</details>

<details>
  <summary><b>USB stick</b></summary>

1. Download the APK on your computer, copy it to a USB stick and plug the stick into your TV.
2. Open the APK on the TV with a file manager such as [X-plore](https://play.google.com/store/apps/details?id=com.lonelycatgames.Xplore).
3. If Android blocks it, [allow the file manager to install unknown apps](#allow-unknown-apps) and try again.

</details>

<details>
  <summary><b>ADB (advanced)</b></summary>

1. Install [adb](https://developer.android.com/tools/adb) on your computer and download the APK.
2. On the TV, [turn on the developer options](#allow-unknown-apps), and in them USB or network debugging.
3. Connect and install, and confirm the connection on the TV when it asks:

   ```sh
   adb connect <tv-ip>
   adb install StreamingEnhanced-<version>.apk
   ```

   If your TV only offers "Wireless debugging", pair first with `adb pair <tv-ip>:<port>` and the code it shows, then connect to the address and port on that screen.

</details>

### Updating

The app looks for updates by itself and shows an "Update to …" button on its home screen. Select it to install the update. The first time, Android asks you to allow Streaming Enhanced to install apps. The TV returns to its home screen after an update, so open the app again. Your settings are kept.

### Troubleshooting

- **The installation fails:** free up some storage on the TV and download the APK again, as the download may be incomplete.
- **"App not installed" when updating by hand:** the installed app may come from another source, such as a build of your own. Uninstall it first. This deletes its settings.
- **The video quality is low or no video is showing:** the app cannot use the TV's hardware DRM, so the quality can be lower than in the official apps. See the [measured quality of each service](#video-quality). At the bottom of General settings there is a debug screen open that on the video and make a screenshot.
- **Something else:** search the [issues](https://github.com/Dreamlinerm/Netflix-Prime-Auto-Skip/issues) or ask on [Discord](https://discord.gg/5fBYathA7d).

### Using the remote

| Button                 | What it does                                                         |
| ---------------------- | -------------------------------------------------------------------- |
| Arrow keys             | Move between buttons and titles                                      |
| OK                     | Open the highlighted button or title                                 |
| Hold OK                | Switch between the arrow key navigation and a mouse cursor           |
| Left / Right (player)  | Seek                                                                 |
| OK (player)            | Play or pause                                                        |
| Up / Down (player)     | Show the controls                                                    |
| Back                   | Close the player or go back                                          |
| Hold Back              | Return to the app's home screen, where the settings are              |
| Menu                   | Open the settings of the current service                             |

## How it works

- `npm run build:android` (`scripts/buildAndroid.ts`) bundles each content script into `app/src/main/assets/extension/<service>.js`. `webextension-polyfill` and `webext-bridge` are replaced by shims in `src/android/` that talk to the app. It also writes `settings.json` with the default settings and their labels from `src/locales`. A few defaults differ from the browser extension (`src/android/android-defaults.ts`): features made for a mouse, a keyboard or a browser window are off, such as the button that hides a title on its card, the speed slider and the fullscreen options.
- Gradle runs this script before every build. Pass `-PskipExtensionScripts` to keep the scripts that are already there.
- `BrowserActivity` injects the scripts at document start with `WebViewCompat.addDocumentStartJavaScript`, restricted to each service's origins. The scripts wait for `DOMContentLoaded` and only run in the top frame, like content scripts. The site's renderer has important priority, so Android kills it later when memory runs low; if it is killed or crashes anyway, the app reloads the page in a new WebView instead of crashing. `LauncherActivity` loads WebView while the user picks a service, so the site opens sooner.
- `src/android/amazon-performance.ts` makes Prime Video lighter. It runs at document start, before the site's scripts. It turns off the trailers in banners (the site asks for them with `placement: "…_HERO"` and `preroll: true`; cards ask separately and keep their previews), and behind title pages (`autoplayTrailerHero` in the page's data), turns on the sound of card previews with the site's own button, replaces the blur behind the header with a solid color, and holds back the site's player, a 9 MB script that takes a slow device as long as the rest of the page. The player loads when the highlight rests on a play button or on a card with a preview, on OK, or when a title opens (`player-hold.ts`, `tv-focus.ts`); OK on a play button before that is clicked once the player is ready.
- The content scripts check the page at most every 250 ms in the app (`onPageChange` in `shared-functions.ts`), not on every change like in the browser.
- `ExtensionBridge` answers the scripts over `addWebMessageListener` (`seNative`): `browser.storage.sync/local` (stored in SharedPreferences) and the background script's `fetch`, which only allows the TMDB and MyAnimeList APIs. Their credentials come from the repository's `.env`, as in the extension build.
- `src/android/tv-navigation.ts` handles the remote. By default it works like native TV apps (`tv-focus.ts`): the arrow keys move a highlight to the nearest button or title in that direction, the page scrolls to keep it centered, and OK clicks it. It stays inside open dialogs (cookie banners, the language choice) and skips carousel arrows, since focusing the titles scrolls the rows. Holding OK switches to a mouse cursor (`tv-cursor.ts`) for anything the highlight cannot reach, and back; the app remembers the choice. While a video fills the screen, left and right go to the site's player (which seeks 10 seconds), OK clicks the video (play/pause), and up or down bring up the player controls, starting at play/pause. The controls stay up while the highlight moves through them, and left or right on the timeline press the player's skip buttons. The highlight also finds controls inside shadow DOM (Disney+'s player). Players inside a scrolling page (Crunchyroll) switch to fullscreen with their own button when the video starts. Back hides the highlight or cursor, then closes the player with Escape, then goes back in history. Holding Back returns to the service selection. Menu opens the settings for the current service.
- `MousePointer` turns cursor moves and clicks into real Android mouse events (focus mode also clicks and hovers this way). Sites ignore synthetic DOM events in places (Prime Video's player controls), and calling `play()` or `pause()` directly gets undone by Prime Video's player.
- `PlaybackDiagnostics` shows details of the device, the video, its codecs, its DRM and the browser identity over the site, to find playback problems on devices that are not at hand: users send a photo of the TV. It is off by default (Settings > General). `src/android/diagnostics.ts` collects the page's part; it runs at document start and is only injected while the setting is on.
- `LauncherActivity` (Compose for TV) shows the services and the settings. Changing a setting reloads the open site, because the scripts read most settings when they start.

## Build and run

The `.env` in the repository root needs `TMDB_TOKEN` and `MAL_CLIENT_ID` for the ratings. Gradle needs JDK 17 or newer.

```bash
cd android-app
./gradlew assembleDebug
adb install -r app/build/outputs/apk/debug/app-debug.apk
```

Debug builds enable WebView debugging: open `chrome://inspect` in Chrome, or forward the `webview_devtools_remote_<pid>` socket with `adb forward`.

## Updates

Release builds look for updates at most once an hour when the app comes to the front, in the GitHub releases of this repository tagged `android-v<version>` (`AppUpdater.kt`). They read the list of `android-v…` tags (`git/matching-refs`, about 1 KB, where the list of releases is about 300 KB, mostly extension releases), then the release of the newest tag; a tag without a release yet is skipped. They also check when a streaming site comes to the front, since Android usually returns to the last site rather than to the home screen. A newer one shows an "Update to …" button on the home screen, and on a site a hint to hold Back (at most once a day). The app downloads the APK over https from GitHub only, checks the SHA-256 that GitHub lists for it, and hands it to the package installer. The first time, Android asks to allow installing apps from Streaming Enhanced. Before Android 12, Android also asks to confirm each update; from Android 12, the app updates itself without asking (`UPDATE_PACKAGES_WITHOUT_USER_ACTION`). Android stops the app to replace it, and the TV shows its home screen; Android does not let the app open itself again. Android installs an update only if it is signed with the same key as the installed app, so every release must use the same key.

Debug builds are signed with your local debug key and do not look for updates, unless you test the updater: build with `-PupdateApiUrl=http://10.0.2.2:<port>` and serve `/git/matching-refs/tags/android-v` and `/releases/tags/android-v<version>` in the format of the [GitHub API](https://docs.github.com/en/rest/git/refs#list-matching-references) from your computer, plus the APKs they link to. Debug builds allow plain http to `10.0.2.2` (the emulator's host) for this.

## Releasing

Once, create the release key and keep it safe. Losing it means installed apps cannot be updated anymore; users would have to uninstall and lose their settings.

```sh
keytool -genkeypair -v -keystore streaming-enhanced-release.jks -alias streaming-enhanced -keyalg RSA -keysize 4096 -validity 10000
```

Then add these repository secrets (Settings → Secrets and variables → Actions): `ANDROID_KEYSTORE_BASE64` (the `.jks` file in base64), `ANDROID_KEYSTORE_PASSWORD`, `ANDROID_KEY_ALIAS`, `ANDROID_KEY_PASSWORD`, `TMDB_TOKEN` and `MAL_CLIENT_ID`.

For each release:

1. Raise `appVersion` in `app/build.gradle.kts` (the version code follows from it), add a `# <version>` section to `CHANGELOG.md` and commit.
2. Tag the commit and push the tag: `git tag android-v1.1.1 && git push origin android-v1.1.1`.
3. The "Android release" workflow builds the signed APK and creates the release with `StreamingEnhanced-<version>.apk` and the changelog section as notes. It fails if `CHANGELOG.md` has no section for the version.

To build a signed APK locally, put the same values in `android-app/keystore.properties` (ignored by git) as `ANDROID_KEYSTORE_FILE` (relative to `android-app/`), `ANDROID_KEYSTORE_PASSWORD`, `ANDROID_KEY_ALIAS` and `ANDROID_KEY_PASSWORD`, and run `./gradlew assembleRelease`.

## Limits

- The sites get the desktop Chrome user agent for Windows. With Linux instead, Prime Video plays at most 480p. Video quality can be lower than in the official apps, because the WebView only offers Widevine L3 (see [Video quality](#video-quality) and [DRM](#drm)).
- Netflix is not supported. Its player uses Widevine for its own key exchange, and Netflix's servers reject Android's Widevine for the web player (error M7111-1957-205064, "Invalid device state for renewal"). Tested with the Windows user agent and with a consistent Linux identity (user agent, client hints and `navigator.platform`).
- Paramount+ is not supported. Its sign-in page answers 403 to the desktop user agent, and also for a signed-in account its license server answers 403 ("The clients' platform status (noVerification) is restricted") and the player shows error 3304. The emulator and a Chromecast with Google TV get the same answer. With the WebView's own user agent, the site opens the Play Store instead of the player.
- Some sites redirect to `http://` (Disney+). The app loads those over `https://` and never loads unencrypted pages.
- Accounts often only work on the site of their country: Prime Video (primevideo.com or amazon.com, .de, .co.uk, .co.jp) and Disney+ (disneyplus.com or hotstar.com). The app asks for the site the first time a service opens, and it can be changed in the service's settings.

### Video quality

The highest quality each service played, measured in December 2026 with the playback diagnostics on the `Television_1080p` emulator (Android 14, WebView 158). Other titles, accounts and devices can get less.

| Service     | Highest quality in the app | Video size | Title                  | Usual limit of the cheapest plan |
| ----------- | -------------------------- | ---------- | ---------------------- | -------------------------------- |
| Prime Video | **1080p**                  | 1920x960   | Reacher S2 E1          | 1080p (with ads, US)             |
| Crunchyroll | **1080p**                  | 1920x1080  | Shangri-La Frontier E1 | 1080p (Fan)                      |
| HBO Max     | **720p**                   | 1280x534   | Dune                   | 1080p (Basic with Ads)           |
| Disney+     | **480p**                   | 854x480    | Top Gun: Maverick      | 1080p (Standard with Ads)        |

The plan limits were looked up in December 2026, not tested, and apply to devices the service fully supports. They can differ by country: Prime Video limited its plan with ads to 1080p in the US in April 2026, and included 4K before.

What the sites saw of the browser in this test. The app only replaces the user agent, the rest comes from the WebView:

| Property                        | Value                                                                                                                  |
| ------------------------------- | ---------------------------------------------------------------------------------------------------------------------- |
| `navigator.userAgent`           | `Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.8127.92 Safari/537.36` |
| `navigator.platform`            | `Linux i686` (from the emulator's processor, other devices differ)                                                     |
| `navigator.vendor`              | `Google Inc.`                                                                                                          |
| `navigator.userAgentData`       | Chromium 158, Not.A/Brand 24, Android WebView 158; platform `Android`; `mobile: true`                                 |
| `navigator.maxTouchPoints`      | `5`                                                                                                                    |
| `navigator.hardwareConcurrency` | `4`                                                                                                                    |
| `navigator.deviceMemory`        | `2`                                                                                                                    |
| `screen`                        | 960x540 at a `devicePixelRatio` of 2                                                                                   |
| Codecs                          | H.264, HEVC, VP9, AV1                                                                                                  |
| Widevine robustness             | `SW_SECURE_CRYPTO`                                                                                                     |

### DRM

The app only gets Widevine L3 (software), also on devices with L1 (hardware). Measured in December 2026 on a Chromecast with Google TV (4K, Android 14) with WebView 159 and GeckoView 162, Firefox's engine:

|                               | Device                         | WebView    | GeckoView          |
| ----------------------------- | ------------------------------ | ---------- | ------------------ |
| Widevine level                | **L1**                         | **L3**     | **L3**             |
| `SW_SECURE_CRYPTO`            |                                | Accepted   | Accepted           |
| `SW_SECURE_DECODE`            |                                | Rejected   | Accepted, still L3 |
| `HW_SECURE_CRYPTO` and higher |                                | Rejected   | Rejected           |
| HDCP                          | 2.3                            | Restricted | Not tested         |
| Secure hardware decoders      | H.264, HEVC, VP9, Dolby Vision | Not used   | Not used           |

- WebView turns off the overlay video that Chromium needs for hardware DRM ([`aw_field_trials.cc`](https://chromium.googlesource.com/chromium/src/+/refs/heads/main/android_webview/browser/aw_field_trials.cc), [`key_system_support_android.cc`](https://chromium.googlesource.com/chromium/src/+/refs/heads/main/content/browser/media/key_system_support_android.cc)). An app cannot turn it on.
- GeckoView always sets L3 on Android ([`GeckoMediaDrmBridge.java`](https://github.com/mozilla-firefox/firefox/blob/main/mobile/android/geckoview/src/main/java/org/mozilla/gecko/media/GeckoMediaDrmBridge.java)), so replacing the WebView with it would not help.
- Chrome for Android supports L1, but an app cannot embed it and run the content scripts.
