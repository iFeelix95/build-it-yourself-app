// node scripts/test-plausi.mjs – Plausibilitätsprüfung der Bauzustände (src/anim/plausi.js)
import assert from 'node:assert/strict'
import { collisions, liftForRaise, standCheck } from '../src/anim/plausi.js'

const box = (x0, x1, y0, y1, z0, z1) => ({ min: [x0, y0, z0], max: [x1, y1, z1] })
// W1-ähnlich: Drehpunkt = Außenkante Unterseite Rahmen (auf der Schwelle), z nach außen, Kern 160 mm, OSB innen 15 mm, 80 mm Überstand
const L = 3.67, sill = { id: 'SW02', box: box(0, L, -0.08, 0, -0.16, 0) }
const slab = { id: 'Bodenplatte', box: box(-1, L + 1, -0.38, -0.08, -8, 0) }
const frame = { id: 'Rahmen', box: box(0, L, 0, 2.67, -0.16, 0) }
const osb = { id: 'OSB', box: box(0, L, -0.08, 2.67, -0.175, -0.16) }
const LIE = Math.PI / 2 // Innenseite oben, Element liegt außen

// 1. Kippen über die Außenkante der liegenden Schwelle: der innen hängende Überstand schwenkt vor der Schwelle vorbei
assert.equal(liftForRaise([frame, osb], [sill, slab], LIE).lift, 0)
// Hindernis vor der Innenseite (z. B. schon stehendes Bauteil): ohne Anheben kollidiert der Überstand
const hindernis = { id: 'Hindernis', box: box(0, L, -0.08, -0.04, -0.3, -0.16) }
assert.ok(collisions([frame, osb], [sill, slab, hindernis], 0.1, 0).some((h) => h.teil === 'OSB' && h.gegen === 'Hindernis'))
const r = liftForRaise([frame, osb], [sill, slab, hindernis], LIE)
assert.ok(r.lift > 0 && r.lift <= 0.1, `Anhebung ${r.lift}`)
// Teil, das durch die Schwelle müsste: unlösbar ohne Anheben, mit Anheben lösbar
const zapfen = { id: 'Zapfen', box: box(0, 0.1, -0.05, 0, -0.1, -0.05) }
assert.ok(collisions([frame, zapfen], [sill], 0, 0).length > 0)

// 2. Abgesetzt: steht auf der Schwelle, Überstand fasst über sie, nichts durchdringt sich
const st = standCheck([frame, osb], [sill, slab], new Set(['Rahmen']))
assert.deepEqual(st.hits, []); assert.ok(Math.abs(st.spalt) < 1e-9); assert.equal(st.ueberstand, true)

// 3. Ohne untere Schwelle (oder Schwelle erst später): Rahmen hängt 80 mm in der Luft, die Wand stünde auf dem Plattenrand
const ohne = standCheck([frame, osb], [slab], new Set(['Rahmen']))
assert.ok(Math.abs(ohne.spalt - 0.08) < 1e-9)
console.log('plausi: alle Prüfungen ok (Anhebung bei Hindernis', r.lift, 'm)')

// 4. Aussteifung im Bauzustand (Gewerke-Ablauf v4): nackter Rahmen braucht Diagonale bis zur OSB, Stützen bis befestigt
import { bracingCheck } from '../src/anim/plausi.js'
const E = { type: 'schritt_ende' }
const ok = [
  { type: 'aufrichten' }, { type: 'stuetzen_an' }, { type: 'stuetzen_an' }, { type: 'diagonale_an' }, E,
  { type: 'befestigt' }, E, { type: 'stuetzen_ab' }, { type: 'stuetzen_ab' }, E, { type: 'platte' }, { type: 'diagonale_ab' }, E,
]
assert.deepEqual(bracingCheck(ok), [])
// Diagonale vor der ersten OSB-Platte abgenommen → Fehler
assert.ok(bracingCheck([...ok.slice(0, 10), { type: 'diagonale_ab' }, { type: 'platte' }, E]).some((m) => /Aussteifung in ihrer Ebene/.test(m.text)))
// Stützen ab, bevor die Wand befestigt ist → Fehler
assert.ok(bracingCheck([ok[0], ok[1], ok[3], E, { type: 'stuetzen_ab' }, { type: 'befestigt' }, E]).some((m) => /ohne Stützen/.test(m.text)))
// aufgerichtet, aber ohne Diagonale und ohne OSB bis zum Schrittende → Fehler
assert.ok(bracingCheck([ok[0], ok[1], E]).some((m) => /Aussteifung in ihrer Ebene/.test(m.text)))
// Innenwand: Diagonale ab, wenn sie befestigt und im Gebäude gehalten ist (Decke, Wände) → ok
assert.deepEqual(bracingCheck([...ok.slice(0, 10), { type: 'gehalten' }, { type: 'diagonale_ab' }, E]), [])
// 'gehalten' vor dem Befestigen zählt nicht → Fehler
assert.ok(bracingCheck([ok[0], ok[1], ok[3], E, { type: 'gehalten' }, { type: 'diagonale_ab' }, E]).some((m) => /Aussteifung in ihrer Ebene/.test(m.text)))
// v3: OSB vor dem Aufrichten → keine Diagonale nötig
assert.deepEqual(bracingCheck([{ type: 'platte' }, E, { type: 'aufrichten' }, { type: 'stuetzen_an' }, E, { type: 'befestigt' }, E]), [])
