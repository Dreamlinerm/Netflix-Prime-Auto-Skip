// create a zip file of every file and folder in ../ directory except list of exceptions
import * as fs from "fs"
import * as path from "path"
import { fileURLToPath } from "node:url"
import { ZipArchive } from "archiver"
import { parse } from "dotenv"
const __dirname = path.dirname(fileURLToPath(import.meta.url))
const output = fs.createWriteStream(path.join(__dirname, "../dist/archive.zip"))
const archive = new ZipArchive({
	zlib: { level: 9 }, // Sets the compression level.
})

output.on("close", function () {
	console.log(archive.pointer() + " total bytes")
	console.log("archiver has been finalized and the output file descriptor has closed.")
})
archive.on("error", function (err) {
	throw err
})
archive.pipe(output)

const exceptions = [
	".claude",
	".git",
	".github",
	".mcp.json",
	".playwright",
	".translation",
	".vscode",
	"android-app",
	"chrome",
	"coverage",
	"dist",
	"docs",
	"e2e",
	"node_modules",
	"releases",
	"tsconfig.tsbuildinfo",
	"website",
]
// .env holds more secrets than the build needs: the archive gets a .env with only these
const buildEnvKeys = ["TMDB_TOKEN", "MAL_CLIENT_ID"]
const isEnvFile = (file: string) => file.startsWith(".env") && file !== ".env.example"
const baseDir = path.join(__dirname, "../")
fs.readdirSync(baseDir).forEach((file) => {
	if (!exceptions.includes(file) && !isEnvFile(file)) {
		const filePath = path.join(baseDir, file)
		const stats = fs.statSync(filePath)
		if (stats.isFile()) {
			archive.file(filePath, { name: file })
		} else if (stats.isDirectory()) {
			archive.directory(filePath, file)
		}
	}
})

const envPath = path.join(baseDir, ".env")
const env = fs.existsSync(envPath) ? parse(fs.readFileSync(envPath)) : {}
const buildEnv = buildEnvKeys
	.filter((key) => env[key])
	.map((key) => `${key}=${env[key]}\n`)
	.join("")
archive.append(buildEnv, { name: ".env" })

archive.finalize()
