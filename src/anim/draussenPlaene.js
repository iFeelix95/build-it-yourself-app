/** Zeichenblätter Leuchte und Klingel am Eingang (DR.01 bis DR.04). Alle Maße aus den Bauteilen, siehe draussenRegie.js. */
import { C } from './roofPlan.js'
import { ANSICHT, bild, liste, stapel, tabelle } from './bauBild.js'
import { cm } from './stepPlan.js'
import { ROH, draussen, gedreht, punkte } from './draussenRegie.js'
import { AKZENT, M, blatt, kreis, titel } from './zeichnen.js'

export const BLASS = ['#f3e7cf', '#cbb58f'], FASER = ['#e3cfa6', '#a08858'], OSB = ['#d9b98a', '#7a5a2a'], WOLLE = ['#f4ead0', '#d8c79a'], LATTE = ['#e6d3b0', '#8a6a3c'], BRETT = ['#d9a566', '#7a4f1d'], KABEL = ['#c4c8cb', '#4a4f54'], KLEBE = ['#5b7fa6', '#1d3f63'], GERAET = ['#6b7278', '#23282c'], HELL = ['#f7f1d8', '#a3966a']
const ueber = (z) => cm(z - ROH), loch = (z) => cm(Math.round((z - ROH) / 5) * 5) // Bohrhöhe auf halbe cm, wie in den Handgriffen
/** Lattung und Bretter der Fassade auf der Seite der Geräte */
export const fassade = (exp, D, rolle) => exp.bauteile.filter((b) => b.rolle === rolle && D.H(b)[1][1] > D.hf)
export const kontrolle = (o, y, nr, kopf, zeilen) => { titel(o, String(nr), M, y + 40, 'Fertig, wenn alles stimmt'); return liste(o, 90, y + 90, kopf, zeilen, { haken: true }) + 20 }
/** Wand am Eingang: Bauteile nach Rolle im Bereich um die Haustür */
export const wand = (exp, ...r) => exp.bauteile.filter((b) => b.modul === 'W1' && r.includes(b.rolle))
export const STIEL = ['ES', 'AS', 'ST', 'KS', 'TR', 'HD', 'SL', 'BP', 'TP', 'QR', 'CT', 'CB']

const GEGENUEBER = new Map([[ANSICHT.nord, ANSICHT.sued], [ANSICHT.sued, ANSICHT.nord], [ANSICHT.west, ANSICHT.ost], [ANSICHT.ost, ANSICHT.west]])
/** bild() für Maße aus draussen(): An der Terrasse sind sie um 180 Grad gedreht, die Bauteile stehen an ihrem Platz */
export function blick(D, o, exp, opt) {
  if (D.modul === 'DR') return bild(o, exp, opt)
  const k = bild(o, exp, { ...opt, ansicht: GEGENUEBER.get(opt.ansicht) }), q = Object.create(k)
  for (const [n, punkte] of [['p', 1], ['hin', 1], ['label', 1], ['mass', 2], ['schnur', 2]]) q[n] = (...a) => { const r = k[n](...a.map((v, i) => (i < punkte ? gedreht(v) : v))); return r === k ? q : r }
  q.zeichne = (...a) => { k.zeichne(...a); return q }
  return q
}

/** Schnitt von der Seite durch Loch und Kabel, außen links; teile = was in diesem Schritt schon da ist */
export function seitenschnitt(o, y, nr, exp, D, g, t, sub, { teile = [], brett = false, innen = false, hoch = 170 } = {}) {
  const hier = (...r) => (D.modul === 'DR' ? wand(exp, ...r) : exp.bauteile.filter((b) => D.waende.includes(b.modul) && r.includes(b.rolle)))
  const z = g.bei(D.hf), k = blick(D, o, exp, { nr, t, sub, y, ansicht: ANSICHT.west, f: [-(D.vorn + 80), z - hoch, -(D.g[0].innen - 110), z + hoch], w: 860, h: 760, x: 110, oben: 40 })
  k.zeichne(hier('DAE', 'DGF'), { schnitt: -D.x, farbe: WOLLE }).zeichne(hier('PA', 'HF', 'HFP'), { schnitt: -D.x, farbe: FASER })
  if (innen) k.zeichne(hier('PI'), { schnitt: -D.x, farbe: OSB })
  if (brett) k.zeichne(g.bretter.map((q) => q.b), { schnitt: -D.x, farbe: BRETT })
  k.zeichne([g.k, ...(innen && g.kabelInnen ? [g.kabelInnen] : [])], { farbe: KABEL }); for (const [b, f] of teile) k.zeichne([b], { farbe: f })
  return k
}

function loecherBlatt(plan, exp) {
  const D = draussen(exp), o = [], { klingel: K, leuchte: L, x, tuer, hf } = D, zk = K.bei(hf), zl = L.bei(hf)
  const B = stapel(o, [
    ['Löcher anzeichnen', (y, nr) => {
      const k = bild(o, exp, { nr, t: 'Wo die zwei Löcher sitzen', sub: 'Von außen gesehen, die Haustür ist links. Maße in cm, Höhen ab der Rohplatte (Beton).', y, ansicht: ANSICHT.nord, f: [-(tuer + 480), ROH - 60, -(x - 620), 2480], w: 760, h: 1180, x: 220, oben: 40 })
      k.zeichne(wand(exp, ...STIEL), { farbe: BLASS, strich: '7 6', deck: 0.55 })
      k.schnur([tuer, hf, ROH], [tuer, hf, 2400], { farbe: C.linie, w: 4, strich: '' }).label([tuer + 250, hf, 1250], 'Türöffnung', { fett: true, g: 20 }).schnur([tuer + 480, hf, ROH], [x - 620, hf, ROH], { farbe: C.linie, w: 5, strich: '' }).label([x - 340, hf, ROH], 'Rohplatte', { dy: 26 })
      k.schnur([x, hf, 1400], [x, hf, 2330])
      for (const z of [zk, zl]) { const c = k.p([x, hf, z]); kreis(o, c[0], c[1], 10, '#fff', AKZENT, 4) }
      k.mass([tuer, hf, 2330], [x, hf, 2330], cm(tuer - x), { ab: 30 }).mass([x - 190, hf, ROH], [x - 190, hf, zk], loch(zk), { ab: 0, seite: -1 }).mass([x - 420, hf, ROH], [x - 420, hf, zl], loch(zl), { ab: 0, seite: -1 })
      k.hin([x, hf, zl], -90, -30, 'Leuchte').hin([x, hf, zk], -90, 30, 'Klingel')
      const tx = k.x1 + 110, e = tabelle(o, tx, k.y0 + 20, 'Zuschnitt', [['Kabel', 80], ['Teil', 60], ['für', 110], ['Länge', 90, 'end']], [[L.nr, L.k.buchstabe, 'Leuchte', '5 m'], [K.nr, K.k.buchstabe, 'Klingel', '6 m']])
      return Math.max(k.y1, liste(o, tx, e + 40, 'So geht es', [[`Strich ${cm(tuer - x)} cm rechts neben`, 'der Kante der Türöffnung'], ['Gestrichelt: Hölzer in der Wand.', 'Der Strich liegt dazwischen'], ['Holzbohrer 14 mm, lang'], ['Draußen bleiben 30 cm Kabel'], ['Beide Enden beschriften']])) + 40
    }],
    ['Dicht machen', (y, nr) => {
      const k = seitenschnitt(o, y, nr, exp, D, L, 'Kabel und Manschette', 'Von der Seite geschnitten, außen ist links. Bei der Klingel genauso.', { teile: [[L.ma, KLEBE]] }), a = [x, hf, zl]
      k.hin([x, hf - 30, zl + 90], 120, -70, 'Holzfaserplatte').hin([x, hf + 1, zl + 45], -40, -150, 'Manschette', { chip: L.ma.buchstabe }).hin([x, hf + 60, L.bei(hf + 60)], -10, 130, ['Kabel', '30 cm stehen lassen'], { chip: L.k.buchstabe })
      k.label([x, hf - 110, zl - 110], 'innen etwas höher als außen', { g: 17, farbe: AKZENT, fett: true })
      return Math.max(k.y1, liste(o, k.x1 + 60, k.y0 + 20, 'Reihenfolge', [['Rund um das Loch abbürsten'], ['Grundierung auf 16 × 16 cm', 'streichen, antrocknen lassen'], ['Manschette über das Kabel', 'ziehen und andrücken'], ['Kabelende gegen Regen', 'einpacken']]), k.p(a)[1]) + 30
    }],
    ['Kontrolle', (y, nr) => kontrolle(o, y, nr, 'Löcher und Kabel', [[`beide Löcher ${cm(tuer - x)} cm neben der Türöffnung, ${loch(zk)} und ${loch(zl)} cm über der Rohplatte`], ['Leuchtenkabel mit 3 Adern oben, Klingelleitung mit 4 dünnen Adern unten'], ['Manschetten kleben rundum ohne Falten'], ['innen ist der Rest aufgerollt und beschriftet, nichts abgeschnitten']])],
  ])
  return blatt(o, B.h, plan.step, B.tabs)
}

function brettBlatt(plan, exp) {
  const D = draussen(exp), o = [], { klingel: K, leuchte: L, x, tuer, hf, vorn } = D, [zu, zo] = K.bretter, lb = L.bretter[0], b = zu.h[0], l = K.latten.map((q) => q.h), m = L.latten.map((q) => q.h)
  const alle = [...K.bretter, ...L.bretter].map((q) => q.b), latten = [...K.latten, ...L.latten].map((q) => q.b)
  const grund = (k) => k.zeichne(fassade(exp, D, 'FLA'), { farbe: LATTE }).schnur([tuer, hf, 1380], [tuer, hf, 2400], { farbe: C.linie, w: 4, strich: '' })
  const B = stapel(o, [
    ['Kurze Latten', (y, nr) => {
      const k = bild(o, exp, { nr, t: 'Vier kurze Latten', sub: 'Von außen. Gestrichelt: der breite Ständer hinter der Holzfaser. Höhen ab der Rohplatte.', y, ansicht: ANSICHT.nord, f: [-(tuer + 120), 1420, -(l[1][0][0] - 330), 2330], w: 760, h: 860, x: 120, oben: 50 })
      k.zeichne(wand(exp, ...STIEL), { farbe: BLASS, strich: '7 6', deck: 0.55 }); grund(k); k.zeichne(latten, { farbe: BRETT })
      for (const s of [...K.lv, ...L.lv]) for (const q of punkte(s)) { const c = k.p(q); kreis(o, c[0], c[1], 5, '#a92f22', '#fff', 1) }
      k.mass([tuer, hf, 1960], [l[0][0][1], hf, 1960], cm(tuer - l[0][0][1]), { ab: 0 }).mass([tuer, hf, 1920], [l[1][0][0], hf, 1920], cm(tuer - l[1][0][0]), { ab: 0, seite: -1 })
      const r = l[1][0][0]
      k.mass([r - 40, hf, l[0][2][0]], [r - 40, hf, l[0][2][1]], cm(l[0][2][1] - l[0][2][0]), { ab: 0, seite: -1 }).mass([r - 40, hf, m[0][2][0]], [r - 40, hf, m[0][2][1]], cm(m[0][2][1] - m[0][2][0]), { ab: 0, seite: -1 })
      k.hin([r, hf, l[0][2][0]], 100, 40, `Unterkante ${ueber(l[0][2][0])}`).hin([r, hf, m[0][2][0]], 100, 40, `Unterkante ${ueber(m[0][2][0])}`)
      k.label([tuer + 60, hf, 1500], 'Tür', { fett: true })
      const e = tabelle(o, k.x1 + 60, k.y0, 'Zuschnitt', [['Teil', 60], ['Stück', 70, 'end'], ['', 20], ['Länge', 100, 'end']], [[K.latten[0].b.buchstabe, '2', '', `${cm(l[0][2][1] - l[0][2][0])} cm`], [L.latten[0].b.buchstabe, '2', '', `${cm(m[0][2][1] - m[0][2][0])} cm`]])
      return Math.max(k.y1, liste(o, k.x1 + 60, e + 40, 'So geht es', [['Latte 3 × 5 cm'], ['je Latte zwei Schrauben', `6 × 140 (${K.lv[0].buchstabe}), vorbohren`], ['linke Latte: Montagebrett', 'rechte Latte: Fassade']])) + 40
    }],
    ['Bretter zuschneiden', (y, nr) => {
      const q = (g, br, t, yy, erst) => {
        const h = br.h, lz = g.bei((vorn + br.h[1][0]) / 2) - h[2][0], k = bild(o, exp, { nr: erst ? nr : '↳', t: erst ? 'Drei Bretter 4,5 × 14,5 cm' : t, sub: erst ? `${t}. Von vorn, das linke Ende zeigt zur Tür. Maße in cm.` : '', y: yy, ansicht: ANSICHT.nord, f: [-(b[1] + 20), h[2][0] - 25, -(b[0] - 20), h[2][1] + 25], w: 780, h: 380, x: 150, oben: 50 })
        k.zeichne([br.b], { farbe: BRETT }); const c = k.p([x, vorn, g.bei(vorn)]); kreis(o, c[0], c[1], 10 * k.s, '#fff', '#23282c', 2)
        const s = g.bv[g.bretter.indexOf(br)]; for (const v of punkte(s)) { const p = k.p(v); kreis(o, p[0], p[1], 6, '#a92f22', '#fff', 1) }
        k.mass([b[1], vorn, h[2][1]], [x, vorn, h[2][1]], cm(b[1] - x), { ab: 26 }).mass([b[1], vorn, h[2][0]], [b[0], vorn, h[2][0]], cm(b[1] - b[0]), { ab: -30, seite: 1 }).mass([b[1], vorn, h[2][0]], [b[1], vorn, g.bei(vorn)], cm(lz), { ab: 34 })
        k.hin([x, vorn, g.bei(vorn)], 90, 30, 'Loch 20 mm')
        return k
      }
      const k1 = q(K, zu, 'Klingel, unteres Brett', y, true), k2 = q(L, lb, 'Leuchte, ein Brett', k1.y1 + 50, false)
      return Math.max(k2.y1 + 60, liste(o, k1.x1 + 90, k1.y0 + 10, 'Zuschnitt', [[`3 Bretter (${zu.b.buchstabe}), je ${cm(b[1] - b[0])} cm`], ['Klingel oben: ohne Loch,', 'Oberkante schräg'], ['Leuchte: mit Loch,', 'Oberkante schräg'], ['schräg heißt 5 Grad:', 'vorn 4 mm niedriger'], [`Rote Punkte: Schrauben 4,5 × 70 (${K.bv[0].buchstabe})`]]))
    }],
    ['Bretter anbringen', (y, nr) => {
      const k = bild(o, exp, { nr, t: 'Drei Montagebretter', sub: 'Von außen. Höhen ab der Rohplatte bis zur Unterkante, zur Türkante bleiben 4 mm.', y, ansicht: ANSICHT.nord, f: [-(tuer + 120), 1420, -(l[1][0][0] - 330), 2330], w: 760, h: 860, x: 120, oben: 50 })
      grund(k); k.zeichne(latten, { farbe: LATTE }).zeichne(alle, { farbe: BRETT })
      for (const g of D.g) { const c = k.p([x, vorn, g.bei(vorn)]); kreis(o, c[0], c[1], 8, '#fff', '#23282c', 2) }
      k.hin([b[0], vorn, zu.h[2][0]], 90, 20, [`Klingel: ${ueber(zu.h[2][0])}`, '2 Bretter']).hin([b[0], vorn, lb.h[2][0]], 90, 20, [`Leuchte: ${ueber(lb.h[2][0])}`, '1 Brett']).hin([b[0] + 60, vorn, zo.h[2][1]], 130, -40, 'Oberkante schräg')
      k.label([tuer + 60, hf, 1500], 'Tür', { fett: true })
      return k.y1 + 40
    }],
    ['Schnitt', (y, nr) => {
      const g = L, h = lb.h, k = seitenschnitt(o, y, nr, exp, D, g, 'Von der Seite', 'Durch das Loch der Leuchte geschnitten, außen ist links.', { teile: [[g.ma, KLEBE]], brett: true })
      k.hin([x, vorn - 20, h[2][0] + 15], -10, 110, ['Montagebrett', '4,5 cm dick'], { chip: lb.b.buchstabe }).hin([x, vorn - 6, h[2][1] - 4], -20, -90, ['Regen läuft', 'nach vorn ab']).hin([x, hf + 12, h[2][0] + 30], 160, 150, ['3 cm Luft,', 'dahinter bleibt sie frei']).hin([x, hf - 30, h[2][1] + 40], 120, -50, 'Holzfaserplatte')
      return Math.max(k.y1, liste(o, k.x1 + 60, k.y0 + 20, 'Gut zu wissen', [['Vorderseite liegt bündig', 'mit der Fassade'], ['Kabel ist im 20er Loch', 'locker, nichts klemmt']])) + 40
    }],
    ['Kontrolle', (y, nr) => kontrolle(o, y, nr, 'Montagebretter', [['alle drei Bretter in der Waage, je vier Schrauben'], ['Schräge Oberkanten fallen nach vorn'], ['beide Kabel kommen in der Mitte heraus und sind eingepackt'], ['rechts neben den Brettern liegt je eine kurze Latte frei für die Fassade']])],
  ])
  return blatt(o, B.h, plan.step, B.tabs)
}

function innenBlatt(plan, exp) {
  const D = draussen(exp), o = [], { klingel: K, leuchte: L, x, tuer } = D, y0 = K.innen, zk = K.bei(y0), zl = L.bei(y0)
  const B = stapel(o, [
    ['Lage', (y, nr) => {
      const k = bild(o, exp, { nr, t: 'Zwei Kabel in der OSB', sub: 'Von innen im Windfang gesehen, die Haustür ist rechts. Höhen ab der Rohplatte in cm.', y, ansicht: ANSICHT.sued, f: [x - 620, ROH - 60, tuer + 420, 2620], w: 700, h: 1080, x: 160, oben: 40 })
      k.zeichne(wand(exp, 'PI'), { farbe: OSB, deck: 0.6 }).schnur([x - 620, y0, ROH], [tuer + 420, y0, ROH], { farbe: C.linie, w: 5, strich: '' })
      k.label([tuer + 210, y0, 1250], 'Haustür', { fett: true, g: 20 }).zeichne([K.mi, L.mi], { farbe: KLEBE })
      for (const z of [zk, zl]) { const c = k.p([x, y0, z]); kreis(o, c[0], c[1], 5, '#fff', '#23282c', 2) }
      k.mass([x, y0, 2380], [tuer, y0, 2380], cm(tuer - x), { ab: 0 }).mass([x - 200, y0, ROH], [x - 200, y0, zk], loch(zk), { ab: 0 }).mass([x - 420, y0, ROH], [x - 420, y0, zl], loch(zl), { ab: 0 })
      k.hin([x + 50, y0, zl], 60, 30, `Leuchte ${L.nr}`).hin([x + 50, y0, zk], 60, 30, `Klingel ${K.nr}`)
      return Math.max(k.y1, liste(o, k.x1 + 90, k.y0 + 40, 'So geht es', [['OSB rund um das Loch abfegen'], [`Manschette (${K.mi.buchstabe}) über das`, 'Kabel ziehen, andrücken'], ['Grundierung ist innen nicht nötig'], ['Kabel wieder aufrollen,', 'nichts abschneiden']])) + 40
    }],
    ['Schnitt', (y, nr) => {
      const k = seitenschnitt(o, y, nr, exp, D, L, 'Zwei Manschetten je Kabel', 'Von der Seite geschnitten, außen ist links.', { teile: [[L.ma, KLEBE], [L.mi, KLEBE]], brett: true, innen: true })
      k.hin([x, y0 - 1, zl + 45], 60, -120, ['innen: hält die', 'Raumluft drinnen'], { chip: L.mi.buchstabe }).hin([x, D.hf + 1, zl + 60], -60, -110, ['außen: hält den', 'Wind draußen'], { chip: L.ma.buchstabe }).hin([x, y0 + 7, zl - 110], 60, 60, 'OSB, luftdicht').label([x, (y0 + D.hf) / 2, zl - 90], 'Dämmung', { g: 18 })
      return k.y1 + 60
    }],
    ['Kontrolle', (y, nr) => kontrolle(o, y, nr, 'Abdichtung innen', [['beide Manschetten kleben rundum auf der OSB'], ['Hand davorhalten bei Wind: Es zieht nicht'], [`Kabel beschriftet: ${L.nr} Leuchte, ${K.nr} Klingel`]])],
  ])
  return blatt(o, B.h, plan.step, B.tabs)
}

function geraeteBlatt(plan, exp) {
  const D = draussen(exp), o = [], { klingel: K, leuchte: L, x, tuer, hf, vorn } = D
  const geraet = (k, g) => { k.zeichne([g.halter], { farbe: ['#c9cdd0', '#5d6469'] }).zeichne([g.gehaeuse], { farbe: GERAET }).zeichne([g.licht], { farbe: HELL }).zeichne([g.sensor], { farbe: ['#23282c', '#000'] }) }
  const B = stapel(o, [
    ['Übersicht', (y, nr) => {
      const k = bild(o, exp, { nr, t: 'Leuchte und Klingel neben der Haustür', sub: 'Von außen gesehen. Höhen ab der Rohplatte bis zur Kabelöffnung, in cm.', y, ansicht: ANSICHT.nord, f: [-(tuer + 420), 1380, -(x - 560), 2450], w: 820, h: 900, x: 130, oben: 40 })
      k.zeichne(fassade(exp, D, 'FSB'), { farbe: ['#efe2c8', '#cdb88f'] }).zeichne(D.g.flatMap((g) => g.bretter.map((q) => q.b)), { farbe: BRETT }); for (const g of D.g) geraet(k, g)
      k.schnur([tuer, vorn, 1380], [tuer, vorn, 2400], { farbe: C.linie, w: 4, strich: '' }).label([tuer + 210, vorn, 1700], 'Haustür', { fett: true, g: 20 })
      k.mass([tuer, vorn, 1470], [x, vorn, 1470], cm(tuer - x), { ab: 0 }).hin([x, vorn, L.bei(vorn)], 250, -60, `Leuchte, Kabel bei ${loch(L.bei(vorn))}`, { chip: L.gehaeuse.buchstabe }).hin([x, vorn, K.bei(vorn)], 250, 60, `Klingel, Kabel bei ${loch(K.bei(vorn))}`, { chip: K.gehaeuse.buchstabe })
      return k.y1 + 40
    }],
    ['Klemmen', (y, nr) => {
      titel(o, String(nr), M, y + 40, 'Welche Ader wohin', 'Anschließen darf nur der Elektrobetrieb, Sicherung aus und Spannung nachmessen.')
      const a = tabelle(o, 90, y + 110, `Leuchte, Kabel ${L.nr}, 230 Volt`, [['Ader', 190], ['Klemme', 200]], [['Braun', 'L, vom Schalter'], ['Blau', 'N'], ['Grüngelb', 'Erdungszeichen']]), b = tabelle(o, 700, y + 110, `Klingel, Kabel ${K.nr}, 12 Volt`, [['Klemme außen', 190], ['Klemme innen', 200]], [['1', '1'], ['7', '7'], ['b', 'b'], ['c', 'c']])
      return liste(o, 90, Math.max(a, b) + 40, 'Gut zu wissen', [['Die Farben der vier dünnen Adern sind frei wählbar, außen und innen muss dieselbe Farbe an derselben Klemme sitzen'], ['Halter und Schablone aus der Packung anhalten, die Schraubenlöcher können anders sitzen als gezeichnet'], [`Schrauben aus Edelstahl A2, 4,5 × 40 (${L.schrauben.buchstabe}), je Gerät zwei`]]) + 20
    }],
    ['Kontrolle', (y, nr) => kontrolle(o, y, nr, 'Geräte draußen', [['Leuchte: Silikon oben und an beiden Seiten, unten offen'], ['Bewegungsmelder reagiert auf den Weg, nicht auf die Straße'], ['Klingeln ist innen zu hören, Sprechen geht in beide Richtungen'], ['Elektrobetrieb hat gemessen und das Protokoll übergeben']])],
  ])
  return blatt(o, B.h, plan.step, B.tabs)
}

export const BLATT_DRAUSSEN = { 'DR.01': loecherBlatt, 'DR.02': brettBlatt, 'DR.03': innenBlatt, 'DR.04': geraeteBlatt }
