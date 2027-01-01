# Streaming Enhanced for Android TV

Watch your streaming services on your TV with the features of the browser extension: it skips ads, intros and credits, shows ratings, and works with the remote.

[**⬇ Download the latest APK**](https://github.com/Dreamlinerm/Netflix-Prime-Auto-Skip/releases/latest) | [Install](#install) | [Using the remote](#using-the-remote) | [Troubleshooting](#troubleshooting) | [Development](#development)

> [!WARNING]
> The app is in beta. Expect bugs, and please report them in the [issues](https://github.com/Dreamlinerm/Netflix-Prime-Auto-Skip/issues).

## Supported streaming services

<p align="center">
  <img src="../docs/Logos/prime-video.svg" width="18%" align="middle" alt="Prime Video">&ensp;
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="../docs/Logos/disney.svg">
    <img src="../docs/Logos/disney-dark.svg" width="18%" align="middle" alt="Disney+">
  </picture>&ensp;
  <img src="../docs/Logos/crunchyroll.svg" width="18%" align="middle" alt="Crunchyroll">&ensp;
  <img src="../docs/Logos/max.svg" width="18%" align="middle" alt="HBO Max">
</p>

Netflix and Paramount+ do not work, because their servers refuse to play videos in the app.

## Supported devices

- **Supported:** TVs, sticks and boxes with Android TV or Google TV, version 8.0 or newer.
- **Not supported:** TVs without Android, such as Samsung (Tizen), LG (webOS) and Apple TV. You can connect an Android TV stick or box to them.

## Install

> [!IMPORTANT]
> Only download the app from this repository's releases. It is not in any app store, and copies on other sites may contain malware.

You only need to do this once, since the app [finds its own updates](#updating). Choose one of these ways:

<details open>
  <summary><b>Downloader app (easiest, no other device needed)</b></summary>

1. Install [Downloader by AFTVnews](https://play.google.com/store/apps/details?id=com.esaba.downloader) from the Play Store on your TV.
2. [Allow Downloader to install unknown apps](#allow-unknown-apps).
3. Open Downloader and enter this address:

   ```text
   github.com/Dreamlinerm/Netflix-Prime-Auto-Skip/releases/latest
   ```

4. On the page that opens, select `StreamingEnhanced-<version>.apk` under "Assets", then "Install". If Downloader cannot open web pages on your TV, enter the full link of the APK instead.

Tip: with the Google TV app on your phone as the remote, you can type the address on the phone.

</details>

<details>
  <summary><b>Send the APK from your phone or computer</b></summary>

1. Install [Send Files to TV](https://sendfilestotv.app/) on your TV and on your phone or computer. Both must be in the same network.
2. [Allow Send Files to TV to install unknown apps](#allow-unknown-apps) on the TV.
3. [Download the APK](https://github.com/Dreamlinerm/Netflix-Prime-Auto-Skip/releases/latest) on your phone or computer and send it to the TV.
4. Open the received file on the TV. If nothing happens, open it with a file manager such as [X-plore](https://play.google.com/store/apps/details?id=com.lonelycatgames.Xplore), which then needs the same permission.

</details>

<details>
  <summary><b>USB stick</b></summary>

1. Install a file manager such as [X-plore](https://play.google.com/store/apps/details?id=com.lonelycatgames.Xplore) on your TV and [allow it to install unknown apps](#allow-unknown-apps).
2. [Download the APK](https://github.com/Dreamlinerm/Netflix-Prime-Auto-Skip/releases/latest) on your computer, copy it to a USB stick and plug the stick into your TV.
3. Open the APK with the file manager.

</details>

<details>
  <summary><b>ADB (advanced)</b></summary>

1. Install [adb](https://developer.android.com/tools/adb) on your computer and [download the APK](https://github.com/Dreamlinerm/Netflix-Prime-Auto-Skip/releases/latest).
2. On the TV, [turn on the developer options](#turn-on-the-developer-options), and in them USB or network debugging.
3. Connect and install, and confirm the connection on the TV when it asks:

   ```sh
   adb connect <tv-ip>
   adb install StreamingEnhanced-<version>.apk
   ```

If your TV only offers "Wireless debugging", pair first with `adb pair <tv-ip>:<port>` and the code it shows, then connect to the address and port on that screen.

</details>

### Allow unknown apps

Android blocks apps from outside the Play Store until you allow the app you install with. Go to _Settings > Apps > Security & restrictions > Unknown sources_ and turn on that app. The names of the menus differ between devices.

If the setting is missing or grayed out, such as on the Chromecast with Google TV, turn on the developer options first.

### Turn on the developer options

Go to _Settings > System > About_ and press OK on _Android TV OS build_ until a message says that you are a developer.

### Updating

When there is a new version, the app's home screen shows an "Update to …" button. Select it, and allow Streaming Enhanced to install apps if Android asks. The app closes to update, so open it again afterwards. Your settings are kept.

## Using the remote

| Button                | What it does                                            |
| --------------------- | ------------------------------------------------------- |
| Arrow keys            | Move between buttons and titles                         |
| OK                    | Open the highlighted button or title                    |
| Hold OK               | Switch between the highlight and a mouse cursor         |
| Left / Right (player) | Seek                                                    |
| OK (player)           | Play or pause                                           |
| Up / Down (player)    | Show the controls                                       |
| Back                  | Close the player or go back                             |
| Hold Back             | Return to the app's home screen, where the settings are |
| Menu                  | Open the settings of the current service                |

If the highlight cannot reach a button, hold OK and use the mouse cursor.

## Troubleshooting

- **The installation fails:** free up some storage on the TV and download the APK again, as the download may be incomplete.
- **"App not installed" when updating by hand:** the installed app may come from another source, such as a build of your own. Uninstall it first. This deletes its settings.
- **You cannot sign in, or your titles are missing:** Prime Video and Disney+ accounts often only work on the site of their country. Change the site in the settings of the service.
- **The video quality is low:** this is a limit of the app, see [Video quality](#video-quality).
- **A video does not play:** turn on "Playback diagnostics" at the bottom of the General settings, start the video, and add a photo of the screen to your report.
- **Something else:** search the [issues](https://github.com/Dreamlinerm/Netflix-Prime-Auto-Skip/issues) or ask on [Discord](https://discord.gg/5fBYathA7d).

### Video quality

Android does not let the app use the TV's hardware copy protection (DRM), so some services send a lower quality than to their own apps. The highest quality measured in December 2026 on an emulator; your device, plan and title can make a difference:

| Prime Video | Crunchyroll | HBO Max | Disney+ |
| ----------- | ----------- | ------- | ------- |
| 1080p       | 1080p       | 720p    | 480p    |

## Development

The app opens the streaming sites in a WebView and runs the extension's content scripts (`src/content-script`) on them.

| Where                     | What it does                                                                              |
| ------------------------- | ----------------------------------------------------------------------------------------- |
| `scripts/buildAndroid.ts` | Bundles the content scripts and default settings into the app. Gradle runs it every build |
| `src/android/`            | Scripts only for the app: replacements for the extension APIs, remote control, speed-ups  |
| `LauncherActivity`        | Home screen with the services and settings                                                |
| `BrowserActivity`         | The WebView that opens a site and injects the scripts                                     |
| `ExtensionBridge`         | Gives the scripts storage and access to the ratings APIs                                  |
| `MousePointer`            | Sends real mouse events, as some players ignore simulated ones                            |
| `AppUpdater`              | Finds, checks and installs new releases                                                   |

The Kotlin classes are in `app/src/main/java/dev/krebber/streamingenhanced/`.

### Build and run

You need JDK 17 or newer, and a `.env` in the repository root with `TMDB_TOKEN` and `MAL_CLIENT_ID` for the ratings.

```sh
cd android-app
./gradlew assembleDebug
adb install -r app/build/outputs/apk/debug/app-debug.apk
```

To debug a site in the app, open `chrome://inspect` in Chrome.

Debug builds do not look for updates. To test the updater, build with `-PupdateApiUrl=http://10.0.2.2:<port>` and serve `/git/matching-refs/tags/android-v` and `/releases/tags/android-v<version>` on your computer, in the format of the GitHub API.

### Releasing

1. Raise `appVersion` in `app/build.gradle.kts`, add a `# <version>` section to `CHANGELOG.md` and commit.
2. Push a tag with the same version: `git tag android-v<version>`, then `git push origin android-v<version>`.

The "Android release" workflow then builds the signed APK and publishes the release. Installed apps offer it as an update.

<details>
  <summary>Signing key (set up once)</summary>

Android only installs updates signed with the same key. If the key is lost, users have to uninstall the app and lose their settings, so keep a backup.

```sh
keytool -genkeypair -v -keystore streaming-enhanced-release.jks -alias streaming-enhanced -keyalg RSA -keysize 4096 -validity 10000
```

Add these repository secrets: `ANDROID_KEYSTORE_BASE64` (the `.jks` file in base64), `ANDROID_KEYSTORE_PASSWORD`, `ANDROID_KEY_ALIAS`, `ANDROID_KEY_PASSWORD`, `TMDB_TOKEN` and `MAL_CLIENT_ID`.

To build a signed APK locally, put `ANDROID_KEYSTORE_FILE` (path relative to `android-app/`), `ANDROID_KEYSTORE_PASSWORD`, `ANDROID_KEY_ALIAS` and `ANDROID_KEY_PASSWORD` in `android-app/keystore.properties` and run `./gradlew assembleRelease`.

</details>

### Known limits

- **DRM:** a WebView only gets Widevine L3, even on devices with L1. GeckoView has the same limit, so switching to it would not help.
- **Netflix:** its servers reject Android's Widevine for the web player (error M7111-1957-205064).
- **Paramount+:** its license server rejects the app (error 3304), and its sign-in page answers 403.
- **User agent:** the app identifies as Chrome on Windows. With Linux, Prime Video plays at most 480p.
