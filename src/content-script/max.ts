import {
	startSharedFunctions,
	createSlider,
	Platforms,
	getCurrentEpisodeNumber,
	onPageChange,
} from "@/content-script/shared-functions"
import { sendMessage } from "webext-bridge/content-script"
// Global Variables

const { data: settings, promise } = useBrowserSyncStorage<settingsType>("settings", defaultSettings)
const videoSpeed: Ref<number> = ref(1)
let lastCreditsClick = 0
const config = { attributes: true, childList: true, subtree: true }
async function logStartOfAddon() {
	console.log("%cStreaming enhanced", "color: #00aeef;font-size: 2em;")
	console.log("Settings", settings.value)
}
async function startHBO() {
	await promise
	logStartOfAddon()
	startSharedFunctions(Platforms.HBO)
	HBOObserver.observe(document, config)
	if (settings.value.HBO?.speedSlider) HBO_SpeedKeyboard()
	if (settings.value.Video?.doubleClick) HBO_doubleClick()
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

// #region HBO
// HBO functions
const HBOObserver = new MutationObserver(onPageChange(HBO))
async function HBO() {
	const video: HTMLVideoElement = document.querySelector("video") as HTMLVideoElement
	const time = video?.currentTime
	if (settings.value.HBO?.skipIntro) HBO_Intro(video, time)
	if (settings.value.HBO?.skipCredits) HBO_Credits()
	if (settings.value.HBO?.watchCredits) HBO_Watch_Credits(video)
	if (settings.value.HBO?.speedSlider) HBO_SpeedSlider(video)
	if (settings.value.Video?.scrollVolume) HBO_scrollVolume()
}
function HBO_Intro(video: HTMLVideoElement, time: number) {
	if (getCurrentEpisodeNumber(document.querySelector('[data-testid="player-ux-season-episode"]')?.textContent) == 1)
		return
	const button = document.querySelector('[data-testid="player-ux-skip-button"]') as HTMLElement
	if (button?.checkVisibility({ visibilityProperty: true })) {
		button.click()
		console.log("Intro skipped", button)
		setTimeout(function () {
			addSkippedTime(time, video?.currentTime, "IntroTimeSkipped")
		}, 600)
	}
}
function HBO_Credits() {
	const button = document.querySelector('[data-testid="player-ux-up-next-button"]') as HTMLElement
	// the button stays for a moment while the next episode loads, so do not click it again right away
	if (button && Date.now() - lastCreditsClick > 5000) {
		lastCreditsClick = Date.now()
		button.click()
		settings.value.Statistics.SegmentsSkipped++
		sendMessage("increaseBadge", {}, "background")
		console.log("Credits skipped", button)
	}
}
let lastUpNextButton: HTMLElement | null = null
function HBO_Watch_Credits(video: HTMLVideoElement) {
	const upNextButton = document.querySelector('[data-testid="player-ux-up-next-button"]') as HTMLElement
	// The circle is only there while the countdown to the next episode runs. There is no button to stop it, but moving the mouse does.
	if (upNextButton?.querySelector('[data-testid="timer-circle"]')) {
		document
			.querySelector('[data-testid="overlay-root"]')
			?.dispatchEvent(new MouseEvent("mousemove", { bubbles: true, clientX: 1, clientY: 1 }))
		if (lastUpNextButton !== upNextButton) {
			lastUpNextButton = upNextButton
			settings.value.Statistics.SegmentsSkipped++
			sendMessage("increaseBadge", {}, "background")
			console.log("Watched Credits", upNextButton)
		}
	}
	// is movie
	const button = document.querySelector(".player-shrink-transition-enter-done") as HTMLElement
	if (video && button) {
		video.click()
		settings.value.Statistics.SegmentsSkipped++
		sendMessage("increaseBadge", {}, "background")
		console.log("Watched Credits", button)
	}
}
const HBOSliderStyle = "height: 1em;background: rgb(221, 221, 221);display: none;width:200px;"
const HBOSpeedStyle = "font-size: 1.5em;color:#b2b2b2;"
const HBODivStyle = "height:48px;display: flex;align-items: center;"
const speedVideos = new WeakSet<HTMLVideoElement>()
async function HBO_SpeedSlider(video: HTMLVideoElement) {
	const alreadySlider = document.querySelector("#videoSpeedSlider")
	if (!alreadySlider) {
		// infobar position for the slider to be added
		const position = document.querySelector('div[class*="ControlsFooterBottomRight-"]') as HTMLElement
		if (position) {
			createSlider(video, videoSpeed, position, HBOSliderStyle, HBOSpeedStyle, HBODivStyle)
			// the next episode loads in the same video element, which resets its speed
			if (!speedVideos.has(video)) {
				speedVideos.add(video)
				video.addEventListener("loadeddata", () => {
					video.playbackRate = videoSpeed.value
				})
			}
		}
	}
}
function HBO_scrollVolume() {
	const volumeControl = document.querySelector('[data-testid="volume-container"]:not(.enhanced)') as HTMLElement
	if (!volumeControl) return
	volumeControl.classList.add("enhanced")
	volumeControl.addEventListener("wheel", (event: WheelEvent) => {
		const video = document.querySelector("video") as HTMLVideoElement
		if (!video) return
		if (event.deltaY < 0) video.volume = Math.min(1, video.volume + 0.1)
		else video.volume = Math.max(0, video.volume - 0.1)
	})
}
async function HBO_SpeedKeyboard() {
	const steps = settings.value.General.sliderSteps / 10
	// The player handles "s" itself and stops the event, so listen before it does.
	globalThis.addEventListener(
		"keydown",
		(event: KeyboardEvent) => {
			const video = document.querySelector("video") as HTMLVideoElement
			if (!video) return
			if (event.key === "d") {
				video.playbackRate = Math.min(video.playbackRate + steps * 2, settings.value.General.sliderMax / 10)
				videoSpeed.value = video.playbackRate
			} else if (event.key === "s") {
				video.playbackRate = Math.max(video.playbackRate - steps * 2, 0.6)
				videoSpeed.value = video.playbackRate
			}
		},
		true,
	)
}
async function HBO_doubleClick() {
	if (settings.value.Video?.doubleClick) {
		// event listener for double click
		document.ondblclick = function () {
			const fullscreenButton = document.querySelector('[data-testid="player-ux-fullscreen-button"]') as HTMLElement
			fullscreenButton?.click()
		}
	} else {
		document.ondblclick = null
	}
}
// #endregion

startHBO()
