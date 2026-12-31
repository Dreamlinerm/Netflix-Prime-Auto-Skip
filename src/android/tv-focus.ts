// Focus mode of the remote navigation, like native Android TV apps: the arrow keys move a
// highlight to the nearest clickable element in that direction, the page scrolls to keep it
// in view, and OK clicks it. The highlight follows the element while the page moves.
import {
	deepContains,
	deepQueryAll,
	elementAt,
	nativePointer,
	overlayParent,
	parentOf,
	syntheticClick,
} from "./tv-pointer"
import { loadPlayer, playerHeld, waitsForPlayer } from "./player-hold"

export type Direction = "left" | "right" | "up" | "down"
type Rect = { left: number; top: number; right: number; bottom: number; width: number; height: number }

const CANDIDATES =
	"a[href], button, input:not([type='hidden']), select, textarea, summary, [role='button'], [role='link'], [role='tab'], [role='menuitem'], [role='option'], [role='checkbox'], [role='switch'], [role='slider'], [tabindex]:not([tabindex='-1'])"
const MIN_SIZE = 6
/** Fixed bars (headers) lower than this share of the window may cover elements that scrolling reveals. */
const MAX_BAR_SHARE = 0.4
const OPPOSITE: Record<Direction, Direction> = { left: "right", right: "left", up: "down", down: "up" }

let current: Element | null = null
let lastRect: Rect | null = null
/** The page of the highlighted element. A new page starts over at its top left. */
let focusUrl = ""
let ring: HTMLDivElement | null = null
let ringFrame = 0
let ringTimer: ReturnType<typeof setTimeout> | undefined
/** Frames in a row in which the highlighted element did not move. */
let stillFrames = 0
/** When the ring last checked that the element is still shown, which costs more than its position. */
let lastShownCheck = 0
/** What the ring shows, to only touch its style when that changes. */
let ringBox = ""
/**
 * Where the element ends up while the page scrolls to it: the ring waits there, instead of
 * appearing where the element was and riding along with the scroll.
 */
let scrollTarget: ScrollTarget | null = null
interface ScrollTarget {
	element: Element
	top: number
	until: number
	/** The element's last top, and in how many frames since then it did not move after it started to. */
	lastTop: number
	moved: boolean
	stillFrames: number
}
/** How long the ring waits at the target at most, in case the page scrolls somewhere else. */
const SCROLL_TARGET_MS = 1500
/** Frames in which a smooth scroll starts to move the page. */
const SCROLL_START_FRAMES = 6
/** Whether the mouse still has to go onto the element, once it rested there and stopped moving. */
let hoverPending = false
let hoverTimer: ReturnType<typeof setTimeout> | undefined
const HOVER_STILL_FRAMES = 3
/**
 * How long the highlight rests on an element before the mouse goes there. Sites react to
 * the mouse with heavy work (Prime Video enlarges cards and loads their details, up to a
 * second on TV devices): moving through a row skips it, like TV apps show details on a stop.
 */
const HOVER_DELAY_MS = 500
/** The previous element and the direction that left it, so the opposite direction returns to it. */
let previous: { element: Element; direction: Direction } | null = null

export function focused(): Element | null {
	return current?.isConnected ? current : null
}

/** The center of the highlighted element, or of where it was. */
export function focusPoint(): { x: number; y: number } | null {
	const rect = focused() ? current!.getBoundingClientRect() : lastRect
	if (!rect) return null
	return { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 }
}

function ensureRing(): HTMLDivElement {
	if (!ring) {
		ring = document.createElement("div")
		ring.id = "streaming-enhanced-focus"
		// Moved with transform, in its own layer, so following the element does not lay out or repaint the page.
		ring.style.cssText = `position:fixed;left:0;top:0;box-sizing:border-box;border:3px solid #fff;border-radius:8px;box-shadow:0 0 0 2px rgba(0,174,239,.9),0 0 18px 4px rgba(0,174,239,.55);z-index:2147483647;pointer-events:none;display:none;contain:strict;will-change:transform;`
		window.addEventListener("scroll", followElement, { capture: true, passive: true })
		window.addEventListener("resize", followElement, { passive: true })
	}
	const parent = overlayParent()
	if (ring.parentElement !== parent) parent.appendChild(ring)
	return ring
}

const RING_PADDING = 4

/** Set by the caller: whether the highlight should disappear (in the player). */
let hideWhen: () => boolean = () => false

export function setHideCheck(check: () => boolean) {
	hideWhen = check
}

/**
 * The element the mouse was moved onto, and its size before. Sites open details on hover
 * (Prime Video enlarges the card and shows its buttons below it), over the elements around it.
 */
let hovered: { element: Element; rect: Rect } | null = null
/** How long a move waits at most for what the hover opened to close. */
const UNHOVER_MAX_MS = 500

/** A place without clickable elements for the mouse: the edges of the window next to the element. */
function emptyPoint(): { x: number; y: number } | null {
	const point = focusPoint()
	const y = Math.min(Math.max(point?.y ?? window.innerHeight / 2, 1), window.innerHeight - 2)
	for (const [x, py] of [
		[1, y],
		[window.innerWidth - 2, y],
		[1, window.innerHeight - 2],
	]) {
		const hit = elementAt(x, py)
		if (hit && !hit.closest(CANDIDATES) && !(hovered && deepContains(hovered.element, hit))) return { x, y: py }
	}
	return null
}

/** Moves the mouse off the hovered element, so the site closes what it opened. */
function leaveHovered() {
	hovered = null
	const point = emptyPoint()
	if (point) nativePointer("move", point.x, point.y)
}

function sameSize(a: Rect, b: Rect): boolean {
	return Math.abs(a.width - b.width) < 2 && Math.abs(a.height - b.height) < 2
}

/**
 * Before a move from the hovered element: moves the mouse away and waits until the element
 * is back to its size, so the move does not go to the buttons the hover opened, which then
 * close, or skip the elements they cover.
 */
export async function unhover(): Promise<void> {
	const element = focused()
	if (!hovered || hovered.element !== element || hoverAtOnce()) return
	const before = hovered.rect
	leaveHovered()
	const start = performance.now()
	while (performance.now() - start < UNHOVER_MAX_MS) {
		if (sameSize(toRect(element!.getBoundingClientRect()), before)) return
		await new Promise((resolve) => requestAnimationFrame(resolve))
	}
}

/** Whether a move first waits for what the hover opened to close. */
export function hoverOpen(): boolean {
	const element = focused()
	return !!hovered && hovered.element === element && !hoverAtOnce()
}

/** Set by the caller: whether the mouse follows the highlight at once (in the player). */
let hoverAtOnce: () => boolean = () => false

export function setHoverAtOnceCheck(check: () => boolean) {
	hoverAtOnce = check
}

/** After this many frames without movement, the ring checks less often. */
const STILL_FRAMES = 20
const IDLE_CHECK_MS = 250
const SHOWN_CHECK_MS = 200

function updateRing() {
	ringFrame = 0
	clearTimeout(ringTimer)
	ringTimer = undefined
	if (!ring || ring.style.display === "none") return
	const element = focused()
	const rect = element?.getBoundingClientRect()
	// The element disappeared (a closed dialog) or the player took over the screen.
	let gone = !element || !rect || rect.width === 0 || rect.height === 0
	const now = performance.now()
	if (!gone && now - lastShownCheck >= SHOWN_CHECK_MS) {
		lastShownCheck = now
		gone = !isShown(element!) || hideWhen()
	}
	if (gone) {
		clearFocus()
		return
	}
	lastRect = rect!
	let top = rect!.top
	if (scrollTarget) {
		const target = scrollTarget
		const arrived = Math.abs(rect!.top - target.top) < 2
		if (rect!.top !== target.lastTop) {
			target.moved = true
			target.stillFrames = 0
			target.lastTop = rect!.top
		} else target.stillFrames++
		// The scroll ended elsewhere, as the page changed meanwhile: the ring goes to the element.
		// Also when the page did not start to scroll at all.
		const stopped = target.stillFrames >= (target.moved ? HOVER_STILL_FRAMES : SCROLL_START_FRAMES)
		if (target.element !== element || arrived || stopped || now > target.until) scrollTarget = null
		else top = target.top
	}
	const x = Math.round(rect!.left - RING_PADDING)
	const y = Math.round(top - RING_PADDING)
	const width = Math.round(rect!.width + RING_PADDING * 2)
	const height = Math.round(rect!.height + RING_PADDING * 2)
	const box = `${x},${y},${width},${height}`
	if (box !== ringBox) {
		ringBox = box
		stillFrames = 0
		// No transition: the ring jumps to the new element, which is quicker on slow devices.
		ring.style.transform = `translate(${x}px,${y}px)`
		ring.style.width = `${width}px`
		ring.style.height = `${height}px`
	} else if (scrollTarget) stillFrames = 0
	else stillFrames++
	// The mouse goes onto the element once the page stopped scrolling, else it would hover
	// what scrolls under it.
	hoverOnceStill()
	// Follow scrolling and animations of the page every frame while it moves, else check now and then.
	if (stillFrames < STILL_FRAMES) ringFrame = requestAnimationFrame(updateRing)
	else ringTimer = setTimeout(updateRing, IDLE_CHECK_MS)
}

/** Moves the mouse onto the element if it rested there for long enough and the page is still. */
function hoverOnceStill() {
	if (!hoverPending || hoverTimer || stillFrames < HOVER_STILL_FRAMES) return
	// Prime Video turns off pointer events for the page until shortly after a scroll. The mouse
	// would hit nothing and not hover later either: the ring tries again.
	const point = hoverPoint()
	if (point && elementAt(point.x, point.y) === document.documentElement) return
	hoverPending = false
	hoverFocused()
}

/** Follows the element every frame again, as the page scrolls. */
function followElement() {
	if (!ring || ring.style.display === "none") return
	stillFrames = 0
	if (ringFrame) return
	clearTimeout(ringTimer)
	ringTimer = undefined
	ringFrame = requestAnimationFrame(updateRing)
}

function showRing() {
	const element = ensureRing()
	const hidden = element.style.display === "none"
	element.style.display = "block"
	lastShownCheck = 0
	if (hidden) {
		ringBox = ""
		updateRing()
	}
	followElement()
}

/**
 * Whether elements of a kind show keyboard focus themselves (see focusLook), learned from
 * the first of them: the ring then stays invisible on them, but still follows them for the mouse.
 */
const ownFocus = new Map<string, boolean>()
const OWN_FOCUS_CHECK_MS = 300

/** Elements of the same kind, such as the cards of a row, share tag, classes and role. */
function focusKind(element: Element): string {
	return `${location.host} ${element.tagName} ${element.getAttribute("class") ?? ""} ${element.getAttribute("role") ?? ""}`
}

/**
 * The elements whose styles can show the element's focus: the element and the wrappers and
 * children of about its size (Disney+ draws the frame on a child), and its other first
 * descendants. Larger ancestors such as rows and carousels are left out: they also move for
 * other reasons.
 */
function focusLookElements(element: Element): { boxes: Element[]; inside: Element[] } {
	const rect = element.getBoundingClientRect()
	const sameSize = (el: Element) => {
		const box = el.getBoundingClientRect()
		return (
			box.width <= rect.width * 1.3 + 16 &&
			box.height <= rect.height * 1.3 + 16 &&
			box.width >= rect.width * 0.7 &&
			box.height >= rect.height * 0.7
		)
	}
	const boxes = [element]
	for (
		let el = element.parentElement, i = 0;
		el && i < FOCUS_WRAPPER_LEVELS && sameSize(el);
		el = el.parentElement, i++
	) {
		boxes.push(el)
	}
	const inside: Element[] = []
	for (const el of Array.from(element.querySelectorAll("*")).slice(0, 12)) (sameSize(el) ? boxes : inside).push(el)
	return { boxes, inside }
}
const FOCUS_WRAPPER_LEVELS = 8

/**
 * The styles that show focus, each as "none" or a value: an outline, a shadow or a thick
 * border anywhere, and on the element and its wrappers also a frame (pseudo-element) that
 * fades in and a scale. Other scales and fades are left out, as carousels change them too.
 */
function focusLook({ boxes, inside }: { boxes: Element[]; inside: Element[] }): string[] {
	const looks: string[] = []
	const lines = (style: CSSStyleDeclaration) => {
		// The browser's own outline (auto) is thin, and sites often hide it in other ways.
		const outline =
			style.outlineStyle !== "none" && style.outlineStyle !== "auto" && style.outlineColor !== "rgba(0, 0, 0, 0)"
		looks.push(
			outline ? `${style.outlineStyle} ${style.outlineWidth} ${style.outlineColor}` : "none",
			style.boxShadow,
			parseFloat(style.borderTopWidth) >= 2 ? `${style.borderTopWidth} ${style.borderTopColor}` : "none",
		)
	}
	for (const el of boxes) {
		const style = getComputedStyle(el)
		lines(style)
		const scale = new DOMMatrixReadOnly(style.transform === "none" ? undefined : style.transform).a
		looks.push(scale >= 1.02 ? "scaled" : "none")
		for (const pseudo of ["::before", "::after"]) {
			const pseudoStyle = getComputedStyle(el, pseudo)
			const shown =
				pseudoStyle.content !== "none" && parseFloat(pseudoStyle.opacity) >= 0.5 && pseudoStyle.visibility !== "hidden"
			looks.push(shown ? "shown" : "none")
			if (shown) lines(pseudoStyle)
			else looks.push("none", "none", "none")
		}
	}
	for (const el of inside) lines(getComputedStyle(el))
	return looks
}

/** Whether a style that shows focus appeared or changed, other than going away. */
function showsFocus(before: string[], after: string[]): boolean {
	return after.some((value, i) => value !== before[i] && value !== "none" && !value.startsWith("0px"))
}

/**
 * The element whose browser focus outline is turned off: the browser draws a thin line
 * (orange on Android) where sites do not style focus, inside the ring.
 */
let noOutline: Element | null = null
const NO_OUTLINE_ATTRIBUTE = "data-streaming-enhanced-no-outline"

function hideBrowserOutline(element: Element | null) {
	noOutline?.removeAttribute(NO_OUTLINE_ATTRIBUTE)
	noOutline = null
	if (!element || getComputedStyle(element).outlineStyle !== "auto") return
	if (!document.getElementById(NO_OUTLINE_ATTRIBUTE)) {
		const style = document.createElement("style")
		style.id = NO_OUTLINE_ATTRIBUTE
		style.textContent = `[${NO_OUTLINE_ATTRIBUTE}]:focus { outline: none !important; }`
		;(document.head ?? document.documentElement).appendChild(style)
	}
	element.setAttribute(NO_OUTLINE_ATTRIBUTE, "")
	noOutline = element
}

function setRingVisible(visible: boolean) {
	if (ring) ring.style.visibility = visible ? "" : "hidden"
}

export function hideRing() {
	if (ring) ring.style.display = "none"
	cancelAnimationFrame(ringFrame)
	clearTimeout(ringTimer)
	ringFrame = 0
	ringTimer = undefined
}

/** Keeps the highlight inside the fullscreen element, which is the only thing rendered. */
export function reparentRing() {
	if (ring) ensureRing()
}

export function clearFocus() {
	hideRing()
	hoverPending = false
	hovered = null
	scrollTarget = null
	hideBrowserOutline(null)
	clearTimeout(hoverTimer)
	hoverTimer = undefined
	current = null
	previous = null
}

function toRect(rect: DOMRect): Rect {
	return {
		left: rect.left,
		top: rect.top,
		right: rect.right,
		bottom: rect.bottom,
		width: rect.width,
		height: rect.height,
	}
}

function isEditable(element: Element): boolean {
	if (element instanceof HTMLInputElement)
		return !/^(button|submit|reset|checkbox|radio|range|color|file|image)$/.test(element.type)
	return element instanceof HTMLTextAreaElement || (element instanceof HTMLElement && element.isContentEditable)
}

function isDisabled(element: Element): boolean {
	// Play buttons that wait for the player: resting on one loads it.
	if (waitsForPlayer(element)) return false
	return (element as HTMLButtonElement).disabled === true || element.getAttribute("aria-disabled") === "true"
}

/**
 * Whether a fixed or sticky bar (a header) covers the element, and scrolling the page,
 * which scrollIntoView does, moves it out from under the bar.
 */
function underBar(hit: Element): boolean {
	for (let el: Element | null = hit; el && el !== document.body; el = parentOf(el)) {
		const position = getComputedStyle(el).position
		if (position !== "fixed" && position !== "sticky") continue
		const bar = el.getBoundingClientRect()
		if (bar.height >= window.innerHeight * MAX_BAR_SHARE) return false
		const scroller = document.scrollingElement ?? document.documentElement
		const atTop = bar.top + bar.height / 2 < window.innerHeight / 2
		return atTop ? scroller.scrollTop > 0 : scroller.scrollTop + window.innerHeight < scroller.scrollHeight
	}
	return false
}

/** Whether ancestors that do not scroll (`overflow: hidden` without scrolling) cut the element off completely. */
function clippedAway(element: Element, rect: Rect): boolean {
	// Once a container scrolls on an axis, scrolling it moves the element into its ancestors too.
	let scrolledX = false
	let scrolledY = false
	for (let el = parentOf(element); el && el !== document.body; el = parentOf(el)) {
		const style = getComputedStyle(el)
		if (style.overflowX === "visible" && style.overflowY === "visible") continue
		const box = el.getBoundingClientRect()
		// `overflow: hidden` cuts off what does not fit; only auto and scroll let users scroll.
		const scrollsX = el.scrollWidth > el.clientWidth && /(auto|scroll)/.test(style.overflowX)
		const scrollsY = el.scrollHeight > el.clientHeight && /(auto|scroll)/.test(style.overflowY)
		if (!scrolledX && !scrollsX && style.overflowX !== "visible" && (rect.right <= box.left || rect.left >= box.right))
			return true
		if (!scrolledY && !scrollsY && style.overflowY !== "visible" && (rect.bottom <= box.top || rect.top >= box.bottom))
			return true
		scrolledX ||= scrollsX
		scrolledY ||= scrollsY
		if (style.position === "fixed") break
	}
	return false
}

/**
 * Arrow buttons of carousels, which focus navigation does not need: focusing the cards
 * scrolls them. They lie at the edge of the window or on top of a container that scrolls
 * horizontally.
 */
function isCarouselArrow(element: Element, rect: Rect): boolean {
	if (rect.width > window.innerWidth * 0.1) return false
	// Arrows of carousels as wide as the window (banners at the top of start pages).
	const edge = window.innerWidth * 0.02
	if (rect.top < window.innerHeight && rect.bottom > 0 && (rect.left <= edge || rect.right >= window.innerWidth - edge))
		return rect.height <= window.innerHeight * 0.3
	const x = rect.left + rect.width / 2
	const y = rect.top + rect.height / 2
	if (x < 0 || y < 0 || x >= window.innerWidth || y >= window.innerHeight) return false
	for (const below of document.elementsFromPoint(x, y)) {
		if (below === element || deepContains(below, element) || deepContains(element, below)) continue
		if (below.scrollWidth <= below.clientWidth) continue
		if (/(auto|scroll)/.test(getComputedStyle(below).overflowX)) return true
	}
	return false
}

/** Whether the user can see and reach the element: it is rendered, not cut off and not covered (by a dialog). */
function isReachable(element: Element, rect: Rect): boolean {
	if (isDisabled(element)) return false
	if (element.closest("[aria-hidden='true'], [inert]")) return false
	if (
		"checkVisibility" in element &&
		!element.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true } as CheckVisibilityOptions)
	)
		return false
	if (clippedAway(element, rect)) return false
	if (isCarouselArrow(element, rect)) return false
	// The site turns off pointer events on these, so they cannot be found by their position.
	if (waitsForPlayer(element)) return true
	// Elements in the window must not be covered. Others are checked once scrolled into view.
	const points = [
		[rect.left + rect.width / 2, rect.top + rect.height / 2],
		[rect.left + rect.width * 0.2, rect.top + rect.height * 0.2],
		[rect.right - rect.width * 0.2, rect.top + rect.height * 0.2],
		[rect.left + rect.width * 0.2, rect.bottom - rect.height * 0.2],
		[rect.right - rect.width * 0.2, rect.bottom - rect.height * 0.2],
	].filter(([px, py]) => px >= 0 && py >= 0 && px < window.innerWidth && py < window.innerHeight)
	if (points.length === 0) return true
	let coveredByBar = false
	for (const [px, py] of points) {
		const hit = elementAt(px, py)
		if (!hit) continue
		// Nothing on top: sites turn off pointer events while the page scrolls (Prime Video),
		// then the hit goes through everything to the page.
		if (hit === document.documentElement || hit === document.body) return true
		if (hit === element || deepContains(element, hit)) return true
		// Some cards put a transparent button or link over each other: either one is fine.
		if (deepContains(hit, element) && hit.matches(CANDIDATES)) return true
		if (!coveredByBar && underBar(hit)) coveredByBar = true
	}
	return coveredByBar
}

/** Share of the window from which a fixed layer counts as a dialog that keeps the focus inside. */
const MIN_MODAL_SHARE = 0.3

function isShown(element: Element): boolean {
	const rect = element.getBoundingClientRect()
	if (rect.width === 0 || rect.height === 0) return false
	return !("checkVisibility" in element) || element.checkVisibility({ checkVisibilityCSS: true })
}

/** Whether [layer] lies over clickable elements of the page, which then cannot be clicked. */
function coversPage(layer: Element, all: { element: Element; rect: Rect }[]): boolean {
	const box = layer.getBoundingClientRect()
	for (const { element, rect } of all) {
		if (deepContains(layer, element)) continue
		const x = rect.left + rect.width / 2
		const y = rect.top + rect.height / 2
		if (x < Math.max(box.left, 0) || x >= Math.min(box.right, window.innerWidth)) continue
		if (y < Math.max(box.top, 0) || y >= Math.min(box.bottom, window.innerHeight)) continue
		const hit = elementAt(x, y)
		if (hit && deepContains(layer, hit)) return true
	}
	return false
}

/**
 * An open dialog, cookie banner or similar layer over the page. Focus stays inside it,
 * like for keyboard users, since what it covers cannot be clicked. Fixed backgrounds (like
 * trailers behind the page) do not count, as they do not cover anything.
 */
function modalRoot(all: { element: Element; rect: Rect }[]): Element | null {
	for (const dialog of document.querySelectorAll("dialog[open], [aria-modal='true']")) {
		if (isShown(dialog) && dialog.querySelector(CANDIDATES)) return dialog
	}
	const windowArea = window.innerWidth * window.innerHeight
	const checked = new Set<Element>()
	for (const [fx, fy] of [
		[0.5, 0.5],
		[0.5, 0.75],
		[0.25, 0.5],
		[0.75, 0.5],
	]) {
		let layer: Element | null = null
		for (let el = elementAt(window.innerWidth * fx, window.innerHeight * fy); el; el = parentOf(el)) {
			if (el === document.body || el === document.documentElement) break
			if (getComputedStyle(el).position === "fixed") layer = el
		}
		if (!layer || checked.has(layer)) continue
		checked.add(layer)
		const rect = layer.getBoundingClientRect()
		const area = Math.min(rect.width, window.innerWidth) * Math.min(rect.height, window.innerHeight)
		if (area < windowArea * MIN_MODAL_SHARE || !layer.querySelector(CANDIDATES)) continue
		if (coversPage(layer, all)) return layer
	}
	return null
}

/**
 * Whether elements lie within a window's size of the window, kept up to date by the
 * browser. Measuring each element is slow on TV devices, and start pages have hundreds
 * of links: moves measure only these. `scrollMargin` lets cards just outside a carousel count.
 */
const nearWindow = new WeakMap<Element, boolean>()
let nearObserver: IntersectionObserver | null | undefined

function nearFilter(): ((element: Element) => boolean) | null {
	if (nearObserver === undefined) {
		// Without scrollMargin, cards outside a carousel would never count as near.
		nearObserver =
			"IntersectionObserver" in window && "scrollMargin" in IntersectionObserver.prototype
				? new IntersectionObserver(
						(entries) => {
							for (const entry of entries) nearWindow.set(entry.target, entry.isIntersecting)
						},
						{ rootMargin: "100%", scrollMargin: "100%" } as IntersectionObserverInit,
					)
				: null
	}
	const observer = nearObserver
	if (!observer) return null
	return (element) => {
		const near = nearWindow.get(element)
		if (near !== undefined) return near
		// New elements are measured until the observer has checked them.
		nearWindow.set(element, true)
		observer.observe(element)
		return true
	}
}

/** The clickable elements, measured. With [nearOnly], only those near the window. */
function candidates(nearOnly = false): { element: Element; rect: Rect }[] {
	const near = nearOnly ? nearFilter() : null
	const all: { element: Element; rect: Rect }[] = []
	for (const element of deepQueryAll(CANDIDATES)) {
		if (element.id === "streaming-enhanced-focus") continue
		if (near && !near(element)) continue
		const rect = element.getBoundingClientRect()
		if (rect.width < MIN_SIZE || rect.height < MIN_SIZE) continue
		all.push({ element, rect: toRect(rect) })
	}
	const modal = modalRoot(all)
	const result = modal ? all.filter(({ element }) => deepContains(modal, element)) : all
	const minBackdropArea = window.innerWidth * window.innerHeight * MIN_BACKDROP_SHARE
	return result.filter((candidate) => !isBackdrop(candidate, result, minBackdropArea))
}

/** Share of the window from which a link with buttons on it counts as a backdrop. */
const MIN_BACKDROP_SHARE = 0.25

/**
 * Big links behind other buttons, like the banners at the top of start pages. Focusing
 * them would hide the buttons on top, since those lie inside them.
 */
function isBackdrop(
	{ element, rect }: { element: Element; rect: Rect },
	all: { element: Element; rect: Rect }[],
	minArea: number,
) {
	if (rect.width * rect.height < minArea) return false
	return all.some(
		(other) =>
			other.element !== element &&
			!deepContains(other.element, element) &&
			other.rect.left >= rect.left &&
			other.rect.right <= rect.right &&
			other.rect.top >= rect.top &&
			other.rect.bottom <= rect.bottom,
	)
}

/** Overlap of the ranges [a1, a2] and [b1, b2]. */
function overlap(a1: number, a2: number, b1: number, b2: number): number {
	return Math.min(a2, b2) - Math.max(a1, b1)
}

/**
 * Distance to a candidate in [direction], or null when it is not in that direction. Like
 * Android's FocusFinder, candidates in the "beam" (overlapping on the other axis) come first.
 */
function score(from: Rect, to: Rect, direction: Direction): number | null {
	const horizontal = direction === "left" || direction === "right"
	// Elements inside the current one (small buttons on a card) or mostly behind it do not count.
	const tolerance = Math.min(horizontal ? from.width : from.height, horizontal ? to.width : to.height) * 0.3
	let major: number
	switch (direction) {
		case "right":
			if (to.left < from.right - tolerance || to.left + to.width / 2 <= from.left + from.width / 2) return null
			major = Math.max(0, to.left - from.right)
			break
		case "left":
			if (to.right > from.left + tolerance || to.left + to.width / 2 >= from.left + from.width / 2) return null
			major = Math.max(0, from.left - to.right)
			break
		case "down":
			if (to.top < from.bottom - tolerance || to.top + to.height / 2 <= from.top + from.height / 2) return null
			major = Math.max(0, to.top - from.bottom)
			break
		case "up":
			if (to.bottom > from.top + tolerance || to.top + to.height / 2 >= from.top + from.height / 2) return null
			major = Math.max(0, from.top - to.bottom)
			break
	}
	const beam = horizontal
		? overlap(from.top, from.bottom, to.top, to.bottom)
		: overlap(from.left, from.right, to.left, to.right)
	const gap = Math.max(0, -beam)
	// Among elements in the beam, prefer those aligned with the start (rows of cards).
	const offset = horizontal ? Math.abs(to.top - from.top) : Math.abs(to.left - from.left)
	// Elements just beside the beam, such as the cards next to a small link between them,
	// still come before elements in the beam that lie rows further.
	const outOfBeam = beam > 0 ? 0 : Math.min(window.innerHeight / 3, gap * 6)
	return major + gap * 3 + offset * 0.2 + outOfBeam
}

/**
 * Where scrollIntoView with `block: "center"` puts the element, when the page itself scrolls
 * to it. Null when a container inside the page scrolls instead.
 */
function windowScrollTarget(element: Element, rect: DOMRect): ScrollTarget | null {
	// Fixed and sticky elements, such as headers, do not move with the page.
	for (
		let el: Element | null = element;
		el && el !== document.body && el !== document.documentElement;
		el = el.parentElement
	) {
		const style = getComputedStyle(el)
		if (style.position === "fixed" || style.position === "sticky") return null
		if (el !== element && el.scrollHeight > el.clientHeight && /(auto|scroll)/.test(style.overflowY)) return null
	}
	const page = document.scrollingElement ?? document.documentElement
	const maxScroll = page.scrollHeight - window.innerHeight
	const scroll = Math.max(
		-window.scrollY,
		Math.min(maxScroll - window.scrollY, rect.top - (window.innerHeight - rect.height) / 2),
	)
	return {
		element,
		top: rect.top - scroll,
		until: performance.now() + SCROLL_TARGET_MS,
		lastTop: rect.top,
		moved: false,
		stillFrames: 0,
	}
}

function isVisibleInWindow(rect: Rect, margin: number): boolean {
	return (
		rect.top >= margin &&
		rect.bottom <= window.innerHeight - margin &&
		rect.left >= 0 &&
		rect.right <= window.innerWidth
	)
}

/**
 * How long the highlight rests on a play button before the site's player loads, which keeps
 * the page busy for seconds: not when the user only passes it. OK loads it at once.
 */
const PLAYER_REST_MS = 1500
let playerTimer: ReturnType<typeof setTimeout> | undefined

export function focusElement(element: Element, direction?: Direction) {
	if (direction && current && current !== element && current.isConnected) previous = { element: current, direction }
	else if (!direction) previous = null
	current = element
	focusUrl = location.href
	clearTimeout(playerTimer)
	if (playerHeld() && waitsForPlayer(element)) playerTimer = setTimeout(loadPlayer, PLAYER_REST_MS)
	const rect = element.getBoundingClientRect()
	const margin = window.innerHeight * 0.08
	const scrolls = !isVisibleInWindow(rect, margin)
	scrollTarget = null
	if (scrolls) {
		// Fixed headers cover the top edge.
		const verticallyVisible = rect.top >= margin && rect.bottom <= window.innerHeight - margin
		const horizontallyVisible = rect.left >= 0 && rect.right <= window.innerWidth
		// Centered, so the neighbors are visible and the arrows of carousels do not cover it.
		element.scrollIntoView({
			behavior: "smooth",
			block: verticallyVisible ? "nearest" : "center",
			inline: horizontallyVisible ? "nearest" : "center",
		})
		if (!verticallyVisible) scrollTarget = windowScrollTarget(element, rect)
	}
	// Site styles for keyboard focus. Text fields would open the keyboard: OK does that.
	const focuses = element instanceof HTMLElement && !isEditable(element)
	const kind = focusKind(element)
	const lookElements =
		focuses && !ownFocus.has(kind) && !element.contains(document.activeElement) ? focusLookElements(element) : null
	const before = lookElements && focusLook(lookElements)
	if (focuses) element.focus({ preventScroll: true })
	hideBrowserOutline(focuses ? element : null)
	showRing()
	setRingVisible(!(focuses && ownFocus.get(kind)))
	if (before) {
		// Sites animate their focus styles: compare once the transition is mostly done.
		setTimeout(() => {
			if (ownFocus.has(kind)) return
			const shows = showsFocus(before, focusLook(lookElements!))
			ownFocus.set(kind, shows)
			if (current === element) setRingVisible(!shows)
		}, OWN_FOCUS_CHECK_MS)
	}
	if (ring?.style.display === "none") {
		hoverFocused()
		return
	}
	clearTimeout(hoverTimer)
	hoverTimer = undefined
	hoverPending = true
	// Players hide their controls when the mouse leaves: there, it goes along at once.
	if (hoverAtOnce()) {
		if (!scrolls) {
			hoverPending = false
			hoverFocused()
		}
		return
	}
	// Off the previous element at once: sites close what they opened on hover, such as
	// Prime Video's details, which cover the cards around it and so also where the mouse goes next.
	if (hovered && hovered.element !== element) leaveHovered()
	hoverTimer = setTimeout(() => {
		hoverTimer = undefined
		// Still scrolling: the ring sends it once the page stops.
		hoverOnceStill()
	}, HOVER_DELAY_MS)
}

/**
 * Where the mouse goes for the highlighted element: onto it, or just above a slider,
 * since players show a preview of the time under the mouse on their timeline.
 */
export function hoverPoint(): { x: number; y: number } | null {
	const point = focusPoint()
	const element = focused()
	if (!point || !element || !isSlider(element)) return point
	return { x: point.x, y: Math.max(0, element.getBoundingClientRect().top - 40) }
}

/** Moves the mouse onto the element, for sites that show details or controls on hover. */
export function hoverFocused() {
	const point = hoverPoint()
	const element = focused()
	if (point && point.x >= 0 && point.y >= 0 && point.x < window.innerWidth && point.y < window.innerHeight) {
		if (element) hovered = { element, rect: toRect(element.getBoundingClientRect()) }
		nativePointer("move", point.x, point.y)
	}
}

/** The reachable element nearest to (x, y), to start from. */
export function focusNearest(x: number, y: number, within?: (element: Element) => boolean): boolean {
	const all = candidates()
		.filter(({ element }) => !within || within(element))
		.map((candidate) => {
			const { rect } = candidate
			const dx = Math.max(rect.left - x, 0, x - rect.right)
			const dy = Math.max(rect.top - y, 0, y - rect.bottom)
			return { ...candidate, distance: Math.hypot(dx, dy * 1.5) }
		})
		.sort((a, b) => a.distance - b.distance)
	for (const { element, rect } of all) {
		if (!isReachable(element, rect)) continue
		focusElement(element)
		return true
	}
	return false
}

/** Moves the highlight. Returns false when nothing is in that direction. */
export function moveFocus(direction: Direction, within?: (element: Element) => boolean): boolean {
	const element = focused()
	if (!element) {
		if (location.href === focusUrl) {
			// The site replaced the element: continue from where it was.
			const point = focusPoint()
			if (point) return focusNearest(point.x, point.y, within)
		}
		// A new page: a text field the site focused (sign-in forms), or the top left of the
		// content. Other elements sites focus are often unimportant (Prime Video's mute button).
		const active = document.activeElement
		if (active && isEditable(active) && active.matches(CANDIDATES) && (!within || within(active))) {
			const rect = toRect(active.getBoundingClientRect())
			if (rect.width >= MIN_SIZE && rect.height >= MIN_SIZE && isReachable(active, rect)) {
				focusElement(active)
				return true
			}
		}
		return focusNearest(window.innerWidth * 0.1, window.innerHeight * 0.4, within)
	}
	const from = toRect(element.getBoundingClientRect())
	// First among the elements near the window, where moves almost always go. A target out
	// of line may mean that the one in line is further out, such as the next card of a carousel.
	const near = candidates(true)
	if (near.some((candidate) => candidate.element === element) && moveFrom(element, from, near, direction, within, true))
		return true
	const all = candidates()
	// A dialog opened over the element: continue in the dialog.
	if (!all.some((candidate) => candidate.element === element)) {
		return focusNearest(from.left + from.width / 2, from.top + from.height / 2, within)
	}
	return moveFrom(element, from, all, direction, within)
}

function moveFrom(
	element: Element,
	from: Rect,
	all: { element: Element; rect: Rect }[],
	direction: Direction,
	within?: (element: Element) => boolean,
	inBeamOnly = false,
): boolean {
	// Back to where the opposite direction came from, like rows that remember their position.
	if (
		previous &&
		previous.direction === OPPOSITE[direction] &&
		previous.element.isConnected &&
		all.some((candidate) => candidate.element === previous!.element)
	) {
		const rect = toRect(previous.element.getBoundingClientRect())
		if (score(from, rect, direction) !== null && isReachable(previous.element, rect)) {
			const target = previous.element
			previous = null
			focusElement(target, direction)
			previous = null
			return true
		}
	}
	const scored: { element: Element; rect: Rect; score: number }[] = []
	for (const candidate of all) {
		if (candidate.element === element || deepContains(element, candidate.element)) continue
		if (within && !within(candidate.element)) continue
		const value = score(from, candidate.rect, direction)
		if (value !== null) scored.push({ ...candidate, score: value })
	}
	scored.sort((a, b) => a.score - b.score)
	for (const candidate of scored) {
		if (!isReachable(candidate.element, candidate.rect)) continue
		if (inBeamOnly && !inBeam(from, candidate.rect, direction)) return false
		focusElement(candidate.element, direction)
		return true
	}
	return false
}

/** Whether [to] overlaps [from] across [direction], like the next card of a row. */
function inBeam(from: Rect, to: Rect, direction: Direction): boolean {
	return direction === "left" || direction === "right"
		? overlap(from.top, from.bottom, to.top, to.bottom) > 0
		: overlap(from.left, from.right, to.left, to.right) > 0
}

/** How long OK on a play button waits for the player at most. */
const PLAYER_WAIT_MS = 30_000
let playerWait: ReturnType<typeof setInterval> | undefined

/** Clicks a play button once the player has loaded, unless the user moved on. */
function clickWhenReady(element: Element) {
	const until = performance.now() + PLAYER_WAIT_MS
	clearInterval(playerWait)
	playerWait = setInterval(() => {
		const waits = waitsForPlayer(element)
		if (waits && focused() === element && performance.now() < until) return
		clearInterval(playerWait)
		if (!waits && focused() === element) clickFocused()
	}, 100)
}

/** Clicks the highlighted element like a mouse. */
export function clickFocused(): boolean {
	const element = focused()
	if (!element) return false
	if (waitsForPlayer(element)) {
		loadPlayer()
		clickWhenReady(element)
		return true
	}
	// Covered by a dialog that opened since: the caller moves the focus into it instead.
	const candidate = candidates().find((each) => each.element === element)
	if (!candidate || !isReachable(element, candidate.rect)) return false
	const rect = element.getBoundingClientRect()
	const x = rect.left + rect.width / 2
	const y = rect.top + rect.height / 2
	const inWindow = x >= 0 && y >= 0 && x < window.innerWidth && y < window.innerHeight
	const hit = inWindow ? elementAt(x, y) : null
	// A real click where it lands on the element (or on what covers it on purpose, see isReachable).
	if (hit && (deepContains(element, hit) || deepContains(hit, element)) && nativePointer("click", x, y)) return true
	syntheticClick(element, x, y)
	return true
}

/** Sliders, such as the timeline of a player, where Left and Right change the value. */
export function isSlider(element: Element | null): boolean {
	return (
		!!element &&
		((element instanceof HTMLInputElement && element.type === "range") || element.getAttribute("role") === "slider")
	)
}

/**
 * Highlights the element that [prefer] picks among the reachable ones that [within]
 * allows, or else the one nearest to (x, y) that is not a slider.
 */
export function focusPreferred(
	prefer: (element: Element) => boolean,
	x: number,
	y: number,
	within?: (element: Element) => boolean,
): boolean {
	const all = candidates().filter(({ element }) => !within || within(element))
	const preferred = all.find(({ element, rect }) => prefer(element) && isReachable(element, rect))
	if (preferred) {
		focusElement(preferred.element)
		return true
	}
	return focusNearest(x, y, (element) => !isSlider(element) && (!within || within(element)))
}

export function isEditableElement(element: Element | null): boolean {
	return !!element && isEditable(element)
}
