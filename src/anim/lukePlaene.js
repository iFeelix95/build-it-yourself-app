/** Zeichenblätter Bodenluke im Flur (LU.01 bis LU.04). Grundriss von oben, Norden (Außenwand) oben. */
import { C } from './roofPlan.js'
import { ANSICHT, bild, liste, stapel } from './bauBild.js'
import { cm } from './stepPlan.js'
import { klappen, luke } from './lukeRegie.js'
import { M, blatt, titel } from './zeichnen.js'

const HOLZ = ['#efe4cd', '#b59f78'], NEU = ['#dcb984', '#7a5a2a'], WEISS = ['#ffffff', '#4b4b4b'], PLATTE = ['#e6d3b0', '#8a6a3c'], ROT = '#a92f22', GELB = ['#ecc94b', '#7d5f0c']
const kontrolle = (o, y, nr, kopf, zeilen) => { titel(o, String(nr), M, y + 40, 'Fertig, wenn alles stimmt'); return liste(o, 90, y + 90, kopf, zeilen, { haken: true }) + 20 }
const oeffnung = (k, L) => { const { x: [a, b], y: [c, d] } = L; [[a, c, b, c], [b, c, b, d], [b, d, a, d], [a, d, a, c]].forEach(([p, q, s, t]) => k.schnur([p, q, 0], [s, t, 0], { farbe: ROT, w: 3.5, strich: '' })) }

function wechselBlatt(plan, exp) {
  const L = luke(exp), o = [], { x, y: yy, u, m, nord, wechsel, balken, vg } = L, n = wechsel[0].b.buchstabe, ns = vg[0].buchstabe, orte = vg[0].familie.orte, breit = x[1] - x[0], lang = yy[1] - yy[0]
  const seite = orte.filter((q) => q[1] < m[0]), vom = Math.abs(seite[0][1] - x[0])
  const B = stapel(o, [
    ['Lage', (y, nr) => {
      const k = bild(o, exp, { nr, t: 'Wo die Öffnung sitzt', sub: 'Flur von oben gesehen. Maße ab der Außenwand im Norden, innen ab der OSB, und zwischen den Balken.', y, ansicht: ANSICHT.oben, f: [x[0] - 700, yy[0] - 500, x[1] + 700, nord + 120], w: 800, h: 1250, x: 220, oben: 60 })
      k.zeichne(balken, { farbe: HOLZ }).zeichne(wechsel.map((q) => q.b), { farbe: NEU }); oeffnung(k, L)
      k.schnur([x[0] - 700, nord, 0], [x[1] + 700, nord, 0], { farbe: C.linie, w: 4, strich: '' }).label([m[0], nord, 0], 'Außenwand Nord', { farbe: '#6b5a48', dy: -16 })
      k.mass([x[0] - 260, yy[1], 0], [x[0] - 260, nord, 0], cm(nord - yy[1]), { ab: 0 }).mass([x[0] - 480, yy[0], 0], [x[0] - 480, nord, 0], cm(nord - yy[0]), { ab: 0 }).mass([x[1] + 240, yy[0], 0], [x[1] + 240, yy[1], 0], cm(lang), { ab: 0, seite: -1 }).mass([x[0], m[1] + 180, 0], [x[1], m[1] + 180, 0], cm(breit), { ab: 0 })
      k.label([m[0], m[1], 0], 'Öffnung', { fett: true, farbe: ROT }).hin([m[0], wechsel[1].h[1][1] - 30, 0], 190, -80, 'Wechsel', { chip: n }).hin([m[0], wechsel[0].h[1][0] + 30, 0], 190, 80, 'Wechsel', { chip: n }).hin([x[1] + 40, nord - 700, 0], 110, 40, 'Balken, bleibt ganz')
      const r = liste(o, k.x1 + 260, k.y0 + 60, 'Zuschnitt', [[`2 Hölzer 8 × 28 cm (${n}),`, `je ${cm(breit)} cm lang`], ['vorher zwischen den Balken', 'nachmessen'], [`${vg.length * orte.length} Schrauben 8 × 140 (${ns})`], [`Diagonale der Öffnung: ${cm(Math.hypot(breit, lang))} cm,`, 'beide gleich']])
      return Math.max(k.y1, r) + 30
    }],
    ['Schrauben', (y, nr) => {
      const w = wechsel.find((q) => Math.abs(q.h[1][1] - yy[0]) < 5 || Math.abs(q.h[1][0] - yy[0]) < 5), k = bild(o, exp, { nr, t: 'Schrauben an einem Ende', sub: 'Links von oben gesehen, rechts von der Öffnung aus. Am anderen Ende spiegelbildlich.', y, ansicht: ANSICHT.oben, f: [x[0] - 130, yy[0] - 130, x[0] + 230, yy[0] + 70], w: 720, h: 420, x: 120, oben: 50 })
      k.zeichne(balken, { farbe: HOLZ }).zeichne([w.b], { farbe: NEU, deck: 0.7 }).zeichne([vg.find((b) => Math.abs(b.familie.orte[0][2] - yy[0]) < 5)], { art: 'jetzt' })
      k.mass([x[0], yy[0], 0], [x[0] + vom, yy[0], 0], cm(vom), { ab: 26 }).hin([x[0] + vom - 30, yy[0] - 30, 0], 60, 130, '45 Grad', { chip: ns })
      const s = bild(o, exp, { nr, t: '', y, ansicht: ANSICHT.sued, f: [x[0] - 60, u - 40, x[0] + 230, u + 320], w: 430, h: 420, x: k.x1 + 200, oben: 50 })
      s.zeichne([w.b], { farbe: NEU }); seite.forEach((q) => s.nr([q[1], yy[0], q[3]], '', { r: 8, fill: ROT }))
      seite.forEach((q, i) => s.mass([x[0] + 80 + i * 55, yy[0], u], [x[0] + 80 + i * 55, yy[0], q[3]], cm(q[3] - u), { ab: 0, seite: -1 }))
      return Math.max(k.y1, s.y1) + 50
    }],
    ['Kontrolle', (y, nr) => kontrolle(o, y, nr, 'Wechsel', [['Öffnung nachgemessen, bevor die Treppe bestellt wird'], ['Wechsel oben an der Deckenplatte, unten bündig mit den Balken'], ['je Ende drei Schrauben, Köpfe im Holz versenkt'], ['beide Diagonalen gleich lang'], ['Verschraubung ist noch nicht statisch nachgewiesen']])],
  ])
  return blatt(o, B.h, plan.step, B.tabs)
}

function saegeBlatt(plan, exp) {
  const L = luke(exp), o = [], { x, y: yy, m, o: ob, u, wechsel, balken, platten, hb } = L, ns = hb[0].buchstabe
  const B = stapel(o, [
    ['Sägeschnitt', (y, nr) => {
      const k = bild(o, exp, { nr, t: 'Sägen und festschrauben', sub: 'Von oben gesehen. Rot: Sägeschnitt genau an Balken und Wechseln. Punkte: Schrauben von oben.', y, ansicht: ANSICHT.oben, f: [x[0] - 420, yy[0] - 330, x[1] + 420, yy[1] + 330], w: 900, h: 1100, x: 200, oben: 60 })
      k.zeichne(platten, { farbe: PLATTE, deck: 0.6 }).zeichne([...balken, ...wechsel.map((q) => q.b)], { farbe: HOLZ, deck: 0.45, strich: '8 6' }); oeffnung(k, L)
      for (const p of [[x[0] + 14, yy[0] + 14], [x[1] - 14, yy[0] + 14], [x[1] - 14, yy[1] - 14], [x[0] + 14, yy[1] - 14]]) k.nr([...p, 0], '', { r: 9, fill: '#1d1d1d' })
      const q = hb.flatMap((b) => b.familie.orte), unten = hb[0].familie.orte.map((p) => p[1]).sort((a, b) => a - b)
      q.forEach((p) => k.nr([p[1], p[2], 0], '', { r: 6, fill: ROT }))
      const Y = Math.min(...q.map((p) => p[2])); k.mass([x[0], Y - 90, 0], [unten[0], Y - 90, 0], cm(unten[0] - x[0]), { ab: 0 }).mass([unten[0], Y - 90, 0], [unten[1], Y - 90, 0], cm(unten[1] - unten[0]), { ab: 0 }).mass([unten[1], Y - 90, 0], [unten[2], Y - 90, 0], cm(unten[2] - unten[1]), { ab: 0 })
      k.mass([x[1] + 150, Math.min(yy[0], Y), 0], [x[1] + 150, yy[0], 0], cm(yy[0] - Y), { ab: 0, seite: -1 }).hin([x[0] + 14, yy[1] - 14, 0], -110, -110, 'Loch 12 mm').hin([unten[1], yy[1] + 40, 0], 120, -120, 'Schraube 5 × 80', { chip: ns })
      const r = liste(o, k.x1 + 60, k.y0 + 60, 'Reihenfolge', [['vier Löcher in die Ecken'], ['lange Seiten sägen'], ['kurze Seiten sägen, eine Person', 'hält von unten mit einer Latte'], ['oben schrauben'], ['Öffnung abdecken']])
      return Math.max(k.y1, r) + 30
    }],
    ['Schnitt', (y, nr) => {
      const k = bild(o, exp, { nr, t: 'Schnitt durch den Rand', sub: 'Längs durch den Flur. Rechts die Öffnung.', y, ansicht: ANSICHT.quer, f: [yy[0] - 330, u - 60, yy[0] + 240, ob + 100], w: 1000, h: 700, x: 190, oben: 40 })
      k.zeichne([wechsel[0].b], { farbe: NEU, schnitt: m[0] }); k.zeichne(platten, { farbe: PLATTE, schnitt: m[0] })
      const g = [m[0], yy[0], 0]; k.schnur([g[0], yy[0], ob - 25], [g[0], yy[0], ob + 60], { farbe: ROT, w: 4, strich: '' }).hin([g[0], yy[0] + 120, ob + 11], 60, 90, 'dieses Stück fällt weg').hin([g[0], yy[0] - 40, u + 90], 170, 60, 'Wechsel')
      const p = hb[0].familie.orte[0]; k.schnur([g[0], p[2], ob + 22], [g[0], p[2], ob - 58], { farbe: C.vm, w: 8, strich: '' }).hin([g[0], p[2], ob + 20], -140, -40, 'Schraube 5 × 80', { chip: ns })
      return k.y1 + 50
    }],
    ['Kontrolle', (y, nr) => kontrolle(o, y, nr, 'Öffnung', [['Balken und Wechsel nicht angesägt'], ['Plattenrand steht höchstens 5 mm über'], ['je Seite drei Schrauben von oben'], ['Öffnung oben abgedeckt, angeschraubt und beschriftet']])],
  ])
  return blatt(o, B.h, plan.step, B.tabs)
}

function treppenBlatt(plan, exp) {
  const L = luke(exp), o = [], { x, y: yy, u, m, kasten, deckel, treppe, halt, wechsel, balken } = L, kq = kasten.teile.quader[0], k0 = [kq[0], kq[1], kq[2]], lb = kq[12], tief = Math.floor(u - k0[2]), ns = halt.buchstabe, kl = klappen(L)
  const B = stapel(o, [
    ['Einbau quer', (y, nr) => {
      const k = bild(o, exp, { nr, t: 'Schnitt quer durch die Öffnung', sub: 'Links und rechts die Deckenbalken. Die gestrichelte Linie ist später die Unterseite vom Gipskarton.', y, ansicht: ANSICHT.sued, f: [x[0] - 160, u - 130, x[1] + 160, u + 400], w: 1100, h: 760, x: 190, oben: 40 }), Y = halt.familie.orte[1][2]
      k.zeichne(balken, { farbe: HOLZ, schnitt: -Y }).zeichne([kasten, deckel], { farbe: WEISS, schnitt: -Y }).zeichne(treppe, { farbe: NEU, schnitt: -Y })
      for (const q of halt.familie.orte.filter((p) => Math.abs(p[2] - Y) < 5)) k.schnur([q[1], Y, q[3]], [q[1] - q[4] * 100, Y, q[3]], { farbe: C.vm, w: 9, strich: '' })
      k.schnur([x[0] - 160, Y, k0[2]], [k0[0], Y, k0[2]], { strich: '10 7' }).mass([x[0] - 60, Y, k0[2]], [x[0] - 60, Y, u], cm(tief), { ab: 0 }).mass([x[1], Y, u + 330], [x[0], Y, u + 330], cm(x[1] - x[0]), { ab: 0 }).mass([k0[0] + lb, Y, u + 250], [x[1], Y, u + 250], 'knapp 1', { ab: 0 })
      const q = halt.familie.orte.find((p) => p[1] > m[0]); k.mass([x[1] + 110, Y, u], [x[1] + 110, Y, q[3]], cm(q[3] - u), { ab: 0, seite: -1 }).hin([q[1], Y, q[3]], -190, 60, 'Schraube 6 × 100', { chip: ns }).hin([m[0], Y, k0[2] + 30], 60, 90, 'Deckel, unten bündig mit der Decke')
      return k.y1 + 60
    }],
    ['Offen', (y, nr) => {
      const w = kl.auf * Math.PI / 180, H = [m[0], deckel.teile.quader[0][1], k0[2]], fuss = [m[0], H[1] + kl.lang * Math.cos(w), -15], k = bild(o, exp, { nr, t: 'Treppe ausgeklappt', sub: 'Schnitt längs durch den Flur, Süden links. Gezeichnet bis zur Rohplatte.', y, ansicht: ANSICHT.quer, f: [yy[0] - 700, -120, yy[1] + 900, u + 420], w: 1000, h: 1200, x: 170, oben: 40 })
      k.zeichne([...wechsel.map((q) => q.b)], { farbe: HOLZ, schnitt: m[0] }).zeichne([kasten], { farbe: WEISS, schnitt: m[0] })
      k.schnur([m[0], yy[0] - 700, -15], [m[0], yy[1] + 900, -15], { farbe: C.linie, w: 4, strich: '' }).schnur([m[0], yy[0] - 700, 175], [m[0], yy[1] + 900, 175], { strich: '10 7' }).schnur(H, fuss, { farbe: NEU[1], w: 22, strich: '' }).schnur(H, fuss, { farbe: NEU[0], w: 16, strich: '' })
      k.mass([m[0], H[1], 60], [m[0], fuss[1], 60], cm(fuss[1] - H[1]), { ab: 0 }).label([m[0], yy[1] + 560, 175], 'später fertiger Boden', { dy: -16 }).label([m[0], yy[1] + 640, -15], 'Rohplatte', { dy: 22 })
      const r = liste(o, k.x1 + 60, k.y0 + 60, 'Merken', [['Maß des Herstellers für den', 'Platz davor geht vor'], ['unteres Teil erst kürzen, wenn', 'der Fußboden fertig ist (19 cm höher)'], ['Abdeckung oben bleibt, bis das', 'Geländer steht (nächster Schritt)'], ['Größe ist ein Sondermaß:', 'vom Händler bestätigen lassen']])
      return Math.max(k.y1, r) + 40
    }],
    ['Kontrolle', (y, nr) => kontrolle(o, y, nr, 'Bodentreppe', [[`Unterkante ${cm(tief)} cm unter den Balken, an allen vier Ecken`], ['Diagonalen im Kasten gleich'], [`${halt.familie.orte.length} Schrauben 6 × 100, dünnes Holz dahinter`], ['Deckel geht auf und zu, ohne zu streifen'], ['Fuge rundum mit Mineralwolle gefüllt'], ['Abdeckung liegt oben noch über der Öffnung']])],
  ])
  return blatt(o, B.h, plan.step, B.tabs)
}

function gelaenderBlatt(plan, exp) {
  const L = luke(exp), o = [], { x, y: yy, m, balken, wechsel, pfosten, rohre, buegel, fuss, klein } = L
  const P = pfosten.map((b) => b.familie.orte[0].slice(1, 4)), ok = P[0][2], nr = pfosten[0].buchstabe, so = fuss.familie.orte, [dx, dy] = [P[1][0] - P[0][0], P[2][1] - P[0][1]]
  const hz = (b) => { const q = b.teile.quader[b.teile.quader.length - 1]; return q[2] + q[14] }, oben = Math.max(...pfosten.map(hz)), knie = Math.min(...rohre.map((b) => b.teile.quader[0][2]))
  const B = stapel(o, [
    ['Aufstellen', (y, n) => {
      const k = bild(o, exp, { nr: n, t: 'Wo die Pfosten stehen', sub: 'Von oben gesehen, Norden oben. Beige: Holz unter dem Boden. Punkte: Schrauben 6 × 50.', y, ansicht: ANSICHT.oben, f: [x[0] - 420, yy[0] - 330, x[1] + 420, yy[1] + 250], w: 900, h: 1050, x: 200, oben: 60 })
      k.zeichne([...balken, ...wechsel.map((q) => q.b)], { farbe: HOLZ }); oeffnung(k, L); k.zeichne([...rohre, ...pfosten], { farbe: GELB }).zeichne([buegel], { farbe: ['#fff', ROT] })
      so.forEach((q) => k.nr([q[1], q[2], 0], '', { r: 5, fill: '#1d1d1d' }))
      k.mass([P[0][0], P[0][1] - 170, 0], [P[1][0], P[0][1] - 170, 0], cm(dx), { ab: 0 }).mass([P[1][0] + 230, P[1][1], 0], [P[1][0] + 230, P[3][1], 0], cm(dy), { ab: 0, seite: -1 })
      k.mass([x[0] - 200, P[0][1], 0], [x[0] - 200, yy[0], 0], cm(yy[0] - P[0][1]), { ab: 0 }).mass([P[2][0], P[2][1] + 130, 0], [x[0], P[2][1] + 130, 0], cm(x[0] - P[2][0]), { ab: 0 })
      k.label([m[0], m[1], 0], 'Öffnung', { fett: true, farbe: ROT }).hin([m[0] - 120, P[0][1], 0], -150, 150, 'Bügel zum Hochheben', { farbe: ROT })
      const r = liste(o, k.x1 + 60, k.y0 + 60, 'Im Paket', [[`4 Pfosten (${nr})`], [`${rohre.length} Rohre zum Ausziehen`], ['1 Bügel mit Bolzen M8'], [`${so.length} Schrauben 6 × 50 (${fuss.buchstabe})`], [`${klein.familie.orte.length} Blechschrauben 4,2 × 19 (${klein.buchstabe})`], [`Diagonale: ${cm(Math.hypot(dx, dy))} cm,`, 'Mitte bis Mitte, beide gleich']])
      return Math.max(k.y1, r) + 30
    }],
    ['Höhen', (y, n) => {
      const k = bild(o, exp, { nr: n, t: 'Schnitt längs durch den Spitzboden', sub: 'Süden links. Darüber die Unterkante der Sparren. Höhen ab Oberkante Boden.', y, ansicht: ANSICHT.quer, f: [yy[0] - 700, ok - 330, yy[1] + 700, ok + 2250], w: 1000, h: 1000, x: 190, oben: 40 })
      const first = Math.max(...exp.bauteile.filter((b) => b.rolle === 'SP' && b.profil).slice(0, 1).flatMap((b) => { const q = b.profil.punkte, mitte = Math.max(...q.map((p) => p[0])); return [Math.min(...q.filter((p) => Math.abs(p[0] - mitte) < 1).map((p) => p[1]))] })), fy = Math.max(...exp.bauteile.filter((b) => b.rolle === 'SP' && b.profil).slice(0, 1).flatMap((b) => b.profil.punkte.map((p) => p[0]))), dach = (v) => first - Math.abs(v - fy) * Math.tan(Math.PI / 6)
      k.schnur([0, yy[0] - 700, dach(yy[0] - 700)], [0, fy, first], { farbe: C.linie, w: 4, strich: '' }).schnur([0, fy, first], [0, yy[1] + 700, dach(yy[1] + 700)], { farbe: C.linie, w: 4, strich: '' })
      k.schnur([0, yy[0] - 700, ok], [0, yy[0], ok], { farbe: C.linie, w: 4, strich: '' }).schnur([0, yy[1], ok], [0, yy[1] + 700, ok], { farbe: C.linie, w: 4, strich: '' }).zeichne(wechsel.map((q) => q.b), { farbe: HOLZ }).zeichne([...rohre.filter((b) => b.laenge > 700), ...pfosten], { farbe: GELB })
      const h = (v, z0, z1, dreh = {}) => k.mass([0, v, z0], [0, v, z1], cm(Math.round((z1 - z0) / 5) * 5), { ab: 0, ...dreh })
      h(yy[1] + 300, ok, oben, { seite: -1 }); h(yy[1] + 480, ok, knie, { seite: -1 }); h(yy[0] - 160, ok, dach(yy[0] - 160)); h(fy, oben, first)
      k.label([0, yy[0] - 420, ok - 120], 'Ausstieg', { fett: true }).label([0, yy[1] + 420, ok - 120], 'Norden', { farbe: '#6b5a48' })
      const r = liste(o, k.x1 + 60, k.y0 + 60, 'Merken', [['vorgeschrieben sind', 'mindestens 90 cm Höhe'], ['am Ausstieg Kopf einziehen'], ['Anleitung des Herstellers', 'geht vor']])
      return Math.max(k.y1, r) + 40
    }],
    ['Kontrolle', (y, n) => kontrolle(o, y, n, 'Schutzgeländer', [['alle vier Pfosten stehen über Holz'], ['Pfosten lotrecht, Diagonalen gleich'], ['alle Rohrenden mit Blechschraube gesichert'], ['Bügel bleibt von allein im Auflager'], ['nichts wackelt beim Rütteln'], ['erst danach Abdeckung weggenommen']])],
  ])
  return blatt(o, B.h, plan.step, B.tabs)
}

export const BLATT_LUKE = { 'LU.04': gelaenderBlatt, 'LU.01': wechselBlatt, 'LU.02': saegeBlatt, 'LU.03': treppenBlatt }
