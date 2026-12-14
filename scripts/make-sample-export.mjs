/**
 * Erzeugt einen BEISPIEL-Export `biy-export.json` (Schema biy-export/1, docs/data-contract.md in biy-revit-tools).
 *
 * Solange der Button „BIY Export“ in Revit noch nicht existiert, bildet diese Datei die bisherige App-Wand W4 nach
 * (2,50 m, 5 Ständer 80×160, OSB beidseitig, 6 Schritte). Mengen, Buchstaben und Lagen entsprechen genau den
 * Handwerten, die vorher in src/data/modules.js und src/anim/w4Scene.js standen.
 * Sobald ein echter Export aus Revit vorliegt, wird er einfach an dieselbe Stelle gelegt – die App braucht keinen Umbau.
 *
 * Aufruf:  node scripts/make-sample-export.mjs [ziel.json]
 */
import { writeFileSync, mkdirSync } from 'node:fs'
import { dirname } from 'node:path'

/* ── Katalog (Auszug aus HSB.extension/rules/codes.json) ── */
const KATALOG = {
  A: { bauteilart: 'Verbindungsmittel', material: 'SCH-VG-8x120' },
  B: { bauteilart: 'Ständer', material: 'KVH-C24-80x160' },
  C: { bauteilart: 'Schwelle/Rähm', material: 'KVH-C24-80x160' },
  D: { bauteilart: 'Beplankung', material: 'OSB-3-15' },
  E: { bauteilart: 'Verbindungsmittel', material: 'SCH-SP-3.5x40' },
  F: { bauteilart: 'Zugverankerung', material: 'ZUG-WINKEL' },
  G: { bauteilart: 'Dämmung', material: 'DAE-MW-160' },
}
const ROLLEN = {
  BP: 'Schwelle', TP: 'Rähm', ES: 'Randständer', ST: 'Ständer', SU: 'Schraube unten', SO: 'Schraube oben',
  PA: 'Beplankung außen', PI: 'Beplankung innen',
  // vorläufige Rollen (noch nicht im Generator, siehe meldungen)
  NA: 'Schraube Beplankung außen', NI: 'Schraube Beplankung innen', SB: 'Bodenschraube',
  ZA: 'Zuganker', ZS: 'Schraube Zuganker', ZB: 'Schraube Zuganker Boden', DA: 'Dämmung',
}
const VORLAEUFIG = new Set(['NA', 'NI', 'SB', 'ZA', 'ZS', 'ZB', 'DA'])

/* ── Wandkoordinaten (mm): u entlang der Wand, w Richtung außen, z nach oben ── */
const MODUL = 'W4'
const L = 2500, H = 2500, PL = 80, T = 160, OSB = 15
const START = [0, 0, 0], DIR = [1, 0, 0], AUSSEN = [0, -1, 0], UP = [0, 0, 1]
const add = (a, b) => a.map((v, i) => v + b[i])
const mul = (a, k) => a.map((v) => v * k)
const r1 = (v) => Math.round(v * 10) / 10 + 0
const norm = (a) => { const l = Math.hypot(...a); return a.map((v) => Math.round((v / l) * 1e4) / 1e4 + 0) }
/** Wandkoordinaten → Revit-Projektkoordinaten (mm) */
const P = (u, w, z) => add(add(add(START, mul(DIR, u)), mul(AUSSEN, w)), mul(UP, z)).map(r1)
const V = (du, dw, dz) => norm(add(add(mul(DIR, du), mul(AUSSEN, dw)), mul(UP, dz)))
const AX = { u: V(1, 0, 0), w: V(0, 1, 0), z: V(0, 0, 1) }

const bauteile = []
const zaehler = {}
function teil(rolle, buchstabe, schritt, laenge, b, h, lage, extra = {}) {
  const kuerzel = { BP: 'SW', TP: 'RA', ES: 'RS' }[rolle] || rolle
  zaehler[kuerzel] = (zaehler[kuerzel] || 0) + 1
  const kat = KATALOG[buchstabe]
  bauteile.push({
    id: `${MODUL}-${kuerzel}${String(zaehler[kuerzel]).padStart(2, '0')}`,
    modul: MODUL, schritt: `${MODUL}.${String(schritt).padStart(2, '0')}`, reihenfolge: 0,
    rolle, rolle_name: ROLLEN[rolle], bauteilart: kat.bauteilart, buchstabe, material: kat.material,
    name: `${ROLLEN[rolle]} ${kat.material}`,
    laenge, b, h, menge: 1, einheit: 'Stk', lage,
    hinweise: VORLAEUFIG.has(rolle) ? ['rolle_vorlaeufig'] : [],
    ...extra,
  })
}
/** Quader: Ecke (u,w,z) + Achsen für laenge/b/h */
const quader = (u, w, z, ax, ay, az) => ({ ursprung: P(u, w, z), x: AX[ax], y: AX[ay], z: AX[az] })
/** Schraube: Kopf + Einschraubrichtung (y, z beliebig senkrecht) */
function schraube(u, w, z, dir) {
  const x = V(...dir)
  const helper = Math.abs(dir[2]) > 0.9 ? [1, 0, 0] : [0, 0, 1]
  const xw = dir, hw = helper
  const yw = [xw[1] * hw[2] - xw[2] * hw[1], xw[2] * hw[0] - xw[0] * hw[2], xw[0] * hw[1] - xw[1] * hw[0]]
  const zw = [xw[1] * yw[2] - xw[2] * yw[1], xw[2] * yw[0] - xw[0] * yw[2], xw[0] * yw[1] - xw[1] * yw[0]]
  return { ursprung: P(u, w, z), x, y: V(...yw), z: V(...zw) }
}

/* ── Schritt 01: Ständerwand vormontieren ── */
const STAENDER = [40, 625, 1250, 1875, 2460] // Achsen
teil('BP', 'C', 1, L, PL, T, quader(0, -T / 2, 0, 'u', 'z', 'w'))
STAENDER.forEach((c, i) => {
  const rolle = i === 0 || i === STAENDER.length - 1 ? 'ES' : 'ST'
  teil(rolle, 'B', 1, H - 2 * PL, 80, T, quader(c - 40, -T / 2, PL, 'z', 'u', 'w'))
})
teil('TP', 'C', 1, L, PL, T, quader(0, -T / 2, H - PL, 'u', 'z', 'w'))
STAENDER.forEach((c) => teil('SU', 'A', 1, 120, 8, 8, schraube(c, 0, 0, [0, 0, 1])))
STAENDER.forEach((c) => teil('SO', 'A', 1, 120, 8, 8, schraube(c, 0, H, [0, 0, -1])))

/* ── Schritt 02: OSB außen + Schrauben ── */
const PLATTEN = [[0, 1250], [1250, 2500]]
const SPALTEN = [[40, 625, 1230], [1270, 1875, 2460]]
const REIHEN = [40, 625, 1250, 1875, H - 40]
function beplankung(schritt, seite) { // seite +1 außen, -1 innen
  const rolle = seite > 0 ? 'PA' : 'PI', sr = seite > 0 ? 'NA' : 'NI'
  const w0 = seite > 0 ? T / 2 : -T / 2 - OSB
  PLATTEN.forEach(([u0, u1]) => teil(rolle, 'D', schritt, H, u1 - u0, OSB, quader(u0, w0, 0, 'z', 'u', 'w')))
  const wKopf = seite > 0 ? T / 2 + OSB : -T / 2 - OSB
  SPALTEN.forEach((cols) => REIHEN.forEach((z) => cols.forEach((u) =>
    teil(sr, 'E', schritt, 40, 3.5, 3.5, schraube(u, wKopf, z, [0, -seite, 0])))))
}
beplankung(2, 1)

/* ── Schritt 03: aufrichten (nur Handlung) ── */

/* ── Schritt 04: Bodenschrauben, Zugverankerung ── */
const FELDER = []
for (let i = 0; i < STAENDER.length - 1; i++) FELDER.push([STAENDER[i] + 40, STAENDER[i + 1] - 40])
FELDER.forEach(([a, b]) => teil('SB', 'A', 4, 120, 8, 8, schraube((a + b) / 2, 0, PL, [0, 0, -1])))
teil('ZA', 'F', 4, 420, 4, 60, quader(L, -65, 0, 'z', 'u', 'w'), { fuss: { laenge: 90, richtung: V(1, 0, 0) } })
;[80, 130, 180, 230, 280, 330, 370, 410].forEach((z) => teil('ZS', 'E', 4, 40, 3.5, 3.5, schraube(L + 4, -35, z, [-1, 0, 0])))
teil('ZB', 'A', 4, 120, 8, 8, schraube(L + 70, -35, 4, [-0.55, 0, -1]))

/* ── Schritt 05: Dämmung ── */
FELDER.forEach(([a, b]) => teil('DA', 'G', 5, H - 2 * PL, b - a, T, quader(a, -T / 2, PL, 'z', 'u', 'w')))

/* ── Schritt 06: OSB innen + Schrauben ── */
beplankung(6, -1)

/* ── Reihenfolge je Schritt (Einfügereihenfolge = Rollenreihenfolge) ── */
const proSchritt = {}
for (const b of bauteile) b.reihenfolge = proSchritt[b.schritt] = (proSchritt[b.schritt] || 0) + 1

/* ── Schritte ── */
const SCHRITTE = [
  [1, 'wand.vormontage', 'Ständerwand vormontieren'],
  [2, 'wand.beplankung_aussen', 'OSB-Beplankung montieren'],
  [3, 'wand.aufrichten', 'Wand aufrichten und ausrichten'],
  [4, 'wand.befestigen', 'Befestigen und Zugverankerung'],
  [5, 'wand.daemmung', 'Dämmung einlegen'],
  [6, 'wand.beplankung_innen', 'Wandrückseite beplanken und sichern'],
]
const schritte = SCHRITTE.map(([nr, vorlage, titel]) => {
  const id = `${MODUL}.${String(nr).padStart(2, '0')}`
  return { id, modul: MODUL, nr, vorlage, titel, bauteile: bauteile.filter((b) => b.schritt === id).map((b) => b.id) }
})

/* ── Positionen je Modul und Buchstabe ── */
const posMap = new Map()
for (const b of bauteile) {
  const key = b.modul + '|' + b.buchstabe
  if (!posMap.has(key)) posMap.set(key, { modul: b.modul, buchstabe: b.buchstabe, material: b.material, bauteilart: b.bauteilart, stueck: 0, lfm: 0, m2: 0, zuschnitte: {}, schritte: new Set(), bauteile: [] })
  const p = posMap.get(key)
  p.stueck += b.menge; p.lfm += b.laenge / 1000; p.zuschnitte[b.laenge] = (p.zuschnitte[b.laenge] || 0) + 1
  if (b.bauteilart === 'Beplankung' || b.bauteilart === 'Dämmung') p.m2 += (b.laenge * b.b) / 1e6
  p.schritte.add(b.schritt); p.bauteile.push(b.id)
}
const istHolz = (p) => p.material.startsWith('KVH')
const positionen = [...posMap.values()].sort((a, b) => (a.modul + a.buchstabe).localeCompare(b.modul + b.buchstabe)).map((p) => ({
  modul: p.modul, buchstabe: p.buchstabe, material: p.material, bauteilart: p.bauteilart, stueck: p.stueck,
  lfm: istHolz(p) ? r1(p.lfm * 10) / 10 : null, m2: p.m2 ? Math.round(p.m2 * 100) / 100 : null,
  zuschnitte: istHolz(p) || p.bauteilart === 'Beplankung'
    ? Object.entries(p.zuschnitte).map(([laenge, stueck]) => ({ laenge: Number(laenge), stueck })).sort((a, b) => b.laenge - a.laenge) : [],
  schritte: [...p.schritte].sort(), bauteile: p.bauteile,
}))

const einkaufMap = new Map()
for (const p of positionen) {
  if (!einkaufMap.has(p.material)) einkaufMap.set(p.material, { material: p.material, buchstaben: [], stueck: 0, m2: null, lfm: null })
  const e = einkaufMap.get(p.material)
  e.buchstaben.push(p.buchstabe); e.stueck += p.stueck
  if (p.m2 != null) e.m2 = Math.round(((e.m2 || 0) + p.m2) * 100) / 100
  if (p.lfm != null) e.lfm = r1(((e.lfm || 0) + p.lfm) * 10) / 10
}
const einkauf = [...einkaufMap.values()].sort((a, b) => a.material.localeCompare(b.material))

const exportDatei = {
  schema: 'biy-export/1',
  projekt: {
    name: 'Beispiel BIY – W4 (App-Demo)', revit_datei: null, revit_version: null,
    exportiert_am: '2026-12-14T00:00:00', generator_version: 'beispiel (scripts/make-sample-export.mjs)',
    regeln: { codes: '1.1', steps: '1.0', framing: null },
  },
  einheiten: { laenge: 'mm', flaeche: 'm2', lfm: 'm', koordinaten: 'mm, Revit-Projektkoordinaten (interner Ursprung), z nach oben' },
  module: [{
    id: MODUL, typ: 'wand', ebene: 'EG', wandtyp: 'AW – HSB Demo', laenge: L, hoehe: H, rahmentiefe: T,
    achse: { start: P(0, 0, 0), ende: P(L, 0, 0) }, aussen: AUSSEN, oeffnungen: [], anschluesse: [], revit: null,
  }],
  schritte,
  bauteile,
  positionen,
  einkauf,
  meldungen: [
    { stufe: 'info', regel: 'beispielexport', bauteil: null, text: 'Beispielexport, von Hand aus der bisherigen App-Wand W4 erzeugt – nicht aus Revit.' },
    { stufe: 'info', regel: 'rolle_vorlaeufig', bauteil: null, text: 'Rollen NA, NI, SB, ZA, ZS, ZB, DA sind vorläufig (Generator erzeugt diese Bauteile noch nicht).' },
  ],
}

const ziel = process.argv[2] || new URL('../public/data/beispiel-biy/biy-export.json', import.meta.url).pathname
mkdirSync(dirname(ziel), { recursive: true })
writeFileSync(ziel, JSON.stringify(exportDatei, null, 1) + '\n')
console.log(`${ziel}: ${bauteile.length} Bauteile, ${schritte.length} Schritte, ${positionen.length} Positionen`)
for (const p of positionen) console.log(`  ${p.buchstabe}  ${p.stueck.toString().padStart(3)} Stk  ${p.material}`)
