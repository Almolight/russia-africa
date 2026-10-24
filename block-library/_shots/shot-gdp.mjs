import { chromium } from 'playwright'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const dir = path.dirname(fileURLToPath(import.meta.url))
const browser = await chromium.launch()
const page = await browser.newPage({ viewport: { width: 1400, height: 900 }, deviceScaleFactor: 2 })
await page.goto('http://127.0.0.1:5173/', { waitUntil: 'networkidle' })
const el = page.locator('[data-block-id="gdp"] .gdp')
await el.scrollIntoViewIfNeeded()
await page.waitForTimeout(400)
await el.screenshot({ path: path.join(dir, 'gdp.png') })
await browser.close()
console.log('ok')
