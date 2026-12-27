/**
 * Konstruktionszeichnung eines Decke-/Dach-Schritts aus dem Revit-Export (Reiter „Maße“).
 *
 * Wie bei den Wänden ist Revit die Wahrheit: Lage und Form jedes Bauteils kommen aus dem Export
 * (`profil` der Dach-DirectShapes, `lage` der Balken, `teile` der Verbindungsmittel). Nichts wird geschätzt,
 * alle Maße sind Abstände im Modell.
 *
 * Inhalt je Schritt:
 *   - Draufsicht: was schon steht (grau), was in diesem Schritt dazukommt (Akzentfarbe), Verbinder (rot),
 *     Achsmaßkette ab Außenkante Giebelwand West
 *   - Schnitt quer zum First an einer Sparren-/Balkenachse
 *   - Detail Sparrenfuß und Detail First (Ausschnitte aus dem Schnitt, größer), sobald Sparren stehen
 *   - Tabellen: Achsmaße bzw. Abstände entlang der Dachneigung, Verbinder mit Abstand, Zuschnitt
 *
 * Ohne Browser nutzbar (scripts/test-roof-plan.mjs): buildRoofPlan(exp, stepId) → Daten, roofSvg(plan) → SVG-Text.
 */
import { cm } from './stepPlan.js'

export const C = {
  linie: '#3d2410', vorher: '#d9d4cc', vorherRand: '#9c948a', jetzt: '#e0a44f', jetztRand: '#8a5a1c',
  vm: '#b3261e', mass: '#2b4a66', papier: '#fbf8f3', wand: '#b9b1a6', schnitt: '#6d8fb0',
}
export const esc = (t) => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
export const f1 = (v) => (Math.round(v * 10) / 10).toString()
const VM_ARTEN = new Set(['Verbindungsmittel', 'Winkelverbinder', 'Zugverankerung'])
// Verbinder = rot gezeichnet und als Verbinder gelistet; Körper aus `teile` wie Dachsteine, Rinne, Fenster, Bretter
// (M3) sind Bauteile. Ohne Bauteilart (ältere Exporte) bleibt jedes `teile`-Bauteil ein Verbinder.
const VM_ROT = new Set([...VM_ARTEN, 'Band', 'Halter'])
const istVm = (b) => VM_ROT.has(b.bauteilart) || (!!b.teile && !b.bauteilart)

/** Bauabschnitte der Haus-Szene (Dach-Szene): Bodenplatte, Rohbau-Module (Aussteifung), Decke/Dach, Hülle */
export const SZENE_HAUS = ['vorleistung', 'rohbau_waende', 'aussen', 'decke', 'dachstuhl', 'unterdach', 'eindeckung', 'dach', 'huelle']
/**
 * Schritte der Haus-Szene in Bau-Reihenfolge: alle Modulschritte dieser Bauabschnitte, ohne die Wandschritte
 * (W1.01 …, die haben ihre eigene Wand-Szene). Seit 21.12.2026 auch Bodenplatte (BO) und Aussteifung (WR).
 */
export function dachSchritte(exp) {
  const byId = new Map((exp.schritte || []).map((s) => [s.id, s]))
  return (exp.ablauf || []).filter((p) => SZENE_HAUS.includes(p.id)).flatMap((p) => p.schritte)
    .filter((id) => { const s = byId.get(id); return s && !/^W\d+$/.test(s.modul) })
}

/** Ausbau-Module, die in einem Raum statt am ganzen Haus gezeigt werden (modulRegie.js, modulPlaene.js) */
export const MODUL_SZENE = /^(AB|TW|KW|TE|DU|VO|DK|FB|AD|ZP|GA)$/
/** Decke von unten: eine Szene aus Schritten dreier Module (Luke, Decke, Kabel), nur wenn die Deckenteile im Export stehen */
const DECKE = /^(LU\.0[1234]|DK\.0[1245]|TG\.04)$/, mitDecke = new WeakMap()
const hatDecke = (exp) => { if (!mitDecke.has(exp)) mitDecke.set(exp, exp.bauteile.some((b) => b.rolle === 'DKF')); return mitDecke.get(exp) }
/** Gipskarton an Decke und Außenwänden zeigt nur, was schon geplant ist: leere Schritte bleiben ohne Bild */
const GK_LEER = /^(DK\.05|GA\.\d+)$/, belegt = new WeakMap()
const hatTeile = (s, exp) => { if (!belegt.has(exp)) belegt.set(exp, new Set(exp.bauteile.map((b) => b.schritt))); return belegt.get(exp).has(s.id) }
/** Modul-Szene eines Schritts oder null */
export const szeneVon = (s, exp) => (GK_LEER.test(s.id) && !hatTeile(s, exp) ? null : DECKE.test(s.id) ? (hatDecke(exp) ? 'DK' : null) : MODUL_SZENE.test(s.modul) && s.modul !== 'DK' ? s.modul : null)
export const modulSchritte = (exp, modul) => (exp.schritte || []).filter((s) => szeneVon(s, exp) === modul).sort((a, b) => (modul === 'DK' ? a.lfd - b.lfd : a.nr - b.nr))

/** Ecken eines `lage`-Quaders (mm, Welt) */
function boxCorners(b) {
  const { ursprung: o, x, y, z } = b.lage
  const out = []
  for (const a of [0, b.laenge]) for (const c of [0, b.b]) for (const d of [0, b.h]) {
    out.push([0, 1, 2].map((i) => o[i] + x[i] * a + y[i] * c + z[i] * d))
  }
  return out
}
export function quaderCorners(k) {
  const o = k.slice(0, 3), ex = k.slice(3, 6), ey = k.slice(6, 9), ez = k.slice(9, 12)
  const out = []
  for (const [a, c] of k[15] || [[0, 0], [0, k[13]], [k[12], 0], [k[12], k[13]]]) for (const d of [0, k[14]]) {
    out.push([0, 1, 2].map((i) => o[i] + ex[i] * a + ey[i] * c + ez[i] * d))
  }
  return out
}
export const bbox = (pts) => {
  const r = { x0: Infinity, x1: -Infinity, y0: Infinity, y1: -Infinity, z0: Infinity, z1: -Infinity }
  for (const p of pts) {
    r.x0 = Math.min(r.x0, p[0]); r.x1 = Math.max(r.x1, p[0]); r.y0 = Math.min(r.y0, p[1]); r.y1 = Math.max(r.y1, p[1])
    r.z0 = Math.min(r.z0, p[2]); r.z1 = Math.max(r.z1, p[2])
  }
  return r
}

/** konvexe Hülle (2D, Andrew) – für schräg liegende Bänder/Winkel statt Hüllquader */
export function hull(pts) {
  const p = [...pts].sort((a, c) => a[0] - c[0] || a[1] - c[1])
  if (p.length < 3) return p
  const cross = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0])
  const lo = [], up = []
  for (const q of p) { while (lo.length >= 2 && cross(lo[lo.length - 2], lo[lo.length - 1], q) <= 0) lo.pop(); lo.push(q) }
  for (const q of p.reverse()) { while (up.length >= 2 && cross(up[up.length - 2], up[up.length - 1], q) <= 0) up.pop(); up.push(q) }
  return lo.slice(0, -1).concat(up.slice(0, -1))
}

/**
 * Bauteil → Zeichenformen.
 *   plan:   Rechtecke/Linien in (x, y)
 *   schnitt: Polygone/Linien in (y, z), mit x-Bereich (nur gezeichnet, wenn die Schnittebene trifft)
 */
function shapesOf(b) {
  if (b.profil) {
    const p = b.profil
    const ys = p.punkte.map((q) => q[0]), zs = p.punkte.map((q) => q[1])
    return {
      box: { x0: p.von, x1: p.bis, y0: Math.min(...ys), y1: Math.max(...ys), z0: Math.min(...zs), z1: Math.max(...zs) },
      plan: [{ rect: [p.von, Math.min(...ys), p.bis, Math.max(...ys)] }],
      schnitt: [{ poly: p.punkte, x0: p.von, x1: p.bis }],
    }
  }
  if (b.teile) {
    const plan = [], schnitt = [], pts = []
    for (const z of b.teile.zyl || []) {
      const a = z.slice(0, 3), e = z.slice(3, 6)
      pts.push(a, e)
      plan.push({ line: [a[0], a[1], e[0], e[1]], mid: [(a[0] + e[0]) / 2, (a[1] + e[1]) / 2, (a[2] + e[2]) / 2] })
      schnitt.push({ line: [a[1], a[2], e[1], e[2]], x0: Math.min(a[0], e[0]), x1: Math.max(a[0], e[0]) })
    }
    for (const k of b.teile.quader || []) {
      const c = quaderCorners(k), r = bbox(c)
      pts.push(...c)
      plan.push({ poly: hull(c.map((q) => [q[0], q[1]])), mid: [(r.x0 + r.x1) / 2, (r.y0 + r.y1) / 2, (r.z0 + r.z1) / 2] })
      schnitt.push({ poly: hull(c.map((q) => [q[1], q[2]])), x0: r.x0, x1: r.x1 })
    }
    return pts.length ? { box: bbox(pts), plan, schnitt } : null
  }
  if (b.lage) {
    const r = bbox(boxCorners(b))
    return {
      box: r,
      plan: [{ rect: [r.x0, r.y0, r.x1, r.y1] }],
      schnitt: [{ poly: [[r.y0, r.z0], [r.y1, r.z0], [r.y1, r.z1], [r.y0, r.z1]], x0: r.x0, x1: r.x1 }],
    }
  }
  return null
}

/** typischer Abstand einer Punktreihe (Median der Nachbarabstände ≥ 30 mm), mm */
function typAbstand(gruppen) {
  const d = []
  for (const pts of gruppen) {
  if (pts.length < 3) continue
  for (let i = 0; i < pts.length; i++) {
    let best = Infinity
    for (let j = 0; j < pts.length; j++) {
      if (i === j) continue
      const v = Math.hypot(pts[i][0] - pts[j][0], pts[i][1] - pts[j][1], pts[i][2] - pts[j][2])
      if (v >= 30 && v < best) best = v
    }
    if (best < Infinity) d.push(best)
  }
  }
  if (!d.length) return null
  // häufigster Abstand (auf 1 cm gerundet), nicht der kleinste Randabstand an Stößen
  const n = new Map()
  for (const v of d) { const k = Math.round(v / 10) * 10; n.set(k, (n.get(k) || 0) + 1) }
  return [...n.entries()].sort((a, c) => c[1] - a[1] || c[0] - a[0])[0][0]
}

/**
 * @param {object} exp     Export (biy-export/1, hsb-export ≥ 1.4)
 * @param {string} stepId  z. B. "DA.02"
 * @returns {object|null}
 */
export function buildRoofPlan(exp, stepId) {
  const ids = dachSchritte(exp)
  const idx = ids.indexOf(stepId)
  if (idx < 0) return null
  const step = exp.schritte.find((s) => s.id === stepId)
  const rank = new Map(ids.map((id, i) => [id, i]))
  const teile = []
  for (const b of exp.bauteile) {
    if (!rank.has(b.schritt) || rank.get(b.schritt) > idx) continue
    const sh = shapesOf(b)
    if (sh) teile.push({ b, sh, jetzt: b.schritt === stepId, vm: istVm(b) })
  }
  if (!teile.length) return null
  const jetzt = teile.filter((t) => t.jetzt)

  // Hausumriss aus den Wänden (Außenkanten), Bezug für die Achsmaße. Decke und Dach: Außenkante Wandrahmen, dort legt man
  // das Maßband an; die Holzfaser außen kommt erst mit der Hülle
  const nurRahmen = !/^HU/.test(stepId)
  let haus = null
  for (const b of exp.bauteile) {
    if (!/^W\d+$/.test(b.modul) || !b.lage || VM_ARTEN.has(b.bauteilart) || (nurRahmen && b.bauteilart !== 'Schwelle/Rähm')) continue
    const r = bbox(boxCorners(b))
    haus = haus ? { x0: Math.min(haus.x0, r.x0), x1: Math.max(haus.x1, r.x1), y0: Math.min(haus.y0, r.y0), y1: Math.max(haus.y1, r.y1), z1: Math.max(haus.z1, r.z1) } : r
  }
  const alle = bbox(teile.flatMap((t) => [[t.sh.box.x0, t.sh.box.y0, t.sh.box.z0], [t.sh.box.x1, t.sh.box.y1, t.sh.box.z1]]))
  if (!haus) haus = { ...alle }
  const ext = {
    x0: Math.min(alle.x0, haus.x0), x1: Math.max(alle.x1, haus.x1), y0: Math.min(alle.y0, haus.y0), y1: Math.max(alle.y1, haus.y1),
    z0: Math.min(alle.z0, haus.z1 - 400), z1: alle.z1,
  }

  // Achsen der Bauteile dieses Schritts (schmale Bauteile quer zum First: Balken, Sparren, Konterlatten, Ständer)
  const holzJetzt = jetzt.filter((t) => !t.vm)
  // Laschen (22 mm) seitlich am Sparren sind keine eigene Achse; Körper aus `teile` (Steine, Bretter) auch nicht
  const quer = holzJetzt.filter((t) => !t.b.teile && t.sh.box.x1 - t.sh.box.x0 < 400 && t.sh.box.x1 - t.sh.box.x0 >= 40)
  const laengs = holzJetzt.filter((t) => t.sh.box.x1 - t.sh.box.x0 >= 400 && t.b.profil)
  const achsen = []
  for (const t of quer) {
    const x = (t.sh.box.x0 + t.sh.box.x1) / 2
    if (!achsen.some((a) => Math.abs(a - x) < 5)) achsen.push(x)
  }
  achsen.sort((a, c) => a - c)
  // Giebelwand: Ständer stehen alle in einer x-Ebene → Achsen in y (ab Außenkante Süd)
  let richtung = 'x'
  if (achsen.length === 1 && quer.length > 2) {
    achsen.length = 0
    for (const t of quer) {
      const y = (t.sh.box.y0 + t.sh.box.y1) / 2
      if (!achsen.some((a) => Math.abs(a - y) < 5)) achsen.push(y)
    }
    achsen.sort((a, c) => a - c)
    richtung = 'y'
  }

  // Schnittebene: Achse eines Bauteils dieses Schritts nahe der Hausmitte, sonst Sparrenachse nahe Mitte
  const mitte = (haus.x0 + haus.x1) / 2
  const naechste = (xs) => xs.reduce((m, x) => (m == null || Math.abs(x - mitte) < Math.abs(m - mitte) ? x : m), null)
  const sparrenAchsen = teile.filter((t) => t.b.rolle === 'SP').map((t) => (t.sh.box.x0 + t.sh.box.x1) / 2)
  let xs = naechste(richtung === 'x' ? achsen : [])
  if (xs == null) xs = naechste(sparrenAchsen)
  if (xs == null) {
    const vmx = jetzt.flatMap((t) => t.sh.plan.filter((p) => p.mid).map((p) => p.mid[0]))
    xs = naechste(vmx)
  }
  if (xs == null) xs = mitte
  // im Schnitt: alles, was die Ebene trifft; Verbinder bis 150 mm daneben (sitzen neben der Achse)
  const schnitt = []
  for (const t of teile) {
    for (const f of t.sh.schnitt) {
      const tol = t.vm ? 150 : 100 // Laschen sitzen seitlich am Sparren
      if (f.x0 - tol <= xs && f.x1 + tol >= xs) schnitt.push({ ...f, jetzt: t.jetzt, vm: t.vm, rolle: t.b.rolle })
    }
  }

  // Abstände entlang der Dachneigung (Latten, Platten, Bretter längs zum First) je Dachseite, ab Traufe
  // First = höchster Punkt der Sparren
  let firstY = -Infinity, firstZ = -Infinity
  for (const t of teile) {
    if (t.b.rolle !== 'SP' || !t.b.profil) continue
    for (const q of t.b.profil.punkte) if (q[1] > firstZ) { firstZ = q[1]; firstY = q[0] }
  }
  const neigung = []
  if (laengs.length >= 2) {
    const yFirst = Number.isFinite(firstY) ? firstY : (haus.y0 + haus.y1) / 2
    for (const seite of ['Süd', 'Nord']) {
      const reihe = laengs.filter((t) => t.b.profil && xs >= t.b.profil.von - 1 && xs <= t.b.profil.bis + 1)
        .map((t) => {
          const p = t.b.profil.punkte
          const cy = p.reduce((s, q) => s + q[0], 0) / p.length, cz = p.reduce((s, q) => s + q[1], 0) / p.length
          return { cy, cz, id: t.b.id }
        })
        .filter((q) => (seite === 'Süd' ? q.cy < yFirst : q.cy > yFirst))
        .sort((a, c) => (seite === 'Süd' ? a.cy - c.cy : c.cy - a.cy))
      if (reihe.length < 2 || Math.abs(reihe[reihe.length - 1].cz - reihe[0].cz) < 100) continue // flach (Decke): keine Neigung
      let s = 0
      const punkte = [0]
      for (let i = 1; i < reihe.length; i++) { s += Math.hypot(reihe[i].cy - reihe[i - 1].cy, reihe[i].cz - reihe[i - 1].cz); punkte.push(s) }
      neigung.push({ seite, punkte })
    }
  }

  // Verbinder dieses Schritts: Stückzahl, typischer Abstand aus den Einzelteilen
  const vmMap = new Map()
  for (const t of jetzt.filter((x) => x.vm)) {
    const k = t.b.buchstabe || t.b.material
    if (!vmMap.has(k)) vmMap.set(k, { letter: t.b.buchstabe || '–', name: t.b.name, rolle: t.b.rolle_name || t.b.name, stueck: 0, pts: [], art: 'Verbindungsmittel', material: t.b.material })
    const e = vmMap.get(k)
    e.stueck += t.b.menge || 1
    // je Element eine Punktreihe (Abstand innerhalb einer Reihe, nicht zwischen Nachbarbauteilen)
    e.pts.push([...((t.b.teile && t.b.teile.zyl) || []).map((z) => z.slice(0, 3)), ...((t.b.teile && t.b.teile.quader) || []).map((q) => q.slice(0, 3))])
  }
  const verbinder = [...vmMap.values()].map((v) => {
    const a = v.letter && /^WV/.test(v.material || '') ? null : typAbstand(v.pts)
    return { ...v, abstand: a, mass: a ? `Abstand ≈ ${cm(a)} cm` : '', pts: undefined }
  })

  // Zuschnitt (Holz/Platten) je Buchstabe und Länge
  const cut = new Map()
  for (const t of holzJetzt) {
    const b = t.b
    const breite = Math.max(b.b || 0, b.h || 0), dicke = Math.min(b.b || 0, b.h || 0)
    const platte = b.bauteilart === 'Beplankung' || b.bauteilart === 'Lasche'
    const mass = platte ? `${cm(b.laenge)} × ${cm(breite)}` : cm(b.laenge)
    const key = `${b.buchstabe}|${mass}`
    if (!cut.has(key)) cut.set(key, { letter: b.buchstabe || '–', name: b.rolle_name || b.name, mass, einheit: platte ? `cm, ${cm(dicke)} cm dick` : 'cm', stueck: 0, kz: [], art: b.bauteilart, laenge: b.laenge })
    const e = cut.get(key)
    e.stueck += b.menge || 1
    e.kz.push(b.id)
  }
  const liste = [...cut.values()].sort((a, c) => a.letter.localeCompare(c.letter) || c.laenge - a.laenge)
    .map((z) => ({ ...z, kz: z.kz.length > 6 ? [...z.kz.slice(0, 5), `… (${z.kz.length})`] : z.kz }))
    .concat(verbinder)

  // Tabellen
  const extra = []
  const ab = richtung === 'x' ? haus.x0 : haus.y0
  const abText = richtung === 'x' ? 'ab Außenkante Giebelwand West' : 'ab Außenkante Südwand'
  if (achsen.length) {
    const zeilen = []
    for (let i = 0; i < achsen.length; i++) {
      zeilen.push([String(i + 1), cm(achsen[i] - ab), i ? cm(achsen[i] - achsen[i - 1]) : '–'])
    }
    extra.push({ titel: 'Achsmaße', sub: `${abText}, in cm`, kopf: ['Achse', richtung === 'x' ? 'ab West' : 'ab Süd', 'Abstand'], zeilen })
  }
  for (const n of neigung) {
    extra.push({
      titel: `Abstände entlang der Dachneigung, ${n.seite}`, sub: 'Mitte zu Mitte ab dem untersten Teil, in cm',
      kopf: ['Nr.', 'ab unten', 'Abstand'],
      zeilen: n.punkte.map((p, i) => [String(i + 1), cm(p), i ? cm(p - n.punkte[i - 1]) : '–']),
    })
  }
  if (verbinder.length) {
    extra.push({
      titel: 'Verbinder in diesem Schritt', sub: 'Stückzahl und Abstand aus dem Revit-Modell',
      kopf: ['', 'Verbinder', 'Stk', 'Abstand'],
      zeilen: verbinder.map((v) => [v.letter, `${v.name} (${v.rolle})`, String(v.stueck), v.abstand ? `${cm(v.abstand)} cm` : '–']),
    })
  }

  const runs = achsen.length >= 2
    ? [{ titel: 'Achsen', ab, punkte: achsen, abText }]
    : []

  const hatSparren = teile.some((t) => t.b.rolle === 'SP')
  const neig = (() => {
    const sp = teile.find((t) => t.b.rolle === 'SP' && t.b.profil)
    if (!sp) return null
    const p = sp.b.profil.punkte
    let best = 0
    for (let i = 0; i < p.length; i++) {
      const a = p[i], e = p[(i + 1) % p.length], dy = e[0] - a[0], dz = e[1] - a[1]
      const len = Math.hypot(dy, dz)
      if (len > 1000) best = Math.max(best, Math.abs(Math.atan2(dz, dy) * 180 / Math.PI) % 180)
    }
    return best > 90 ? 180 - best : best
  })()

  return {
    typ: 'dach', step, stepId, xs, haus, ext, teile, schnitt, achsen, richtung, neigung, verbinder,
    liste, extra, runs, warnungen: [], leer: !jetzt.length, hatSparren, neigungGrad: neig,
    firstZ: Number.isFinite(firstZ) ? firstZ : alle.z1,
  }
}

/* ───────────── SVG ───────────── */

function planView(plan, o, X, Y, s) {
  const { ext, haus } = plan
  const px = (x) => X + (x - ext.x0) * s
  const py = (y) => Y + (ext.y1 - y) * s // Norden oben
  // Hausumriss
  o.push(`<rect x="${f1(px(haus.x0))}" y="${f1(py(haus.y1))}" width="${f1((haus.x1 - haus.x0) * s)}" height="${f1((haus.y1 - haus.y0) * s)}" fill="none" stroke="${C.wand}" stroke-width="3"/>`)
  const order = [...plan.teile].sort((a, c) => (a.jetzt - c.jetzt) || (a.vm - c.vm) || (a.sh.box.z1 - c.sh.box.z1))
  for (const t of order) {
    for (const f of t.sh.plan) {
      if (f.rect) {
        const [x0, y0, x1, y1] = f.rect
        const w = Math.max(1, (x1 - x0) * s), h = Math.max(1, (y1 - y0) * s)
        if (t.vm && !t.jetzt) continue
        if (t.vm) o.push(`<rect x="${f1(px(x0))}" y="${f1(py(y1))}" width="${f1(Math.max(w, 3))}" height="${f1(Math.max(h, 3))}" fill="${t.jetzt ? C.vm : '#b9a9a5'}" stroke="none"/>`)
        else o.push(`<rect x="${f1(px(x0))}" y="${f1(py(y1))}" width="${f1(w)}" height="${f1(h)}" fill="${t.jetzt ? C.jetzt : C.vorher}" fill-opacity="${t.jetzt ? 0.85 : 0.55}" stroke="${t.jetzt ? C.jetztRand : C.vorherRand}" stroke-width="0.6"/>`)
      } else if (f.poly) {
        if (!t.jetzt) continue // ältere Verbinder nicht wiederholen
        o.push(`<path d="${f.poly.map((q, i) => `${i ? 'L' : 'M'}${f1(px(q[0]))} ${f1(py(q[1]))}`).join(' ')} Z" fill="${C.vm}" stroke="${C.vm}" stroke-width="1.5"/>`)
      } else if (f.line) {
        const [x0, y0, x1, y1] = f.line
        if (!t.jetzt) continue // ältere Verbinder nicht wiederholen, sonst wird die Draufsicht unlesbar
        const len = Math.hypot(x1 - x0, y1 - y0) * s
        if (len < 2.5) o.push(`<circle cx="${f1(px(x0))}" cy="${f1(py(y0))}" r="2.2" fill="${C.vm}"/>`)
        else o.push(`<line x1="${f1(px(x0))}" y1="${f1(py(y0))}" x2="${f1(px(x1))}" y2="${f1(py(y1))}" stroke="${C.vm}" stroke-width="2"/>`)
      }
    }
  }
  // Schnittlinie
  const sx = px(plan.xs)
  o.push(`<line x1="${f1(sx)}" y1="${f1(py(ext.y1) - 14)}" x2="${f1(sx)}" y2="${f1(py(ext.y0) + 14)}" stroke="${C.schnitt}" stroke-width="2" stroke-dasharray="14 5 3 5"/>`)
  for (const [yy, d] of [[py(ext.y1) - 14, -1], [py(ext.y0) + 14, 1]]) {
    o.push(`<text x="${f1(sx + 6)}" y="${f1(yy + d * 4)}" font-size="16" font-weight="700" fill="${C.schnitt}" dominant-baseline="${d < 0 ? 'auto' : 'hanging'}">A</text>`)
  }
  // Nordpfeil
  const nx = X + (ext.x1 - ext.x0) * s + 26, ny = Y + 10
  o.push(`<path d="M${nx} ${ny + 30} L${nx} ${ny} M${nx - 6} ${ny + 10} L${nx} ${ny} L${nx + 6} ${ny + 10}" stroke="${C.linie}" stroke-width="2" fill="none"/><text x="${nx}" y="${ny + 48}" font-size="14" text-anchor="middle" fill="${C.linie}">N</text>`)
  // Achsmaßkette links (Giebelständer, Achsen in y)
  if (plan.richtung === 'y' && plan.achsen.length) {
    const xl = X - 4
    const pts = [haus.y0, ...plan.achsen]
    o.push(`<line x1="${f1(xl)}" y1="${f1(py(pts[0]))}" x2="${f1(xl)}" y2="${f1(py(pts[pts.length - 1]))}" stroke="${C.mass}" stroke-width="1"/>`)
    for (const p of pts) o.push(`<line x1="${f1(xl - 7)}" y1="${f1(py(p))}" x2="${f1(xl + 7)}" y2="${f1(py(p))}" stroke="${C.mass}" stroke-width="1.4"/>`)
    for (let i = 1; i < pts.length; i++) {
      const cy = (py(pts[i]) + py(pts[i - 1])) / 2
      if ((pts[i] - pts[i - 1]) * s >= 16) o.push(`<text x="${f1(xl + 10)}" y="${f1(cy)}" font-size="13" fill="${C.mass}" dominant-baseline="central">${cm(pts[i] - pts[i - 1])}</text>`)
    }
  }
  // Achsmaßkette unten
  if (plan.richtung === 'x' && plan.achsen.length) {
    const yb = py(ext.y0) + 46
    const pts = [haus.x0, ...plan.achsen]
    o.push(`<line x1="${f1(px(pts[0]))}" y1="${f1(yb)}" x2="${f1(px(pts[pts.length - 1]))}" y2="${f1(yb)}" stroke="${C.mass}" stroke-width="1"/>`)
    for (const p of pts) o.push(`<line x1="${f1(px(p))}" y1="${f1(yb - 7)}" x2="${f1(px(p))}" y2="${f1(yb + 7)}" stroke="${C.mass}" stroke-width="1.4"/>`)
    for (let i = 1; i < pts.length; i++) {
      const w = (pts[i] - pts[i - 1]) * s
      const cx = (px(pts[i]) + px(pts[i - 1])) / 2
      if (w >= 34) o.push(`<text x="${f1(cx)}" y="${f1(yb - 8)}" font-size="14" fill="${C.mass}" text-anchor="middle">${cm(pts[i] - pts[i - 1])}</text>`)
      else if (w >= 16) o.push(`<text x="${f1(cx)}" y="${f1(yb - 8)}" font-size="12" fill="${C.mass}" text-anchor="start" transform="rotate(-90 ${f1(cx)} ${f1(yb - 8)})">${cm(pts[i] - pts[i - 1])}</text>`)
    }
    o.push(`<text x="${f1(px(pts[0]) - 8)}" y="${f1(yb + 5)}" font-size="13" fill="${C.mass}" text-anchor="end">Achsen ab West</text>`)
    // Gesamtmaß Haus
    const yg = yb + 34
    o.push(`<line x1="${f1(px(haus.x0))}" y1="${f1(yg)}" x2="${f1(px(haus.x1))}" y2="${f1(yg)}" stroke="${C.mass}" stroke-width="1"/>`)
    for (const p of [haus.x0, haus.x1]) o.push(`<line x1="${f1(px(p))}" y1="${f1(yg - 7)}" x2="${f1(px(p))}" y2="${f1(yg + 7)}" stroke="${C.mass}" stroke-width="1.4"/>`)
    o.push(`<text x="${f1((px(haus.x0) + px(haus.x1)) / 2)}" y="${f1(yg - 8)}" font-size="15" fill="${C.mass}" text-anchor="middle">${cm(haus.x1 - haus.x0)} (Außenkante Wände)</text>`)
  }
}

/** Schnitt bzw. Ausschnitt davon in ein Fenster (win: y0, y1, z0, z1 in mm) */
export function sectionView(plan, o, X, Y, s, win, { clipId, details = false } = {}) {
  const py = (y) => X + (y - win.y0) * s
  const pz = (z) => Y + (win.z1 - z) * s
  const W = (win.y1 - win.y0) * s, H = (win.z1 - win.z0) * s
  o.push(`<clipPath id="${clipId}"><rect x="${f1(X)}" y="${f1(Y)}" width="${f1(W)}" height="${f1(H)}"/></clipPath>`)
  o.push(`<rect x="${f1(X)}" y="${f1(Y)}" width="${f1(W)}" height="${f1(H)}" fill="#fff" stroke="${C.vorherRand}" stroke-width="1"/>`)
  o.push(`<g clip-path="url(#${clipId})">`)
  // Wandkopf als Kontext
  const h = plan.haus
  if (h.z1 > win.z0) {
    for (const [y0, y1] of [[h.y0, h.y0 + 240], [h.y1 - 240, h.y1]]) {
      o.push(`<rect x="${f1(py(y0))}" y="${f1(pz(h.z1))}" width="${f1((y1 - y0) * s)}" height="${f1((h.z1 - win.z0 + 400) * s)}" fill="#ece7df" stroke="${C.wand}" stroke-width="1"/>`)
    }
  }
  const order = [...plan.schnitt].sort((a, c) => (a.vm - c.vm) || (a.jetzt - c.jetzt))
  for (const f of order) {
    if (f.poly) {
      const d = f.poly.map((q, i) => `${i ? 'L' : 'M'}${f1(py(q[0]))} ${f1(pz(q[1]))}`).join(' ') + ' Z'
      if (f.vm) o.push(`<path d="${d}" fill="${f.jetzt ? C.vm : '#b9a9a5'}" stroke="${f.jetzt ? C.vm : '#9a8c88'}" stroke-width="${details ? 1.5 : 1}"/>`)
      else o.push(`<path d="${d}" fill="${f.jetzt ? C.jetzt : C.vorher}" fill-opacity="${f.jetzt ? 0.9 : 0.7}" stroke="${f.jetzt ? C.jetztRand : C.vorherRand}" stroke-width="${details ? 1.4 : 0.8}"/>`)
    } else if (f.line) {
      const [y0, z0, y1, z1] = f.line
      o.push(`<line x1="${f1(py(y0))}" y1="${f1(pz(z0))}" x2="${f1(py(y1))}" y2="${f1(pz(z1))}" stroke="${f.jetzt ? C.vm : '#9a8c88'}" stroke-width="${details ? 3 : 1.8}" stroke-linecap="round"/>`)
    }
  }
  o.push('</g>')
  return { W, H, py, pz }
}

export function roofSvg(plan) {
  const o = []
  const { ext } = plan
  const VW = 1600
  const M = 40
  // Draufsicht
  const sP = Math.min((VW - 2 * M - 160) / (ext.x1 - ext.x0), 620 / (ext.y1 - ext.y0))
  const planH = (ext.y1 - ext.y0) * sP
  const yPlan = 70
  const yPlanEnd = yPlan + planH + (plan.richtung === 'x' && plan.achsen.length ? 110 : 30)
  // Schnitt (volle Breite, rechts Platz für die Höhenkoten)
  const secWin = { y0: ext.y0 - 300, y1: ext.y1 + 2200, z0: Math.max(ext.z0 - 300, plan.haus.z1 - 900), z1: ext.z1 + 250 }
  const sS = Math.min((VW - 2 * M) / (secWin.y1 - secWin.y0), 560 / (secWin.z1 - secWin.z0))
  const secH = (secWin.z1 - secWin.z0) * sS
  const ySec = yPlanEnd + 60
  // Details (Ausschnitte aus dem Schnitt, nebeneinander unter dem Schnitt)
  const details = []
  if (plan.hatSparren) {
    const sp = plan.schnitt.filter((f) => f.rolle === 'SP' && f.poly)
    const all = sp.flatMap((f) => f.poly)
    if (all.length) {
      const zMax = Math.max(...all.map((q) => q[1]))
      const ridge = all.find((q) => q[1] === zMax)
      const foot = { y: plan.haus.y0 + 150, z: plan.haus.z1 + 300 }
      details.push({ titel: 'Detail Sparrenfuß (Süd)', win: { y0: foot.y - 1000, y1: foot.y + 900, z0: foot.z - 600, z1: foot.z + 650 } })
      details.push({ titel: 'Detail First', win: { y0: ridge[0] - 950, y1: ridge[0] + 950, z0: ridge[1] - 1000, z1: ridge[1] + 250 } })
    }
  }
  const detW = (VW - 2 * M - 40) / 2
  const detH = details.length ? Math.max(...details.map((d) => detW * (d.win.z1 - d.win.z0) / (d.win.y1 - d.win.y0))) : 0
  const yDet = ySec + secH + 70
  const VH = Math.round((details.length ? yDet + detH : ySec + secH) + 60)

  o.push(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${VW} ${VH}" width="${VW}" height="${VH}" font-family="Archivo, 'Helvetica Neue', Arial, sans-serif">`)
  o.push(`<rect width="${VW}" height="${VH}" fill="${C.papier}"/>`)
  o.push(`<text x="${M}" y="34" font-size="22" font-weight="700" fill="${C.linie}">${esc(plan.step.id)} · Draufsicht</text>`)
  planView(plan, o, M + 90, yPlan, sP)

  o.push(`<text x="${M}" y="${f1(ySec - 16)}" font-size="22" font-weight="700" fill="${C.linie}">Schnitt A–A${plan.neigungGrad ? ` · Dachneigung ${Math.round(plan.neigungGrad)}°` : ''}</text>`)
  const sec = sectionView(plan, o, M, ySec, sS, secWin, { clipId: 'cs' })
  // Höhenkoten im Schnitt
  const koten = [[plan.haus.z1, 'OK Wand']]
  const db = plan.schnitt.filter((f) => (f.rolle === 'DB' || f.rolle === 'RB') && f.poly)
  if (db.length) koten.push([Math.max(...db.flatMap((f) => f.poly.map((q) => q[1]))), 'OK Deckenbalken'])
  if (plan.hatSparren) koten.push([plan.firstZ, 'First'])
  for (const [z, t] of koten) {
    const yy = sec.pz(z)
    if (yy < ySec || yy > ySec + secH) continue
    const x = sec.py(ext.y1 + 500)
    o.push(`<line x1="${f1(x - 30)}" y1="${f1(yy)}" x2="${f1(x + 190)}" y2="${f1(yy)}" stroke="${C.mass}" stroke-width="0.8" stroke-dasharray="4 3"/>`)
    o.push(`<path d="M${f1(x - 10)} ${f1(yy - 10)} L${f1(x)} ${f1(yy)} L${f1(x + 10)} ${f1(yy - 10)} Z" fill="none" stroke="${C.mass}" stroke-width="1.4"/>`)
    o.push(`<text x="${f1(x + 16)}" y="${f1(yy - 5)}" font-size="14" fill="${C.mass}">${t} +${(z / 1000).toLocaleString('de-DE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} m</text>`)
  }
  // Lattenabstände im Schnitt (erste Dachseite)
  const n = plan.neigung[0]
  if (n) o.push(`<text x="${M + 10}" y="${f1(ySec + secH - 12)}" font-size="14" fill="${C.mass}">Abstände entlang der Neigung (${n.seite}): ${n.punkte.slice(1, 6).map((p, i) => cm(p - n.punkte[i])).join(' · ')}${n.punkte.length > 6 ? ' …' : ''} cm</text>`)

  details.forEach((d, i) => {
    const X = M + i * (detW + 40), Y = yDet
    const s = Math.min(detW / (d.win.y1 - d.win.y0), detH / (d.win.z1 - d.win.z0))
    o.push(`<text x="${f1(X)}" y="${f1(Y - 10)}" font-size="17" font-weight="700" fill="${C.linie}">${d.titel}</text>`)
    sectionView(plan, o, X, Y, s, d.win, { clipId: `cd${i}`, details: true })
  })

  o.push(`<text x="${M}" y="${VH - 18}" font-size="14" fill="${C.mass}" fill-opacity="0.8">Maße in cm, Höhen über OK Bodenplatte · aus dem Revit-Modell · grau = steht schon · orange = dieser Schritt · rot = Verbinder dieses Schritts · Schnitt A–A an Achse ${cm(plan.xs - plan.haus.x0)} cm ab West</text>`)
  o.push('</svg>')
  return o.join('\n')
}
