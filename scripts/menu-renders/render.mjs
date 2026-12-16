// Rendert die Kartenbilder der Modulübersicht (public/menu/*.jpg) aus scripts/landing-renders/scene.html.
// Aufruf (im Repo-Root): python3 -m http.server 4599 & node scripts/menu-renders/render.mjs
// Danach als JPG nach public/menu/ (z. B. python3 PIL, Qualität 82).
import { createRequire } from 'module'
const { chromium } = createRequire(import.meta.url)('playwright')
const W = 720, H = 900
const shots = [
  ['rahmen', 'top'], ['holzfaser', 'ext'], ['leitungen', 'iw'], ['daemmung', 'in'], ['luftdicht', 'in'],
  ['install', 'in'], ['gk1', 'top'], ['daemmungiw', 'iw2'], ['schliessen', 'top'],
]
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] })
for (const [shot, cam] of shots.filter(([s]) => !process.env.SHOTS || process.env.SHOTS.split(',').includes(s))) {
  const page = await browser.newPage({ viewport: { width: W, height: H } })
  page.on('pageerror', (e) => console.log(shot, 'ERR', e.message))
  await page.goto(`http://localhost:4599/scripts/landing-renders/scene.html?shot=${shot}&cam=${cam}&w=${W}&h=${H}`)
  await page.waitForFunction(() => window.__done, null, { timeout: 180000 })
  await page.locator('canvas').screenshot({ path: `/tmp/menu-${shot}.png` })
  console.log('ok', shot)
}
await browser.close()
