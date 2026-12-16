// node scripts/test-vorwand-plan.mjs [ausgabeordner] – Maßzeichnungen der Bad-Vorwand (src/anim/vorwandPlan.js) prüfen
import assert from 'node:assert/strict'
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import { buildVorwandPlan, vorwandSvg } from '../src/anim/vorwandPlan.js'

const exp = JSON.parse(readFileSync(new URL('../public/data/project-automation/biy-bad-export.json', import.meta.url)))
const out = process.argv[2]
if (out) mkdirSync(out, { recursive: true })
const ids = exp.schritte.map((s) => s.id)

// 01: Schwelle – 3 Stücke, 2 Lücken à 50 cm, Achsen WT/WC ab links
const p1 = buildVorwandPlan(exp, 'VW1.01')
const sw = p1.top.unten.find((c) => c.titel === 'Schwellenstücke').punkte
assert.equal(sw.length, 6)
assert.deepEqual(p1.runs[0].namen, ['WT', 'WC'])
assert.ok(Math.abs(p1.runs[0].punkte[1] - p1.runs[0].punkte[0] - 900) < 1)
assert.equal(p1.kuenftig.length, 2)
// 03: 10 Ständer, Höhen 6 / 108 / 6
const p3 = buildVorwandPlan(exp, 'VW1.03')
assert.equal(p3.runs[0].punkte.length, 10)
const h = p3.front.links[0].punkte
assert.deepEqual(h.slice(1).map((z, i) => Math.round(z - h[i])), [60, 1080, 60])
// 05: Abwasser mit Gefälle 1 %
const p5 = buildVorwandPlan(exp, 'VW1.05')
assert.ok(p5.gefaelle.length >= 1 && /1 %/.test(p5.gefaelle[0].text), JSON.stringify(p5.gefaelle))
// 07: Ausschnitte in der 1. Lage
const p7 = buildVorwandPlan(exp, 'VW1.07')
const aus = p7.extra.find((e) => e.titel === 'Ausschnitte')
assert.equal(aus.zeilen.length, exp.module[0].ausschnitte.length)
// Zuschnittliste vollständig
for (const id of ids) {
  const p = buildVorwandPlan(exp, id)
  const n = exp.bauteile.filter((b) => b.schritt === id).length
  assert.equal(p.liste.reduce((s, z) => s + z.stueck, 0), n, id)
  const svg = vorwandSvg(p)
  assert.ok(svg.startsWith('<svg') && !/NaN|undefined/.test(svg), id)
  if (out) writeFileSync(`${out}/${id}.svg`, svg)
}
console.log('vorwand-plan ok:', ids.length, 'Schritte')
