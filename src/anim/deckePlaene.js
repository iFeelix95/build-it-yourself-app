/** Zeichenblätter der Decke von unten (DK.01, DK.02, DK.04, TG.04). Grundrisse von oben, Norden (Außenwand) oben, Maße ab den Wänden. */
import { C } from './roofPlan.js'
import { ANSICHT, bild, liste, stapel, tabelle } from './bauBild.js'
import { cm } from './stepPlan.js'
import { cm2 } from './regieHilfe.js'
import { decke } from './deckeRegie.js'
import { RAUCHMELDER } from './deckeRaeume.js'
import { raumBlaetter } from './deckeRaeumePlaene.js'
import { M, blatt, titel } from './zeichnen.js'

const HOLZ = ['#efe4cd', '#b59f78'], WAND = ['#e3ddd2', '#9b9082'], WOLLE = ['#f0dc8c', '#a88f35'], FOLIE = ['#d3e0e6', '#5f7f8e'], BAND = ['#2c5f9e', '#1b3f6b'], LATTE = ['#dcb984', '#7a5a2a'], BLAU = '#1d5fa8', ROT = '#a92f22'

/** Raum von oben mit Balken; alles Weitere kommt darüber */
function raumBild(o, exp, a, y, nr, t, sub, { rand = 260, h = 1050, w = 1000, x = 190 } = {}) {
  const f = [a.x[0] - rand, a.y[0] - rand, a.x[1] + rand, a.y[1] + rand], k = bild(o, exp, { nr, t, sub, y, ansicht: ANSICHT.oben, f, w, h, x, oben: 60 })
  const e = [[a.x[0], a.y[0], 0], [a.x[1], a.y[0], 0], [a.x[1], a.y[1], 0], [a.x[0], a.y[1], 0]]
  k.balken = (stil = {}) => k.zeichne(a.holz.filter((q) => q.lo[0] < a.x[1] + 250).map((q) => q.b), { farbe: HOLZ, ...stil })
  k.waende = () => { e.forEach((p, i) => k.schnur(p, e[(i + 1) % 4], { farbe: C.linie, w: 4, strich: '' })); return k }
  k.namen = () => k.label([a.mitte[0], a.y[1] + rand, 0], 'Außenwand Nord', { farbe: '#6b5a48', dy: -16 }).label([a.mitte[0], a.y[0] - rand + 50, 0], 'Innenwand', { farbe: '#6b5a48' })
  return k
}
const kontrolle = (o, y, nr, kopf, zeilen) => { titel(o, String(nr), M, y + 40, 'Fertig, wenn alles stimmt'); return liste(o, 90, y + 90, kopf, zeilen, { haken: true }) + 20 }
/** Wände unter der Decke in einem Schnitt: nur die Hölzer und Platten der oberen 40 cm */
const wandTeile = (exp, ids) => exp.bauteile.filter((b) => ids.includes(b.modul) && b.lage && /^(Schwelle\/Rähm|Beplankung|Ständer)$/.test(b.bauteilart))

/* ── DK.01 ── */
function daemmBlatt(plan, exp) {
  const a = decke(exp), o = [], { x, y: yy, u, felder, voll } = a, n = felder[0].stuecke[0].b.buchstabe, l = felder[0].stuecke[0].y
  const B = stapel(o, [
    ['Schlafen 1', (y, nr) => {
      const k = raumBild(o, exp, a, y, nr, 'Schlafzimmer 1: Dämmung zwischen den Balken', 'Von oben gesehen wie ein Grundriss. Zahlen im Kreis: Reihenfolge der Felder, je Feld von der Außenwand her.')
      k.balken().zeichne(felder.flatMap((f) => f.stuecke.map((q) => q.b)), { farbe: WOLLE }).waende().namen()
      const folge = [...felder.filter((f) => f.breite > voll - 5), ...felder.filter((f) => f.breite <= voll - 5)]
      folge.forEach((f, i) => { const m = (f.x[0] + f.x[1]) / 2; k.nr([m, a.mitte[1], 0], i + 1) })
      felder.forEach((f, i) => k.mass([f.x[0], yy[1] + 175, 0], [f.x[1], yy[1] + 175, 0], cm(f.breite), { ab: 0, g: i === 0 || i === felder.length - 1 ? 16 : 18 }))
      k.mass([x[0] - 60, l[0], 0], [x[0] - 60, l[1], 0], cm(l[1] - l[0]), { ab: 0 })
      const r = liste(o, k.x1 + 40, k.y0 + 60, 'Zuschnitt', [['breite Felder:', `${cm(voll + 10)} × ${cm(l[1] - l[0])} cm`], ['Rand links:', `${cm(felder[0].breite + 10)} × ${cm(l[1] - l[0])} cm`], ['Rand rechts:', `${cm(felder[felder.length - 1].breite + 10)} × ${cm(l[1] - l[0])} cm`], ['immer 1 cm breiter', 'als das Feld'], ['28 cm dick', `(${n})`]])
      return Math.max(k.y1, r) + 30
    }],
    ...raumBlaetter(plan.step.id, o, exp),
    ['Außenwand', (y, nr) => {
      const f = felder.find((q) => q.breite > voll - 5), X = (f.x[0] + f.x[1]) / 2, k = bild(o, exp, { nr, t: 'Schnitt an der Außenwand', sub: 'Links innen, rechts draußen. Die Dämmung liegt oben auf der Wand.', y, ansicht: ANSICHT.quer, f: [yy[1] - 700, u - 380, yy[1] + 330, u + 340], w: 1000, h: 700, x: 170, oben: 30 })
      k.zeichne(wandTeile(exp, ['W9']), { schnitt: X, farbe: WAND }).zeichne(exp.bauteile.filter((b) => /^(RB|DBL)$/.test(b.rolle)), { schnitt: X, farbe: HOLZ }).zeichne(f.stuecke.map((q) => q.b), { schnitt: X, farbe: WOLLE })
      const s = f.stuecke[0]
      k.mass([X, s.y[1], u + 280], [X, yy[1], u + 280], cm(s.y[1] - yy[1]), { ab: 26 }).mass([X, yy[1] - 560, u], [X, yy[1] - 560, u + 280], '28', { ab: 0 })
      k.hin([X, yy[1] - 300, u + 140], -120, 150, ['Dämmung, unten bündig', 'mit den Balken'], { chip: n }).hin([X, yy[1] + 90, u - 60], 90, 90, ['oberstes Holz', 'der Außenwand']).hin([X, yy[1] - 100, u + 291], -80, -40, 'Deckenplatte')
      return k.y1 + 40
    }],
    ['Kontrolle', (y, nr) => kontrolle(o, y, nr, 'Dämmung', [['jedes Stück hält von allein'], ['kein Spalt, weder an den Balken noch an den Stößen'], ['bis zur Außenseite der Außenwand geschoben'], ['über den Innenwänden ist kein Streifen offen'], ['Folie liegt bereit, sie kommt gleich danach']])],
  ])
  return blatt(o, B.h, plan.step, B.tabs)
}

/* ── DK.02 ── */
function folieBlatt(plan, exp) {
  const a = decke(exp), o = [], { x, y: yy, u, bahnen, stoss, rand, klammern } = a, n = bahnen[0].b.buchstabe, nb = stoss[0].b.buchstabe, nk = klammern[0].b.buchstabe
  const B = stapel(o, [
    ['Schlafen 1', (y, nr) => {
      const k = raumBild(o, exp, a, y, nr, 'Schlafzimmer 1: drei Bahnen Folie', 'Von oben gesehen, rechts beginnen. Blau: Klebeband. Maße in cm.')
      k.balken()
      bahnen.forEach((q) => k.zeichne([q.b], { farbe: FOLIE, deck: 0.55, rand: 2.4 }))
      k.zeichne([...stoss, ...rand].map((q) => q.b), { farbe: BAND, deck: 0.8 }).waende().namen()
      bahnen.forEach((q, i) => { const lo = i ? bahnen[i - 1].x[0] : x[1], m = i ? (Math.max(q.x[0], bahnen[i + 1] ? bahnen[i + 1].x[1] : q.x[0]) + lo) / 2 : (q.x[0] + q.x[1]) / 2; k.nr([m, a.mitte[1], 0], i + 1, { r: 22 }).mass([q.x[0], yy[1] + 90 + i * 60 - 40, 0], [q.x[1], yy[1] + 90 + i * 60 - 40, 0], String(Math.round((q.x[1] - q.x[0]) / 10)), { ab: 0 }) })
      bahnen.slice(1).forEach((q, i) => k.mass([bahnen[i].x[0], yy[0] + 500, 0], [q.x[1], yy[0] + 500, 0], cm(q.x[1] - bahnen[i].x[0]), { ab: 0 }))
      const r = liste(o, k.x1 + 40, k.y0 + 60, 'Zuschnitt', [[`3 Bahnen, je ${cm(yy[1] - yy[0] + 50)} cm lang`, '(5 cm Reserve)'], ...bahnen.map((q, i) => [`Bahn ${i + 1}: ${Math.round((q.x[1] - q.x[0]) / 10)} cm breit`]), ['Rolle ist 150 cm breit'], [`Folie ${n}, Klebeband ${nb}`]])
      return Math.max(k.y1, r) + 30
    }],
    ...raumBlaetter(plan.step.id, o, exp),
    ['Stoß', (y, nr) => {
      const Y = a.mitte[1], q = stoss[0], X = q.m[0], k = bild(o, exp, { nr, t: 'Stoß unter dem Balken', sub: 'Schnitt quer zum Balken. Folie und Band sind zur besseren Sicht dicker und mit Abstand gezeichnet.', y, ansicht: ANSICHT.sued, f: [X - 330, u - 110, X + 330, u + 190], w: 1060, h: 520, x: 170, oben: 30 })
      const lage = (x0, x1, dz, farbe, w) => k.schnur([x0, Y, u - dz], [x1, Y, u - dz], { farbe, w, strich: '' })
      k.zeichne(a.felder.flatMap((f) => f.stuecke.map((s) => s.b)), { schnitt: -Y, farbe: WOLLE }).zeichne(a.balken.map((s) => s.b), { schnitt: -Y, farbe: HOLZ })
      lage(bahnen[0].x[0], X + 330, 8, FOLIE[1], 7); lage(X - 330, bahnen[1].x[1], 20, '#2f5565', 7); lage(q.x[0], q.x[1], 31, BAND[0], 9)
      k.mass([bahnen[0].x[0], Y, u - 60], [bahnen[1].x[1], Y, u - 60], cm(bahnen[1].x[1] - bahnen[0].x[0]), { ab: 0, seite: -1 }).mass([X - 30, Y, u + 60], [X, Y, u + 60], '3', { ab: 0 }).mass([X, Y, u + 60], [X + 30, Y, u + 60], '3', { ab: 0 })
      k.hin([X + 200, Y, u - 8], 40, 90, 'Bahn 1, zuerst', { chip: n }).hin([X - 290, Y, u - 20], 20, 100, 'Bahn 2, darüber', { chip: n }).hin([X + 12, Y, u - 31], 60, 60, 'Klebeband', { chip: nb }).hin([X + 25, Y, u + 120], 120, -40, 'Balken gibt Gegendruck')
      return k.y1 + 60
    }],
    ['Rand', (y, nr) => {
      const X = a.mitte[0], W = yy[1], k = bild(o, exp, { nr, t: 'Anschluss an die Außenwand', sub: 'Links innen, rechts draußen. Folie und Band sind dicker gezeichnet.', y, ansicht: ANSICHT.quer, f: [W - 230, u - 170, W + 120, u + 90], w: 900, h: 660, x: 170, oben: 30 })
      k.zeichne(wandTeile(exp, ['W9']), { schnitt: X, farbe: WAND }).zeichne(a.felder.flatMap((f) => f.stuecke.map((s) => s.b)), { schnitt: X, farbe: WOLLE })
      k.schnur([X, W - 230, u - 3], [X, W, u - 3], { farbe: '#2f5565', w: 8, strich: '' }).schnur([X, W - 30, u - 9], [X, W - 3, u - 9], { farbe: BAND[0], w: 9, strich: '' }).schnur([X, W - 3, u - 9], [X, W - 3, u - 30], { farbe: BAND[0], w: 9, strich: '' })
      k.mass([X, W - 50, u], [X, W - 50, u - 30], '3', { ab: 0 }).mass([X, W - 30, u + 25], [X, W, u + 25], '3', { ab: 0 })
      k.hin([X, W - 180, u - 3], -20, 110, 'Folie', { chip: n }).hin([X, W - 6, u - 24], -120, 90, 'Klebeband, gefaltet', { chip: nb }).hin([X, W + 8, u - 100], -140, 80, ['darunter frei lassen:', 'hier kommen Kabel']).hin([X, W + 60, u - 60], 90, 60, 'Außenwand')
      return k.y1 + 60
    }],
    ['Kontrolle', (y, nr) => kontrolle(o, y, nr, 'Luftdicht', [['bedruckte Seite zeigt in den Raum'], [`alle 20 cm eine Klammer (${nk}), nur im Balken`], ['jeder Stoß liegt unter einem Balken und ist verklebt'], ['Rand an allen Wänden verklebt, auch in den Ecken'], ['kein Loch neben einem Balken ohne Klebeband']])],
  ])
  return blatt(o, B.h, plan.step, B.tabs)
}

/* ── DK.04 ── */
function lattenBlatt(plan, exp) {
  const a = decke(exp), o = [], { x, y: yy, u, xs, latten: l } = a, n = l[0].b.buchstabe, ns = l[0].schrauben.b.buchstabe, ab = (q) => cm(yy[1] - q.m[1]), dick = l[0].z[1] - l[0].z[0], frei = x[1] - l[0].x[1]
  const B = stapel(o, [
    ['Schlafen 1', (y, nr) => {
      const k = raumBild(o, exp, a, y, nr, `Schlafzimmer 1: ${l.length} Latten quer unter den Balken`, 'Von oben gesehen. Links: Mitte der Latte ab der Außenwand. Unten: Mitte der Balken ab der linken Wand.', { rand: 330 })
      k.balken().zeichne(l.map((q) => q.b), { farbe: LATTE, deck: 0.9 }).waende().namen()
      for (const q of l) { for (const v of xs) k.nr([v, q.m[1], 0], '', { r: 5, fill: ROT }); k.label([x[0] - 40, q.m[1], 0], ab(q), { an: 'end', fett: true, farbe: C.mass }) }
      l.slice(1).forEach((q, i) => k.mass([x[1] + 80, l[i].m[1], 0], [x[1] + 80, q.m[1], 0], cm(l[i].m[1] - q.m[1]), { ab: 0, seite: -1 }))
      xs.forEach((v) => k.schnur([v, yy[0], 0], [v, yy[0] - 90, 0], { w: 1.4, farbe: C.mass, strich: '' }).label([v, yy[0] - 130, 0], cm(v - x[0]), { fett: true, farbe: C.mass }))
      const r = liste(o, k.x1 + 40, k.y0 + 60, 'Material', [[`${l.length} Latten 40 × 60 (${n})`, `je ${cm(l[0].x[1] - l[0].x[0])} cm lang`], [`${l.length * xs.length} Schrauben 6 × 100 (${ns})`, 'rote Punkte'], [`an beiden Enden ${cm(frei)} cm frei`], ['Reihenfolge der Schrauben:', 'Mitte zuerst, dann außen']])
      return Math.max(k.y1, r) + 30
    }],
    ...raumBlaetter(plan.step.id, o, exp),
    ['Schraube', (y, nr) => {
      const q = l[Math.floor(l.length / 2)], X = xs[2], k = bild(o, exp, { nr, t: 'Schnitt durch Latte und Balken', sub: 'Längs durch den Balken geschnitten.', y, ansicht: ANSICHT.quer, f: [q.m[1] - 230, u - 100, q.m[1] + 230, u + 130], w: 1000, h: 520, x: 170, oben: 30 })
      k.zeichne(a.balken.map((s) => s.b), { schnitt: X, farbe: HOLZ }).zeichne([q.b], { schnitt: X, farbe: LATTE })
      k.schnur([X, q.m[1] - 230, u - 1.5], [X, q.m[1] + 230, u - 1.5], { farbe: '#2f5565', w: 6, strich: '' }).schnur([X, q.m[1], u - dick], [X, q.m[1], u - dick + 100], { farbe: C.vm, w: 11, strich: '' }).schnur([X, q.m[1] - 6, u - dick + 1], [X, q.m[1] + 6, u - dick + 1], { farbe: C.vm, w: 8, strich: '' })
      k.mass([X, q.m[1] + 70, u], [X, q.m[1] + 70, u + 100 - dick], cm(100 - dick), { ab: 0 }).mass([X, q.m[1] + 70, u - dick], [X, q.m[1] + 70, u], cm(dick), { ab: 0 }).mass([X, q.m[1] - 30, u - dick - 25], [X, q.m[1] + 30, u - dick - 25], '6', { ab: 0, seite: -1 })
      k.hin([X, q.m[1] - 4, u + 40], -170, -60, 'Schraube 6 × 100', { chip: ns }).hin([X, q.m[1] - 150, u - 2], -10, 80, 'Folie, eingeklemmt').hin([X, q.m[1] + 150, u + 80], 50, -30, 'Balken')
      return k.y1 + 50
    }],
    ['Kontrolle', (y, nr) => kontrolle(o, y, nr, 'Latten', [['jede Latte hat in jedem Balken eine Schraube'], ['kein Abstand über 50 cm'], ['Richtlatte 2 m: höchstens 3 mm Luft'], [`an beiden Enden ${cm(frei)} cm frei`], ['Fehlbohrungen in der Folie überklebt']])],
  ])
  return blatt(o, B.h, plan.step, B.tabs)
}

/* ── TG.04 ── */
function kabelBlatt(plan, exp) {
  const a = decke(exp), o = [], { x, y: yy, u, latten: l, kabel, schellen } = a, nh = schellen[0].b.buchstabe, licht = kabel.find((k) => k.licht), netz = kabel.filter((k) => k.durch), L = licht.ende, farbe = (k) => (k.licht ? ROT : BLAU), nl = (k) => l.indexOf(k.latte) + 1
  const durch = netz.map((k) => k.p.filter((q) => q[0] > x[1])[0] || k.ende)
  const B = stapel(o, [
    ['Schlafen 1', (y, nr) => {
      const k = raumBild(o, exp, a, y, nr, 'Schlafzimmer 1: drei Kabel unter der Decke', `Von oben gesehen, die Latten sind von der Außenwand her nummeriert. Maße ab den Wänden, Punkte sind Schellen (${nh}).`, { rand: 330 })
      k.zeichne(l.map((q) => q.b), { farbe: LATTE, deck: 0.7 }).waende().namen()
      l.forEach((q, i) => k.label([x[0] - 40, q.m[1], 0], `Latte ${i + 1}`, { an: 'end', g: 16 }))
      for (const c of kabel) { for (let i = 1; i < c.p.length; i++) k.schnur(c.p[i - 1], c.p[i], { farbe: farbe(c), w: 5, strich: '' }); for (const s of c.schellen) k.nr(s.m, '', { r: 5, fill: '#333' }) }
      const punkt = (p, t) => { k.nr([p[0], p[1], 0], '', { r: 13, fill: ROT }); k.mass([x[0], p[1], 0], [p[0], p[1], 0], cm(p[0] - x[0]), { ab: 20 }).mass([p[0], p[1], 0], [p[0], yy[1], 0], cm(yy[1] - p[1]), { ab: -30 }).hin([p[0], p[1], 0], 90, 60, t) }
      punkt(L, 'Leuchte'); punkt(RAUCHMELDER[''], ['Rauchmelder,', 'nur Platz merken'])
      netz.forEach((c, i) => k.mass([x[1] + 70 + i * 160, durch[i][1], 0], [x[1] + 70 + i * 160, yy[1], 0], String(Math.round((yy[1] - durch[i][1]) / 10)), { ab: 0, seite: -1 }))
      const r = tabelle(o, k.x1 + 64, k.y0 + 50, 'Schellen', [['Kabel', 130], ['Latte', 70], ['Stück', 70, 'end']], kabel.map((c) => [c.licht ? 'Licht' : `Netzwerk ${netz.indexOf(c) + 1}`, String(nl(c)), String(c.schellen.length)]))
      liste(o, k.x1 + 64, r + 40, 'Merken', kabel.map((c) => [`Latte ${nl(c)}: Kabel auf der`, c.schellen[0].weg[1] > 0 ? 'Seite zur Außenwand' : 'Seite zur Innenwand']))
      return k.y1 + 30
    }],
    ...raumBlaetter(plan.step.id, o, exp),
    ['Löcher', (y, nr) => {
      const X = x[1] + 50, m = (durch[0][1] + durch[1][1]) / 2, k = bild(o, exp, { nr, t: 'Zwei Löcher 12 mm in der Innenwand', sub: 'Blick auf das oberste Holz der Wand zum Flur. Außenwand links.', y, ansicht: ANSICHT.west, f: [-m - 420, u - 160, -m + 420, u + 60], w: 1120, h: 460, x: 170, oben: 30 })
      k.zeichne(wandTeile(exp, ['W14']).filter((b) => b.bauteilart !== 'Beplankung'), { farbe: WAND }).schnur([X, m - 420, u], [X, m + 420, u], { farbe: C.linie, w: 3, strich: '' }).schnur([X, m - 420, u - 15], [X, m + 420, u - 15], { farbe: BAND[0], w: 30 * k.s * 0.98, strich: '' })
      durch.forEach((p, i) => { const z = p[2]; for (let j = 0; j < 20; j++) { const q = (n) => [X, p[1] + 6 * Math.cos((n * Math.PI) / 10), z + 6 * Math.sin((n * Math.PI) / 10)]; k.schnur(q(j), q(j + 1), { farbe: '#222', w: 4, strich: '' }) } k.hin([X, p[1], z - 6], i ? -60 : 60, 110, `${Math.round((yy[1] - p[1]) / 10)} cm ab Außenwand`) })
      k.mass([X, durch[0][1] + 80, u], [X, durch[0][1] + 80, durch[0][2]], cm2(u - durch[0][2]), { ab: 0 }).label([X, m, u - 15], 'Klebeband', { fett: true })
      return k.y1 + 60
    }],
    ['Kontrolle', (y, nr) => kontrolle(o, y, nr, 'Kabel', [['Elektrobetrieb hat vorher zugesagt'], ['alle Bügel eingerastet, höchstens 25 cm Abstand'], ['kein Kabel hängt tiefer als die Latten'], ['Leuchte: 25 cm Kabel hängen frei, Ende beschriftet'], ['Maße von Leuchte und Rauchmelder notiert, Fotos gemacht']])],
  ])
  return blatt(o, B.h, plan.step, B.tabs)
}

export const BLATT_DECKE = { 'DK.01': daemmBlatt, 'DK.02': folieBlatt, 'DK.04': lattenBlatt, 'TG.04': kabelBlatt }
