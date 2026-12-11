// Settings whose default differs in the Android TV app from the browser extension.
// The browser shim (browser-shim.ts) puts them under the stored settings, so a value the
// user saved still wins, and scripts/buildAndroid.ts shows them as defaults in the app.

type Overrides = Record<string, Record<string, boolean>>

// The small button on each title card that hides the title is hard to use with a remote.
export const androidDefaultOverrides: Overrides = {
	Amazon: { hideTitles: false },
	Netflix: { hideTitles: false },
	Disney: { hideTitles: false },
}

/** The stored settings with the Android defaults for the values the user did not save. */
export function withAndroidDefaults(stored: unknown): Record<string, unknown> {
	const settings: Record<string, unknown> =
		stored && typeof stored === "object" && !Array.isArray(stored) ? { ...(stored as Record<string, unknown>) } : {}
	for (const [group, values] of Object.entries(androidDefaultOverrides)) {
		const current = settings[group]
		const groupValues = current && typeof current === "object" ? (current as Record<string, unknown>) : {}
		settings[group] = { ...values, ...groupValues }
	}
	return settings
}

/** The extension's default settings with the Android defaults applied, for the app's settings screen. */
export function androidDefaultSettings<T extends object>(defaults: T): T {
	const settings = { ...defaults } as Record<string, unknown>
	for (const [group, values] of Object.entries(androidDefaultOverrides)) {
		settings[group] = { ...(settings[group] as Record<string, unknown>), ...values }
	}
	return settings as unknown as T
}
