// Prüft die Raumerkennung für die freie Sicht (src/anim/freieSicht.js). Aufruf: node scripts/test-freie-sicht.mjs [export.json]
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { MAX, raeume } from '../src/anim/freieSicht.js'

const exp = JSON.parse(readFileSync(process.argv[2] || new URL('../public/data/project-automation/biy-export.json', import.meta.url), 'utf8'))
const raumBei = raeume(exp), gefunden = new Map()
for (let x = 14500; x < 27000; x += 100) for (let y = -500; y < 8000; y += 100) { const r = raumBei([x, y]); if (r) gefunden.set(r.nr, r) }
assert.equal(gefunden.size, 7, `7 Räume erwartet, gefunden ${gefunden.size}`)
assert.equal(raumBei([14000, 0]), null, 'draußen ist kein Raum')
const schlafen1 = raumBei([17000, 5700])
assert.ok(schlafen1 && schlafen1 !== raumBei([17000, 2000]), 'Schlafzimmer 1 und 2 sind getrennt')
for (const r of gefunden.values()) assert.ok(r.rechtecke.length < MAX, 'Raum passt in den Shader')
// Kein Rechteck reicht in eine Wand: sonst bliebe sie beim Hineinschauen stehen
for (const m of exp.module) if (/^W\d+$/.test(m.id) && m.achse) for (const f of [0.1, 0.5, 0.9]) {
  const p = [0, 1].map((i) => m.achse.start[i] + (m.achse.ende[i] - m.achse.start[i]) * f)
  assert.equal(raumBei(p), null, `${m.id}: Wandachse liegt in einem Raum`)
}
console.log(`freie Sicht ok: ${gefunden.size} Räume, ${[...gefunden.values()].map((r) => r.rechtecke.length).join(', ')} Rechtecke`)
