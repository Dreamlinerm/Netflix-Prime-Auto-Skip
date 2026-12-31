// Builds the content scripts for the Android TV app (android-app/) from src/content-script.
// Each script becomes one self-contained IIFE in android-app/app/src/main/assets/extension,
// with webextension-polyfill and webext-bridge replaced by shims that talk to the app.
// Also writes settings.json: the default settings and their labels for the app's settings screen.
import fs from "node:fs"
import path from "node:path"
import { fileURLToPath } from "node:url"
import { build } from "vite"
import AutoImport from "unplugin-auto-import/vite"
import { defaultSettings } from "../src/stores/storeTypes"
import { androidDefaultSettings } from "../src/android/android-defaults"

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..")
const src = path.join(root, "src")
const outDir = path.join(root, "android-app/app/src/main/assets/extension")

// Service scripts only run in the top frame after the DOM is parsed, like content scripts
// with the default run_at "document_idle". The app injects them at document start.
const entries: Record<string, string> = {
	amazon: "src/content-script/amazon.ts",
	disney: "src/content-script/disney.ts",
	crunchyroll: "src/content-script/crunchyroll.ts",
	max: "src/content-script/max.ts",
	"tv-navigation": "src/android/tv-navigation.ts",
	diagnostics: "src/android/diagnostics.ts",
	"amazon-performance": "src/android/amazon-performance.ts",
}

// Scripts that must run before the site's own scripts, not after the DOM is parsed.
const documentStart = new Set(["diagnostics", "amazon-performance"])

// Settings groups shown in the app, in this order. Netflix and Paramount+ are left out: their
// servers reject the WebView's Widevine, so their videos do not play in the app.
const settingsGroups = ["Amazon", "Disney", "Crunchyroll", "HBO", "Video"] as const

async function buildEntry(name: string, entry: string) {
	await build({
		configFile: false,
		logLevel: "warn",
		resolve: {
			alias: [
				{ find: /^webextension-polyfill$/, replacement: path.join(src, "android/browser-shim.ts") },
				{ find: /^webext-bridge\/content-script$/, replacement: path.join(src, "android/webext-bridge-shim.ts") },
				{ find: /^@\//, replacement: `${src}/` },
			],
		},
		define: {
			"process.env.NODE_ENV": JSON.stringify("production"),
			__ANDROID__: "true",
			__VUE_OPTIONS_API__: "false",
			__VUE_PROD_DEVTOOLS__: "false",
			__VUE_PROD_HYDRATION_MISMATCH_DETAILS__: "false",
		},
		plugins: [
			AutoImport({
				imports: ["vue", "@vueuse/core", { "webextension-polyfill": [["*", "browser"]] }],
				dirs: [path.join(src, "composables/**"), path.join(src, "stores/**"), path.join(src, "utils/**")],
				dts: false,
			}),
		],
		build: {
			outDir,
			emptyOutDir: false,
			minify: true,
			sourcemap: false,
			lib: {
				entry: path.join(root, entry),
				formats: ["iife"],
				name: "streamingEnhanced",
				fileName: () => `${name}.js`,
			},
		},
	})

	const file = path.join(outDir, `${name}.js`)
	const code = fs.readFileSync(file, "utf8")
	const guard = `__streamingEnhanced_${name.replace(/\W/g, "_")}`
	const start = documentStart.has(name)
		? "run()"
		: `if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", run, { once: true })
else run()`
	fs.writeFileSync(
		file,
		`(function () {
if (window.top !== window || window.${guard}) return
window.${guard} = true
const run = function () {
${code}
}
${start}
})()
`,
	)
}

function writeSettingsSchema() {
	const defaults = androidDefaultSettings(defaultSettings)
	const localesDir = path.join(src, "locales")
	const labels: Record<string, Record<string, { title: string; description: string }>> = {}
	const keys = new Set<string>()
	const groups = settingsGroups.map((group) => {
		const values = defaults[group] as Record<string, unknown>
		const booleans = Object.entries(values).filter(([, value]) => typeof value === "boolean")
		for (const [key] of booleans) keys.add(key)
		return { id: group, settings: booleans.map(([key, value]) => ({ key, default: value })) }
	})
	for (const file of fs.readdirSync(localesDir)) {
		if (!file.endsWith(".json")) continue
		const messages = JSON.parse(fs.readFileSync(path.join(localesDir, file), "utf8")) as Record<string, string>
		const locale = file.slice(0, -".json".length)
		labels[locale] = {}
		for (const key of keys) {
			const title = messages[`${key}Switch`]
			if (title) {
				labels[locale][key] = {
					title: title.replace(/\s*:\s*$/, ""),
					description: messages[`${key}Description`] ?? "",
				}
			}
		}
	}
	fs.writeFileSync(path.join(outDir, "settings.json"), JSON.stringify({ defaults, groups, labels }, null, "\t"))
}

fs.rmSync(outDir, { recursive: true, force: true })
fs.mkdirSync(outDir, { recursive: true })
for (const [name, entry] of Object.entries(entries)) {
	await buildEntry(name, entry)
	console.log(`built ${name}.js`)
}
writeSettingsSchema()
console.log(`Android scripts written to ${path.relative(root, outDir)}`)
