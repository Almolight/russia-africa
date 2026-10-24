import { mkdir } from 'node:fs/promises'
import { chromium } from 'playwright'

const dir = 'd:/Projects/Россия - Африка/_deck_analysis/shots/app'
await mkdir(dir, { recursive: true })

const browser = await chromium.launch()
const page = await browser.newPage({ viewport: { width: 1680, height: 980 } })
const errors = []
page.on('pageerror', (err) => errors.push(String(err)))
page.on('console', (msg) => {
  if (msg.type() === 'error') errors.push(msg.text())
})

const routes = [
  ['home', '#/'],
  ['burundi', '#/c/burundi'],
  ['egypt', '#/c/egypt'],
  ['gabon', '#/c/gabon'],
  ['ethiopia', '#/c/ethiopia'],
  ['eq', '#/c/eq-guinea'],
  ['rwanda', '#/c/rwanda'],
  ['comoros', '#/c/comoros'],
  ['eswatini', '#/c/eswatini'],
  ['eritrea', '#/c/eritrea'],
  ['theme', '#/c/burundi/t/food'],
]

for (const [name, hash] of routes) {
  errors.length = 0
  await page.goto('http://127.0.0.1:5173/' + hash, { waitUntil: 'networkidle' })
  await page.waitForTimeout(600)
  await page.screenshot({ path: `${dir}/${name}.png` })
  console.log(name, errors.length ? errors.join(' | ') : 'ok')
}

await page.click('text=EN')
await page.waitForTimeout(200)
const title = await page.locator('.theme h1').innerText()
console.log('theme-en', title)
await page.click('text=Главная')
await page.waitForTimeout(300)
await page.screenshot({ path: `${dir}/home-en.png` })
const first = await page.locator('.home-name').first().innerText()
console.log('home-first', first)

await browser.close()
