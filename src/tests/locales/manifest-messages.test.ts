import { describe, it, expect } from "vitest"
import fs from "node:fs"
import { resolve } from "node:path"

// Chrome Web Store and AMO limit the manifest name and description.
const MAX_LENGTH = 75
const localesDirectory = resolve(__dirname, "../../locales")
const localeFiles = fs.readdirSync(localesDirectory).filter((file) => file.endsWith(".json"))

describe.each(localeFiles)("%s manifest messages", (file) => {
	const translations = JSON.parse(fs.readFileSync(resolve(localesDirectory, file), "utf8")) as Record<string, unknown>

	it.each(["extensionName", "extensionDescription"])(`%s is at most ${MAX_LENGTH} characters`, (key) => {
		const message = translations[key]
		expect(typeof message).toBe("string")
		expect((message as string).length).toBeLessThanOrEqual(MAX_LENGTH)
	})
})
