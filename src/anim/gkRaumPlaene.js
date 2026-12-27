/**
 * Zeichenblätter Gipskarton Raum für Raum: DK.05 Decke, GA.xx Außenwände samt Laibung. Decke als Grundriss, Norden oben;
 * Wände von innen. Alle Maße aus den Platten des Exports.
 */
import { C } from './roofPlan.js'
import { ANSICHT, bild, liste, stapel, tabelle } from './bauBild.js'
import { cm } from './stepPlan.js'
import { cm2 } from './regieHilfe.js'
import { ROH, decken } from './deckeRegie.js'
import { deckenPlatten } from './gkRaumRegie.js'
import { RAUM, raumWaende } from './gkWandRegie.js'
import { plan } from './deckeRaeumePlaene.js'
import { M, blatt, titel } from './zeichnen.js'

const GK = ['#fbfaf6', '#6b6459'], LATTE = ['#ecd9b4', '#b59a68'], HOLZ = ['#efe4cd', '#b59f78'], OSB = ['#e2c994', '#a07c3c'], ROT = '#a92f22', BLAU = '#1d5fa8', LEISE = '#6b5a48'
const kontrolle = (o, y, nr, kopf, zeilen) => { titel(o, String(nr), M, y + 40, 'Fertig, wenn alles stimmt'); return liste(o, 90, y + 90, kopf, zeilen, { haken: true }) + 20 }
const punkte = (k, b, r = 4) => b.familie.orte.forEach((p) => k.nr(p.slice(1, 4), '', { r, fill: ROT }))

/* ── DK.05 ── */
function deckeBlatt(step, exp) {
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
    ...decken(exp).slice(1).map((r) => [r.name, deckenPlatten(exp, r)]).filter(([, q]) => q).map(([name, q]) => [name, (y, nr) => deckeRaum(o, exp, q, y, nr)]),
    ['Kontrolle', (y, nr) => kontrolle(o, y, nr, 'Decke', [['jede Platte sitzt fest, nichts wackelt'], ['kein Schraubenkopf steht vor, kein Karton ist aufgerissen'], ['Stöße ohne Lücke und mitten auf einer Latte'], ['Kabel der Leuchte hängt 25 cm herunter'], ['kein Kabel am Rand eingeklemmt'], ['Platz des Rauchmelders ist notiert']])],
  ])
  return blatt(o, B.h, step.step, B.tabs)
}

/** Ein weiterer Raum: Verlegeplan, Zuschnitt, Löcher und Ausschnitte auf einem Blatt */
function deckeRaum(o, exp, d, y, nr) {
  const { a, platten, rand } = d, n = platten[0].b.buchstabe, X2 = 1260, w = Object.values(rand), k = plan(o, exp, a, y, nr, 'Platten an der Decke', 'Grundriss: Norden oben. Zahlen im Kreis: Reihenfolge. Gestrichelt: Lattenmitten. Blau: Löcher. Maße in cm.')
  k.zeichne(platten.map((q) => q.b), { farbe: GK, rand: 2.4 })
  a.latten.forEach((l) => k.schnur([l.x[0], l.m[1], 0], [l.x[1], l.m[1], 0], { farbe: '#b08a4a', w: 1.4 }))
  k.waende().namen(a.x[1] - a.x[0] > 6000 ? 460 : 270)
  platten.forEach((q) => {
    const eng = q.x[1] - q.x[0] < 700, frei = q.aus.find((c) => c.x[0] < q.m[0] && q.m[0] < c.x[1] && c.y[0] - 150 < q.m[1] && q.m[1] < c.y[1] + 150), my = frei ? (frei.y[0] - q.y[0] > q.y[1] - frei.y[1] ? (q.y[0] + frei.y[0]) / 2 : (frei.y[1] + q.y[1]) / 2) : q.m[1], dy = a.y[1] - a.y[0] > 4500 ? 230 : 170, hoch = frei ? 60 : q.loch.some((c) => Math.hypot(c.x - q.m[0], c.y - q.m[1]) < 260) ? 420 : 0
    k.nr([q.m[0], my + hoch, 0], q.nr, { r: 22 }); if (!eng) k.label([q.m[0], my - dy + hoch, 0], `${cm2(q.x[1] - q.x[0])} × ${cm2(q.y[1] - q.y[0])}`, { g: 18, fett: true })
    q.loch.forEach((c) => k.nr([c.x, c.y, 0], '', { r: c.d > 60 ? 9 : 6, fill: BLAU }))
  })
  const oben = d.reihe.map((r) => r.reduce((m, q) => (q.y[1] > m.y[1] ? q : m)))
  oben.forEach((q) => k.mass([q.x[0], a.y[1] + 130, 0], [q.x[1], a.y[1] + 130, 0], cm2(q.x[1] - q.x[0]), { ab: 0, g: 16 }))
  d.reihe[0].forEach((q) => k.mass([a.x[0] - 110, q.y[0], 0], [a.x[0] - 110, q.y[1], 0], cm2(q.y[1] - q.y[0]), { ab: 0, g: 16 }))
  const u = tabelle(o, X2, k.y0 + 30, `Zuschnitt (${n}${/^GKBI/.test(platten[0].b.material) ? ', grün' : ''})`, [['Nr.', 45], ['breit', 75, 'end'], ['lang', 80, 'end'], ['', 110, 'end']], platten.map((q) => [String(q.nr), cm2(q.x[1] - q.x[0]), cm2(q.y[1] - q.y[0]), q.aus.length ? 'Ausschnitt' : q.loch.length > 1 ? 'Löcher' : q.loch.length ? 'Loch' : '']))
  const v = liste(o, X2, u + 30, 'Rand zu den Wänden', w.map((q) => [`${q.name}: ${cm(q.luft)} cm`, q.aussen ? 'Außenwand' : q.zu ? 'Innenwand mit Gipskarton' : 'Innenwand noch offen']))
  let e = Math.max(k.y1, v) + 40
  const was = (c) => (c.d === 68 ? 'Loch für mehrere Kabel' : c.d === 20 ? 'Loch für ein Kabel' : 'Loch für das Lüftungsrohr'), zeilen = platten.flatMap((q) => [...q.loch.map((c) => [String(q.nr), was(c), `Ø ${cm(c.d)}`, cm2(c.u), cm2(c.v)]), ...q.aus.map((c) => [String(q.nr), a.luke ? 'Ausschnitt Bodenluke' : a.kurz === 'TE' ? 'Ausschnitt für Kabel' : 'Ausschnitt Wandecke', `${cm2(c.u1 - c.u0)} × ${cm2(c.v1 - c.v0)}`, cm2(c.u0), cm2(c.v0)])])
  if (zeilen.length) e = tabelle(o, 90, e, 'Löcher und Ausschnitte', [['Platte', 90], ['was', 330], ['Größe', 190, 'end'], ['ab links', 170, 'end'], ['ab hinten', 170, 'end']], zeilen)
  liste(o, 90, e + 20, 'So wird gemessen', [['Die Platte liegt mit der Sichtseite nach unten auf dem Lift, so wie sie an die Decke kommt.'], ['Links ist Westen, hinten ist Norden. Löcher bis zur Mitte, Ausschnitte bis zur nächsten Kante.'], ['Vor dem Sägen an der Decke nachmessen, wo Kabel und Rohr wirklich hängen.']])
  return e + 190
}

/* ── GA.xx ── */
const BLICK = { West: ANSICHT.ost, Ost: ANSICHT.west, Nord: ANSICHT.sued, Süd: ANSICHT.nord }
const LOCH = (d) => (d > 60 ? 'Dose' : d > 38 ? 'Außenhahn' : 'Wasser')
function wandBlatt(plan, exp) {
  const g = raumWaende(plan.step, exp), o = [], D = g.D, [A, W] = g.seiten, ns = A.platten[0].s.buchstabe, n = A.platten[0].b.buchstabe
  const rahmen = (s, l, r, u, h) => { const p = [s.P(-l, 0, u), s.P(s.lang + r, 0, h)].map(BLICK[s.name].p); return [Math.min(p[0][0], p[1][0]), u, Math.max(p[0][0], p[1][0]), h] }
  const was = (q) => [...new Set(q.aus.map((c) => (c.f ? c.f.name : 'Montageplatte'))), ...(q.gruppen.length ? [`${q.gruppen.reduce((t, c) => t + c.us.length, 0)} ${q.gruppen.reduce((t, c) => t + c.us.length, 0) > 1 ? 'Löcher' : 'Loch'}`] : [])].join(', ')
  // Nummer neben Ausschnitt und Dosenlöcher
  const nummer = (q) => (q.stueck ? q.punkt[1] : [1250, 850, 560, 1650, 2500].find((z) => !q.aus.some((c) => c.u0 < q.punkt[0] && q.punkt[0] < c.u1 && c.z0 - 130 < z && z < c.z1 + 130) && !q.gruppen.some((c) => Math.abs(c.z - z) < 190)) || 1250)
  const ansicht = (s, y, nr) => {
    const k = bild(o, exp, { nr, t: `Außenwand ${s.name}, von innen`, sub: 'Zahlen im Kreis: Reihenfolge der Platten. Rote Punkte: Schrauben. Maße in cm.', y, ansicht: BLICK[s.name], f: rahmen(s, 260, 200, -230, 2860), w: 1050, h: 980, x: 130, oben: 40 })
    k.zeichne(s.latten.map((q) => q.b), { farbe: LATTE }).zeichne(s.platten.map((q) => q.b), { farbe: GK, deck: 0.55, rand: 2.4 })
    s.platten.forEach((q) => { punkte(k, q.s, s.lang > 5000 ? 2.4 : 3.5); if (q.br > 60) k.nr(s.P(q.punkt[0], D, nummer(q)), q.nr, { r: q.stueck ? 18 : 24 }); if (!s.platten.some((c) => c !== q && c.z0 < q.z0 && c.u0 < q.u && c.u1 > q.u)) k.mass(s.P(q.u0, D, -60), s.P(q.u1, D, -60), cm2(q.br), { ab: 0, seite: -1, g: s.lang > 5000 ? 15 : undefined }) })
    k.schnur(s.P(-200, 0, ROH), s.P(s.lang + 150, 0, ROH), { farbe: C.linie, w: 4, strich: '' })
    k.mass(s.P(-120, D, ROH), s.P(-120, D, s.z0), cm(s.z0 - ROH), { ab: 0 }).mass(s.P(-120, D, s.z0), s.P(-120, D, s.z1), cm(s.z1 - s.z0), { ab: 0 })
    for (const f of s.fenster) k.label(s.P((f.u0 + f.u1) / 2, D, (f.z0 + f.z1) / 2), f.name, { farbe: LEISE, fett: true })
    const eck = s === A && W, e = liste(o, k.x1 + 50, k.y0 + 40, 'Regeln', [[`${s.platten.reduce((t, q) => t + q.s.familie.orte.length, 0)} Schrauben (${ns}),`, 'höchstens 25 cm', 'auseinander'], ['Klötze 10,2 cm:', '8 cm Kantholz und', '22er OSB'], eck ? ['mit Platte 1 in der', 'Hausecke anfangen'] : W ? ['stößt vorn gegen', `die Wand ${A.name}`] : ['zu jeder Innenwand', '0,5 cm Luft'], ['gesägte Kanten in', 'die Raumecken']])
    return Math.max(tabelle(o, 90, Math.max(k.y1, e) + 30, `Zuschnitt (${n}${/^GKBI/.test(A.platten[0].b.material) ? ', grün, feuchtfest' : ''})`, [['Nr.', 70], ['breit', 110, 'end'], ['hoch', 110, 'end'], ['', 30], ['zu sägen', 420]], s.platten.map((q) => [String(q.nr), cm2(q.br), cm2(q.z1 - q.z0), '', was(q)])), k.y1) + 40
  }
  const bilder = g.seiten.map((s) => [`Wand ${s.name}`, (y, nr) => ansicht(s, y, nr)])
  /** eine Platte mit allen Maßen, von der Sichtseite */
  const einzeln = (s, q, y, nr) => {
    const f = [s.P(q.u0 - 60, D, 0), s.P(q.u1 + 60, D, 0)].map(BLICK[s.name].p), k = bild(o, exp, { nr, t: `Platte ${q.nr}, Wand ${s.name}`, sub: 'Von der Sichtseite, unten ist unten. Löcher bis zur Mitte. Vorher an der Wand nachmessen.', y, ansicht: BLICK[s.name], f: [Math.min(f[0][0], f[1][0]), q.z0 - 60, Math.max(f[0][0], f[1][0]), q.z1 + 60], w: 720, h: 1250, x: 200, oben: 40 }), P = (u, z) => s.P(u, D, z), waag = (a, b, z, m) => b - a > 5 && k.mass(P(a, z), P(b, z), cm2(b - a), { ab: 0, ...m }), senk = (u, a, b, m) => b - a > 5 && k.mass(P(u, a), P(u, b), cm2(b - a), { ab: 0, ...m })
    k.zeichne([q.b], { farbe: GK, rand: 2.4 })
    for (const c of q.aus) {
      const zm = c.z1 - 180, u = c.links ? c.u0 + (c.u1 - c.u0) * 0.3 : c.u1 - (c.u1 - c.u0) * 0.3
      waag(q.u0, c.u0, zm - 150); waag(c.u0, c.u1, zm); waag(c.u1, q.u1, zm - 150); senk(u, q.z0, c.z0); senk(u, c.z0, c.z1); senk(u, c.z1, q.z1)
    }
    waag(q.u0, q.u1, q.z0 + 45)
    for (const c of q.gruppen) { const [a, b] = [c.us[0], c.us[c.us.length - 1]], links = a - q.u0 <= q.u1 - b; if (links) { waag(q.u0, a, c.z + 70); senk(a, q.z0, c.z) } else { waag(b, q.u1, c.z + 70); senk(b, q.z0, c.z) } }
    let e = k.y0 + 30
    if (q.gruppen.length) e = tabelle(o, k.x1 + 60, e, 'Löcher', [['was', 110], ['Ø', 60, 'end'], ['hoch', 90, 'end'], ['Anzahl', 100, 'end']], q.gruppen.map((c) => [LOCH(c.dm), cm(c.dm), cm2(c.z - q.z0), String(c.us.length)])) + 30
    const merk = []
    if (q.gruppen.some((c) => c.us.length > 1)) merk.push(['mehrere Löcher nebeneinander:', 'immer 7,1 cm von Mitte zu Mitte'])
    if (q.gruppen.some((c) => c.dm > 60)) merk.push(['nur flache Dosen, 47 mm tief:', 'Dahinter sind 4 cm Latte und', '1,25 cm Platte Platz'])
    if (q.aus.some((c) => c.f)) merk.push(['Ausschnitt aufheben: Daraus', 'werden die Laibungsstreifen'], ['Platte stehend und zu zweit', 'tragen, die Stege brechen leicht'])
    if (q.aus.some((c) => !c.f)) merk.push(['Montageplatte: rundum', '3 mm Luft'])
    if (merk.length) e = liste(o, k.x1 + 60, e, 'Merken', merk)
    return Math.max(k.y1, e) + 40
  }
  for (const s of g.seiten) for (const q of s.platten) if (q.aus.length || q.gruppen.length) bilder.push([`Platte ${q.nr}`, (y, nr) => einzeln(s, q, y, nr)])
  // Laibung: je Bauart ein Schnitt, dazu die Streifen aller Öffnungen dieser Art
  const alle = g.seiten.flatMap((s) => s.laibung.map((l) => ({ s, l })))
  for (const name of new Set(alle.map((q) => q.l.f.name))) bilder.push([`Laibung ${name}`, (y, nr) => {
    const gleiche = alle.filter((q) => q.l.f.name === name), { s, l } = gleiche[0], ob = l.oben, s0 = l.seiten[0], zM = Math.round((l.f.z0 + l.f.z1) / 2) + 37, h = exp.bauteile.filter((b) => g.wand.includes(b.modul) && b.lage && /^(Schwelle\/Rähm|Beplankung|Ständer|Sturz|Brüstungsriegel|Balken|Füllholz)$/.test(b.bauteilart)), fen = exp.bauteile.filter((b) => /^(FEN|HTU|HST|HSF)$/.test(b.rolle))
    const P = (u, tt, z) => s.P(u, tt, z), e = l.f.u0, sicht = ANSICHT.oben.p, q = [P(e - 150, 60, 0), P(e + 160, -240, 0)].map(sicht)
    const k = bild(o, exp, { nr, t: `Seite ${l.f.tuer ? 'der' : 'des'} ${l.f.name}${l.f.tuer ? '' : 's'}, von oben geschnitten`, sub: 'Weiß: Gipskarton. Rot: Schrauben. Maße in cm.', y, ansicht: ANSICHT.oben, f: [Math.min(q[0][0], q[1][0]), Math.min(q[0][1], q[1][1]), Math.max(q[0][0], q[1][0]), Math.max(q[0][1], q[1][1])], w: 760, h: 700, x: 130, oben: 30 })
    k.zeichne(h, { farbe: HOLZ, schnitt: zM }).zeichne(fen, { schnitt: zM, farbe: ['#ffffff', '#4b4b4b'] }).zeichne(s.latten.map((c) => c.b), { schnitt: zM, farbe: LATTE }).zeichne([...s.platten.map((c) => c.b), ...l.teile.map((c) => c.b)], { schnitt: zM, farbe: GK, rand: 2.4 })
    for (const c of new Set(s0.s.familie.orte.map((w) => Math.round(s.T(w.slice(1, 4))[1])))) k.schnur(P(s0.u1, c, zM), P(s0.u1 - 35, c, zM), { farbe: ROT, w: 5, strich: '' })
    k.mass(P(s0.u1 + 60, s0.t0, zM), P(s0.u1 + 60, s0.t1, zM), cm2(s0.t1 - s0.t0), { ab: 0 }).hin(P(e - 30, -20, zM), -20, 170, `Latte ${l.f.am}`).hin(P(s0.u1, s0.t1 - 4, zM), 60, -90, 'vorn bündig')
    const v = tabelle(o, k.x1 + 60, k.y0 + 30, l.f.flach ? 'Streifen' : 'Streifen aus dem Ausschnitt', [['Stück', 80], ['wo', 90], ['breit', 90, 'end'], ['lang', 110, 'end']], gleiche.flatMap(({ l: c }) => [['1', 'oben', cm2(c.oben.t1 - c.oben.t0), cm2(c.oben.u1 - c.oben.u0)], ['2', 'Seite', cm2(c.seiten[0].t1 - c.seiten[0].t0), cm2(c.seiten[0].z1 - c.seiten[0].z0)]]))
    const w = liste(o, k.x1 + 60, v + 30, 'Reihenfolge', [['zuerst oben, dann die Seiten:', 'Sie stützen den oberen'], l.f.flach ? ['nur in die Latten schrauben,', 'vorbohren'] : ['hinten in den Ständer,', 'vorn in die Latte schrauben'], [`oben ${ob.s.familie.orte.length}, je Seite ${s0.s.familie.orte.length} Schrauben`], l.f.tuer ? ['Seiten auf Klötze stellen,', 'wie die Wandplatten'] : ['unten kommt später', 'die Fensterbank']])
    return Math.max(k.y1, w) + 30
  }])
  const dosen = g.seiten.some((s) => s.dosen.length)
  bilder.push(['Kontrolle', (y, nr) => kontrolle(o, y, nr, 'Außenwände', [['Stöße mitten auf einer Latte, ohne Lücke'], ['kein Schraubenkopf steht vor, kein Karton ist aufgerissen'], ...(dosen ? [['alle Kabel sind in ihren Dosen, keins ist eingeklemmt'], ['Dosen sitzen bündig und wackeln nicht']] : []), ...(alle.length ? [['Laibung schließt vorn bündig mit der Wand ab']] : []), ['Klötze sind heraus, unten bleiben 10,2 cm offen']])])
  const B = stapel(o, bilder)
  return blatt(o, B.h, plan.step, B.tabs)
}
export const BLATT_GKRAUM = { 'DK.05': deckeBlatt, ...Object.fromEntries(Object.keys(RAUM).map((id) => [id, wandBlatt])) }
