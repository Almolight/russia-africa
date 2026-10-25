import { mkdir } from 'node:fs/promises'
import { chromium } from 'playwright'

const dir = 'd:/Projects/Россия - Африка/_deck_analysis/shots/app_new'
await mkdir(dir, { recursive: true })

const ids = [
  'algeria',
  'angola',
  'the-gambia',
  'ghana',
  'guinea-bissau',
  'cote-d-ivoire',
  'lesotho',
  'liberia',
  'mauritania',
  'mali',
  'senegal',
  'tanzania',
  'togo',
  'tunisia',
  'eswatini',
]

const browser = await chromium.launch()
const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } })
const errors = []
page.on('pageerror', (err) => errors.push(String(err)))
page.on('console', (msg) => {
  if (msg.type() === 'error') errors.push(msg.text())
})

for (const id of ids) {
  errors.length = 0
  await page.goto(`http://127.0.0.1:5173/#/c/${id}`, { waitUntil: 'networkidle', timeout: 60000 })
  await page.waitForTimeout(1200)
  await page.screenshot({ path: `${dir}/${id}.png`, fullPage: false })
  console.log(id, errors.length ? errors.slice(0, 3).join(' | ') : 'ok')
}

await browser.close()
