/**
 * Anrissplan der Bodenplatte (Bauabschnitt „vorleistung“, Modul BO; 21.12.2026).
 *
 * Die wichtigste Zeichnung für zwei Selbstbauer: Wo genau kommen die Schwellen auf die Platte? Alles aus dem
 * Revit-Export – Plattenumriss aus `decken[]` (Bodenplatte), Lage jeder unteren Schwelle (Rolle BP im Aufricht-
 * Schritt der Wand) aus `lage`, die Sperrbahn-Stücke (Rolle SPB) aus `teile`. Nichts wird geschätzt.
 *
 * Draufsicht (Norden oben): Platte grau, Schwellen als Umriss mit Wandnummer, Sperrbahn dieses Schritts orange.
 * Maßketten: unten alle Kanten der Nord-Süd-Wände ab Westkante der Platte, links alle Kanten der Ost-West-Wände
 * ab Südkante. Tabelle: je Wand Kanten und Ausdehnung zum Anreißen mit Schlagschnur.
 *
 * Auch für die Aussteifung nach dem Stellen der Wände (Modul WR: Zuganker, Windrispenbänder, Lochbleche über den
 * Elementstößen): gleiche Draufsicht, Bauteile des Schritts orange umkreist, Tabelle mit Wand und Lage je Bauteil.
 *
 * Ohne Browser nutzbar: buildAnrissPlan(exp, stepId) → Daten, anrissSvg(plan) → SVG-Text.
 */
import { C, bbox, esc, quaderCorners } from './roofPlan.js'

/** mm → cm ohne Tausenderpunkt (1125 cm, nicht „1.125“) */
const cm = (mm) => (Math.round(mm) / 10).toLocaleString('de-DE', { maximumFractionDigits: 1, useGrouping: false })
const istWand = (m) => /^W\d+$/.test(m || '')

function boxCorners(b) {
  const { ursprung: o, x, y, z } = b.lage
  const out = []
  for (const a of [0, b.laenge]) for (const c of [0, b.b]) for (const d of [0, b.h]) {
    out.push([0, 1, 2].map((i) => o[i] + x[i] * a + y[i] * c + z[i] * d))
  }
  return out
}

/** Untere Schwellen je Wand (Rolle BP mit kleinstem z) als Rechtecke im Grundriss (mm) */
function schwellen(exp) {
  const byWall = new Map()
  for (const b of exp.bauteile) {
    if (!istWand(b.modul) || b.rolle !== 'BP' || !b.lage) continue
    const r = bbox(boxCorners(b))
    if (!byWall.has(b.modul)) byWall.set(b.modul, [])
    byWall.get(b.modul).push({ ...r, b })
  }
  const out = []
  for (const [modul, list] of byWall) {
    const z = Math.min(...list.map((r) => r.z0))
    const unten = list.filter((r) => r.z0 < z + 5)
    out.push({ modul, stuecke: unten, r: bbox(unten.flatMap((r) => [[r.x0, r.y0, r.z0], [r.x1, r.y1, r.z1]])) })
  }
  return out.sort((a, c) => Number(a.modul.slice(1)) - Number(c.modul.slice(1)))
}

export function buildAnrissPlan(exp, stepId) {
  const step = exp.schritte.find((s) => s.id === stepId)
  if (!step) return null
  const platte = (exp.decken || []).find((d) => d.art === 'bodenplatte')
  if (!platte || !platte.kontur) return null
  const P = bbox(platte.kontur.map((p) => [p[0], p[1], 0]))
  const ws = schwellen(exp)
  const mod = new Map(exp.module.map((m) => [m.id, m]))
  // Sperrbahn: alle SPB bis einschließlich dieses Schritts (dieser Schritt = orange)
  const ids = exp.schritte.filter((s) => s.modul === step.modul && s.nr <= step.nr).map((s) => s.id)
  const bahn = exp.bauteile.filter((b) => ids.includes(b.schritt) && b.teile && b.teile.quader)
    .map((b) => ({ b, jetzt: b.schritt === stepId, polys: b.teile.quader.map((k) => quaderCorners(k)) }))

  // Wandrichtung aus dem Schwellen-Umriss: lang in x = Ost-West-Wand
  const ow = ws.filter((w) => w.r.x1 - w.r.x0 >= w.r.y1 - w.r.y0)
  const ns = ws.filter((w) => w.r.x1 - w.r.x0 < w.r.y1 - w.r.y0)
  const uniq = (xs) => [...new Set(xs.map((x) => Math.round(x)))].sort((a, c) => a - c)
  const kettenX = uniq([P.x0, ...ns.flatMap((w) => [w.r.x0, w.r.x1]), P.x1])
  const kettenY = uniq([P.y0, ...ow.flatMap((w) => [w.r.y0, w.r.y1]), P.y1])

  const zeilen = ws.map((w) => {
    const m = mod.get(w.modul) || {}
    const art = m.art === 'IW' ? 'Innenwand' : 'Außenwand'
    if (w.r.x1 - w.r.x0 >= w.r.y1 - w.r.y0) {
      return [w.modul, art, 'Ost–West', `${cm(w.r.y0 - P.y0)} / ${cm(w.r.y1 - P.y0)} ab Süd`, `${cm(w.r.x0 - P.x0)} – ${cm(w.r.x1 - P.x0)} ab West`]
    }
    return [w.modul, art, 'Nord–Süd', `${cm(w.r.x0 - P.x0)} / ${cm(w.r.x1 - P.x0)} ab West`, `${cm(w.r.y0 - P.y0)} – ${cm(w.r.y1 - P.y0)} ab Süd`]
  })

  // Liste: Sperrbahn-Zuschnitt je Buchstabe und Länge
  const cuts = new Map()
  for (const t of bahn.filter((x) => x.jetzt)) {
    const b = t.b
    const k = `${b.buchstabe}|${Math.round(b.laenge)}`
    if (!cuts.has(k)) cuts.set(k, { art: b.bauteilart, letter: b.buchstabe, name: b.name, mass: `${cm(b.laenge)} × ${cm(b.h)}`, einheit: '', stueck: 0, kz: [] })
    const c = cuts.get(k); c.stueck += b.menge || 1; c.kz.push(b.id)
  }
  const liste = [...cuts.values()].sort((a, c) => a.letter.localeCompare(c.letter) || parseFloat(c.mass) - parseFloat(a.mass))

  const diag = Math.hypot(P.x1 - P.x0, P.y1 - P.y0)
  // Aussteifung (Modul WR): Lage jedes Bauteils dieses Schritts an seiner Wand (nächste Schwelle im Grundriss)
  const lagen = step.modul === 'BO' ? [] : bahn.filter((t) => t.jetzt).map((t) => {
    const r = bbox(t.polys.flat())
    const cx = (r.x0 + r.x1) / 2, cy = (r.y0 + r.y1) / 2
    let best = null, dmin = Infinity
    for (const w of ws) {
      const dx = Math.max(w.r.x0 - cx, 0, cx - w.r.x1), dy = Math.max(w.r.y0 - cy, 0, cy - w.r.y1)
      const d = Math.hypot(dx, dy)
      if (d < dmin) { dmin = d; best = w }
    }
    const owWand = best && best.r.x1 - best.r.x0 >= best.r.y1 - best.r.y0
    const lage = owWand ? `${cm(r.x0 - P.x0)} – ${cm(r.x1 - P.x0)} ab West` : `${cm(r.y0 - P.y0)} – ${cm(r.y1 - P.y0)} ab Süd`
    return { id: t.b.id, wand: best ? best.modul : '–', cx, cy, pos: owWand ? r.x0 : r.y0, zeile: [t.b.id, best ? best.modul : '–', t.b.rolle_name || t.b.name, lage] }
  }).sort((a, c) => Number(a.wand.slice(1)) - Number(c.wand.slice(1)) || a.pos - c.pos || a.id.localeCompare(c.id))
  const extraBo = [
    { titel: 'Anreißen je Wand', sub: 'Schwellenkanten ab Plattenkante, in cm', kopf: ['Wand', 'Art', 'Richtung', 'Kanten', 'von – bis'], zeilen },
    { titel: 'Kontrolle', sub: 'vor dem Anreißen', kopf: ['Maß', 'Soll'], zeilen: [
      ['Platte Ost–West', `${cm(P.x1 - P.x0)} cm`], ['Platte Nord–Süd', `${cm(P.y1 - P.y0)} cm`], ['Diagonale', `${cm(diag)} cm (beide gleich)`],
    ] },
  ]
  const extraWr = [{ titel: 'Lage je Bauteil', sub: 'an welcher Wand, in cm ab Plattenkante', kopf: ['Bauteil', 'Wand', 'Art', 'von – bis'], zeilen: lagen.map((l) => l.zeile) }]
  return {
    typ: 'anriss', step: { id: step.id, title: step.titel, titel: step.titel, modul: step.modul, lfd: step.lfd }, platte: platte.kontur, P, ws, bahn, kettenX, kettenY,
    liste,
    marker: lagen.map((l) => [l.cx, l.cy]),
    runs: [],
    extra: step.modul === 'BO' ? extraBo : extraWr,
    warnungen: [],
  }
}

export function anrissSvg(plan) {
  const { P } = plan
  const W = 1200, pad = 120
  const s = (W - 2 * pad) / (P.x1 - P.x0)
  const H = Math.round((P.y1 - P.y0) * s + 2 * pad + 40)
  const X = (x) => pad + (x - P.x0) * s
  const Y = (y) => H - pad - 40 - (y - P.y0) * s
  const o = []
  o.push(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" font-family="Archivo, Arial, sans-serif">`)
  o.push(`<rect width="${W}" height="${H}" fill="${C.papier}"/>`)
  o.push(`<polygon points="${plan.platte.map((p) => `${X(p[0]).toFixed(1)},${Y(p[1]).toFixed(1)}`).join(' ')}" fill="#e4e1dc" stroke="${C.vorherRand}" stroke-width="2"/>`)
  for (const t of plan.bahn) {
    for (const c of t.polys) {
      const r = bbox(c)
      o.push(`<rect x="${X(r.x0).toFixed(1)}" y="${Y(r.y1).toFixed(1)}" width="${((r.x1 - r.x0) * s).toFixed(1)}" height="${((r.y1 - r.y0) * s).toFixed(1)}" fill="${t.jetzt ? C.jetzt : C.vorher}" stroke="${t.jetzt ? C.jetztRand : C.vorherRand}" stroke-width="1"/>`)
    }
  }
  for (const w of plan.ws) {
    for (const r of w.stuecke) {
      o.push(`<rect x="${X(r.x0).toFixed(1)}" y="${Y(r.y1).toFixed(1)}" width="${((r.x1 - r.x0) * s).toFixed(1)}" height="${((r.y1 - r.y0) * s).toFixed(1)}" fill="none" stroke="${C.linie}" stroke-width="1.4" stroke-dasharray="6 3"/>`)
    }
    const cx = X((w.r.x0 + w.r.x1) / 2), cy = Y((w.r.y0 + w.r.y1) / 2)
    o.push(`<g><circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="15" fill="${C.linie}"/><text x="${cx.toFixed(1)}" y="${(cy + 4.5).toFixed(1)}" font-size="12" font-weight="700" fill="#fff" text-anchor="middle">${esc(w.modul)}</text></g>`)
  }
  // Kleine Teile (Zuganker, Lochbleche, Bänder) im Grundriss sonst kaum sichtbar: Kreis um jedes Teil dieses Schritts
  for (const [x, y] of plan.marker || []) {
    o.push(`<circle cx="${X(x).toFixed(1)}" cy="${Y(y).toFixed(1)}" r="9" fill="none" stroke="${C.jetztRand}" stroke-width="2"/>`)
  }
  // Maßketten
  const kette = (vals, horiz, pos) => {
    const st = `stroke="${C.mass}" stroke-width="1"`
    for (let i = 0; i < vals.length; i++) {
      const v = horiz ? X(vals[i]) : Y(vals[i])
      o.push(horiz ? `<line x1="${v.toFixed(1)}" y1="${pos - 8}" x2="${v.toFixed(1)}" y2="${pos + 8}" ${st}/>` : `<line x1="${pos - 8}" y1="${v.toFixed(1)}" x2="${pos + 8}" y2="${v.toFixed(1)}" ${st}/>`)
      if (i === 0) continue
      const a = horiz ? X(vals[i - 1]) : Y(vals[i - 1])
      o.push(horiz ? `<line x1="${a.toFixed(1)}" y1="${pos}" x2="${v.toFixed(1)}" y2="${pos}" ${st}/>` : `<line x1="${pos}" y1="${a.toFixed(1)}" x2="${pos}" y2="${v.toFixed(1)}" ${st}/>`)
      const m = (a + v) / 2, txt = cm(vals[i] - vals[i - 1])
      if (Math.abs(v - a) < 18) continue
      o.push(horiz ? `<text x="${m.toFixed(1)}" y="${pos - 5}" font-size="11" fill="${C.mass}" text-anchor="middle">${txt}</text>`
        : `<text x="${pos - 5}" y="${m.toFixed(1)}" font-size="11" fill="${C.mass}" text-anchor="middle" transform="rotate(-90 ${pos - 5} ${m.toFixed(1)})">${txt}</text>`)
    }
  }
  kette(plan.kettenX, true, H - pad - 40 + 40)
  kette([plan.P.x0, plan.P.x1], true, H - pad - 40 + 80)
  kette(plan.kettenY, false, pad - 40)
  kette([plan.P.y0, plan.P.y1], false, pad - 80)
  o.push(`<text x="${W - pad}" y="${pad - 60}" font-size="13" font-weight="700" fill="${C.linie}" text-anchor="end">N ↑</text>`)
  o.push(`<text x="${pad}" y="${H - 14}" font-size="12" fill="#6b5f52">Draufsicht · Maße in cm ab Plattenkante West bzw. Süd · gestrichelt = untere Schwellen · orange = ${plan.step.modul === 'BO' ? 'Sperrbahn' : 'Bauteile'} dieses Schritts · aus dem Revit-Modell</text>`)
  o.push('</svg>')
  return o.join('\n')
}
