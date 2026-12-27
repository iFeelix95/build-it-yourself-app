/** Decke von unten, je weiterem Raum ein Plan mit allen Maßen (DK.01, DK.02, DK.04, TG.04). Grundrisse von oben, Norden oben. */
import { C } from './roofPlan.js'
import { ANSICHT, bild, tabelle } from './bauBild.js'
import { cm } from './stepPlan.js'
import { decken } from './deckeRegie.js'
import { RAUCHMELDER, abAussen, kabelInfo, lochAb, lochWand, reihen, vonNord, wandLoecher } from './deckeRaeume.js'

const HOLZ = ['#efe4cd', '#b59f78'], WOLLE = ['#f0dc8c', '#a88f35'], FOLIE = ['#d3e0e6', '#5f7f8e'], BAND = ['#2c5f9e', '#1b3f6b'], LATTE = ['#dcb984', '#7a5a2a'], ROT = '#a92f22'
const FARBE = { Licht: ROT, Netz: '#1d5fa8', Strom: '#3f7a3a' }
const mitteVon = (q) => (q[0] + q[1]) / 2, AUSSEN = [15175, 26075, 175, 7325]
const X2 = 1260 // rechts neben dem Bild

/** Raum von oben: Wandkanten aus dem Klebeband am Rand, Balken nur in diesem Raum */
export function plan(o, exp, r, y, nr, t, sub, { rand = 330, h = 1000 } = {}) {
  const f = [r.x[0] - rand, r.y[0] - rand, r.x[1] + rand, r.y[1] + rand], k = bild(o, exp, { nr, t: `${r.name}: ${t}`, sub, y, ansicht: ANSICHT.oben, f, w: 960, h, x: 200, oben: 60 })
  k.balken = () => { for (const q of r.balken) { const [a, b] = r.tiefe(q.x); for (const s of [-40, 40]) k.schnur([q.x + s, a, 0], [q.x + s, b, 0], { farbe: HOLZ[1], w: 1.6, strich: '7 6' }) } return k }
  // Bodentreppe: Öffnung mit Kreuz, in jedem Blatt an derselben Stelle
  k.luke = () => { if (r.luke) { const { x: [a, b], y: [c, d], m } = r.luke; [[a, c, b, c], [b, c, b, d], [b, d, a, d], [a, d, a, c], [a, c, b, d], [a, d, b, c]].forEach(([p, q, s, t], i) => k.schnur([p, q, 0], [s, t, 0], { farbe: ROT, w: i < 4 ? 3 : 1.2, strich: '' })); k.label([m[0], m[1], 0], 'Luke', { fett: true, farbe: ROT }) } return k }
  k.waende = () => { k.luke(); for (const q of r.rand) { const lang = q.x[1] - q.x[0] > q.y[1] - q.y[0], aussen = q.h.find((c) => c[2][1] - c[2][0] > 10) || q.h[0]; if (lang) k.schnur([aussen[0][0], mitteVon(aussen[1]), 0], [aussen[0][1], mitteVon(aussen[1]), 0], { farbe: C.linie, w: 4, strich: '' }); else k.schnur([mitteVon(aussen[0]), aussen[1][0], 0], [mitteVon(aussen[0]), aussen[1][1], 0], { farbe: C.linie, w: 4, strich: '' }) } return k }
  k.namen = (d = 190) => {
    const n = (aussen, seite) => (aussen ? `Außenwand ${seite}` : `Innenwand ${seite}`), m = mitteVon(r.x)
    return k.label([m, r.y[1] + d, 0], n(r.y[1] > AUSSEN[3] - 5, 'Nord'), { farbe: '#6b5a48', dy: -8 }).label([m, r.y[0] - d, 0], n(r.y[0] < AUSSEN[2] + 5, 'Süd'), { farbe: '#6b5a48', dy: 8 })
  }
  return k
}
const teile = (l) => l.map((q) => q.b)

const rest = (r) => Math.min(...r.felder.flatMap((f) => f.stuecke.map((q) => q.y[0]))) > r.y[0] + 5
/** DK.01: Zuschnitt je Feld */
function wolle(o, exp, r, y, nr) {
  const k = plan(o, exp, r, y, nr, 'Dämmung', `Von oben gesehen, gestrichelt: Balken. Am ${vonNord(r) ? 'Norden' : 'Süden'} anfangen, dann die Stücke über Innenwänden, zuletzt die mittleren. Zahlen oben: Feldbreite.${rest(r) ? ' Der offene Streifen unten kommt vom Nachbarraum.' : ''}`), st = r.felder.flatMap((f) => f.stuecke), n = st[0].b.buchstabe
  k.zeichne(teile(st), { farbe: WOLLE }).waende().namen(270)
  const gesehen = new Set()
  for (const f of r.felder) { const key = Math.round(f.x[0] / 50); if (gesehen.has(key)) continue; gesehen.add(key); const oben = r.tiefe(mitteVon(f.x))[1]; k.mass([f.x[0], oben + 150, 0], [f.x[1], oben + 150, 0], cm(f.breite), { ab: 0, g: 16 }) }
  const spalte = r.felder.slice().sort((a, b) => b.stuecke.length - a.stuecke.length)[0]
  for (const q of spalte.stuecke) k.mass([r.x[0] - 90, q.y[0], 0], [r.x[0] - 90, q.y[1], 0], cm(q.y[1] - q.y[0]), { ab: 0 })
  const m = new Map(); for (const q of st) { const s = `${cm(q.x[1] - q.x[0] + 10)}|${cm(q.y[1] - q.y[0])}`; m.set(s, (m.get(s) || 0) + 1) }
  const e = tabelle(o, X2, k.y0 + 30, `Zuschnitt (${n})`, [['Stück', 70], ['breit', 90, 'end'], ['lang', 90, 'end']], [...m].sort((a, b) => b[1] - a[1]).map(([s, c]) => [String(c), ...s.split('|')]))
  return Math.max(k.y1, e) + 30
}

/** DK.02: Bahnen von Ost nach West */
function folie(o, exp, r, y, nr) {
  const k = plan(o, exp, r, y, nr, r.bahnen.length > 1 ? `${r.bahnen.length} Bahnen Folie` : 'eine Bahn Folie', 'Von oben gesehen, im Osten (rechts) beginnen. Blau: Klebeband.').balken()
  r.bahnen.forEach((q) => k.zeichne([q.b], { farbe: FOLIE, deck: 0.55, rand: 2.4 }))
  k.zeichne(teile([...r.stoss, ...r.rand, ...(r.luke ? r.luke.band : [])]), { farbe: BAND, deck: 0.8 }).waende().namen(270)
  r.bahnen.forEach((q, i) => { const lo = i ? r.bahnen[i - 1].x[0] : r.x[1], hi = r.bahnen[i + 1] ? r.bahnen[i + 1].x[1] : q.x[0], m = mitteVon([Math.max(q.x[0], hi), lo]); k.nr([m, mitteVon(r.tiefe(m)), 0], i + 1, { r: 22 }).mass([q.x[0], r.y[1] + 60 + (i % 2) * 90, 0], [q.x[1], r.y[1] + 60 + (i % 2) * 90, 0], String(Math.round((q.x[1] - q.x[0]) / 10)), { ab: 0 }) })
  if (r.manschette) { const m = r.manschette.m; k.nr([m[0], m[1], 0], '', { r: 10, fill: '#222' }).hin([m[0], m[1], 0], -130, 60, [`Manschette (${r.manschette.b.buchstabe})`, `${cm(m[0] - r.x[0])} cm von links,`, `${cm(r.y[1] - m[1])} cm ab Außenwand`]) }
  const e = tabelle(o, X2, k.y0 + 30, `Zuschnitt (${r.bahnen[0].b.buchstabe})`, [['Bahn', 70], ['breit', 80, 'end'], ['lang', 90, 'end']], r.bahnen.map((q, i) => [String(i + 1), String(Math.round((q.x[1] - q.x[0]) / 10)), cm(q.y[1] - q.y[0] + 50)]))
  return Math.max(k.y1, e) + 30
}

/** DK.04: Lage und Löcher der Latten */
function latten(o, exp, r, y, nr) {
  const rh = reihen(r), k = plan(o, exp, r, y, nr, `${r.latten.length} Latten`, `Von oben gesehen. Links: Mitte der Latte ab der Außenwand im ${vonNord(r) ? 'Norden' : 'Süden'}. Unten: Mitte der Balken ab der linken Wand.`).balken()
  k.zeichne(teile(r.latten), { farbe: LATTE, deck: 0.9 }).waende()
  for (const q of r.latten) { for (const h of q.schrauben.h) k.nr([mitteVon(h[0]), q.m[1], 0], '', { r: 4, fill: ROT }); for (const p of q.loecher) k.nr([p[0], q.m[1], 0], '', { r: 6, fill: '#1d1d1d' }) }
  rh.forEach((q, i) => { const eng = (rh[i + 1] && Math.abs(rh[i + 1].y - q.y) < 200) || (rh[i - 1] && Math.abs(rh[i - 1].y - q.y) < 200 && 2); k.label([q.latten[0].x[0] - 40, q.y, 0], `${i + 1}:  ${cm(q.ab)}`, { an: 'end', fett: true, farbe: C.mass, dy: eng ? (eng === 2) === vonNord(r) ? 6 : -4 : 0 }) })
  r.xs.forEach((v) => { const u = r.tiefe(v)[0]; k.schnur([v, u, 0], [v, u - 80, 0], { w: 1.4, farbe: C.mass, strich: '' }).label([v, u - 130, 0], cm(v - r.x[0]), { fett: true, farbe: C.mass, g: 15 }) })
  const zeilen = rh.flatMap((q, i) => q.latten.map((l, j) => [q.latten.length > 1 ? `${i + 1}${'ab'[j]}` : String(i + 1), cm(l.x[1] - l.x[0]), l.loecher.map((p) => cm(p[0] - l.x[0])).join(l.loecher.length > 4 ? '/' : ' / ') || '–']))
  const e = tabelle(o, X2 - 70, k.y0 + 10, `Zuschnitt (${r.latten[0].b.buchstabe})`, [['Latte', 62], ['lang', 78, 'end'], ['Löcher ab linkem Ende', 260]], zeilen, { g: 16, zh: 25 })
  return Math.max(k.y1 + 20, e) + 30
}

/** TG.04: Kabel mit Nummern, darunter die Tabelle */
function kabel(o, exp, r, y, nr) {
  const k = plan(o, exp, r, y, nr, `${r.kabel.length} Kabel`, 'Von oben gesehen. Rot: Licht, blau: Netzwerk, grün: Strom. Kleine Punkte: Schellen, schwarze Punkte: Löcher in den Latten.')
  k.zeichne(teile(r.latten), { farbe: LATTE, deck: 0.6 }).waende().namen()
  const rh = reihen(r)
  rh.forEach((q, i) => k.label([q.latten[0].x[0] - 60, q.y, 0], String(i + 1), { an: 'end', g: 15, farbe: '#6b5a48' }))
  const da = [], frei = (p) => da.every((q) => Math.hypot(p[0] - q[0], p[1] - q[1]) > 34 / k.s)
  r.kabel.forEach((c) => { for (let i = 1; i < c.p.length; i++) k.schnur(c.p[i - 1], c.p[i], { farbe: FARBE[kabelInfo(r, c)[0]], w: 4, strich: '' }); for (const s of c.schellen) k.nr(s.m, '', { r: 3.5, fill: '#444' }); for (const q of c.loecher) k.nr([q.p[0], q.latte.m[1], 0], '', { r: 6, fill: '#1d1d1d' }) })
  r.kabel.forEach((c, i) => { // Nummer an eine Stelle, an der noch keine steht
    let p = null
    for (const t of [0.5, 0.35, 0.65, 0.2, 0.8, 0.1, 0.9, 0.42, 0.58, 0.28, 0.72, 0.05, 0.95]) { const q = c.at(c.l * t); if (frei(q)) { p = q; break } }
    p = p || c.at(c.l * 0.5); da.push(p); k.nr(p, i + 1, { r: 15, fill: FARBE[kabelInfo(r, c)[0]] })
  })
  const loch = wandLoecher(r)
  let e = tabelle(o, X2 - 40, k.y0 + 10, 'Leuchte, Rauchmelder', [['', 150], ['von links', 90, 'end'], [`ab ${vonNord(r) ? 'Nord' : 'Süd'}`, 90, 'end']], [
    ...r.kabel.filter((c) => c.licht && kabelInfo(r, c)[0] === 'Licht').map((c) => [kabelInfo(r, c)[1].replace('Leuchte ', '').replace('Flurleuchte Süd bis', 'Flur').replace('Flurleuchte', 'Flur'), cm(c.ende[0] - r.x[0]), cm(abAussen(r, c.ende[1]))]),
    ...[RAUCHMELDER[r.kurz]].filter(Boolean).map((p) => ['Rauchmelder', cm(p[0] - r.x[0]), cm(abAussen(r, p[1]))])], { g: 16, zh: 25 })
  if (RAUCHMELDER[r.kurz]) { const p = RAUCHMELDER[r.kurz]; k.nr([...p, 0], 'R', { r: 14, fill: '#555' }) }
  if (loch.length) e = tabelle(o, X2 - 40, e + 40, 'Löcher 12 mm in der Wand', [['Kabel', 80], [`ab ${lochWand(r)}`, 180, 'end']], loch.map((q) => [String(r.kabel.indexOf(q.k) + 1), cm(lochAb(r, q.p))]), { g: 16, zh: 25 })
  // An welcher Latte: Reihe und Seite, bei zwei Kabeln auf derselben Seite unten oder oben
  const seite = (c) => { const l = [...new Set(c.schellen.map((s) => s.latte))]; return l.length ? l.map((q) => { const s = c.schellen.find((v) => v.latte === q), z = s.achse[2] - (q.z[0] + 20), doppelt = r.schellen.some((v) => v.latte === q && Math.sign(v.weg[1]) === Math.sign(s.weg[1]) && Math.abs(v.achse[2] - s.achse[2]) > 5); return `${rh.findIndex((v) => v.latten.includes(q)) + 1} ${s.weg[1] > 0 ? 'Nord' : 'Süd'}${doppelt ? (z > 0 ? ' oben' : ' unten') : ''}` }).join(', ') : 'nur durch Löcher' }
  return tabelle(o, 120, Math.max(k.y1 + 20, e) + 50, `Kabel (Schellen ${r.schellen[0].b.buchstabe})`, [['Nr.', 60], ['wofür', 430], ['Kabel im Material', 180], ['Latte und Seite', 330], ['Schellen', 100, 'end'], ['Länge im Raum', 170, 'end']],
    r.kabel.map((c, i) => [String(i + 1), kabelInfo(r, c)[1], `${c.b.buchstabe}, ${c.art}`, seite(c), String(c.schellen.length), `${Math.round(c.l / 10)} cm`]), { g: 17, zh: 29 }) + 30
}

const PLAN = { 'DK.01': wolle, 'DK.02': folie, 'DK.04': latten, 'TG.04': kabel }
/** Blätter der weiteren Räume für `stapel` */
export const raumBlaetter = (schritt, o, exp) => decken(exp).slice(1).map((r) => [r.name.replace('Schlafzimmer', 'Schlafen').replace(' und Küche', ''), (y, nr) => PLAN[schritt](o, exp, r, y, nr)])
