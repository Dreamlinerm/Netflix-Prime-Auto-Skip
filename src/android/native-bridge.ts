// Messaging with the Android app (android-app/), which injects `seNative` with
// WebViewCompat.addWebMessageListener into the streaming sites it opens.

type NativeMessageEvent = { data: string }
type NativeObject = {
	postMessage(message: string): void
	addEventListener(type: "message", listener: (event: NativeMessageEvent) => void): void
}
type NativeReply = { id: number; result?: unknown; error?: string }

const pending = new Map<number, { resolve: (value: unknown) => void; reject: (reason: Error) => void }>()
let nextId = 1
let listening = false

function getNative(): NativeObject {
	const native = (globalThis as { seNative?: NativeObject }).seNative
	if (!native) throw new Error("Streaming Enhanced: native bridge is missing")
	if (!listening) {
		listening = true
		native.addEventListener("message", (event) => {
			const reply = JSON.parse(event.data) as NativeReply
			const request = pending.get(reply.id)
			if (!request) return
			pending.delete(reply.id)
			if (reply.error) request.reject(new Error(reply.error))
			else request.resolve(reply.result)
		})
	}
	return native
}

export function callNative<T>(method: string, params: Record<string, unknown> = {}): Promise<T> {
	const native = getNative()
	const id = nextId++
	return new Promise<T>((resolve, reject) => {
		pending.set(id, { resolve: resolve as (value: unknown) => void, reject })
		native.postMessage(JSON.stringify({ id, method, params }))
	})
}
