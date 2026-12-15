/**
 * Schrägstützen im Bauzustand – fürs ganze Haus geplant, damit jede Wandszene dieselben Stützen zeigt
 * (Felix 15.12.2026: Stützen dürfen nicht im Nichts enden, nicht kollidieren und nur so lange stehen wie nötig).
 *
 * Regeln:
 * - Kopf an einem Ständer (auf 70 % der Höhe, an der Ständerfläche), Fuß auf der Bodenplatte (Fußklotz).
 * - Die Stütze schneidet keinen Rahmen einer Wand, die während ihrer Standzeit steht, und keine andere Stütze.
 * - Eine Wand ist „gehalten“, sobald sie über Eck (rechtwinklig) mit einer stehenden Wand verschraubt ist
 *   (Wand-an-Wand-Knoten, Schritt „befestigen“ der späteren der beiden). Dann kommen ihre Stützen ab.
 *   Wände ohne Eckverbindung behalten die Stützen bis nach ihrem Befestigen (bisherige Regel).
 *
 * Alle Koordinaten in mm wie im Export (x, y Grundriss, z Höhe).
 */
import { buildingFootprint } from '../data/biyExport'

const HOLZ = new Set(['Ständer', 'Schwelle/Rähm', 'Sturz/Riegel'])
const cache = new WeakMap()

const dot2 = (a, b) => a[0] * b[0] + a[1] * b[1]

function corners(b) {
  const r = []
  for (const a of [0, b.laenge]) for (const c of [0, b.b]) for (const d of [0, b.h]) {
    r.push([0, 1, 2].map((i) => b.lage.ursprung[i] + b.lage.x[i] * a + b.lage.y[i] * c + b.lage.z[i] * d))
  }
  return r
}

function inPoly(x, y, poly) {
  let c = false
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i], [xj, yj] = poly[j]
    if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) c = !c
  }
  return c
}

/** Wandrahmen im Wandsystem: u entlang der Achse, w Richtung außen (mm) */
function wallFrames(exp) {
  const out = new Map()
  for (const m of exp.module.filter((x) => (x.typ || 'wand') === 'wand' && x.achse)) {
    const s = m.achse.start, e = m.achse.ende
    const L = Math.hypot(e[0] - s[0], e[1] - s[1])
    if (!L) continue
    const dir = [(e[0] - s[0]) / L, (e[1] - s[1]) / L], o = m.aussen || [-dir[1], dir[0], 0]
    const holz = exp.bauteile.filter((b) => b.modul === m.id && b.lage && HOLZ.has(b.bauteilart))
    if (!holz.length) continue
    const loc = (p) => [dot2([p[0] - s[0], p[1] - s[1]], dir), dot2([p[0] - s[0], p[1] - s[1]], o), p[2] - s[2]]
    const pts = holz.flatMap(corners).map(loc)
    const fr = { u0: Math.min(...pts.map((q) => q[0])), u1: Math.max(...pts.map((q) => q[0])),
      w0: Math.min(...pts.map((q) => q[1])), w1: Math.max(...pts.map((q) => q[1])),
      z0: Math.min(...pts.map((q) => q[2])), z1: Math.max(...pts.map((q) => q[2])) }
    const studs = holz.filter((b) => b.bauteilart === 'Ständer').map((b) => {
      const q = corners(b).map(loc)
      return { u: (Math.min(...q.map((v) => v[0])) + Math.max(...q.map((v) => v[0]))) / 2, h: Math.max(...q.map((v) => v[2])) - Math.min(...q.map((v) => v[2])) }
    })
    const hmax = Math.max(0, ...studs.map((x) => x.h))
    const voll = [...new Set(studs.filter((x) => x.h > 0.8 * hmax).map((x) => Math.round(x.u)))].sort((a, b) => a - b)
    const toWorld = (u, w, z) => [s[0] + dir[0] * u + o[0] * w, s[1] + dir[1] * u + o[1] * w, s[2] + z]
    // Grundriss-Rechteck des Rahmens (Weltkoordinaten, als 4 Ecken)
    const poly = [[fr.u0, fr.w0], [fr.u1, fr.w0], [fr.u1, fr.w1], [fr.u0, fr.w1]].map(([u, w]) => toWorld(u, w, 0).slice(0, 2))
    out.set(m.id, { id: m.id, art: m.art, dir, o, s, fr, voll, toWorld, loc, poly })
  }
  return out
}

function lfds(exp) {
  const auf = new Map(), bef = new Map(), steps = new Map()
  for (const st of exp.schritte) {
    if (st.lfd == null) continue
    if (!steps.has(st.modul)) steps.set(st.modul, [])
    steps.get(st.modul).push(st)
    if (st.vorlage === 'wand.aufrichten') auf.set(st.modul, st.lfd)
    if (st.vorlage === 'wand.befestigen') bef.set(st.modul, st.lfd)
  }
  steps.forEach((l) => l.sort((a, b) => a.lfd - b.lfd))
  return { auf, bef, steps }
}

/** Liegt der Punkt (Welt, Grundriss) im Rahmen von f? (Toleranz mm) */
function inFrame(f, p, tol = 2) {
  const q = [p[0] - f.s[0], p[1] - f.s[1]]
  const u = dot2(q, f.dir), w = dot2(q, f.o)
  return u >= f.fr.u0 - tol && u <= f.fr.u1 + tol && w >= f.fr.w0 - tol && w <= f.fr.w1 + tol
}

/** Eckverbindungen und Zeitpunkt „gehalten“ je Wand */
function holdTimes(frames, t) {
  const held = new Map(), partner = new Map()
  for (const a of frames.values()) {
    const wm = (a.fr.w0 + a.fr.w1) / 2, zm = (a.fr.z0 + a.fr.z1) / 2
    for (const [u, sg] of [[a.fr.u0, -1], [a.fr.u1, 1]]) {
      const p = a.toWorld(u + sg * 30, wm, zm)
      for (const b of frames.values()) {
        if (b.id === a.id || !inFrame(b, p)) continue
        if (Math.abs(dot2(a.dir, b.dir)) > 0.2) continue // Elementstoß in einer Flucht: hält nicht gegen Kippen
        const ba = t.bef.get(a.id), bb = t.bef.get(b.id)
        if (ba == null || bb == null) continue
        const at = Math.max(ba, bb)
        for (const [x, y] of [[a.id, b.id], [b.id, a.id]]) {
          if (!held.has(x) || at < held.get(x)) { held.set(x, at); partner.set(x, y) }
        }
      }
    }
  }
  return { held, partner }
}

/** Abstand zweier Strecken (3D, mm), grob über Stützstellen */
function segDist(a0, a1, b0, b1) {
  let best = Infinity
  const N = 16
  for (let i = 0; i <= N; i++) {
    const p = a0.map((v, k) => v + (a1[k] - v) * (i / N))
    for (let j = 0; j <= N; j++) {
      const q = b0.map((v, k) => v + (b1[k] - v) * (j / N))
      best = Math.min(best, Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]))
    }
  }
  return best
}

/** Schneidet die Strecke den Rahmen f (Quader im Wandsystem, um r vergrößert)? */
function segHitsFrame(f, a, b, r = 45) {
  const N = 24
  for (let i = 0; i <= N; i++) {
    const p = a.map((v, k) => v + (b[k] - v) * (i / N))
    const [u, w, z] = f.loc(p)
    if (u > f.fr.u0 - r && u < f.fr.u1 + r && w > f.fr.w0 - r && w < f.fr.w1 + r && z > f.fr.z0 - r && z < f.fr.z1 + r) return true
  }
  return false
}

/**
 * Stützen aller Wände. -> { braces: Map(wandId -> [{ top, foot, von, bis }]), held: Map, partner: Map, fehler: Map(wandId -> text) }
 * von/bis = laufende Schrittnummern: sichtbar für von <= lfd < bis.
 */
export function houseBracing(exp) {
  if (cache.has(exp)) return cache.get(exp)
  const frames = wallFrames(exp)
  const t = lfds(exp)
  const { held, partner } = holdTimes(frames, t)
  const fp = buildingFootprint(exp)
  const slab = fp && fp.platte ? { poly: fp.platte.kontur, holes: fp.platte.aussparungen || [] }
    : fp ? { poly: [[fp.min[0], fp.min[1]], [fp.max[0], fp.min[1]], [fp.max[0], fp.max[1]], [fp.min[0], fp.max[1]]], holes: [] } : null
  const onSlab = (x, y, r = 150) => !slab || [[0, 0], [r, 0], [-r, 0], [0, r], [0, -r]]
    .every(([dx, dy]) => inPoly(x + dx, y + dy, slab.poly) && !slab.holes.some((h) => inPoly(x + dx, y + dy, h)))

  const order = [...frames.values()].filter((f) => t.auf.has(f.id)).sort((a, b) => t.auf.get(a.id) - t.auf.get(b.id))
  const braces = new Map(), fehler = new Map(), placed = []
  for (const f of order) {
    const von = t.auf.get(f.id)
    let bis = held.get(f.id)
    if (bis == null) { // ohne Eckverbindung: bis zum ersten eigenen Schritt nach dem Befestigen
      const st = t.steps.get(f.id) || [], b = t.bef.get(f.id)
      const next = st.find((s) => b != null && s.lfd > b)
      bis = next ? next.lfd : Infinity
    }
    // Rahmen, die während der Standzeit stehen (auch später aufgerichtete)
    const others = order.filter((g) => g.id !== f.id && t.auf.get(g.id) < bis)
    const conflict = placed.filter((p) => p.von < bis && von < p.bis)
    const H = f.fr.z1 - f.fr.z0, len = f.fr.u1 - f.fr.u0
    const targets = len < 1500 ? [f.fr.u0 + len / 2] : [f.fr.u0 + Math.min(600, len * 0.2), f.fr.u1 - Math.min(600, len * 0.2)]
    const list = []
    for (const ut of targets) {
      const studs = (f.voll.length ? f.voll : [ut]).slice().sort((a, b) => Math.abs(a - ut) - Math.abs(b - ut))
      let g = null
      search: for (const su of studs) {
        if (list.some((x) => Math.abs(x.u - su) < 300)) continue
        for (const side of [-1, 1]) { // erst innen (gegen außen), dann außen
          const wf = side < 0 ? f.fr.w0 : f.fr.w1
          for (const k of [0.75, 0.6, 0.45]) {
            const top = f.toWorld(su, wf + side * 35, f.fr.z0 + 0.7 * H)
            const foot = f.toWorld(su, wf + side * H * k, 30) // Fußklotz auf der Platte (Wandunterkante)
            if (!onSlab(foot[0], foot[1])) continue
            if (others.some((o) => segHitsFrame(o, top, foot))) continue
            if (conflict.some((p) => segDist(top, foot, p.top, p.foot) < 90)) continue
            if (list.some((p) => segDist(top, foot, p.top, p.foot) < 90)) continue
            g = { u: su, top, foot, side }
            break search
          }
        }
      }
      if (g) list.push(g)
    }
    if (list.length < targets.length) fehler.set(f.id, `Für ${targets.length - list.length} Schrägstütze(n) gibt es keinen Platz: Fuß nicht auf der Platte oder im Weg einer anderen Wand/Stütze.`)
    const out = list.map((g) => ({ ...g, von, bis }))
    out.forEach((p) => placed.push(p))
    braces.set(f.id, out)
  }
  const res = { braces, held, partner, fehler }
  cache.set(exp, res)
  return res
}
