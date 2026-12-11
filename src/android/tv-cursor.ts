// Cursor mode of the remote navigation: the arrow keys move a virtual mouse cursor and
// OK clicks at its position. Works on every page, also where focus navigation finds nothing.
import { dispatchMouse, elementAt, nativePointer, overlayParent, syntheticClick } from "./tv-pointer"

const CURSOR_SIZE = 24
const BASE_STEP = 40
const HIDE_AFTER_MS = 4000

let x = Math.round(window.innerWidth / 2)
let y = Math.round(window.innerHeight / 2)
let cursor: HTMLDivElement | null = null
let hideTimer: ReturnType<typeof setTimeout> | undefined
let hovered: Element | null = null

export function cursorPosition(): { x: number; y: number } {
	return { x, y }
}

export function setCursorPosition(newX: number, newY: number) {
	x = Math.round(Math.min(Math.max(newX, 0), window.innerWidth - 1))
	y = Math.round(Math.min(Math.max(newY, 0), window.innerHeight - 1))
}

function ensureCursor(): HTMLDivElement {
	if (!cursor) {
		cursor = document.createElement("div")
		cursor.id = "streaming-enhanced-cursor"
		cursor.style.cssText = `position:fixed;width:${CURSOR_SIZE}px;height:${CURSOR_SIZE}px;margin:${-CURSOR_SIZE / 2}px 0 0 ${-CURSOR_SIZE / 2}px;border-radius:50%;background:rgba(0,174,239,.75);border:2px solid #fff;box-shadow:0 0 8px rgba(0,0,0,.6);z-index:2147483647;pointer-events:none;display:none;`
	}
	const parent = overlayParent()
	if (cursor.parentElement !== parent) parent.appendChild(cursor)
	return cursor
}

export function showCursor(hideAfter = HIDE_AFTER_MS) {
	const element = ensureCursor()
	element.style.left = `${x}px`
	element.style.top = `${y}px`
	element.style.display = "block"
	clearTimeout(hideTimer)
	hideTimer = setTimeout(() => (element.style.display = "none"), hideAfter)
}

export function hideCursor() {
	clearTimeout(hideTimer)
	if (cursor) cursor.style.display = "none"
}

/** Keeps the cursor inside the fullscreen element, which is the only thing rendered. */
export function reparentCursor() {
	if (cursor) ensureCursor()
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

export function moveCursor(dx: number, dy: number, repeat: boolean, hideAfter?: number) {
	const step = repeat ? BASE_STEP * 2 : BASE_STEP
	const margin = CURSOR_SIZE
	const nextX = x + dx * step
	const nextY = y + dy * step
	if (dy !== 0 && (nextY < margin || nextY > window.innerHeight - margin)) {
		const scroller = scrollableAncestor(elementAt(x, y), "y")
		if (scroller) scroller.scrollBy({ top: dy * step * 4, behavior: "smooth" })
		else window.scrollBy({ top: dy * step * 4, behavior: "smooth" })
	} else if (dx !== 0 && (nextX < margin || nextX > window.innerWidth - margin)) {
		scrollableAncestor(elementAt(x, y), "x")?.scrollBy({ left: dx * step * 4, behavior: "smooth" })
	} else {
		x = nextX
		y = nextY
	}
	showCursor(hideAfter)
	hover(elementAt(x, y))
}

// Sites open menus on hover and close them when the mouse leaves.
function hover(target: Element | null) {
	if (nativePointer("move", x, y)) return
	if (target !== hovered) {
		if (hovered?.isConnected) {
			dispatchMouse(hovered, "pointerout", x, y)
			dispatchMouse(hovered, "mouseout", x, y)
		}
		if (target) {
			dispatchMouse(target, "pointerover", x, y)
			dispatchMouse(target, "mouseover", x, y)
		}
		hovered = target
	}
	if (target) dispatchMouse(target, "mousemove", x, y)
}

/** Wakes the site's player controls, which appear on mouse movement. */
export function wakeAtCursor(fallback: Element | null) {
	if (nativePointer("move", x, y)) return
	const target = elementAt(x, y) ?? fallback
	if (!target) return
	dispatchMouse(target, "pointermove", x, y)
	dispatchMouse(target, "mousemove", x, y)
}

export function clickAtCursor(hideAfter?: number) {
	showCursor(hideAfter)
	if (nativePointer("click", x, y)) return
	const element = elementAt(x, y)
	if (element) syntheticClick(element, x, y)
}
