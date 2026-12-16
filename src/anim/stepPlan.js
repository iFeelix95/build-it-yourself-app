/**
 * Maßzeichnung eines Anleitungsschritts (Wandansicht mit Maßketten) aus dem Revit-Export.
 *
 * Alles kommt aus `biy-export.json`: Lage und Größe jedes Bauteils, Öffnungen, Anschlüsse.
 * Nichts wird geschätzt: Maße sind Abstände zwischen Bauteilkanten bzw. -achsen im Modell.
 *
 * Ohne Revit-API und ohne Browser nutzbar (scripts/test-step-plan.mjs):
 *   buildStepPlan(exp, stepId)  → Daten (Bauteile in Ansicht, Maßketten, Zuschnittliste, Anrissmaße)
 *   planSvg(plan)               → SVG als Text
 *
 * Ansicht: von außen, wie die Kennzeichen gezählt werden (Regel Felix 14.12.: von außen links → rechts).
 * Nur Schritte, die ausschließlich innen beplanken, werden von innen gezeigt.
 */

const HOLZ = new Set(['Ständer', 'Schwelle/Rähm', 'Sturz/Riegel'])
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]

/** mm → „12,5“ (cm, höchstens eine Nachkommastelle) */
export const cm = (mm) => (Math.round(mm) / 10).toLocaleString('de-DE', { maximumFractionDigits: 1 })

/** Wandachse aus module[] (wie wallGeometry in biyExport.js, ohne Ableitung aus Bauteilen) */
function axisGeometry(exp, modul) {
  const m = exp.module.find((x) => x.id === modul)
  if (!m || !m.achse || !m.achse.start || !m.achse.ende) return null
  const s = m.achse.start, e = m.achse.ende
  const len = Math.hypot(e[0] - s[0], e[1] - s[1]) || 1
  const dir = [(e[0] - s[0]) / len, (e[1] - s[1]) / len, 0]
  return { start: s, dir, out: m.aussen || [dir[1], -dir[0], 0], laenge: m.laenge || len, hoehe: m.hoehe || 2500 }
}

/** Punkt eines Bauteils (lokal a, c, d entlang x, y, z) in Projektkoordinaten */
const pt = (b, a, c, d) => [0, 1, 2].map((i) => b.lage.ursprung[i] + b.lage.x[i] * a + b.lage.y[i] * c + b.lage.z[i] * d)

/**
 * @param {object} exp      Export (biy-export/1)
 * @param {string} stepId   z. B. "W1.01"
 * @param {{ geometry?: (exp, modul) => object }} [opt]  Wandachse (Standard: aus module[].achse)
 * @returns {object|null}   null, wenn der Schritt zu keiner Wand mit Geometrie gehört
 */
export function buildStepPlan(exp, stepId, opt = {}) {
  const step = exp.schritte.find((s) => s.id === stepId)
  if (!step) return null
  const mod = exp.module.find((m) => m.id === step.modul)
  if (!mod || (mod.typ && mod.typ !== 'wand')) return null
  const geo = (opt.geometry || axisGeometry)(exp, step.modul)
  if (!geo) return null

  const alle = exp.bauteile.filter((b) => b.modul === step.modul && b.lage && b.schritt)
  if (!alle.length) return null
  const nrOf = new Map(exp.schritte.filter((s) => s.modul === step.modul).map((s) => [s.id, s.nr]))
  const jetzt = alle.filter((b) => b.schritt === stepId)
  const vorher = alle.filter((b) => (nrOf.get(b.schritt) ?? Infinity) < step.nr)

  // Bauteil → Quader in Wandkoordinaten: u entlang Achse, z Höhe über Achs-Fußpunkt, w Richtung außen (mm)
  const toW = (p) => { const d = [p[0] - geo.start[0], p[1] - geo.start[1], p[2] - geo.start[2]]; return { u: dot(d, geo.dir), z: d[2], w: dot(d, geo.out) } }
  const box = (b) => {
    let u0 = Infinity, u1 = -Infinity, z0 = Infinity, z1 = -Infinity, w0 = Infinity, w1 = -Infinity
    for (const a of [0, b.laenge]) for (const c of [0, b.b]) for (const d of [0, b.h]) {
      const q = toW(pt(b, a, c, d))
      u0 = Math.min(u0, q.u); u1 = Math.max(u1, q.u); z0 = Math.min(z0, q.z); z1 = Math.max(z1, q.z); w0 = Math.min(w0, q.w); w1 = Math.max(w1, q.w)
    }
    return { u0, u1, z0, z1, w0, w1 }
  }
  const boxes = new Map(alle.map((b) => [b.id, box(b)]))

  // Rahmenkern (für „innen/außen“) und Ausdehnung der ganzen Wand
  const holz = alle.filter((b) => HOLZ.has(b.bauteilart))
  const kern = holz.length ? holz.map((b) => boxes.get(b.id)).reduce((a, q) => [Math.min(a[0], q.w0), Math.max(a[1], q.w1)], [Infinity, -Infinity]) : [-80, 80]
  const innenPlatte = (b) => b.bauteilart === 'Beplankung' && boxes.get(b.id).w1 <= kern[0] + 1
  const vonInnen = jetzt.length > 0 && jetzt.every((b) => b.bauteilart === 'Beplankung' || b.bauteilart === 'Verbindungsmittel') && jetzt.some(innenPlatte) && !jetzt.some((b) => b.bauteilart === 'Beplankung' && !innenPlatte(b))
  let U0 = Infinity, U1 = -Infinity, Z0 = Infinity, Z1 = -Infinity
  for (const q of boxes.values()) { U0 = Math.min(U0, q.u0); U1 = Math.max(U1, q.u1); Z0 = Math.min(Z0, q.z0); Z1 = Math.max(Z1, q.z1) }

  // Ansicht: x nach rechts, 0 = linker Rand der Wand (von außen gesehen ist das das Achsende)
  const X = vonInnen ? (u) => u - U0 : (u) => U1 - u
  const span = (q) => { const a = X(q.u0), c = X(q.u1); return [Math.min(a, c), Math.max(a, c)] }
  const kurz = (id) => id.replace(/^[^-]+-/, '')

  const teil = (b, cur) => {
    const q = boxes.get(b.id), [x0, x1] = span(q)
    const holes = (b.aussparungen || []).map((a) => {
      const p0 = toW(pt(b, a.u0, a.v0, 0)), p1 = toW(pt(b, a.u1, a.v1, 0))
      const xs = [X(p0.u), X(p1.u)].sort((m, n) => m - n), zs = [p0.z, p1.z].sort((m, n) => m - n)
      return { x0: xs[0], x1: xs[1], z0: zs[0], z1: zs[1] }
    })
    return {
      id: b.id, kz: kurz(b.id), cur, letter: b.buchstabe || '', name: b.name || b.rolle_name || b.bauteilart, art: b.bauteilart,
      rolle: b.rolle, material: b.material, laenge: b.laenge, b: b.b, h: b.h,
      x0, x1, z0: q.z0, z1: q.z1, w: (q.w0 + q.w1) / 2, holes,
      screw: b.bauteilart === 'Verbindungsmittel', vertical: q.z1 - q.z0 > (x1 - x0) * 1.5,
    }
  }
  // von hinten nach vorne zeichnen (vom Betrachter aus)
  const tiefe = (p) => (vonInnen ? -p.w : p.w)
  const parts = [...vorher.map((b) => teil(b, false)), ...jetzt.map((b) => teil(b, true))]
    .sort((a, c) => (a.cur - c.cur) || (a.screw - c.screw) || tiefe(a) - tiefe(c))
  const cur = parts.filter((p) => p.cur)

  const chains = { oben: [], unten: [], links: [], rechts: [] }
  const runs = []
  const uniq = (xs, tol = 0.6) => xs.sort((a, c) => a - c).filter((x, i, arr) => !i || x - arr[i - 1] > tol)
  const W = X(U0) > X(U1) ? X(U0) : X(U1) // Breite der Ansicht

  const curHolz = cur.filter((p) => HOLZ.has(p.art))
  const curPlatten = cur.filter((p) => p.art === 'Beplankung')
  const sichtHolz = parts.filter((p) => HOLZ.has(p.art))
  // Bezugskanten = Außenkanten des Holzrahmens (Platten stehen an Ecken über)
  const R = sichtHolz.length ? sichtHolz.reduce((a, p) => [Math.min(a[0], p.x0), Math.max(a[1], p.x1)], [Infinity, -Infinity]) : [0, W]

  if (curHolz.some((p) => p.vertical)) {
    // Ständerachsen: Anrissmaße ab linkem Rand des Rahmens und Achsabstände
    const st = curHolz.filter((p) => p.vertical)
    const rahmen = curHolz.reduce((a, p) => [Math.min(a[0], p.x0), Math.max(a[1], p.x1)], [Infinity, -Infinity])
    const achsen = uniq(st.map((p) => (p.x0 + p.x1) / 2))
    runs.push({ titel: 'Ständerachsen ab linker Außenkante', ab: rahmen[0], punkte: achsen })
    chains.oben.push({ titel: 'Achsabstände', punkte: achsen })
    chains.oben.push({ titel: 'Rahmenlänge', punkte: [rahmen[0], rahmen[1]] })
  }
  if (curHolz.some((p) => !p.vertical)) {
    // Höhen: Kanten der liegenden Hölzer (Schwellen, Rähm) links
    const liegend = sichtHolz.filter((p) => !p.vertical && (p.art === 'Schwelle/Rähm'))
    const zs = uniq(liegend.flatMap((p) => [p.z0, p.z1]))
    if (zs.length >= 2) {
      chains.links.push({ titel: 'Höhen', punkte: zs })
      if (zs.length > 2) chains.links.push({ titel: 'Gesamthöhe', punkte: [zs[0], zs[zs.length - 1]] })
    }
    // liegende Teile dieses Schritts, die nicht über die ganze Länge gehen (z. B. Schwelle mit Türlücke)
    const kurzeLiegende = curHolz.filter((p) => !p.vertical && p.art === 'Schwelle/Rähm')
    if (kurzeLiegende.length > 1 || (kurzeLiegende.length && kurzeLiegende[0].x1 - kurzeLiegende[0].x0 < W - 2)) {
      const z = Math.min(...kurzeLiegende.map((p) => p.z0))
      const unten = kurzeLiegende.filter((p) => p.z0 <= z + 1)
      chains.unten.push({ titel: 'Schwellenstücke', punkte: uniq([R[0], R[1], ...unten.flatMap((p) => [p.x0, p.x1])]) })
    }
  }
  if (curPlatten.length) {
    const xs = uniq(curPlatten.flatMap((p) => [p.x0, p.x1]))
    chains.unten.push({ titel: 'Plattenbreiten', punkte: xs })
    if (xs.length > 2) chains.unten.push({ titel: 'Gesamt', punkte: [xs[0], xs[xs.length - 1]] })
    const zs = uniq(curPlatten.flatMap((p) => [p.z0, p.z1]))
    // Überstand gegenüber dem Rahmen (Unterkante tragender Rahmen = unterste Kante der schon stehenden Hölzer)
    const rahmenUK = sichtHolz.filter((p) => !p.cur).reduce((m, p) => Math.min(m, p.z0), Infinity)
    const pz = isFinite(rahmenUK) ? uniq([...zs, rahmenUK]) : zs
    chains.rechts.push({ titel: 'Plattenhöhe', punkte: pz })
  }

  // Öffnungen (Revit: u entlang der Achse ab Achsanfang, Höhen ab Fußpunkt)
  const oeffnungen = (mod.oeffnungen || []).map((o) => {
    const xs = [X(o.u0), X(o.u1)].sort((a, c) => a - c)
    return { name: o.name, x0: xs[0], x1: xs[1], z0: o.zs || 0, z1: o.zh }
  }).filter((o) => o.x1 > 0 && o.x0 < W)
  if (oeffnungen.length && (curHolz.length || curPlatten.length)) {
    chains.unten.push({ titel: 'Öffnungen (Rohbau)', punkte: uniq([R[0], R[1], ...oeffnungen.flatMap((o) => [o.x0, o.x1])]) })
    const zs = uniq([0, ...oeffnungen.flatMap((o) => [o.z0, o.z1]), Z1 - Z0 + Math.min(0, Z0)].filter((z) => z >= 0))
    if (zs.length > 2) chains.rechts.push({ titel: 'Öffnungshöhen', punkte: zs })
  }

  // gleiche Kette nicht doppelt (z. B. Schwellenstücke = Öffnungen)
  for (const k of Object.keys(chains)) {
    const seen = new Set()
    chains[k] = chains[k].filter((c) => { const key = c.punkte.map((x) => Math.round(x)).join(','); if (seen.has(key)) return false; seen.add(key); return true })
  }

  // Anschlüsse: Nachbarwände an den Enden und T-Anschlüsse (aus anschluesse_text, Position ab Achsanfang)
  const marken = []
  for (const t of mod.anschluesse_text || []) {
    const w = (t.match(/\((W\d+)\)/) || [])[1]
    if (!w) continue
    if (/^Ende:/.test(t)) marken.push({ x: X(geo.laenge), wand: w, art: /T-/.test(t) ? 'T' : 'Ecke' })
    else if (/^Anfang:/.test(t)) marken.push({ x: X(0), wand: w, art: /T-/.test(t) ? 'T' : 'Ecke' })
    else {
      const m = t.match(/bei ([\d.]+) cm/)
      if (m) marken.push({ x: X(parseFloat(m[1]) * 10), wand: w, art: 'T' })
    }
  }

  // Zuschnittliste: gleiche Buchstaben + gleiches Maß + gleiche Aussparung = eine Zeile
  const zeilen = new Map()
  for (const p of cur) {
    const b = exp.bauteile.find((x) => x.id === p.id)
    const ausspar = (b.aussparungen || []).map((a) => `${cm(a.v1 - a.v0)} × ${cm(a.u1 - a.u0)}`).join(', ')
    const key = [p.letter, p.name, p.laenge, p.art === 'Beplankung' ? p.b : '', ausspar].join('|')
    if (!zeilen.has(key)) {
      zeilen.set(key, {
        letter: p.letter, name: p.name, material: p.material, art: p.art,
        mass: p.art === 'Beplankung' ? `${cm(p.b)} × ${cm(p.laenge)}` : p.art === 'Verbindungsmittel' ? `${p.b} × ${p.laenge} mm` : cm(p.laenge),
        einheit: p.art === 'Verbindungsmittel' ? '' : p.art === 'Beplankung' ? 'B × H' : 'Länge',
        aussparung: ausspar || null, stueck: 0, kz: [],
      })
    }
    const z = zeilen.get(key)
    z.stueck += b.menge || 1
    if (p.art !== 'Verbindungsmittel') z.kz.push(p.kz)
  }
  const rang = (a) => (HOLZ.has(a) ? 0 : a === 'Beplankung' ? 1 : 2)
  const liste = [...zeilen.values()].sort((a, c) => rang(a.art) - rang(c.art) || a.letter.localeCompare(c.letter) || parseFloat(c.mass) - parseFloat(a.mass))
  liste.forEach((z) => z.kz.sort())

  return {
    step: { id: step.id, nr: step.nr, titel: step.titel, modul: step.modul },
    ansicht: vonInnen ? 'innen' : 'aussen',
    breite: W, hoehe: Z1 - Z0, z0: Z0,
    parts, chains, runs, oeffnungen, marken, liste,
    leer: jetzt.length === 0,
  }
}

/* ── SVG ───────────────────────────────────────────────────────────────── */

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
const C = {
  papier: '#fbf7f1', linie: '#2c1a0e', grau: '#b7aa98', grauF: '#e9e1d5', holz: '#d9a35f', holzL: '#8a5a24',
  osb: '#e3c27a', hfu: '#a97b4f', akzent: '#c4832a', mass: '#2c1a0e', oeff: '#4b7aa8',
}

/**
 * SVG-Text der Maßzeichnung. Einheiten der viewBox: px bei Maßstab `s` (px/mm), Schrift fest.
 * @param {object} plan  aus buildStepPlan
 */
export function planSvg(plan) {
  const FS = 17 // Schriftgröße
  const s = Math.min(1000 / plan.breite, 620 / plan.hoehe)
  const ROW = 38 // Abstand der Maßketten
  const nO = plan.chains.oben.length + (plan.runs.length ? 1 : 0), nU = plan.chains.unten.length
  const nL = plan.chains.links.length, nR = plan.chains.rechts.length
  const runH = plan.runs.length ? 66 : 0
  const ml = Math.max(30 + nL * ROW + 20, 130), mr = 30 + nR * ROW + 20
  const mt = 46 + plan.chains.oben.length * ROW + runH + (plan.marken.length ? 26 : 0)
  const mb = 30 + nU * ROW + 28
  const Wd = plan.breite * s, Hd = plan.hoehe * s
  const VW = Math.round(ml + Wd + mr), VH = Math.round(mt + Hd + mb)
  const px = (x) => ml + x * s
  const py = (z) => mt + Hd - (z - plan.z0) * s // z nach oben
  const f1 = (v) => Math.round(v * 10) / 10
  const o = []
  o.push(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${VW} ${VH}" width="${VW}" height="${VH}" font-family="Archivo, 'Helvetica Neue', Arial, sans-serif">`)
  o.push(`<rect width="${VW}" height="${VH}" fill="${C.papier}"/>`)

  // Öffnungen (Rohbaumaß) gestrichelt hinter den Bauteilen
  for (const op of plan.oeffnungen) {
    o.push(`<rect x="${f1(px(op.x0))}" y="${f1(py(op.z1))}" width="${f1((op.x1 - op.x0) * s)}" height="${f1((op.z1 - op.z0) * s)}" fill="#e6eef6" stroke="${C.oeff}" stroke-width="1" stroke-dasharray="5 4"/>`)
  }

  // Bauteile
  for (const p of plan.parts) {
    if (p.screw) continue
    const x = px(p.x0), y = py(p.z1), w = (p.x1 - p.x0) * s, h = (p.z1 - p.z0) * s
    const platte = p.art === 'Beplankung'
    const fill = !p.cur ? C.grauF : platte ? (/^HFU/.test(p.material || '') ? C.hfu : C.osb) : C.holz
    const stroke = p.cur ? (platte ? C.linie : C.holzL) : C.grau
    const op = platte ? (p.cur ? 0.78 : 0.35) : p.cur ? 1 : 0.9
    let d = `M${f1(x)} ${f1(y)}h${f1(w)}v${f1(h)}h${f1(-w)}z`
    for (const hl of p.holes) d += `M${f1(px(hl.x0))} ${f1(py(hl.z1))}v${f1((hl.z1 - hl.z0) * s)}h${f1((hl.x1 - hl.x0) * s)}v${f1(-(hl.z1 - hl.z0) * s)}z`
    o.push(`<path d="${d}" fill="${fill}" fill-opacity="${op}" fill-rule="evenodd" stroke="${stroke}" stroke-width="${p.cur ? 1.3 : 0.8}"/>`)
  }
  // Schrauben als Punkte
  for (const p of plan.parts.filter((q) => q.screw)) {
    o.push(`<circle cx="${f1(px((p.x0 + p.x1) / 2))}" cy="${f1(py((p.z0 + p.z1) / 2))}" r="${p.cur ? 3.2 : 2}" fill="${p.cur ? C.linie : C.grau}"/>`)
  }
  // Kennzeichen und Buchstaben der aktuellen Bauteile
  for (const p of plan.parts.filter((q) => q.cur && !q.screw)) {
    const cx = px((p.x0 + p.x1) / 2), cyTop = py(p.z1), cyBot = py(p.z0)
    const w = (p.x1 - p.x0) * s, h = (p.z1 - p.z0) * s
    if (p.vertical) {
      const cy = (cyTop + cyBot) / 2
      if (w >= 9) o.push(`<text x="${f1(cx)}" y="${f1(cy + 52)}" font-size="${Math.min(11, w - 2)}" fill="${C.linie}" text-anchor="middle" dominant-baseline="central" transform="rotate(-90 ${f1(cx)} ${f1(cy + 52)})">${esc(p.kz)}</text>`)
      o.push(badge(cx, cy - 8, p.letter))
    } else if (p.art === 'Beplankung') {
      const cy = (cyTop + cyBot) / 2
      o.push(badge(cx, cy - 16, p.letter, 13))
      o.push(`<text x="${f1(cx)}" y="${f1(cy + 12)}" font-size="13" fill="${C.linie}" text-anchor="middle">${esc(p.kz)}</text>`)
    } else {
      const cy = (cyTop + cyBot) / 2
      const lx = px(p.x0) + Math.min(28, w / 2)
      o.push(badge(lx, cy, p.letter, Math.max(7, Math.min(10, h / 2 + 3))))
      if (w > 120) o.push(`<text x="${f1(lx + 16)}" y="${f1(cy)}" font-size="${Math.min(11, Math.max(8, h - 2))}" fill="${C.linie}" dominant-baseline="central">${esc(p.kz)}</text>`)
    }
  }
  // Schrauben: ein Buchstabe je Gruppe (an der ersten Schraube, mit Hinweislinie)
  const sg = new Map()
  for (const p of plan.parts.filter((q) => q.cur && q.screw)) if (!sg.has(p.letter + p.rolle)) sg.set(p.letter + p.rolle, p)
  for (const p of sg.values()) {
    const x = px((p.x0 + p.x1) / 2), y = py((p.z0 + p.z1) / 2), up = p.z0 > plan.z0 + plan.hoehe / 2 ? 1 : -1
    const dx = x > px(plan.breite / 2) ? -30 : 30 // Hinweislinie zur Wandmitte hin
    o.push(`<line x1="${f1(x)}" y1="${f1(y)}" x2="${f1(x + dx)}" y2="${f1(y + up * 26)}" stroke="${C.linie}" stroke-width="1"/>`)
    o.push(badge(x + dx, y + up * 26 + up * 9, p.letter, 9))
  }

  // Maßketten
  const hChain = (punkte, y, titel, extend) => {
    if (punkte.length < 2) return
    const xs = punkte.map(px)
    o.push(`<line x1="${f1(xs[0] - 6)}" y1="${f1(y)}" x2="${f1(xs[xs.length - 1] + 6)}" y2="${f1(y)}" stroke="${C.mass}" stroke-width="1"/>`)
    for (const x of xs) o.push(tick(x, y))
    for (const x of xs) o.push(`<line x1="${f1(x)}" y1="${f1(y - 6)}" x2="${f1(x)}" y2="${f1(extend)}" stroke="${C.mass}" stroke-width="0.5" stroke-opacity="0.45"/>`)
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
  const vChain = (punkte, x, titel, extend, links, idx = 0) => {
    if (punkte.length < 2) return
    const ys = punkte.map(py)
    o.push(`<line x1="${f1(x)}" y1="${f1(ys[0] + 6)}" x2="${f1(x)}" y2="${f1(ys[ys.length - 1] - 6)}" stroke="${C.mass}" stroke-width="1"/>`)
    for (const y of ys) o.push(tick(x, y))
    for (const y of ys) o.push(`<line x1="${f1(links ? x - 6 : x + 6)}" y1="${f1(y)}" x2="${f1(extend)}" y2="${f1(y)}" stroke="${C.mass}" stroke-width="0.5" stroke-opacity="0.45"/>`)
    let last = Infinity, alt = 0
    for (let i = 0; i < ys.length - 1; i++) {
      const t = cm(punkte[i + 1] - punkte[i]), tw = t.length * FS * 0.56
      const cy = (ys[i] + ys[i + 1]) / 2
      const eng = ys[i] - ys[i + 1] < tw + 4 || cy + tw / 2 > last - 3
      alt = eng ? alt + 1 : 0
      const tx = eng && alt % 2 ? x + FS + 2 : x - 5
      o.push(`<text x="${f1(tx)}" y="${f1(cy)}" font-size="${FS}" fill="${C.mass}" text-anchor="middle" transform="rotate(-90 ${f1(tx)} ${f1(cy)})">${t}</text>`)
      if (!eng || !(alt % 2)) last = cy - tw / 2
    }
    void titel; void idx // senkrechte Ketten ohne Titel (selbsterklärend, Titel würden sich mit den waagrechten überlagern)
  }

  const top = py(plan.z0 + plan.hoehe), bot = py(plan.z0)
  // Anrissmaße (laufend ab linker Kante): senkrechte Zahlen über den Achsen, bei Enge seitlich verschoben
  let yRow = mt - 22 - (plan.marken.length ? 26 : 0)
  plan.chains.oben.forEach((c, i) => hChain(c.punkte, yRow - i * ROW, c.titel, top - 4))
  if (plan.runs.length) {
    const r = plan.runs[0]
    const yb = yRow - plan.chains.oben.length * ROW + 8
    const xs = r.punkte.map(px)
    const pos = spread(xs, FS + 2)
    o.push(`<text x="${f1(px(r.ab) - 8)}" y="${f1(yb - 4)}" font-size="12" fill="${C.mass}" fill-opacity="0.65" text-anchor="end">Anriss ab links</text>`)
    o.push(`<circle cx="${f1(px(r.ab))}" cy="${f1(yb)}" r="3" fill="none" stroke="${C.mass}"/>`)
    xs.forEach((x, i) => {
      const t = cm(r.punkte[i] - r.ab)
      o.push(`<path d="M${f1(x)} ${f1(yb)} L${f1(pos[i])} ${f1(yb - 10)}" stroke="${C.mass}" stroke-width="0.6" fill="none"/>`)
      o.push(`<text x="${f1(pos[i])}" y="${f1(yb - 13)}" font-size="${FS - 1}" fill="${C.akzent}" font-weight="700" text-anchor="start" dominant-baseline="central" transform="rotate(-90 ${f1(pos[i])} ${f1(yb - 13)})">${t}</text>`)
    })
  }
  plan.chains.unten.forEach((c, i) => hChain(c.punkte, bot + 30 + i * ROW, c.titel, bot + 4))
  plan.chains.links.forEach((c, i) => vChain(c.punkte, ml - 26 - (plan.chains.links.length - 1 - i) * ROW, c.titel, px(0) - 4, true, i))
  plan.chains.rechts.forEach((c, i) => vChain(c.punkte, px(plan.breite) + 26 + i * ROW, c.titel, px(plan.breite) + 4, false, i))

  // Anschlüsse oben am Rand
  for (const m of plan.marken) {
    const x = px(m.x), y = mt - 14
    o.push(`<line x1="${f1(x)}" y1="${f1(y + 4)}" x2="${f1(x)}" y2="${f1(top)}" stroke="${C.oeff}" stroke-width="1.2" stroke-dasharray="3 3"/>`)
    o.push(`<text x="${f1(x)}" y="${f1(y)}" font-size="12" font-weight="700" fill="${C.oeff}" text-anchor="middle">${m.art === 'T' ? '⊥ ' : '∟ '}${esc(m.wand)}</text>`)
  }

  // Fußzeile
  o.push(`<text x="${f1(ml)}" y="${VH - 12}" font-size="14" fill="${C.mass}" fill-opacity="0.75">${plan.ansicht === 'innen' ? 'Ansicht von innen' : 'Ansicht von außen'} · Maße in cm · aus dem Revit-Modell · grau = schon eingebaut</text>`)
  o.push('</svg>')
  return o.join('')

  function tick(x, y) {
    return `<path d="M${f1(x - 4)} ${f1(y + 4)}L${f1(x + 4)} ${f1(y - 4)}" stroke="${C.mass}" stroke-width="1.6"/>`
  }

  function badge(x, y, letter, r = 10) {
    if (!letter) return ''
    return `<circle cx="${f1(x)}" cy="${f1(y)}" r="${r}" fill="${C.akzent}" stroke="#fff" stroke-width="1.2"/>` +
      `<text x="${f1(x)}" y="${f1(y + 0.5)}" font-size="${f1(r * 1.15)}" font-weight="700" fill="#fff" text-anchor="middle" dominant-baseline="central">${esc(letter)}</text>`
  }
}

/** Beschriftungen auf einer Linie so verteilen, dass sie mindestens `gap` auseinander liegen (Reihenfolge bleibt) */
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
