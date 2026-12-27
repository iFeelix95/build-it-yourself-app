/**
 * Zeichnet Bauteile aus dem Export als Ansicht oder Schnitt (SVG): die Grundlage der Blätter in dachPlaene2.js und
 * dachPlaene3.js. Formen, Lage und Maße kommen aus `profil`, `lage`, `teile` und den Bauteilfamilien, nichts wird
 * von Hand nachgezeichnet. Ein Schnitt schneidet jeden Körper wirklich auf (Welle des Dachsteins, Rinne, Traufblech).
 */
import { C, hull, quaderCorners } from './roofPlan.js'
import { kerbStuecke, plattenUmriss } from './regieHilfe.js'
import { AKZENT, TEXT, VW, M, kreis, linie, pfeil, poly, rect, text, titel } from './zeichnen.js'

const PLATTE = /^(DKP|GAP|GAL)$/ // Gipskarton an Decke und Außenwänden: Löcher und Ausschnitte mitzeichnen
const plus = (a, b, f = 1) => [a[0] + b[0] * f, a[1] + b[1] * f, a[2] + b[2] * f]
const kreuz = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]

/** Quader als Prisma; `achse` = Koordinate, entlang der extrudiert wird, wenn möglich (für saubere Schnitte) */
const prisma = (o, e, i) => { const [a, b] = [0, 1, 2].filter((k) => k !== i).map((k) => e[k]); return { basis: [o, plus(o, a), plus(plus(o, a), b), plus(o, b)], dir: e[i] } }

/** Rohrachse mit ausgerundeten Ecken */
export function bogen(p, radius) {
  if (!radius || p.length < 3) return p
  const out = [p[0]]
  for (let i = 1; i < p.length - 1; i++) {
    const v = [p[i - 1], p[i + 1]].map((q) => plus(q, p[i], -1)), l = v.map((q) => Math.hypot(...q)), [a, b] = v.map((q, j) => q.map((c) => c / l[j]))
    const t = Math.min(radius * Math.tan((Math.PI - Math.acos(a[0] * b[0] + a[1] * b[1] + a[2] * b[2])) / 2), l[0] * 0.98, l[1] * 0.49)
    const e = plus(p[i], a, t), f = plus(p[i], b, t)
    for (let j = 0; j <= 8; j++) { const s = j / 8; out.push([0, 1, 2].map((n) => (1 - s) ** 2 * e[n] + 2 * s * (1 - s) * p[i][n] + s * s * f[n])) }
  }
  return [...out, p[p.length - 1]]
}

/** Körper eines Bauteils in Revit-mm: Prismen {basis, dir}, Stäbe {a, b, d}. `nur` = Nummern der Einzelteile */
export function koerper(b, exp, { nur = null, achse = 0, geteilt = false } = {}) {
  if (b.profil) { const { von, bis, punkte } = b.profil; return [{ basis: punkte.map((p) => [von, p[0], p[1]]), dir: [bis - von, 0, 0] }] }
  const laengste = (e) => e.map((v, i) => [Math.abs(v[achse]), i]).sort((p, q) => q[0] - p[0])[0][1]
  if (b.lage && b.aussparungen && b.aussparungen.length) {
    const { ursprung, x, y, z } = b.lage, dir = z.map((q) => q * b.h), [rand, ...loecher] = plattenUmriss(b.laenge, b.b, b.aussparungen)
    return [{ basis: rand.map(([u, v]) => plus(plus(ursprung, x, u), y, v)), dir, loecher: loecher.map((r) => r.map(([u, v]) => plus(plus(ursprung, x, u), y, v))) }]
  }
  if (b.lage && b.kerben && b.kerben.length) return kerbStuecke(b).map(([u0, u1, v0, v1, w0, w1]) => {
    const { ursprung, x, y, z } = b.lage, e = [x.map((q) => q * (u1 - u0)), y.map((q) => q * (v1 - v0)), z.map((q) => q * (w1 - w0))]
    return prisma(plus(plus(plus(ursprung, x, u0), y, v0), z, w0), e, laengste(e))
  })
  if (b.lage) { const { ursprung, x, y, z } = b.lage, e = [x, y, z].map((v, i) => v.map((q) => q * [b.laenge, b.b, b.h][i])); return [prisma(ursprung, e, laengste(e))] }
  const out = [], fam = b.familie && b.familie.orte && exp.familien
  if (fam) {
    b.familie.orte.forEach((o, n) => {
      if (nur && !nur.includes(n)) return
      const f = exp.familien[o[0]], ax = [o.slice(4, 7), o.slice(7, 10), o.slice(10, 13)]
      const richt = (v) => [0, 1, 2].map((i) => ax[0][i] * v[0] + ax[1][i] * v[1] + ax[2][i] * v[2]), w = (p) => plus(o.slice(1, 4), richt(p))
      for (const k of f.koerper) {
        if (k.rohr) {
          const l = k.fest ? Math.hypot(...ax[1]) : 1, r = bogen(k.rohr, k.radius).map((q) => [q[0], q[1] / l, q[2]]) // feste Muffe streckt nicht mit
          if (r.length > 2) { out.push({ pfad: r.map(w), a: w(r[0]), b: w(r[r.length - 1]), d: k.d, n }); continue }
          for (let i = 1; i < r.length; i++) out.push({ a: w(r[i - 1]), b: w(r[i]), d: k.d, n })
          continue
        }
        const eck = (l) => l.map(([x, y]) => w(plus(plus(k.o, k.x, x), k.y, y))), dir = richt(kreuz(k.x, k.y).map((v) => v * k.dicke)), fe = (k.fenster || [])[0]
        const rund = PLATTE.test(b.rolle) ? (k.loecher || []).map(([x, y, d]) => Array.from({ length: 24 }, (_, i) => [x + (Math.cos((i * Math.PI) / 12) * d) / 2, y + (Math.sin((i * Math.PI) / 12) * d) / 2])) : []
        if (fe && geteilt) { // Schnitt durch die Platte: vier Stücke rings um den Ausschnitt
          const xs = k.kontur.map((q) => q[0]), ys = k.kontur.map((q) => q[1]), [a, c] = [Math.min(...xs), Math.max(...xs)], [u, o1] = [Math.min(...ys), Math.max(...ys)], [x0, y0, x1, y1] = fe
          for (const [p, q, r, t] of [[a, x0, u, o1], [x1, c, u, o1], [x0, x1, u, y0], [x0, x1, y1, o1]]) out.push({ basis: eck([[p, r], [q, r], [q, t], [p, t]]), dir, n })
          continue
        }
        const loecher = [...(fe ? [[[fe[0], fe[1]], [fe[2], fe[1]], [fe[2], fe[3]], [fe[0], fe[3]]]] : []), ...rund].map(eck)
        out.push({ basis: eck(k.kontur), dir, n, ...(loecher.length ? { loecher } : {}) })
      }
    })
  } else {
    for (const [n, q] of (b.teile.quader || []).entries()) {
      if (nur && !nur.includes(n)) continue
      if (q[15]) { out.push({ basis: q[15].map(([a, c]) => [0, 1, 2].map((i) => q[i] + q[3 + i] * a + q[6 + i] * c)), dir: q.slice(9, 12).map((v) => v * q[14]), n }); continue }
      const e = [0, 1, 2].map((i) => [0, 1, 2].map((j) => q[3 + 3 * i + j] * Math.max(q[12 + i], 1))); out.push({ ...prisma(q.slice(0, 3), e, laengste(e)), n })
    }
  }
  if (!fam || b.bauteilart === 'Winkelverbinder') for (const [n, z] of (b.teile.zyl || []).entries()) if (!nur || nur.includes(n)) out.push({ a: z.slice(0, 3), b: z.slice(3, 6), d: z[6] || 4, vm: true, n })
  return out
}

/** Ansichten: Punkt → [rechts, oben, Tiefe]; `achse` = geschnittene Koordinate, `tiefe` steigt zum Betrachter hin */
export const ANSICHT = {
  oben: { p: (q) => q, achse: 2 }, // Norden oben
  quer: { p: (q) => [q[1], q[2], q[0]], achse: 0 }, // Süd links, Nord rechts
  querOst: { p: (q) => [-q[1], q[2], -q[0]], achse: 0 }, // Giebel Ost vom Dachraum aus: Süd rechts
  sued: { p: (q) => [q[0], q[2], -q[1]], achse: 1 }, // von Süden: West links
  nord: { p: (q) => [-q[0], q[2], q[1]], achse: 1 }, // von Norden: Ost links
  west: { p: (q) => [-q[1], q[2], -q[0]], achse: 0 }, // von Westen: Nord links
  ost: { p: (q) => [q[1], q[2], q[0]], achse: 0 }, // von Osten: Süd links
}
/** Blick senkrecht auf eine Dachseite (von außen), Traufe unten. S = Dachseite aus regieHilfe.dach() */
export const aufDach = (S) => ({ p: (q) => { const [t, o] = S.T(q); return [S.v * q[0], t, o] }, achse: 0 })
/** Dachneigung waagerecht gelegt: Traufe links, First rechts, Dachoberseite oben */
export const flach = (S) => ({ p: (q) => { const [t, o] = S.T(q); return [t, o, q[0]] }, achse: 0 })
/** Blick entlang der Dachneigung nach oben: rechtwinkliger Schnitt durch Sparren, Latten, Steine */
export const stirn = (S) => ({ p: (q) => { const [t, o] = S.T(q); return [S.v * q[0], o, -t] }, achse: 1 })

/** Fläche, die eine Ebene (Tiefe = c) aus einem Prisma schneidet, als Liste von Polygonen [rechts, oben] */
function schnitt(k, p, c) {
  const B = k.basis.map(p), e = B.map((q, i) => { const r = p(plus(k.basis[i], k.dir)); return [r[0] - q[0], r[1] - q[1], r[2] - q[2]] })[0], n = B.length
  const tief = B.map((q) => q[2]), lo = Math.min(...tief), hi = Math.max(...tief), le = Math.hypot(...e)
  if (hi - lo < 0.6 * Math.abs(e[2]) || Math.abs(e[2]) > 0.7 * le) { // Extrusion durch die Schnittebene
    const t = (q) => (c - q[2]) / e[2], ts = B.map(t)
    if (Math.max(...ts) < 0 || Math.min(...ts) > 1) return []
    return [B.map((q, i) => { const f = Math.min(1, Math.max(0, ts[i])); return [q[0] + e[0] * f, q[1] + e[1] * f] })]
  }
  if (lo > c || hi < c) return []
  const s = []
  for (let i = 0; i < n; i++) { const a = B[i], b = B[(i + 1) % n]; if ((a[2] < c) !== (b[2] < c)) { const f = (c - a[2]) / (b[2] - a[2]); s.push([a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f]) } }
  s.sort((a, b) => a[1] - b[1] || a[0] - b[0])
  const out = []
  for (let i = 0; i + 1 < s.length; i += 2) out.push([s[i], s[i + 1], [s[i + 1][0] + e[0], s[i + 1][1] + e[1]], [s[i][0] + e[0], s[i][1] + e[1]]])
  return out
}

/** Farben je Materialgruppe: was in diesem Schritt dazukommt ist kräftig, alles andere blass */
const METALL = ['#8d9ba7', '#36424d'], FARBE = {
  jetzt: { DST: ['#cf6f4d', '#6d2614'], OGS: ['#b9573a', '#6d2614'], FST: ['#cf6f4d', '#6d2614'], FES: ['#b9573a', '#6d2614'], HFT: ['#c9a25c', C.jetztRand], UDP: ['#d9b36a', C.jetztRand],
    RIN: METALL, RVB: ['#5d6b77', '#26303a'], REN: ['#5d6b77', '#26303a'], RST: ['#5d6b77', '#26303a'], RHT: ['#4a78a8', '#1d3f63'], TBL: ['#4a78a8', '#1d3f63'], LGT: ['#4a78a8', '#1d3f63'], TKM: ['#444', '#111'], LFR: ['#4a78a8', '#1d3f63'], FLH: ['#4a78a8', '#1d3f63'], WRB: ['#4a78a8', '#1d3f63'], WV: METALL, MSC: METALL, RSC: METALL },
}
const TRINK = {
  'KATJA-125': ['#c9d4de', '#2b3238'], 'KATJA-AS-200': ['#8fb0cc', '#1d5fa8'], 'EPS-DEO-40': ['#f4f5f2', '#9aa0a0'], 'UPO-TECTO-30-2': ['#d5dade', '#23282d'], 'UPO-TECTO-DFE': ['#f4f5f2', '#9aa0a0'], 'DFP-10-64': ['#4a4f54', '#15181a'], 'RDS-10-150': ['#6fa3cf', '#1d5fa8'], 'FBH-RO-16x2': ['#e9682a', '#8c3610'],
  'ML-16-BODEN': ['#ffffff', '#6d6d6d'], 'ISO-16-9-BODEN-BLAU': ['#7fa9d8', '#1d5fa8'], 'ISO-16-9-BODEN-ROT': ['#e08a7d', '#a92f22'], 'FF-16-K': ['#e2c06a', '#7d5f17'], 'RSC-16-60': METALL, 'UPO-VARIO-S-7': ['#c3ccd4', '#36424d'], 'UPO-KLV-16': ['#e2c06a', '#7d5f17'], 'CAF-C25-F5': ['#d3cfc8', '#8f887d'],
  'ISO-20-4-BLAU': ['#7fa9d8', '#1d5fa8'], 'ISO-20-4-ROT': ['#e08a7d', '#a92f22'], 'FF-WW-20-RP12': ['#e2c06a', '#7d5f17'], 'KVH-C24-60x100': ['#e6d3b0', '#8a6a3c'], 'RSC-20': METALL, 'KVH-C24-60x80': ['#e6d3b0', '#8a6a3c'], 'GEB-DUOFIX-WC-112': ['#7fa9d8', '#1d4f86'], 'GEB-DUOFIX-WT-112': ['#7fa9d8', '#1d4f86'], 'GKBI-12.5': ['#cfe0c9', '#6f8f66'], 'RSC-50': METALL, 'ISO-16-9-BLAU': ['#7fa9d8', '#1d5fa8'], 'ISO-16-9-ROT': ['#e08a7d', '#a92f22'], 'FF-WW-16-RP12': ['#e2c06a', '#7d5f17'], 'MBL-625-120': ['#c3ccd4', '#36424d'],
  'ISO-25-4-BLAU': ['#7fa9d8', '#1d5fa8'], 'LAT-40-60': ['#e6d3b0', '#8a6a3c'], 'MPL-OSB22-750-1300': ['#e6d3b0', '#8a6a3c'], 'RSC-16': METALL, 'RSC-25': METALL, 'KH-16': ['#e2c06a', '#7d5f17'], 'KH-20': ['#e2c06a', '#7d5f17'], 'KH-25': ['#e2c06a', '#7d5f17'],
  'AH-POLAR': ['#e2c06a', '#7d5f17'], 'WZA-PLATZ': ['#d8d2c8', '#8b8072'], 'SYR-DRUFI-DFR': ['#e2c06a', '#7d5f17'], 'GAV-12': ['#e2c06a', '#7d5f17'], 'SIPH-WM-40': ['#ffffff', '#6d6d6d'], 'TRI-50': ['#ffffff', '#6d6d6d'],
  'GEB-DUOFIX-R-90120': ['#7fa9d8', '#1d4f86'], 'GEB-FUSS-R-L': METALL, 'GEB-SCHAL-R': ['#c9cdd0', '#5d6469'], 'GEB-ABL-CF30-L': ['#ffffff', '#4b4b4b'] }
export const farbeVon = (b, art) => (/^(TW|KW|TE|DU|VO|FB|AD)$/.test(b.modul) && !/^SCH/.test(b.material) ? TRINK[b.material] || (/^(TWR|KWR|TVR)$/.test(b.rolle) ? ['#ffffff', '#6d6d6d'] : ['#4a4f54', '#15181a']) : art === 'jetzt' ? FARBE.jetzt[b.rolle] || [C.jetzt, C.jetztRand] : art === 'leise' ? ['#ece7df', '#c4bbae'] : /^W\d/.test(b.modul) ? ['#cfc7bb', C.wand] : [C.vorher, C.vorherRand])

let clipNr = 0
/**
 * Ein Bild auf dem Blatt. f = Ausschnitt [links, unten, rechts, oben] in mm der Ansicht, w/h = Platz in Bildeinheiten.
 * Rückgabe k: zeichne(), mass(), hin(), nr(), pfeil(), schnur() nehmen Punkte in Revit-mm.
 */
export function bild(o, exp, { nr, t, sub, y, x = M + 60, oben = 60, ansicht, f, w = 1000, h = 700 }) {
  titel(o, String(nr), M, y + 40, t, sub)
  const s = Math.min(w / (f[2] - f[0]), h / (f[3] - f[1])), Y = y + 82 + oben, id = `bb${clipNr++}`
  const auf = ([u, v]) => [x + (u - f[0]) * s, Y + (f[3] - v) * s], p = (q) => auf(ansicht.p(q))
  const r = { x0: x, x1: x + (f[2] - f[0]) * s, y0: Y, y1: Y + (f[3] - f[1]) * s }
  o.push(`<clipPath id="${id}"><rect x="${r.x0.toFixed(1)}" y="${r.y0.toFixed(1)}" width="${(r.x1 - r.x0).toFixed(1)}" height="${(r.y1 - r.y0).toFixed(1)}"/></clipPath>`)
  const halo = (px, py, tx, opt = {}) => { const n = o.length; text(o, px, py, tx, opt); o[n] = o[n].replace('<text ', `<text paint-order="stroke" stroke="${C.papier}" stroke-width="6" stroke-linejoin="round" `) }
  const k = {
    ...r, s, p, auf, halo,
    /** Bauteile zeichnen: art 'jetzt' | 'vorher' | 'leise'; schnitt = Tiefe der Schnittebene (sonst Ansicht); farbe überschreibt */
    zeichne(teile, { art = 'vorher', schnitt: c = null, nur = null, farbe = null, rand = 1.6, deck = 1, strich = '', vm = true, tol = 45, kreise = false } = {}) {
      const liste = []
      for (const b of teile) for (const q of koerper(b, exp, { nur, achse: ansicht.achse === 2 ? 0 : ansicht.achse, geteilt: c != null })) {
        const [fi, ra] = farbe ? [].concat(farbe, C.jetztRand) : farbeVon(b, art)
        if (q.a) {
          if (q.vm && !vm) continue
          const A = ansicht.p(q.a), B = ansicht.p(q.b), a = auf(A), e = auf(B)
          if (c != null && (Math.min(A[2], B[2]) > c + tol || Math.max(A[2], B[2]) < c - tol)) continue
          const l = Math.hypot(a[0] - e[0], a[1] - e[1]), d = Math.max(q.d * s, 2.4), rot = q.vm && b.bauteilart !== 'Gerüst' && q.d <= 20 // dicker = Rohr, kein Verbinder
          liste.push([1e6 + Math.max(A[2], B[2]), (z) => {
            if (q.pfad) { // Bogen: ein Zug, sonst zerfällt die Rundung in Streifen
              const zug = (farbe, w) => z.push(`<polyline points="${q.pfad.map((v) => p(v).map((c) => c.toFixed(1)).join(',')).join(' ')}" fill="none" stroke="${farbe}" stroke-width="${w.toFixed(1)}" stroke-linejoin="round"/>`)
              zug(ra, d); if (d > 5) zug(fi, d - 3)
              return
            }
            if (!rot && kreise && l <= 1) { kreis(z, a[0], a[1], d / 2, fi, ra, 1.6); return } // Rohr von vorn
            if (!rot) { if (l > 1) linie(z, a, e, { farbe: ra, w: d }); if (l > 1 && d > 5) linie(z, a, e, { farbe: fi, w: d - 3 }); return }
            const m = art === 'jetzt' ? C.vm : '#a79c90'
            if (l < 1.6 * d) { kreis(z, a[0], a[1], Math.max(d * 0.9, 4.5), m, '#fff', 1); return }
            const n = [-(e[1] - a[1]) / l, (e[0] - a[0]) / l], kopf = Math.max(d * 1.1, 6)
            linie(z, a, e, { farbe: m, w: d }); linie(z, [a[0] - n[0] * kopf, a[1] - n[1] * kopf], [a[0] + n[0] * kopf, a[1] + n[1] * kopf], { farbe: m, w: Math.max(3, d * 0.6) })
          }])
          continue
        }
        const B = q.basis.map(ansicht.p), E = q.basis.map((g) => ansicht.p(plus(g, q.dir))), alle = [...B, ...E]
        const flaechen = c == null ? [hull(alle.map((g) => [g[0], g[1]]))] : schnitt(q, ansicht.p, c)
        // Ansicht genau in Extrusionsrichtung: echte Kontur statt Hülle
        const flach = c == null && Math.hypot(E[0][0] - B[0][0], E[0][1] - B[0][1]) < 1, stil = `${deck < 1 ? `fill-opacity="${deck}"` : ''}${strich ? ` stroke-dasharray="${strich}"` : ''}`
        if (flach) flaechen[0] = B.map((g) => [g[0], g[1]])
        const zug = (l) => `M${l.map((g) => auf(g).map((v) => v.toFixed(1)).join(',')).join('L')}Z`, loecher = flach && q.loecher ? q.loecher.map((l) => l.map(ansicht.p)) : [] // Fenster mitten in der Platte
        for (const fl of flaechen) if (fl.length > 2 && fl.some((g) => g[0] > f[0]) && fl.some((g) => g[0] < f[2]) && fl.some((g) => g[1] > f[1]) && fl.some((g) => g[1] < f[3])) {
          liste.push([Math.max(...alle.map((g) => g[2])), (z) => (loecher.length ? z.push(`<path d="${[fl, ...loecher].map(zug).join('')}" fill="${fi}" fill-rule="evenodd" stroke="${ra}" stroke-width="${rand}" stroke-linejoin="round" ${stil}/>`) : poly(z, fl.map(auf), fi, ra, rand, stil))])
        }
      }
      if (c == null) liste.sort((a, b) => a[0] - b[0])
      o.push(`<g clip-path="url(#${id})">`); for (const [, z] of liste) z(o); o.push('</g>')
      return k
    },
    /** Maß zwischen zwei Punkten, um `ab` Bildeinheiten rechtwinklig versetzt (positiv = nach oben, bei senkrechten Maßen nach links) */
    mass(a, b, t, { ab = 34, g = 18, seite = 1, roh = false } = {}) {
      let A = roh ? auf(a) : p(a), B = roh ? auf(b) : p(b)
      if (A[0] > B[0] + 0.5 || (Math.abs(A[0] - B[0]) <= 0.5 && A[1] < B[1])) [A, B] = [B, A]
      const l = Math.hypot(B[0] - A[0], B[1] - A[1]) || 1, u = [(B[0] - A[0]) / l, (B[1] - A[1]) / l], n = [u[1], -u[0]]
      const a1 = [A[0] + n[0] * ab, A[1] + n[1] * ab], b1 = [B[0] + n[0] * ab, B[1] + n[1] * ab], z = Math.sign(ab) || 1
      for (const [q, q1] of [[A, a1], [B, b1]]) if (Math.abs(ab) > 6) linie(o, [q[0] + n[0] * 4 * z, q[1] + n[1] * 4 * z], [q1[0] + n[0] * 8 * z, q1[1] + n[1] * 8 * z], { w: 0.9 })
      linie(o, a1, b1)
      for (const q of [a1, b1]) linie(o, [q[0] - u[0] * 6 - n[0] * 6, q[1] - u[1] * 6 - n[1] * 6], [q[0] + u[0] * 6 + n[0] * 6, q[1] + u[1] * 6 + n[1] * 6], { w: 2 })
      const breit = String(t).length * g * 0.56, eng = breit > l - 6, steil = Math.abs(u[1]) > 0.94
      const m = [(a1[0] + b1[0]) / 2, (a1[1] + b1[1]) / 2], d = seite * z * (g * 0.85)
      if (steil) halo(m[0] + (n[0] * d > 0 ? 11 : -11), m[1], t, { g, farbe: C.mass, an: n[0] * d > 0 ? 'start' : 'end', fett: true })
      else if (eng) halo(m[0] + n[0] * d, m[1] + n[1] * d, t, { g, farbe: C.mass, an: 'middle', fett: true })
      else halo(m[0] + n[0] * d, m[1] + n[1] * d, t, { g, farbe: C.mass, an: 'middle', fett: true, dreh: Math.abs(u[1]) > 0.02 ? Math.round(Math.atan2(u[1], u[0]) * 1800 / Math.PI) / 10 : 0 })
      return k
    },
    /** Beschriftung mit Hinweislinie; dx/dy = Versatz des Textes, chip = Bauteilbuchstabe */
    hin(an, dx, dy, t, { chip = null, roh = false } = {}) {
      const a = roh ? auf(an) : p(an), e = [a[0] + dx, a[1] + dy], li = dx < 0
      linie(o, a, e, { farbe: TEXT, w: 1.3 }); kreis(o, a[0], a[1], 4, TEXT, '#fff', 1)
      let q = e[0] + (li ? -8 : 8)
      if (chip) { const b0 = li ? q - 34 : q; rect(o, b0, e[1] - 13, b0 + 34, e[1] + 13, AKZENT, 'none', 0, 'rx="5"'); text(o, b0 + 17, e[1] + 1, chip, { g: 16, farbe: '#fff', an: 'middle', fett: true }); q = li ? b0 - 8 : b0 + 42 }
      for (const [i, z] of [].concat(t).entries()) halo(q, e[1] + i * 23, z, { an: li ? 'end' : 'start' })
      return k
    },
    nr(q, t, { r: rr = 16, fill = TEXT, roh = false } = {}) { const a = roh ? auf(q) : p(q); kreis(o, a[0], a[1], rr, fill, '#fff', 1.5); text(o, a[0], a[1] + 1, t, { g: String(t).length > 2 ? 13 : 16, farbe: '#fff', an: 'middle', fett: true }); return k },
    pfeil(a, b, t, { roh = false } = {}) {
      const A = roh ? auf(a) : p(a), B = roh ? auf(b) : p(b); pfeil(o, A, B)
      if (t) { const l = B[0] < A[0]; halo(A[0] + (Math.abs(B[0] - A[0]) < 5 ? 0 : l ? 10 : -10), A[1] + (Math.abs(B[0] - A[0]) < 5 ? 24 : 0), t, { g: 20, farbe: AKZENT, fett: true, an: Math.abs(B[0] - A[0]) < 5 ? 'middle' : l ? 'start' : 'end' }) }
      return k
    },
    schnur(a, b, { farbe = '#1d5fa8', w: ww = 2.4, strich = '12 7', roh = false } = {}) { linie(o, roh ? auf(a) : p(a), roh ? auf(b) : p(b), { farbe, w: ww, strich }); return k },
    label(q, t, opt = {}) { const a = opt.roh ? auf(q) : p(q); halo(a[0] + (opt.dx || 0), a[1] + (opt.dy || 0), t, { an: 'middle', ...opt }); return k },
  }
  return k
}

/** Kleine Tabelle; spalten = [Titel, Breite, Ausrichtung?]. Rückgabe: untere Kante */
export function tabelle(o, x, y, kopf, spalten, zeilen, { g = 18, zh = 28 } = {}) {
  text(o, x, y, kopf, { g: 20, fett: true })
  const B = spalten.reduce((a, q) => a + q[1], 0)
  let yy = y + 36, xx = x
  for (const [t, b, an = 'start'] of spalten) { text(o, an === 'end' ? xx + b - 12 : xx + 6, yy, t, { g: g - 2, farbe: '#6b5a48', an }); xx += b }
  linie(o, [x, yy + 15], [x + B, yy + 15], { farbe: TEXT, w: 1.6 })
  for (const [i, z] of zeilen.entries()) {
    yy += zh; if (i % 2) rect(o, x, yy - zh / 2 + 3, x + B, yy + zh / 2 + 3, '#f1ebe1')
    xx = x
    z.forEach((t, j) => { const [, b, an = 'start'] = spalten[j]; text(o, an === 'end' ? xx + b - 12 : xx + 6, yy + 3, t, { g, an, fett: j === 0 }); xx += b })
  }
  return yy + zh / 2 + 6
}
/** Merksätze mit Kästchen oder Punkt neben dem Bild */
export function liste(o, x, y, kopf, zeilen, { haken = false } = {}) {
  text(o, x, y, kopf, { g: 20, fett: true })
  let yy = y + 34
  for (const z of zeilen) {
    if (haken) rect(o, x, yy - 8, x + 16, yy + 8, '#fff', TEXT, 1.6); else kreis(o, x + 7, yy, 4, AKZENT)
    for (const [i, t] of [].concat(z).entries()) text(o, x + 28, yy + i * 23, t)
    yy += [].concat(z).length * 23 + 10
  }
  return yy
}
/** Bilder untereinander zu einem Blatt: bilder = [[Reiter, (y, nr) → untere Kante], …] */
export function stapel(o, bilder) {
  let y = 0; const tabs = []
  bilder.forEach(([tab, male], i) => { const e = Math.ceil(male(y, i + 1)) + 40; tabs.push([tab, 0, y, VW, e - y]); y = e })
  return { h: y + 30, tabs }
}
