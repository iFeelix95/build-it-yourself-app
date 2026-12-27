/** Zeichenblätter Leuchte und Steckdose an der Terrasse (DT.01 bis DT.04). Alle Maße aus den Bauteilen, gedreht wie in terrasseRegie.js. */
import { C } from './roofPlan.js'
import { ANSICHT, liste, stapel, tabelle } from './bauBild.js'
import { cm } from './stepPlan.js'
import { ROH, bohr, draussen, ueber } from './draussenRegie.js'
import { BLASS, BRETT, GERAET, HELL, KLEBE, LATTE, OSB, STIEL, blick, fassade, kontrolle, seitenschnitt } from './draussenPlaene.js'
import { AKZENT, M, blatt, kreis, titel } from './zeichnen.js'

const DECKEL = ['#5f8f96', '#2b5157'], KASTEN = ['#d4d8d9', '#5d6469'], mitte = (h) => (h[0] + h[1]) / 2
const wand = (exp, D, ...r) => exp.bauteile.filter((b) => D.waende.includes(b.modul) && r.includes(b.rolle))
/** Punkt einer Schraube in den gedrehten Maßen */
const punkte = (D, b) => b.familie.orte.map((q) => D.R(q.slice(1, 4)))

function loecherBlatt(plan, exp) {
  const D = draussen(exp, 'DT'), o = [], { steckdose: S, leuchte: L, x, tuer, fenster, hf } = D, zs = S.bei(hf), zl = L.bei(hf)
  const B = stapel(o, [
    ['Löcher anzeichnen', (y, nr) => {
      const k = blick(D, o, exp, { nr, t: 'Wo die zwei Löcher sitzen', sub: 'Von außen gesehen, die Terrassentür ist links, das Fenster rechts. Maße in cm, Höhen ab der Rohplatte (Beton).', y, ansicht: ANSICHT.nord, f: [-(tuer + 260), ROH - 60, -(fenster - 420), 2480], w: 760, h: 1180, x: 220, oben: 40 })
      k.zeichne(wand(exp, D, ...STIEL), { farbe: BLASS, strich: '7 6', deck: 0.55 })
      k.schnur([tuer, hf, ROH], [tuer, hf, 2400], { farbe: C.linie, w: 4, strich: '' }).label([tuer + 140, hf, 1250], 'Tür', { fett: true, g: 20 }).label([fenster - 210, hf, 1750], 'Fenster', { fett: true, g: 20 })
      k.schnur([fenster, hf, 1090], [fenster, hf, 2400], { farbe: C.linie, w: 4, strich: '' }).schnur([fenster, hf, 1090], [fenster - 420, hf, 1090], { farbe: C.linie, w: 4, strich: '' }).schnur([tuer + 260, hf, ROH], [fenster - 420, hf, ROH], { farbe: C.linie, w: 5, strich: '' }).label([fenster - 200, hf, ROH], 'Rohplatte', { dy: 26 })
      k.schnur([x, hf, 330], [x, hf, 2330])
      for (const z of [zs, zl]) { const c = k.p([x, hf, z]); kreis(o, c[0], c[1], 10, '#fff', AKZENT, 4) }
      k.mass([tuer, hf, 1500], [x, hf, 1500], cm(tuer - x), { ab: 0 }).mass([x, hf, 1500], [fenster, hf, 1500], cm(x - fenster), { ab: 0 }).mass([x + 110, hf, ROH], [x + 110, hf, zs], bohr(zs), { ab: 0 }).mass([x + 470, hf, ROH], [x + 470, hf, zl], bohr(zl), { ab: 0 })
      k.hin([x, hf, zl], 90, -50, 'Leuchte').hin([x, hf, zs], 90, -50, 'Steckdose')
      const tx = k.x1 + 110, e = tabelle(o, tx, k.y0 + 20, 'Zuschnitt', [['Kabel', 80], ['Teil', 60], ['für', 130], ['Länge', 90, 'end']], [[L.nr, L.k.buchstabe, 'Leuchte', '2,5 m'], [S.nr, S.k.buchstabe, 'Steckdose', '2,5 m']])
      return Math.max(k.y1, liste(o, tx, e + 40, 'So geht es', [[`Strich ${cm(tuer - x)} cm rechts neben`, 'der Kante der Türöffnung'], [`Gegenprobe: ${cm(x - fenster)} cm bis zur`, 'Fensteröffnung'], ['Gestrichelt: Hölzer in der Wand.', 'Der Strich liegt dazwischen'], ['Holzbohrer 14 mm, lang'], ['Draußen bleiben 30 cm Kabel'], ['Beide Enden beschriften,', 'die Kabel sehen gleich aus']])) + 40
    }],
    ['Dicht machen', (y, nr) => {
      const k = seitenschnitt(o, y, nr, exp, D, L, 'Kabel und Manschette', 'Von der Seite geschnitten, außen ist links. Bei der Steckdose genauso.', { teile: [[L.ma, KLEBE]] })
      k.hin([x, hf - 30, zl + 90], 120, -70, 'Holzfaserplatte').hin([x, hf + 1, zl + 45], -40, -150, 'Manschette', { chip: L.ma.buchstabe }).hin([x, hf + 60, L.bei(hf + 60)], -10, 130, ['Kabel', '30 cm stehen lassen'], { chip: L.k.buchstabe })
      k.label([x, hf - 110, zl - 110], 'innen etwas höher als außen', { g: 17, farbe: AKZENT, fett: true })
      return Math.max(k.y1, liste(o, k.x1 + 60, k.y0 + 20, 'Reihenfolge', [['Rund um das Loch abbürsten'], ['Grundierung auf 16 × 16 cm', 'streichen, antrocknen lassen'], ['Manschette über das Kabel', 'ziehen und andrücken'], ['Kabelende gegen Regen', 'einpacken']])) + 30
    }],
    ['Kontrolle', (y, nr) => kontrolle(o, y, nr, 'Löcher und Kabel', [[`beide Löcher ${cm(tuer - x)} cm neben der Türöffnung, ${bohr(zs)} und ${bohr(zl)} cm über der Rohplatte`], [`Kabel beschriftet: ${L.nr} oben für die Leuchte, ${S.nr} unten für die Steckdose`], ['Manschetten kleben rundum ohne Falten'], ['innen ist der Rest aufgerollt, nichts abgeschnitten']])],
  ])
  return blatt(o, B.h, plan.step, B.tabs)
}

function brettBlatt(plan, exp) {
  const D = draussen(exp, 'DT'), o = [], { steckdose: S, leuchte: L, x, tuer, fenster, hf, vorn } = D, bs = S.bretter[0], bl = L.bretter[0], kurz = S.latten[0], [sx0] = kurz.h[0], [sz0, sz1] = kurz.h[2]
  const paar = D.lattung.filter(({ h }) => h[0][0] > x + 100 && h[0][1] < x + 300 && h[2][1] - h[2][0] > 2000).map((q) => q.h[0])
  const ansicht = (y, nr, t, sub) => {
    const k = blick(D, o, exp, { nr, t, sub, y, ansicht: ANSICHT.nord, f: [-(tuer + 120), 240, -(fenster - 330), 2330], w: 660, h: 1240, x: 140, oben: 50 })
    k.zeichne(wand(exp, D, ...STIEL), { farbe: BLASS, strich: '7 6', deck: 0.55 }).zeichne(fassade(exp, D, 'FLA'), { farbe: LATTE }).schnur([tuer, hf, 240], [tuer, hf, 2330], { farbe: C.linie, w: 4, strich: '' }).label([tuer + 60, hf, 1300], 'Tür', { fett: true })
    return k.label([fenster - 180, hf, 1750], 'Fenster', { fett: true })
  }
  const B = stapel(o, [
    ['Kurze Latte', (y, nr) => {
      const k = ansicht(y, nr, 'Eine kurze Latte unter dem Fenster', 'Von außen. Gestrichelt: Hölzer in der Wand. Höhen ab der Rohplatte.'); k.zeichne([kurz.b], { farbe: BRETT })
      for (const q of punkte(D, S.lv[0])) { const c = k.p(q); kreis(o, c[0], c[1], 5, '#a92f22', '#fff', 1) }
      k.mass([tuer, hf, 1500], [paar[0][1], hf, 1500], cm(tuer - paar[0][1]), { ab: 0 }).mass([tuer, hf, 1430], [paar[1][0], hf, 1430], cm(tuer - paar[1][0]), { ab: 0, seite: -1 })
      k.mass([sx0 - 120, hf, sz0], [sx0 - 120, hf, sz1], cm(sz1 - sz0), { ab: 0, seite: -1 }).hin([sx0 + 25, hf, sz0], 110, 50, `Unterkante ${ueber(sz0)}`, { chip: kurz.b.buchstabe }).hin([mitte(paar[0]), hf, 1900], 130, -60, ['zwei Latten,', 'stehen schon'])
      return Math.max(k.y1, liste(o, k.x1 + 130, k.y0, 'So geht es', [[`Latte 3 × 5 cm, ${cm(sz1 - sz0)} cm lang`], ['direkt links neben die Latte', 'am Fenster stellen'], [`zwei Schrauben 6 × 140 (${S.lv[0].buchstabe}),`, 'vorbohren, 2 cm vom linken Rand'], ['Die zwei Latten neben der Tür', 'kamen mit der Fassadenlattung']])) + 40
    }],
    ['Bretter zuschneiden', (y, nr) => {
      const q = (g, br, t, yy, erst) => {
        const h = br.h, k = blick(D, o, exp, { nr: erst ? nr : '↳', t: erst ? 'Zwei Bretter 4,5 × 14,5 cm' : t, sub: erst ? `${t}. Von vorn, das linke Ende zeigt zur Tür. Maße in cm.` : '', y: yy, ansicht: ANSICHT.nord, f: [-(h[0][1] + 20), h[2][0] - 25, -(h[0][0] - 20), h[2][1] + 25], w: 780, h: 380, x: 150, oben: 50 })
        k.zeichne([br.b], { farbe: BRETT }); const c = k.p([x, vorn, g.bei(vorn)]); kreis(o, c[0], c[1], 10 * k.s, '#fff', '#23282c', 2)
        for (const v of punkte(D, g.bv[0])) { const p = k.p(v); kreis(o, p[0], p[1], 6, '#a92f22', '#fff', 1) }
        k.mass([h[0][1], vorn, h[2][1]], [x, vorn, h[2][1]], cm(h[0][1] - x), { ab: 26 }).mass([h[0][1], vorn, h[2][0]], [h[0][0], vorn, h[2][0]], cm(h[0][1] - h[0][0]), { ab: -30, seite: 1 }).mass([h[0][1], vorn, h[2][0]], [h[0][1], vorn, g.bei(vorn)], cm(g.bei(mitte(h[1])) - h[2][0]), { ab: 34 })
        return k.hin([x, vorn, g.bei(vorn)], 90, 30, 'Loch 20 mm')
      }
      const k1 = q(S, bs, 'Steckdose, kurzes Brett', y, true), k2 = q(L, bl, 'Leuchte, langes Brett', k1.y1 + 50, false)
      return Math.max(k2.y1 + 60, liste(o, k1.x1 + 90, k1.y0 + 10, 'Zuschnitt', [[`2 Bretter (${bs.b.buchstabe}): ${cm(bs.h[0][1] - bs.h[0][0])}`, `und ${cm(bl.h[0][1] - bl.h[0][0])} cm`], ['bei beiden die Oberkante', 'schräg, 5 Grad: vorn 4 mm', 'niedriger als hinten'], [`Rote Punkte: Schrauben 4,5 × 70 (${S.bv[0].buchstabe})`]]))
    }],
    ['Bretter anbringen', (y, nr) => {
      const k = ansicht(y, nr, 'Zwei Montagebretter', 'Von außen. Höhen ab der Rohplatte bis zur Unterkante.'); k.zeichne([kurz.b], { farbe: LATTE }).zeichne([bs.b, bl.b], { farbe: BRETT })
      for (const g of D.g) { const c = k.p([x, vorn, g.bei(vorn)]); kreis(o, c[0], c[1], 8, '#fff', '#23282c', 2) }
      k.mass([tuer, vorn, bs.h[2][1] + 70], [bs.h[0][1], vorn, bs.h[2][1] + 70], cm(tuer - bs.h[0][1]), { ab: 0 }).hin([bs.h[0][0], vorn, bs.h[2][0]], 110, 40, `Steckdose: ${ueber(bs.h[2][0])}`, { chip: bs.b.buchstabe }).hin([bl.h[0][0] + 30, vorn, bl.h[2][0]], 140, 60, `Leuchte: ${ueber(bl.h[2][0])}`, { chip: bl.b.buchstabe })
      return Math.max(k.y1, liste(o, k.x1 + 130, k.y0 + 420, 'Gut zu wissen', [['links liegen beide Bretter', 'bündig übereinander'], ['oben bleiben rechts 4 mm bis', 'zum Laibungsbrett des Fensters'], ['Die linke der zwei Latten bleibt', 'frei: für die Fassadenbretter']])) + 40
    }],
    ['Schnitt', (y, nr) => {
      const h = bs.h, k = seitenschnitt(o, y, nr, exp, D, S, 'Von der Seite', 'Durch das Loch der Steckdose geschnitten, außen ist links.', { teile: [[S.ma, KLEBE]], brett: true })
      k.hin([x, vorn - 20, h[2][0] + 15], -10, 110, ['Montagebrett', '4,5 cm dick'], { chip: bs.b.buchstabe }).hin([x, vorn - 6, h[2][1] - 4], -20, -90, ['Regen läuft', 'nach vorn ab']).hin([x, hf + 12, h[2][0] + 30], 160, 150, ['3 cm Luft,', 'dahinter bleibt sie frei']).hin([x, hf - 30, h[2][1] + 40], 120, -50, 'Holzfaserplatte')
      return Math.max(k.y1, liste(o, k.x1 + 60, k.y0 + 20, 'Gut zu wissen', [['Vorderseite liegt bündig', 'mit der Fassade'], ['Kabel ist im 20er Loch', 'locker, nichts klemmt']])) + 40
    }],
    ['Kontrolle', (y, nr) => kontrolle(o, y, nr, 'Montagebretter', [['beide Bretter in der Waage, je vier Schrauben'], ['Schräge Oberkanten fallen nach vorn'], ['Kabel kommen heraus und sind eingepackt'], ['links neben den Brettern ist die erste der zwei Latten frei']])],
  ])
  return blatt(o, B.h, plan.step, B.tabs)
}

function innenBlatt(plan, exp) {
  const D = draussen(exp, 'DT'), o = [], { steckdose: S, leuchte: L, x, tuer, fenster } = D, y0 = S.innen, zs = S.bei(y0), zl = L.bei(y0)
  const B = stapel(o, [
    ['Lage', (y, nr) => {
      const k = blick(D, o, exp, { nr, t: 'Zwei Kabel in der OSB', sub: 'Von innen im Wohnzimmer gesehen, die Terrassentür ist rechts. Höhen ab der Rohplatte in cm.', y, ansicht: ANSICHT.sued, f: [fenster - 420, ROH - 60, tuer + 260, 2620], w: 700, h: 1080, x: 160, oben: 40 })
      k.zeichne(wand(exp, D, 'PI'), { farbe: OSB, deck: 0.6 }).schnur([fenster - 420, y0, ROH], [tuer + 260, y0, ROH], { farbe: C.linie, w: 5, strich: '' })
      k.label([tuer + 130, y0, 1250], 'Tür', { fett: true, g: 20 }).label([fenster - 200, y0, 1750], 'Fenster', { fett: true, g: 20 }).zeichne([S.mi, L.mi], { farbe: KLEBE })
      for (const z of [zs, zl]) { const c = k.p([x, y0, z]); kreis(o, c[0], c[1], 5, '#fff', '#23282c', 2) }
      k.mass([x, y0, 1500], [tuer, y0, 1500], cm(tuer - x), { ab: 0 }).mass([x + 160, y0, ROH], [x + 160, y0, zs], bohr(zs), { ab: 0, seite: -1 }).mass([x + 460, y0, ROH], [x + 460, y0, zl], bohr(zl), { ab: 0, seite: -1 })
      k.hin([x - 50, y0, zl], -70, 60, `Leuchte ${L.nr}`).hin([x - 50, y0, zs], -70, -60, `Steckdose ${S.nr}`)
      return Math.max(k.y1, liste(o, k.x1 + 90, k.y0 + 40, 'So geht es', [['OSB rund um das Loch abfegen'], [`Manschette (${S.mi.buchstabe}) über das`, 'Kabel ziehen, andrücken'], ['Grundierung ist innen nicht nötig'], ['Kabel wieder aufrollen,', 'nichts abschneiden']])) + 40
    }],
    ['Schnitt', (y, nr) => {
      const k = seitenschnitt(o, y, nr, exp, D, L, 'Zwei Manschetten je Kabel', 'Von der Seite geschnitten, außen ist links.', { teile: [[L.ma, KLEBE], [L.mi, KLEBE]], brett: true, innen: true })
      k.hin([x, y0 - 1, zl + 45], 60, -120, ['innen: hält die', 'Raumluft drinnen'], { chip: L.mi.buchstabe }).hin([x, D.hf + 1, zl + 60], -60, -110, ['außen: hält den', 'Wind draußen'], { chip: L.ma.buchstabe }).hin([x, y0 + 7, zl - 110], 60, 60, 'OSB, luftdicht').label([x, mitte([y0, D.hf]), zl - 90], 'Dämmung', { g: 18 })
      return k.y1 + 60
    }],
    ['Kontrolle', (y, nr) => kontrolle(o, y, nr, 'Abdichtung innen', [['beide Manschetten kleben rundum auf der OSB'], ['Hand davorhalten bei Wind: Es zieht nicht'], [`Kabel beschriftet: ${L.nr} Leuchte, ${S.nr} Steckdose`]])],
  ])
  return blatt(o, B.h, plan.step, B.tabs)
}

function geraeteBlatt(plan, exp) {
  const D = draussen(exp, 'DT'), o = [], { steckdose: S, leuchte: L, x, tuer, fenster, vorn } = D
  const B = stapel(o, [
    ['Übersicht', (y, nr) => {
      const k = blick(D, o, exp, { nr, t: 'Leuchte und Steckdose neben der Terrassentür', sub: 'Von außen gesehen. Höhen ab der Rohplatte bis zur Kabelöffnung, in cm.', y, ansicht: ANSICHT.nord, f: [-(tuer + 260), 200, -(fenster - 420), 2450], w: 760, h: 1180, x: 130, oben: 40 })
      k.zeichne(fassade(exp, D, 'FSB'), { farbe: ['#efe2c8', '#cdb88f'] }).zeichne(D.g.flatMap((g) => g.bretter.map((q) => q.b)), { farbe: BRETT })
      for (const [g, f, h] of [[S, KASTEN, DECKEL], [L, GERAET, HELL]]) k.zeichne([g.halter], { farbe: ['#c9cdd0', '#5d6469'] }).zeichne([g.gehaeuse], { farbe: f }).zeichne([g.licht], { farbe: h })
      k.schnur([tuer, vorn, 200], [tuer, vorn, 2400], { farbe: C.linie, w: 4, strich: '' }).label([tuer + 130, vorn, 1300], 'Tür', { fett: true, g: 20 }).label([fenster - 210, vorn, 1750], 'Fenster', { fett: true, g: 20 })
      k.mass([tuer, vorn, 1400], [x, vorn, 1400], cm(tuer - x), { ab: 0 }).hin([x - 60, vorn, L.bei(vorn)], 260, -60, `Leuchte, Kabel bei ${bohr(L.bei(vorn))}`, { chip: L.gehaeuse.buchstabe }).hin([x - 60, vorn, S.bei(vorn)], 260, -60, `Steckdose, Kabel bei ${bohr(S.bei(vorn))}`, { chip: S.gehaeuse.buchstabe })
      return k.y1 + 40
    }],
    ['Klemmen', (y, nr) => {
      titel(o, String(nr), M, y + 40, 'Welche Ader wohin', 'Anschließen darf nur der Elektrobetrieb, Sicherung aus und Spannung nachmessen.')
      const e = tabelle(o, 90, y + 110, `Beide Geräte, Kabel ${L.nr} und ${S.nr}, 230 Volt`, [['Ader', 190], ['Klemme', 260]], [['Braun', 'L, kommt vom Schalter'], ['Blau', 'N'], ['Grüngelb', 'Erdungszeichen']])
      return liste(o, 90, e + 40, 'Gut zu wissen', [['Die Außensteckdose braucht einen Fehlerstromschutz mit 30 mA'], ['Halter und Schablone aus der Packung anhalten, die Schraubenlöcher können anders sitzen als gezeichnet'], [`Schrauben aus Edelstahl A2, 4,5 × 40 (${L.schrauben.buchstabe}), je Gerät zwei`]]) + 20
    }],
    ['Kontrolle', (y, nr) => kontrolle(o, y, nr, 'Geräte an der Terrasse', [['Leuchte: Silikon oben und an beiden Seiten, unten offen'], ['Steckdose: Gummidichtung liegt eng am Kabel, beide Deckel fallen von selbst zu'], ['innen schaltet ein Schalter das Licht, der andere die Steckdose'], ['Prüfknopf am Fehlerstromschutz löst sofort aus'], ['Elektrobetrieb hat gemessen und das Protokoll übergeben']])],
  ])
  return blatt(o, B.h, plan.step, B.tabs)
}

export const BLATT_TERRASSE = { 'DT.01': loecherBlatt, 'DT.02': brettBlatt, 'DT.03': innenBlatt, 'DT.04': geraeteBlatt }
