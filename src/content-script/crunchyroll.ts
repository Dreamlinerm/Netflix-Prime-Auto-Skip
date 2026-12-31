import { sendMessage } from "webext-bridge/content-script"
import extensionLogo from "@/assets/Logo/NetflixAmazon Auto-Skip.svg?inline"
import {
	startSharedFunctions,
	Platforms,
	createSlider,
	getColorForRating,
	getIsTransparent,
	getDiffInDays,
	onPageChange,
} from "@/content-script/shared-functions"
startSharedFunctions(Platforms.Crunchyroll)
// Global Variables

const { data: settings, promise } = useBrowserSyncStorage<settingsType>("settings", defaultSettings)
const { data: crunchyList, promise: crunchyListPromise } = useBrowserSyncStorage<CrunchyList>("crunchyList", [], false)
const date = new Date()
const today = date.toISOString().split("T")[0]
const config = { attributes: true, childList: true, subtree: true }
async function logStartOfAddon() {
	console.log("%cStreaming enhanced", "color: #00aeef;font-size: 2em;")
	console.log("Settings", settings.value)
}

type StatisticsKey =
	| "AmazonAdTimeSkipped"
	| "NetflixAdTimeSkipped"
	| "DisneyAdTimeSkipped"
	| "IntroTimeSkipped"
	| "RecapTimeSkipped"
	| "SegmentsSkipped"
async function addSkippedTime(startTime: number, endTime: number, key: StatisticsKey) {
	if (typeof startTime === "number" && typeof endTime === "number" && endTime > startTime) {
		console.log(key, endTime - startTime)
		settings.value.Statistics[key] += endTime - startTime
		sendMessage("increaseBadge", {}, "background")
	}
}

async function startCrunchyroll() {
	// watch ready state
	await promise
	await crunchyListPromise
	logStartOfAddon()
	if (settings.value.Crunchyroll.releaseCalendar) Crunchyroll_ReleaseCalendar()
	if (settings.value.Crunchyroll.profile) {
		const pickInterval = setInterval(function () {
			Crunchyroll_AutoPickProfile()
		}, 100)
		// only click on profile on page load not when switching profiles
		setTimeout(function () {
			clearInterval(pickInterval)
		}, 2000)
	}
	if (settings.value.Video.playOnFullScreen) startPlayOnFullScreen()
	if (settings.value.Video.doubleClick) startdoubleClick()
	if (settings.value.Crunchyroll.speedSlider) Crunchyroll_SpeedKeyboard()
	CrunchyrollObserver.observe(document, config)
	getMALCache()
}
// #region MAL Rating
// MyAnimeList integration: shows a TMDB-badge-style rating in the bottom right corner of browse cards
type MALNode = {
	id: number
	title: string
	main_picture?: { medium: string; large: string }
	mean?: number
	num_scoring_users?: number
	media_type?: string
	start_date?: string
}
type MALSearchResponse = {
	data?: Array<{ node: MALNode }>
}
type MALCacheEntry = {
	id: number
	title: string
	score: number | null
	num_scoring_users: number
	media_type: string
	start_date: string
	poster: string | null
	date: string
}
type MALCacheType = { [title: string]: MALCacheEntry }
let MALCache: MALCacheType = {}
// how long a rating should be kept in the cache before refetching
const MALGCdiff = 30

function getMALUrl(id: number) {
	return `https://myanimelist.net/anime/${id}`
}

async function getMALCache() {
	const result = await browser.storage.local.get("MALCache")
	MALCache = result?.MALCache as MALCacheType
	if (typeof MALCache !== "object") {
		console.log("MALCache not found, creating new one", MALCache)
		try {
			await browser.storage.local.set({ MALCache: {} })
		} catch (error) {
			console.log(error)
		}
		MALCache = {}
	}
	if (settings.value.Crunchyroll?.showRating) startMALRatingInterval()
	if (getDiffInDays(settings.value.General.MALGCdate, date) >= MALGCdiff) malGarbageCollection()
	browser.storage.onChanged.addListener(function (changes, areaName) {
		if (areaName === "local" && changes?.MALCache) MALCache = changes.MALCache.newValue as MALCacheType
	})
}
// set MAL Cache if cache size under 5MB
async function setMALCache() {
	const size = new TextEncoder().encode(JSON.stringify(MALCache)).length
	const megaBytes = size / 1024 / 1024
	if (megaBytes < 5) {
		await browser.storage.local.set({ MALCache })
	} else {
		console.log("MALCache cleared", megaBytes)
		MALCache = {}
		await browser.storage.local.set({ MALCache })
	}
}
async function malGarbageCollection() {
	// clear every rating older than 30 days
	console.log("malGarbageCollection started, deleting old ratings:")
	const keys = Object.keys(MALCache)
	for (const key of keys) {
		if (getDiffInDays(MALCache[key].date, date) >= MALGCdiff) {
			delete MALCache[key]
		}
	}
	settings.value.General.MALGCdate = today
	setMALCache()
}

// MAL's search endpoint returns a 400 "invalid q" for very long queries, so trim to
// just the part before a subtitle-separating colon, then hard-cap the length as a safety net
const MAL_MAX_QUERY_LENGTH = 64
function getMALSearchQuery(title: string) {
	const beforeColon = title.split(":")[0].trim()
	return beforeColon.slice(0, MAL_MAX_QUERY_LENGTH).trim()
}

async function getMALInfo(title: string, card: HTMLElement) {
	const searchUrl = `https://api.myanimelist.net/v2/anime?q=${encodeURIComponent(getMALSearchQuery(title))}&limit=1&fields=mean,num_scoring_users,media_type,start_date,main_picture`
	const data: MALSearchResponse = await sendMessage("fetch", { url: searchUrl, type: "mal" }, "background")
	const node = data?.data?.[0]?.node
	if (!node) console.log("MAL: no match or fetch error for", title, data)
	const compiledData: MALCacheEntry = {
		id: node?.id ?? 0,
		title: node?.title ?? title,
		score: node?.mean ?? null,
		num_scoring_users: node?.num_scoring_users ?? 0,
		media_type: node?.media_type ?? "",
		start_date: node?.start_date ?? "",
		poster: node?.main_picture?.medium ?? null,
		date: today,
	}
	MALCache[title] = compiledData
	setMALRatingOnCard(card, compiledData)
	setMALCache()
}

function setMALRatingOnCard(card: HTMLElement, data: MALCacheEntry) {
	if (card.querySelector("#mal-rating")) return
	// no MAL match: still show a "?" badge instead of nothing, same as the TMDB rating badge does
	// On the TV, a link would be one more stop for the remote's focus navigation on every card.
	const linked = data?.id && !__ANDROID__
	const a = linked ? document.createElement("a") : document.createElement("div")
	a.id = "mal-rating"
	if (linked) {
		;(a as HTMLAnchorElement).href = getMALUrl(data.id)
		;(a as HTMLAnchorElement).target = "_blank"
	}
	const voteCount = data.num_scoring_users || 0
	const score = data.score ?? 0
	Object.assign(a.style, {
		position: "absolute",
		bottom: "0",
		right: "0.2vw",
		color: "black",
		textDecoration: "none",
		background: getColorForRating(score, voteCount < 50),
		borderRadius: "5px",
		padding: "0 2px 0 2px",
		zIndex: "2",
		fontSize: "1vw",
	})
	if (data.score) {
		let releaseText = ""
		if (settings.value.Video?.showYear && data.start_date) {
			releaseText = new Date(data.start_date).getFullYear() + "-"
		}
		a.textContent = releaseText + data.score.toFixed(1)
	} else {
		a.textContent = "?"
	}
	card.style.position = "relative"
	card.appendChild(a)
	if (getIsTransparent(score, voteCount < 50)) {
		const greyOverlay = document.createElement("div")
		Object.assign(greyOverlay.style, {
			position: "absolute",
			top: "0",
			left: "0",
			right: "0",
			bottom: "0",
			background: "rgba(40, 40, 40, 0.7)",
			pointerEvents: "none",
			zIndex: "1",
		})
		card.appendChild(greyOverlay)
	}
}

// no-match results (id 0, e.g. from a since-fixed query bug or a transient API error) are
// retried much sooner than real matches, instead of being stuck for the full 30-day cache window
const MAL_NO_MATCH_RETRY_DAYS = 1
function addMALRating() {
	const cards = document.querySelectorAll('div[data-t~="series-card"]:not(.mal-rated)')
	cards.forEach((cardEl) => {
		const card = cardEl as HTMLElement
		card.classList.add("mal-rated")
		const title = card.querySelector('h3[data-t="title"] a')?.textContent?.trim()
		if (!title) return
		const cached = MALCache[title]
		const cacheTtlDays = cached?.id ? MALGCdiff : MAL_NO_MATCH_RETRY_DAYS
		if (cached && getDiffInDays(cached.date, date) < cacheTtlDays) {
			setMALRatingOnCard(card, cached)
		} else {
			getMALInfo(title, card)
		}
	})
}

async function startMALRatingInterval() {
	addMALRating()
	const MALRatingInterval = setInterval(function () {
		if (!settings.value.Crunchyroll?.showRating) {
			console.log("stopped observing| MAL Rating")
			clearInterval(MALRatingInterval)
			return
		}
		addMALRating()
	}, 1000)
}
// #endregion
// #region Crunchyroll
// Crunchyroll functions
const CrunchyrollObserver = new MutationObserver(onPageChange(Crunchyroll))
async function Crunchyroll() {
	if (settings.value.Crunchyroll?.profile) Crunchyroll_profile()
	const video = document.querySelector("video")
	if (!video) return
	if (settings.value.Crunchyroll?.bigPlayer) Crunchyroll_bigPlayerStyle()
	const time = video?.currentTime
	Crunchyroll_Intro_Outro(video, time)
	if (settings.value.Crunchyroll?.speedSlider) Crunchyroll_SpeedSlider(video)
	if (settings.value.Video?.scrollVolume) Crunchyroll_scrollVolume(video)
}
async function Crunchyroll_profile() {
	// save profile
	const img = document.querySelector(".avatar-wrapper img") as HTMLImageElement
	if (img && img.src !== settings.value.General.Crunchyroll_profilePicture) {
		settings.value.General.Crunchyroll_profilePicture = img.src
		//setStorage()
		console.log("Profile switched to", img.src)
	}
}
async function Crunchyroll_AutoPickProfile() {
	// click on profile picture
	if (document.querySelector(".profile-item-name")) {
		document.querySelectorAll(".erc-profile-item img")?.forEach((element) => {
			const img = element as HTMLImageElement
			if (img.src === settings.value.General.Crunchyroll_profilePicture) {
				img.click()
				console.log("Profile automatically chosen:", img.src)
				settings.value.Statistics.SegmentsSkipped++
				sendMessage("increaseBadge", {}, "background")
			}
		})
	}
}
const styleId = "enhanced-crunchyroll-big-player-style"
async function Crunchyroll_bigPlayerStyle() {
	const existingStyle = document.getElementById(styleId)
	if (existingStyle) return

	// keep the header above the player in normal flow (not sticky/overlayed)
	const style = document.createElement("style")
	style.id = styleId
	const styles = /*css*/ `
      .video-player-wrapper{
					max-height: calc(100vw / 1.7777);
          height: 100vh;
      }
			[class^="app-layout__header"] {
					position: absolute;
          top: 0;
          width: 100%;
          height: 3.75rem;
          z-index: 999;
			}
      .erc-large-header {
          position: absolute;
          top: 0;
          width: 100%;
          height: 3.75rem;
          z-index: 999;
      }
      .erc-large-header .header-content {
          position: absolute;
          top: -3.75rem;
          transition: top 0.4s, top 0.4s;
      }
      .erc-large-header:hover .header-content {
          top: 0;
      }
  `
	style.textContent = styles
	document.head.appendChild(style)
}

async function Crunchyroll_scrollVolume(video: HTMLVideoElement) {
	const volumeControl = document.querySelector(
		'[data-testid="bottom-left-controls-stack"]:not(.enhanced) [data-testid="volume-slider-container"]',
	) as HTMLElement
	if (volumeControl) {
		volumeControl?.parentElement?.classList.add("enhanced")
		volumeControl.addEventListener("wheel", (event: WheelEvent) => {
			event.preventDefault()
			let volume = video.volume
			if (event.deltaY < 0) volume = Math.min(1, volume + 0.1)
			else volume = Math.max(0, volume - 0.1)
			video.volume = volume
		})
	}
}

function OnFullScreenChange() {
	const video = document.querySelector("video") as HTMLVideoElement
	if (document.fullscreenElement && video) {
		video.play()
		console.log("auto-played on fullscreen")
		settings.value.Statistics.SegmentsSkipped++
		sendMessage("increaseBadge", {}, "background")
	}
}
async function startPlayOnFullScreen() {
	if (settings.value.Video?.playOnFullScreen) {
		console.log("started observing| PlayOnFullScreen")
		addEventListener("fullscreenchange", OnFullScreenChange)
	} else {
		console.log("stopped observing| PlayOnFullScreen")
		removeEventListener("fullscreenchange", OnFullScreenChange)
	}
}

export function shouldBlockPreviewSkip(ariaLabel: string | null | undefined, skipAfterCredits: boolean): boolean {
	return !skipAfterCredits && (ariaLabel?.toLowerCase().includes("preview") ?? false)
}

// add timeout because it can skip mid sentence if language is not japanese.
let skipped = false
let reverseButtonClicked = false
let reverseButtonStartTime: number
let reverseButtonEndTime: number
async function Crunchyroll_Intro_Outro(video: HTMLVideoElement, time: number) {
	// If skips at second 0 it cancels previous watch time
	if (video.paused || video.currentTime <= 2) return
	// check if intro or outro
	const isOutro = time > video.duration / 2
	if (!settings.value.Crunchyroll?.skipIntro && !isOutro) return
	if (!settings.value.Crunchyroll?.skipCredits && isOutro) return
	// saves the audio language to settings
	if (!reverseButtonClicked) {
		const button = document.querySelector('button:has(svg[data-testid="skip-intro-icon"])') as HTMLElement
		const ariaLabel = button?.getAttribute("aria-label")
		if (
			button &&
			button.checkVisibility({ opacityProperty: true }) &&
			!skipped &&
			!ariaLabel?.toLowerCase()?.includes("recap")
		) {
			skipped = true
			setTimeout(function () {
				if (isOutro && settings.value.Crunchyroll?.skipAfterCredits) {
					const nextEpButton = document.querySelector('[data-testid="next-episode-button"]') as HTMLElement
					if (nextEpButton) {
						nextEpButton.click()
						console.log("Outro skipped", nextEpButton)
					} else {
						button?.click()
						console.log("Outro skipped", button)
					}
				} else if (shouldBlockPreviewSkip(ariaLabel, !!settings.value.Crunchyroll?.skipAfterCredits)) {
					console.log("After-credits preview left alone (skipAfterCredits disabled)", button)
				} else {
					button?.click()
					console.log("Intro skipped", button, settings.value.General.Crunchyroll_skipTimeout)
					setTimeout(function () {
						CrunchyrollGobackbutton(time, video?.currentTime)
						addSkippedTime(time, video?.currentTime, "IntroTimeSkipped")
					}, 600)
				}
				setTimeout(function () {
					skipped = false
				}, 2000)
			}, settings.value.General.Crunchyroll_skipTimeout)
		}
	} else if (!document.querySelector(".reverse-button")) {
		addButton(reverseButtonStartTime, reverseButtonEndTime)
	}
}

function addButton(startTime: number, endTime: number) {
	if (reverseButtonClicked) return
	const button = document.createElement("div")
	button.setAttribute(
		"class",
		"reverse-button kat:inline-flex kat:items-center kat:justify-center kat:rounded-full kat:border kat:border-solid kat:ps-24 kat:pe-24 kat:pt-12 kat:pb-12 kat:text-sm kat:font-semibold kat:leading-none kat:transition-colors kat:duration-200 kat:outline-none kat:cursor-pointer kat:disabled:cursor-not-allowed kat:bg-neutral-50 kat:border-transparent kat:text-neutral-900 kat:hover:bg-neutral-200 kat:active:bg-neutral-300 kat:focus-visible:ring-4 kat:focus-visible:ring-taupe-600 kat:disabled:bg-neutral-600 kat:disabled:text-neutral-400 kat:z-1001 kat:gap-4 kat:min-w-161 kat:h-44 kat:shadow-lg kat:self-end kat:mr-40 kat:pointer-events-auto",
	)
	button.textContent = "Rewind?"

	const buttonTimeout = setTimeout(() => {
		button.remove()
	}, 5000)
	button.onclick = function () {
		reverseButtonClicked = true
		const reverseButton = document.querySelector('[data-testid="jump-backward-button"]') as HTMLElement
		// each click rewinds 10 seconds, so click multiple times if the skipped time is more than 10 seconds
		const clicksNeeded = Math.ceil((endTime - startTime) / 10)
		for (let i = 0; i < clicksNeeded; i++) {
			reverseButton?.click()
		}
		button.remove()
		clearTimeout(buttonTimeout)
		const waitTime = endTime - startTime + 2
		setTimeout(function () {
			reverseButtonClicked = false
		}, waitTime * 1000)
	}
	const position = document
		.querySelector('[data-testid="player-controls-root"]')
		?.querySelector('[data-testid="bottom-controls-autohide"]') as HTMLElement
	if (position) {
		position.before(button)
	}
}

async function CrunchyrollGobackbutton(startTime: number, endTime: number) {
	reverseButtonStartTime = startTime
	reverseButtonEndTime = endTime
	addButton(startTime, endTime)
}

const videoSpeed: Ref<number> = ref(1)
const CrunchyrollSliderStyle = "display: none;margin: auto;width:200px;"
const CrunchyrollSpeedStyle = "color: white;margin: auto;padding: 0 5px;width: 40px;"
async function Crunchyroll_SpeedSlider(video: HTMLVideoElement) {
	if (video) {
		const alreadySlider = document.querySelector("#videoSpeedSlider")
		if (!alreadySlider) {
			const position = document.querySelector('[data-testid="bottom-right-controls-stack"]') as HTMLElement
			if (position) {
				createSlider(video, videoSpeed, position, CrunchyrollSliderStyle, CrunchyrollSpeedStyle)
				document.querySelector('button[data-testid="playback-speed-button"]')?.remove()
			}
		} else {
			video.playbackRate = videoSpeed.value
		}
	}
}

async function Crunchyroll_SpeedKeyboard() {
	const steps = settings.value.General.sliderSteps / 10
	document.addEventListener("keydown", (event: KeyboardEvent) => {
		const video = document.querySelector("video") as HTMLVideoElement
		if (!video) return
		if (event.key === "d") {
			video.playbackRate = Math.min(video.playbackRate + steps * 2, settings.value.General.sliderMax / 10)
			videoSpeed.value = video.playbackRate
		} else if (event.key === "s") {
			video.playbackRate = Math.max(video.playbackRate - steps * 2, 0.6)
			videoSpeed.value = video.playbackRate
		}
	})
}

async function startdoubleClick() {
	// event listener for double click
	document.ondblclick = function () {
		const fullScreenButton = document.querySelector('button[data-testid="fullscreen-button"]') as HTMLElement
		fullScreenButton?.click()
	}
}

// #region Release Calendar
// Save queued shows with their series links and weekday/airtime. Restore saved shows only for upcoming slots;
// prune past airtimes and keep a prior-day entry only while its title is still listed in Crunchyroll's calendar.
// Restored tiles follow Crunchyroll's layout and time format.

export const getEpisodeRegex = /(\d+)(?!.*\d)/

const savedCalendarAttribute = "data-enhanced-saved-calendar"

function normalizeCalendarText(value: string, locale: string) {
	return value.toLocaleLowerCase(locale).replace(/[\p{P}\p{Z}\s]/gu, "")
}

export function parseCalendarReleaseTimestamp(
	weekdayLabel: string,
	timeLabel: string,
	locale: string,
	referenceDate = new Date(),
): string | null {
	const weekday = getCalendarWeekdayIndex(weekdayLabel, locale)
	const timeMatch = timeLabel.match(/(\d{1,2}):(\d{2})(?:\s*([ap])\.?m\.?)?/i)
	if (weekday === null || !timeMatch) return null

	let hours = Number(timeMatch[1])
	const minutes = Number(timeMatch[2])
	const meridiem = timeMatch[3]?.toLowerCase()
	if (minutes > 59 || (meridiem ? hours < 1 || hours > 12 : hours > 23)) return null
	if (meridiem === "p" && hours < 12) hours += 12
	if (meridiem === "a" && hours === 12) hours = 0
	const releaseDate = new Date(referenceDate)
	const daysUntilRelease = (weekday - referenceDate.getDay() + 7) % 7
	releaseDate.setDate(releaseDate.getDate() + daysUntilRelease)
	releaseDate.setHours(hours, minutes, 0, 0)
	return releaseDate.toISOString()
}

export function isCalendarReleaseQueued(card: ParentNode) {
	return card.querySelector('[data-t="remove-from-watchlist-btn"]') !== null
}

function getCalendarWeekdayIndex(label: string, locale: string) {
	const formatter = new Intl.DateTimeFormat(locale, { weekday: "long" })
	const referenceSunday = new Date(2026, 0, 4)
	for (let weekday = 0; weekday < 7; weekday++) {
		if (
			normalizeCalendarText(
				formatter.format(
					new Date(referenceSunday.getFullYear(), referenceSunday.getMonth(), referenceSunday.getDate() + weekday),
				),
				locale,
			) === normalizeCalendarText(label, locale)
		) {
			return weekday
		}
	}
	return null
}

export function isCalendarReleaseUpcoming(time: string, now = new Date()) {
	const release = new Date(time)
	if (Number.isNaN(release.getTime())) return false
	const daysUntilRelease = (release.getDay() - now.getDay() + 7) % 7
	if (daysUntilRelease !== 0) return true
	return release.getHours() * 60 + release.getMinutes() > now.getHours() * 60 + now.getMinutes()
}

function isCalendarReleasePastOnCurrentWeekday(time: string, now: Date) {
	const release = new Date(time)
	if (Number.isNaN(release.getTime()) || release.getDay() !== now.getDay()) return false
	return release.getHours() * 60 + release.getMinutes() <= now.getHours() * 60 + now.getMinutes()
}

// episodes sometimes air late, so wait this long before treating a missing one as not aired
const calendarLateBufferMinutes = 60
const minutesPerWeek = 7 * 24 * 60
export function isCalendarReleaseInLateBuffer(time: string, now = new Date()) {
	const release = new Date(time)
	if (Number.isNaN(release.getTime())) return false
	const getMinuteOfWeek = (date: Date) => (date.getDay() * 24 + date.getHours()) * 60 + date.getMinutes()
	const minutesSinceRelease = (getMinuteOfWeek(now) - getMinuteOfWeek(release) + minutesPerWeek) % minutesPerWeek
	return minutesSinceRelease < calendarLateBufferMinutes
}

export function isCalendarReleaseOnPastDay(time: string, columns: HTMLElement[], locale: string, now = new Date()) {
	const releaseWeekday = new Date(time).getDay()
	const currentColumnIndex = columns.findIndex((column) => {
		const weekdayLabel = column.querySelector(".day-weekday")?.textContent?.trim() ?? ""
		return getCalendarWeekdayIndex(weekdayLabel, locale) === now.getDay()
	})
	const releaseColumnIndex = columns.findIndex((column) => {
		const weekdayLabel = column.querySelector(".day-weekday")?.textContent?.trim() ?? ""
		return getCalendarWeekdayIndex(weekdayLabel, locale) === releaseWeekday
	})
	return currentColumnIndex >= 0 && releaseColumnIndex >= 0 && releaseColumnIndex < currentColumnIndex
}

export function isCalendarReleaseAlreadyShown(
	title: string | null | undefined,
	shownTitles: ReadonlySet<string>,
	locale: string,
) {
	if (!title) return false
	const normalizedTitle = normalizeCalendarText(title, locale)
	return Array.from(shownTitles).some((shownTitle) => normalizeCalendarText(shownTitle, locale) === normalizedTitle)
}

export function formatCalendarReleaseTime(time: string, locale: string, use24Hour?: boolean) {
	const options: Intl.DateTimeFormatOptions = { hour: "numeric", minute: "2-digit" }
	if (use24Hour !== undefined) options.hourCycle = use24Hour ? "h23" : "h12"
	return new Date(time).toLocaleTimeString(locale, options)
}

function getCalendarItemKey(item: CrunchyList[number]) {
	if (item.href?.includes("/watch/")) return item.href
	const release = new Date(item.time)
	return `${item.href ?? ""}|${release.getDay()}|${release.getHours()}:${release.getMinutes()}`
}

export function mergeCalendarItems(
	savedItems: CrunchyList,
	liveItems: CrunchyList,
	shownTitles: ReadonlySet<string>,
	columns: HTMLElement[],
	locale: string,
	now = new Date(),
): CrunchyList {
	const liveTitles = new Set(liveItems.map((item) => item.name ?? ""))
	const retainedItems = savedItems.filter((item) => {
		if (!item.href || !item.name) return false
		// the live card replaces the saved one, also when the episode aired at another time than usual
		if (isCalendarReleaseAlreadyShown(item.name, liveTitles, locale)) return false
		const alreadyShown = isCalendarReleaseAlreadyShown(item.name, shownTitles, locale)
		if (isCalendarReleaseInLateBuffer(item.time, now)) return true
		// its airtime is over but no episode is listed: the show has most likely finished airing
		if (
			isCalendarReleaseOnPastDay(item.time, columns, locale, now) ||
			isCalendarReleasePastOnCurrentWeekday(item.time, now)
		)
			return alreadyShown
		return isCalendarReleaseUpcoming(item.time, now) && !alreadyShown
	})
	const savedBanners = new Map(savedItems.map((item) => [item.href, item.banner]))
	const itemsByKey = new Map<string, CrunchyList[number]>()
	;[...retainedItems, ...liveItems].forEach((item) => {
		const key = getCalendarItemKey(item)
		// live cards carry no banner, so keep the one already saved for this show
		const banner = item.banner ?? savedBanners.get(item.href)
		const { href, name, time } = item
		itemsByKey.set(key, banner ? { href, name, time, banner } : { href, name, time })
	})
	return [...itemsByKey.values()].sort((a, b) => Date.parse(a.time) - Date.parse(b.time))
}

export function shouldDisplaySavedCalendarItem(
	item: CrunchyList[number],
	shownTitles: ReadonlySet<string>,
	columns: HTMLElement[],
	locale: string,
	now = new Date(),
) {
	if (isCalendarReleaseAlreadyShown(item.name, shownTitles, locale)) return false
	if (isCalendarReleaseInLateBuffer(item.time, now)) return true
	return isCalendarReleaseUpcoming(item.time, now) && !isCalendarReleaseOnPastDay(item.time, columns, locale, now)
}

const calendarImageRegex = /\/catalog\/crunchyroll\/([\w-]+\.\w+)(?:[?#]|$)/
export function getCalendarImageKey(src: string | null | undefined) {
	return src?.match(calendarImageRegex)?.[1]
}

export function getCalendarImageUrl(image: string) {
	return `https://imgsrv.crunchyroll.com/cdn-cgi/image/fit=contain,format=auto,quality=70,width=320,height=180/catalog/crunchyroll/${image}`
}

export function getSeriesId(href: string | null | undefined) {
	return href?.match(/\/series\/([^/?#]+)/)?.[1]
}

// Saved (not yet aired) shows always use the series banner, never an episode thumbnail,
// so they are easy to tell apart from episodes that actually aired
const seriesBanners = new Map<string, string | null>()
let seriesBannerFetch: Promise<void> | undefined
type CmsSeries = { id: string; images?: { poster_wide?: Array<Array<{ source: string; width: number }>> } }
async function fetchSeriesBanners(seriesIds: string[]) {
	const token = await getCrunchyrollToken()
	if (!token) return
	for (const idChunk of chunk(seriesIds, 50)) {
		const data = await getCrunchyrollApi<{ data?: CmsSeries[] }>(
			`/content/v2/cms/objects/${idChunk.join(",")}?ratings=false`,
			token,
		)
		data?.data?.forEach((series) => {
			seriesBanners.set(series.id, getCalendarImageKey(series.images?.poster_wide?.[0]?.[0]?.source) ?? null)
		})
	}
	// don't ask again for series that returned nothing
	seriesIds.forEach((id) => {
		if (!seriesBanners.has(id)) seriesBanners.set(id, null)
	})
}

function addSeriesBanners(items: CrunchyList, onLoaded: () => void): CrunchyList {
	const missing: string[] = []
	const result = items.map((item) => {
		if (item.banner) return item
		const seriesId = getSeriesId(item.href)
		if (!seriesId) return item
		const banner = seriesBanners.get(seriesId)
		if (banner) return { ...item, banner }
		if (banner === undefined) missing.push(seriesId)
		return item
	})
	if (missing.length > 0 && !seriesBannerFetch) {
		seriesBannerFetch = fetchSeriesBanners([...new Set(missing)])
			.catch((error) => console.log("Release calendar: could not load series banners", error))
			.finally(() => {
				seriesBannerFetch = undefined
				onLoaded()
			})
	}
	return result
}

export function getCalendarItemsFromPage(
	columns: HTMLElement[],
	locale: string,
): { items: CrunchyList; shownTitles: Set<string> } {
	const items: CrunchyList = []
	const shownTitles = new Set<string>()
	columns.forEach((column) => {
		const weekdayLabel = column.querySelector(".day-weekday")?.textContent?.trim() ?? ""
		column
			.querySelectorAll<HTMLElement>('[data-t="release-calendar-card"]:not([data-enhanced-saved-calendar])')
			.forEach((card) => {
				const seriesLink = card.querySelector<HTMLAnchorElement>('[data-t="series-page-link"]')
				const name = seriesLink?.textContent?.trim()
				if (name) shownTitles.add(name)
				if (!isCalendarReleaseQueued(card)) return
				const timeLabel = card.querySelector('[data-t="publish-time"]')?.textContent ?? ""
				const time = parseCalendarReleaseTimestamp(weekdayLabel, timeLabel, locale)
				if (!seriesLink?.href || !name || !time) return
				items.push({ href: seriesLink.href, name, time })
			})
	})
	return { items, shownTitles }
}

export function createSavedCalendarCell(item: CrunchyList[number], locale: string, use24Hour: boolean) {
	const cell = document.createElement("div")
	cell.className = "grid-cell enhanced-saved-calendar-cell"
	cell.setAttribute(savedCalendarAttribute, getCalendarItemKey(item))

	const card = document.createElement("div")
	card.className = "release-calendar-card--Aj27Z erc-release-card"
	const imageLink = document.createElement("a")
	imageLink.className = "release-calendar-card__thumbnail-wrapper--AYnvY"
	imageLink.href = item.href ?? ""
	imageLink.setAttribute("data-t", "series-page-link")
	const thumbnail = document.createElement("div")
	thumbnail.className = "release-calendar-card__thumbnail--2l0P2"
	const image = document.createElement("img")
	image.alt = ""
	image.loading = "lazy"
	image.style.display = "block"
	image.style.width = "100%"
	image.style.aspectRatio = "16 / 9"
	image.style.background = "#23252b"
	updateSavedCalendarCellImage(image, item)
	thumbnail.appendChild(image)
	imageLink.appendChild(thumbnail)
	card.appendChild(imageLink)

	const body = document.createElement("div")
	body.className = "release-calendar-card__body--qWW18"
	const time = document.createElement("span")
	time.className = "text--gq6o- text--is-bold--yth2a text--is-s--JP2oa release-calendar-card__publish-time--ERS32"
	time.setAttribute("data-t", "publish-time")
	time.textContent = formatCalendarReleaseTime(item.time, locale, use24Hour)
	body.appendChild(time)

	const title = document.createElement("h4")
	title.className = "text--gq6o- text--is-bold--yth2a text--is-m--pqiL- release-calendar-card__title--qU4s8"
	const titleLink = document.createElement("a")
	titleLink.className = "release-calendar-card__title-link--49V7a"
	titleLink.href = item.href ?? ""
	titleLink.setAttribute("data-t", "series-page-link")
	titleLink.textContent = item.name ?? ""
	title.appendChild(titleLink)
	body.appendChild(title)
	card.appendChild(body)
	cell.appendChild(card)
	return cell
}

// last episode thumbnail or series banner; the logo only if Crunchyroll has neither
export function getSavedCalendarImageSrc(item: CrunchyList[number]) {
	if (item.banner) return getCalendarImageUrl(item.banner)
	const seriesId = getSeriesId(item.href)
	// banner still loading: leave the placeholder empty instead of flashing the logo
	if (seriesId && seriesBanners.get(seriesId) === undefined) return ""
	return extensionLogo
}

function updateSavedCalendarCellImage(image: HTMLImageElement, item: CrunchyList[number]) {
	const src = getSavedCalendarImageSrc(item)
	if (image.getAttribute("src") === src || (!src && !image.hasAttribute("src"))) return
	if (src) image.src = src
	else image.removeAttribute("src")
	image.style.objectFit = item.banner ? "cover" : "contain"
}

export function updateSavedCalendarCellTime(cell: ParentNode, time: string, locale: string, use24Hour: boolean) {
	const timeElement = cell.querySelector<HTMLElement>('[data-t="publish-time"]')
	if (timeElement) timeElement.textContent = formatCalendarReleaseTime(time, locale, use24Hour)
}

function syncSavedCalendar(columns: HTMLElement[], locale: string) {
	const currentDate = new Date()
	const use24Hour = document.querySelector<HTMLInputElement>(timeFormatToggleSelector)?.checked ?? false
	const { items: liveItems, shownTitles } = getCalendarItemsFromPage(columns, locale)
	const savedItems = addSeriesBanners(
		mergeCalendarItems(toRaw(crunchyList.value), liveItems, shownTitles, columns, locale, currentDate),
		() => syncSavedCalendar(columns, locale),
	)
	if (JSON.stringify(toRaw(crunchyList.value)) !== JSON.stringify(savedItems)) crunchyList.value = savedItems

	const tilesToDisplay = new Map(
		savedItems
			.filter((item) => shouldDisplaySavedCalendarItem(item, shownTitles, columns, locale, currentDate))
			.map((item) => [getCalendarItemKey(item), item]),
	)
	document.querySelectorAll<HTMLElement>(`[${savedCalendarAttribute}]`).forEach((cell) => {
		const key = cell.getAttribute(savedCalendarAttribute) ?? ""
		const item = tilesToDisplay.get(key)
		if (!item) {
			cell.remove()
		} else {
			updateSavedCalendarCellTime(cell, item.time, locale, use24Hour)
			const image = cell.querySelector<HTMLImageElement>("img")
			if (image) updateSavedCalendarCellImage(image, item)
			tilesToDisplay.delete(key)
		}
	})
	tilesToDisplay.forEach((item) => {
		const itemWeekday = new Date(item.time).getDay()
		const column = columns.find((candidate) => {
			const weekdayLabel = candidate.querySelector(".day-weekday")?.textContent?.trim() ?? ""
			return getCalendarWeekdayIndex(weekdayLabel, locale) === itemWeekday
		})
		const dayBody = column?.querySelector<HTMLElement>(".day-body")
		if (dayBody) dayBody.appendChild(createSavedCalendarCell(item, locale, use24Hour))
	})
}

function addCalendarStyles() {
	if (document.getElementById("enhanced-crunchyroll-calendar-style")) return
	const style = document.createElement("style")
	style.id = "enhanced-crunchyroll-calendar-style"
	style.textContent = `
		/* hide instead of removing: React still owns the empty-day message */
		.day-body:has([${savedCalendarAttribute}]) [data-t="day-empty-message"] { display: none; }
		[${calendarProgressAttribute}] { position: relative; }
		[${calendarProgressAttribute}]::after {
			content: ""; position: absolute; left: 0; bottom: 0; height: 4px; z-index: 2;
			width: var(--enhanced-progress); background: #ff640a;
		}
		.${calendarWatchedClass} [${calendarProgressAttribute}] img { opacity: 0.4; }
		.${calendarWatchedClass} [${calendarProgressAttribute}]::before {
			content: "✓"; position: absolute; top: 50%; left: 50%; transform: translate(-50%, -50%); z-index: 2;
			width: 2rem; height: 2rem; border-radius: 50%; background: rgba(0, 0, 0, 0.7); color: #fff;
			display: flex; align-items: center; justify-content: center; font-weight: 700; font-size: 1.1rem;
		}
		.${calendarWatchedClass} [data-t="playable-icon"] { display: none; }
	`
	document.head.appendChild(style)
}

// #region Calendar buttons
// Crunchyroll keeps the audio filter and time format only in this browser's localStorage and resets the
// watchlist toggle on every visit. Save all three in the synced settings and restore them once per visit.
type CalendarButtons = settingsType["General"]["Crunchyroll_calendarButtons"]
const audioFilterStorageKey = "RELEASE_CALENDAR_AUDIO_FILTER"
const watchlistToggleSelector = 'input[name="release-calendar-watchlist-filter"]'
const timeFormatToggleSelector = 'input[name="release-calendar-time-format"]'
const audioFilterTriggerSelector = '.erc-language-filtering [role="button"]'
let calendarButtonsState: "pending" | "restoring" | "done" = "pending"
// last state seen on this page: save only changes made here, so a calendar open in another browser is not overwritten
let lastCalendarButtons: string | undefined

// "" means no audio filter
export function getCalendarAudioFilter(storage: Pick<Storage, "getItem"> = localStorage) {
	try {
		const value: unknown = JSON.parse(storage.getItem(audioFilterStorageKey) ?? "null")
		return typeof value === "string" ? value : ""
	} catch {
		return ""
	}
}

export function getCalendarButtons(root: ParentNode, audio: string, saved: CalendarButtons): CalendarButtons {
	// keep the saved value of a toggle that is not shown, e.g. the watchlist toggle while logged out
	return {
		saved: true,
		audio,
		watchlist: root.querySelector<HTMLInputElement>(watchlistToggleSelector)?.checked ?? saved.watchlist,
		use24Hour: root.querySelector<HTMLInputElement>(timeFormatToggleSelector)?.checked ?? saved.use24Hour,
	}
}

function setCalendarToggle(selector: string, checked: boolean) {
	const input = document.querySelector<HTMLInputElement>(selector)
	if (input && input.checked !== checked) input.closest<HTMLElement>('[role="switch"]')?.click()
}

async function waitForCalendarElement<T extends Element>(selector: string, timeout = 2000) {
	for (let waited = 0; waited < timeout; waited += 50) {
		const element = document.querySelector<T>(selector)
		if (element) return element
		await new Promise((resolve) => setTimeout(resolve, 50))
	}
	return null
}

async function setCalendarAudioFilter(audio: string) {
	// the filter button can render after the toggles, and early clicks may not reach React yet
	for (let attempt = 0; attempt < 5 && getCalendarAudioFilter() !== audio; attempt++) {
		await trySetCalendarAudioFilter(audio)
		await new Promise((resolve) => setTimeout(resolve, 300))
	}
}

async function trySetCalendarAudioFilter(audio: string) {
	const trigger = await waitForCalendarElement<HTMLElement>(audioFilterTriggerSelector)
	if (!trigger) return
	if (trigger.getAttribute("aria-expanded") !== "true") trigger.click()
	const actionSelector = audio ? '[data-t="audio-language-filter-apply"]' : '[data-t="audio-language-filter-clear"]'
	const action = await waitForCalendarElement<HTMLElement>(actionSelector)
	const option = document.querySelector<HTMLInputElement>(
		`[data-t="audio-language-filter-option"] input[value="${CSS.escape(audio)}"]`,
	)
	if (action && (!audio || option)) {
		if (option) {
			option.click()
			// let React store the selection before applying it
			await new Promise((resolve) => setTimeout(resolve, 150))
		}
		action.click()
	} else if (trigger.getAttribute("aria-expanded") === "true") {
		// the saved language is not offered here
		trigger.click()
	}
}

async function restoreCalendarButtons() {
	calendarButtonsState = "restoring"
	const saved = settings.value.General.Crunchyroll_calendarButtons
	try {
		if (saved.saved) {
			setCalendarToggle(timeFormatToggleSelector, saved.use24Hour)
			// missing while logged out
			if (await waitForCalendarElement(watchlistToggleSelector)) {
				setCalendarToggle(watchlistToggleSelector, saved.watchlist)
			}
			if (getCalendarAudioFilter() !== saved.audio) await setCalendarAudioFilter(saved.audio)
		}
	} finally {
		calendarButtonsState = "done"
	}
	saveCalendarButtons()
}

function saveCalendarButtons() {
	if (calendarButtonsState !== "done") return
	const saved = settings.value.General.Crunchyroll_calendarButtons
	const current = getCalendarButtons(document, getCalendarAudioFilter(), saved)
	const currentJson = JSON.stringify(current)
	if (currentJson === lastCalendarButtons) return
	lastCalendarButtons = currentJson
	if (JSON.stringify(toRaw(saved)) !== currentJson) settings.value.General.Crunchyroll_calendarButtons = current
}

function syncCalendarButtons() {
	if (!document.querySelector(timeFormatToggleSelector)) return
	if (calendarButtonsState === "pending") void restoreCalendarButtons()
	else saveCalendarButtons()
}
// #endregion

// #region Watched episodes
// Crunchyroll stores the playhead per audio version, so look up every version of a calendar episode
// and mark the card as watched if any of them was fully watched.
type CrunchyrollToken = { accessToken: string; accountId: string; expires: number }
type CalendarWatchState = { fullyWatched: boolean; progress: number }
const calendarWatchedClass = "enhanced-calendar-watched"
const calendarProgressAttribute = "data-enhanced-progress"
const calendarWatchStates = new Map<string, CalendarWatchState>()
const calendarIdsRequested = new Set<string>()
let crunchyrollToken: CrunchyrollToken | undefined
let calendarWatchFetch: Promise<void> | undefined

// Firefox content scripts need content.fetch to send the request with the page's cookies
const pageFetch: typeof fetch = (globalThis as { content?: { fetch: typeof fetch } }).content?.fetch ?? fetch

export function getCalendarEpisodeId(card: ParentNode) {
	const href = card.querySelector<HTMLAnchorElement>('a[href*="/watch/"]')?.getAttribute("href")
	return href?.match(/\/watch\/([^/?#]+)/)?.[1] ?? null
}

export function getCalendarWatchState(
	playhead: { playhead: number; fully_watched: boolean } | undefined,
	durationMs: number | undefined,
): CalendarWatchState {
	if (!playhead) return { fullyWatched: false, progress: 0 }
	const progress = durationMs ? Math.min(1, (playhead.playhead * 1000) / durationMs) : 0
	return { fullyWatched: playhead.fully_watched, progress: playhead.fully_watched ? 1 : progress }
}

// page globals are not reachable from the content script, so read the client id from the inline config script
export function getCrunchyrollClientId(scripts: ArrayLike<{ textContent: string | null }> = document.scripts) {
	for (const script of Array.from(scripts)) {
		const match = script.textContent?.match(/\\?"accountAuthClientId\\?":\s*\\?"([^"\\]+)/)
		if (match) return match[1]
	}
	return undefined
}

async function getCrunchyrollToken() {
	if (crunchyrollToken && crunchyrollToken.expires > Date.now()) return crunchyrollToken
	const clientId = getCrunchyrollClientId()
	const deviceId = document.cookie.match(/(?:^|;\s*)device_id=([^;]+)/)?.[1]
	if (!clientId || !deviceId) return undefined
	const response = await pageFetch(`${location.origin}/auth/v1/token`, {
		method: "POST",
		credentials: "include",
		headers: {
			Authorization: `Basic ${btoa(`${clientId}:`)}`,
			"Content-Type": "application/x-www-form-urlencoded",
		},
		body: new URLSearchParams({ grant_type: "etp_rt_cookie", device_id: deviceId, device_type: "Streaming Enhanced" }),
	})
	if (!response.ok) return undefined
	const data = await response.json()
	crunchyrollToken = {
		accessToken: data.access_token,
		accountId: data.account_id,
		// refresh a minute before it expires
		expires: Date.now() + (data.expires_in - 60) * 1000,
	}
	return crunchyrollToken
}

async function getCrunchyrollApi<T>(path: string, token: CrunchyrollToken): Promise<T | undefined> {
	const response = await pageFetch(`${location.origin}${path}`, {
		headers: { Authorization: `Bearer ${token.accessToken}` },
	})
	return response.ok ? response.json() : undefined
}

function chunk<T>(items: T[], size: number) {
	const chunks: T[][] = []
	for (let i = 0; i < items.length; i += size) chunks.push(items.slice(i, i + size))
	return chunks
}

type CmsEpisode = { id: string; episode_metadata?: { duration_ms?: number; versions?: Array<{ guid: string }> } }
type Playhead = { content_id: string; playhead: number; fully_watched: boolean }
async function fetchCalendarWatchStates(ids: string[]) {
	const token = await getCrunchyrollToken()
	if (!token) return
	const episodes: CmsEpisode[] = []
	for (const idChunk of chunk(ids, 50)) {
		const data = await getCrunchyrollApi<{ data?: CmsEpisode[] }>(
			`/content/v2/cms/objects/${idChunk.join(",")}?ratings=false`,
			token,
		)
		episodes.push(...(data?.data ?? []))
	}
	const versionIds = [
		...new Set(
			episodes.flatMap((episode) => [episode.id, ...(episode.episode_metadata?.versions ?? []).map((v) => v.guid)]),
		),
	]
	const playheads = new Map<string, Playhead>()
	for (const idChunk of chunk(versionIds, 50)) {
		const data = await getCrunchyrollApi<{ data?: Playhead[] }>(
			`/content/v2/${token.accountId}/playheads?content_ids=${idChunk.join(",")}`,
			token,
		)
		data?.data?.forEach((playhead) => playheads.set(playhead.content_id, playhead))
	}
	episodes.forEach((episode) => {
		const versions = [episode.id, ...(episode.episode_metadata?.versions ?? []).map((v) => v.guid)]
		const versionPlayheads = versions.map((id) => playheads.get(id)).filter((p) => p !== undefined)
		// prefer a fully watched version, otherwise the furthest progress
		const playhead =
			versionPlayheads.find((p) => p.fully_watched) ?? versionPlayheads.sort((a, b) => b.playhead - a.playhead)[0]
		calendarWatchStates.set(episode.id, getCalendarWatchState(playhead, episode.episode_metadata?.duration_ms))
	})
}

function applyCalendarWatchStates() {
	document
		.querySelectorAll<HTMLElement>('[data-t="release-calendar-card"]:not([data-enhanced-saved-calendar])')
		.forEach((card) => {
			const id = getCalendarEpisodeId(card)
			const state = id ? calendarWatchStates.get(id) : undefined
			const fullyWatched = state?.fullyWatched ?? false
			if (card.classList.contains(calendarWatchedClass) !== fullyWatched) {
				card.classList.toggle(calendarWatchedClass, fullyWatched)
			}
			const thumbnail = card.querySelector<HTMLElement>('[class*="release-calendar-card__thumbnail--"]')
			if (!thumbnail) return
			const progress = state && state.progress > 0 ? String(Math.round(state.progress * 100)) : null
			if (thumbnail.getAttribute(calendarProgressAttribute) !== progress) {
				if (progress === null) thumbnail.removeAttribute(calendarProgressAttribute)
				else thumbnail.setAttribute(calendarProgressAttribute, progress)
				thumbnail.style.setProperty("--enhanced-progress", `${progress ?? 0}%`)
			}
		})
}

function markWatchedCalendarEpisodes() {
	applyCalendarWatchStates()
	if (calendarWatchFetch) return
	const ids = Array.from(document.querySelectorAll<HTMLElement>('[data-t="release-calendar-card"]'))
		.map(getCalendarEpisodeId)
		.filter((id): id is string => id !== null && !calendarIdsRequested.has(id))
	if (ids.length === 0) return
	ids.forEach((id) => calendarIdsRequested.add(id))
	calendarWatchFetch = fetchCalendarWatchStates([...new Set(ids)])
		.catch((error) => console.log("Release calendar: could not load watched episodes", error))
		.finally(() => {
			calendarWatchFetch = undefined
			applyCalendarWatchStates()
		})
}

// refetch when the user comes back to the tab, e.g. after watching an episode
document.addEventListener("visibilitychange", () => {
	if (document.visibilityState !== "visible" || !location.pathname.includes("/releasecalendar")) return
	calendarIdsRequested.clear()
	markWatchedCalendarEpisodes()
	// shows can pass their airtime while the tab is in the background
	if (calendarObserver) syncReleaseCalendar()
})
// #endregion

let calendarSyncTimeout: ReturnType<typeof setTimeout> | undefined
let calendarObserver: MutationObserver | undefined
function syncReleaseCalendar() {
	if (!location.pathname.includes("/releasecalendar")) {
		// restore again when the user comes back to the calendar
		if (calendarButtonsState === "done") {
			calendarButtonsState = "pending"
			lastCalendarButtons = undefined
		}
		return
	}
	const columns = Array.from(document.querySelectorAll<HTMLElement>('section[data-t="day-column"]'))
	if (columns.length === 0) return
	addCalendarStyles()
	syncCalendarButtons()
	markWatchedCalendarEpisodes()
	syncSavedCalendar(columns, document.documentElement.lang || navigator.language)
}

function Crunchyroll_ReleaseCalendar() {
	if (calendarObserver) return
	calendarObserver = new MutationObserver(() => {
		clearTimeout(calendarSyncTimeout)
		calendarSyncTimeout = setTimeout(syncReleaseCalendar, 100)
	})
	calendarObserver.observe(document.documentElement, {
		attributes: true,
		attributeFilter: ["data-t", "aria-checked"],
		characterData: true,
		childList: true,
		subtree: true,
	})
	syncReleaseCalendar()
}
// #endregion
// #endregion
startCrunchyroll()
