/** Zeichenblätter Ablaufleitung Dusche (DU) und Vorwand (VO). Bilder aus den Bauteilen des Exports, waagerecht ab der fertigen Querwand. */
import { C } from './roofPlan.js'
import { ANSICHT, bild, liste, stapel, tabelle } from './bauBild.js'
import { abwasser } from './modulRegie.js'
import { cm } from './stepPlan.js'
import { vorwand } from './vorwandRegie.js'
import { AKZENT, M, blatt, titel } from './zeichnen.js'

const GLAS = ['#efe9df', '#b9b1a6'], HOLZ = ['#e6d3b0', '#8a6a3c'], BLASS = ['#f3ead9', '#c3b08c']
const kreis = (k, [x, y, z], d) => { for (let i = 0; i < 24; i++) { const p = (j) => [x, y + Math.cos(j / 12 * Math.PI) * d / 2, z + Math.sin(j / 12 * Math.PI) * d / 2]; k.schnur(p(i), p(i + 1), { strich: '', w: 3, farbe: AKZENT }) } }
/** Vorwand vom Bad aus: Querwand rechts, Rohplatte unten */
const front = (o, exp, a, y, nr, t, sub, opt = {}) => {
  const k = bild(o, exp, { nr, t, sub, y, ansicht: ANSICHT.west, f: [-a.y1 - 60, a.boden - 40, -a.y0 + 60, 1460], w: 1150, h: 900, x: 210, oben: 100, ...opt }), x = a.vorn
  k.schnur([x, a.y0, a.boden], [x, a.y1, a.boden], { farbe: C.linie, w: 3, strich: '' }).schnur([x, a.y0, a.boden], [x, a.y0, 1450], { farbe: C.linie, w: 3, strich: '' })
  return k
}
/** Maßkette ab der Querwand, damit sich beim Messen kein Fehler aufaddiert */
const kette = (k, a, ys, z, schritt = 34) => ys.forEach((y, i) => k.mass([a.vorn, a.y0, z], [a.vorn, y, z], a.ab(y), { ab: i * schritt }))
const fertig = (o, yy, nr, l, r) => { titel(o, String(nr), M, yy + 40, 'Fertig, wenn alles stimmt'); return Math.max(liste(o, 90, yy + 90, l[0], l[1], { haken: true }), liste(o, 820, yy + 90, r[0], r[1], { haken: true })) + 10 }

function duschrohrBlatt(plan, exp) {
  const a = vorwand(exp, abwasser(exp)), o = [], { rohr: r, schellen: sch, xB, y0, boden } = a, y = a.o(r)[1], x0 = a.o(r)[0], teile = a.teile.filter((b) => b.modul === 'DU'), wand = exp.bauteile.filter((b) => b.modul === 'W18' && b.rolle === 'BP')
  const B = stapel(o, [
    ['Grundriss', (yy, nr) => {
      const k = bild(o, exp, { nr, t: 'Lage auf der Rohplatte, von oben', sub: 'Unten ist die fertige Querwand, rechts die Wand zur Technik. Dort geht das Rohr durch die Aussparung.', y: yy, ansicht: ANSICHT.oben, f: [x0 - 120, y0 - 60, xB + 330, y0 + 760], w: 1240, h: 520, x: 170, oben: 40 })
      k.zeichne(wand, { farbe: GLAS }).schnur([x0 - 120, y0, 0], [xB, y0, 0], { farbe: C.linie, w: 3, strich: '' }).schnur([xB, y0, 0], [xB, y0 + 760, 0], { farbe: C.wand, w: 2.4, strich: '' })
      k.zeichne(teile, { art: 'jetzt', kreise: true })
      k.mass([x0 + 150, y0, 0], [x0 + 150, y, 0], a.ab(y), { ab: 0 }); sch.forEach((b, i) => k.mass([a.o(b)[0], y + 130 + i * 130, 0], [xB, y + 130 + i * 130, 0], cm(xB - a.o(b)[0]), { ab: 0 })); k.mass([x0, y + 520, 0], [xB, y + 520, 0], cm(xB - x0), { ab: 0 })
      k.hin([a.o(sch[0])[0], y, 0], -60, 70, 'Schelle', { chip: sch[0].buchstabe }).hin([(x0 + xB) / 2 - 250, y, 0], 50, 70, `Rohr ${cm(r.laenge)} cm`, { chip: r.buchstabe })
      return k.y1 + 60
    }],
    ['Höhen', (yy, nr) => {
      const k = bild(o, exp, { nr, t: 'Höhen über der Rohplatte', sub: 'Blick von Norden, links ist die Technik. Höhen bis zur Rohrmitte. Das Rohr fällt mit 1,5 % zur Wand.', y: yy, ansicht: ANSICHT.nord, f: [-xB - 330, boden - 30, -x0 + 120, 260], w: 1240, h: 420, x: 170, oben: 40 })
      k.zeichne(wand, { farbe: GLAS }).schnur([xB + 330, y, boden], [x0 - 120, y, boden], { farbe: C.linie, w: 3, strich: '' }).zeichne(teile, { art: 'jetzt', kreise: true })
      for (const b of sch) k.label([a.o(b)[0], y, a.o(b)[2]], `${a.ueber(a.o(b)[2])} cm`, { dy: -44, fett: true, farbe: C.mass })
      k.label([(xB + 22550) / 2, y, 200], 'Wand', { fett: true })
      const u = tabelle(o, 90, k.y1 + 60, 'Schellen', [['Nr', 60], ['vor der Wand', 180, 'end'], ['Rohrmitte', 160, 'end']], sch.map((b, i) => [String(i + 1), `${cm(xB - a.o(b)[0])} cm`, `${a.ueber(a.o(b)[2])} cm`]))
      liste(o, 700, k.y1 + 60, 'Merken', [['Schellen zuerst und offen, Rohr hineinlegen,', 'dann Deckel zu'], ['Länge ohne Muffe'], ['Aussparung in der Schwelle: 8 cm breit, 6 cm hoch,', 'schon beim Bau der Wand gesägt']])
      return Math.max(u, k.y1 + 240)
    }],
    ['Kontrolle', (yy, nr) => fertig(o, yy, nr, ['Leitung', [['Gefälle 1,5 % zur Wand'], ['Rohr sitzt bis zum Anschlag im Bogen'], ['Stopfen auf dem offenen Ende']]], ['Bevor das Gestell davor kommt', [['Dichtheit vom Fachbetrieb geprüft', 'und schriftlich bestätigt'], ['Spalt in der Schwelle mit Mineralwolle gestopft'], ['Fotos mit Maßband gemacht']]])],
  ])
  return blatt(o, B.h, plan.step, B.tabs)
}

function gestellBlatt(plan, exp) {
  const a = vorwand(exp, abwasser(exp)), o = [], { vorn, boden, staender: st, riegel, schwellen, raehm, xB } = a, oben = a.o(raehm)[2] + 30
  const mitte = st.map((b) => a.o(b)[1]), n = [...schwellen, raehm, ...st]
  const B = stapel(o, [
    ['Ansicht', (y, nr) => {
      const k = front(o, exp, a, y, nr, 'Holzgestell vom Bad aus', 'Maße ab der fertigen Querwand (rechts) bis zur Mitte des Ständers. Alles KVH 6 × 8 cm.', { oben: 250, w: 1150 })
      k.zeichne(n, { farbe: HOLZ }); kette(k, a, mitte, 1400)
      k.mass([vorn, a.y1 - 30, boden], [vorn, a.y1 - 30, oben], a.ueber(oben), { ab: 60 })
      st.forEach((b, i) => k.nr([vorn, mitte[i], 700], i + 1)); schwellen.forEach((b) => k.label([vorn, a.o(b)[1] + b.laenge / 2, 15], cm(b.laenge), { fett: true, g: 17 })); k.label([vorn, (a.y0 + a.y1) / 2, oben - 30], `${cm(raehm.laenge)} cm, durchgehend`, { fett: true, g: 17 })
      k.hin([vorn, (a.o(schwellen[1])[1] + 0) - 50, 10], 70, 70, ['Lücke für das', 'Duschrohr'])
      return k.y1 + 110
    }],
    ['Von oben', (y, nr) => {
      const k = bild(o, exp, { nr, t: 'Abstand zur Wand und Riegel, von oben', sub: 'Unten ist die Querwand, rechts die Wand zur Technik. Die Ständer dieser Wand liegen hinter dem Gipskarton.', y, ansicht: ANSICHT.oben, f: [vorn - 160, a.y0 - 40, xB + 160, a.y1 + 20], w: 620, h: 1400, x: 250, oben: 30 })
      k.zeichne(exp.bauteile.filter((b) => b.modul === 'W18' && b.lage && b.bauteilart === 'Ständer'), { farbe: GLAS }).schnur([xB, a.y0, 0], [xB, a.y1, 0], { farbe: C.wand, w: 2.4, strich: '' }).schnur([vorn - 160, a.y0, 0], [xB, a.y0, 0], { farbe: C.linie, w: 3, strich: '' })
      k.zeichne([raehm, ...riegel], { farbe: HOLZ }).zeichne(a.wandS, { art: 'jetzt' })
      k.mass([vorn, a.y0 + 230, 0], [xB, a.y0 + 230, 0], cm(xB - vorn), { ab: 0 })
      riegel.forEach((b) => k.label([vorn - 20, a.o(b)[1], 0], a.ab(a.o(b)[1]), { an: 'end', fett: true, farbe: C.mass }))
      const u = tabelle(o, k.x1 + 100, k.y0 + 30, 'Zuschnitt KVH 6 × 8', [['Was', 260], ['Stück', 80, 'end'], ['cm', 110, 'end']], [['oben, durchgehend', '1', cm(raehm.laenge)], ['Ständer', String(st.length), cm(st[0].laenge)], ...schwellen.map((b, i) => [`Schwelle ${i + 1} (ab Querwand)`, '1', cm(b.laenge)]), ['Riegel zur Wand', String(riegel.length), cm(riegel[0].laenge)]])
      const v = tabelle(o, k.x1 + 100, u + 40, 'Schrauben', [['Teil', 60], ['Wo', 290], ['Stück', 90, 'end']], [[a.eck[0].buchstabe, '6 × 140, Ständerenden', String(a.eck.length)], [a.wandS[0].buchstabe, '8 × 240, in Wandständer', '5'], [a.wandS[5].buchstabe, '6 × 140, letzter Riegel', '1'], [a.beton[0].buchstabe, '10 × 160, in den Beton', String(a.beton.length)]])
      liste(o, k.x1 + 100, v + 40, 'Merken', [['Zahlen links: Mitte der Riegel', 'ab der Querwand'], ['am letzten Riegel (Außenwand)', 'steht kein Ständer dahinter'], ['Sperrbahn unter die Schwellen']])
      return k.y1 + 50
    }],
    ['Kontrolle', (y, nr) => fertig(o, y, nr, ['Gestell', [['steht lotrecht, Diagonalen gleich lang'], [`Vorderkante ${cm(xB - vorn)} cm vor der Wand`], ['kein Holz berührt ein Rohr']]], ['Felder für die Elemente', [[`${cm(mitte[2] - mitte[1] - 60)} und ${cm(mitte[4] - mitte[3] - 60)} cm weit`], ['Lücken in der Schwelle frei für die Füße']]])],
  ])
  return blatt(o, B.h, plan.step, B.tabs)
}

function elementBlatt(plan, exp) {
  const a = vorwand(exp, abwasser(exp)), o = [], { vorn, boden, ff, wc, wt } = a, m = ff + 1000, wcY = a.o(wc)[1], wtY = a.o(wt)[1], zW = a.o(a.T('ABF05'))[2], zT = ff + 520
  const B = stapel(o, [
    ['Ansicht', (y, nr) => {
      const k = front(o, exp, a, y, nr, 'Beide Elemente vom Bad aus', 'Höhen über der Rohplatte, waagerecht ab der fertigen Querwand (rechts) bis zur Mitte der Elemente.', { oben: 130 }), x = vorn
      k.zeichne(a.holz, { farbe: BLASS }).zeichne([wc, wt], { art: 'jetzt', kreise: true }).schnur([x, a.y0, ff], [x, a.y1, ff], { strich: '4 6' }).schnur([x, a.y0, m], [x, a.y1, m], { w: 3 })
      kette(k, a, [wcY, wtY], 1420)
      k.mass([x, a.y1 - 20, boden], [x, a.y1 - 20, ff], a.ueber(ff), { ab: 40 }).mass([x, a.y1 - 20, boden], [x, a.y1 - 20, m], a.ueber(m), { ab: 110 })
      k.mass([x, wcY - 330, boden], [x, wcY - 330, zW], a.ueber(zW), { ab: -30 }).mass([x, wtY - 360, boden], [x, wtY - 360, zT], a.ueber(zT), { ab: -30 })
      k.hin([x, (wcY + wtY) / 2, m], 30, -60, 'Meterriss').hin([x, wcY, 900], 190, 40, 'WC', { chip: wc.buchstabe }).hin([x, wtY, 1100], -230, 40, 'Waschtisch', { chip: wt.buchstabe }).hin([x, a.y0 + 80, ff], 40, -50, ['fertiger', 'Fußboden'])
      return k.y1 + 60
    }],
    ['Anschlüsse', (y, nr) => {
      titel(o, String(nr), M, y + 40, 'Was wo ankommt')
      const u = tabelle(o, 90, y + 95, 'Mitte der Anschlüsse', [['Was', 330], ['ab Querwand', 160, 'end'], ['über Rohplatte', 180, 'end']], [['WC-Abfluss', `${a.ab(wcY)} cm`, `${a.ueber(zW)} cm`], ['Abfluss Waschtisch', `${a.ab(wtY)} cm`, `${a.ueber(zT)} cm`], ...a.uebergang.slice().sort((p, q) => a.o(p)[1] - a.o(q)[1]).map((b, i) => [['Wasser Spülkasten, hinten', 'Wasser Waschtisch rechts', 'Wasser Waschtisch links'][i], `${a.ab(a.o(b)[1])} cm`, `${a.ueber(a.o(b)[2] + (/UEW$/.test(a.typ(b)) ? 30 : 0))} cm`])])
      liste(o, 880, y + 95, 'Merken', [[`Füße ${cm(ff - boden)} cm ausziehen`], ['Rahmen vorn bündig mit den Ständern'], ['Ablaufbogen des Waschtischs', 'erst nach dem Einschieben stecken'], ['Wasser schließt nur der Fachbetrieb an']])
      return u + 40
    }],
    ['Kontrolle', (y, nr) => fertig(o, y, nr, ['Elemente', [['Marken liegen auf dem Meterriss'], ['je vier Schrauben in den Ständern, Füße im Beton'], ['Schutzdeckel auf beiden Abflüssen']]], ['Vor dem Schließen', [['Dichtheit vom Fachbetrieb geprüft', 'und schriftlich bestätigt'], ['Fotos mit Maßband gemacht']]])],
  ])
  return blatt(o, B.h, plan.step, B.tabs)
}

function plattenBlatt(plan, exp) {
  const a = vorwand(exp, abwasser(exp)), o = [], { vorn, boden, lage1, lage2 } = a, br = (b) => a.koerper(b).kontur[1][0], unten = a.o(lage1[0])[2], hoch = a.koerper(lage1[0]).kontur[2][1]
  const loecher = lage1.flatMap((b) => a.koerper(b).loecher.map(([u, v, d]) => ({ y: a.o(b)[1] + u, z: a.o(b)[2] + v, d }))).sort((p, q) => p.y - q.y || p.z - q.z), feld = lage1.flatMap((b) => (a.koerper(b).fenster || []).map((f) => ({ y0: a.o(b)[1] + f[0], z0: a.o(b)[2] + f[1], y1: a.o(b)[1] + f[2], z1: a.o(b)[2] + f[3] })))[0]
  const lage = (l, schr, t, sub) => (y, nr) => {
    const k = front(o, exp, a, y, nr, t, sub, { h: 640, w: 1150, oben: 130 }), x = vorn - 30
    k.zeichne(l, { art: 'jetzt' })
    for (const b of schr) k.nr([x, a.o(b)[1], a.o(b)[2]], '', { r: 3.5 })
    loecher.forEach((q, i) => { kreis(k, [x, q.y, q.z], q.d); k.label([x, q.y - (q.d / 2 + 26), q.z], i + 1, { g: 16, fett: true, dy: 6 }) })
    const e = [[feld.y0, feld.z0], [feld.y1, feld.z0], [feld.y1, feld.z1], [feld.y0, feld.z1]].map(([u, v]) => [x, u, v]); e.forEach((p, i) => k.schnur(p, e[(i + 1) % 4], { farbe: AKZENT, strich: '', w: 3 }))
    l.forEach((b) => k.mass([x, a.o(b)[1], 1400], [x, a.o(b)[1] + br(b), 1400], cm(br(b)), { ab: 0 }))
    k.mass([x, a.y1 - 20, boden], [x, a.y1 - 20, unten], a.ueber(unten), { ab: 40 }).mass([x, a.y1 - 20, unten], [x, a.y1 - 20, unten + hoch], cm(hoch), { ab: 40 })
    return k.y1 + 50
  }
  const B = stapel(o, [
    ['1. Lage', lage(lage1, a.gk1, 'Erste Lage vom Bad aus', 'Rechts ist die Querwand. Je Ständer drei Schrauben 3,9 × 35, am Stoß je Platte eine Reihe.')],
    ['2. Lage', lage(lage2, a.gk2, 'Zweite Lage, Stöße versetzt', 'Gleiche Löcher, andere Breiten. Je Ständer sieben Schrauben 3,9 × 45, etwa alle 20 cm.')],
    ['Lochbild', (y, nr) => {
      titel(o, String(nr), M, y + 40, 'Lochbild, gilt für beide Lagen')
      const u = tabelle(o, 90, y + 95, 'Mitte der Löcher', [['Nr', 60], ['Loch', 130], ['ab Querwand', 170, 'end'], ['ab Unterkante Platte', 230, 'end']], loecher.map((q, i) => [String(i + 1), `${q.d} mm`, `${a.ab(q.y)} cm`, `${cm(q.z - unten)} cm`]))
      liste(o, 820, y + 95, 'Merken', [['vor dem Bohren am Element nachmessen,', 'das Element zählt, nicht die Tabelle'], [`Spültaste: Feld ${cm(feld.y1 - feld.y0)} × ${cm(feld.z1 - feld.z0)} cm,`, `${a.ab(feld.y0)} bis ${a.ab(feld.y1)} cm ab der Querwand,`, `${cm(feld.z0 - unten)} bis ${cm(feld.z1 - unten)} cm ab Unterkante Platte`], ['Rückseite nicht ausreißen: langsam bohren']])
      return u + 30
    }],
    ['Ablage', (y, nr) => {
      titel(o, String(nr), M, y + 40, 'Ablage oben, zwei Lagen')
      const t = cm(a.koerper(a.sims1[0]).kontur[2][1]), f = (l) => l.map((b) => cm(b.laenge)).join(' / ')
      return tabelle(o, 90, y + 95, 'Streifen aus den Resten, ab der Querwand', [['Lage', 160], ['Tiefe cm', 130, 'end'], ['Längen cm', 330, 'end']], [['unten', t, f(a.sims1)], ['oben', t, f(a.sims2)]]) + 30
    }],
    ['Kontrolle', (y, nr) => fertig(o, y, nr, ['Vor dem Schließen', [['Prüfprotokoll unterschrieben'], ['Fotos mit Maßband gemacht']]], ['Platten', [['Stöße der beiden Lagen liegen nicht übereinander'], ['Spalt zur Rohplatte frei'], ['Schraubenköpfe knapp unter dem Karton']]])],
  ])
  return blatt(o, B.h, plan.step, B.tabs)
}

export const BLATT_VORWAND = { 'DU.01': duschrohrBlatt, 'VO.01': gestellBlatt, 'VO.02': elementBlatt, 'VO.03': plattenBlatt }
