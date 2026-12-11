// Remote control navigation for the Android TV app. The WebView receives the D-pad as
// arrow keys and Enter. Outside the player they move a virtual cursor; while a video
// fills the screen, Left/Right go to the site's player (which seeks), Enter clicks the
// video (play/pause), and Up/Down bring the cursor back.
// The app turns cursor moves and clicks into real mouse input (`seTv`), because sites
// ignore synthetic events in places, such as the player controls. Without it, this
// falls back to dispatching DOM events.

const CURSOR_SIZE = 24
const BASE_STEP = 40
const CURSOR_IDLE_MS = 5000
const INTERACTIVE =
	"a[href], button, input, select, textarea, label, summary, [role='button'], [role='link'], [tabindex]"

type Mode = "cursor" | "player"
type NativePointer = { postMessage(message: string): void }

let x = Math.round(window.innerWidth / 2)
let y = Math.round(window.innerHeight / 2)
let cursor: HTMLDivElement | null = null
let hideTimer: ReturnType<typeof setTimeout> | undefined
let lastCursorUse = 0
let hovered: Element | null = null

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

function currentMode(): Mode {
	if (!playerVideo()) return "cursor"
	return Date.now() - lastCursorUse < CURSOR_IDLE_MS ? "cursor" : "player"
}

function ensureCursor(): HTMLDivElement {
	if (!cursor) {
		cursor = document.createElement("div")
		cursor.id = "streaming-enhanced-cursor"
		cursor.style.cssText = `position:fixed;width:${CURSOR_SIZE}px;height:${CURSOR_SIZE}px;margin:${-CURSOR_SIZE / 2}px 0 0 ${-CURSOR_SIZE / 2}px;border-radius:50%;background:rgba(0,174,239,.75);border:2px solid #fff;box-shadow:0 0 8px rgba(0,0,0,.6);z-index:2147483647;pointer-events:none;display:none;`
	}
	// Elements outside the fullscreen element are not rendered, so the cursor moves into it.
	const parent = document.fullscreenElement ?? document.body ?? document.documentElement
	if (cursor.parentElement !== parent) parent.appendChild(cursor)
	return cursor
}

function showCursor() {
	const element = ensureCursor()
	element.style.left = `${x}px`
	element.style.top = `${y}px`
	element.style.display = "block"
	clearTimeout(hideTimer)
	hideTimer = setTimeout(() => (element.style.display = "none"), playerVideo() ? CURSOR_IDLE_MS : 4000)
}

function hideCursor() {
	clearTimeout(hideTimer)
	if (cursor) cursor.style.display = "none"
}

function elementAtCursor(): Element | null {
	if (cursor) cursor.style.visibility = "hidden"
	const element = document.elementFromPoint(x, y)
	if (cursor) cursor.style.visibility = ""
	return element
}

function nativePointer(): NativePointer | undefined {
	return (globalThis as { seTv?: NativePointer }).seTv
}

// Sends real mouse input at the cursor position through the app. Returns false without the app.
function pointer(action: "move" | "click", atX = x, atY = y): boolean {
	const native = nativePointer()
	if (!native) return false
	native.postMessage(JSON.stringify({ action, x: atX / window.innerWidth, y: atY / window.innerHeight }))
	return true
}

function dispatchMouse(target: Element, type: string) {
	const init = { bubbles: true, cancelable: true, composed: true, clientX: x, clientY: y, view: window }
	if (type.startsWith("pointer")) target.dispatchEvent(new PointerEvent(type, { ...init, pointerType: "mouse" }))
	else target.dispatchEvent(new MouseEvent(type, init))
}

// Wakes the site's player controls, which appear on mouse movement.
function wakeControls() {
	if (pointer("move")) return
	const target = elementAtCursor() ?? playerVideo()
	if (!target) return
	dispatchMouse(target, "pointermove")
	dispatchMouse(target, "mousemove")
}

function scrollableAncestor(element: Element | null, axis: "x" | "y"): Element | null {
	for (let el = element; el && el !== document.documentElement; el = el.parentElement) {
		const style = getComputedStyle(el)
		const overflow = axis === "x" ? style.overflowX : style.overflowY
		const scrollable = axis === "x" ? el.scrollWidth > el.clientWidth : el.scrollHeight > el.clientHeight
		if (scrollable && /(auto|scroll)/.test(overflow)) return el
	}
	return null
}

function moveCursor(dx: number, dy: number, repeat: boolean) {
	const step = repeat ? BASE_STEP * 2 : BASE_STEP
	const margin = CURSOR_SIZE
	const nextX = x + dx * step
	const nextY = y + dy * step
	if (dy !== 0 && (nextY < margin || nextY > window.innerHeight - margin)) {
		const scroller = scrollableAncestor(elementAtCursor(), "y")
		if (scroller) scroller.scrollBy({ top: dy * step * 4, behavior: "smooth" })
		else window.scrollBy({ top: dy * step * 4, behavior: "smooth" })
	} else if (dx !== 0 && (nextX < margin || nextX > window.innerWidth - margin)) {
		scrollableAncestor(elementAtCursor(), "x")?.scrollBy({ left: dx * step * 4, behavior: "smooth" })
	} else {
		x = nextX
		y = nextY
	}
	lastCursorUse = Date.now()
	showCursor()
	hover(elementAtCursor())
}

// Sites open menus on hover and close them when the mouse leaves.
function hover(target: Element | null) {
	if (pointer("move")) return
	if (target !== hovered) {
		if (hovered?.isConnected) {
			dispatchMouse(hovered, "pointerout")
			dispatchMouse(hovered, "mouseout")
		}
		if (target) {
			dispatchMouse(target, "pointerover")
			dispatchMouse(target, "mouseover")
		}
		hovered = target
	}
	if (target) dispatchMouse(target, "mousemove")
}

function clickAtCursor() {
	lastCursorUse = Date.now()
	showCursor()
	if (pointer("click")) return
	const element = elementAtCursor()
	if (!element) return
	if (element instanceof HTMLVideoElement) {
		togglePlay()
		return
	}
	// Overlays often cover the actual button: prefer an interactive ancestor, then a single interactive child.
	let target: Element = element.closest(INTERACTIVE) ?? element
	if (target === element && !element.matches(INTERACTIVE)) {
		const children = element.querySelectorAll(INTERACTIVE)
		if (children.length === 1) target = children[0]
	}
	if (target instanceof HTMLElement) target.focus({ preventScroll: true })
	for (const type of ["pointerdown", "mousedown", "pointerup", "mouseup"]) dispatchMouse(target, type)
	if (target instanceof HTMLElement) target.click()
	else dispatchMouse(target, "click")
}

// Clicks the video like a mouse would, so the site's player stays in sync. Calling
// play() and pause() directly gets undone by players such as Prime Video's.
function togglePlay() {
	const video = playerVideo()
	if (!video) return
	const rect = video.getBoundingClientRect()
	if (pointer("click", rect.left + rect.width / 2, rect.top + rect.height / 2)) return
	if (video.paused) void video.play()
	else video.pause()
}

function isEditable(element: Element | null): boolean {
	if (!(element instanceof HTMLElement)) return false
	return element.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(element.tagName)
}

function onKeyDown(event: KeyboardEvent) {
	if (!event.isTrusted) return
	const key = event.key
	const editing = isEditable(document.activeElement)
	const mode = currentMode()
	let handled = true

	switch (key) {
		case "ArrowLeft":
		case "ArrowRight":
			// In the player, the site's own shortcuts seek.
			if (editing || mode === "player") handled = false
			else moveCursor(key === "ArrowLeft" ? -1 : 1, 0, event.repeat)
			break
		case "ArrowUp":
		case "ArrowDown": {
			const direction = key === "ArrowUp" ? -1 : 1
			if (mode === "player") {
				// Bring back the cursor at the bottom, where the player controls are.
				x = Math.round(window.innerWidth / 2)
				y = Math.round(window.innerHeight * 0.85)
				lastCursorUse = Date.now()
				showCursor()
				wakeControls()
			} else moveCursor(0, direction, event.repeat)
			break
		}
		case "Enter":
			if (editing) handled = false
			else if (mode === "player") togglePlay()
			else clickAtCursor()
			break
		default:
			handled = false
	}
	if (handled) {
		event.preventDefault()
		event.stopImmediatePropagation()
	}
}

// Called by the app for the Back button: "handled" when done here, "escape" when the app
// should press Escape, which closes the players, and "history" to go back in history.
function back(): "handled" | "escape" | "history" {
	if (!playerVideo()) return "history"
	if (currentMode() === "cursor") {
		lastCursorUse = 0
		hideCursor()
		return "handled"
	}
	return "escape"
}

function start() {
	window.addEventListener("keydown", onKeyDown, true)
	document.addEventListener("fullscreenchange", () => cursor && ensureCursor())
	;(globalThis as { __seTv?: unknown }).__seTv = { back }
	showCursor()
}

start()
