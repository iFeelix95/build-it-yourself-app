// Rendert die Bilder der Test-Landingpage aus scene.html (Bungalow aus dem Revit-Export).
// Aufruf (im Repo-Root): python3 -m http.server 4599 & node scripts/landing-renders/render.mjs
import { createRequire } from 'module'
const { chromium } = createRequire(import.meta.url)('playwright')
const shots = [['hero', 2560, 1440], ['frame', 2000, 1300], ['haus', 2200, 1400]]
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] })
for (const [shot, w, h] of shots.filter(([s]) => !process.env.SHOTS || process.env.SHOTS.split(',').includes(s))) {
  const page = await browser.newPage({ viewport: { width: w, height: h } })
  page.on('console', (m) => console.log(shot, m.text()))
  page.on('pageerror', (e) => console.log(shot, 'ERR', e.message))
  await page.goto(`http://localhost:4599/scripts/landing-renders/scene.html?shot=${shot}&w=${w}&h=${h}`)
  await page.waitForFunction(() => window.__done, null, { timeout: 120000 })
  await page.locator('canvas').screenshot({ path: `/tmp/lr-${shot}.png` })
  console.log('ok', shot)
}
await browser.close()
