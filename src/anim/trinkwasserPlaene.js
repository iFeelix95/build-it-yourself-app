/** Zeichenblätter Trinkwasser im Bad (Modul TW). Bilder aus den Bauteilen des Exports, Höhen über der Rohplatte bis zur Rohrmitte. */
import { C } from './roofPlan.js'
import { ANSICHT, bild, liste, stapel, tabelle } from './bauBild.js'
import { abwasser } from './modulRegie.js'
import { box } from './regieHilfe.js'
import { cm } from './stepPlan.js'
import { LOCH_TW, trinkwasser } from './trinkwasserRegie.js'
import { AKZENT, M, blatt, titel } from './zeichnen.js'

const GLAS = ['#efe9df', '#b9b1a6'], BLAU = '#1d5fa8', ROT = '#a92f22'
const kreis = (k, p, u, d, farbe = AKZENT) => { for (let i = 0; i < 24; i++) { const q = (j) => p.map((c, n) => c + (u[n] * Math.cos(j / 12 * Math.PI) + (n === 2 ? Math.sin(j / 12 * Math.PI) : 0)) * d / 2); k.schnur(q(i), q(i + 1), { strich: '', w: 3, farbe }) } }
const anfang = (b) => b.familie.orte[0].slice(1, 4)
const rohrMitte = (b) => { const q = b.familie.orte[0]; return [0, 1, 2].map((i) => q[1 + i] + q[7 + i] * 500) }

function duschwandBlatt(plan, exp) {
  const a = trinkwasser(exp, abwasser(exp)), { kalt: k, warm: w, w16, boden, hoehe, typ } = a, o = [], y = w16.vorn
  const jetzt = a.teile.filter((b) => b.schritt === plan.step.id), holz = exp.bauteile.filter((b) => b.modul === 'W16' && b.lage && /^(Ständer|Schwelle)/.test(b.bauteilart))
  const xk = anfang(k.wand.winkel)[0], xw = anfang(w.wand.winkel)[0], x15 = Math.max(...exp.bauteile.filter((b) => b.modul === 'W15' && b.rolle === 'BP').map((b) => box(b).hi[0])) + 12.5
  const ecke = (l) => l.wand.ecke.find((b) => typ(b) === 'FF-20-B90'), st = w16.bohr[1], hq = anfang(a.holz)
  const B = stapel(o, [
    ['Ansicht', (yy, nr) => {
      const b = bild(o, exp, { nr, t: 'Duschwand vom Bad aus gesehen', sub: 'Die Badseite ist noch offen. Rechts ist die Wand neben der Dusche, links geht es um die Ecke zur Technik.', y: yy, ansicht: ANSICHT.nord, f: [-22560, boden - 40, -x15 + 40, 1480], w: 1180, h: 800, x: 190, oben: 40 })
      b.zeichne(holz, { farbe: GLAS }).schnur([22560, y, boden], [x15, y, boden], { farbe: C.linie, w: 3, strich: '' }).schnur([x15, y, boden], [x15, y, 1480], { farbe: C.linie, w: 3, strich: '' })
      b.zeichne(jetzt, { art: 'jetzt', kreise: true })
      b.mass([22500, y, boden], [22500, y, w.z], a.ueber(w.z), { ab: 40 }).mass([22500, y, boden], [22500, y, k.z], a.ueber(k.z), { ab: 110 })
      b.mass([x15 + 130, y, boden], [x15 + 130, y, hoehe], a.ueber(hoehe), { ab: 0 }).mass([x15, y, 1400], [xk, y, 1400], cm(xk - x15), { ab: 0 }).mass([xk, y, 1400], [xw, y, 1400], cm(a.stich), { ab: 0 })
      b.hin([w16.bohr[2].x, y, k.z], 40, -120, ['je Ständer 2 Löcher', `mit ${LOCH_TW} mm`]).hin([hq[0] + 480, y, hoehe + 20], -80, -60, `Querholz ${cm(a.holz.laenge)} cm`, { chip: a.holz.buchstabe }).hin([xw, y, hoehe], -170, 60, 'Wandwinkel warm', { chip: w.wand.winkel.buchstabe })
      b.label([21300, y, k.z], 'kalt', { dy: -20, farbe: BLAU, fett: true }).label([21300, y, w.z], 'warm', { dy: 24, farbe: ROT, fett: true })
      return b.y1 + 60
    }],
    ['Bohrbild', (yy, nr) => {
      const x = st.x, b = bild(o, exp, { nr, t: 'Bohrbild an jedem der drei Ständer', sub: 'Blick von der Dusche zur Technik auf die Seite des Ständers. Links ist die offene Badseite, rechts der Gipskarton der Rückseite.', y: yy, ansicht: ANSICHT.west, f: [-y - 60, 560, -w16.hinten + 60, 800], w: 760, h: 620, x: 260, oben: 60 })
      b.zeichne([st.b], { farbe: ['#e6d3b0', '#8a6a3c'] })
      for (const z of [[w16.hinten, 560, 800], [w16.hinten - 12.5, 560, 800]]) b.schnur([x, z[0], z[1]], [x, z[0], z[2]], { farbe: C.wand, strich: '', w: 2.4 })
      kreis(b, [x, k.wand.y, k.z], [0, 1, 0], LOCH_TW, BLAU); kreis(b, [x, w.wand.y, w.z], [0, 1, 0], LOCH_TW, ROT)
      b.mass([x, y, k.z + 30], [x, k.wand.y, k.z + 30], cm(y - k.wand.y), { ab: 20 }).mass([x, y, w.z - 30], [x, w.wand.y, w.z - 30], cm(y - w.wand.y), { ab: -20 }).mass([x, y, w.z], [x, y, k.z], cm(k.z - w.z), { ab: 40 })
      b.label([x, k.wand.y, k.z], 'kalt', { farbe: BLAU, fett: true, dy: 2 }).label([x, w.wand.y, w.z], 'warm', { farbe: ROT, fett: true, dy: 2 })
      liste(o, b.x1 + 150, b.y0 + 30, 'Merken', [[`kalt oben, ${a.ueber(k.z)} cm über der Rohplatte`], [`warm unten, ${a.ueber(w.z)} cm über der Rohplatte`], ['immer von der offenen Badseite', 'nach hinten messen'], ['Löcher waagerecht und in einer Flucht,', 'sonst klemmt das Rohr'], ['in dieser Höhe später keine', 'Gipskartonschraube setzen']])
      return b.y1 + 60
    }],
    ['Grundriss', (yy, nr) => {
      const b = bild(o, exp, { nr, t: 'Von oben: warum die Rohre versetzt liegen', sub: 'Oben ist das Bad. Das kalte Rohr liegt hinten, das warme davor. So kommt das warme Steigrohr am kalten Rohr vorbei.', y: yy, ansicht: ANSICHT.oben, f: [x15 - 20, w16.hinten - 30, 22560, 4600], w: 1250, h: 500, x: 170, oben: 40 })
      b.zeichne(holz.filter((q) => q.bauteilart === 'Ständer'), { farbe: GLAS }).schnur([x15, w16.hinten, 0], [22560, w16.hinten, 0], { farbe: C.wand, strich: '', w: 2.4 }).zeichne(jetzt, { art: 'jetzt', kreise: true })
      const xe = anfang(ecke(k))[0], ye = Math.max(...k.wand.ecke.filter((q) => q.rolle === 'TWR').map((q) => anfang(q)[1]))
      b.schnur([x15, a.y0, 0], [a.xB, a.y0, 0], { strich: '8 6' }).mass([xe - 60, a.y0, 0], [xe - 60, ye, 0], cm(ye - a.y0), { ab: 0 }).label([21300, a.y0, 0], 'hier sitzt später der Gipskarton der Badseite', { dy: -16 })
      b.hin([xe, ye - 20, 0], -170, -30, ['steht aus der Wand'])
      return b.y1 + 60
    }],
    ['Zuschnitt', (yy, nr) => {
      titel(o, String(nr), M, yy + 40, 'Rohre ablängen, dann Dämmschlauch darauf')
      const name = (b) => (b === b0(b).rohr ? 'durch die drei Ständer' : anfang(b)[2] > b0(b).l.z + 1 ? 'Steigrohr zum Wandwinkel' : 'Stück in der Ecke'), b0 = (b) => { const l = [k, w].find((q) => [q.wand.rohr, ...q.wand.ecke, ...q.wand.steigt].includes(b)); return { l, rohr: l.wand.rohr } }
      const teil = (l, art) => [l.wand.rohr, ...l.wand.steigt, ...l.wand.ecke].filter((q) => q.rolle === 'TWR').map((q) => [q.buchstabe, `${art}, ${name(q)}`, cm(q.laenge)])
      const u = tabelle(o, 90, yy + 90, 'Systemrohr d 20', [['Teil', 60], ['Wo', 420], ['cm', 100, 'end']], [...teil(k, 'kalt'), ...teil(w, 'warm')])
      liste(o, 820, yy + 90, 'Fertig, wenn alles stimmt', [['beide Wandwinkel genau auf einer Höhe'], [`Abstand der Anschlüsse ${cm(a.stich)} cm`], ['Rohrenden gerade geschnitten und entgratet'], ['Fachbetrieb hat gepresst und geprüft,', 'schriftlich bestätigt'], ['Fotos mit Maßband gemacht']], { haken: true })
      return u + 60
    }],
  ])
  return blatt(o, B.h, plan.step, B.tabs)
}

function vorWandBlatt(plan, exp) {
  const a = trinkwasser(exp, abwasser(exp)), { kalt: k, warm: w, boden, ff, xB, xT, y0, y1 } = a, o = [], x = xB, m = ff + 1000
  const jetzt = a.teile.filter((b) => b.schritt === plan.step.id), vorher = a.teile.filter((b) => b.schritt !== plan.step.id), holz = exp.bauteile.filter((b) => b.modul === 'W18' && b.lage && /^(Ständer|Schwelle)/.test(b.bauteilart))
  const mitte = k.schellen.map((b, i) => (anfang(b)[1] + anfang(w.schellen[i])[1]) / 2), [wtW, wtK] = [w, k].map((l) => anfang(l.ts[0])[1]), wc = anfang(k.ts[1])[1], xr = anfang(k.bogen)[0]
  const B = stapel(o, [
    ['Bohren und Schellen', (yy, nr) => {
      const b = bild(o, exp, { nr, t: 'Zuerst: zwei Löcher und sechs Schellen', sub: 'Wand vom Bad aus. Waagerechte Maße ab der fertigen Querwand (rechts). Die Ständer liegen hinter dem Gipskarton.', y: yy, ansicht: ANSICHT.west, f: [-y1 - 40, boden - 40, -y0 + 40, 1420], w: 1180, h: 760, x: 200, oben: 40 })
      b.zeichne(holz, { farbe: GLAS }).schnur([x, y0, boden], [x, y0, 1420], { farbe: C.linie, w: 3, strich: '' }).schnur([x, y0, m], [x, y1, m], { w: 3 }).label([x, y0 + 300, m], 'Meterriss', { dy: -18, farbe: BLAU, fett: true })
      b.zeichne(jetzt.filter((q) => q.rolle === 'TWS'), { art: 'jetzt' })
      kreis(b, k.loch, [0, 1, 0], LOCH_TW, BLAU); kreis(b, w.loch, [0, 1, 0], LOCH_TW, ROT)
      mitte.forEach((q, i) => b.mass([x, y0, 330 - i * 105], [x, q, 330 - i * 105], a.ab(q), { ab: 0 }))
      b.mass([x, y0, 1290], [x, k.loch[1], 1290], a.ab(k.loch[1]), { ab: 0 }).mass([x, y0, 1380], [x, w.loch[1], 1380], a.ab(w.loch[1]), { ab: 0 })
      b.mass([x, k.loch[1], m], [x, k.loch[1], k.z], cm(m - k.z), { ab: -20 }).mass([x, w.loch[1], m], [x, w.loch[1], w.z], cm(m - w.z), { ab: 20 })
      b.hin([x, k.loch[1] - 18, k.z], 70, 90, `Loch ${LOCH_TW} mm, kalt`).hin([x, w.loch[1], w.z - 18], 40, 120, `Loch ${LOCH_TW} mm, warm`).hin([x, anfang(k.schellen[1])[1], k.z + 20], 60, -90, ['je Ständer zwei Schellen,', 'rechts oben kalt, links unten warm'], { chip: k.schellen[0].buchstabe })
      return b.y1 + 60
    }],
    ['Leitungen', (yy, nr) => {
      const b = bild(o, exp, { nr, t: 'Dann: die Leitungen', sub: `Kalt liegt ${a.ueber(k.z)} cm, warm ${a.ueber(w.z)} cm über der Rohplatte. Alle Maße ab der fertigen Querwand (rechts).`, y: yy, ansicht: ANSICHT.west, f: [-y1 - 40, 380, -y0 + 40, 1320], w: 1250, h: 620, x: 170, oben: 40 })
      b.zeichne(holz.filter((q) => q.bauteilart === 'Ständer'), { farbe: GLAS }).schnur([x, y0, 380], [x, y0, 1320], { farbe: C.linie, w: 3, strich: '' }).zeichne(vorher.filter((q) => anfang(q)[0] > xr - 1), { kreise: true }).zeichne(jetzt.filter((q) => anfang(q)[0] < xB), { art: 'jetzt', kreise: true })
      b.mass([x, y0, 1270], [x, wc, 1270], a.ab(wc), { ab: 0 }).mass([x, y0, 560], [x, wtK, 560], a.ab(wtK), { ab: 0 }).mass([x, y0, 460], [x, wtW, 460], a.ab(wtW), { ab: 0 })
      b.hin([x, wc, 1150], -90, -30, 'WC, nur kalt', { chip: k.d16[1].buchstabe }).hin([x, wtW, 760], -120, -150, 'Waschtisch warm', { chip: w.d16[0].buchstabe }).hin([x, wtK, 770], 50, -110, 'Waschtisch kalt', { chip: k.d16[0].buchstabe }).hin([x, anfang(k.kupplung)[1], k.z + 14], -60, -90, 'Kupplung', { chip: k.kupplung.buchstabe })
      b.label([x, 5850, k.z], 'kalt', { dy: -20, farbe: BLAU, fett: true }).label([x, 5850, w.z], 'warm', { dy: 26, farbe: ROT, fett: true })
      return b.y1 + 50
    }],
    ['Schnitt', (yy, nr) => {
      const b = bild(o, exp, { nr, t: 'Schnitt am Waschtisch: so weit stehen die Rohre vor der Wand', sub: 'Blick nach Norden: links das Bad, rechts die Technik.', y: yy, ansicht: ANSICHT.sued, f: [22240, 590, 22760, 830], w: 950, h: 480, x: 170, oben: 50 })
      for (const q of [xB, xB + 12.5, xT - 12.5, xT]) b.schnur([q, wtK, 590], [q, wtK, 830], { farbe: C.wand, strich: '', w: 2.4 })
      b.zeichne([k, w].flatMap((l) => [l.ts[0], l.d16[0], l.kappe16[0], ...l.gebinde.filter((q) => Math.abs(rohrMitte(q)[0] - xr) < 1 && q.rolle === 'TWI').slice(0, 1)]), { art: 'jetzt', kreise: true })
      b.mass([xr, wtK, 815], [xB, wtK, 815], cm(xB - xr), { ab: 0 }).mass([xB, wtK, 605], [xT, wtK, 605], cm(xT - xB), { ab: 0 })
      b.hin([anfang(k.kappe16[0])[0], wtK, 780], -50, -40, 'Kappe', { chip: k.kappe16[0].buchstabe }).hin([xr, wtK, k.z], 90, -40, 'kalt').hin([xr, wtK, w.z], 90, 40, 'warm')
      liste(o, b.x1 + 40, b.y0 + 40, 'Merken', [['Schellen so weit eindrehen,', `dass die Rohrmitte ${cm(xB - xr)} cm`, 'vor der Wand liegt'], ['Rohr d 16 von Hand biegen,', 'Radius mindestens 6 cm'], ['erst etwas länger lassen und', 'nach dem Biegen kürzen']])
      return b.y1 + 50
    }],
    ['Zuschnitt', (yy, nr) => {
      titel(o, String(nr), M, yy + 40, 'Rohre ablängen und Kontrolle')
      const wo = (q, l) => { const p = rohrMitte(q)[1]; return Math.abs(anfang(q)[0] - xr) > 60 && !typ16(q) ? 'durch die Wand' : typ16(q) ? (Math.abs(anfang(q)[1] - wc) < 5 ? 'zum WC' : 'zum Waschtisch, gebogen') : l.schluss.includes(q) ? 'letztes Rohr bis zur Kupplung' : p > anfang(l.ts[0])[1] ? 'Bogen bis Waschtisch' : 'Waschtisch bis WC' }, typ16 = (q) => q.material === 'ML-d16'
      const zeilen = [[k, 'kalt'], [w, 'warm']].flatMap(([l, art]) => [...l.gebinde, ...l.schluss, ...l.d16].filter((q) => q.rolle === 'TWR').map((q) => [q.buchstabe, `${art}, ${wo(q, l)}`, typ16(q) ? '16' : '20', cm(q.laenge)]))
      const u = tabelle(o, 90, yy + 90, 'Systemrohr', [['Teil', 60], ['Wo', 400], ['d', 60, 'end'], ['cm', 100, 'end']], zeilen)
      liste(o, 820, yy + 90, 'Fertig, wenn alles stimmt', [['alle sechs Schellen zu, Rohre gerade'], ['Dämmschlauch ohne Lücke bis an die Formteile'], ['fünf Kappen auf den offenen Enden'], ['Fachbetrieb hat gepresst und geprüft,', 'schriftlich bestätigt'], ['Fotos mit Maßband gemacht']], { haken: true })
      return u + 60
    }],
  ])
  return blatt(o, B.h, plan.step, B.tabs)
}

export const BLATT_TRINKWASSER = { 'TW.01': duschwandBlatt, 'TW.02': vorWandBlatt }
