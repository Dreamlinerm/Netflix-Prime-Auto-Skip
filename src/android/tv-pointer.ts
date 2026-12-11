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

/** The element at (x, y), ignoring our own overlays, which have `pointer-events: none`. */
export function elementAt(x: number, y: number): Element | null {
	return document.elementFromPoint(x, y)
}

/** Our overlays move into the fullscreen element, since nothing outside it is rendered. */
export function overlayParent(): Element {
	return document.fullscreenElement ?? document.body ?? document.documentElement
}
