import fs from "fs"
import path from "path"
import { pathToFileURL } from "url"
import { chromium, type Browser } from "playwright-core"

// Renders every template in docs/Screenshots/store/*.html to docs/Screenshots/<name>.png (1280x800).
// Pass names to render only some of them: npm run screenshots -- "Quick Toggles"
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

const browser = await launch()
const page = await browser.newPage({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1 })
for (const file of templates) {
	await page.goto(pathToFileURL(path.resolve(templateDir, file)).href)
	await page.evaluate(async () => {
		await document.fonts.ready
		await Promise.all([...document.images].map((img) => img.decode()))
	})
	const output = path.join(outputDir, file.replace(/\.html$/, ".png"))
	await page.screenshot({ path: output })
	console.log(`rendered ${output}`)
}
await browser.close()
