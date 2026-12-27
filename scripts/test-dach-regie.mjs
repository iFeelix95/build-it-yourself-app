/**
 * Prüft Drehbuch und Zeichnung der Dach- und Wandschritte gegen einen Export:
 * jedes Bauteil des Schritts wird genau einmal vollständig gezeigt, Zeiten liegen im Kapitel, die Zeichnung ist sauber.
 * Aufruf: node scripts/test-dach-regie.mjs [pfad/zum/export.json] [Muster für Schritte, z. B. '^(DK|GA)\\.']
 */
import fs from 'node:fs'
import { normExport } from '../src/data/exportNorm.js'
import { regie } from '../src/anim/dachRegie.js'
import { buildRoofPlan, bbox } from '../src/anim/roofPlan.js'
import { dachBlatt } from '../src/anim/dachPlaene.js'
import { buildAnrissPlan } from '../src/anim/anrissPlan.js'
import { alsStab, hatWandRegie, wandRegie } from '../src/anim/wandRegie.js'
import { wandBlatt } from '../src/anim/wandPlaene.js'
import { raender } from '../src/anim/regieHilfe.js'
import { modulRegie } from '../src/anim/modulRegie.js'
import { buildModulPlan } from '../src/anim/modulPlaene.js'
import { szeneVon } from '../src/anim/roofPlan.js'
import { kollisionen } from './kollision.mjs'

const datei = process.argv[2] || new URL('../public/data/project-automation/biy-export.json', import.meta.url)
const nur = new RegExp(process.argv[3] || '.')
const exp = normExport(JSON.parse(fs.readFileSync(datei, 'utf8')))
let fehler = 0
const pruefe = (ok, t) => { if (!ok) { fehler++; console.error('FEHLER', t) } }

const ecken = exp.bauteile.filter((b) => /^W\d+$/.test(b.modul) && b.lage && b.bauteilart === 'Schwelle/Rähm').flatMap((b) => {
  const { ursprung: o, x, y, z } = b.lage
  return [0, b.laenge].flatMap((p) => [0, b.b].flatMap((q) => [0, b.h].map((r) => [0, 1, 2].map((i) => o[i] + x[i] * p + y[i] * q + z[i] * r))))
})
const haus = bbox(ecken)
const lfd = new Map(exp.schritte.map((s) => [s.id, s.lfd ?? 0]))
/** Steckt ein bewegtes Teil unterwegs in etwas, das schon steht? */
function pruefeWeg(step, buch, st = (b) => b, loecher = []) {
  // Gipskartonplatten mit gebohrtem Loch: der Körpervergleich kennt das Loch nicht
  const gebohrt = (b) => loecher.some((l) => l.stab === b) || b.rolle === 'GKP' && raender(b).some((r) => loecher.some((l) => l.wand === b.modul && [0, 1, 2].every((i) => l.p[i] > r[i][0] - 130 && l.p[i] < r[i][1] + 130)))
  const steht = exp.bauteile.filter((b) => b.schritt && lfd.get(b.schritt) < step.lfd && !gebohrt(b)).map(st)
  for (const f of kollisionen(buch, steht, exp.familien)) pruefe(false, `${step.id} ${f}`)
}

/** Zeigt das Drehbuch jedes Stück jedes Bauteils genau einmal, innerhalb seines Kapitels? */
function pruefeBuch(step, buch, teile) {
  const stuecke = new Map()
  for (const k of buch.kapitel) {
    pruefe(k.titel && k.text && k.kamera && k.dauer > 0, `${step.id} „${k.titel}“ unvollständig`)
    for (const w of k.bewegungen || []) {
      pruefe(w.start >= 0 && w.start + w.dauer <= k.dauer + 0.01, `${step.id} „${k.titel}“: ${w.b.id} läuft über das Kapitelende`)
      if (!stuecke.has(w.b)) stuecke.set(w.b, [])
      stuecke.get(w.b).push(...[].concat(w.teil === undefined ? 'ganz' : w.teil))
    }
  }
  for (const b of teile) {
    const s = stuecke.get(b) || []
    const reihe = b.familie && b.familie.orte, zyl = (b.teile && b.teile.zyl) || [], quader = (b.teile && b.teile.quader) || []
    const soll = s.includes('ganz') ? 1 : s.includes('unten') ? 1 + new Set(exp.familien[reihe[0][0]].koerper.map((k) => k.deckel).filter(Boolean)).size : reihe ? reihe.length : !zyl.length ? quader.length : s.some((x) => /^q/.test(x)) ? zyl.length + quader.length : zyl.length + (quader.length ? 1 : 0)
    pruefe(s.length === soll && new Set(s).size === s.length, `${step.id}: ${b.id} ${s.length} von ${soll} Stücken gezeigt`)
  }
}

const alle = exp.bauteile.filter((b) => /^(DE|DA|DH|HU|GW|GO|BO|WR)\./.test(b.schritt || ''))
let mitBuch = 0
for (const step of exp.schritte.filter((s) => /^(DE|DA|DH|HU|GW|GO|BO|WR)\./.test(s.id) && nur.test(s.id))) {
  const teile = alle.filter((b) => b.schritt === step.id)
  const buch = regie(step, teile, haus, alle, exp)
  if (!buch) continue
  mitBuch++
  pruefeBuch(step, buch, teile); pruefeWeg(step, buch)
  const { svg } = dachBlatt((/^(BO|WR)\./.test(step.id) ? buildAnrissPlan : buildRoofPlan)(exp, step.id), exp) || {}
  pruefe(svg && !/NaN|undefined|Infinity/.test(svg), `${step.id}: Zeichnung fehlt oder enthält ungültige Werte`)
  console.log(`ok    ${step.id}: ${buch.kapitel.length} Kapitel, ${teile.length} Bauteile`)
}
for (const step of exp.schritte.filter((s) => nur.test(s.id) && hatWandRegie(exp, s))) {
  // wie in der Szene: je Bauteil ein festes Stab-Objekt, damit die Zuordnung über das Objekt stimmt
  const stab = new Map(), st = (b) => { if (!stab.has(b)) stab.set(b, alsStab(b)); return stab.get(b) }
  const teile = exp.bauteile.filter((b) => b.schritt === step.id).map(st), buch = wandRegie(step, exp, step.modul, st)
  pruefe(buch, `${step.id}: Drehbuch fehlt`)
  if (!buch) continue
  mitBuch++
  pruefeBuch(step, buch, teile); pruefeWeg(step, buch, st)
  pruefe(!/NaN|undefined|Infinity/.test(JSON.stringify(buch, (k, v) => (typeof v === 'number' && !Number.isFinite(v) ? 'NaN' : v))), `${step.id}: ungültige Werte im Drehbuch`)
  const { svg } = wandBlatt(step, exp, step.modul) || {}
  pruefe(svg && !/NaN|undefined|Infinity/.test(svg), `${step.id}: Zeichnung fehlt oder enthält ungültige Werte`)
  console.log(`ok    ${step.id}: ${buch.kapitel.length} Kapitel, ${teile.length} Bauteile`)
}
const modulLoecher = exp.schritte.filter((s) => szeneVon(s, exp)).flatMap((s) => (modulRegie(s, exp) || {}).loecher || [])
for (const step of exp.schritte.filter((s) => nur.test(s.id) && szeneVon(s, exp))) {
  const teile = exp.bauteile.filter((b) => b.schritt === step.id), buch = modulRegie(step, exp), plan = buildModulPlan(exp, step.id)
  if (!teile.length) continue // Platzhalter: im Baustand als unvollständig markiert
  pruefe(buch && plan, `${step.id}: Drehbuch oder Zeichnung fehlt`)
  if (!buch || !plan) continue
  mitBuch++
  pruefeBuch(step, buch, teile); pruefeWeg(step, buch, undefined, modulLoecher)
  const { svg } = dachBlatt(plan, exp) || {}
  pruefe(svg && !/NaN|undefined|Infinity/.test(svg + JSON.stringify(buch)), `${step.id}: ungültige Werte in Zeichnung oder Drehbuch`)
  console.log(`ok    ${step.id}: ${buch.kapitel.length} Kapitel, ${teile.length} Bauteile`)
}
if (!mitBuch) console.log('Hinweis: Export ohne Gerüst und Bauteilfamilien, kein Drehbuch aktiv')
console.log('Fehler:', fehler)
process.exit(fehler ? 1 : 0)
