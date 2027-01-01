/** Gemeinsame Helfer der Drehbücher (dachRegie.js, dachRegie2.js): Lage und Seiten von Bauteilen in Revit-mm, ohne Three.js */
import { cm } from './stepPlan.js'

/** Maß in cm mit zwei Stellen, wo es darauf ankommt (31,25 statt 31,3) */
export const cm2 = (mm) => (Math.round(mm * 10) / 100).toLocaleString('de-DE', { maximumFractionDigits: 2 })

export const box = (b) => {
  if (!b.lage && b.profil) { // schräg geschnittenes Holz (Seitenwände Gartenstudio): Kontur in y/z, Dicke in x
    const ys = b.profil.punkte.map((p) => p[0]), zs = b.profil.punkte.map((p) => p[1])
    return { lo: [b.profil.von, Math.min(...ys), Math.min(...zs)], hi: [b.profil.bis, Math.max(...ys), Math.max(...zs)] }
  }
  const { ursprung: o, x, y, z } = b.lage
  const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]
  for (const p of [0, b.laenge]) for (const q of [0, b.b]) for (const r of [0, b.h]) {
    for (let i = 0; i < 3; i++) {
      const v = o[i] + x[i] * p + y[i] * q + z[i] * r
      lo[i] = Math.min(lo[i], v); hi[i] = Math.max(hi[i], v)
    }
  }
  return { lo, hi, x: (lo[0] + hi[0]) / 2 }
}

/** Seite eines Gerüstteils aus seiner Lage */
export function geruestSeite(b, haus) {
  const pts = [...(b.teile.zyl || []).flatMap((z) => [z.slice(0, 3), z.slice(3, 6)])]
  const m = [0, 1].map((i) => (Math.min(...pts.map((p) => p[i])) + Math.max(...pts.map((p) => p[i]))) / 2)
  if (m[0] < haus.x0) return 'West'
  if (m[0] > haus.x1) return 'Ost'
  return m[1] < haus.y0 ? 'Süd' : 'Nord'
}

/** Standplätze auf dem Gerüst (Füße), aus den Belägen im Modell */
export function belag(teile, seite, haus) {
  const q = teile.filter((b) => b.rolle === 'GRF' && geruestSeite(b, haus) === seite).flatMap((b) => b.teile.quader || [])
  const top = Math.min(...q.filter((k) => Math.abs(k[14] - 50) < 1 || Math.abs(k[13] - 50) < 1 || Math.abs(k[12] - 50) < 1).map((k) => k[2] + 50).filter((z) => z > 500))
  return Number.isFinite(top) ? top : 1750
}

/** Schwerpunkt eines Bauteils (Profil, Quader-Lage oder Einzelteile) */
export function mitte(b) {
  if (b.profil) {
    const u = b.profil.punkte.map((p) => p[0]), z = b.profil.punkte.map((p) => p[1])
    return [(b.profil.von + b.profil.bis) / 2, (Math.min(...u) + Math.max(...u)) / 2, (Math.min(...z) + Math.max(...z)) / 2]
  }
  const t = b.teile
  if (!t) { const q = box(b); return [0, 1, 2].map((i) => (q.lo[i] + q.hi[i]) / 2) }
  const pts = (t.zyl || []).length ? t.zyl.flatMap((q) => [q.slice(0, 3), q.slice(3, 6)]) : t.quader.map(quaderMitte)
  return [0, 1, 2].map((i) => (Math.min(...pts.map((p) => p[i])) + Math.max(...pts.map((p) => p[i]))) / 2)
}
export const quaderMitte = (q) => [0, 1, 2].map((i) => q[i] + (q[3 + i] * q[12] + q[6 + i] * q[13] + q[9 + i] * q[14]) / 2)

/** Bauteile von West nach Ost, mit Schwerpunkt m */
export const nachX = (l) => l.map((b) => ({ b, m: mitte(b) })).sort((a, c) => a.m[0] - c.m[0])

/**
 * Dachflächen aus den Sparren: P(x, t, o) = Punkt t mm vom Sparrenfuß aufwärts, o mm über der Sparrenoberkante;
 * T(punkt) = Umkehrung. Süd und Nord aus denselben Formeln, Nord gespiegelt.
 */
export function dach(h, alle) {
  const sp = nachX(alle.filter((b) => b.rolle === 'SP')), mid = (h.y0 + h.y1) / 2
  const sued = sp.filter((q) => q.m[1] < mid), p = sued[0].b.profil.punkte
  const fuss = p.reduce((a, q) => (q[0] < a[0] - 1 || (Math.abs(q[0] - a[0]) < 1 && q[1] > a[1]) ? q : a)), first = p.reduce((a, q) => (q[1] > a[1] ? q : a))
  const L = Math.hypot(first[0] - fuss[0], first[1] - fuss[1]), c = (first[0] - fuss[0]) / L, s = (first[1] - fuss[1]) / L
  const ger = alle.filter((b) => b.rolle === 'GRF'), zg = ger.length ? belag(ger, 'Süd', h) : h.z1 - 1000
  const xs = sued.map((q) => q.m[0]), alsSeite = (nord) => {
    const Y = (y) => (nord ? h.y0 + h.y1 - y : y), v = nord ? -1 : 1
    const P = (x, t, o = 0) => [x, Y(fuss[0] + t * c - o * s), fuss[1] + t * s + o * c]
    return {
      nord, v, Y, P, name: nord ? 'Nord' : 'Süd',
      /** t und o eines Punktes auf dieser Dachseite */
      T: (q) => { const y = Y(q[1]) - fuss[0], z = q[2] - fuss[1]; return [y * c + z * s, -y * s + z * c] },
      von: (l) => l.filter((b) => (mitte(b)[1] > mid) === nord),
      hoch: (o) => [0, -v * o * s, o * c], // Versatz senkrecht zur Dachfläche
      weit: { pos: [h.x0 - 2600, Y(h.y0 - 7600), 8800], ziel: [h.x0 + 4700, Y(h.y0 + 2500), 3150] },
      traufe: { pos: [h.x0 - 1500, Y(h.y0 - 4300), 4300], ziel: [h.x0 + 2500, Y(h.y0 - 300), 2850] },
      ohne: [nord ? 'Nord' : 'Süd'],
      stand: (nr, x) => ({ nr, pos: [x, Y(h.y0 - 820), zg], blick: [x, Y(h.y0)] }),
      auf: (nr, x, t, o) => ({ nr, pos: P(x, t, o), blick: P(x, t + 500, o) }),
      leiter: (x, o, t1 = L - 100, ab = 0) => ({ a: P(x, 150, o + 30), b: P(x, t1, o + 30), ab }),
    }
  }
  return { L, c, s, first: first[1], mid, xs, fuss, zg, sued: alsSeite(false), nord: alsSeite(true) }
}

/**
 * Umriss einer Platte (l × w) mit Ausschnitten [{ u0, u1, v0, v1 }], auch am Rand oder über Eck: [Außenkontur, ...Löcher].
 * Ein Umriss statt vieler Rechtecke, damit im Bild und in der Zeichnung keine Fugen entstehen, die es nicht gibt.
 */
export function plattenUmriss(l, w, cuts) {
  const werte = (ende, k) => [...new Set([0, ende, ...cuts.flatMap((c) => [c[k + '0'], c[k + '1']])])].filter((v) => v >= 0 && v <= ende).sort((a, b) => a - b)
  const U = werte(l, 'u'), V = werte(w, 'v')
  const voll = (i, j) => i >= 0 && j >= 0 && i < U.length - 1 && j < V.length - 1
    && !cuts.some((c) => (U[i] + U[i + 1]) / 2 > c.u0 && (U[i] + U[i + 1]) / 2 < c.u1 && (V[j] + V[j + 1]) / 2 > c.v0 && (V[j] + V[j + 1]) / 2 < c.v1)
  const von = new Map() // Kanten der gefüllten Zellen, gegen den Uhrzeigersinn
  const kante = (a, b, c, d) => { const k = `${a},${b}`; if (!von.has(k)) von.set(k, []); von.get(k).push([c, d]) }
  for (let i = 0; i < U.length - 1; i++) for (let j = 0; j < V.length - 1; j++) {
    if (!voll(i, j)) continue
    if (!voll(i, j - 1)) kante(i, j, i + 1, j)
    if (!voll(i + 1, j)) kante(i + 1, j, i + 1, j + 1)
    if (!voll(i, j + 1)) kante(i + 1, j + 1, i, j + 1)
    if (!voll(i - 1, j)) kante(i, j + 1, i, j)
  }
  const ringe = []
  while (von.size) {
    const start = von.keys().next().value, ring = []
    let k = start
    do {
      const [i, j] = k.split(',').map(Number), n = von.get(k)
      ring.push([U[i], V[j]])
      const z = n.pop(); if (!n.length) von.delete(k)
      k = `${z[0]},${z[1]}`
    } while (k !== start && von.has(k))
    ringe.push(ring.filter((p, i) => { const a = ring[(i + ring.length - 1) % ring.length], b = ring[(i + 1) % ring.length]; return (p[0] - a[0]) * (b[1] - p[1]) !== (p[1] - a[1]) * (b[0] - p[0]) }))
  }
  const flaeche = (r) => Math.abs(r.reduce((s, p, i) => { const q = r[(i + 1) % r.length]; return s + p[0] * q[1] - q[0] * p[1] }, 0))
  return ringe.sort((a, b) => flaeche(b) - flaeche(a))
}

/**
 * Wand in eigenen Koordinaten (mm), von der Raumseite aus gesehen: u = von links nach rechts, s = von der Außenkante des
 * Rahmens nach innen, z = über Unterkante Schwelle. P(u, s, z) → Revit-Punkt; L(u, s, z) = derselbe Punkt des Rahmens,
 * solange er vor dem Aufrichten liegt (Rähm zur Hausmitte, gedreht um die Innenkante der unteren Schwelle).
 */
export function wandLokal(exp, modul) {
  const m = exp.module.find((q) => q.id === modul), teile = exp.bauteile.filter((b) => b.modul === modul)
  const holz = teile.filter((b) => (b.lage || b.profil) && b.bauteilart !== 'Verbindungsmittel' && !/^P[IA]$/.test(b.rolle))
  if (!m || !m.aussen || !holz.length) return null
  // Innenwand: rein = Seite, auf der der Rahmen liegt; dort sitzen auch die Unterleghölzer
  const ulh = m.art === 'IW' && teile.find((b) => b.rolle === 'ULH' && b.teile)
  const seite = !ulh ? -1 : Math.sign(ulh.teile.quader.reduce((a, q) => a + [0, 1].reduce((c, i) => c + (q[i] + (q[3 + i] * q[12] + q[6 + i] * q[13]) / 2 - (box(holz[0]).lo[i] + box(holz[0]).hi[i]) / 2) * m.aussen[i], 0), 0)) || -1
  const rein = m.aussen.map((v) => seite * v), d = [-rein[1], rein[0], 0] // Blick nach außen, rechts = d
  const punkt = (a, b) => a[0] * b[0] + a[1] * b[1]
  const ecken = holz.flatMap((b) => { const q = box(b); return [q.lo, q.hi] })
  const u0 = Math.min(...ecken.map((p) => punkt(p, d))), s0 = Math.min(...ecken.map((p) => punkt(p, rein)))
  const tief = Math.max(...ecken.map((p) => punkt(p, rein))) - s0
  const P = (u, s, z) => [0, 1].map((i) => d[i] * (u0 + u) + rein[i] * (s0 + s)).concat(z)
  const zp = holz.some((b) => b.rolle === 'BP' && box(b).lo[2] > 40) ? 80 : 0 // Oberkante untere Schwelle; mit nur einer Schwelle (Gartenstudio) liegt der Rahmen direkt auf dem Boden
  // Ist der Raum schmaler als die Wand hoch, liegt der Rahmen schräg auf Böcken: neigung = Winkel zum Boden
  const bok = teile.find((b) => b.rolle === 'BOK' && b.teile), neigung = !bok ? 0 : (() => {
    const q = bok.teile.quader[0], v = punkt(q.slice(0, 2).map((x, i) => x + (q[3 + i] * q[12] + q[6 + i] * q[13]) / 2), rein) - s0 - tief
    return Math.atan2(q[2] + Math.abs(q[5]) * q[12] + Math.abs(q[8]) * q[13] + Math.abs(q[11]) * q[14] - zp, v)
  })()
  const [cn, sn] = [Math.cos(neigung), Math.sin(neigung)]
  const L = (u, s, z) => P(u, tief + (z - zp) * cn - (tief - s) * sn, zp + (z - zp) * sn + (tief - s) * cn)
  const Q = (p) => [punkt(p, d) - u0, punkt(p, rein) - s0, p[2]]
  const richt = (u, s, z) => [d[0] * u + rein[0] * s, d[1] * u + rein[1] * s, z]
  const ort = (b) => { // Ausdehnung eines Bauteils (Holz, Platte, Einzelteile) in u, s, z
    const pts = b.lage || b.profil ? (({ lo, hi }) => [lo, hi])(box(b)) : [...(b.teile.zyl || []).flatMap((q) => [q.slice(0, 3), q.slice(3, 6)]),
      ...(b.teile.quader || []).flatMap((q) => [0, 1].flatMap((i) => [0, 1].flatMap((j) => [0, 1].map((k) => [0, 1, 2].map((a) => q[a] + i * q[3 + a] * q[12] + j * q[6 + a] * q[13] + k * q[9 + a] * q[14])))))]
    const q = pts.map(Q), g = (i, f) => f(...q.map((p) => p[i]))
    return { b, u0: g(0, Math.min), u1: g(0, Math.max), s0: g(1, Math.min), s1: g(1, Math.max), z0: g(2, Math.min), z1: g(2, Math.max), get u() { return (this.u0 + this.u1) / 2 } }
  }
  const nachbarn = [...(m.anschluesse_text || []).join(' ').matchAll(/\((W\d+)\)/g)].map((q) => q[1])
  return {
    m, modul, teile, P, L, Q, richt, neigung, ort, tief, zp, d, rein, nachbarn, nachbarnAW: nachbarn.filter((id) => (exp.module.find((q) => q.id === id) || {}).art === 'AW'), aw: m.art === 'AW',
    lang: Math.max(...ecken.map((p) => punkt(p, d))) - u0, H: Math.max(...ecken.map((p) => p[2])),
    achse: d, // Drehachse: positive Drehung legt den Rahmen nach innen um
    rolle: (...r) => teile.filter((b) => r.includes(b.rolle)).map(ort).sort((a, b) => a.u0 - b.u0 || a.z0 - b.z0),
  }
}

/** Achsparallele Hüllen aller Körper eines Bauteils: je Körper [[x0, x1], [y0, y1], [z0, z1]] */
export function raender(b) {
  const l = b.lage, qs = (b.teile && b.teile.quader) || (l ? [[...l.ursprung, ...l.x, ...l.y, ...l.z, b.laenge, b.b, b.h]] : [])
  return qs.map((q) => [0, 1, 2].map((i) => { const k = [0, 1, 2].map((n) => q[3 + 3 * n + i] * q[12 + n]); return [q[i] + k.reduce((t, v) => t + Math.min(0, v), 0), q[i] + k.reduce((t, v) => t + Math.max(0, v), 0)] }))
}

/**
 * Mineralwolle mit den Nischen für die Hohlwanddosen: wie ein Holz mit Kerben beschrieben, null ohne Dose im Feld.
 * vorher = nur die Dosen, die beim Dämmen schon sitzen (Plattenseite); sonst alle. Platz = Dose plus 5 mm ringsum.
 */
export function wolleNischen(b, exp, vorher = false) {
  const q = b.rolle === 'DGF' && b.teile && (b.teile.quader || []).length === 1 && b.teile.quader[0]
  if (!q) return null
  const lfd = (id) => (exp.schritte.find((s) => s.id === id) || {}).lfd ?? 0, e = [0, 1, 2].map((i) => q.slice(3 + 3 * i, 6 + 3 * i))
  const kerben = exp.bauteile.filter((d) => d.rolle === 'ELD' && d.modul === b.modul && (!vorher || lfd(d.schritt) < lfd(b.schritt))).map((d) => {
    const o = d.familie.orte[0], r = d.b / 2 + 5, z = o.slice(10, 13), k = [0, 1, 2].map((i) => {
      const m = [0, 1, 2].reduce((s, j) => s + (o[1 + j] - q[j]) * e[i][j], 0), v = [0, 1, 2].reduce((s, j) => s + z[j] * e[i][j], 0)
      return Math.abs(v) > 0.9 ? [m - (v > 0 ? d.laenge + 5 : 0), m + (v > 0 ? 0 : d.laenge + 5)] : [m - r, m + r]
    })
    return k.map(([a, c], i) => [Math.max(0, a), Math.min(q[12 + i], c)])
  }).filter((k) => k.every(([a, c]) => c - a > 5)).map(([u, v, t]) => ({ u0: u[0], u1: u[1], v0: v[0], v1: v[1], w0: t[0], w1: t[1] }))
  return kerben.length ? { ...b, teile: undefined, lage: { ursprung: q.slice(0, 3), x: e[0], y: e[1], z: e[2] }, laenge: q[12], b: q[13], h: q[14], kerben } : null
}

/** Quader mit Aussparungen (`kerben` = [{ u0, u1, v0, v1, w0, w1 }] in seinen eigenen Achsen, dürfen sich überlappen) als Quaderstücke [u0, u1, v0, v1, w0, w1] */
export function kerbStuecke(b) {
  const teile = (l, a, c, von, bis) => { const g = [...new Set([von, bis, ...l.flatMap((k) => [k[a], k[c]])])].filter((v) => v >= von && v <= bis).sort((p, q) => p - q); return g.slice(1).map((v, i) => [g[i], v, l.filter((k) => k[a] < v && k[c] > g[i])]) }
  return teile(b.kerben, 'u0', 'u1', 0, b.laenge).flatMap(([u0, u1, l]) => (!l.length ? [[u0, u1, 0, b.b, 0, b.h]] : teile(l, 'v0', 'v1', 0, b.b).flatMap(([v0, v1, m]) => (!m.length ? [[u0, u1, v0, v1, 0, b.h]] : teile(m, 'w0', 'w1', 0, b.h).filter((q) => !q[2].length).map(([w0, w1]) => [u0, u1, v0, v1, w0, w1])))))
}
