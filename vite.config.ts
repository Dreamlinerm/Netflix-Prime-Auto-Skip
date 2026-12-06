import fs from "node:fs"
import { URL, fileURLToPath } from "node:url"
import vue from "@vitejs/plugin-vue"
import AutoImport from "unplugin-auto-import/vite"
import IconsResolver from "unplugin-icons/resolver"
import Icons from "unplugin-icons/vite"
import Components from "unplugin-vue-components/vite"
import { createHtmlPlugin } from "vite-plugin-html"
import VueRouter from "vue-router/vite"
import { defineConfig, type Plugin } from "vite"
import { configDefaults } from "vitest/config"
// @ts-expect-error commonjs module
import { defineViteConfig as define } from "./define.config.mjs"
import vueDevTools from "vite-plugin-vue-devtools"
import VueI18nPlugin from "@intlify/unplugin-vue-i18n/vite"
import { dirname, relative, resolve } from "node:path"
import "dotenv/config"
import tailwindcss from "@tailwindcss/vite"

const PORT = Number(process.env.PORT || "") || 3303
const IS_DEV = process.env.NODE_ENV === "development"

function getImmediateDirectories(dirPath: string): string[] {
	try {
		// Read the directory contents synchronously
		const items = fs.readdirSync(dirPath, { withFileTypes: true })

		// Filter and map to get only directory names
		return items
			.filter((item): item is fs.Dirent => item.isDirectory()) // Type guard
			.map((item) => item.name)
	} catch (err) {
		// eslint-disable-next-line preserve-caught-error
		throw new Error(`Error reading directories: ${(err as Error).message}`)
	}
}

function webExtensionLocales(): Plugin {
	return {
		name: "web-extension-locales",
		apply: "build" as const,
		buildStart() {
			const localesDirectory = resolve(dirname(fileURLToPath(import.meta.url)), "src/locales")
			for (const file of fs.readdirSync(localesDirectory)) {
				if (!file.endsWith(".json")) continue

				const locale = file.slice(0, -".json".length)
				const translations = JSON.parse(fs.readFileSync(resolve(localesDirectory, file), "utf8")) as Record<
					string,
					string
				>
				const messages = Object.fromEntries(
					(["extensionName", "extensionDescription"] as const).map((key) => {
						const message = translations[key]
						if (!message) {
							throw new Error(`Missing "${key}" in locale file ${file}`)
						}
						return [key, { message }]
					}),
				)

				this.emitFile({
					type: "asset",
					fileName: `_locales/${locale}/messages.json`,
					source: JSON.stringify(messages, null, "\t"),
				})
			}
		},
	}
}

// https://vitejs.dev/config/
export default defineConfig({
	resolve: {
		alias: {
			"@": fileURLToPath(new URL("src", import.meta.url)),
			"~": fileURLToPath(new URL("src", import.meta.url)),
			src: fileURLToPath(new URL("src", import.meta.url)),
			"@assets": fileURLToPath(new URL("src/assets", import.meta.url)),
		},
	},

	plugins: [
		webExtensionLocales(),
		VueI18nPlugin({
			include: resolve(dirname(fileURLToPath(import.meta.url)), "./src/locales/**"),
			globalSFCScope: true,
			compositionOnly: true,
		}),
		IS_DEV ? vueDevTools() : undefined,

		// https://github.com/posva/unplugin-vue-router
		VueRouter({
			dts: "src/types/typed-router.d.ts",
			caseSensitive: true,
			routesFolder: getImmediateDirectories("src/ui").map((dir) => {
				return {
					src: `src/ui/${dir}/pages`,
					path: `${dir}/`,
				}
			}),
		}),

		vue(),
		tailwindcss(),

		// https://github.com/unplugin/unplugin-auto-import
		AutoImport({
			imports: [
				"vue",
				"vue-router",
				"@vueuse/core",
				"pinia",
				{
					"vue-i18n": ["useI18n", "t"],
				},
				{
					"webextension-polyfill": [["*", "browser"]],
				},
			],
			dts: "src/types/auto-imports.d.ts",
			dirs: ["src/composables/**", "src/stores/**", "src/utils/**"],
			vueTemplate: true,
			viteOptimizeDeps: true,
			eslintrc: {
				enabled: true,
				filepath: "src/types/.eslintrc-auto-import.json",
			},
		}),

		// https://github.com/antfu/unplugin-vue-components
		Components({
			dirs: ["src/components"],
			// generate `components.d.ts` for ts support with Volar
			dts: "src/types/components.d.ts",
			resolvers: [
				// auto import icons
				IconsResolver(),
			],
			directoryAsNamespace: true,
			globalNamespaces: ["account", "state"],
		}),

		// https://github.com/antfu/unplugin-icons
		Icons({
			autoInstall: true,
			compiler: "vue3",
			scale: 1.5,
		}),

		// rewrite assets to use relative path
		{
			name: "assets-rewrite",
			enforce: "post",
			apply: "build",
			transformIndexHtml(html, { path }) {
				const assetsPath = relative(dirname(path), "/assets").replace(/\\/g, "/")
				return html.replace(/"\/assets\//g, `"${assetsPath}/`)
			},
		},

		createHtmlPlugin({
			inject: {
				data: define, // Inject all key-value pairs from defineViteConfig
			},
		}),
	],

	build: {
		manifest: false,
		outDir: "dist",
		sourcemap: false,
		write: true,
		rollupOptions: {
			output: {
				entryFileNames: "[name].js",
				chunkFileNames: (chunkInfo) => {
					const chunkName = chunkInfo.name ?? "chunk"
					// Chrome extensions reserve root filenames starting with "_".
					const safeName = chunkName.replace(/^_+/, "")
					return `${safeName}.js`
				},
				assetFileNames: "[name].[ext]",
			},
			// ui or pages that are not specified in manifest file need to be specified here
			input: {
				// setup: "src/ui/setup/index.html",
				// devtoolsPanel: "src/ui/devtools-panel/index.html",
			},
		},
	},

	server: {
		port: PORT,
		hmr: {
			host: "localhost",
			clientPort: PORT,
			overlay: true,
			protocol: "ws",
			port: PORT,
		},
		origin: `http://localhost:${PORT}`,
	},

	optimizeDeps: {
		include: ["vue", "@vueuse/core", "webextension-polyfill"],
		exclude: ["vue-demi"],
	},

	define,
	test: {
		globals: true,
		environment: "jsdom",
		exclude: [...configDefaults.exclude, "**/e2e/**", "website/**"],
		setupFiles: "vitest.setup.ts",
		coverage: {
			reporter: ["text", "json", "html"],
		},
	},
})
