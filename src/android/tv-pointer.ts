// Mouse input for the remote navigation of the Android TV app. The app turns moves and
// clicks into real Android mouse events (`seTv`, MousePointer.kt), because sites ignore
// synthetic DOM events in places, such as Prime Video's player controls. Without the app,
// this falls back to dispatching DOM events.

export type NativeTv = {
	postMessage(message: string): void
	addEventListener(type: "message", listener: (event: { data: string }) => void): void
}

export const INTERACTIVE =
	"a[href], button, input, select, textarea, label, summary, [role='button'], [role='link'], [tabindex]"

export function nativeTv(): NativeTv | undefined {
	return (globalThis as { seTv?: NativeTv }).seTv
}

/** Sends real mouse input at (x, y) through the app. Returns false without the app. */
export function nativePointer(action: "move" | "click", x: number, y: number): boolean {
	const native = nativeTv()
	if (!native) return false
	native.postMessage(JSON.stringify({ action, x: x / window.innerWidth, y: y / window.innerHeight }))
	return true
}

/** Moves the mouse out of the page, so sites close what they opened on hover. */
export function nativeLeave() {
	nativeTv()?.postMessage(JSON.stringify({ action: "leave" }))
}

export function dispatchMouse(target: Element, type: string, x: number, y: number) {
	const init = { bubbles: true, cancelable: true, composed: true, clientX: x, clientY: y, view: window }
	if (type.startsWith("pointer")) target.dispatchEvent(new PointerEvent(type, { ...init, pointerType: "mouse" }))
	else target.dispatchEvent(new MouseEvent(type, init))
}

/** Clicks like a mouse without the app: overlays often cover the actual button. */
export function syntheticClick(element: Element, x: number, y: number) {
	let target: Element = element.closest(INTERACTIVE) ?? element
	if (target === element && !element.matches(INTERACTIVE)) {
		const children = element.querySelectorAll(INTERACTIVE)
		if (children.length === 1) target = children[0]
	}
	if (target instanceof HTMLElement) target.focus({ preventScroll: true })
	for (const type of ["pointerdown", "mousedown", "pointerup", "mouseup"]) dispatchMouse(target, type, x, y)
	if (target instanceof HTMLElement) target.click()
	else dispatchMouse(target, "click", x, y)
}

/**
 * The element at (x, y), ignoring our own overlays, which have `pointer-events: none`.
 * Looks into shadow roots, where players such as Disney+'s keep their controls.
 */
export function elementAt(x: number, y: number): Element | null {
	let hit = document.elementFromPoint(x, y)
	while (hit?.shadowRoot) {
		const inner = hit.shadowRoot.elementFromPoint(x, y)
		if (!inner || inner === hit) break
		hit = inner
	}
	return hit
}

/** The parent, continuing from a shadow root to its host. */
export function parentOf(element: Element): Element | null {
	if (element.parentElement) return element.parentElement
	const root = element.getRootNode()
	return root instanceof ShadowRoot ? root.host : null
}

/** Like `contains`, but also into shadow roots. */
export function deepContains(container: Element, element: Element): boolean {
	for (let el: Element | null = element; el; el = parentOf(el)) if (el === container) return true
	return false
}

/** Like `querySelectorAll` on the document, but also in open shadow roots. */
export function deepQueryAll(selector: string): Element[] {
	const result: Element[] = []
	const visit = (root: Document | ShadowRoot) => {
		result.push(...root.querySelectorAll(selector))
		for (const element of root.querySelectorAll("*")) if (element.shadowRoot) visit(element.shadowRoot)
	}
	visit(document)
	return result
}

/** Our overlays move into the fullscreen element, since nothing outside it is rendered. */
export function overlayParent(): Element {
	return document.fullscreenElement ?? document.body ?? document.documentElement
}
