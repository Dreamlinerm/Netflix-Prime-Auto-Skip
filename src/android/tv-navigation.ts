// Remote control navigation for the Android TV app. The WebView receives the D-pad as arrow
// keys and Enter. There are two modes, switched by holding OK:
// - Focus mode (default), like native TV apps: the arrows move a highlight between the
//   clickable elements of the page (tv-focus.ts).
// - Cursor mode: the arrows move a virtual mouse cursor (tv-cursor.ts), for pages where
//   focus mode cannot reach something.
// While a video fills the screen, Left/Right go to the site's player (which seeks), OK
// clicks the video (play/pause), and Up/Down bring up the player controls, starting at the
// play/pause button. The controls stay up while the user moves through them.
import * as cursorMode from "./tv-cursor"
import * as focusMode from "./tv-focus"
import {
	deepContains,
	deepQueryAll,
	elementAt,
	nativePointer,
	nativeTv,
	overlayParent,
	parentOf,
	syntheticClick,
} from "./tv-pointer"

type Mode = "focus" | "cursor"

const NAVIGATION_IDLE_MS = 5000
const LONG_PRESS_MS = 800
/** Time for controls to fade in after the mouse moved. */
const CONTROLS_DELAY_MS = 300
const WAKE_DELAY_MS = 400
/** Players hide their controls a few seconds after the mouse stopped. */
const KEEP_CONTROLS_MS = 1000
/** While Left or Right is held on the timeline, the time between two skips. */
const SEEK_REPEAT_MS = 250
/** Labels of play/pause buttons, where the controls start. */
const PLAY_PAUSE = /^(play|pause|resume|wiedergabe|abspielen|pausieren|fortsetzen)\b/i

let mode: Mode = "focus"
let lastNavigation = 0
let enterTimer: ReturnType<typeof setTimeout> | undefined
let enterLongPressed = false
let enterDown = false
let toast: HTMLDivElement | null = null
let toastTimer: ReturnType<typeof setTimeout> | undefined
let idleTimer: ReturnType<typeof setTimeout> | undefined
let keepControlsTimer: ReturnType<typeof setInterval> | undefined
let wiggle = 1
let lastSeek = 0
/** Whether a move waits for the site to close what the mouse opened. Presses meanwhile are dropped. */
let unhovering = false
/** When the last move of the highlight was done. Repeats of a held key that arrived before are dropped. */
let navigatedAt = 0

// The video of an open player: in fullscreen, or covering nearly the whole window.
// Trailers on the start pages are wide too, but not as high.
function playerVideo(): HTMLVideoElement | null {
	for (const video of document.querySelectorAll("video")) {
		if (video.readyState === 0) continue
		if (document.fullscreenElement?.contains(video)) return video
		const { width, height } = video.getBoundingClientRect()
		if (width >= window.innerWidth * 0.9 && height >= window.innerHeight * 0.85) return video
	}
	return null
}

/** The outermost element around the video that still fits the window: the player with its controls. */
function playerRoot(video: HTMLVideoElement): Element {
	if (document.fullscreenElement?.contains(video)) return document.fullscreenElement
	let root: Element = video
	for (let el = parentOf(video); el && el !== document.body; el = parentOf(el)) {
		const { width, height } = el.getBoundingClientRect()
		if (width > window.innerWidth * 1.05 || height > window.innerHeight * 1.05) break
		root = el
	}
	return root
}

/** In the player, the remote goes to the video until the user navigates to its controls. */
function inPlayer(): boolean {
	return !!playerVideo() && Date.now() - lastNavigation >= NAVIGATION_IDLE_MS
}

function markNavigation() {
	lastNavigation = Date.now()
	clearTimeout(idleTimer)
	// In the player, the highlight disappears with the controls.
	if (playerVideo() && mode === "focus") {
		idleTimer = setTimeout(() => playerVideo() && focusMode.clearFocus(), NAVIGATION_IDLE_MS)
		keepControls()
	}
}

/**
 * Keeps the player controls up while the user navigates them: players hide them a few
 * seconds after the last mouse movement, which would leave the highlight on hidden buttons.
 */
function keepControls() {
	if (keepControlsTimer) return
	keepControlsTimer = setInterval(() => {
		const point = focusMode.hoverPoint()
		if (!playerVideo() || !focusMode.focused() || Date.now() - lastNavigation >= NAVIGATION_IDLE_MS || !point) {
			clearInterval(keepControlsTimer)
			keepControlsTimer = undefined
			return
		}
		// A move by one pixel, alternating, counts as mouse movement.
		wiggle = -wiggle
		nativePointer("move", point.x + wiggle, point.y)
	}, KEEP_CONTROLS_MS)
}

/** Labels of the buttons that skip a few seconds ("Skip ahead 10 seconds"). */
const SKIP_FORWARD = /(forward|ahead|vorwärts|vorspul)/i
const SKIP_BACK = /(back|rewind|zurück)/i

/**
 * Left or Right on the timeline: presses the player's button that skips forward or back,
 * as sliders such as Crunchyroll's ignore the arrow keys. Without one, seeks the video.
 */
function seekFromTimeline(forward: boolean) {
	const video = playerVideo()
	if (!video) return
	const within = withinPlayer()
	const pattern = forward ? SKIP_FORWARD : SKIP_BACK
	const button = deepQueryAll("button, [role='button']").find((element) => {
		const label = element.getAttribute("aria-label") ?? element.getAttribute("title") ?? ""
		const rect = element.getBoundingClientRect()
		return /\d/.test(label) && pattern.test(label) && rect.width > 0 && (!within || within(element))
	})
	if (!button) {
		video.currentTime = Math.max(0, video.currentTime + (forward ? 10 : -10))
		return
	}
	const rect = button.getBoundingClientRect()
	const x = rect.left + rect.width / 2
	const y = rect.top + rect.height / 2
	const hit = elementAt(x, y)
	if (!(hit && (deepContains(button, hit) || deepContains(hit, button)) && nativePointer("click", x, y)))
		syntheticClick(button, x, y)
	// The click moved the mouse there: back to the timeline, which keeps its highlight.
	setTimeout(focusMode.hoverFocused, 100)
}

/** The timeline of a player: a slider across most of the width (not the small volume slider). */
function isTimeline(element: Element | null): boolean {
	return focusMode.isSlider(element) && element!.getBoundingClientRect().width >= window.innerWidth * 0.4
}

/** Labels of buttons that put the player in fullscreen. */
const ENTER_FULLSCREEN = /^(enter )?(full ?screen|vollbild)/i
/** Videos already put in fullscreen once, so leaving fullscreen is not undone. */
const fullscreened = new WeakSet<HTMLVideoElement>()

/**
 * Players inside a page that scrolls (Crunchyroll) go to fullscreen when their video starts,
 * like TV apps. The remote then only reaches the player, and the page cannot scroll away.
 * Uses the player's own button, so its controls know about fullscreen.
 */
function enterFullscreen(event: Event) {
	const video = event.target
	if (!(video instanceof HTMLVideoElement) || fullscreened.has(video) || document.fullscreenElement) return
	if (playerVideo() !== video) return
	const scroller = document.scrollingElement ?? document.documentElement
	if (scroller.scrollHeight <= window.innerHeight * 1.05) return
	fullscreened.add(video)
	const button = deepQueryAll("button, [role='button']").find((element) => {
		const label = element.getAttribute("aria-label") ?? element.getAttribute("title") ?? ""
		return ENTER_FULLSCREEN.test(label.trim()) && deepContains(playerRoot(video), element)
	})
	if (!button) return
	const rect = button.getBoundingClientRect()
	const x = rect.left + rect.width / 2
	const y = rect.top + rect.height / 2
	// The controls fade in on mouse movement, then a real click (a user gesture) is allowed to go fullscreen.
	nativePointer("move", x, y)
	setTimeout(() => {
		if (!document.fullscreenElement && !nativePointer("click", x, y)) syntheticClick(button, x, y)
	}, CONTROLS_DELAY_MS)
}

function isPlayPause(element: Element): boolean {
	const label =
		element.getAttribute("aria-label") ?? element.getAttribute("title") ?? element.getAttribute("data-testid") ?? ""
	return PLAY_PAUSE.test(label.trim())
}

function cursorHideDelay(): number | undefined {
	return playerVideo() ? NAVIGATION_IDLE_MS : undefined
}

function language(): "de" | "en" {
	return navigator.language.toLowerCase().startsWith("de") ? "de" : "en"
}

const MODE_LABELS: Record<Mode, Record<"de" | "en", string>> = {
	focus: { en: "Focus navigation · hold OK for the cursor", de: "Fokus-Navigation · OK halten für den Cursor" },
	cursor: { en: "Cursor · hold OK for focus navigation", de: "Cursor · OK halten für die Fokus-Navigation" },
}

function showToast(text: string) {
	if (!toast) {
		toast = document.createElement("div")
		toast.id = "streaming-enhanced-toast"
		toast.style.cssText =
			"position:fixed;left:50%;bottom:6%;transform:translateX(-50%);padding:10px 22px;border-radius:24px;background:rgba(20,20,24,.92);color:#fff;font:500 18px/1.3 system-ui,sans-serif;box-shadow:0 4px 18px rgba(0,0,0,.5);z-index:2147483647;pointer-events:none;"
	}
	toast.textContent = text
	const parent = overlayParent()
	if (toast.parentElement !== parent) parent.appendChild(toast)
	toast.style.display = "block"
	clearTimeout(toastTimer)
	toastTimer = setTimeout(() => toast && (toast.style.display = "none"), 2500)
}

function setMode(next: Mode, save: boolean) {
	if (next === mode) return
	mode = next
	if (mode === "cursor") {
		const point = focusMode.focusPoint()
		if (point) cursorMode.setCursorPosition(point.x, point.y)
		focusMode.clearFocus()
		cursorMode.showCursor(cursorHideDelay())
	} else {
		cursorMode.hideCursor()
		const { x, y } = cursorMode.cursorPosition()
		focusMode.focusNearest(x, y, playerVideo() ? withinPlayer() : undefined)
	}
	if (save) nativeTv()?.postMessage(JSON.stringify({ action: "setMode", mode }))
}

function toggleMode() {
	setMode(mode === "focus" ? "cursor" : "focus", true)
	markNavigation()
	showToast(MODE_LABELS[mode][language()])
}

function withinPlayer(): ((element: Element) => boolean) | undefined {
	const video = playerVideo()
	if (!video) return undefined
	const root = playerRoot(video)
	return (element) => deepContains(root, element)
}

// Clicks the video like a mouse would, so the site's player stays in sync. Calling
// play() and pause() directly gets undone by players such as Prime Video's.
function togglePlay() {
	const video = playerVideo()
	if (!video) return
	const rect = video.getBoundingClientRect()
	if (nativePointer("click", rect.left + rect.width / 2, rect.top + rect.height / 2)) return
	if (video.paused) void video.play()
	else video.pause()
}

/** Up or Down in the player: show its controls and navigate them. */
function showPlayerControls() {
	const video = playerVideo()
	if (!video) return
	// The controls sit at the bottom.
	const x = Math.round(window.innerWidth / 2)
	const y = Math.round(window.innerHeight * 0.85)
	markNavigation()
	if (mode === "cursor") {
		cursorMode.setCursorPosition(x, y)
		cursorMode.showCursor(NAVIGATION_IDLE_MS)
		cursorMode.wakeAtCursor(video)
		return
	}
	nativePointer("move", x, y)
	// The controls fade in on mouse movement. Like TV apps, start at play/pause.
	setTimeout(() => {
		if (!focusMode.focusPreferred(isPlayPause, x, y, withinPlayer())) {
			// Nothing to focus: fall back to the cursor for this player.
			cursorMode.setCursorPosition(x, y)
			cursorMode.showCursor(NAVIGATION_IDLE_MS)
		}
	}, CONTROLS_DELAY_MS)
}

function isEditable(element: Element | null): boolean {
	return focusMode.isEditableElement(element) || element instanceof HTMLSelectElement
}

const DIRECTIONS: Record<string, focusMode.Direction> = {
	ArrowLeft: "left",
	ArrowRight: "right",
	ArrowUp: "up",
	ArrowDown: "down",
}

function navigate(direction: focusMode.Direction, repeat: boolean) {
	markNavigation()
	if (mode === "cursor") {
		const dx = direction === "left" ? -1 : direction === "right" ? 1 : 0
		const dy = direction === "up" ? -1 : direction === "down" ? 1 : 0
		cursorMode.moveCursor(dx, dy, repeat, cursorHideDelay())
		return
	}
	if (focusMode.hoverOpen()) {
		// The site's details for the hovered element cover the elements around it: wait until they closed.
		unhovering = true
		void focusMode.unhover().then(() => {
			unhovering = false
			moveFocused(direction)
		})
		return
	}
	moveFocused(direction)
}

function moveFocused(direction: focusMode.Direction) {
	const within = withinPlayer()
	if (!focusMode.focused()) {
		// The first press on a page. Some pages hide their buttons until the mouse moves
		// (Prime Video while a trailer plays in the background): wake them first.
		const point = focusMode.focusPoint() ?? { x: window.innerWidth * 0.1, y: window.innerHeight * 0.4 }
		nativePointer("move", point.x, point.y)
		setTimeout(() => focusMode.moveFocus(direction, within), WAKE_DELAY_MS)
		return
	}
	if (focusMode.moveFocus(direction, within) || within) return
	// Nothing further: scroll, which also loads more rows on many sites, then try again.
	if (direction === "up" || direction === "down") {
		const amount = (direction === "up" ? -1 : 1) * window.innerHeight * 0.6
		const before = window.scrollY
		window.scrollBy({ top: amount, behavior: "smooth" })
		setTimeout(() => window.scrollY !== before && focusMode.moveFocus(direction), 450)
	}
}

function activate() {
	markNavigation()
	if (mode === "cursor") cursorMode.clickAtCursor(cursorHideDelay())
	else if (!focusMode.clickFocused()) focusMode.moveFocus("down")
}

function onKeyDown(event: KeyboardEvent) {
	if (!event.isTrusted) return
	const key = event.key
	const editing = isEditable(document.activeElement)
	const player = inPlayer()
	let handled = true

	if (key in DIRECTIONS) {
		const direction = DIRECTIONS[key]
		const vertical = direction === "up" || direction === "down"
		// Text fields and the player keep Left/Right (cursor in the text, seeking).
		if (player) {
			if (vertical) showPlayerControls()
			else handled = false
		} else if (!vertical && mode === "focus" && playerVideo() && isTimeline(focusMode.focused())) {
			// The timeline of the controls.
			markNavigation()
			if (!event.repeat || Date.now() - lastSeek > SEEK_REPEAT_MS) {
				lastSeek = Date.now()
				seekFromTimeline(direction === "right")
			}
		} else if (editing && (!vertical || mode === "cursor")) {
			handled = false
		} else if (unhovering || (event.repeat && mode === "focus" && event.timeStamp < navigatedAt)) {
			// Held keys repeat faster than slow pages find the next element. Repeats that
			// queued up meanwhile would keep moving the highlight after the key is released.
		} else {
			if (editing) (document.activeElement as HTMLElement).blur()
			navigate(direction, event.repeat)
			navigatedAt = performance.now()
		}
	} else if (key === "Enter") {
		if (editing) handled = false
		// Holding OK switches the mode; a short press acts on release. Android repeats held
		// keys after its long-press timeout, the timer covers remotes that do not.
		else if (event.repeat || enterDown) {
			if (enterDown && !enterLongPressed) {
				clearTimeout(enterTimer)
				enterLongPressed = true
				toggleMode()
			}
		} else {
			enterDown = true
			enterLongPressed = false
			clearTimeout(enterTimer)
			enterTimer = setTimeout(() => {
				enterLongPressed = true
				toggleMode()
			}, LONG_PRESS_MS)
		}
	} else handled = false

	if (handled) {
		event.preventDefault()
		event.stopImmediatePropagation()
	}
}

function onKeyUp(event: KeyboardEvent) {
	if (!event.isTrusted || event.key !== "Enter" || !enterDown) return
	enterDown = false
	clearTimeout(enterTimer)
	event.preventDefault()
	event.stopImmediatePropagation()
	if (enterLongPressed) return
	if (inPlayer()) togglePlay()
	else activate()
}

// Called by the app for the Back button: "handled" when done here, "escape" when the app
// should press Escape, which closes the players, and "history" to go back in history.
function back(): "handled" | "escape" | "history" {
	if (!playerVideo()) return "history"
	if (!inPlayer()) {
		lastNavigation = 0
		cursorMode.hideCursor()
		focusMode.clearFocus()
		return "handled"
	}
	return "escape"
}

function start() {
	window.addEventListener("keydown", onKeyDown, true)
	window.addEventListener("keyup", onKeyUp, true)
	// Lost keyup (the app went to the background while OK was held).
	window.addEventListener("blur", () => {
		enterDown = false
		clearTimeout(enterTimer)
	})
	document.addEventListener("fullscreenchange", () => {
		cursorMode.reparentCursor()
		focusMode.reparentRing()
	})
	focusMode.setHideCheck(inPlayer)
	focusMode.setHoverAtOnceCheck(() => !!playerVideo())
	document.addEventListener("playing", enterFullscreen, true)
	;(globalThis as { __seTv?: unknown }).__seTv = { back }
	// The app remembers the mode.
	const native = nativeTv()
	native?.addEventListener("message", (event) => {
		const message = JSON.parse(event.data) as { mode?: Mode }
		if (message.mode === "focus" || message.mode === "cursor") setMode(message.mode, false)
	})
	native?.postMessage(JSON.stringify({ action: "getMode" }))
}

start()
