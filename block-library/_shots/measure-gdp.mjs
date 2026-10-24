import { chromium } from 'playwright'

const browser = await chromium.launch()
const page = await browser.newPage({ viewport: { width: 1400, height: 900 } })
await page.goto('http://127.0.0.1:5173/', { waitUntil: 'networkidle' })
const el = page.locator('[data-block-id="gdp"] .gdp')
await el.scrollIntoViewIfNeeded()
const info = await page.evaluate(() => {
  const root = document.querySelector('[data-block-id="gdp"] .gdp')
  const br = root.getBoundingClientRect()
  const rel = (n) => {
    const r = n.getBoundingClientRect()
    return {
      x: Math.round(r.x - br.x),
      y: Math.round(r.y - br.y),
      w: Math.round(r.width),
      h: Math.round(r.height),
    }
  }
  const svg = root.querySelector('.recharts-surface')
  const circles = [...root.querySelectorAll('circle')].map((c) =>
    Math.round(c.getBoundingClientRect().x - br.x),
  )
  const texts = [...root.querySelectorAll('.recharts-xAxis text')].map((t) => ({
    t: t.textContent,
    x: Math.round(t.getBoundingClientRect().x - br.x),
    y: Math.round(t.getBoundingClientRect().y - br.y),
  }))
  return { svg: rel(svg), band: rel(root.querySelector('.gdp__band')), circles, texts }
})
console.log(JSON.stringify(info, null, 2))
await browser.close()
