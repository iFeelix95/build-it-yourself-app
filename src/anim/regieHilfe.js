/** Gemeinsame Helfer der Drehbücher (dachRegie.js, dachRegie2.js): Lage und Seiten von Bauteilen in Revit-mm, ohne Three.js */
import { cm } from './stepPlan.js'

/** Maß in cm mit zwei Stellen, wo es darauf ankommt (31,25 statt 31,3) */
export const cm2 = (mm) => (Math.round(mm * 10) / 100).toLocaleString('de-DE', { maximumFractionDigits: 2 })

export const box = (b) => {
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
