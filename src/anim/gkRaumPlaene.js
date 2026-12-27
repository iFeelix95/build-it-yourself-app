/**
 * Zeichenblätter Gipskarton Raum für Raum: DK.05 Decke, GA.xx Außenwände samt Laibung. Decke als Grundriss, Norden oben;
 * Wände von innen. Alle Maße aus den Platten des Exports.
 */
import { C } from './roofPlan.js'
import { ANSICHT, bild, liste, stapel, tabelle } from './bauBild.js'
import { cm } from './stepPlan.js'
import { cm2 } from './regieHilfe.js'
import { ROH } from './deckeRegie.js'
import { deckenPlatten, raumWaende } from './gkRaumRegie.js'
import { M, blatt, titel } from './zeichnen.js'

const GK = ['#fbfaf6', '#6b6459'], LATTE = ['#ecd9b4', '#b59a68'], HOLZ = ['#efe4cd', '#b59f78'], OSB = ['#e2c994', '#a07c3c'], ROT = '#a92f22', BLAU = '#1d5fa8', LEISE = '#6b5a48'
const kontrolle = (o, y, nr, kopf, zeilen) => { titel(o, String(nr), M, y + 40, 'Fertig, wenn alles stimmt'); return liste(o, 90, y + 90, kopf, zeilen, { haken: true }) + 20 }
const punkte = (k, b, r = 4) => b.familie.orte.forEach((p) => k.nr(p.slice(1, 4), '', { r, fill: ROT }))

/* ── DK.05 ── */
function deckeBlatt(plan, exp) {
  const d = deckenPlatten(exp), { a, platten, unten, oben, ost, sued } = d, o = [], n = platten[0].b.buchstabe, ns = platten[0].s.buchstabe, { x, y: yy, latten } = a
  const f = [x[0] - 330, yy[0] - 330, x[1] + 330, yy[1] + 330], raum = (k) => { const e = [[x[0], yy[0], 0], [x[1], yy[0], 0], [x[1], yy[1], 0], [x[0], yy[1], 0]]; e.forEach((p, i) => k.schnur(p, e[(i + 1) % 4], { farbe: C.linie, w: 4, strich: '' })); return k.label([a.mitte[0], yy[1] + 330, 0], 'Außenwand Nord', { farbe: LEISE, dy: -16 }).label([a.mitte[0], yy[0] - 290, 0], 'Innenwand', { farbe: LEISE }) }
  const loch = platten.find((q) => q.loecher.length), fuge = (v) => latten.find((l) => Math.abs(l.m[1] - v) < 3), stoss = platten.find((q) => fuge(q.y[0]))
  const B = stapel(o, [
    ['Verlegeplan', (y, nr) => {
      const k = bild(o, exp, { nr, t: `${a.name}: Platten an der Decke`, sub: 'Grundriss: Norden oben, links die Außenwand West. Zahlen im Kreis: Reihenfolge. Gestrichelt: Lattenmitten. Maße in cm.', y, ansicht: ANSICHT.oben, f, w: 1000, h: 1050, x: 190, oben: 60 })
      k.zeichne(platten.map((q) => q.b), { farbe: GK, rand: 2.4 })
      latten.forEach((l) => k.schnur([l.x[0], l.m[1], 0], [l.x[1], l.m[1], 0], { farbe: '#b08a4a', w: 1.6 }))
      raum(k)
      platten.forEach((q) => { const v = q === loch ? 60 : 0; k.nr([q.m[0], q.m[1] + v, 0], q.nr, { r: 24 }); k.label([q.m[0], q.m[1] - 170 + v, 0], `${cm2(q.x[1] - q.x[0])} × ${cm(q.y[1] - q.y[0])}`, { g: 20, fett: true }) })
      const r1 = d.reihe.map((r) => r[0])
      r1.forEach((q) => k.mass([q.x[0], yy[1] + 130, 0], [q.x[1], yy[1] + 130, 0], cm2(q.x[1] - q.x[0]), { ab: 0 }))
      platten.slice(0, 2).forEach((q) => k.mass([x[0] - 130, q.y[0], 0], [x[0] - 130, q.y[1], 0], cm(q.y[1] - q.y[0]), { ab: 0 }))
      if (loch) { const L = [loch.x[0] + loch.loecher[0][0], loch.y[1] - loch.loecher[0][1], 0]; k.nr(L, '', { r: 7, fill: BLAU }).hin(L, 60, -50, ['Loch 20 mm', 'für die Leuchte']) }
      const u = liste(o, k.x1 + 40, k.y0 + 40, 'Vor dem Start', [['Kabel freigegeben,', 'Fotos gemacht'], ['Lattenmitten an den', 'Wänden angezeichnet']])
      const v = liste(o, k.x1 + 40, u + 20, 'Rand zu den Wänden', [[`West ${cm(platten[0].x[0] - x[0])} cm, Nord ${cm(yy[1] - platten[0].y[1])} cm`], ...[ost, sued].map((q) => [`Innenwand ${q.zu ? 'mit Gipskarton' : 'noch offen'} ${cm(q.luft)} cm`]), ['dort laufen Kabel herunter,', 'die Wandplatten decken ihn ab']])
      return Math.max(k.y1, v) + 30
    }],
    ['Zuschnitt', (y, nr) => {
      const g = []; for (const q of platten) { const l = `${cm2(q.x[1] - q.x[0])}`, h = cm(q.y[1] - q.y[0]), e = g.find((c) => c[1] === l && c[2] === h); if (e) { e[0]++; e[3].push(q.nr) } else g.push([1, l, h, [q.nr]]) }
      titel(o, String(nr), M, y + 40, 'Zuschnitt', `Platten ${n} in 125 × 260 cm, 12,5 mm dick. Die Reihenfolge der Schnitte spart Material.`)
      const u = tabelle(o, 90, y + 110, 'Stücke', [['Stück', 90], ['breit', 110, 'end'], ['lang', 110, 'end'], ['', 30], ['Platte Nr.', 170]], g.map((q) => [String(q[0]), q[1], q[2], '', q[3].join(' und ')]))
      const rest = liste(o, 760, y + 110, 'So geht es auf', [[`${new Set(platten.filter((q) => q.y[1] - q.y[0] > 1300)).size + Math.ceil(platten.filter((q) => q.y[1] - q.y[0] <= 1300 && q.x[1] - q.x[0] > 1240).length / 2) + platten.filter((q) => q.y[1] - q.y[0] <= 1300 && q.x[1] - q.x[0] <= 1240).length} Platten reichen für diesen Raum`], ['je langes Stück eine ganze Platte,', `davon ${cm(2600 - (platten[0].y[1] - platten[0].y[0]))} cm abschneiden`], ['zwei kurze Stücke mit 125 cm Breite', 'aus einer Platte schneiden'], ['schmale Stücke: die abgeflachte', 'Kante bleibt dran, sie kommt an den Stoß']])
      if (!loch) return Math.max(u, rest) + 20
      const [lx, ly] = loch.loecher[0], y2 = Math.max(u, rest) + 40
      const k = bild(o, exp, { nr: `${nr}b`, t: `Loch in Platte ${loch.nr}`, sub: 'Die Platte liegt mit der Sichtseite nach unten auf dem Lift, so wie sie an die Decke kommt. Oben ist Norden.', y: y2, ansicht: ANSICHT.oben, f: [loch.x[0] - 60, loch.y[0] - 60, loch.x[1] + 60, loch.y[1] + 60], w: 520, h: 900, x: 200, oben: 40 })
      const L = [loch.x[0] + lx, loch.y[1] - ly, 0]
      k.zeichne([loch.b], { farbe: GK, rand: 2.4 }).nr(L, '', { r: 8, fill: BLAU }).mass([loch.x[0], L[1], 0], L, cm(lx), { ab: 0 }).mass(L, [L[0], loch.y[1], 0], cm(ly), { ab: 0 }).hin(L, 330, 60, ['Loch 20 mm für das Kabel', 'der Deckenleuchte. Vorher', 'nachmessen, wo es hängt.'])
      return k.y1 + 30
    }],
    ['Schrauben', (y, nr) => {
      const k = bild(o, exp, { nr, t: 'Alle Schrauben', sub: `Schnellbauschrauben 3,9 × 35 (${ns}), jeder Punkt eine Schraube, immer in eine Latte.`, y, ansicht: ANSICHT.oben, f: [x[0] - 60, yy[0] - 60, x[1] + 60, yy[1] + 60], w: 940, h: 980, x: 130, oben: 40 })
      k.zeichne(latten.map((q) => q.b), { farbe: LATTE }).zeichne(platten.map((q) => q.b), { farbe: GK, deck: 0.35, rand: 2 })
      platten.forEach((q) => { punkte(k, q.s); k.nr([q.m[0], q.m[1] + 60, 0], q.nr, { r: 18 }) })
      liste(o, k.x1 + 50, k.y0 + 40, 'Regeln', [[`${platten.reduce((t, q) => t + q.s.familie.orte.length, 0)} Schrauben`], ['höchstens 17 cm', 'auseinander'], ['gesägte Kante: 1,5 cm', 'Abstand zum Rand'], ['abgeflachte Kante: 1,2 cm'], ['in jeder Latte in der', 'Mitte anfangen']])
      return k.y1 + 30
    }],
    ['Rand und Stoß', (y, nr) => {
      const p = platten[0], X = p.reihen[0][2].p[0], k = bild(o, exp, { nr, t: 'Rand an der Außenwand', sub: 'Schnitt von oben nach unten, rechts ist die Außenwand Nord. Maße in cm.', y, ansicht: ANSICHT.quer, f: [yy[1] - 260, unten - 110, yy[1] + 60, unten + 130], w: 760, h: 520, x: 110, oben: 30 })
      k.zeichne(exp.bauteile.filter((b) => b.modul === 'DE' && b.profil === undefined && b.lage && /^(DB|RB)$/.test(b.rolle)), { farbe: HOLZ, schnitt: p.x[0] + 40 }).zeichne(exp.bauteile.filter((b) => /^W(9|11)$/.test(b.modul) && b.lage && /^(Schwelle\/Rähm|Beplankung|Ständer)$/.test(b.bauteilart)), { schnitt: X, farbe: OSB }).zeichne(latten.map((q) => q.b), { schnitt: X, farbe: LATTE }).zeichne([p.b], { schnitt: X, farbe: GK, rand: 2.4 })
      k.mass([X, p.y[1], unten - 40], [X, yy[1], unten - 40], cm(yy[1] - p.y[1]), { ab: 0, seite: -1 }).mass([X, yy[1] - 200, unten], [X, yy[1] - 200, oben], '1,25', { ab: 0 }).mass([X, yy[1] - 235, oben], [X, yy[1] - 235, oben + 40], '4', { ab: 0 })
      k.hin([X, latten.reduce((m, q) => Math.max(m, q.m[1]), 0), oben + 20], -60, -70, 'Latte', {}).hin([X, yy[1] - 20, unten + 40], 130, -20, ['Platz für Kabel'])
      if (!stoss) return k.y1 + 30
      const v = stoss.y[0], k2 = bild(o, exp, { nr: `${nr}b`, t: 'Stoß auf der Latte', sub: 'Beide Platten teilen sich eine Latte, jede hat eine eigene Reihe Schrauben.', y: k.y1 + 40, ansicht: ANSICHT.quer, f: [v - 150, unten - 60, v + 150, oben + 100], w: 760, h: 460, x: 110, oben: 40 })
      k2.zeichne(latten.map((q) => q.b), { schnitt: X, farbe: LATTE }).zeichne(platten.slice(0, 2).map((q) => q.b), { schnitt: X, farbe: GK, rand: 2.4 })
      for (const s of [-15, 15]) k2.schnur([X, v + s, unten], [X, v + s, unten + 35], { farbe: ROT, w: 6, strich: '' })
      k2.mass([X, v - 30, oben + 62], [X, v + 30, oben + 62], '6', { ab: 0 }).mass([X, v, unten - 24], [X, v + 15, unten - 24], '1,5', { ab: 0, seite: -1 }).mass([X, v - 15, unten - 24], [X, v, unten - 24], '1,5', { ab: 0, seite: -1 }).hin([X, v + 15, unten + 1], 110, 50, 'Schraube 3,9 × 35', { chip: ns })
      return k2.y1 + 50
    }],
    ['Kontrolle', (y, nr) => kontrolle(o, y, nr, 'Decke', [['jede Platte sitzt fest, nichts wackelt'], ['kein Schraubenkopf steht vor, kein Karton ist aufgerissen'], ['Stöße ohne Lücke und mitten auf einer Latte'], ['Kabel der Leuchte hängt 25 cm herunter'], ['kein Kabel am Rand eingeklemmt'], ['Platz des Rauchmelders ist notiert']])],
  ])
  return blatt(o, B.h, plan.step, B.tabs)
}

/* ── GA.xx ── */
const BLICK = { West: ANSICHT.ost, Ost: ANSICHT.west, Nord: ANSICHT.sued, Süd: ANSICHT.nord }
function wandBlatt(plan, exp) {
  const g = raumWaende(plan.step, exp), o = [], D = g.D, [A, W] = g.seiten, ns = A.platten[0].s.buchstabe
  const rahmen = (s, l, r, u, h) => { const p = [s.P(-l, 0, u), s.P(s.lang + r, 0, h)].map(BLICK[s.name].p); return [Math.min(p[0][0], p[1][0]), u, Math.max(p[0][0], p[1][0]), h] }
  const ansicht = (s, y, nr) => {
    const k = bild(o, exp, { nr, t: `Außenwand ${s.name}, von innen`, sub: 'Zahlen im Kreis: Reihenfolge der Platten. Rote Punkte: Schrauben. Maße in cm.', y, ansicht: BLICK[s.name], f: rahmen(s, 260, 200, -230, 2860), w: 1050, h: 980, x: 130, oben: 40 })
    k.zeichne(s.latten.map((q) => q.b), { farbe: LATTE }).zeichne(s.platten.map((q) => q.b), { farbe: GK, deck: 0.55, rand: 2.4 })
    s.platten.forEach((q) => { punkte(k, q.s, 3.5); k.nr(s.P(q.u, D, q.fenster ? 560 : 1250), q.nr, { r: 24 }); k.mass(s.P(q.u0, D, -60), s.P(q.u1, D, -60), cm2(q.br), { ab: 0, seite: -1 }) })
    k.schnur(s.P(-200, 0, ROH), s.P(s.lang + 150, 0, ROH), { farbe: C.linie, w: 4, strich: '' })
    k.mass(s.P(-120, D, ROH), s.P(-120, D, s.z0), cm(s.z0 - ROH), { ab: 0 }).mass(s.P(-120, D, s.z0), s.P(-120, D, s.z1), cm(s.z1 - s.z0), { ab: 0 })
    for (const f of s.fenster) k.label(s.P((f.u0 + f.u1) / 2, D, (f.z0 + f.z1) / 2), 'Fenster', { farbe: LEISE, fett: true })
    liste(o, k.x1 + 50, k.y0 + 40, 'Regeln', [[`${s.platten.reduce((t, q) => t + q.s.familie.orte.length, 0)} Schrauben (${ns}),`, 'höchstens 25 cm', 'auseinander'], ['Klötze 10,2 cm:', '8 cm Kantholz und', '22er OSB'], s === A ? ['mit Platte 1 in der', 'Hausecke anfangen'] : ['stößt vorn gegen', `die Wand ${A.name}`], ['gesägte Kanten in', 'die Raumecken']])
    return k.y1 + 40
  }
  const F = A.fenster[0], X = A.platten.find((q) => q.loecher.length), L = A.laibung[0], bilder = [[`Wand ${A.name}`, (y, nr) => ansicht(A, y, nr)], ...(W ? [[`Wand ${W.name}`, (y, nr) => ansicht(W, y, nr)]] : [])]
  const einzeln = (q, y, nr, t, sub, male) => {
    const f = [A.P(q.u0 - 60, D, 0), A.P(q.u1 + 60, D, 0)].map(BLICK[A.name].p), k = bild(o, exp, { nr, t, sub, y, ansicht: BLICK[A.name], f: [Math.min(f[0][0], f[1][0]), q.z0 - 60, Math.max(f[0][0], f[1][0]), q.z1 + 60], w: 620, h: 1150, x: 200, oben: 40 })
    k.zeichne([q.b], { farbe: GK, rand: 2.4 }); male(k, (u, z) => A.P(q.u0 + u, D, q.z0 + z)); return k
  }
  if (F) bilder.push(['Fensterplatte', (y, nr) => {
    const q = F.q, [u0, v0, u1, v1] = q.fenster, k = einzeln(q, y, nr, `Platte ${q.nr}: Ausschnitt für das Fenster`, 'Von der Sichtseite. Vorher am echten Fenster nachmessen.', (e, p) => e.mass(p(0, 1500), p(u0, 1500), cm(u0), { ab: 0 }).mass(p(u0, 1300), p(u1, 1300), cm(u1 - u0), { ab: 0 }).mass(p(u1, 1500), p(q.br, 1500), cm(q.br - u1), { ab: 0 }).mass(p(300, 0), p(300, v0), cm(v0), { ab: 0 }).mass(p(300, v0), p(300, v1), cm(v1 - v0), { ab: 0 }).mass(p(300, v1), p(300, 2600), cm(2600 - v1), { ab: 0 }))
    liste(o, k.x1 + 90, k.y0 + 40, 'Merken', [['Ausschnitt aufheben: Daraus werden', 'die Streifen für die Laibung'], ['Platte stehend und zu zweit tragen,', `die Stege sind nur ${cm(u0)} cm breit`], ['Ecken vorbohren, dann sägen,', 'nicht über die Ecke hinaus']])
    return k.y1 + 40
  }])
  if (X) bilder.push(['Dosenlöcher', (y, nr) => {
    const l = X.loecher, z = l[0][1], f = [A.P(X.u0 - 80, D, 0), A.P(X.u1 + 80, D, 0)].map(BLICK[A.name].p), k = bild(o, exp, { nr, t: `Platte ${X.nr}: Dosenlöcher`, sub: 'Von der Sichtseite, unterer Teil der Platte. Maße bis Lochmitte.', y, ansicht: BLICK[A.name], f: [Math.min(f[0][0], f[1][0]), X.z0 - 60, Math.max(f[0][0], f[1][0]), X.z0 + 760], w: 1000, h: 640, x: 170, oben: 40 }), p = (u, v) => A.P(X.u0 + u, D, X.z0 + v)
    k.zeichne([X.b], { farbe: GK, rand: 2.4 }).mass(p(0, z + 130), p(l[0][0], z + 130), cm2(l[0][0]), { ab: 0 }).mass(p(l[0][0] - 110, 0), p(l[0][0] - 110, z), cm(z), { ab: 0 })
    l.slice(1).forEach((q, i) => k.mass(p(l[i][0], z - 90), p(q[0], z - 90), cm(q[0] - l[i][0]), { ab: 0, seite: -1 }))
    k.mass(p(l[l.length - 1][0], z + 130), p(X.br, z + 130), cm2(X.br - l[l.length - 1][0]), { ab: 0 })
    const c = A.dosen[0].b.buchstabe, u = liste(o, 90, k.y1 + 40, 'Dosen', [['Lochsäge 68 mm, von der Sichtseite her'], [`nur flache Dosen mit 47 mm Tiefe (${c}): Dahinter sind 4 cm Latte und 1,25 cm Platte Platz`], ['von links: zwei Steckdosen, zwei Netzwerkdosen']])
    return u + 20
  }])
  if (L) bilder.push(['Laibung', (y, nr) => {
    const t = L.teile, ob = t.find((q) => q.oben), se = t.filter((q) => !q.oben), zM = 1700, h = exp.bauteile.filter((b) => b.modul === 'W11' && b.lage && /^(Schwelle\/Rähm|Beplankung|Ständer|Sturz|Brüstungsriegel|Balken|Füllholz)$/.test(b.bauteilart)), fen = exp.bauteile.filter((b) => b.rolle === 'FEN')
    const P = (u, tt, z) => A.P(u, tt, z), e = L.f.u0, q = [P(e - 150, 60, 0), P(e + 160, -240, 0)]
    const k = bild(o, exp, { nr, t: 'Seite des Fensters, von oben geschnitten', sub: 'Links draußen, rechts der Raum. Maße in cm.', y, ansicht: ANSICHT.oben, f: [Math.min(q[0][0], q[1][0]), Math.min(q[0][1], q[1][1]), Math.max(q[0][0], q[1][0]), Math.max(q[0][1], q[1][1])], w: 760, h: 700, x: 130, oben: 30 })
    k.zeichne(h, { farbe: HOLZ, schnitt: zM }).zeichne(fen, { schnitt: zM, farbe: ['#ffffff', '#4b4b4b'] }).zeichne(A.latten.map((c) => c.b), { schnitt: zM, farbe: LATTE }).zeichne([...A.platten.map((c) => c.b), ...t.map((c) => c.b)], { schnitt: zM, farbe: GK, rand: 2.4 })
    const s0 = se.sort((a, b) => a.u0 - b.u0)[0]
    for (const c of [...new Set(s0.s.familie.orte.map((w) => Math.round(A.T(w.slice(1, 4))[1])))]) k.schnur(P(s0.u1, c, zM), P(s0.u1 - 35, c, zM), { farbe: ROT, w: 5, strich: '' })
    k.mass(P(s0.u1 + 60, s0.t0, zM), P(s0.u1 + 60, s0.t1, zM), cm2(s0.t1 - s0.t0), { ab: 0 }).hin(P(e - 30, -20, zM), -20, 170, 'Latte am Fenster').hin(P(s0.u1, s0.t1 - 4, zM), 60, -90, 'vorn bündig')
    const v = tabelle(o, k.x1 + 60, k.y0 + 30, 'Streifen aus dem Ausschnitt', [['Stück', 80], ['wo', 90], ['breit', 90, 'end'], ['lang', 110, 'end']], [['1', 'oben', cm2(ob.t1 - ob.t0), cm2(ob.u1 - ob.u0)], ['2', 'Seite', cm2(s0.t1 - s0.t0), cm2(s0.z1 - s0.z0)]])
    liste(o, k.x1 + 60, v + 30, 'Reihenfolge', [['zuerst oben, dann die Seiten:', 'Sie stützen den oberen'], ['hinten in den Ständer,', 'vorn in die Latte schrauben'], [`oben ${ob.s.familie.orte.length}, je Seite ${s0.s.familie.orte.length} Schrauben`], ['unten kommt später', 'die Fensterbank']])
    return Math.max(k.y1, v + 330) + 30
  }])
  bilder.push(['Kontrolle', (y, nr) => kontrolle(o, y, nr, 'Außenwände', [['Stöße mitten auf einer Latte, ohne Lücke'], ['kein Schraubenkopf steht vor, kein Karton ist aufgerissen'], ['alle Kabel sind in ihren Dosen, keins ist eingeklemmt'], ['Dosen sitzen bündig und wackeln nicht'], ['Laibung schließt vorn bündig mit der Wand ab'], ['Klötze sind heraus, unten bleiben 10,2 cm offen']])])
  const B = stapel(o, bilder)
  return blatt(o, B.h, plan.step, B.tabs)
}
export const BLATT_GKRAUM = { 'DK.05': deckeBlatt, 'GA.01': wandBlatt }
