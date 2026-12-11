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

android {
    namespace = "dev.krebber.streamingenhanced"
    compileSdk = 35

    defaultConfig {
        applicationId = "dev.krebber.streamingenhanced"
        minSdk = 26
        targetSdk = 35
        versionCode = 2
        versionName = "2.0.0"

        buildConfigField("String", "TMDB_TOKEN", "\"${envValue("TMDB_TOKEN")}\"")
        buildConfigField("String", "MAL_CLIENT_ID", "\"${envValue("MAL_CLIENT_ID")}\"")
    }

    buildTypes {
        release {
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
