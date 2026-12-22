/**
 * Zeichenblätter der Schritte auf der Bodenplatte (BO.02, BO.03) und der Aussteifung (WR.01–WR.04). Aufbau wie dachPlaene2.js:
 * je Blatt ein Plan mit nummerierten Teilen und Tabelle, danach Ansicht und Schnitt am ersten Teil. Alles aus dem Export.
 */
import { cm } from './stepPlan.js'
import { AKZENT, M, blatt, kreis, linie, nord, poly, rahmen } from './zeichnen.js'
import { C } from './roofPlan.js'
import { ANSICHT, bild, liste, stapel, tabelle } from './bauBild.js'
import { box, quaderMitte } from './regieHilfe.js'
import { rundum, schwellen, wandBei } from './bodenRegie.js'

const BETON = ['#dcd9d3', '#8f8a82'], BAHN = ['#3d4248', '#15181b'], BLAU = '#1d5fa8', OK = -15
const nrW = (w) => Number(w.slice(1))
const m1 = (v) => (Math.round(v / 10) / 100).toLocaleString('de-DE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
const c1 = (v) => (Math.round(v) / 10).toLocaleString('de-DE', { maximumFractionDigits: 1, useGrouping: false })

function daten(plan, exp) {
  const lfd = new Map(exp.schritte.map((s) => [s.id, s.lfd])), n = plan.step.lfd, h = rahmen(exp), sw = schwellen(exp)
  const teile = exp.bauteile.filter((b) => b.schritt === plan.step.id)
  const holz = exp.bauteile.filter((b) => /^W\d+$/.test(b.modul) && b.lage && ['BP', 'TP', 'ES', 'RS', 'AS', 'ST', 'KS', 'TR', 'HD', 'SL', 'CT', 'CB'].includes(b.rolle) && lfd.get(b.schritt) < n)
  return { h, sw, teile, holz, vor: exp.bauteile.filter((b) => /^(BO|WR)\./.test(b.schritt || '') && lfd.get(b.schritt) < n) }
}

/** Draufsicht der Platte mit Schwellenlinien; gibt das Bild k zurück */
function platte(o, exp, D, { nr, t, sub, y, x = M + 20, b = 940, linien = true, namen = true, rand = 250 }) {
  const { h, sw } = D, f = [h.x0 - rand, h.y0 - rand, h.x1 + 250, h.y1 + 250], hh = b * (f[3] - f[1]) / (f[2] - f[0])
  const k = bild(o, exp, { nr, t, sub, y, x, oben: 30, ansicht: ANSICHT.oben, f, w: b, h: hh })
  poly(o, [[h.x0, h.y0], [h.x1, h.y0], [h.x1, h.y1], [h.x0, h.y1]].map((q) => k.p([...q, 0])), '#efece6', BETON[1], 2)
  if (linien) for (const s of sw) poly(o, [[s.x0, s.y0], [s.x1, s.y0], [s.x1, s.y1], [s.x0, s.y1]].map((q) => k.p([...q, 0])), 'none', linien === 'blau' ? BLAU : '#b9b1a5', linien === 'blau' ? 2 : 1.2)
  nord(o, k.x1 + 10, k.y0 + 40)
  if (namen) for (const w of new Set(sw.map((s) => s.modul))) {
    const l = sw.filter((s) => s.modul === w), a = [Math.min(...l.map((s) => s.x0)), Math.max(...l.map((s) => s.x1)), Math.min(...l.map((s) => s.y0)), Math.max(...l.map((s) => s.y1))], quer = a[1] - a[0] > a[3] - a[2], aw = l[0].art === 'AW'
    const mx = (a[0] + a[1]) / 2, my = (a[2] + a[3]) / 2
    const dx = quer ? 0 : (aw ? (mx < (h.x0 + h.x1) / 2 ? 1 : -1) : 1) * 330, dy = quer ? (aw ? (my < (h.y0 + h.y1) / 2 ? 1 : -1) : -1) * 260 : aw ? 420 : 0
    k.halo(...k.p([mx + dx, my + dy, 0]), w, { g: 16, fett: true, an: 'middle', farbe: '#6b5a48' })
  }
  return k
}
/** Fortlaufende Maße ab einer Kante: alle vom selben Nullpunkt, gestaffelt, damit nichts überlappt */
function fortlaufend(o, k, werte, von, quer, fest) {
  const A = (v) => (quer ? k.p([v, fest, 0])[0] : k.p([fest, v, 0])[1]), basis = quer ? k.p([0, fest, 0])[1] : k.p([fest, 0, 0])[0]
  let alt = [-1e9, -1e9, -1e9]
  for (const v of werte) {
    const a = A(v); let st = [0, 1, 2].find((i) => Math.abs(a - alt[i]) > (quer ? 50 : 21)); if (st == null) st = 2
    alt[st] = a
    const r = 20 + st * (quer ? 24 : 52)
    if (quer) { linie(o, [a, basis], [a, basis + r], { farbe: C.mass, w: 0.9 }); k.halo(a, basis + r + 12, c1(v - von), { g: 15, farbe: C.mass, an: 'middle', fett: true }) }
    else { linie(o, [basis, a], [basis - r, a], { farbe: C.mass, w: 0.9 }); k.halo(basis - r - 4, a, c1(v - von), { g: 15, farbe: C.mass, an: 'end', fett: true }) }
  }
}
const einzig = (l) => [...new Set(l.map((v) => Math.round(v)))].sort((a, b) => a - b).filter((v, i, a) => !i || v - a[i - 1] > 3)

function anrissBlatt(plan, exp) {
  const D = daten(plan, exp), { h, sw, teile } = D, o = [], T = 160, TX = M + 1010
  const auk = teile.filter((b) => b.rolle === 'AUK'), waende = [...new Set(sw.map((s) => s.modul))].sort((a, b) => nrW(a) - nrW(b))
  const gr = (w) => { const l = sw.filter((s) => s.modul === w), g = { l, x0: Math.min(...l.map((s) => s.x0)), x1: Math.max(...l.map((s) => s.x1)), y0: Math.min(...l.map((s) => s.y0)), y1: Math.max(...l.map((s) => s.y1)), art: l[0].art }; return { ...g, quer: g.x1 - g.x0 > g.y1 - g.y0 } }
  const seiten = stapel(o, [
    ['Anrissplan', (y, nr) => {
      const k = platte(o, exp, D, { nr, t: 'Anrissplan: Kanten der Schwellen', sub: 'Maße in cm. Alle Maße laufen vom selben Nullpunkt aus durch: unten ab Westkante, links ab Südkante der Platte. Nie von Wand zu Wand messen.', y, x: M + 90, b: 870, linien: 'blau', rand: 120 })
      const ns = sw.filter((s) => !gr(s.modul).quer), ow = sw.filter((s) => gr(s.modul).quer)
      fortlaufend(o, k, einzig([h.x0, ...ns.flatMap((s) => [s.x0, s.x1]), h.x1]), h.x0, true, h.y0)
      fortlaufend(o, k, einzig([h.y0, ...ow.flatMap((s) => [s.y0, s.y1]), h.y1]), h.y0, false, h.x0)
      const e = k.p([h.x0, h.y0, 0]); kreis(o, e[0], e[1], 9, AKZENT, '#fff', 2)
      const yT = tabelle(o, TX, k.y0 - 6, 'Jede Wand', [['Wand', 62], ['Kanten der Schwelle', 200], ['Anfang bis Ende', 210]], waende.map((w) => { const g = gr(w); return g.quer
        ? [w, `${c1(g.y0 - h.y0)} und ${c1(g.y1 - h.y0)} ab Süd`, `${c1(g.x0 - h.x0)} bis ${c1(g.x1 - h.x0)} ab West`] : [w, `${c1(g.x0 - h.x0)} und ${c1(g.x1 - h.x0)} ab West`, `${c1(g.y0 - h.y0)} bis ${c1(g.y1 - h.y0)} ab Süd`] }), { g: 15, zh: 24 })
      const yL = liste(o, M + 20, k.y1 + 90, 'So kontrolliert ihr', [`Diagonale der Platte: beide ${m1(Math.hypot(h.x1 - h.x0, h.y1 - h.y0))} m`, `Diagonale der blauen Innenlinien: beide ${m1(Math.hypot(h.x1 - h.x0 - 2 * T, h.y1 - h.y0 - 2 * T))} m, höchstens 5 mm Unterschied`, 'Oranger Punkt = Nullpunkt für jedes Maß'], { haken: true })
      return Math.max(yT, yL)
    }],
    ['Klotzplan', (y, nr) => {
      const n = auk.reduce((a, b) => a + b.teile.quader.length, 0)
      const k = platte(o, exp, D, { nr, t: `Klotzplan: ${n} Stapel unter den Ständern`, sub: 'Ständer enger als 20 cm teilen sich einen Stapel. Die Maße laufen je Wand ab ihrem westlichen oder südlichen Ende bis zur Mitte des Klotzes.', y, rand: 250 })
      for (const b of auk) for (const q of b.teile.quader) { const m = quaderMitte(q), p = k.p(m); poly(o, [[p[0] - 4.5, p[1] - 4.5], [p[0] + 4.5, p[1] - 4.5], [p[0] + 4.5, p[1] + 4.5], [p[0] - 4.5, p[1] + 4.5]], C.jetzt, C.jetztRand, 1) }
      // Klötze ihrer Wand zuordnen, Maße ab Wandanfang
      const je = new Map(waende.map((w) => [w, []]))
      for (const b of auk) for (const q of b.teile.quader) { const m = quaderMitte(q), w = wandBei(sw, m).modul, g = gr(w); je.get(w).push(g.quer ? m[0] - g.x0 : m[1] - g.y0) }
      const zeilen = []
      for (const w of waende) { const l = einzig(je.get(w)); for (let i = 0; i < l.length; i += 9) zeilen.push([i ? '' : w, l.slice(i, i + 9).map(c1).join(' · ')]) }
      return Math.max(k.y1 + 20, tabelle(o, TX, k.y0 - 6, 'Mitte der Klötze ab Wandanfang, in cm', [['Wand', 62], ['Süd nach Nord oder West nach Ost', 410]], zeilen, { g: 14, zh: 23 }))
    }],
    ['Klotz im Schnitt', (y, nr) => {
      const x = h.x0 + 1500, k = bild(o, exp, { nr, t: 'Klotz unter der Außenwand', sub: 'Schnitt durch den Plattenrand. Gestrichelt: Sperrbahn und Schwelle, die später daraufkommen.', y, x: M + 60, oben: 50, ansicht: ANSICHT.quer, f: [h.y0 - 90, -120, h.y0 + 330, 80], w: 1000, h: 480 })
      const R = (y0, z0, y1, z1, fi, ra, st = '') => poly(o, [[y0, z0], [y1, z0], [y1, z1], [y0, z1]].map(k.auf), fi, ra, 2, st)
      R(h.y0, -120, h.y0 + 330, OK, ...BETON); R(h.y0 + 45, OK, h.y0 + 115, -3, C.jetzt, C.jetztRand)
      R(h.y0, -3, h.y0 + 190, 0, 'none', BAHN[1], 'stroke-dasharray="7 5"'); R(h.y0, 0, h.y0 + T, 80, 'none', C.vorherRand, 'stroke-dasharray="9 6"')
      const q = (a, z) => [x, a, z]
      k.mass(q(h.y0, OK), q(h.y0 + 45, OK), '4,5 cm', { ab: -50 }).mass(q(h.y0 + 45, OK), q(h.y0 + 115, OK), '7 cm', { ab: -50 }).mass(q(h.y0, 40), q(h.y0 + T, 40), '16 cm Schwelle', { ab: 0 }).mass(q(h.y0 + 210, OK), q(h.y0 + 210, -3), '12 mm', { ab: -20 })
      k.hin(q(h.y0 + 90, -9), 150, 110, 'Klotz, am höchsten Punkt 12 mm', { chip: auk[0].buchstabe })
      liste(o, M + 1110, k.y0 + 10, 'Merken', ['Höchster Punkt der Platte: 12 mm', ['Überall sonst mehr Plättchen, bis alle', 'Oberkanten gleich hoch liegen'], 'Stapel mittig unter die Schwelle', ['Fehlen mehr als 3 cm: Fachbetrieb', 'fragen, nicht höher stapeln']])
      return k.y1 + 30
    }],
  ])
  return blatt(o, seiten.h, plan.step, seiten.tabs)
}

function bahnBlatt(plan, exp) {
  const D = daten(plan, exp), { h, sw, teile } = D, o = [], TX = M + 1010
  const spb = teile.filter((b) => b.rolle === 'SPB').map((b) => { const q = b.teile.quader[0], m = quaderMitte(q); return { b, q, m, laengsX: Math.abs(q[3]) > 0.5, wand: [...new Set(sw.filter((s) => { const l = Math.abs(q[3]) > 0.5; return s.laengsX === l && Math.abs((l ? s.y0 + s.y1 : s.x0 + s.x1) / 2 - m[l ? 1 : 0]) < 40 && Math.abs((l ? s.x0 + s.x1 : s.y0 + s.y1) / 2 - m[l ? 0 : 1]) < b.laenge / 2 }).map((s) => s.modul))] } })
  const breit = Math.max(...spb.map((s) => s.b.h)), aw = spb.filter((s) => s.b.h > breit - 1), iw = spb.filter((s) => s.b.h <= breit - 1).sort((a, b) => a.m[0] - b.m[0])
  const west = aw.filter((s) => !s.laengsX && s.m[0] < (h.x0 + h.x1) / 2).sort((a, b) => b.b.laenge - a.b.laenge)[0] || aw[0]
  const alle = [west, ...rundum(aw, h, (s) => s.m, west), ...iw]
  const summe = (l) => m1(l.reduce((a, s) => a + s.b.laenge, 0))
  const seiten = stapel(o, [
    ['Verlegeplan', (y, nr) => {
      const k = platte(o, exp, D, { nr, t: `Verlegeplan: ${alle.length} Stücke`, sub: 'Die Nummern sind die Reihenfolge. An Türen bleibt der Beton frei.', y, linien: false, namen: false, rand: 250 })
      k.zeichne(teile, { art: 'jetzt', farbe: ['#5b636b', '#15181b'] })
      alle.forEach((s, i) => k.nr([s.m[0], s.m[1], 0], i + 1, { r: 13 }))
      const yT = tabelle(o, TX, k.y0 - 6, 'Zuschnitt', [['Nr.', 48], ['Teil', 58], ['Breite', 90], ['Länge', 100, 'end'], ['unter', 190]], alle.map((s, i) => [String(i + 1), s.b.buchstabe, `${cm(s.b.h)} cm`, `${m1(s.b.laenge)} m`, `  ${s.wand.join(', ')}`]), { g: 15, zh: 25 })
      return Math.max(yT, liste(o, M + 20, k.y1 + 30, 'Von der Rolle', [`${aw[0].b.buchstabe}, ${cm(aw[0].b.h)} cm breit: zusammen ${summe(aw)} m`, `${iw[0].b.buchstabe}, ${cm(iw[0].b.h)} cm breit: zusammen ${summe(iw)} m`]))
    }],
    ['Lage im Schnitt', (y, nr) => {
      const k = bild(o, exp, { nr, t: 'Schnitt durch Klotz, Sperrbahn und Schwelle', sub: 'Links Außenwand am Plattenrand, rechts Innenwand.', y, x: M + 60, oben: 50, ansicht: ANSICHT.quer, f: [-80, -90, 740, 110], w: 1400, h: 420 })
      const zeig = (x0, titel, kante, tief, li, re) => {
        const R = (a, z0, b, z1, fi, ra, st = '') => poly(o, [[x0 + a, z0], [x0 + b, z0], [x0 + b, z1], [x0 + a, z1]].map(k.auf), fi, ra, 2, st), q = (a, z) => [0, x0 + a, z]
        R(kante ? 0 : -70, -90, 280, OK, ...BETON); R(li + tief / 2 - 35, OK, li + tief / 2 + 35, -3, '#b9b1a5', '#6b5f52'); R(0, -3, li + tief + re, 0, C.jetzt, C.jetztRand); R(li, 0, li + tief, 90, 'none', C.vorherRand, 'stroke-dasharray="9 6"')
        k.label(q(li + tief / 2, 98), titel, { fett: true, g: 20 })
        k.mass(q(li, 55), q(li + tief, 55), `${cm(tief)} cm Schwelle`, { ab: 0 }).mass(q(li + tief, 0), q(li + tief + re, 0), `${cm(re)} cm`, { ab: 34 })
        if (li) k.mass(q(0, 0), q(li, 0), `${cm(li)} cm`, { ab: 34 })
        k.mass(q(0, -3), q(li + tief + re, -3), `${cm(li + tief + re)} cm`, { ab: -70 })
        if (kante) k.hin(q(0, -1), -20, 100, 'außen bündig'); else k.hin(q(li + tief + re, -1), 60, -40, 'Sperrbahn', { chip: iw[0].b.buchstabe })
      }
      const s0 = sw.find((s) => s.art === 'AW'), tA = Math.min(s0.x1 - s0.x0, s0.y1 - s0.y0), i0 = sw.find((s) => s.art !== 'AW'), tI = Math.min(i0.x1 - i0.x0, i0.y1 - i0.y0), u = (iw[0].b.h - tI) / 2
      zeig(0, 'Außenwand', true, tA, 0, breit - tA)
      zeig(440, 'Innenwand', false, tI, u, u)
      return k.y1 + 30
    }],
  ])
  return blatt(o, seiten.h, plan.step, seiten.tabs)
}

/** Nummerierter Lageplan mit Tabelle für die WR-Schritte */
function lage(o, exp, D, y, nr, { t, sub, teile, spalten, zeile, kopf, unten }) {
  const k = platte(o, exp, D, { nr, t, sub, y, rand: 350 }), { h } = D
  k.zeichne(teile.map((q) => q.b), { art: 'jetzt', farbe: [AKZENT, C.jetztRand], vm: false })
  teile.forEach((q, i) => {
    const seite = [q.m[0] - h.x0, h.x1 - q.m[0], q.m[1] - h.y0, h.y1 - q.m[1]], j = seite.indexOf(Math.min(...seite)), r = q.v || 0, a = 210 + (q.stufe || 0)
    const p = [q.m[0] + [-a, a, r, r][j], q.m[1] + [r, r, -a, a][j], 0]
    k.nr(p, i + 1, { r: 12 })
  })
  const yT = tabelle(o, M + 1010, k.y0 - 6, kopf, spalten, teile.map(zeile), { g: 15, zh: 24 })
  return Math.max(yT, unten ? liste(o, M + 20, k.y1 + 30, unten[0], unten[1]) : k.y1)
}
const kanteText = (h, m) => { const s = [m[0] - h.x0, h.x1 - m[0], m[1] - h.y0, h.y1 - m[1]], j = s.indexOf(Math.min(...s)); return { seite: ['West', 'Ost', 'Süd', 'Nord'][j], mass: j < 2 ? `${c1(m[1] - h.y0)} ab Süd` : `${c1(m[0] - h.x0)} ab West` } }
/** dicht nebeneinanderliegende Nummern auseinanderrücken */
const spreizen = (l) => l.map((q) => { const n = l.find((p) => p !== q && Math.hypot(p.m[0] - q.m[0], p.m[1] - q.m[1]) < 300); if (!n) return q; const quer = Math.abs(n.m[0] - q.m[0]) > Math.abs(n.m[1] - q.m[1]); return { ...q, v: Math.sign(quer ? q.m[0] - n.m[0] : q.m[1] - n.m[1]) * 90 } })

function ankerBlatt(plan, exp) {
  const D = daten(plan, exp), { h, sw, teile } = D, o = []
  const z = teile.filter((b) => b.rolle === 'ZAN').map((b) => ({ b, m: quaderMitte(b.teile.quader[0]), f: b.teile.zyl.reduce((a, q) => (q[6] > a[6] ? q : a)) }))
  const west = z.filter((q) => q.m[0] < h.x0 + 400 && q.m[1] > h.y0 + 700 && q.m[1] < h.y1 - 700)[0] || z[0]
  const alle = spreizen([west, ...rundum(z, h, (q) => q.m, west)]), b = west.b, nag = b.teile.zyl.filter((q) => q !== west.f).sort((a, c) => c[2] - a[2])
  const nah = D.holz.filter((q) => { const g = box(q); return g.lo[0] < h.x0 + 250 && g.lo[1] < west.m[1] + 400 && g.hi[1] > west.m[1] - 400 })
  const innen = { p: (q) => [q[1], q[2], q[0]], achse: 0 } // Westwand von innen: Süd links
  const top = Math.max(...b.teile.quader.map((q) => q[2] + (Math.abs(q[11]) > 0.5 ? q[14] : 0)))
  const seiten = stapel(o, [
    ['Lageplan', (y, nr) => lage(o, exp, D, y, nr, { t: `Lage der ${z.length} Zuganker`, sub: 'Alle sitzen innen am Endständer. Nummern in Arbeitsrichtung.', teile: alle, kopf: 'Mitte des Winkels, in cm ab Plattenkante', spalten: [['Nr.', 50], ['Seite', 80], ['Wand', 80], ['Maß', 180]], zeile: (q, i) => { const k = kanteText(h, q.m); return [String(i + 1), k.seite, wandBei(sw, q.m).modul, k.mass] }, unten: ['Merken', ['In jeder Hausecke sitzt nur ein Anker', 'An den schmalen Stücken neben Türen sitzt keiner']] })],
    ['Nagelbild', (y, nr) => {
      const u = west.m[1], k = bild(o, exp, { nr, t: 'Ansicht von innen', sub: `Ein Zuganker mit ${nag.length} Ankernägeln und einer Betonschraube.`, y, x: M + 120, oben: 40, ansicht: innen, f: [u - 300, -60, u + 300, 440], w: 820, h: 690 })
      poly(o, [[u - 300, -60], [u + 300, -60], [u + 300, OK], [u - 300, OK]].map(k.auf), ...BETON, 2)
      k.zeichne(nah); k.zeichne([b], { art: 'jetzt', farbe: ['#9fb0bd', '#36424d'] })
      const zs = [...new Set(nag.map((q) => Math.round(q[2])))].sort((a, c) => a - c), X = h.x0 + 170, r = Math.max(...nag.map((q) => q[1]))
      k.mass([X, u + 32, OK], [X, u + 32, top], `${cm(top - OK)} cm`, { ab: -150 })
      if (zs.length > 1) k.mass([X, r, zs[0]], [X, r, zs[zs.length - 1]], `${c1(zs[zs.length - 1] - zs[0])} cm Nagelfeld`, { ab: -60 })
      k.mass([X, u - 100, OK], [X, u - 100, zs[0]], `${c1(zs[0] - OK)} cm`, { ab: 20 })
      nag.forEach((q, i) => k.halo(k.p(q)[0] + (q[1] >= u ? 16 : -16), k.p(q)[1], String(i + 1), { g: 15, fett: true, an: 'middle', farbe: C.vm }))
      liste(o, M + 1060, k.y0 + 10, 'Reihenfolge', ['Winkel anstellen, Spalt null', 'Betonschraube W-BS 14 eindrehen', `Nägel 1 bis ${nag.length} von oben nach unten`, ['Nur Ankernägel 4 × 60 mit Rillen,', 'keine glatten Nägel']])
      return k.y1 + 20
    }],
    ['Schnitt', (y, nr) => {
      const f = west.f, k = bild(o, exp, { nr, t: 'Schnitt durch Winkel und Beton', sub: 'Abstand zur Plattenkante und Bohrtiefe.', y, x: M + 120, oben: 40, ansicht: { p: (q) => [q[0], q[2], q[1]], achse: 1 }, f: [h.x0 - 60, -180, h.x0 + 440, 240], w: 900, h: 720 })
      poly(o, [[h.x0, -180], [h.x0 + 440, -180], [h.x0 + 440, OK], [h.x0, OK]].map(k.auf), ...BETON, 2)
      k.zeichne([...nah, ...D.vor.filter((q) => q.rolle === 'SPB')], { schnitt: west.m[1] })
      k.zeichne([b], { art: 'jetzt', farbe: ['#9fb0bd', '#36424d'], schnitt: west.m[1], tol: 30 })
      const zu = Math.min(f[2], f[5]), Y = west.m[1]
      k.mass([h.x0, Y, OK], [f[0], Y, OK], `${c1(f[0] - h.x0)} cm, mindestens 14`, { ab: -230 })
      k.mass([f[0], Y, OK], [f[0], Y, zu], `${c1(OK - zu)} cm im Beton`, { ab: -60 })
      liste(o, M + 1110, k.y0 + 10, 'Merken', [['Bohrloch 1 cm tiefer als die', 'Schraube, dann ausblasen'], ['Fuß liegt auf dem Beton,', 'nicht auf der Sperrbahn'], ['Trifft der Bohrer auf Stahl: Loch', 'mindestens 10 cm versetzen']])
      return k.y1 + 20
    }],
  ])
  return blatt(o, seiten.h, plan.step, seiten.tabs)
}

function rispeBlatt(plan, exp) {
  const D = daten(plan, exp), { h, sw, teile } = D, o = []
  const alleB = teile.filter((b) => b.rolle === 'WRW').map((b) => { const m = quaderMitte(b.teile.quader[0]); return { b, m, w: wandBei(sw, m).modul } })
  const e = alleB.filter((q) => q.m[0] < h.x0 + 50).sort((a, b) => a.m[1] - b.m[1])[0] || alleB[0], paar = alleB.filter((q) => q.w === e.w)
  const kreuze = [...new Set(alleB.map((q) => q.w))].map((w) => { const l = alleB.filter((q) => q.w === w); return { b: l[0].b, m: l[0].m, w, l } }), erst = kreuze.find((q) => q.w === e.w), folge = [erst, ...rundum(kreuze, h, (q) => q.m, erst)]
  const zy = e.b.teile.zyl, ys = zy.map((q) => q[1]), A = { p: (q) => [-q[1], q[2], -q[0]], achse: 0 } // Westwand von außen: Nord links
  const wand = D.holz.filter((b) => b.modul === e.w), g = wand.map(box), y0 = Math.min(...g.map((q) => q.lo[1])), y1 = Math.max(...g.map((q) => q.hi[1])), X = h.x0 - 3
  const ohne = [...new Set(sw.filter((s) => s.art === 'AW').map((s) => s.modul))].filter((w) => !alleB.some((q) => q.w === w))
  const unten = zy.filter((q) => q[2] < 260), U = [0, 1, 2].map((i) => unten.reduce((a, q) => a + q[i], 0) / unten.length)
  const seiten = stapel(o, [
    ['Lageplan', (y, nr) => lage(o, exp, D, y, nr, { t: `Lage der ${folge.length} Kreuze`, sub: 'Außen auf dem Rahmen, je Kreuz zwei Bänder.', teile: folge, kopf: 'Zuschnitt und Lage', spalten: [['Nr.', 50], ['Wand', 70], ['Bänder', 180], ['Feld ab Plattenkante', 200]], zeile: (q, i) => { const l = q.l.flatMap((k) => k.b.teile.zyl), quer = Math.min(q.m[1] - h.y0, h.y1 - q.m[1]) < Math.min(q.m[0] - h.x0, h.x1 - q.m[0]), v = l.map((p) => (quer ? p[0] - h.x0 : p[1] - h.y0)); return [String(i + 1), q.w, `${q.l.length} × ${m1(q.b.laenge || Math.hypot(...q.b.teile.quader[0].slice(12, 15)))} m`, `${c1(Math.min(...v))} bis ${c1(Math.max(...v))} ${quer ? 'ab West' : 'ab Süd'}`] }, unten: ['Merken', [ohne.length ? `${ohne.join(', ')}: kein Kreuz, Fenster und Türen lassen kein freies Feld` : 'Jede Außenwand hat ein Kreuz', 'Je Band rund 30 cm Zugabe zum Spannen, danach abschneiden']] })],
    ['Ansicht', (y, nr) => {
      const k = bild(o, exp, { nr, t: `Ansicht ${e.w} von außen`, sub: 'Das Kreuz läuft von der Schwelle bis zum Rähm.', y, x: M + 100, oben: 40, ansicht: A, f: [-y1 - 150, -120, -y0 + 150, 2850], w: 960, h: 760 })
      k.zeichne(wand, { vm: false }); k.zeichne(paar.map((q) => q.b), { art: 'jetzt', farbe: ['#9fb0bd', '#36424d'] })
      k.mass([X, Math.max(...ys), 0], [X, Math.min(...ys), 0], `${c1(Math.max(...ys) - Math.min(...ys))} cm`, { ab: -46 })
      const ob = zy.filter((q) => q[2] > 2560), mi = zy.filter((q) => q[2] >= 260 && q[2] <= 2560)
      k.hin(U, 60, 60, `${unten.length} Kammnägel`); if (ob[0]) k.hin(ob[0], 60, -46, `${ob.length} Kammnägel`); if (mi[0]) k.hin(mi[0], 90, -30, 'je Ständer 2')
      liste(o, M + 1110, k.y0 + 10, 'Reihenfolge', ['Unten festnageln', 'Mit dem Bandspanner straff ziehen', 'Oben festnageln', 'An jedem Ständer 2 Nägel', 'Zweites Band gegenläufig'])
      return k.y1 + 60
    }],
    ['Nagelbild unten', (y, nr) => {
      const k = bild(o, exp, { nr, t: 'Bandende an der Schwelle', sub: `${unten.length} Kammnägel 4 × 40 je Bandende, oben am Rähm genauso.`, y, x: M + 100, oben: 40, ansicht: A, f: [-U[1] - 260, -60, -U[1] + 260, 330], w: 860, h: 645 })
      poly(o, [[-y1 - 500, -60], [-h.y0, -60], [-h.y0, OK], [-y1 - 500, OK]].map(([a, z]) => k.auf([Math.max(k ? -U[1] - 260 : a, Math.min(-U[1] + 260, a)), z])), ...BETON, 2)
      k.zeichne(D.holz.filter((q) => box(q).lo[0] < h.x0 + 250), { vm: false }); k.zeichne([e.b], { art: 'jetzt', farbe: ['#9fb0bd', '#36424d'] })
      const zs = unten.map((q) => q[2]), tief = unten.find((q) => q[2] === Math.min(...zs))
      k.mass([X, U[1] - 120, 0], [X, U[1] - 120, tief[2]], `${c1(tief[2])} cm`, { ab: -30 })
      k.mass([X, h.y0, -8], [X, tief[1], -8], `${c1(tief[1] - h.y0)} cm bis zur Hausecke`, { ab: -30 })
      liste(o, M + 1020, k.y0 + 10, 'Merken', [['Nägel versetzt, nicht alle in einer', 'Faser: sonst spaltet die Schwelle'], ['Scharfe Bandenden umbiegen oder', 'abdecken, bis die Holzfaser sitzt']])
      return k.y1 + 40
    }],
  ])
  return blatt(o, seiten.h, plan.step, seiten.tabs)
}

function blechBlatt(plan, exp) {
  const D = daten(plan, exp), { h, sw, teile } = D, o = []
  const lb = teile.filter((b) => b.rolle === 'LBS').map((b) => ({ b, m: quaderMitte(b.teile.quader[0]) })), e = lb.filter((q) => q.m[0] < h.x0 + 400).sort((a, b) => a.m[1] - b.m[1])[0] || lb[0]
  const alle = [e, ...rundum(lb, h, (q) => q.m, e)], X = h.x0 + 170, u = e.m[1], zy = e.b.teile.zyl
  const wand = D.holz.filter((q) => { const g = box(q); return g.lo[0] < h.x0 + 250 && g.lo[1] < u + 600 && g.hi[1] > u - 600 }), ober = Math.max(...wand.map((q) => box(q).hi[2])), L = e.b.laenge || 400
  const paar = (q) => [...new Set([-250, 250].map((d) => { const x = Math.min(q.m[0] - h.x0, h.x1 - q.m[0]) < Math.min(q.m[1] - h.y0, h.y1 - q.m[1]); return wandBei(sw.filter((s) => s.art === 'AW'), x ? [q.m[0], q.m[1] + d] : [q.m[0] + d, q.m[1]]).modul }))].join(' und ')
  const seiten = stapel(o, [
    ['Lageplan', (y, nr) => lage(o, exp, D, y, nr, { t: `Lage der ${lb.length} Lochbleche`, sub: 'Innen am Rähm, mittig über jedem Elementstoß.', teile: alle, kopf: 'Mitte des Blechs, in cm ab Plattenkante', spalten: [['Nr.', 50], ['Seite', 80], ['Stoß', 140], ['Maß', 180]], zeile: (q, i) => { const k = kanteText(h, q.m); return [String(i + 1), k.seite, paar(q), k.mass] } })],
    ['Nagelbild', (y, nr) => {
      const k = bild(o, exp, { nr, t: 'Ansicht von innen', sub: `Je Seite ${zy.length / 2} Kammnägel 4 × 40 in zwei Reihen.`, y, x: M + 60, oben: 70, ansicht: { p: (q) => [q[1], q[2], q[0]], achse: 0 }, f: [u - 330, ober - 250, u + 330, ober + 40], w: 1000, h: 480 })
      k.zeichne(wand, { vm: false }); k.zeichne([e.b], { art: 'jetzt', farbe: ['#9fb0bd', '#36424d'] })
      k.schnur([X, u, ober + 30], [X, u, ober - 240]).label([X, u, ober - 236], 'Stoß', { farbe: BLAU, fett: true })
      const re = [...new Set(zy.map((q) => Math.round(q[1] - u)).filter((v) => v > 0))].sort((a, b) => a - b), zU = Math.min(...zy.map((q) => q[2]))
      k.mass([X, u - L / 2, ober], [X, u, ober], `${c1(L / 2)} cm`, { ab: 40 }).mass([X, u, ober], [X, u + L / 2, ober], `${c1(L / 2)} cm`, { ab: 40 })
      let a = 0; for (const v of re) { k.mass([X, u + a, zU - 20], [X, u + v, zU - 20], c1(v - a), { ab: -34 }); a = v }
      const q0 = e.b.teile.quader[0], t1 = e.m[2] + [0, 1, 2].reduce((a, i) => a + Math.abs(q0[5 + 3 * i]) * q0[12 + i], 0) / 2; k.mass([X, u - L / 2 - 30, t1], [X, u - L / 2 - 30, ober], `${c1(ober - t1)} cm`, { ab: 20 })
      liste(o, M + 1110, k.y0 + 10, 'Merken', ['Erst eine Seite fertig nageln', ['Rähme vorher mit einer Zwinge bündig', 'und dicht zusammenziehen'], 'Danach alle Wände auf Lot prüfen'])
      return k.y1 + 40
    }],
  ])
  return blatt(o, seiten.h, plan.step, seiten.tabs)
}

function moertelBlatt(plan, exp) {
  const D = daten(plan, exp), { h, sw, teile } = D, o = [], qm = teile.filter((b) => b.rolle === 'QMB')
  const vol = qm.reduce((a, b) => a + b.teile.quader.reduce((c, q) => c + q[12] * q[13] * q[14], 0), 0) / 1e6
  const seiten = stapel(o, [
    ['Schnitt', (y, nr) => {
      const k = bild(o, exp, { nr, t: 'Mörtel unter der Außenwand', sub: 'Schnitt durch den Plattenrand, außen ist links.', y, x: M + 60, oben: 50, ansicht: ANSICHT.quer, f: [-260, -110, 330, 150], w: 1040, h: 480 })
      const R = (a, z0, b, z1, fi, ra) => poly(o, [[a, z0], [b, z0], [b, z1], [a, z1]].map(k.auf), fi, ra, 2), q = (a, z) => [0, a, z]
      R(0, -110, 330, OK, ...BETON); R(0, OK, 160, -3, '#b98a4a', C.jetztRand); R(0, -3, 190, 0, ...BAHN); R(0, 0, 160, 60, '#ecd3a4', C.vorherRand); R(0, 60, 160, 120, '#ecd3a4', C.vorherRand)
      R(163, OK, 187, -3, '#d9b36a', C.jetztRand); R(-230, -14, -12, -4, '#d9b36a', C.jetztRand)
      k.pfeil(q(-240, 30), q(-30, 30), null); k.label(q(-135, 44), 'stopfen', { farbe: AKZENT, fett: true, g: 20 })
      k.mass(q(0, -40), q(160, -40), '16 cm voll ausgefüllt', { ab: 0 }).mass(q(230, OK), q(230, -3), '12 mm', { ab: -20 })
      k.hin(q(-150, -9), 20, 110, 'Holzleiste, 1 cm dick'); k.hin(q(175, -9), 90, 120, 'Gegenleiste innen, danach wegnehmen'); k.hin(q(182, -1), 90, -90, 'Sperrbahn'); k.hin(q(120, 30), 190, -60, 'untere Schwelle')
      liste(o, M + 1180, k.y0 + 10, 'Merken', ['Beton nass, aber ohne Pfützen', ['Mörtel erdfeucht: Er hält als Kugel', 'in der Hand zusammen'], ['Von einem Ende zum anderen', 'arbeiten, keine Lücke lassen'], '24 Stunden nicht belasten'])
      return k.y1 + 30
    }],
    ['Reihenfolge', (y, nr) => {
      const k = platte(o, exp, D, { nr, t: 'Wo Mörtel hinkommt', sub: 'Unter jede Schwelle. An Türen bleibt der Beton frei.', y, rand: 250 })
      k.zeichne(qm, { art: 'jetzt', farbe: ['#b98a4a', C.jetztRand] })
      const aw = sw.filter((s) => s.art === 'AW'), lfm = (l) => m1(l.reduce((a, s) => a + Math.max(s.x1 - s.x0, s.y1 - s.y0), 0))
      liste(o, M + 1010, k.y0 + 10, 'Menge', [`Außenwände ${lfm(aw)} m, Innenwände ${lfm(sw.filter((s) => s.art !== 'AW'))} m`, `Bei 12 mm Fuge rund ${Math.ceil(vol)} Liter fertiger Mörtel`, ['Wo die Platte tiefer liegt, wird es', 'mehr: ein Viertel Reserve kaufen'], ['Erst die Außenwände rundum,', 'dann innen von beiden Seiten']])
      return k.y1 + 10
    }],
  ])
  return blatt(o, seiten.h, plan.step, seiten.tabs)
}

export const BLATT_BODEN = { 'BO.02': anrissBlatt, 'BO.03': bahnBlatt, 'WR.01': ankerBlatt, 'WR.02': rispeBlatt, 'WR.03': blechBlatt, 'WR.04': moertelBlatt }
