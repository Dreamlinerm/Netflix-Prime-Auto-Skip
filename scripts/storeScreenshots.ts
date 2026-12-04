import fs from "fs"
import path from "path"
import { pathToFileURL } from "url"
import { chromium, type Browser, type Page } from "playwright-core"

// Renders every template in docs/Screenshots/store/*.html to docs/Screenshots/<name>.png (1280x800).
// Pass names to render only some of them: npm run screenshots -- "Platforms"
const templateDir = path.join("docs", "Screenshots", "store")
const outputDir = path.join("docs", "Screenshots")

async function launch(): Promise<Browser> {
	// uses an installed browser, so no Playwright browser download is needed
	for (const channel of ["msedge", "chrome"]) {
		try {
			return await chromium.launch({ channel })
		} catch {
			// try the next browser
		}
	}
	throw new Error("Neither Microsoft Edge nor Google Chrome could be started.")
}

const only = process.argv.slice(2).map((name) => name.replace(/\.html$/, ""))
const templates = fs
	.readdirSync(templateDir)
	.filter((file) => file.endsWith(".html"))
	.filter((file) => only.length === 0 || only.includes(file.replace(/\.html$/, "")))
if (templates.length === 0) throw new Error(`No templates found in ${templateDir} for: ${only.join(", ")}`)

async function render(page: Page, file: string) {
	await page.goto(pathToFileURL(path.resolve(templateDir, file)).href, { waitUntil: "load" })
	// img.decode() can reject without saying which image, so check each image after the load event instead
	const broken = await page.evaluate(async () => {
		await document.fonts.ready
		return [...document.images]
			.filter((img) => !img.complete || img.naturalWidth === 0)
			.map((img) => img.getAttribute("src"))
	})
	if (broken.length > 0) throw new Error(`image could not be loaded: ${broken.join(", ")}`)
	const output = path.join(outputDir, file.replace(/\.html$/, ".png"))
	await page.screenshot({ path: output })
	console.log(`rendered ${output}`)
}

const browser = await launch()
let failed = 0
try {
	const page = await browser.newPage({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1 })
	for (const file of templates) {
		try {
			await render(page, file)
		} catch {
			// a file that is being saved in an editor can fail once, so retry before giving up
			try {
				await render(page, file)
			} catch (error) {
				failed++
				console.error(`failed ${file}: ${error instanceof Error ? error.message : error}`)
			}
		}
	}
} finally {
	await browser.close()
}
if (failed > 0) process.exitCode = 1
