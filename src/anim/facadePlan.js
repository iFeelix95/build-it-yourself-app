/**
 * Konstruktionszeichnung eines Hüllen-Schritts (Fenster, Fassade, Fallrohre; Bauabschnitt „huelle“, M3).
 *
 * Grundlage ist dieselbe Auswertung wie beim Dach (buildRoofPlan: Teile bis zu diesem Schritt, Zuschnitt,
 * Verbinder) – gezeichnet wird aber, was man an der Fassade braucht:
 *   - Ansicht je betroffener Hausseite (von außen gesehen): grau = steht schon, orange = dieser Schritt,
 *     rot = Schrauben dieses Schritts; Maßketten der Latten bzw. Brettreihen, Öffnungen mit Rohbaumaß
 *   - Details aus einem Schnitt durch ein Südfenster: Sockel, Fensterbank, Sturz, Traufe
 *   - Tabellen: Lattenachsen je Seite, Brettreihen mit Unterkante und Brettlängen
 *
 * Revit ist die Wahrheit: alle Lagen und Maße kommen aus dem Export (`teile` der Hüllen-Bauteile).
 * Ohne Browser nutzbar: buildFacadePlan(exp, stepId) → Daten, facadeSvg(plan) → SVG-Text.
 */
import { cm } from './stepPlan.js'
import { C, bbox, buildRoofPlan, esc, f1, hull, quaderCorners, sectionView } from './roofPlan.js'

const SEITEN = ['Süd', 'West', 'Nord', 'Ost']
const FASSADE = new Set(['FLA', 'FLV', 'FLP', 'FEB', 'FLB', 'FEV', 'FAL', 'FSB', 'FGA', 'FSS'])
const OEFFNUNG = new Set(['FEN', 'HTU', 'HST'])

/** Hausseite eines Punkts: die Seite, vor der er am weitesten außen liegt (Fenster sitzen bis 20 cm innen) */
function seiteVon(p, haus) {
  const d = { Süd: haus.y0 - p[1], Nord: p[1] - haus.y1, West: haus.x0 - p[0], Ost: p[0] - haus.x1 }
  let best = null
  for (const s of SEITEN) if (best == null || d[s] > d[best]) best = s
  return d[best] > -260 ? best : null
}

/** Ansichtskoordinate (von außen gesehen, links → rechts) und Tiefe (nach außen positiv) */
function proj(seite, haus) {
  switch (seite) {
    case 'Süd': return (p) => [p[0] - haus.x0, p[2], haus.y0 - p[1]]
    case 'Nord': return (p) => [haus.x1 - p[0], p[2], p[1] - haus.y1]
    case 'West': return (p) => [haus.y1 - p[1], p[2], haus.x0 - p[0]]
    default: return (p) => [p[1] - haus.y0, p[2], p[0] - haus.x1]
  }
}

/** Formen eines Bauteils in der Ansicht einer Seite */
function ansichtFormen(b, P) {
  const out = []
  const t = b.teile || {}
  for (const k of t.quader || []) {
    const c = quaderCorners(k).map(P)
    out.push({ poly: hull(c.map((q) => [q[0], q[1]])), tiefe: c.reduce((s, q) => s + q[2], 0) / c.length })
  }
  for (const z of t.zyl || []) {
    const a = P(z.slice(0, 3)), e = P(z.slice(3, 6))
    const aussen = a[2] > e[2] ? a : e
    out.push({ line: [a[0], a[1], e[0], e[1]], dot: [aussen[0], aussen[1]], tiefe: Math.max(a[2], e[2]) + 1 })
  }
  return out
}

function mitte(b) {
  const t = b.teile || {}
  const pts = [...(t.quader || []).flatMap((k) => quaderCorners(k)), ...(t.zyl || []).flatMap((z) => [z.slice(0, 3), z.slice(3, 6)])]
  if (!pts.length) return null
  const r = bbox(pts)
  return [(r.x0 + r.x1) / 2, (r.y0 + r.y1) / 2, (r.z0 + r.z1) / 2, r]
}

/**
 * @param {object} exp     Export (biy-export/1)
 * @param {string} stepId  z. B. "HU.08"
 */
export function buildFacadePlan(exp, stepId) {
  const base = buildRoofPlan(exp, stepId)
  if (!base) return null
  const { haus } = base
  const huelle = new Set(((exp.ablauf || []).find((p) => p.id === 'huelle') || { schritte: [] }).schritte)
  // nur Hüllen-Bauteile in den Ansichten (Dach bleibt im Schnitt als Kontext)
  const teile = base.teile.filter((t) => huelle.has(t.b.schritt) && t.b.teile)
  const proSeite = new Map(SEITEN.map((s) => [s, []]))
  for (const t of teile) {
    const m = mitte(t.b)
    if (!m) continue
    const s = seiteVon(m, haus)
    if (s) proSeite.get(s).push({ ...t, m })
  }
  const seiten = SEITEN.filter((s) => proSeite.get(s).some((t) => t.jetzt))
  const ansichten = (seiten.length ? seiten : SEITEN.filter((s) => proSeite.get(s).length)).map((seite) => {
    const P = proj(seite, haus)
    const breite = seite === 'Süd' || seite === 'Nord' ? haus.x1 - haus.x0 : haus.y1 - haus.y0
    const giebel = seite === 'West' || seite === 'Ost'
    const formen = []
    let ext = { h0: -150, h1: breite + 150, z0: -60, z1: haus.z1 + 300 }
    for (const t of proSeite.get(seite)) {
      for (const f of ansichtFormen(t.b, P)) {
        formen.push({ ...f, jetzt: t.jetzt, vm: t.vm, rolle: t.b.rolle })
        const pts = f.poly || [[f.line[0], f.line[1]], [f.line[2], f.line[3]]]
        for (const q of pts) {
          ext = { h0: Math.min(ext.h0, q[0]), h1: Math.max(ext.h1, q[0]), z0: Math.min(ext.z0, q[1]), z1: Math.max(ext.z1, q[1]) }
        }
      }
    }
    formen.sort((a, c) => a.tiefe - c.tiefe)
    const jetzt = proSeite.get(seite).filter((t) => t.jetzt)
    // Lattenachsen (dieser Schritt) und Brettreihen (Unterkante) – von außen gesehen ab linker Außenkante
    const latten = [...new Set(jetzt.filter((t) => t.b.rolle === 'FLA').map((t) => Math.round(P(t.m)[0])))].sort((a, c) => a - c)
    const reihen = new Map()
    for (const t of jetzt.filter((x) => x.b.rolle === 'FSB')) {
      const z = Math.round(t.m[3].z0)
      if (!reihen.has(z)) reihen.set(z, [])
      reihen.get(z).push({ h: P(t.m)[0], laenge: t.b.laenge })
    }
    const zeilen = [...reihen.entries()].sort((a, c) => a[0] - c[0]).map(([z, l]) => ({ z, bretter: l.sort((a, c) => a.h - c.h) }))
    // Öffnungen (Element-Außenmaß aus den Fenster-/Türbauteilen)
    const oeffnungen = proSeite.get(seite).filter((t) => OEFFNUNG.has(t.b.rolle)).map((t) => {
      const c = (t.b.teile.quader || []).flatMap((k) => quaderCorners(k)).map(P)
      const r = { h0: Math.min(...c.map((q) => q[0])), h1: Math.max(...c.map((q) => q[0])), z0: Math.min(...c.map((q) => q[1])), z1: Math.max(...c.map((q) => q[1])) }
      return { ...r, name: t.b.name, id: t.b.id }
    })
    return { seite, breite, giebel, formen, ext, latten, zeilen, oeffnungen, firstZ: base.firstZ }
  })

  // Tabellen
  const extra = []
  for (const a of ansichten) {
    if (a.latten.length) {
      extra.push({
        titel: `Lattenachsen ${a.seite}`, sub: 'Mitte Latte ab linker Außenkante Rahmen, von außen gesehen, in cm',
        kopf: ['Nr.', 'ab links', 'Abstand'],
        zeilen: a.latten.map((h, i) => [String(i + 1), cm(h), i ? cm(h - a.latten[i - 1]) : '–']),
      })
    }
    if (a.zeilen.length) {
      extra.push({
        titel: `Brettreihen ${a.seite}`, sub: 'Unterkante über OK Bodenplatte, Brettlängen von links, in cm',
        kopf: ['Reihe', 'UK', 'Bretter'],
        zeilen: a.zeilen.map((r, i) => [String(i + 1), cm(r.z), r.bretter.map((x) => cm(x.laenge)).join(' · ')]),
      })
    }
  }
  const vm = base.extra.filter((t) => t.titel.startsWith('Verbinder'))

  // Schnitt durch ein Südfenster (sonst Südwand Mitte) für die Details
  const allSued = base.teile.filter((t) => OEFFNUNG.has(t.b.rolle)).map((t) => ({ t, m: mitte(t.b) }))
    .filter((x) => x.m && seiteVon(x.m, haus) === 'Süd' && x.t.b.rolle === 'FEN')
  const fen = allSued.sort((a, c) => a.m[0] - c.m[0])[0]
  const xs = fen ? fen.m[0] : (haus.x0 + haus.x1) / 2
  const schnitt = []
  for (const t of base.teile) {
    const sh = t.sh
    for (const f of sh.schnitt) {
      const tol = t.vm ? 60 : 5
      if (f.x0 - tol <= xs && f.x1 + tol >= xs) schnitt.push({ ...f, jetzt: t.jetzt, vm: t.vm, rolle: t.b.rolle })
    }
  }
  const fr = fen ? fen.m[3] : null
  const details = [
    { titel: 'Detail Sockel', win: { y0: haus.y0 - 450, y1: haus.y0 + 350, z0: -250, z1: 450 } },
  ]
  if (fr) {
    details.push({ titel: `Detail Fensterbank (${fen.t.b.id || 'Süd'})`, win: { y0: haus.y0 - 450, y1: haus.y0 + 350, z0: fr.z0 - 450, z1: fr.z0 + 250 } })
    details.push({ titel: 'Detail Sturz', win: { y0: haus.y0 - 450, y1: haus.y0 + 350, z0: fr.z1 - 250, z1: fr.z1 + 450 } })
  }
  details.push({ titel: 'Detail Traufe', win: { y0: haus.y0 - 800, y1: haus.y0 + 350, z0: haus.z1 - 250, z1: haus.z1 + 700 } })

  return {
    ...base, typ: 'fassade', ansichten, schnitt, xs, details,
    extra: [...extra, ...vm], runs: [],
  }
}

/* ───────────── SVG ───────────── */

function ansichtView(a, o, X, Y, s) {
  const { ext } = a
  const ph = (h) => X + (h - ext.h0) * s
  const pz = (z) => Y + (ext.z1 - z) * s
  // Kontur Rahmen (Außenkante) und Giebel als Bezug
  o.push(`<rect x="${f1(ph(0))}" y="${f1(pz(Math.min(ext.z1, 2750)))}" width="${f1(a.breite * s)}" height="${f1(Math.min(ext.z1, 2750) * s)}" fill="#efe9e0" stroke="${C.wand}" stroke-width="2"/>`)
  o.push(`<line x1="${f1(ph(ext.h0))}" y1="${f1(pz(0))}" x2="${f1(ph(ext.h1))}" y2="${f1(pz(0))}" stroke="${C.linie}" stroke-width="1.5" stroke-dasharray="10 4"/>`)
  for (const f of a.formen) {
    if (f.poly) {
      if (f.vm && !f.jetzt) continue
      const d = f.poly.map((q, i) => `${i ? 'L' : 'M'}${f1(ph(q[0]))} ${f1(pz(q[1]))}`).join(' ') + ' Z'
      if (f.vm) o.push(`<path d="${d}" fill="${C.vm}" stroke="none"/>`)
      else o.push(`<path d="${d}" fill="${f.jetzt ? C.jetzt : C.vorher}" fill-opacity="${f.jetzt ? 0.9 : 0.75}" stroke="${f.jetzt ? C.jetztRand : C.vorherRand}" stroke-width="0.5"/>`)
    } else if (f.line) {
      if (!f.jetzt) continue
      const [h0, z0, h1, z1] = f.line
      if (Math.hypot(h1 - h0, z1 - z0) * s < 2.5) o.push(`<circle cx="${f1(ph(f.dot[0]))}" cy="${f1(pz(f.dot[1]))}" r="1.8" fill="${C.vm}"/>`)
      else o.push(`<line x1="${f1(ph(h0))}" y1="${f1(pz(z0))}" x2="${f1(ph(h1))}" y2="${f1(pz(z1))}" stroke="${C.vm}" stroke-width="1.6"/>`)
    }
  }
  // Öffnungen beschriften (Element-Außenmaß)
  for (const op of a.oeffnungen) {
    const cx = ph((op.h0 + op.h1) / 2), cy = pz((op.z0 + op.z1) / 2)
    o.push(`<text x="${f1(cx)}" y="${f1(cy)}" font-size="13" text-anchor="middle" fill="${C.mass}" font-weight="600">${cm(op.h1 - op.h0)} × ${cm(op.z1 - op.z0)}</text>`)
    o.push(`<text x="${f1(cx)}" y="${f1(cy + 16)}" font-size="12" text-anchor="middle" fill="${C.mass}">UK ${cm(op.z0)}</text>`)
  }
  // Maßkette Latten unten
  const yb = pz(ext.z0) + 30
  if (a.latten.length) {
    const pts = [0, ...a.latten]
    o.push(`<line x1="${f1(ph(pts[0]))}" y1="${f1(yb)}" x2="${f1(ph(pts[pts.length - 1]))}" y2="${f1(yb)}" stroke="${C.mass}" stroke-width="1"/>`)
    for (const p of pts) o.push(`<line x1="${f1(ph(p))}" y1="${f1(yb - 6)}" x2="${f1(ph(p))}" y2="${f1(yb + 6)}" stroke="${C.mass}" stroke-width="1.3"/>`)
    for (let i = 1; i < pts.length; i++) {
      const w = (pts[i] - pts[i - 1]) * s, cx = (ph(pts[i]) + ph(pts[i - 1])) / 2
      if (w >= 30) o.push(`<text x="${f1(cx)}" y="${f1(yb - 8)}" font-size="12" fill="${C.mass}" text-anchor="middle">${cm(pts[i] - pts[i - 1])}</text>`)
      else if (w >= 12) o.push(`<text x="${f1(cx + 4)}" y="${f1(yb - 8)}" font-size="11" fill="${C.mass}" transform="rotate(-90 ${f1(cx + 4)} ${f1(yb - 8)})">${cm(pts[i] - pts[i - 1])}</text>`)
    }
  }
  // Gesamtbreite
  const yg = yb + 30
  o.push(`<line x1="${f1(ph(0))}" y1="${f1(yg)}" x2="${f1(ph(a.breite))}" y2="${f1(yg)}" stroke="${C.mass}" stroke-width="1"/>`)
  for (const p of [0, a.breite]) o.push(`<line x1="${f1(ph(p))}" y1="${f1(yg - 6)}" x2="${f1(ph(p))}" y2="${f1(yg + 6)}" stroke="${C.mass}" stroke-width="1.3"/>`)
  o.push(`<text x="${f1(ph(a.breite / 2))}" y="${f1(yg - 7)}" font-size="13" fill="${C.mass}" text-anchor="middle">${cm(a.breite)} (Außenkante Rahmen)</text>`)
  // Brettreihen links: Unterkanten
  if (a.zeilen.length) {
    const xl = ph(ext.h0) - 10
    const zs = a.zeilen.map((r) => r.z)
    o.push(`<line x1="${f1(xl)}" y1="${f1(pz(zs[0]))}" x2="${f1(xl)}" y2="${f1(pz(zs[zs.length - 1]))}" stroke="${C.mass}" stroke-width="1"/>`)
    zs.forEach((z, i) => {
      o.push(`<line x1="${f1(xl - 5)}" y1="${f1(pz(z))}" x2="${f1(xl + 5)}" y2="${f1(pz(z))}" stroke="${C.mass}" stroke-width="1.2"/>`)
      if (i && (z - zs[i - 1]) * s >= 11) o.push(`<text x="${f1(xl - 8)}" y="${f1((pz(z) + pz(zs[i - 1])) / 2)}" font-size="11" fill="${C.mass}" text-anchor="end" dominant-baseline="central">${cm(z - zs[i - 1])}</text>`)
    })
    o.push(`<text x="${f1(xl - 8)}" y="${f1(pz(zs[0]) + 14)}" font-size="11" fill="${C.mass}" text-anchor="end">UK ${cm(zs[0])}</text>`)
  }
  return { H: (ext.z1 - ext.z0) * s + 80 }
}

export function facadeSvg(plan) {
  const o = []
  const VW = 1600, M = 40
  const n = plan.ansichten.length
  const cols = n > 1 ? 2 : 1
  const colW = (VW - 2 * M - (cols - 1) * 60 - 70) / cols
  const sA = Math.min(...plan.ansichten.map((a) => Math.min(colW / (a.ext.h1 - a.ext.h0), (n > 1 ? 340 : 620) / (a.ext.z1 - a.ext.z0))))
  const rows = Math.ceil(n / cols)
  const rowH = Math.max(...plan.ansichten.map((a) => (a.ext.z1 - a.ext.z0) * sA)) + 130
  const yA = 70
  const yDet = yA + rows * rowH + 40
  const detW = (VW - 2 * M - 3 * 30) / 4
  const dets = plan.details.map((d) => ({ ...d, s: detW / (d.win.y1 - d.win.y0) }))
  const detH = Math.max(...dets.map((d) => (d.win.z1 - d.win.z0) * d.s))
  const VH = Math.round(yDet + 40 + detH + 70)
  o.push(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${VW} ${VH}" width="${VW}" height="${VH}" font-family="Archivo, 'Helvetica Neue', Arial, sans-serif">`)
  o.push(`<rect width="${VW}" height="${VH}" fill="${C.papier}"/>`)
  o.push(`<text x="${M}" y="34" font-size="22" font-weight="700" fill="${C.linie}">${esc(plan.step.id)} · Ansicht${n > 1 ? 'en' : ''} von außen</text>`)
  plan.ansichten.forEach((a, i) => {
    const X = M + 70 + (i % cols) * (colW + 60), Y = yA + Math.floor(i / cols) * rowH + 20
    o.push(`<text x="${f1(X - 60)}" y="${f1(Y - 6)}" font-size="17" font-weight="700" fill="${C.linie}">${a.seite}${a.giebel ? ' (Giebel)' : ''}</text>`)
    ansichtView(a, o, X, Y + 10, sA)
  })
  o.push(`<text x="${M}" y="${f1(yDet)}" font-size="19" font-weight="700" fill="${C.linie}">Details im Schnitt Süd${plan.xs ? ` (bei ${cm(plan.xs - plan.haus.x0)} cm ab West)` : ''}</text>`)
  dets.forEach((d, i) => {
    const X = M + i * (detW + 30), Y = yDet + 40
    o.push(`<text x="${f1(X)}" y="${f1(Y - 8)}" font-size="15" font-weight="700" fill="${C.linie}">${esc(d.titel)}</text>`)
    sectionView(plan, o, X, Y, d.s, d.win, { clipId: `fd${i}`, details: true })
  })
  o.push(`<text x="${M}" y="${VH - 18}" font-size="14" fill="${C.mass}" fill-opacity="0.8">Maße in cm, Höhen über OK Bodenplatte (gestrichelt) · aus dem Revit-Modell · grau = steht schon · orange = dieser Schritt · rot = Schrauben dieses Schritts</text>`)
  o.push('</svg>')
  return o.join('\n')
}
