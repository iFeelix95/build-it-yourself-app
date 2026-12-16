/**
 * Maßzeichnung eines Vorwand-Schritts (Modul typ 'vorwand', Export von HSB → Bad → Vorwand anleiten).
 *
 * Zwei Ansichten mit gleichem Maßstab übereinander:
 *   oben  Ansicht vom Raum (x = ab linkem Ende der Vorwand, z = über OKFF)
 *   unten Draufsicht       (x wie oben, y = Abstand von der Rohwand Richtung Raum)
 * Alles kommt aus dem Export (box, rohr, formteil, module.ausschnitte/achsen). Nichts wird geschätzt.
 *
 * Ohne Browser nutzbar (scripts/test-vorwand-plan.mjs):
 *   buildVorwandPlan(exp, stepId) → Daten,  vorwandSvg(plan) → SVG-Text
 */
import { cm } from './stepPlan.js'

const HOLZ = new Set(['Ständer', 'Schwelle/Rähm', 'Sturz/Riegel'])
const r1 = (v) => Math.round(v * 10) / 10
const uniq = (xs, tol = 0.6) => xs.slice().sort((a, c) => a - c).filter((x, i, arr) => !i || x - arr[i - 1] > tol)

/** Lage-Umrechnung des Moduls: t → x (ab linkem Ende, vom Raum gesehen), d → y (ab Wandoberfläche) */
export function vorwandFrame(mod) {
  const vw = mod.vorwand || {}
  const lr = (mod.links_rechts ?? 1) >= 0 ? 1 : -1
  const dW = mod.rohwand ? mod.rohwand.raumseite_d : 0
  const X = (t) => (lr > 0 ? t - vw.t0 : vw.t1 - t)
  const Y = (d) => d - dW
  return { lr, dW, X, Y, W: vw.t1 - vw.t0, H: vw.hoehe || 1200, tiefe: vw.vorderkante_d != null ? vw.vorderkante_d - dW : null }
}

/**
 * @param {object} exp     Export (biy-export/1) mit einem Modul typ 'vorwand'
 * @param {string} stepId  z. B. "VW1.03"
 */
export function buildVorwandPlan(exp, stepId) {
  const step = exp.schritte.find((s) => s.id === stepId)
  if (!step) return null
  const mod = exp.module.find((m) => m.id === step.modul)
  if (!mod || mod.typ !== 'vorwand' || !mod.vorwand) return null
  const F = vorwandFrame(mod)
  const nrOf = new Map(exp.schritte.filter((s) => s.modul === step.modul).map((s) => [s.id, s.nr]))
  const alle = exp.bauteile.filter((b) => b.modul === step.modul && b.box)
  const jetzt = alle.filter((b) => b.schritt === stepId)
  const vorher = alle.filter((b) => (nrOf.get(b.schritt) ?? Infinity) < step.nr)
  const kurz = (id) => id.replace(/^[^-]+-/, '')

  const P = (p) => [F.X(p[0]), F.Y(p[1]), p[2]]
  const au = (mod.ausschnitte || []).map((a, i) => ({ ...a, nr: i + 1, x: F.X(a.t) }))

  const el = (b, cur) => {
    const xs = [F.X(b.box.t0), F.X(b.box.t1)].sort((a, c) => a - c)
    const e = {
      id: b.id, kz: kurz(b.id), cur, letter: b.buchstabe || '', name: b.name || b.bauteilart, art: b.bauteilart,
      gruppe: b.gruppe, rolle: b.rolle, teil: b.teil || null, lage: b.lage_nr || null, material: b.material,
      x0: xs[0], x1: xs[1], z0: b.box.z0, z1: b.box.z1, y0: F.Y(b.box.d0), y1: F.Y(b.box.d1), laenge: b.laenge,
      vertical: b.box.z1 - b.box.z0 > (xs[1] - xs[0]) * 1.5,
    }
    if (b.rohr) e.rohr = { a: P(b.rohr.a), b: P(b.rohr.b), d: b.rohr.d }
    if (b.formteil) e.bogen = { mitte: P(b.formteil.mitte), enden: (b.formteil.enden || []).map(P), d: b.formteil.d, art: b.formteil.art }
    if (b.anschluesse) e.anschluesse = b.anschluesse.map((a) => ({ p: P(a.p), d: a.d, system: a.system }))
    if (b.gruppe === 'gk' && b.teil === 'front') {
      // jeder Ausschnitt, der die Platte berührt (ein Rechteck kann über einen Plattenstoß gehen)
      const half = (a) => (a.art === 'rund' ? [a.d / 2, a.d / 2] : [a.b / 2, a.h / 2])
      e.holes = au.filter((a) => { const [hx, hz] = half(a); return a.x + hx > e.x0 + 0.5 && a.x - hx < e.x1 - 0.5 && a.z + hz > e.z0 && a.z - hz < e.z1 })
    }
    return e
  }
  const cur = jetzt.map((b) => el(b, true))
  const past = vorher.map((b) => el(b, false))
  const parts = [...past, ...cur]
  // Schritt 1: Füße der Installationselemente gestrichelt zeigen (dort bleibt die Schwelle offen)
  const kuenftig = step.nr === Math.min(...nrOf.values())
    ? alle.filter((b) => b.gruppe === 'gestell').map((b) => ({ ...el(b, false), kuenftig: true }))
    : []

  const front = { oben: [], unten: [], links: [], rechts: [] }
  const top = { oben: [], unten: [], links: [] }
  const runs = [], extra = [], marken = [], gefaelle = []
  const ax = mod.achsen || {}
  const achsen = [['WT', ax.wt], ['WC', ax.wc]].filter((a) => a[1] != null).map(([n, t]) => ({ name: n, x: F.X(t) })).sort((a, c) => a.x - c.x)

  const has = (f) => cur.some(f)
  const holzCur = cur.filter((p) => HOLZ.has(p.art))
  const W = F.W

  if (has((p) => p.rolle === 'BP')) {
    const sw = cur.filter((p) => p.rolle === 'BP')
    top.unten.push({ titel: 'Schwellenstücke', punkte: uniq([0, W, ...sw.flatMap((p) => [p.x0, p.x1])]) })
    top.links.push({ titel: 'ab Wand', punkte: uniq([0, ...sw.flatMap((p) => [p.y0, p.y1]), ...(F.tiefe != null ? [F.tiefe] : [])]) })
    if (achsen.length) {
      front.oben.push({ titel: 'Achsen', punkte: uniq([0, ...achsen.map((a) => a.x), W]) })
      runs.push({ titel: 'Achsen ab linkem Ende der Vorwand', ab: 0, punkte: achsen.map((a) => a.x), namen: achsen.map((a) => a.name) })
    }
    achsen.forEach((a) => marken.push({ x: a.x, text: a.name + '-Achse' }))
  }
  if (has((p) => p.gruppe === 'gestell')) {
    const g = cur.filter((p) => p.gruppe === 'gestell')
    front.oben.push({ titel: 'Elemente', punkte: uniq([0, W, ...g.flatMap((p) => [p.x0, p.x1])]) })
    front.rechts.push({ titel: 'Elementhöhe', punkte: uniq([0, ...g.map((p) => p.z1)]) })
    top.links.push({ titel: 'ab Wand', punkte: uniq([0, ...g.flatMap((p) => [p.y0, p.y1])]) })
    if (achsen.length) runs.push({ titel: 'Achsen ab linkem Ende der Vorwand', ab: 0, punkte: achsen.map((a) => a.x), namen: achsen.map((a) => a.name) })
    achsen.forEach((a) => marken.push({ x: a.x, text: a.name + '-Achse' }))
    extra.push({
      titel: 'Installationselemente', sub: 'Maße in cm',
      kopf: ['', 'Element', 'Achse ab links', 'Rückseite ab Wand', 'Höhe'],
      zeilen: g.map((p) => [p.letter, p.name, cm((p.x0 + p.x1) / 2), cm(p.y0), cm(p.z1 - p.z0)]),
    })
  }
  if (holzCur.some((p) => p.vertical)) {
    const st = holzCur.filter((p) => p.vertical)
    const xs = uniq(st.map((p) => (p.x0 + p.x1) / 2))
    const rahmen = holzCur.reduce((a, p) => [Math.min(a[0], p.x0), Math.max(a[1], p.x1)], [Infinity, -Infinity])
    runs.push({ titel: 'Ständerachsen ab linkem Ende der Vorwand', ab: rahmen[0], punkte: xs })
    front.oben.push({ titel: 'Achsabstände', punkte: xs })
    front.oben.push({ titel: 'Rahmenlänge', punkte: [rahmen[0], rahmen[1]] })
    const liegend = parts.filter((p) => HOLZ.has(p.art) && !p.vertical && p.rolle !== 'QR')
    const zs = uniq(liegend.flatMap((p) => [p.z0, p.z1]))
    if (zs.length >= 2) front.links.push({ titel: 'Höhen', punkte: zs })
  }
  if (has((p) => p.rolle === 'QR')) {
    const q = cur.filter((p) => p.rolle === 'QR')
    const xs = uniq(q.map((p) => (p.x0 + p.x1) / 2))
    top.unten.push({ titel: 'Riegelachsen', punkte: xs })
    runs.push({ titel: 'Sims-Riegel (Achsen) ab linkem Ende der Vorwand', ab: 0, punkte: xs })
    top.links.push({ titel: 'ab Wand', punkte: uniq([0, ...q.flatMap((p) => [p.y0, p.y1])]) })
    front.rechts.push({ titel: 'Höhe', punkte: uniq([0, ...q.flatMap((p) => [p.z0, p.z1])]) })
  }
  const rohre = cur.filter((p) => p.rohr)
  if (rohre.length || has((p) => p.bogen)) {
    const mitten = cur.filter((p) => p.bogen).map((p) => p.bogen.mitte)
    const nahBogen = (q) => mitten.some((m) => Math.hypot(q[0] - m[0], q[1] - m[1], q[2] - m[2]) < 120)
    const pts = [...mitten, ...cur.filter((p) => p.rohr).flatMap((p) => [p.rohr.a, p.rohr.b]).filter((q) => !nahBogen(q))]
    const waag = (p) => Math.abs(p.rohr.b[2] - p.rohr.a[2]) < 0.1 * Math.abs(p.rohr.b[0] - p.rohr.a[0])
    front.oben.push({ titel: 'Rohrpunkte', punkte: uniq([0, ...pts.map((q) => q[0]).filter((x) => x >= -1 && x <= W + 1), W], 3) })
    front.rechts.push({ titel: 'Höhen (Rohrachse)', kote: true, punkte: uniq([0, ...pts.map((q) => q[2])], 3) })
    top.links.push({ titel: 'Rohrachse ab Wand', kote: true, punkte: uniq([0, ...pts.map((q) => q[1])], 3) })
    for (const p of rohre.filter(waag)) {
      const run = Math.abs(p.rohr.b[0] - p.rohr.a[0]), dz = p.rohr.b[2] - p.rohr.a[2]
      if (p.rolle === 'abwasser' && run > 300 && Math.abs(dz) > 0.5) {
        // Fließrichtung: zum tieferen Ende
        const [hi, lo] = dz > 0 ? [p.rohr.b, p.rohr.a] : [p.rohr.a, p.rohr.b]
        gefaelle.push({ x0: hi[0], x1: lo[0], z: (hi[2] + lo[2]) / 2, text: `${(Math.round((Math.abs(dz) / run) * 1000) / 10).toLocaleString('de-DE')} % Gefälle` })
      }
    }
    const fmtP = (q) => `${cm(q[0])} / ${cm(q[2])}`
    extra.push({
      titel: 'Leitungen', sub: 'Punkte als „ab links / über OKFF“ in cm, Achse des Rohrs',
      kopf: ['', 'Kennz.', 'Rohr', 'Länge', 'von', 'bis'],
      zeilen: rohre.map((p) => [p.letter, p.kz, p.name, cm(p.laenge), fmtP(p.rohr.a), fmtP(p.rohr.b)]),
    })
  }
  const platten = cur.filter((p) => p.gruppe === 'gk' && p.teil === 'front')
  if (platten.length) {
    front.unten.push({ titel: 'Plattenbreiten', punkte: uniq(platten.flatMap((p) => [p.x0, p.x1])) })
    front.rechts.push({ titel: 'Plattenhöhe', punkte: uniq(platten.flatMap((p) => [p.z0, p.z1])) })
    const holes = platten.flatMap((p) => p.holes.filter((h) => h.x >= p.x0 && h.x < p.x1).map((h) => ({ h, p })))
    if (holes.length) {
      front.oben.push({ titel: 'Ausschnitte', punkte: uniq([0, ...holes.map((o) => o.h.x)]) })
      front.links.push({ titel: 'Ausschnitte (Mitte)', kote: true, punkte: uniq([0, ...holes.map((o) => o.h.z)]) })
      extra.push({
        titel: 'Ausschnitte', sub: 'Mitte des Ausschnitts in cm, „ab Platte“ = ab linker Kante und Unterkante der Platte',
        kopf: ['Nr.', 'Ausschnitt', 'Platte', 'ab links', 'über OKFF', 'ab Platte'],
        zeilen: holes.sort((a, c) => a.h.x - c.h.x).map(({ h, p }) => [
          String(h.nr), h.art === 'rund' ? `Bohrung Ø ${cm(h.d)}` : `Rechteck ${cm(h.b)} × ${cm(h.h)}`, p.kz,
          cm(h.x), cm(h.z), `${cm(h.x - p.x0)} / ${cm(h.z - p.z0)}`,
        ]),
      })
    }
  }
  // Prüfung: senkrechte Plattenstöße müssen auf Unterkonstruktion liegen (Ständer oder Seitenprofil eines Elements),
  // und kein Ausschnitt darf über einen Stoß gehen
  const warnungen = []
  if (platten.length) {
    const traeger = parts.filter((p) => (HOLZ.has(p.art) && p.vertical) || p.gruppe === 'gestell')
      .flatMap((p) => (p.gruppe === 'gestell' ? [[p.x0, p.x0 + 40], [p.x1 - 40, p.x1]] : [[p.x0, p.x1]]))
    const stoesse = uniq(platten.flatMap((p) => [p.x0, p.x1])).filter((x) => x > 1 && x < W - 1)
    for (const x of stoesse) {
      if (!traeger.some(([a, c]) => x >= a + 10 && x <= c - 10)) {
        warnungen.push(`Plattenstoß bei ${cm(x)} cm liegt auf keinem Ständer (mind. 1 cm Auflage je Platte). Im Modell prüfen.`)
      }
      for (const a of au) {
        const hx = a.art === 'rund' ? a.d / 2 : a.b / 2
        if (Math.abs(a.x - x) < hx) warnungen.push(`Ausschnitt ${a.nr} geht über den Plattenstoß bei ${cm(x)} cm.`)
      }
    }
  }
  const sims = cur.filter((p) => p.gruppe === 'gk' && p.teil === 'sims')
  if (sims.length) top.oben.push({ titel: 'Sims-Platten', punkte: uniq(sims.flatMap((p) => [p.x0, p.x1])) })
  if (has((p) => p.gruppe === 'keramik')) {
    const k = cur.filter((p) => p.gruppe === 'keramik')
    front.rechts.push({ titel: 'Oberkanten', punkte: uniq([0, ...k.map((p) => p.z1)]) })
    if (achsen.length) front.oben.push({ titel: 'Achsen', punkte: uniq([0, ...achsen.map((a) => a.x), W]) })
    achsen.forEach((a) => marken.push({ x: a.x, text: a.name + '-Achse' }))
  }

  // Zuschnittliste: gleicher Buchstabe + gleiches Maß = eine Zeile
  const zeilen = new Map()
  for (const p of cur) {
    let mass, einheit
    if (p.gruppe === 'gk') {
      mass = p.teil === 'sims' ? `${cm(p.x1 - p.x0)} × ${cm(p.y1 - p.y0)}` : `${cm(p.x1 - p.x0)} × ${cm(p.z1 - p.z0)}`
      einheit = p.teil === 'sims' ? 'L × T' : 'B × H'
    } else if (HOLZ.has(p.art) || p.rohr) { mass = cm(p.laenge); einheit = 'Länge' } else { mass = '1 Stk'; einheit = '' }
    const loch = p.holes && p.holes.length ? `${p.holes.length} ${p.holes.length === 1 ? 'Ausschnitt' : 'Ausschnitte'}` : null
    const key = [p.letter, p.name, mass, loch].join('|')
    if (!zeilen.has(key)) zeilen.set(key, { letter: p.letter, name: p.name, art: p.art, mass, einheit, aussparung: loch, stueck: 0, kz: [] })
    const z = zeilen.get(key); z.stueck += 1; z.kz.push(p.kz)
  }
  const rang = (a) => (HOLZ.has(a) ? 0 : a === 'Beplankung' ? 1 : a === 'Rohr' ? 2 : 3)
  const liste = [...zeilen.values()].sort((a, c) => rang(a.art) - rang(c.art) || a.letter.length - c.letter.length || a.letter.localeCompare(c.letter) || parseFloat(c.mass) - parseFloat(a.mass))
  liste.forEach((z) => z.kz.sort())

  // gleiche Kette nicht doppelt
  for (const ch of [front, top]) for (const k of Object.keys(ch)) {
    const seen = new Set()
    ch[k] = ch[k].filter((c) => { if (c.punkte.length < 2) return false; const key = c.punkte.map(Math.round).join(','); if (seen.has(key)) return false; seen.add(key); return true })
  }

  // Umgebung: Nachbarwände (aus module.umgebung, t/d) für die Draufsicht und die Ansicht
  const umgebung = ((mod.umgebung || {}).waende || []).map((w) => {
    const xs = [F.X(w.a[0]), F.X(w.b[0])], ys = [F.Y(w.a[1]), F.Y(w.b[1])]
    const quer = Math.abs(w.a[0] - w.b[0]) < Math.abs(w.a[1] - w.b[1]) // senkrecht zur Rohwand
    const hd = (w.dicke || 0) / 2
    return quer
      ? { x0: Math.min(...xs) - hd, x1: Math.max(...xs) + hd, y0: Math.min(...ys), y1: Math.max(...ys), hoehe: w.hoehe || 2500 }
      : { x0: Math.min(...xs), x1: Math.max(...xs), y0: Math.min(...ys) - hd, y1: Math.max(...ys) + hd, hoehe: w.hoehe || 2500 }
  })

  return {
    typ: 'vorwand',
    step: { id: step.id, nr: step.nr, titel: step.titel, modul: step.modul },
    ansicht: 'raum',
    ansichtText: 'vom Raum aus gesehen',
    breite: W, hoehe: F.H, tiefe: F.tiefe,
    parts, kuenftig, front, top, runs, extra, marken, gefaelle, umgebung, liste, warnungen,
    leer: jetzt.length === 0,
  }
}

/* ── SVG ───────────────────────────────────────────────────────────────── */

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
const C = {
  papier: '#fbf7f1', linie: '#2c1a0e', grau: '#b7aa98', grauF: '#e9e1d5', holz: '#d9a35f', holzL: '#8a5a24',
  gk: '#eeece6', gkL: '#6f6a62', gestell: '#b9cadb', gestellL: '#4b6a8a', keramik: '#ffffff', akzent: '#c4832a', mass: '#2c1a0e',
  wand: '#d8d2c8', abwasser: '#7d8790', kalt: '#2f6fb8', warm: '#c0392b', achse: '#4b7aa8',
}
const rohrFarbe = (rolle) => C[rolle] || C.abwasser
const f1 = (v) => Math.round(v * 10) / 10

export function vorwandSvg(plan) {
  const FS = 16, ROW = 34
  const all = [...plan.parts, ...plan.kuenftig]
  // Ausdehnung der Ansichten (mm)
  const ext = (vals, lo, hi) => [Math.min(lo, ...vals), Math.max(hi, ...vals)]
  const xsAll = all.flatMap((p) => [p.x0, p.x1])
  const [X0, X1] = ext([...xsAll, ...plan.umgebung.map((u) => u.x0).filter((x) => x > -400)], 0, plan.breite)
  const xLo = Math.max(X0, -260) - 40, xHi = X1 + 40
  const [Z0, Z1] = ext(all.flatMap((p) => [p.z0, p.z1]), -40, plan.hoehe + 40)
  const zLo = Z0 - 30, zHi = Z1 + 30
  const [Y0, Y1] = ext(all.flatMap((p) => [p.y0, p.y1]), 0, (plan.tiefe || 250))
  const yLo = -90, yHi = Y1 + 40

  const s = 1300 / (xHi - xLo)
  const nOF = plan.front.oben.length + (plan.runs.length ? 1 : 0), nUF = plan.front.unten.length
  const nOT = plan.top.oben.length, nUT = plan.top.unten.length
  const nL = Math.max(plan.front.links.length, plan.top.links.length), nR = plan.front.rechts.length
  const runH = plan.runs.length ? 70 : 0
  const ml = Math.max(60 + nL * (ROW + 40), 150), mr = 60 + nR * (ROW + 40)
  const titleH = 34
  const fTop = titleH + 30 + plan.front.oben.length * ROW + runH + (plan.marken.length ? 24 : 0)
  const fH = (zHi - zLo) * s
  const tTop = fTop + fH + 30 + nUF * ROW + 40 + nOT * ROW + 30
  const tH = (yHi - yLo) * s
  const VW = Math.round(ml + (xHi - xLo) * s + mr)
  const VH = Math.round(tTop + tH + 30 + nUT * ROW + 40)
  const px = (x) => ml + (x - xLo) * s
  const pyF = (z) => fTop + (zHi - z) * s
  const pyT = (y) => tTop + (y - yLo) * s
  const o = []
  o.push(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${VW} ${VH}" width="${VW}" height="${VH}" font-family="Archivo, 'Helvetica Neue', Arial, sans-serif">`)
  o.push(`<defs><pattern id="sch" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><line x1="0" y1="0" x2="0" y2="8" stroke="${C.grau}" stroke-width="1.2"/></pattern></defs>`)
  o.push(`<rect width="${VW}" height="${VH}" fill="${C.papier}"/>`)

  const label = (x, y, t) => o.push(`<text x="${f1(x)}" y="${f1(y)}" font-size="15" font-weight="700" fill="${C.mass}">${esc(t)}</text>`)
  label(ml, fTop - (plan.front.oben.length * ROW + runH + (plan.marken.length ? 24 : 0)) - 22, `Ansicht ${plan.ansichtText}`)
  label(ml, tTop - nOT * ROW - 22, 'Draufsicht (Wand oben, Raum unten)')

  /* Ansicht: Nachbarwände, Boden (OKFF) */
  for (const u of plan.umgebung) {
    const x0 = Math.max(u.x0, xLo), x1 = Math.min(u.x1, xHi)
    if (x1 - x0 < plan.breite * 0.5 && x1 > x0) {
      o.push(`<rect x="${f1(px(x0))}" y="${f1(pyF(zHi))}" width="${f1((x1 - x0) * s)}" height="${f1((zHi - 0) * s)}" fill="url(#sch)" stroke="${C.grau}"/>`)
    }
  }
  o.push(`<line x1="${f1(px(xLo))}" y1="${f1(pyF(0))}" x2="${f1(px(xHi))}" y2="${f1(pyF(0))}" stroke="${C.linie}" stroke-width="1.4"/>`)
  o.push(`<text x="${f1(px(xLo) + 4)}" y="${f1(pyF(0) + 14)}" font-size="12" fill="${C.mass}">OKFF ±0</text>`)

  /* Bauteile in der Ansicht: zuerst Vergangenes (hinten nach vorne), dann Aktuelles */
  const tiefe = (p) => (p.y0 + p.y1) / 2
  const ordered = [...plan.parts.filter((p) => !p.cur).sort((a, c) => tiefe(a) - tiefe(c)), ...plan.parts.filter((p) => p.cur).sort((a, c) => tiefe(a) - tiefe(c))]
  const drawFront = (p) => {
    if (p.rohr) return pipe(p, p.rohr.a, p.rohr.b, (q) => px(q[0]), (q) => pyF(q[2]))
    if (p.bogen) return bend(p, (q) => px(q[0]), (q) => pyF(q[2]))
    if (p.gruppe === 'gk' && p.teil === 'sims') return rect(p, p.x0, p.x1, pyF(p.z1), pyF(p.z0))
    rect(p, p.x0, p.x1, pyF(p.z1), pyF(p.z0), p.holes)
    if (p.cur && p.anschluesse) for (const a of p.anschluesse) {
      o.push(`<circle cx="${f1(px(a.p[0]))}" cy="${f1(pyF(a.p[2]))}" r="${f1(Math.max(2.5, (a.d * s) / 2))}" fill="#fff" stroke="${rohrFarbe(a.system)}" stroke-width="1.5"/>`)
    }
  }
  ordered.forEach(drawFront)
  // Gefälle
  for (const g of plan.gefaelle) {
    const xm = px((g.x0 + g.x1) / 2), y = pyF(g.z) - 14, dir = g.x1 > g.x0 ? 1 : -1
    o.push(`<text x="${f1(xm)}" y="${f1(y)}" font-size="13" font-weight="700" fill="${C.abwasser}" text-anchor="middle">${esc(g.text)} ${dir > 0 ? '→' : '←'}</text>`)
  }
  // Achsen (gestrichelt, über die ganze Ansicht)
  for (const m of plan.marken) {
    const x = px(m.x)
    o.push(`<line x1="${f1(x)}" y1="${f1(pyF(zHi) - 8)}" x2="${f1(x)}" y2="${f1(pyT(yHi))}" stroke="${C.achse}" stroke-width="1" stroke-dasharray="8 4 2 4"/>`)
    o.push(`<text x="${f1(x)}" y="${f1(pyF(zHi) - 12)}" font-size="12" font-weight="700" fill="${C.achse}" text-anchor="middle">${esc(m.text)}</text>`)
  }

  /* Draufsicht: Rohwand, Nachbarwände */
  o.push(`<rect x="${f1(px(xLo))}" y="${f1(pyT(yLo))}" width="${f1((xHi - xLo) * s)}" height="${f1((0 - yLo) * s)}" fill="url(#sch)" stroke="none"/>`)
  o.push(`<line x1="${f1(px(xLo))}" y1="${f1(pyT(0))}" x2="${f1(px(xHi))}" y2="${f1(pyT(0))}" stroke="${C.linie}" stroke-width="1.4"/>`)
  o.push(`<text x="${f1(px(xHi) - 4)}" y="${f1(pyT(yLo) + 14)}" font-size="12" fill="${C.mass}" text-anchor="end">Rohwand (Raumseite)</text>`)
  for (const u of plan.umgebung) {
    const x0 = Math.max(u.x0, xLo), x1 = Math.min(u.x1, xHi), y0 = Math.max(u.y0, yLo), y1 = Math.min(u.y1, yHi)
    if (x1 > x0 && y1 > y0) o.push(`<rect x="${f1(px(x0))}" y="${f1(pyT(y0))}" width="${f1((x1 - x0) * s)}" height="${f1((y1 - y0) * s)}" fill="url(#sch)" stroke="${C.linie}" stroke-width="1"/>`)
  }
  for (const p of plan.kuenftig) {
    o.push(`<rect x="${f1(px(p.x0))}" y="${f1(pyT(p.y0))}" width="${f1((p.x1 - p.x0) * s)}" height="${f1((p.y1 - p.y0) * s)}" fill="none" stroke="${C.gestellL}" stroke-width="1" stroke-dasharray="5 4"/>`)
    o.push(`<text x="${f1(px((p.x0 + p.x1) / 2))}" y="${f1(pyT(p.y1) + 14)}" font-size="11" fill="${C.gestellL}" text-anchor="middle">${esc(p.rolle)} (Schritt 2)</text>`)
  }
  // Draufsicht: von unten nach oben zeichnen (Sims liegt oben, nur halbtransparent)
  const hoch = (p) => p.z1
  const orderedT = [...plan.parts.filter((p) => !p.cur).sort((a, c) => hoch(a) - hoch(c)), ...plan.parts.filter((p) => p.cur).sort((a, c) => hoch(a) - hoch(c))]
  for (const p of orderedT) {
    if (p.rohr) { pipe(p, p.rohr.a, p.rohr.b, (q) => px(q[0]), (q) => pyT(q[1])); continue }
    if (p.bogen) { bend(p, (q) => px(q[0]), (q) => pyT(q[1])); continue }
    if (p.gruppe === 'gk' && p.teil === 'sims' && !p.cur) continue // verdeckt sonst alles darunter
    rect(p, p.x0, p.x1, pyT(p.y0), pyT(p.y1), null, p.gruppe === 'gk' && p.teil === 'sims' ? 0.35 : null)
  }

  /* Buchstaben und Kennzeichen der aktuellen Teile (Ansicht) */
  const badges = []
  for (const p of plan.parts.filter((q) => q.cur)) {
    let x, y
    if (p.rohr) { x = px((p.rohr.a[0] + p.rohr.b[0]) / 2); y = pyF((p.rohr.a[2] + p.rohr.b[2]) / 2) }
    else if (p.bogen) { x = px(p.bogen.mitte[0]); y = pyF(p.bogen.mitte[2]) }
    else { x = px((p.x0 + p.x1) / 2); y = pyF((p.z0 + p.z1) / 2) }
    if (p.gruppe === 'gk' && p.teil === 'sims') y = pyF(p.z1) - 12
    badges.push({ x, y, p })
  }
  // Buchstaben nicht übereinander: je Buchstabe nur an Stellen mit Abstand
  const placed = []
  for (const b of badges) {
    if (placed.some((q) => q.letter === b.p.letter && Math.hypot(q.x - b.x, q.y - b.y) < 26)) continue
    placed.push({ x: b.x, y: b.y, letter: b.p.letter })
    o.push(badge(b.x, b.y, b.p.letter, 10))
    const w = (b.p.x1 - b.p.x0) * s
    if (b.p.vertical && w >= 9) o.push(`<text x="${f1(b.x)}" y="${f1(b.y + 46)}" font-size="${Math.min(11, w - 2)}" fill="${C.linie}" text-anchor="middle" dominant-baseline="central" transform="rotate(-90 ${f1(b.x)} ${f1(b.y + 46)})">${esc(b.p.kz)}</text>`)
    else if (!b.p.vertical && w > 70) o.push(`<text x="${f1(b.x)}" y="${f1(b.y + 22)}" font-size="11" fill="${C.linie}" text-anchor="middle">${esc(b.p.kz)}</text>`)
  }
  // Ausschnitte nummerieren
  const nummern = new Set()
  for (const p of plan.parts.filter((q) => q.cur && q.holes && q.holes.length)) {
    for (const h of p.holes) if (!nummern.has(h.nr) && nummern.add(h.nr)) o.push(`<text x="${f1(px(h.x) + 8)}" y="${f1(pyF(h.z) - 8)}" font-size="11" font-weight="700" fill="${C.akzent}">${h.nr}</text>`)
  }

  /* Maßketten */
  const hChain = (punkte, y, titel, extend) => {
    if (punkte.length < 2) return
    const xs = punkte.map(px)
    o.push(`<line x1="${f1(xs[0] - 6)}" y1="${f1(y)}" x2="${f1(xs[xs.length - 1] + 6)}" y2="${f1(y)}" stroke="${C.mass}" stroke-width="1"/>`)
    for (const x of xs) o.push(tick(x, y))
    for (const x of xs) o.push(`<line x1="${f1(x)}" y1="${f1(y + (extend > y ? 6 : -6))}" x2="${f1(x)}" y2="${f1(extend)}" stroke="${C.mass}" stroke-width="0.5" stroke-opacity="0.4"/>`)
    let lastEnd = -Infinity, alt = 0
    for (let i = 0; i < xs.length - 1; i++) {
      const t = cm(punkte[i + 1] - punkte[i]), tw = t.length * FS * 0.56
      const cx = (xs[i] + xs[i + 1]) / 2
      const eng = xs[i + 1] - xs[i] < tw + 4 || cx - tw / 2 < lastEnd + 3
      alt = eng ? alt + 1 : 0
      const ty = eng && alt % 2 ? y + FS + 2 : y - 5
      o.push(`<text x="${f1(cx)}" y="${f1(ty)}" font-size="${FS}" fill="${C.mass}" text-anchor="middle">${t}</text>`)
      if (!eng || !(alt % 2)) lastEnd = cx + tw / 2
    }
    o.push(`<text x="${f1(xs[0] - 8)}" y="${f1(y + 4)}" font-size="12" fill="${C.mass}" fill-opacity="0.65" text-anchor="end">${esc(titel)}</text>`)
  }
  const vChain = (punkte, x, py, extend, links, kote) => {
    if (punkte.length < 2) return
    const ys = punkte.map(py)
    const yA = Math.min(...ys), yB = Math.max(...ys)
    o.push(`<line x1="${f1(x)}" y1="${f1(yA - 6)}" x2="${f1(x)}" y2="${f1(yB + 6)}" stroke="${C.mass}" stroke-width="1"/>`)
    for (const y of ys) o.push(tick(x, y))
    for (const y of ys) o.push(`<line x1="${f1(links ? x + 6 : x - 6)}" y1="${f1(y)}" x2="${f1(extend)}" y2="${f1(y)}" stroke="${C.mass}" stroke-width="0.5" stroke-opacity="0.4"/>`)
    const order = punkte.map((v, i) => [ys[i], v]).sort((a, c) => a[0] - c[0])
    if (kote) { // Höhenkoten: absoluter Wert an jedem Punkt
      const pos = spread(order.map((q) => q[0]), 15)
      order.forEach((q, i) => {
        const tx = links ? x - 12 : x + 12
        const t = q[1] === 0 ? '±0' : (q[1] > 0 ? '+' : '−') + cm(Math.abs(q[1]))
        o.push(`<path d="M${f1(x)} ${f1(q[0])}L${f1(tx + (links ? 3 : -3))} ${f1(pos[i])}" stroke="${C.mass}" stroke-width="0.6" fill="none"/>`)
        o.push(`<text x="${f1(tx)}" y="${f1(pos[i])}" font-size="13" fill="${C.mass}" text-anchor="${links ? 'end' : 'start'}" dominant-baseline="central">${t}</text>`)
      })
      return
    }
    const segs = order.slice(1).map((q, i) => ({ y: (order[i][0] + q[0]) / 2, h: q[0] - order[i][0], t: cm(Math.abs(q[1] - order[i][1])) }))
    if (segs.every((g) => g.h >= g.t.length * FS * 0.56 + 6)) {
      for (const g of segs) {
        const tx = x - 5
        o.push(`<text x="${f1(tx)}" y="${f1(g.y)}" font-size="${FS}" fill="${C.mass}" text-anchor="middle" transform="rotate(-90 ${f1(tx)} ${f1(g.y)})">${g.t}</text>`)
      }
    } else {
      // eng: Zahlen waagrecht neben die Kette, mit Hinweislinie, gleichmäßig verteilt
      const pos = spread(segs.map((g) => g.y), 15)
      segs.forEach((g, i) => {
        const tx = links ? x - 12 : x + 12
        o.push(`<path d="M${f1(x)} ${f1(g.y)}L${f1(tx + (links ? 3 : -3))} ${f1(pos[i])}" stroke="${C.mass}" stroke-width="0.6" fill="none"/>`)
        o.push(`<text x="${f1(tx)}" y="${f1(pos[i])}" font-size="13" fill="${C.mass}" text-anchor="${links ? 'end' : 'start'}" dominant-baseline="central">${g.t}</text>`)
      })
    }
  }
  const fT = pyF(zHi), fB = pyF(zLo), tT = pyT(yLo), tB = pyT(yHi)
  const yRow = fTop - 24 - (plan.marken.length ? 24 : 0)
  plan.front.oben.forEach((c, i) => hChain(c.punkte, yRow - i * ROW, c.titel, fT))
  if (plan.runs.length) {
    const r = plan.runs[0]
    const yb = yRow - plan.front.oben.length * ROW + 8
    const xs = r.punkte.map(px), pos = spread(xs, FS + 2)
    o.push(`<text x="${f1(px(r.ab) - 8)}" y="${f1(yb - 4)}" font-size="12" fill="${C.mass}" fill-opacity="0.65" text-anchor="end">Anriss ab links</text>`)
    o.push(`<circle cx="${f1(px(r.ab))}" cy="${f1(yb)}" r="3" fill="none" stroke="${C.mass}"/>`)
    xs.forEach((x, i) => {
      const t = cm(r.punkte[i] - r.ab) + (r.namen ? ' ' + r.namen[i] : '')
      o.push(`<path d="M${f1(x)} ${f1(yb)} L${f1(pos[i])} ${f1(yb - 10)}" stroke="${C.mass}" stroke-width="0.6" fill="none"/>`)
      o.push(`<text x="${f1(pos[i])}" y="${f1(yb - 13)}" font-size="${FS - 1}" fill="${C.akzent}" font-weight="700" text-anchor="start" dominant-baseline="central" transform="rotate(-90 ${f1(pos[i])} ${f1(yb - 13)})">${esc(t)}</text>`)
    })
  }
  plan.front.unten.forEach((c, i) => hChain(c.punkte, fB + 28 + i * ROW, c.titel, fB))
  plan.front.links.forEach((c, i) => vChain(c.punkte, ml - 30 - i * (ROW + 40), pyF, px(xLo), true, c.kote))
  plan.front.rechts.forEach((c, i) => vChain(c.punkte, px(xHi) + 26 + i * (ROW + 40), pyF, px(xHi), false, c.kote))
  plan.top.oben.forEach((c, i) => hChain(c.punkte, tT - 14 - i * ROW, c.titel, tT))
  plan.top.unten.forEach((c, i) => hChain(c.punkte, tB + 28 + i * ROW, c.titel, tB))
  plan.top.links.forEach((c, i) => vChain(c.punkte, ml - 30 - i * (ROW + 40), pyT, px(xLo), true, c.kote))

  o.push(`<text x="${f1(ml)}" y="${VH - 12}" font-size="14" fill="${C.mass}" fill-opacity="0.75">Maße in cm · Höhen ab OKFF · aus dem Revit-Modell · grau = schon eingebaut</text>`)
  o.push('</svg>')
  return o.join('')

  function rect(p, x0, x1, yA, yB, holes, opOverride) {
    if (p.gruppe === 'gestell' || p.gruppe === 'keramik') {
      const fill = !p.cur ? C.grauF : p.gruppe === 'gestell' ? C.gestell : C.keramik
      const st = p.cur ? (p.gruppe === 'gestell' ? C.gestellL : C.linie) : C.grau
      o.push(`<rect x="${f1(px(x0))}" y="${f1(Math.min(yA, yB))}" width="${f1((x1 - x0) * s)}" height="${f1(Math.abs(yB - yA))}" rx="${p.gruppe === 'keramik' ? 8 : 0}" fill="${fill}" fill-opacity="${opOverride ?? (p.cur ? 0.85 : 0.6)}" stroke="${st}" stroke-width="${p.cur ? 1.4 : 0.8}"/>`)
      return
    }
    const gk = p.gruppe === 'gk'
    const fill = !p.cur ? C.grauF : gk ? C.gk : C.holz
    const st = p.cur ? (gk ? C.gkL : C.holzL) : C.grau
    const op = opOverride ?? (gk ? (p.cur ? 0.8 : 0.45) : p.cur ? 1 : 0.9)
    const X = px(x0), Y = Math.min(yA, yB), w = (x1 - x0) * s, h = Math.abs(yB - yA)
    let d = `M${f1(X)} ${f1(Y)}h${f1(w)}v${f1(h)}h${f1(-w)}z`
    for (const hl of holes || []) {
      const cx = px(hl.x), cy = pyF(hl.z)
      if (hl.art === 'rund') { const r = (hl.d * s) / 2; d += `M${f1(cx - r)} ${f1(cy)}a${f1(r)} ${f1(r)} 0 1 0 ${f1(2 * r)} 0a${f1(r)} ${f1(r)} 0 1 0 ${f1(-2 * r)} 0z` }
      else {
        const xa = Math.max(px(hl.x - hl.b / 2), X), xb = Math.min(px(hl.x + hl.b / 2), X + w), bh = hl.h * s
        if (xb > xa) d += `M${f1(xa)} ${f1(cy - bh / 2)}v${f1(bh)}h${f1(xb - xa)}v${f1(-bh)}z`
      }
    }
    o.push(`<path d="${d}" fill="${fill}" fill-opacity="${op}" fill-rule="evenodd" stroke="${st}" stroke-width="${p.cur ? 1.3 : 0.8}"/>`)
  }
  function pipe(p, a, b, X, Y) {
    const col = p.cur ? rohrFarbe(p.rolle) : C.grau
    const w = Math.max(2, p.rohr.d * s)
    o.push(`<line x1="${f1(X(a))}" y1="${f1(Y(a))}" x2="${f1(X(b))}" y2="${f1(Y(b))}" stroke="${col}" stroke-width="${f1(w)}" stroke-opacity="${p.cur ? 0.9 : 0.6}" stroke-linecap="butt"/>`)
    if (p.cur) o.push(`<line x1="${f1(X(a))}" y1="${f1(Y(a))}" x2="${f1(X(b))}" y2="${f1(Y(b))}" stroke="#fff" stroke-width="0.8" stroke-dasharray="10 3 2 3" stroke-opacity="0.8"/>`)
  }
  function bend(p, X, Y) {
    const col = p.cur ? rohrFarbe(p.rolle) : C.grau
    const w = Math.max(2, p.bogen.d * s), m = p.bogen.mitte, e = p.bogen.enden
    let d
    if (e.length === 2) d = `M${f1(X(e[0]))} ${f1(Y(e[0]))}Q${f1(X(m))} ${f1(Y(m))} ${f1(X(e[1]))} ${f1(Y(e[1]))}`
    else d = e.map((q) => `M${f1(X(m))} ${f1(Y(m))}L${f1(X(q))} ${f1(Y(q))}`).join('')
    o.push(`<path d="${d}" fill="none" stroke="${col}" stroke-width="${f1(w)}" stroke-opacity="${p.cur ? 0.95 : 0.6}"/>`)
  }
  function tick(x, y) {
    return `<path d="M${f1(x - 4)} ${f1(y + 4)}L${f1(x + 4)} ${f1(y - 4)}" stroke="${C.mass}" stroke-width="1.6"/>`
  }
  function badge(x, y, letter, r = 10) {
    if (!letter) return ''
    const rr = letter.length > 1 ? r * 1.25 : r
    return `<circle cx="${f1(x)}" cy="${f1(y)}" r="${f1(rr)}" fill="${C.akzent}" stroke="#fff" stroke-width="1.2"/>` +
      `<text x="${f1(x)}" y="${f1(y + 0.5)}" font-size="${f1(r * 1.1)}" font-weight="700" fill="#fff" text-anchor="middle" dominant-baseline="central">${esc(letter)}</text>`
  }
}

function spread(xs, gap) {
  const pos = xs.slice()
  for (let it = 0; it < 50; it++) {
    let moved = false
    for (let i = 1; i < pos.length; i++) {
      const d = pos[i] - pos[i - 1]
      if (d < gap) { const k = (gap - d) / 2; pos[i - 1] -= k; pos[i] += k; moved = true }
    }
    if (!moved) break
  }
  return pos
}

export { r1 }
