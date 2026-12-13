<div align="center">
<img src="docs/icons/NetflixAmazon%20Auto-Skip.svg" height="80rem">

# Streaming enhanced ![Project Version](https://img.shields.io/badge/dynamic/json?url=https%3A%2F%2Fraw.githubusercontent.com%2FDreamlinerm%2FNetflix-Prime-Auto-Skip%2Fmain%2Fpackage.json&query=version&label=Version)

## Skip ads, intros and credits, and see ratings at a glance

<a href="https://addons.mozilla.org/firefox/addon/netflix-prime-auto-skip/">
<img src="docs/Logos/firefox.svg" width="20px">
<img src="https://img.shields.io/amo/users/NetflixPrime@Autoskip.io" >
<img src="https://img.shields.io/amo/dw/NetflixPrime@Autoskip.io" >
<img alt="Mozilla Add-on Rating" src="https://img.shields.io/amo/rating/NetflixPrime%40Autoskip.io">
</a>
<br>
<a href="https://chromewebstore.google.com/detail/streaming-enhanced-netfli/akaimhgappllmlkadblbdknhbfghdgle">
<img src="docs/Logos/chrome.svg" width="20px">
<img src="https://img.shields.io/chrome-web-store/users/akaimhgappllmlkadblbdknhbfghdgle" >
<img alt="Chrome Web Store Rating" src="https://img.shields.io/chrome-web-store/rating/akaimhgappllmlkadblbdknhbfghdgle">
</a>
<br>
<img alt="GitHub commit activity" src="https://img.shields.io/github/commit-activity/m/Dreamlinerm/Netflix-Prime-Auto-Skip">
<img alt="Development Time" src="https://img.shields.io/badge/dynamic/json?url=https%3A%2F%2Fraw.githubusercontent.com%2FDreamlinerm%2FNetflix-Prime-Auto-Skip%2Frefs%2Fheads%2Fmain%2FauthorHours.json&query=time&label=Approx%20Dev%20Time%20(Owner)">
<br>
<a href="https://discord.gg/5fBYathA7d">
<img src="https://img.shields.io/badge/Discord_Server-5a5a5a?logo=discord" width="200">
</a>
</div>

---

## Download & Install

<a href="https://addons.mozilla.org/firefox/addon/netflix-prime-auto-skip/"><img src="docs/Logos/download button/firefox.png" alt="Get Streaming enhanced for Firefox"/>
<a href="https://chromewebstore.google.com/detail/streaming-enhanced-netfli/akaimhgappllmlkadblbdknhbfghdgle"><img src="docs/Logos/download button/chrome.png" alt="Get Streaming enhanced for Chromium"/>
<a href="https://microsoftedge.microsoft.com/addons/detail/streaming-enhanced-netfli/dhfpagghjamocfaaignghcljfpppelff"><img src="docs/Logos/download button/microsoft.png" alt="Get Streaming enhanced for Edge"/>

## Install on Android

<div style="display:flex">
                <a href="https://addons.mozilla.org/firefox/addon/netflix-prime-auto-skip/">
                <img src="docs/Logos/firefox.svg" height="64px" alt="firefox">
                </a>
                <a href="https://play.google.com/store/apps/details?id=com.kiwibrowser.browser">
                <img src="docs/Logos/kiwi.webp" height="64px">
                </a>
</div>

Download [Firefox](https://addons.mozilla.org/firefox/addon/netflix-prime-auto-skip/), [Kiwi Browser](https://play.google.com/store/apps/details?id=com.kiwibrowser.browser) or similar to be able to install the firefox/chrome extension.

The DRM for each streaming service will be installed automatically when a video started for the first time and you may need to reload the page once.

## Install on Android TV (beta)

> [!WARNING]
> The Android TV app is in beta. Expect bugs, and please report them in the [issues](https://github.com/Dreamlinerm/Netflix-Prime-Auto-Skip/issues).

The app opens the streaming websites with the extension's features built in, and you control them with the remote. It needs Android TV or Google TV 8.0 or newer. It supports Prime Video, Disney+, Crunchyroll, HBO Max and Paramount+, but not Netflix.

1. Download `StreamingEnhanced-<version>.apk` from the newest Android release on the [releases page](https://github.com/Dreamlinerm/Netflix-Prime-Auto-Skip/releases?q=android-v&expanded=true) (tagged `android-v…`).
2. Get the APK onto your TV, for example:
   - With the [Downloader](https://play.google.com/store/apps/details?id=com.esaba.downloader) app from the Play Store: enter the APK's download link and install it.
   - From a computer with [adb](https://developer.android.com/tools/adb) (turn on developer options and USB or network debugging on the TV): `adb connect <tv-ip>`, then `adb install StreamingEnhanced-<version>.apk`.
3. When Android asks, allow the app you install with (Downloader, or the file manager) to install unknown apps.

<details>
  <summary>Using the remote:</summary>


- The arrow keys move between buttons and titles, and OK opens them.
- Hold OK to switch between the arrow key navigation and a mouse cursor.
- In the player, Left and Right seek, OK pauses, and Up or Down show the controls.
- Hold Back to return to the app's home screen, where the settings are.

Video quality depends on your TV's DRM support in its web view and can be lower than in the official apps.

</details>

### Supported Streaming Services

<p align="center">
  <img src="docs/Logos/netflix.svg" width="14.5%" align="middle" alt="Netflix">&ensp;
  <img src="docs/Logos/prime-video.svg" width="13%" align="middle" alt="Prime Video">&ensp;
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/Logos/disney.svg">
    <img src="docs/Logos/disney-dark.svg" width="10.5%" align="middle" alt="Disney+">
  </picture>&ensp;
  <img src="docs/Logos/crunchyroll.svg" width="14.5%" align="middle" alt="Crunchyroll">&ensp;
  <img src="docs/Logos/max.svg" width="14.5%" align="middle" alt="HBO Max">&ensp;
  <img src="docs/Logos/Paramount_Plus.svg" width="10.5%" align="middle" alt="Paramount+">
</p>
<p align="center">Disney+ includes Hotstar and STAR+.</p>
<details>
  <summary>The above logos as text</summary>

  | Netflix | Prime Video | Disney+ (Hotstar, STAR+) | Crunchyroll | HBO Max | Paramount+ |
  | ------- | ----------- | ------------------------ | ----------- | ------- | ---------- |
  | ✅       | ✅           | ✅                        | ✅           | ✅       | ✅          |

</details>

## Table of Contents

- [Install on Android TV (beta)](#install-on-android-tv-beta)
- [Android Compatibility](#android-compatibility)
- [Contributing to Translation](#contributing-to-translation)
- [Features](#-features)
- [Ratings explanation](#ratings)
- [Implemented Feature Overview](#implemented-feature-overview)
- [Develop the Extension](#develop-the-extension)
- [Changelog](./CHANGELOG.md)

## Android Compatibility

| Netflix | Prime Video                 | Disney+ (Hotstar, STAR+)    | Crunchyroll | HBO Max | Paramount+ |
| ------- | --------------------------- | --------------------------- | ----------- | ------- | ---------- |
| ❌      | ✅(tweaked Desktop Website) | ✅(default Desktop Website) | ✅          | ✅      | ✅         |

## Contributing to Translation

We welcome contributions to the translation of the extension. If you're interested in helping us translate the extension to your language look [here](https://github.com/Dreamlinerm/Netflix-Prime-Auto-Skip/wiki/Add-or-Fix-Language-Localization).

Browser extension metadata and packaged `_locales/<language>/messages.json` catalogs are generated from `src/locales/*.json` during both browser builds. The catalogs include only `extensionName` and `extensionDescription`; the extension UI continues to use its existing i18n module.

<!-- description -->

Skip ads, intros and credits, and see ratings at a glance.

Turn each feature on or off, for all services or just one.

## ✨ Features

- Skip ads
- Skip intros & recaps
- Skip credits, or always watch them
- Show TMDB ratings on every movie and series (MyAnimeList ratings on Crunchyroll)
- Hide titles you are not interested in
- Adjust the playback speed (keyboard shortcuts: s, d)
- Play automatically when you go fullscreen
- Go fullscreen with a double click
- Scroll to change the volume

Platform-specific features:

- Netflix:
    - Automatically selects your last-used profile
    - Blocks the “Are you still watching?” prompt
    - Removes games from Netflix

- Prime Video:
    - Skips self-promotional ads for Prime Video productions
    - Always uses the default audio track, so your last audio language does not carry over to the next title
    - Removes paid movies and series from the home page
    - Hides the X-Ray quick view over the video
    - Removes the blur effect when hovering over videos

- Disney+ (Hotstar, STAR+):
    - Skips self-promotional ads

- Crunchyroll:
    - Automatically selects your last-used profile
    - Release calendar: shows upcoming episode air times, marks episodes as watched, and saves your filter settings so they are applied again automatically
    - Expands the video to fill the whole window

Supported streaming services:

- Netflix
- Prime Video
- Disney+ (Hotstar, STAR+)
- Crunchyroll
- HBO Max
- Paramount+

On Android, the extension works in Firefox (desktop mode) on all of these services except Netflix.

Something not working?
Streaming sites change their pages from time to time, which can break a feature. Please report it on the [GitHub issue tracker](https://github.com/Dreamlinerm/Netflix-Prime-Auto-Skip/issues) and I will fix it as soon as I can.

## ☔ Safe & Open Source
No account and no tracking. Your settings stay in your browser. To show ratings, titles are looked up on TMDB and MyAnimeList. The code is open source on [GitHub](https://github.com/Dreamlinerm/Netflix-Prime-Auto-Skip), feel free to explore it or contribute.

## 💕 Enjoying Streaming enhanced?
Please leave a review, it helps others find the extension. If you would like to support further development, you can buy me a [coffee](https://streaming.krebber.dev/donate).

## Disclaimer
All product names and trademarks belong to their respective owners. This extension is not affiliated with any streaming service.


<!-- descriptionEnd -->

## Languages

Features in other supported languages:

- [Deutsch](docs/storeDescriptions/de.md)
- [Français](docs/storeDescriptions/fr.md)
- [Español](docs/storeDescriptions/es.md)
- [Português](docs/storeDescriptions/pt.md)
- [Português (Brasil)](docs/storeDescriptions/pt_BR.md)
- [Italiano](docs/storeDescriptions/it.md)
- [日本語](docs/storeDescriptions/ja.md)
- [Polski](docs/storeDescriptions/pl.md)
- [Svenska](docs/storeDescriptions/sv.md)
- [简体中文](docs/storeDescriptions/zh_CN.md)
- [繁體中文](docs/storeDescriptions/zh_TW.md)
- [한국어](docs/storeDescriptions/ko.md)
- [Türkçe](docs/storeDescriptions/tr.md)

### Skip Credits, Watch Credits

Skip Credits and Watch Credits are mutually exclusive, but you can turn both of them off. One always skips the credits and the other always watches them. If both are turned off, the streaming service's own skip credits button is shown as usual.

<img src="docs/Logos/svg/settings.svg" alt="Settings Preview">

## Ratings

- Click on Rating to go to the TMDB page of the movie.

- The ratings are gathered from the TMDB API. Ratings are refreshed every month.
- If there is no score they are refreshed once per day. If the movie is newer than 50 days and has less than 100 votes it will get refreshed every 3 days.
- Currently, the ratings API is free for non commercial use, but as more users use the extension, it may be necessary to make this feature paid or remove it.

| Rating                                             | Explanation             |
| -------------------------------------------------- | ----------------------- |
| ?                                                  | Title not found         |
| <img src="docs/Logos/greyBox.svg" height="20px">   | ? or less than 30 votes |
| <img src="docs/Logos/redBox.svg" height="20px">    | <= 5.5 stars            |
| <img src="docs/Logos/yellowBox.svg" height="20px"> | <= 7 stars              |
| <img src="docs/Logos/greenBox.svg" height="20px">  | >7 stars                |

## Implemented Feature Overview

| abbrev.  | definition                                            |
| -------- | ----------------------------------------------------- |
| ✅       | Implemented                                           |
| ➖       | Not available                                         |
| ❌       | Not implemented                                       |
| ?        | don't know if necessary                               |
| (Ublock) | blocked by Ublock Origin, but can be used as fallback |

| Feature                    | Netflix | Prime Video | Disney+                  | Crunchyroll          | HBO Max    | Paramount+ |
| -------------------------- | ------- | ----------- | ------------------------ | -------------------- | ---------- | ---------- |
| Intro                      | ✅      | ✅          | ✅                       | ✅                   | ✅         | ✅         |
| Recaps                     | ✅      | ✅          | ✅                       | ?                    | ✅         | ?          |
| Credits                    | ✅      | ✅          | ✅                       | ✅                   | ✅         | ✅         |
| Ads                        | ✅      | ✅(Ublock)  | ✅                       | ❌(Ublock)           | ❌(Ublock) | ✅(Ublock) |
| Add Speed Slider           | ✅      | ✅          | ✅                       | ✅                   | ✅         | ✅         |
| Play on Fullscreen         | ✅      | ✅          | ✅                       | ✅                   | ✅         | ✅         |
| fullscreen on double click | ➖      | ✅          | ➖                       | ✅                   | ✅         | ✅         |
| Scroll for volume          | ✅      | ✅          | ✅                       | ✅                   | ❌         | ❌         |
| TMDB Rating                | ✅      | ✅          | ✅                       | ✅(MAL)              | ✅         | ✅         |
| Hide Show button           | ✅      | ✅          | ✅                       | ❌                   | ❌         | ❌         |

<details>
  <summary>Recap links for shows</summary>

| Feature | Netflix                                                    | Prime Video                                                      | Disney+ (Hotstar, STAR+)                                                                           |
| ------- | ---------------------------------------------------------- | ---------------------------------------------------------------- | -------------------------------------------------------------------------------------------------- |
| Recaps  | [Outer Banks S2E1](https://www.netflix.com/watch/81274622) | [lucifer S3E3](https://www.amazon.de/gp/video/detail/B07FMF18GN) | [Criminal Minds S1E2](https://www.disneyplus.com/en-gb/video/efe020f1-7a23-42b5-a330-b193eef8531b) |

</details>

## Develop the Extension

### Setup

- `npm install` install all required packages
- `npm run build` build firefox and chrome zip files for release.

This extension is based on the template [vite-vue3-browser-extension-v3](https://github.com/mubaidr/vite-vue3-browser-extension-v3)

### Building with live reload

- `npm run dev` build both chrome and firefox files
- `npm run dev:chrome` build only chrome files
- `npm run dev:firefox` build only firefox files

### Open in Browser with live reload

- `npm run web-ext` Open in firefox.
- `npm run chrome` Open in chrome.
- `npm run firefox` Open in firefox with permanent firefox profile
- `npm run start-android` start on firefox android

### Running unit tests

- `npm run test` run all tests with live reload
- `npm run test:coverage` run coverage report

### Formatting and Linting Commands

- `npm run format` run prettier on all files
- `npm run lint` run esLint
- `npm run lint:manifest` web-ext lint manifest files

Further documentation is [here](develop.md)

## Open the Extension without web-ext/live reload

### Chrome

To run the extension in Chrome, build it with `npm run build:chrome` (or `npm run dev:chrome` for live rebuilds) and load the `dist/chrome` folder as an unpacked extension. Every time the code changes, you have to reload the extension on the extensions page manually.

### Firefox

Just like in Chrome, you can temporarily load the extension by going to `about:addons`, clicking on the gear icon and then `Install Add-ons From File`. Then you can load the `dist/firefox` folder as a temporary extension.

## Changelog

You can see the [Changelog](./CHANGELOG.md) here or the extension settings.
