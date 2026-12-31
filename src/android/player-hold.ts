// What the remote navigation and amazon-performance.ts agree on: they are separate scripts.

/** On the root element while the site's player is held back. */
export const HOLD_PLAYER_ATTRIBUTE = "data-streaming-enhanced-player-held"
/** Sent on the window when the user is about to play something. */
export const LOAD_PLAYER_EVENT = "streaming-enhanced-load-player"

const PLAY_BUTTON = "[data-testid*='play' i]"

export function loadPlayer() {
	window.dispatchEvent(new Event(LOAD_PLAYER_EVENT))
}

export function playerHeld(): boolean {
	return document.documentElement.hasAttribute(HOLD_PLAYER_ATTRIBUTE)
}

/** Buttons the site disables only until its player has loaded. */
export function waitsForPlayer(element: Element): boolean {
	return element.getAttribute("aria-disabled") === "true" && element.matches(PLAY_BUTTON)
}
