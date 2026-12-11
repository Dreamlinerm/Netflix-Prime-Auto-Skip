// Stands in for `webextension-polyfill` in the Android build (scripts/buildAndroid.ts).
// Only the APIs the content scripts use are implemented.
import { withAndroidDefaults } from "./android-defaults"
import { callNative } from "./native-bridge"

type AreaName = "sync" | "local"
type StorageChange = { oldValue?: unknown; newValue?: unknown }
type ChangeListener = (changes: Record<string, StorageChange>, areaName: string) => void

const changeListeners = new Set<ChangeListener>()

function notify(changes: Record<string, StorageChange>, areaName: AreaName) {
	if (Object.keys(changes).length === 0) return
	// Like the extension, listeners also run in the context that made the change, but asynchronously.
	setTimeout(() => {
		for (const listener of changeListeners) listener(changes, areaName)
	}, 0)
}

function toKeyList(keys?: string | string[] | Record<string, unknown> | null): string[] | null {
	if (keys == null) return null
	if (typeof keys === "string") return [keys]
	if (Array.isArray(keys)) return keys
	return Object.keys(keys)
}

function createArea(areaName: AreaName) {
	return {
		async get(keys?: string | string[] | Record<string, unknown> | null): Promise<Record<string, any>> {
			const keyList = toKeyList(keys)
			const result = await callNative<Record<string, unknown>>("storage.get", { area: areaName, keys: keyList })
			if (areaName === "sync" && (keyList === null || keyList.includes("settings")))
				result.settings = withAndroidDefaults(result.settings)
			if (keys && typeof keys === "object" && !Array.isArray(keys)) return { ...keys, ...result }
			return result
		},
		async set(items: Record<string, unknown>): Promise<void> {
			const oldValues = await callNative<Record<string, unknown>>("storage.set", { area: areaName, items })
			const changes: Record<string, StorageChange> = {}
			for (const [key, newValue] of Object.entries(items)) changes[key] = { oldValue: oldValues[key], newValue }
			notify(changes, areaName)
		},
		async remove(keys: string | string[]): Promise<void> {
			const oldValues = await callNative<Record<string, unknown>>("storage.remove", {
				area: areaName,
				keys: toKeyList(keys),
			})
			const changes: Record<string, StorageChange> = {}
			for (const [key, oldValue] of Object.entries(oldValues)) changes[key] = { oldValue }
			notify(changes, areaName)
		},
	}
}

export const storage = {
	sync: createArea("sync"),
	local: createArea("local"),
	onChanged: {
		addListener: (listener: ChangeListener) => changeListeners.add(listener),
		removeListener: (listener: ChangeListener) => changeListeners.delete(listener),
	},
}

export const i18n = {
	getMessage: (key: string) => key,
	getUILanguage: () => navigator.language,
}

export const runtime = {
	getURL: (path: string) => path,
}
