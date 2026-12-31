// Playback diagnostics for the Android TV app, only injected while the setting is on. It runs
// at document start, before the site's player, to see which codecs and DRM levels the player
// uses. The app calls `__seDiagnostics` every second and shows the text over the page
// (PlaybackDiagnostics.kt). It contains no titles, addresses or account data.
import { deepQueryAll } from "./tv-pointer"

const WIDEVINE = "com.widevine.alpha"
const CODECS = { "H.264": "avc1.640028", HEVC: "hvc1.1.6.L120.90", VP9: "vp09.00.40.08", AV1: "av01.0.08M.08" }
const ROBUSTNESS = ["SW_SECURE_CRYPTO", "SW_SECURE_DECODE", "HW_SECURE_CRYPTO", "HW_SECURE_DECODE", "HW_SECURE_ALL"]

const sourceTypes = new Set<string>()
const sessions = new Set<MediaKeySession>()
let playerDrm = "-"
let lastDrmError = ""
let supported: string | undefined
let lastFrames = 0
let lastTime = 0

const requestAccess: Navigator["requestMediaKeySystemAccess"] | undefined =
	navigator.requestMediaKeySystemAccess?.bind(navigator)

/** Calls `before` with the arguments of each call, then the original method. */
function observe<T extends object>(target: T | undefined, name: keyof T & string, before: (args: unknown[]) => void) {
	const original = target?.[name] as ((...args: unknown[]) => unknown) | undefined
	if (!target || !original) return
	target[name] = function (this: unknown, ...args: unknown[]) {
		before(args)
		return original.apply(this, args)
	} as T[typeof name]
}

observe(globalThis.MediaSource?.prototype, "addSourceBuffer", ([type]) => sourceTypes.add(String(type)))
observe(globalThis.SourceBuffer?.prototype, "changeType", ([type]) => sourceTypes.add(String(type)))

if (requestAccess) {
	navigator.requestMediaKeySystemAccess = async (keySystem, configurations) => {
		try {
			const access = await requestAccess(keySystem, configurations)
			const video = access.getConfiguration().videoCapabilities?.[0]
			playerDrm = `${keySystem} ${video?.robustness || "(no robustness)"}`
			return access
		} catch (error) {
			// Sites also ask for DRM systems that Android never has.
			if (keySystem.startsWith(WIDEVINE)) lastDrmError = (error as Error).name
			throw error
		}
	}
}

const createSession = globalThis.MediaKeys?.prototype.createSession
if (createSession) {
	MediaKeys.prototype.createSession = function (...args) {
		const session = createSession.apply(this, args)
		sessions.add(session)
		void session.closed.then(() => sessions.delete(session))
		return session
	}
}

/** What the WebView claims to support, asked once. */
async function checkSupport() {
	supported = "checking"
	const codecs = Object.entries(CODECS)
		.filter(([, codec]) => globalThis.MediaSource?.isTypeSupported(`video/mp4; codecs="${codec}"`))
		.map(([name]) => name)
	const levels: string[] = []
	for (const robustness of ROBUSTNESS) {
		const videoCapabilities = [{ contentType: `video/mp4; codecs="${CODECS["H.264"]}"`, robustness }]
		try {
			if (await requestAccess?.(WIDEVINE, [{ initDataTypes: ["cenc"], videoCapabilities }])) levels.push(robustness)
		} catch {
			// Not supported.
		}
	}
	supported = `${codecs.join(", ") || "none"} | Widevine: ${levels.join(", ") || "none"}`
}

/** The playing video: the largest one that has data, or that failed. */
function currentVideo(): HTMLVideoElement | undefined {
	const area = (video: HTMLVideoElement) => video.clientWidth * video.clientHeight
	return (deepQueryAll("video") as HTMLVideoElement[])
		.filter((video) => video.readyState > 0 || video.error)
		.sort((a, b) => area(b) - area(a))[0]
}

function keyStatuses(): string {
	const statuses = new Map<string, number>()
	for (const session of sessions)
		session.keyStatuses.forEach((status) => statuses.set(status, (statuses.get(status) ?? 0) + 1))
	return [...statuses].map(([status, count]) => `${count}x ${status}`).join(", ") || "-"
}

type UserAgentData = { brands: { brand: string; version: string }[]; platform: string; mobile: boolean }

/** What the site learns about the browser besides the user agent, which the app replaces. */
function clientHints(): string {
	const data = (navigator as { userAgentData?: UserAgentData }).userAgentData
	if (!data) return "none"
	const brands = data.brands.map(({ brand, version }) => `${brand} ${version}`).join(", ")
	return `${brands} | ${data.platform || "no platform"}${data.mobile ? ", mobile" : ""}`
}

function report(): string {
	if (supported === undefined) void checkSupport()
	const lines = [
		`Site: ${location.hostname}`,
		`Sent UA: ${navigator.userAgent}`,
		`Client hints: ${clientHints()} | navigator.platform: ${navigator.platform}`,
		`Supported: ${supported}`,
	]
	const video = currentVideo()
	if (video) {
		const { totalVideoFrames, droppedVideoFrames } = video.getVideoPlaybackQuality()
		const now = performance.now()
		const rate = lastTime ? Math.max(0, ((totalVideoFrames - lastFrames) * 1000) / (now - lastTime)) : 0
		lastFrames = totalVideoFrames
		lastTime = now
		const style = getComputedStyle(video)
		lines.push(
			`Video: ${video.videoWidth}x${video.videoHeight}, ${video.paused ? "paused" : "playing"} at ${video.currentTime.toFixed(1)} s, ready ${video.readyState}`,
			`Frames: ${totalVideoFrames} (${rate.toFixed(0)}/s), dropped ${droppedVideoFrames}`,
			`Shown: ${video.clientWidth}x${video.clientHeight}, ${style.display}, ${style.visibility}, opacity ${style.opacity}`,
		)
		if (video.error) lines.push(`Video error: ${video.error.code} ${video.error.message}`)
	} else lines.push("Video: none")
	lines.push(
		`Streams: ${[...sourceTypes].join(" | ") || "-"}`,
		`DRM: ${video?.mediaKeys ? "active" : "not active"}, ${playerDrm}`,
		`Keys: ${keyStatuses()}`,
	)
	if (lastDrmError) lines.push(`Last Widevine error: ${lastDrmError}`)
	return lines.join("\n")
}

;(globalThis as { __seDiagnostics?: () => string }).__seDiagnostics = report
