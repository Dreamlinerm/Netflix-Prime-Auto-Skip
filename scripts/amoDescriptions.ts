#!/usr/bin/env node
// Uploads docs/storeDescriptions/<lang>.md as the add-on description on addons.mozilla.org.
// Dry run by default: lists the languages that would change. Add --send to upload them.
// Needs AMO_API_KEY and AMO_API_SECRET in .env, from https://addons.mozilla.org/developers/addon/api/key/
// Chrome Web Store and Edge Add-ons have no API for listing texts: paste docs/ChromeStoreDescriptions there.
import { config } from "dotenv"
import crypto from "node:crypto"
import fs from "node:fs"
import path from "node:path"

config({ quiet: true })

const guid = "NetflixPrime@Autoskip.io"
const addonUrl = `https://addons.mozilla.org/api/v5/addons/addon/${encodeURIComponent(guid)}/`
const descriptionsPath = path.join("docs", "storeDescriptions")
// file name -> AMO locale
const amoLocales: Record<string, string> = {
	de: "de",
	en: "en-US",
	es: "es-ES",
	fr: "fr",
	it: "it",
	ja: "ja",
	ko: "ko",
	pl: "pl",
	pt: "pt-PT",
	pt_BR: "pt-BR",
	sv: "sv-SE",
	tr: "tr",
	zh_CN: "zh-CN",
	zh_TW: "zh-TW",
}

const send = process.argv.includes("--send")
const apiKey = process.env.AMO_API_KEY
const apiSecret = process.env.AMO_API_SECRET

function base64Url(value: string | Buffer) {
	return Buffer.from(value).toString("base64url")
}

// https://mozilla.github.io/addons-server/topics/api/auth.html: HS256, at most 5 minutes valid
function createToken(key: string, secret: string) {
	const issuedAt = Math.floor(Date.now() / 1000)
	const header = base64Url(JSON.stringify({ alg: "HS256", typ: "JWT" }))
	const payload = base64Url(JSON.stringify({ iss: key, jti: crypto.randomUUID(), iat: issuedAt, exp: issuedAt + 60 }))
	const signature = base64Url(crypto.createHmac("sha256", secret).update(`${header}.${payload}`).digest())
	return `${header}.${payload}.${signature}`
}

function normalize(text: string | null | undefined) {
	return (text ?? "").replaceAll("\r\n", "\n").trim()
}

function readDescriptions() {
	const descriptions: Record<string, string> = {}
	for (const file of fs.readdirSync(descriptionsPath)) {
		if (!file.endsWith(".md")) continue
		const lang = file.slice(0, -".md".length)
		const locale = amoLocales[lang]
		if (!locale) throw new Error(`No AMO locale for ${file}: add it to amoLocales in scripts/amoDescriptions.ts`)
		descriptions[locale] = normalize(fs.readFileSync(path.join(descriptionsPath, file), "utf8"))
	}
	return descriptions
}

async function request(method: "GET" | "PATCH", url: string, body?: unknown) {
	const headers: Record<string, string> = { Accept: "application/json" }
	if (apiKey && apiSecret) headers.Authorization = `JWT ${createToken(apiKey, apiSecret)}`
	if (body) headers["Content-Type"] = "application/json"
	const response = await fetch(url, { method, headers, body: body ? JSON.stringify(body) : undefined })
	const text = await response.text()
	if (!response.ok) throw new Error(`${method} ${url} failed: ${response.status} ${text}`)
	return JSON.parse(text) as { description?: Record<string, string | null> | null }
}

async function main() {
	const descriptions = readDescriptions()
	if (!apiKey || !apiSecret) {
		if (send) throw new Error("Set AMO_API_KEY and AMO_API_SECRET in .env to upload")
		console.log("No AMO_API_KEY/AMO_API_SECRET: cannot compare with the live listing.")
		console.log(`Would upload ${Object.keys(descriptions).length} languages: ${Object.keys(descriptions).join(", ")}`)
		return
	}

	// show_source returns the Markdown source instead of the rendered HTML (developers only)
	const live = await request("GET", `${addonUrl}?show_source=true`)
	const changed = Object.fromEntries(
		Object.entries(descriptions).filter(([locale, text]) => normalize(live.description?.[locale]) !== text),
	)
	const changedLocales = Object.keys(changed)
	if (changedLocales.length === 0) {
		console.log("All descriptions are up to date.")
		return
	}
	for (const locale of changedLocales) {
		const liveText = live.description?.[locale]
		if (!liveText) {
			console.log(`new      ${locale}`)
			continue
		}
		const liveLines = new Set(normalize(liveText).split("\n"))
		const newLines = changed[locale].split("\n").filter((line) => !liveLines.has(line))
		console.log(`changed  ${locale}`)
		for (const line of newLines) console.log(`         + ${line.trim()}`)
	}
	if (!send) {
		console.log(`\nDry run. Run again with --send to upload ${changedLocales.length} languages.`)
		return
	}

	// languages that are not sent stay as they are
	const updated = await request("PATCH", addonUrl, { description: changed })
	const failed = changedLocales.filter((locale) => !updated.description?.[locale])
	if (failed.length > 0) throw new Error(`AMO did not save: ${failed.join(", ")}`)
	console.log(`\nUploaded ${changedLocales.length} languages.`)
}

main().catch((error: unknown) => {
	console.error(error instanceof Error ? error.message : error)
	process.exitCode = 1
})
