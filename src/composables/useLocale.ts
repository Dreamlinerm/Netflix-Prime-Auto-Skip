import { watch } from "vue"
import { useBrowserLocalStorage } from "./useBrowserStorage"
import { i18n } from "@/utils/i18n" // Adjust the import path according to your project structure

export function useLocale() {
	let defaultLocale = "en"
	const localeKey = "user-locale"
	browser.storage.local.get(localeKey).then(async (result) => {
		if (result?.[localeKey] == undefined) {
			// browser lang
			const browserLocale = navigator.language.replace("-", "_")
			const lang = navigator.language.split("-")[0]
			const availableLocales = i18n?.global?.availableLocales
			defaultLocale = availableLocales?.includes(browserLocale)
				? browserLocale
				: availableLocales?.includes(lang)
					? lang
					: defaultLocale
			i18n.global.locale.value = defaultLocale
		}
	})

	// Use the useBrowserLocalStorage composable to persist the locale
	const { data: currentLocale } = useBrowserLocalStorage<string>(localeKey, defaultLocale, false)

	// Initialize the locale from i18n
	// currentLocale.value = i18n.global.locale.value

	// Watch for changes in the locale and update i18n
	watch(currentLocale, (newLocale) => {
		i18n.global.locale.value = newLocale
	})

	return currentLocale
}
