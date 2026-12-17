import java.util.Properties

plugins {
    id("com.android.application")
    id("org.jetbrains.kotlin.android")
    id("org.jetbrains.kotlin.plugin.compose")
}

// The repository root holds the extension, whose content scripts the app injects.
val extensionRoot: File = rootDir.parentFile

// TMDB and MyAnimeList credentials come from the extension's .env, as in the extension build.
val env = Properties().apply {
    val file = extensionRoot.resolve(".env")
    if (file.exists()) file.inputStream().use { load(it) }
}
fun envValue(key: String): String = (System.getenv(key) ?: env.getProperty(key) ?: "").trim().trim('"')

// The release key: an update installs only when it is signed with the same key as the
// installed app. Kept outside the repository, in keystore.properties or the environment.
val keystore = Properties().apply {
    val file = rootDir.resolve("keystore.properties")
    if (file.exists()) file.inputStream().use { load(it) }
}
fun keystoreValue(key: String): String? = System.getenv(key) ?: keystore.getProperty(key)

// The only place for the version: releases are tagged android-v<versionName>, and the
// version code follows from it (1.2.3 → 10203).
val appVersion = "1.1.2"
val appVersionCode = appVersion.split(".").map { it.toInt() }.let { (major, minor, patch) ->
    major * 10000 + minor * 100 + patch
}

// GitHub repository whose releases the app updates from.
val updateRepository = "Dreamlinerm/Netflix-Prime-Auto-Skip"

android {
    namespace = "dev.krebber.streamingenhanced"
    compileSdk = 35

    defaultConfig {
        applicationId = "dev.krebber.streamingenhanced"
        minSdk = 26
        targetSdk = 35
        versionCode = appVersionCode
        versionName = appVersion

        buildConfigField("String", "TMDB_TOKEN", "\"${envValue("TMDB_TOKEN")}\"")
        buildConfigField("String", "MAL_CLIENT_ID", "\"${envValue("MAL_CLIENT_ID")}\"")
        // Debug builds can read releases from elsewhere to test updates: -PupdateFeedUrl=…
        val updateFeedUrl = (findProperty("updateFeedUrl") as String?)
            ?: "https://api.github.com/repos/$updateRepository/releases?per_page=100"
        buildConfigField("String", "UPDATE_FEED_URL", "\"$updateFeedUrl\"")
    }

    signingConfigs {
        create("release") {
            // Relative paths start at android-app/.
            keystoreValue("ANDROID_KEYSTORE_FILE")?.let { storeFile = rootProject.file(it) }
            storePassword = keystoreValue("ANDROID_KEYSTORE_PASSWORD")
            keyAlias = keystoreValue("ANDROID_KEY_ALIAS")
            keyPassword = keystoreValue("ANDROID_KEY_PASSWORD")
        }
    }

    buildTypes {
        debug {
            // Debug builds are signed with another key and cannot install releases: they only
            // look for updates when testing with -PupdateFeedUrl.
            buildConfigField("boolean", "UPDATE_CHECKS", hasProperty("updateFeedUrl").toString())
        }
        release {
            buildConfigField("boolean", "UPDATE_CHECKS", "true")
            // Without the key, the release APK is left unsigned.
            if (keystoreValue("ANDROID_KEYSTORE_FILE") != null) signingConfig = signingConfigs.getByName("release")
            isMinifyEnabled = true
            proguardFiles(getDefaultProguardFile("proguard-android-optimize.txt"), "proguard-rules.pro")
        }
    }
    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }
    kotlinOptions {
        jvmTarget = "17"
    }
    buildFeatures {
        compose = true
        buildConfig = true
    }
    packaging {
        resources {
            excludes += "/META-INF/{AL2.0,LGPL2.1}"
        }
    }
}

// Builds src/content-script into app/src/main/assets/extension (npm run build:android).
// Pass -PskipExtensionScripts to use the scripts that are already there.
val buildExtensionScripts by tasks.registering(Exec::class) {
    group = "build"
    description = "Bundles the extension's content scripts for the app."
    workingDir = extensionRoot
    val npm = if (System.getProperty("os.name").lowercase().contains("windows")) "npm.cmd" else "npm"
    commandLine(npm, "run", "build:android")
    inputs.dir(extensionRoot.resolve("src/content-script"))
    inputs.dir(extensionRoot.resolve("src/android"))
    inputs.dir(extensionRoot.resolve("src/locales"))
    inputs.file(extensionRoot.resolve("src/stores/storeTypes.ts"))
    inputs.file(extensionRoot.resolve("scripts/buildAndroid.ts"))
    outputs.dir(layout.projectDirectory.dir("src/main/assets/extension"))
    onlyIf { !project.hasProperty("skipExtensionScripts") }
}
tasks.named("preBuild") { dependsOn(buildExtensionScripts) }

dependencies {
    implementation("androidx.core:core-ktx:1.15.0")
    implementation("androidx.activity:activity-compose:1.9.3")
    implementation("androidx.webkit:webkit:1.12.1")
    implementation(platform("androidx.compose:compose-bom:2025.01.01"))
    implementation("androidx.compose.ui:ui")
    implementation("androidx.compose.foundation:foundation")
    implementation("androidx.compose.ui:ui-tooling-preview")
    implementation("androidx.tv:tv-material:1.0.0")
    debugImplementation("androidx.compose.ui:ui-tooling")
}
