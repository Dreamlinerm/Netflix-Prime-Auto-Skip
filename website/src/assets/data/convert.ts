import { readFileSync, writeFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

type Point = { date: string; count: number }

const directory = process.argv[2] ? resolve(process.argv[2]) : dirname(fileURLToPath(import.meta.url))
const chromeNames = ['chromeUsers', 'chromeDownloads', 'chromeUninstall']
const edgeNames = ['edgeUsers', 'edgeDownloads']

function parseCount(value: string | undefined, name: string, line: number): number {
  if (!value || !/^\d+$/.test(value) || !Number.isSafeInteger(Number(value))) {
    throw new Error(`${name}: invalid count on line ${line}`)
  }
  return Number(value)
}

function parseRows(name: string, isEdge: boolean): Point[] {
  const lines = readFileSync(join(directory, `${name}.csv`), 'utf8').replace(/^\uFEFF/, '').split(/\r?\n/)
  const header = lines[isEdge ? 0 : 1]?.split(',').map((field) => field.trim())
  if (!header) throw new Error(`${name}: missing CSV header`)
  const dateIndex = isEdge ? header.indexOf('date') : 0
  const countIndex = isEdge ? header.indexOf('userCount') : 1
  if (dateIndex < 0 || countIndex < 0 || header.length <= countIndex) {
    throw new Error(`${name}: missing date or count column`)
  }

  const start = isEdge ? 1 : 2
  const records = lines.slice(start).flatMap((line, index) => {
    if (!line.trim()) return []
    const fields = line.split(',').map((field) => field.trim())
    const date = fields[dateIndex]
    if (!date || !(isEdge ? /^\d{4}-\d{2}-\d{2}$/ : /^\d{2}\.\d{2}\.\d{2}$/).test(date)) {
      throw new Error(`${name}: invalid date on line ${index + start + 1}`)
    }
    const isoDate = isEdge ? date : `20${date.slice(6, 8)}-${date.slice(3, 5)}-${date.slice(0, 2)}`
    const parsedDate = new Date(`${isoDate}T00:00:00Z`)
    if (Number.isNaN(parsedDate.getTime()) || parsedDate.toISOString().slice(0, 10) !== isoDate) {
      throw new Error(`${name}: invalid date on line ${index + start + 1}`)
    }
    return [{ date, count: parseCount(fields[countIndex], name, index + start + 1) }]
  })

  const first = isEdge ? 0 : records.findIndex((point) => point.count > 0)
  if (first < 0 || records.length === 0) throw new Error(`${name}: no usable records`)
  return records.slice(first)
}

const outputs = [
  ...chromeNames.map((name) => ({ name, data: parseRows(name, false) })),
  ...edgeNames.map((name) => ({ name, data: parseRows(name, true) })),
]
for (const { name, data } of outputs) {
  writeFileSync(join(directory, `${name}.json`), JSON.stringify(data))
  console.log(`${name}.json: ${data.length} records`)
}
