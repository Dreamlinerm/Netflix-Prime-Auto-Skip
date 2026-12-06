// @vitest-environment node
import { execFileSync } from 'node:child_process'
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { afterEach, describe, expect, it } from 'vitest'

const converter = fileURLToPath(new URL('./convert.ts', import.meta.url))
let directory

afterEach(() => {
  if (directory) rmSync(directory, { recursive: true, force: true })
  directory = undefined
})

function writeFixtures() {
  directory = mkdtempSync(join(tmpdir(), 'streaming-statistics-'))
  for (const name of ['chromeUsers', 'chromeDownloads', 'chromeUninstall']) {
    writeFileSync(join(directory, `${name}.csv`), 'Title\nDate,Count\n01.02.24,0\n02.02.24,3\n03.02.24,0\n')
  }
  for (const name of ['edgeUsers', 'edgeDownloads']) {
    writeFileSync(join(directory, `${name}.csv`), 'other,date,userCount\nx,2024-02-01,29\n\n')
  }
}

describe('statistics converter', () => {
  it('converts the Chrome and Edge CSV formats to JSON', () => {
    writeFixtures()
    execFileSync(process.execPath, ['--experimental-strip-types', converter, directory])
    expect(JSON.parse(readFileSync(join(directory, 'chromeUsers.json'), 'utf8'))).toEqual([
      { date: '02.02.24', count: 3 },
      { date: '03.02.24', count: 0 },
    ])
    expect(JSON.parse(readFileSync(join(directory, 'edgeDownloads.json'), 'utf8'))).toEqual([
      { date: '2024-02-01', count: 29 },
    ])
  })

  it('rejects invalid CSV without overwriting existing JSON', () => {
    writeFixtures()
    writeFileSync(join(directory, 'chromeUsers.json'), 'existing data')
    writeFileSync(join(directory, 'edgeDownloads.csv'), 'other,date,userCount\nx,2024-02-01,invalid\n')
    expect(() => execFileSync(process.execPath, ['--experimental-strip-types', converter, directory], { stdio: 'pipe' })).toThrow()
    expect(readFileSync(join(directory, 'chromeUsers.json'), 'utf8')).toBe('existing data')
  })
})
