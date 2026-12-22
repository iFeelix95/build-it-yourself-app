// node scripts/test-step-plan.mjs [ausgabeordner] – Maßzeichnungen (src/anim/stepPlan.js) aus dem Projekt-Export prüfen
import assert from 'node:assert/strict'
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import { buildStepPlan, planSvg } from '../src/anim/stepPlan.js'
import { normExport } from '../src/data/exportNorm.js'
import { buildAnrissPlan, anrissSvg } from '../src/anim/anrissPlan.js'

const exp = normExport(JSON.parse(readFileSync(new URL('../public/data/project-automation/biy-export.json', import.meta.url))))
const out = process.argv[2]
if (out) mkdirSync(out, { recursive: true })

// W1.01: Rahmen liegend, Tür 108 cm – Anriss ab links, Achsabstände, Rahmenlänge 312,5 cm
const p1 = buildStepPlan(exp, 'W1.01')
assert.equal(p1.ansicht, 'aussen')
assert.equal(p1.runs.length, 1)
const rl = p1.chains.oben.find((c) => c.titel === 'Rahmenlänge').punkte
assert.ok(Math.abs(rl[1] - rl[0] - 3125) < 0.5, `Rahmenlänge ${rl}`)
// erste Ständerachse: Randständer 80 → 4 cm ab Kante
assert.ok(Math.abs(p1.runs[0].punkte[0] - p1.runs[0].ab - 40) < 0.5)
// Höhen: Schwelle 8, Ständer 251, Rähm 8
const h = p1.chains.links[0].punkte
assert.deepEqual(h.slice(1).map((z, i) => Math.round(z - h[i])), [80, 2510, 80])
// Zuschnittliste: alle 15 Hölzer + 38 Schrauben
assert.equal(p1.liste.filter((z) => z.art !== 'Verbindungsmittel').reduce((n, z) => n + z.stueck, 0), 15)
assert.equal(p1.liste.filter((z) => z.art === 'Verbindungsmittel').reduce((n, z) => n + z.stueck, 0), 38)
// von außen: Kennzeichen 01 links (RS01 = Randständer am Achsende)
const rs = p1.parts.filter((p) => p.rolle === 'ES').sort((a, b) => a.x0 - b.x0)
assert.equal(rs[0].kz, 'RS01')

// W1.07: OSB innen → Ansicht von innen, vier Platten, Stöße mittig in der Türöffnung und auf Ständern (Export 22.12.)
const p7 = buildStepPlan(exp, 'W1.07')
assert.equal(p7.ansicht, 'innen')
const pb = p7.chains.unten.find((c) => c.titel === 'Plattenbreiten').punkte
const br = pb.slice(1).map((x, i) => Math.round(x - pb[i]))
assert.equal(p7.liste.filter((z) => z.art === 'Beplankung').reduce((n, z) => n + z.stueck, 0), 4)
assert.ok(br.every((x) => x > 0 && x <= 1250), `Plattenbreiten ${br}`)
// W1.03 befestigen: 4 Wandfuß-Schrauben (SF) und der OSB-Streifen hinter der Innenwand
const p3 = buildStepPlan(exp, 'W1.03')
assert.equal(p3.liste.filter((z) => z.art === 'Verbindungsmittel').reduce((n, z) => n + z.stueck, 0), 4)
assert.equal(p3.liste.filter((z) => z.art !== 'Verbindungsmittel').length, 1)

// alle Wandschritte: Zeichnung entsteht ohne Fehler, keine NaN
let n = 0
for (const s of exp.schritte) {
  const p = buildStepPlan(exp, s.id)
  if (!p) continue
  const svg = planSvg(p)
  assert.ok(!/NaN|Infinity/.test(svg), `${s.id}: NaN/Infinity im SVG`)
  if (out) writeFileSync(`${out}/${s.id}.svg`, svg)
  n++
}
// Bodenplatte (BO) und Aussteifung (WR): Draufsicht mit Lage je Bauteil (21.12.2026)
for (const s of exp.schritte.filter((x) => x.modul === 'BO' || x.modul === 'WR')) {
  const p = buildAnrissPlan(exp, s.id)
  assert.ok(p, `${s.id}: kein Anrissplan`)
  const svg = anrissSvg(p)
  assert.ok(!/NaN|Infinity/.test(svg), `${s.id}: NaN/Infinity im Anrissplan`)
  const teile = exp.bauteile.filter((b) => b.schritt === s.id).length
  if (s.modul === 'WR') assert.equal(p.extra[0].zeilen.length, teile, `${s.id}: Lage für jedes Bauteil`)
  if (out) writeFileSync(`${out}/${s.id}.svg`, svg)
  n++
}
console.log(`stepPlan: alle Prüfungen ok (${n} Maßzeichnungen)`)
