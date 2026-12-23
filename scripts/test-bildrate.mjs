// node scripts/test-bildrate.mjs – automatisches Vereinfachen bei niedriger Bildrate (src/anim/bildrate.js)
import assert from 'node:assert/strict'
import { createBildrate } from '../src/anim/bildrate.js'

/** Gerät simulieren: ms je Stufe, n Bilder; liefert die Endstufe und alle Wechsel */
function lauf(ms, n = 600, opt = {}, bewegt = () => true) {
  const w = []; const b = createBildrate({ ...opt, wechsel: (s) => w.push(s) }); let t = 0
  for (let i = 0; i < n; i++) { t += typeof ms === 'function' ? ms(i, b.stufe) : ms[b.stufe]; b.bild(t, bewegt(i)) }
  return { stufe: b.stufe, w, b }
}
assert.deepEqual(lauf([16.7, 16.7, 16.7, 16.7]).w, [], 'schnelles Gerät bleibt bei voller Qualität')
assert.deepEqual(lauf([30, 17, 17, 17]).w, [1], 'eine Stufe reicht')
assert.deepEqual(lauf([90, 60, 40, 17]).w, [1, 2, 3], 'langsames Gerät geht bis zur einfachsten Stufe')
assert.deepEqual(lauf([200, 200, 200, 200]).w, [1, 2, 3], 'sehr langsames Gerät bleibt unten')
assert.deepEqual(lauf([33.3, 33.3, 33.3, 33.3]).w, [1, 0], 'Stromsparmodus (fest 30): zurück zur schönen Stufe')
assert.deepEqual(lauf([60, 33.3, 33.3, 33.3]).w, [1, 2, 1], 'erst zu langsam, dann vom Gerät begrenzt')
assert.deepEqual(lauf((i) => (i % 15 ? 16.7 : 80)).w, [], 'einzelne Ruckler lösen nichts aus')
assert.deepEqual(lauf([60, 60, 60, 60], 600, {}, () => false).w, [], 'stehendes Bild zählt nicht')
assert.deepEqual(lauf((i) => (i % 2 ? 5000 : 16.7)).w, [], 'Unterbrechungen zählen nicht')
assert.deepEqual(lauf([90, 90, 90, 90], 600, { fest: true }).w, [], 'feste Stufe bleibt')
assert.equal(lauf([90, 60, 40, 17], 600, { start: 2 }).stufe, 3)
const v = lauf([20, 20, 20, 20]).b.werte()
assert.ok(Math.abs(v.mittel - 50) < 0.1 && Math.abs(v.langsam - 50) < 0.1)
console.log('bildrate: alle Prüfungen ok')
