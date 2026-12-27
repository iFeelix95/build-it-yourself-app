/**
 * Bewegte Bauteile gegen das Haus prüfen: Startlage, Weg und Zwischenplätze dürfen in keinem anderen Bauteil stecken.
 * Körper = Quader des Exports, Vergleich über Trennachsen (SAT). Einheiten Revit-mm.
 */
import { HALB, stueckKoerper } from '../src/anim/teileGeo.js'
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
const kreuz = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
const plus = (a, b, f = 1) => a.map((v, i) => v + b[i] * f)

const koerper = (o, x, y, z, l, b, h) => ({ m: [0, 1, 2].map((i) => o[i] + (x[i] * l + y[i] * b + z[i] * h) / 2), a: [x, y, z], h: [l / 2, b / 2, h / 2].map(Math.abs) })
/** Rechtwinklig ausgeklinkte Platte in Rechtecke zerlegen, sonst gilt die Hülle samt Ausschnitt als voll: [u0, u1, v0, v1] */
function streifen(kontur) {
  const us = [...new Set(kontur.map((q) => q[0]))].sort((a, b) => a - b), vs = kontur.map((q) => q[1]), n = kontur.length
  const winklig = n > 4 && n <= 40 && kontur.every((q, i) => { const r = kontur[(i + 1) % n]; return Math.abs(q[0] - r[0]) < 0.01 || Math.abs(q[1] - r[1]) < 0.01 })
  if (!winklig) return [[us[0], us[us.length - 1], Math.min(...vs), Math.max(...vs)]]
  return us.slice(1).flatMap((u1, i) => {
    const u0 = us[i], m = (u0 + u1) / 2
    const s = kontur.flatMap((q, j) => { const r = kontur[(j + 1) % n]; return (q[0] < m) !== (r[0] < m) ? [q[1]] : [] }).sort((a, b) => a - b)
    return s.flatMap((v, j) => (j % 2 ? [] : [[u0, u1, v, s[j + 1]]]))
  })
}
const cache = new Map()
/** Einzelkörper einer Familie statt ihrer Hülle: sonst macht ein Griff den ganzen Flügel dicker */
function ausFamilie(fam, o, mitRohr) {
  const ax = [4, 7, 10].map((i) => o.slice(i, i + 3)), dir = (v) => [0, 1, 2].map((i) => ax[0][i] * v[0] + ax[1][i] * v[1] + ax[2][i] * v[2])
  const rohre = !mitRohr ? [] : fam.koerper.filter((k) => k.rohr && k.wand).flatMap((k) => k.rohr.slice(1).map((e, i) => { // Rohre und Formteile: Quader im Kreisquerschnitt
    const l = k.fest ? Math.hypot(...ax[1]) : 1, w = (q) => plus(o.slice(1, 4), dir([q[0], q[1] / l, q[2]])), a = w(k.rohr[i]), v = plus(w(e), a, -1), n = Math.hypot(...v), x = v.map((c) => c / n)
    const h = Math.abs(x[2]) > 0.9 ? [1, 0, 0] : [0, 0, 1], y0 = kreuz(h, x), y = y0.map((c) => c / Math.hypot(...y0)), z = kreuz(x, y), s = k.d * 0.75
    return koerper(plus(plus(a, y, -s / 2), z, -s / 2), x, y, z, n, s, s)
  }))
  return [...rohre, ...fam.koerper.filter((k) => k.kontur).flatMap((k) => {
    const [u0, u1, v0, v1] = [0, 1].flatMap((i) => [Math.min, Math.max].map((f) => f(...k.kontur.map((q) => q[i]))))
    const teil = (a, b, c, e) => koerper(plus(o.slice(1, 4), dir(plus(plus(k.o, k.x, a), k.y, c))), dir(k.x), dir(k.y), dir(kreuz(k.x, k.y)), b - a, e - c, k.dicke)
    const l = k.deckel === undefined && (k.loecher || []).length === 1 && k.loecher[0][2] > 100 && k.loecher[0] // Halter um das Abflussstück: Ring aus vier Stücken
    if (l) { const r = l[2] / 2; return [teil(u0, Math.max(u0, l[0] - r), v0, v1), teil(Math.min(u1, l[0] + r), u1, v0, v1), teil(u0, u1, v0, l[1] - r), teil(u0, u1, l[1] + r, v1)] }
    const f = (k.fenster || [])[0] // Platte mit Fensterausschnitt: vier Stücke ringsum
    if (f) return [teil(u0, f[0], v0, v1), teil(f[2], u1, v0, v1), teil(f[0], f[2], v0, f[1]), teil(f[0], f[2], f[3], v1)]
    return streifen(k.kontur).map((q) => teil(...q))
  })]
}
export function koerperVon(b, familien) {
  if (!cache.has(b)) {
    const l = b.lage, orte = b.familie && b.familie.orte, fam = familien && orte && orte.length === 1 && familien[orte[0][0]]
    cache.set(b, fam && fam.koerper ? ausFamilie(fam, orte[0], /^AB[RF]$/.test(b.rolle)) : b.teile && b.teile.quader && b.teile.quader.length ? b.teile.quader.map((q) => koerper(q.slice(0, 3), q.slice(3, 6), q.slice(6, 9), q.slice(9, 12), q[12], q[13], q[14]))
      : l ? [koerper(l.ursprung, l.x, l.y, l.z, b.laenge, b.b, b.h)] : [])
  }
  return cache.get(b)
}
/** Nur das Unterteil oder das abnehmbare Teil einer Familie (Rohrschelle, Ablaufbogen am Waschtischelement) */
const haelfte = (b, familien, teil) => { const o = b.familie.orte[0]; return ausFamilie({ koerper: stueckKoerper(familien[o[0]], teil) }, o, /^AB[RF]$/.test(b.rolle)) }
const radius = (k) => Math.hypot(...k.h)

/** Eindringtiefe zweier Quader in mm (0 = getrennt) */
export function tiefe(p, q) {
  const d = plus(q.m, p.m, -1)
  if (Math.hypot(...d) > radius(p) + radius(q)) return 0
  let min = Infinity
  const achsen = [...p.a, ...q.a, ...p.a.flatMap((u) => q.a.map((v) => kreuz(u, v)))]
  for (const c of achsen) {
    const n = Math.hypot(...c)
    if (n < 1e-3) continue
    const e = c.map((v) => v / n)
    const s = p.a.reduce((t, u, i) => t + Math.abs(dot(u, e)) * p.h[i], 0) + q.a.reduce((t, u, i) => t + Math.abs(dot(u, e)) * q.h[i], 0) - Math.abs(dot(d, e))
    if (s <= 0) return 0
    min = Math.min(min, s)
  }
  return min
}

const dreh = (v, w) => [v[0] * Math.cos(w) - v[1] * Math.sin(w), v[0] * Math.sin(w) + v[1] * Math.cos(w), v[2]]
function bewegt(k, v, w, angel) {
  if (!w) return { ...k, m: plus(k.m, v) }
  return { m: plus(plus(dreh(plus(k.m, angel, -1), w), angel), v), a: k.a.map((u) => dreh(u, w)), h: k.h }
}

const sanft = (x) => 1 - Math.pow(1 - Math.min(1, Math.max(0, x)), 3)
const BEFESTIGT = /^(Verbindungsmittel|Zugverankerung|Gerüst|Mörtel|Hilfsmittel)$/ // Hilfsmittel (Stützen, Unterleghölzer) werden umgestellt und stehen nicht fest
const WEICH = /^(KLF|KLR|WRW|SPB|LBS|RSC|MAN|ELK|FBG|FBZ|FBB|FBL)$/ // Schüttung, Kabel, Klebeband, Folie, dünne Bleche und Manschetten geben nach, Rohrschellen klappen auf
const MIN = 12 // mm: darunter ist es Anliegen, Dichtband oder Maßtoleranz

/** Alle Stellen eines Drehbuchs, an denen ein bewegtes Teil in einem schon vorhandenen steckt */
export function kollisionen(buch, haus, familien) {
  const start = []; let t = 0
  for (const k of buch.kapitel) { start.push(t); t += k.dauer }
  const alle = buch.kapitel.flatMap((k, i) => (k.bewegungen || []).map((w) => ({ w, i, s: start[i] + w.start, e: start[i] + w.start + w.dauer })))
  const eigene = new Map()
  for (const q of alle) { const v = eigene.get(q.w.b); eigene.set(q.w.b, { s: Math.min(q.s, v ? v.s : Infinity), e: Math.max(q.e, v ? v.e : 0, ...(q.w.stationen || []).map((r) => start[r.kapitel ?? q.i] + r.start + r.dauer)), frei: q.w.stationen ? true : v && v.frei }) }
  const lose = (b) => BEFESTIGT.test(b.bauteilart) || WEICH.test(b.rolle)
  // Rahmen, die noch liegen (kippen), stehen bis zum Aufrichten nicht an ihrer Endlage
  const steht = new Map(); buch.kapitel.forEach((k, i) => (k.kippen || []).forEach((q) => steht.set(q.id, start[i] + q.start + q.dauer)))
  const auf = Math.max(0, ...steht.values()), modul = buch.kapitel.flatMap((k) => k.bewegungen || []).map((w) => w.b.modul)[0]
  const ruhend = haus.filter((b) => !eigene.has(b) && !lose(b)), funde = new Map()
  // Der Export führt Holzfaserplatten ohne ihre Ausschnitte: was in einer Fenster- oder Türöffnung bewegt wird, trifft sie nicht
  const loch = [...haus, ...eigene.keys()].filter((b) => /^(FEN|HTU|HST)$/.test(b.rolle)).map((b) => { const k = koerperVon(b, familien), g = (f, i) => f(...k.flatMap((q) => { const r = q.a.reduce((t, u, n) => t + Math.abs(u[i]) * q.h[n], 0); return [q.m[i] - r, q.m[i] + r] })); return [0, 1, 2].map((i) => [g(Math.min, i) - 40, g(Math.max, i) + 40]) })
  const imLoch = (k) => loch.some((l) => { const quer = l[0][1] - l[0][0] < l[1][1] - l[1][0] ? 0 : 1; return [1 - quer, 2].every((i) => k.m[i] > l[i][0] && k.m[i] < l[i][1]) && k.m[quer] > l[quer][0] - 1500 && k.m[quer] < l[quer][1] + 1500 })
  for (const { w, i, s, e } of alle) {
    if (!w.von || w.kipp || w.kippId || lose(w.b)) continue
    const ks = HALB.test(w.teil) ? haelfte(w.b, familien, w.teil) : koerperVon(w.b, familien), teil = w.teil === undefined || HALB.test(w.teil) ? ks : [].concat(w.teil).map((n) => ks[typeof n === 'string' ? +n.slice(1) : n]).filter(Boolean)
    const st = (w.stationen || []).map((q) => ({ s: start[q.kapitel ?? i] + q.start, e: start[q.kapitel ?? i] + q.start + q.dauer, v: q.lage, w: q.winkel || 0 }))
    const zeiten = [[s, e], ...st.map((q) => [q.s, q.e])].flatMap(([a, b]) => [0.05, 0.15, 0.3, 0.5, 0.75, 1].map((f) => a + f * (b - a)))
    const klappt = w.gelenk ? start[w.gelenk.stationen[0].kapitel ?? i] + w.gelenk.stationen[0].start : Infinity // ab da dreht sich das Teil um sein Gelenk, das kennt diese Prüfung nicht
    for (const tt of zeiten) {
      if (tt >= klappt) break
      let v, wi = w.winkel0 || 0
      if (st.length) { v = w.von; for (const q of st) { const f = sanft((tt - q.s) / (q.e - q.s)); if (f <= 0) break; v = v.map((c, n) => c + (q.v[n] - c) * f); wi += (q.w - wi) * f } } else v = w.von.map((c) => c * (1 - sanft((tt - s) / (e - s))))
      const min = { DGF: 15, DKD: 55 }[w.b.rolle] || MIN // Mineralwolle lässt sich an einer 12,5er Gipskartonkante vorbeidrücken, 28 cm dicke auch am Rähm vorbei bis zur Wandmitte
      for (const k0 of teil) {
        const k = bewegt(k0, v, wi, w.angel)
        const gegen = (b) => { if (b.rolle === 'PA' && imLoch(k)) return; for (const g of koerperVon(b, familien)) { const d = tiefe(k, g); if (d > min && d > tiefe(k0, g) + MIN) { const key = `${buch.kapitel[Math.max(0, start.findLastIndex((q) => q <= tt))].titel}: ${w.b.id} in ${b.id}`; funde.set(key, Math.max(funde.get(key) || 0, Math.round(d))) } } }
        for (const b of ruhend) if (!(tt < auf && b.modul === modul)) gegen(b)
        for (const [b, z] of eigene) if (b !== w.b && z.e <= tt && !lose(b) && !(tt < auf && b.modul === modul)) gegen(b)
      }
    }
  }
  return [...funde].map(([k, d]) => `${k} (${d} mm)`)
}
