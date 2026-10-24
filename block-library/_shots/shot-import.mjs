import { chromium } from 'playwright'
import { mkdir } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const dir = path.dirname(fileURLToPath(import.meta.url))
await mkdir(dir, { recursive: true })

const browser = await chromium.launch()
const page = await browser.newPage({ viewport: { width: 1400, height: 900 }, deviceScaleFactor: 2 })
await page.goto('http://127.0.0.1:5173/?import=1', { waitUntil: 'networkidle' })
const el = page.locator('[data-block-id="import"] .import')
await el.scrollIntoViewIfNeeded()
await el.screenshot({ path: path.join(dir, 'import-ethiopia.png') })
await browser.close()
console.log('ok')
