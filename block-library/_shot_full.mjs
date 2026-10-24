import { mkdir } from 'node:fs/promises'
import { chromium } from 'playwright'

const dir = 'd:/Projects/Россия - Африка/_deck_analysis/shots/app_full'
await mkdir(dir, { recursive: true })

const browser = await chromium.launch()
const page = await browser.newPage({ viewport: { width: 2800, height: 1600 } })

const routes = [
  ['00_burundi', '#/c/burundi'],
  ['01_gabon', '#/c/gabon'],
  ['02_egypt', '#/c/egypt'],
  ['09_rwanda', '#/c/rwanda'],
  ['13_eq', '#/c/eq-guinea'],
  ['16_ethiopia', '#/c/ethiopia'],
]

for (const [name, hash] of routes) {
  await page.goto('http://127.0.0.1:5173/' + hash, { waitUntil: 'networkidle' })
  await page.waitForTimeout(800)
  await page.evaluate(() => {
    const stage = document.querySelector('.stage')
    const sizer = document.querySelector('.stage-sizer')
    if (stage && sizer) {
      stage.style.transform = 'scale(1)'
      sizer.style.width = '2560px'
      sizer.style.height = '1440px'
    }
  })
  await page.waitForTimeout(200)
  const stage = page.locator('.stage')
  await stage.screenshot({ path: `${dir}/${name}.png` })
  console.log(name)
}

await browser.close()
