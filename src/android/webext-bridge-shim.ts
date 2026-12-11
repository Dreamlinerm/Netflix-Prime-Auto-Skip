// Stands in for `webext-bridge/content-script` in the Android build. The background
// script's handlers ("fetch", "increaseBadge") are implemented by the app.
import { callNative } from "./native-bridge"

export async function sendMessage<T = any>(messageID: string, data: unknown = {}, _destination?: string): Promise<T> {
	if (messageID === "fetch" || messageID === "increaseBadge") {
		return callNative<T>(messageID, (data ?? {}) as Record<string, unknown>)
	}
	console.warn("Streaming Enhanced: message not supported in the app:", messageID)
	return undefined as T
}

export function onMessage() {
	// The app has no other contexts that send messages to content scripts.
}
