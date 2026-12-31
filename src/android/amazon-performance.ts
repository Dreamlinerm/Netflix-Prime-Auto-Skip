// Makes Prime Video's site lighter for TV devices, which have little memory and slow
// processors. Runs at document start, before the site's own scripts. Each part only changes
// what the site itself offers a switch for, and does nothing once the site no longer has it.
import { HOLD_PLAYER_ATTRIBUTE, LOAD_PLAYER_EVENT } from "./player-hold"

/**
 * Start pages play trailers in the banner, in 1080p: the video decoder and the page never rest.
 * The site asks for the trailers of banners and cards separately, so it is made to ask for none
 * for banners, which then show their picture. Cards still play a preview when the user rests on them.
 */
function disableBannerTrailers() {
	const stringify = JSON.stringify as (...args: unknown[]) => string
	JSON.stringify = function (value: unknown, ...rest: unknown[]) {
		const request = value as { placement?: unknown; preroll?: unknown } | null | undefined
		if (request?.preroll === true && typeof request.placement === "string" && request.placement.endsWith("_HERO"))
			value = { ...request, preroll: false, trailer: false }
		return stringify.call(JSON, value, ...rest)
	} as typeof JSON.stringify
}

type TitlePage = { atf?: { state?: { autoplayTrailerHero?: object } } }

/**
 * Title pages play a trailer behind the title, which even goes on behind the player. It is part
 * of the page's data, both when the page loads and when the site opens it from another page.
 */
function disableTitleTrailers() {
	const removeTrailer = (data: any) => {
		const page: TitlePage | undefined = data?.init?.preparations?.body ?? data?.body
		if (page?.atf?.state?.autoplayTrailerHero) page.atf.state.autoplayTrailerHero = {}
		return data
	}
	const parse = JSON.parse
	JSON.parse = (text, reviver) => removeTrailer(parse.call(JSON, text, reviver))
	const json = Response.prototype.json
	Response.prototype.json = async function (this: Response) {
		return removeTrailer(await json.call(this))
	}
}

const PREVIEW = '[data-testid="draper-player"]'
/** How long a preview stays open before it loads the player, which keeps the page busy for seconds. */
const PREVIEW_REST_MS = 700

const CARD = '[data-testid="card"], [data-testid="super-carousel-card"], [data-testid="variant-card"]'

/** Previews start muted, with a small button for the sound. On a TV, those of cards play with sound. */
function unmutePreviews() {
	document.addEventListener(
		"playing",
		(event) => {
			const video = event.target
			if (!(video instanceof HTMLVideoElement && video.closest(PREVIEW))) return
			const card = video.closest(CARD)
			// The site's own button: it also keeps the sound on for the next previews, so also
			// for videos that play in the background of a page. Those stay silent.
			if (card) card.querySelector<HTMLElement>('[data-testid="draper-player-controls-unmute"] button')?.click()
			else video.muted = true
		},
		true,
	)
}

/**
 * Blurring what scrolls under the header costs the GPU a pass over the screen for each frame.
 * The header and its menus get a solid background instead of the see-through one. Also hides
 * the spinner of play buttons while the player is held back: nothing is loading.
 */
function simplifyStyles() {
	// There is no element to add a <style> to yet.
	const sheet = new CSSStyleSheet()
	sheet.replaceSync(`
		*, *::before, *::after { backdrop-filter: none !important; }
		[data-testid="desktop-nav"]::before, [data-testid$="-dropdown-content"]::before { background-color: #191e25 !important; }
		[${HOLD_PLAYER_ATTRIBUTE}] [data-testid="play-button-spinner"] { display: none !important; }
	`)
	document.adoptedStyleSheets = [...document.adoptedStyleSheets, sheet]
}

/** Pages to find a title on. Title pages play, so they get the player at once. */
function isBrowsePage(): boolean {
	return !/\/(detail|dp|watch|gp\/product)\//.test(location.pathname) && !/[?&]autoplay=/.test(location.search)
}

/**
 * The site loads its player (a script of 9 MB) on every page, which takes a TV as long as the
 * rest of the page. On browse pages, it waits until the user rests on a play button or a
 * card with a preview, presses OK or opens a title. Until then, the site shows its play buttons as loading.
 */
function holdPlayer() {
	const src = Object.getOwnPropertyDescriptor(HTMLScriptElement.prototype, "src")
	if (!src?.set || !src.get) return
	const setSrc = src.set
	let held: { script: HTMLScriptElement; url: string }[] = []
	let released = false
	let pageCheck: ReturnType<typeof setInterval> | undefined

	const release = () => {
		if (released) return
		released = true
		clearInterval(pageCheck)
		document.documentElement.removeAttribute(HOLD_PLAYER_ATTRIBUTE)
		for (const { script, url } of held) setSrc.call(script, url)
		held = []
	}

	let previewSince = 0
	const checkPage = () => {
		// The site opens titles without loading a new page.
		if (!isBrowsePage()) release()
		// A card opened its preview: not when the user only passes it.
		else if (!document.querySelector(PREVIEW)) previewSince = 0
		else if (!previewSince) previewSince = performance.now()
		else if (performance.now() - previewSince >= PREVIEW_REST_MS) release()
	}

	Object.defineProperty(HTMLScriptElement.prototype, "src", {
		...src,
		set(this: HTMLScriptElement, url: string) {
			if (released || !/\/WebPlayerSDK\.js/.test(String(url)) || !isBrowsePage()) {
				setSrc.call(this, url)
				return
			}
			held.push({ script: this, url })
			// The site starts a timer right before this, after which it tries again elsewhere.
			// Timer ids count up. Loading errors still make it try again.
			const next = window.setTimeout(() => {}, 0)
			clearTimeout(next)
			clearTimeout(next - 1)
			document.documentElement.setAttribute(HOLD_PLAYER_ATTRIBUTE, "")
			pageCheck ??= setInterval(checkPage, 200)
		},
	})
	window.addEventListener(LOAD_PLAYER_EVENT, release)
	// Any click may start a video, except on links to other pages, which load faster without the player.
	window.addEventListener(
		"pointerdown",
		(event) => {
			if (!(event.target instanceof Element && event.target.closest("a[href]"))) release()
		},
		true,
	)
}

for (const part of [disableBannerTrailers, disableTitleTrailers, unmutePreviews, simplifyStyles, holdPlayer]) {
	try {
		part()
	} catch (error) {
		console.warn("Streaming Enhanced:", part.name, error)
	}
}
