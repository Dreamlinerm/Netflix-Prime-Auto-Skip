import { describe, it, expect } from "vitest"
import {
	getEpisodeRegex,
	isCalendarReleaseAlreadyShown,
	isCalendarReleaseOnPastDay,
	isCalendarReleaseUpcoming,
	isCalendarReleaseQueued,
	getCalendarItemsFromPage,
	createSavedCalendarCell,
	mergeCalendarItems,
	formatCalendarReleaseTime,
	updateSavedCalendarCellTime,
	parseCalendarReleaseTimestamp,
	shouldDisplaySavedCalendarItem,
	getCalendarAudioFilter,
	getCalendarButtons,
	shouldBlockPreviewSkip,
	getCalendarEpisodeId,
	getCalendarWatchState,
	getCrunchyrollClientId,
	getCalendarImageKey,
	getCalendarImageUrl,
	getSavedCalendarImageSrc,
} from "../../content-script/crunchyroll"

describe("calendar watched episodes", () => {
	it("reads the episode id from the watch link", () => {
		const card = document.createElement("div")
		card.innerHTML = '<a href="/de/watch/GE00378322JAJP/episode-9">x</a>'
		expect(getCalendarEpisodeId(card)).toBe("GE00378322JAJP")
		expect(getCalendarEpisodeId(document.createElement("div"))).toBeNull()
	})
	it("computes the watch state from the playhead", () => {
		expect(getCalendarWatchState(undefined, 1000)).toEqual({ fullyWatched: false, progress: 0 })
		expect(getCalendarWatchState({ playhead: 600, fully_watched: false }, 1_200_000)).toEqual({
			fullyWatched: false,
			progress: 0.5,
		})
		expect(getCalendarWatchState({ playhead: 1100, fully_watched: true }, 1_200_000)).toEqual({
			fullyWatched: true,
			progress: 1,
		})
	})
	it("reads the client id from the inline config, also when it is escaped", () => {
		expect(getCrunchyrollClientId([{ textContent: 'window.__APP_CONFIG__ = {"accountAuthClientId":"abc_1"}' }])).toBe(
			"abc_1",
		)
		expect(getCrunchyrollClientId([{ textContent: 'push("{\\"accountAuthClientId\\":\\"abc_2\\"}")' }])).toBe("abc_2")
		expect(getCrunchyrollClientId([{ textContent: "nothing" }])).toBeUndefined()
	})
})

describe("getEpisodeRegex", () => {
	it("Folgen 1-4 Verfügbar", () => {
		expect("Folgen 1-4 Verfügbar".match(getEpisodeRegex)?.[1]).toBe("4")
		expect("Folgen 1 Verfügbar".match(getEpisodeRegex)?.[1]).toBe("1")
	})
})

describe("shouldBlockPreviewSkip", () => {
	it("blocks the after-credits preview button when skipAfterCredits is disabled", () => {
		expect(shouldBlockPreviewSkip("Skip Preview", false)).toBe(true)
	})
	it("does not block the preview button when skipAfterCredits is enabled", () => {
		expect(shouldBlockPreviewSkip("Skip Preview", true)).toBe(false)
	})
	it("does not block the credits button regardless of skipAfterCredits", () => {
		expect(shouldBlockPreviewSkip("Skip Credits", false)).toBe(false)
		expect(shouldBlockPreviewSkip("Skip Credits", true)).toBe(false)
	})
	it("does not block when aria-label is missing", () => {
		expect(shouldBlockPreviewSkip(undefined, false)).toBe(false)
		expect(shouldBlockPreviewSkip(null, false)).toBe(false)
	})
	it("is case-insensitive", () => {
		expect(shouldBlockPreviewSkip("SKIP PREVIEW", false)).toBe(true)
	})
})

describe("release calendar", () => {
	it("detects queued cards using Crunchyroll's current watchlist marker", () => {
		const card = document.createElement("div")
		card.innerHTML = '<button data-t="remove-from-watchlist-btn"></button>'
		expect(isCalendarReleaseQueued(card)).toBe(true)

		card.innerHTML = '<button data-t="add-to-watchlist-btn"></button>'
		expect(isCalendarReleaseQueued(card)).toBe(false)
	})

	it("saves the series page URL instead of the episode URL", () => {
		const column = document.createElement("section")
		column.innerHTML = `
			<span class="day-weekday">Tuesday</span>
			<div data-t="release-calendar-card">
				<a data-t="watch-page-link" href="https://www.crunchyroll.com/watch/episode-id/episode-title">Episode</a>
				<a data-t="series-page-link" href="https://www.crunchyroll.com/series/series-id/series-title">Series Name</a>
				<button data-t="remove-from-watchlist-btn"></button>
				<span data-t="publish-time">14:30</span>
			</div>
		`

		const { items } = getCalendarItemsFromPage([column], "en")

		expect(items).toHaveLength(1)
		expect(items[0].href).toContain("/series/")
		expect(items[0].href).toBe("https://www.crunchyroll.com/series/series-id/series-title")
	})

	it("builds restored calendar tiles with Crunchyroll's card structure and the series banner", () => {
		const cell = createSavedCalendarCell(
			{
				href: "https://www.crunchyroll.com/series/series-id/series-title",
				name: "Series Name",
				time: new Date(2026, 0, 4, 14, 30).toISOString(),
				banner: "7a6fc2f29da759d886badb5fb53e11a9.png",
			},
			"en",
			true,
		)

		expect(cell.querySelector(".release-calendar-card--Aj27Z.erc-release-card")).not.toBeNull()
		expect(cell.querySelector(".release-calendar-card__thumbnail-wrapper--AYnvY")).not.toBeNull()
		expect(cell.querySelector(".release-calendar-card__body--qWW18")).not.toBeNull()
		expect(cell.querySelector('[data-t="publish-time"]')?.textContent).toBe("14:30")
		expect(cell.querySelector(".release-calendar-card__title-link--49V7a")?.textContent).toBe("Series Name")
		expect(cell.querySelector("img")?.getAttribute("src")).toBe(
			getCalendarImageUrl("7a6fc2f29da759d886badb5fb53e11a9.png"),
		)
	})

	it("leaves the image empty while the series banner loads and falls back to the logo without a series", () => {
		const time = new Date(2026, 0, 4, 14, 30).toISOString()
		expect(getSavedCalendarImageSrc({ href: "https://www.crunchyroll.com/series/GT1/x", name: "a", time })).toBe("")
		expect(getSavedCalendarImageSrc({ href: null, name: "a", time })).toMatch(/^data:image\/svg\+xml/)
	})

	it("extracts the image key from Crunchyroll image URLs", () => {
		expect(
			getCalendarImageKey(
				"https://imgsrv.crunchyroll.com/cdn-cgi/image/fit=contain%2Cwidth=320/catalog/crunchyroll/7a6fc2f29da759d886badb5fb53e11a9.png",
			),
		).toBe("7a6fc2f29da759d886badb5fb53e11a9.png")
		expect(
			getCalendarImageKey(
				"https://www.crunchyroll.com/imgsrv/display/thumbnail/320x180/catalog/crunchyroll/2ed2b0730a6e31b19d89e87926fc9a38.png",
			),
		).toBe("2ed2b0730a6e31b19d89e87926fc9a38.png")
		expect(getCalendarImageKey("data:image/svg+xml,abc")).toBeUndefined()
	})

	it("keeps the saved banner when the live card replaces the saved release", () => {
		const time = new Date(Date.now() + 2 * 24 * 60 * 60 * 1000).toISOString()
		const href = "https://www.crunchyroll.com/series/GT1/x"
		const merged = mergeCalendarItems(
			[{ href, name: "a", time, banner: "saved.png" }],
			[{ href, name: "a", time }],
			new Set(),
			[],
			"en",
		)
		expect(merged).toEqual([{ href, name: "a", time, banner: "saved.png" }])
	})

	it("drops episode thumbnails that older versions saved", () => {
		const time = new Date(Date.now() + 2 * 24 * 60 * 60 * 1000).toISOString()
		const href = "https://www.crunchyroll.com/series/GT1/x"
		const oldItem = { href, name: "a", time, image: "episode.png" } as CrunchyList[number]
		expect(mergeCalendarItems([oldItem], [], new Set(), [], "en")).toEqual([{ href, name: "a", time }])
	})

	it("reads Crunchyroll's stored audio filter", () => {
		const storage = (value: string | null) => ({ getItem: () => value })
		expect(getCalendarAudioFilter(storage('"ja-JP"'))).toBe("ja-JP")
		expect(getCalendarAudioFilter(storage("null"))).toBe("")
		expect(getCalendarAudioFilter(storage(null))).toBe("")
		expect(getCalendarAudioFilter(storage("{broken"))).toBe("")
	})

	it("reads the calendar's toggles and keeps the saved value of a missing toggle", () => {
		const saved = { saved: true, audio: "en-US", watchlist: true, use24Hour: false }
		const root = document.createElement("div")
		root.innerHTML = '<input type="checkbox" name="release-calendar-time-format" checked>'
		expect(getCalendarButtons(root, "ja-JP", saved)).toEqual({
			saved: true,
			audio: "ja-JP",
			watchlist: true,
			use24Hour: true,
		})

		root.innerHTML += '<input type="checkbox" name="release-calendar-watchlist-filter">'
		expect(getCalendarButtons(root, "", saved)).toEqual({ saved: true, audio: "", watchlist: false, use24Hour: true })
	})

	it("uses weekday and airtime, not the saved calendar date, to determine upcoming releases", () => {
		const now = new Date(2026, 10, 1, 10, 0)
		const previousSundayFutureAirtime = new Date(2026, 9, 25, 11, 0).toISOString()
		const previousSundayPastAirtime = new Date(2026, 9, 25, 9, 0).toISOString()
		const previousMondayAirtime = new Date(2026, 9, 26, 9, 0).toISOString()

		expect(isCalendarReleaseUpcoming(previousSundayFutureAirtime, now)).toBe(true)
		expect(isCalendarReleaseUpcoming(previousSundayPastAirtime, now)).toBe(false)
		expect(isCalendarReleaseUpcoming(previousMondayAirtime, now)).toBe(true)
	})

	it("treats calendar columns before today as past, including when the week wraps", () => {
		const weekdays = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"]
		const columns = weekdays.map((weekday) => {
			const column = document.createElement("section")
			column.innerHTML = `<span class="day-weekday">${weekday}</span>`
			return column
		})
		const now = new Date(2026, 10, 4, 10, 0)
		const monday = new Date(2026, 10, 2, 15, 0).toISOString()
		const wednesday = new Date(2026, 10, 4, 9, 0).toISOString()
		const sunday = new Date(2026, 10, 1, 15, 0).toISOString()

		expect(isCalendarReleaseOnPastDay(monday, columns, "en", now)).toBe(true)
		expect(isCalendarReleaseOnPastDay(wednesday, columns, "en", now)).toBe(false)
		expect(isCalendarReleaseOnPastDay(sunday, columns, "en", now)).toBe(false)

		const sundayNow = new Date(2026, 10, 1, 10, 0)
		expect(isCalendarReleaseOnPastDay(monday, columns, "en", sundayNow)).toBe(true)
	})

	it("keeps prior-day saved shows only while they are listed and restores upcoming shows", () => {
		const weekdays = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"]
		const columns = weekdays.map((weekday) => {
			const column = document.createElement("section")
			column.innerHTML = `<span class="day-weekday">${weekday}</span>`
			return column
		})
		const now = new Date(2026, 10, 4, 10, 0)
		const pastDayStillListed = {
			href: "https://www.crunchyroll.com/series/listed",
			name: "Listed Show",
			time: new Date(2026, 10, 2, 15, 0).toISOString(),
		}
		const pastDayRemoved = {
			href: "https://www.crunchyroll.com/series/removed",
			name: "Removed Show",
			time: new Date(2026, 10, 2, 16, 0).toISOString(),
		}
		const upcoming = {
			href: "https://www.crunchyroll.com/series/upcoming",
			name: "Upcoming Show",
			time: new Date(2026, 10, 5, 15, 0).toISOString(),
		}

		const merged = mergeCalendarItems(
			[pastDayStillListed, pastDayRemoved, upcoming],
			[],
			new Set(["Listed Show"]),
			columns,
			"en",
			now,
		)

		expect(merged.map((item) => item.name)).toEqual(["Listed Show", "Upcoming Show"])
		expect(shouldDisplaySavedCalendarItem(pastDayStillListed, new Set(["Listed Show"]), columns, "en", now)).toBe(false)
		expect(shouldDisplaySavedCalendarItem(upcoming, new Set(), columns, "en", now)).toBe(true)
	})

	describe("shows whose airtime is over", () => {
		const weekdays = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"]
		const columns = weekdays.map((weekday) => {
			const column = document.createElement("section")
			column.innerHTML = `<span class="day-weekday">${weekday}</span>`
			return column
		})
		// aired last Sunday at 10:00
		const savedShow = {
			href: "https://www.crunchyroll.com/series/GT1/sunday-show",
			name: "Sunday Show",
			time: new Date(2026, 10, 22, 10, 0).toISOString(),
			banner: "banner.png",
		}
		const listed = new Set(["Sunday Show"])
		const sunday = (hours: number, minutes: number) => new Date(2026, 10, 29, hours, minutes)

		it("keeps and displays a late show for one hour", () => {
			for (const now of [sunday(10, 0), sunday(10, 59)]) {
				expect(mergeCalendarItems([savedShow], [], new Set(), columns, "en", now)).toEqual([savedShow])
				expect(shouldDisplaySavedCalendarItem(savedShow, new Set(), columns, "en", now)).toBe(true)
			}
		})

		it("removes the show once the hour is over and no episode is listed", () => {
			const now = sunday(11, 0)
			expect(mergeCalendarItems([savedShow], [], new Set(), columns, "en", now)).toEqual([])
			expect(shouldDisplaySavedCalendarItem(savedShow, new Set(), columns, "en", now)).toBe(false)
		})

		it("keeps the show for next week if its episode is listed", () => {
			const now = sunday(12, 0)
			expect(mergeCalendarItems([savedShow], [], listed, columns, "en", now)).toEqual([savedShow])
			expect(shouldDisplaySavedCalendarItem(savedShow, listed, columns, "en", now)).toBe(false)
			expect(shouldDisplaySavedCalendarItem(savedShow, new Set(), columns, "en", new Date(2026, 10, 30, 12, 0))).toBe(
				true,
			)
		})

		it("saves an aired episode from the page, once and with its banner, even if it aired late", () => {
			const live = { href: savedShow.href, name: savedShow.name, time: sunday(10, 45).toISOString() }
			const now = sunday(12, 0)
			expect(mergeCalendarItems([], [live], listed, columns, "en", now)).toEqual([live])
			expect(mergeCalendarItems([savedShow], [live], listed, columns, "en", now)).toEqual([
				{ ...live, banner: "banner.png" },
			])
		})

		it("applies the hour across midnight", () => {
			const lateShow = { ...savedShow, time: new Date(2026, 10, 24, 23, 30).toISOString() }
			const merge = (now: Date) => mergeCalendarItems([lateShow], [], new Set(), columns, "en", now)
			expect(merge(new Date(2026, 10, 25, 0, 15))).toEqual([lateShow])
			expect(merge(new Date(2026, 10, 25, 0, 30))).toEqual([])
		})
	})

	it("matches already shown releases by show title, regardless of URL or airtime", () => {
		const shownTitles = new Set(["My Hero Academia"])

		expect(isCalendarReleaseAlreadyShown("My Hero Academia", shownTitles, "en")).toBe(true)
		expect(isCalendarReleaseAlreadyShown("  MY HERO ACADEMIA  ", shownTitles, "en")).toBe(true)
		expect(isCalendarReleaseAlreadyShown("Another Show", shownTitles, "en")).toBe(false)
		expect(isCalendarReleaseAlreadyShown(undefined, shownTitles, "en")).toBe(false)
	})

	it("formats saved release times according to the calendar's time format", () => {
		const time = new Date(2026, 0, 4, 15, 5).toISOString()

		expect(formatCalendarReleaseTime(time, "en-US", true)).toBe("15:05")
		expect(formatCalendarReleaseTime(time, "en-US", false)).toBe("3:05 PM")
	})

	it("updates an existing saved tile when the calendar time format changes", () => {
		const cell = document.createElement("div")
		cell.innerHTML = '<span data-t="publish-time"></span>'
		const time = new Date(2026, 0, 4, 15, 5).toISOString()

		updateSavedCalendarCellTime(cell, time, "en-US", false)
		expect(cell.querySelector('[data-t="publish-time"]')?.textContent).toBe("3:05 PM")

		updateSavedCalendarCellTime(cell, time, "en-US", true)
		expect(cell.querySelector('[data-t="publish-time"]')?.textContent).toBe("15:05")
	})

	it("parses localized weekdays and 12-hour release times without relying on the calendar date", () => {
		const timestamp = parseCalendarReleaseTimestamp(
			"Montag",
			"Veröffentlichungszeit: 1:30 PM",
			"de",
			new Date(2026, 10, 1, 12),
		)
		expect(timestamp).not.toBeNull()
		const releaseDate = new Date(timestamp!)
		expect([releaseDate.getFullYear(), releaseDate.getMonth(), releaseDate.getDate()]).toEqual([2026, 10, 2])
		expect([releaseDate.getHours(), releaseDate.getMinutes()]).toEqual([13, 30])
	})

	it("parses 24-hour times from localized weekday labels", () => {
		const timestamp = parseCalendarReleaseTimestamp("Tuesday", "14:30", "en", new Date(2026, 10, 1))
		expect(timestamp).not.toBeNull()
		const releaseDate = new Date(timestamp!)
		expect([releaseDate.getFullYear(), releaseDate.getMonth(), releaseDate.getDate()]).toEqual([2026, 10, 3])
		expect([releaseDate.getHours(), releaseDate.getMinutes()]).toEqual([14, 30])
	})

	it("rejects calendar entries with an unrecognized date or time", () => {
		expect(parseCalendarReleaseTimestamp("unknown", "1:30 PM", "de")).toBeNull()
		expect(parseCalendarReleaseTimestamp("Montag", "25:90", "de")).toBeNull()
	})
})
