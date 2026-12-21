/** Zeichenhilfen der Dach-Blätter (dachPlaene.js, dachPlaene2.js): Linien, Maße, Hinweise, Grundriss als SVG-Text */
import { C, bbox, esc, f1 } from './roofPlan.js'

export const VW = 1600, M = 40
export const TEXT = '#3d2410', AKZENT = '#c4632a'
export const cm2 = (mm) => (Math.round(mm * 10) / 100).toLocaleString('de-DE', { maximumFractionDigits: 2, useGrouping: false })

/* ── Zeichenhilfen: alle Koordinaten in Bild-Einheiten ── */
export const linie = (o, a, b, { farbe = C.mass, w = 1.4, strich = '' } = {}) =>
  o.push(`<line x1="${f1(a[0])}" y1="${f1(a[1])}" x2="${f1(b[0])}" y2="${f1(b[1])}" stroke="${farbe}" stroke-width="${w}"${strich ? ` stroke-dasharray="${strich}"` : ''}/>`)
export const text = (o, x, y, t, { g = 18, farbe = TEXT, an = 'start', fett = false, dreh = 0 } = {}) =>
  o.push(`<text x="${f1(x)}" y="${f1(y)}" font-size="${g}" fill="${farbe}" text-anchor="${an}" dominant-baseline="central"${fett ? ' font-weight="700"' : ''}${dreh ? ` transform="rotate(${dreh} ${f1(x)} ${f1(y)})"` : ''}>${esc(t)}</text>`)
export const rect = (o, x0, y0, x1, y1, fill, rand = 'none', w = 1, mehr = '') =>
  o.push(`<rect x="${f1(Math.min(x0, x1))}" y="${f1(Math.min(y0, y1))}" width="${f1(Math.abs(x1 - x0))}" height="${f1(Math.abs(y1 - y0))}" fill="${fill}" stroke="${rand}" stroke-width="${w}" ${mehr}/>`)
export const poly = (o, pts, fill, rand = 'none', w = 1, mehr = '') =>
  o.push(`<path d="${pts.map((p, i) => `${i ? 'L' : 'M'}${f1(p[0])} ${f1(p[1])}`).join(' ')} Z" fill="${fill}" stroke="${rand}" stroke-width="${w}" ${mehr}/>`)
export const kreis = (o, x, y, r, fill, rand = 'none', w = 1) =>
  o.push(`<circle cx="${f1(x)}" cy="${f1(y)}" r="${f1(r)}" fill="${fill}" stroke="${rand}" stroke-width="${w}"/>`)
export const titel = (o, nr, x, y, t, sub) => {
  kreis(o, x + 17, y, 17, TEXT)
  text(o, x + 17, y + 1, nr, { g: 19, farbe: '#fff', an: 'middle', fett: true })
  text(o, x + 46, y, t, { g: 25, fett: true })
  if (sub) text(o, x + 46, y + 28, sub, { g: 18, farbe: '#6b5a48' })
}
/** Maßkette zwischen Punkten auf einer Geraden, waagerecht (y fest) oder senkrecht (x fest) */
export function mass(o, a, b, t, { seite = -1, g = 18 } = {}) {
  linie(o, a, b)
  const quer = Math.abs(a[0] - b[0]) >= Math.abs(a[1] - b[1])
  for (const p of [a, b]) linie(o, [p[0] - 6, p[1] + 6], [p[0] + 6, p[1] - 6], { w: 2 })
  const mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2
  if (quer) text(o, mx, my + seite * (g * 0.8), t, { g, farbe: C.mass, an: 'middle', fett: true })
  else text(o, mx + seite * 10, my, t, { g, farbe: C.mass, an: seite < 0 ? 'end' : 'start', fett: true })
}
/** Beschriftung mit Hinweislinie: Punkt am Bauteil, Text daneben */
export function hinweis(o, an, bei, t, { an: anker = 'start', chip = null } = {}) {
  linie(o, an, bei, { farbe: TEXT, w: 1.2 })
  kreis(o, an[0], an[1], 3.5, TEXT)
  let x = bei[0] + (anker === 'end' ? -8 : 8)
  if (chip) {
    const b = 34, x0 = anker === 'end' ? x - b : x
    o.push(`<rect x="${f1(x0)}" y="${f1(bei[1] - 13)}" width="${b}" height="26" rx="5" fill="${AKZENT}"/>`)
    text(o, x0 + b / 2, bei[1] + 1, chip, { g: 16, farbe: '#fff', an: 'middle', fett: true })
    x = anker === 'end' ? x0 - 8 : x0 + b + 8
  }
  for (const [i, z] of [].concat(t).entries()) text(o, x, bei[1] + i * 22, z, { an: anker })
}
export const nummer = (o, x, y, t, { r = 15, fill = TEXT } = {}) => {
  kreis(o, x, y, r, fill); text(o, x, y + 1, t, { g: 16, farbe: '#fff', an: 'middle', fett: true })
}
export const pfeil = (o, a, b, farbe = AKZENT) => {
  const d = Math.hypot(b[0] - a[0], b[1] - a[1]), u = [(b[0] - a[0]) / d, (b[1] - a[1]) / d], n = [-u[1], u[0]]
  linie(o, a, [b[0] - u[0] * 14, b[1] - u[1] * 14], { farbe, w: 5 })
  poly(o, [b, [b[0] - u[0] * 20 + n[0] * 10, b[1] - u[1] * 20 + n[1] * 10], [b[0] - u[0] * 20 - n[0] * 10, b[1] - u[1] * 20 - n[1] * 10]], farbe)
}
export const nord = (o, x, y) => {
  poly(o, [[x, y - 24], [x + 10, y + 8], [x, y], [x - 10, y + 8]], TEXT); text(o, x, y + 24, 'N', { an: 'middle', fett: true })
}
export const legende = (o, x, y, teile) => {
  for (const [fill, rand, t] of teile) {
    rect(o, x, y - 9, x + 28, y + 9, fill, rand, 1.4); text(o, x + 36, y, t, { g: 17 }); x += 36 + t.length * 8.8 + 34
  }
}
/** Blatt + Ausschnitte [Titel, x, y, Breite, Höhe]: die App zeigt je Bild einen Ausschnitt groß, sonst wäre alles winzig */
export const blatt = (o, h, step, bilder) => ({ bilder, svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${VW} ${Math.round(h)}" width="${VW}" height="${Math.round(h)}" font-family="Archivo, 'Helvetica Neue', Arial, sans-serif">`
  + `<rect width="${VW}" height="${Math.round(h)}" fill="${C.papier}"/>${o.join('\n')}`
  + `<text x="${M}" y="${Math.round(h) - 18}" font-size="15" fill="${C.mass}">${esc(step.id)} · Maße in cm, aus dem Revit-Modell</text></svg>` })

/** Wände mit Türen und Fenstern als blasser Untergrund, damit man sofort sieht, wo man im Haus ist */
export function grundriss(o, exp, px, py) {
  const tueren = []
  for (const w of exp.module.filter((m) => m.typ === 'wand' && m.achse && m.achse.start)) {
    const a = w.achse.start, e = w.achse.ende, L = Math.hypot(e[0] - a[0], e[1] - a[1]), u = [(e[0] - a[0]) / L, (e[1] - a[1]) / L]
    const t = (w.rahmentiefe || 100) / 2, n = [-u[1], u[0]]
    const stueck = (s0, s1, fill, rand) => poly(o, [[s0, -t], [s1, -t], [s1, t], [s0, t]].map(([s, q]) => [px(a[0] + u[0] * s + n[0] * q), py(a[1] + u[1] * s + n[1] * q)]), fill, rand, 0.8)
    let s = 0
    for (const f of [...(w.oeffnungen || [])].sort((p, q) => p.u0 - q.u0)) {
      stueck(s, f.u0, '#cfc7bb', C.wand); stueck(f.u0, f.u1, '#fff', C.wand); s = f.u1
      if (/Haust/.test(f.name || '')) tueren.push([a[0] + u[0] * (f.u0 + f.u1) / 2, a[1] + u[1] * (f.u0 + f.u1) / 2])
    }
    stueck(s, L, '#cfc7bb', C.wand)
  }
  return tueren
}
/** Außenkanten der Wandrahmen: darauf beziehen sich alle Maße (die Holzfaser außen kommt erst später) */
export function rahmen(exp) {
  const pts = exp.bauteile.filter((b) => /^W\d+$/.test(b.modul) && b.lage && b.bauteilart === 'Schwelle/Rähm').flatMap((b) => {
    const { ursprung: o, x, y, z } = b.lage
    return [0, b.laenge].flatMap((p) => [0, b.b].flatMap((q) => [0, b.h].map((t) => [0, 1, 2].map((i) => o[i] + x[i] * p + y[i] * q + z[i] * t))))
  })
  return bbox(pts)
}
export const rolle = (plan, r) => plan.teile.filter((t) => t.b.rolle === r)
export const mx = (t) => (t.sh.box.x0 + t.sh.box.x1) / 2
export const himmel = (o, px, py, h, d = 26) => {
  text(o, px(h.x0 + 0.42 * (h.x1 - h.x0)), py(h.y1) - d, 'Nordwand', { g: 19, an: 'middle', farbe: '#6b5a48' })
  text(o, px(h.x0 + 0.42 * (h.x1 - h.x0)), py(h.y0) + d, 'Südwand', { g: 19, an: 'middle', farbe: '#6b5a48' })
}
