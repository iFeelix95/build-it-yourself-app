/**
 * Drehbuch der Ausbau-Module, die in einem Raum spielen (roofPlan.MODUL_SZENE). Kapitelfelder wie in dachRegie.js.
 * AB = Abwasser an der Wand zwischen Bad und Technik, TW = Trinkwasser (trinkwasserRegie.js), KW = Wasser an der Spüle (kuecheRegie.js), TE = Technikraum (technikRegie.js). Alle Punkte in Revit-mm, Lage und Längen aus den Bauteilen.
 */
import { deckeRegie } from './deckeRegie.js'
import { draussenRegie } from './draussenRegie.js'
import { terrasseRegie } from './terrasseRegie.js'
import { lukeRegie } from './lukeRegie.js'
import { zaehlerRegie } from './zaehlerRegie.js'
import { box } from './regieHilfe.js'
import { cm } from './stepPlan.js'
import { fussbodenRegie } from './fussbodenRegie.js'
import { kuecheRegie } from './kuecheRegie.js'
import { technikRegie } from './technikRegie.js'
import { trinkwasserRegie } from './trinkwasserRegie.js'
import { vorwandRegie } from './vorwandRegie.js'

const GK = 12.5 // Gipskarton auf beiden Seiten der Innenwand (gipskarton.js, noch keine Bauteile im Modell)
const LOCH_WC = 125, LOCH_WT = 70 // WC: die Muffe d 99 schwenkt mit dem Strang hinein und braucht dabei 12 mm Luft
/** Fertigfußboden über Unterkante Schwelle: Fußbodenaufbau aus dem Hauslayout, steht nicht im Export */
const FUSSBODEN = 175

/**
 * Namen der Abwasserteile in Drehbuch und Zeichnung: [Familientyp, Platz von unten gezählt, -1 = oberstes].
 * Die laufende Nummer aus Revit taugt dafür nicht: sie verschiebt sich, sobald im Modell ein Teil dazukommt.
 * N-… gibt es nur mit dem Ablauf aus dem Technikraum (Abzweig DN 70/50 im Strang).
 */
const TEIL = {
  ABF01: ['PP-SILENT-110-A50', 0], ABF02: ['PP-SILENT-50-ST', 0], ABF03: ['PP-SILENT-110-BA90', 0], ABF04: ['PP-SILENT-110-R75', 0],
  ABF05: ['GEB-WC-AS-90-315', 0], ABF06: ['PP-SILENT-90-B45', 1], ABF07: ['PP-SILENT-90-B45', 0], ABF08: ['PP-SILENT-90-A50', 0],
  ABF09: ['PP-SILENT-50-B87', 2], ABF10: ['PP-SILENT-50-B45', 1], ABF11: ['PP-SILENT-50-B87', 1], ABF12: ['PP-SILENT-50-B87', 0], ABF13: ['PP-SILENT-50-B45', 0],
  ABR01: ['PP-SILENT-110', 0], ABR02: ['PP-SILENT-75-M', -1], ABR03: ['PP-SILENT-90', 0],
  ABR04: ['PP-SILENT-50', 3], ABR05: ['PP-SILENT-50', 2], ABR06: ['PP-SILENT-50', 1], ABR07: ['PP-SILENT-50', 0],
  RSC01: ['RSC-75', 0], RSC02: ['RSC-75', -1], RSC03: ['RSC-90', 0], RSC04: ['RSC-50', 1], RSC05: ['RSC-50', 0], RSC06: ['RSC-50-G', 0],
  MSC01: ['MSC-41-520', 0], MSC02: ['MSC-41-950', 0], MSC03: ['MSC-41-520', -1],
  'N-MSC': ['MSC-41-520', 1], 'N-RSC': ['RSC-75', 1], 'N-ABF': ['PP-SILENT-75-A50', 0], 'N-STOPFEN': ['PP-SILENT-50-ST', 1], 'N-ABR': ['PP-SILENT-75-M', 0],
}
/** Findet ein Teil über TEIL; bei gleicher Höhe zählt das südlichere zuerst */
function sucher(teile) {
  const lage = (b) => b.familie.orte[0], je = {}
  for (const b of teile) (je[lage(b)[0]] = je[lage(b)[0]] || []).push(b)
  for (const l of Object.values(je)) l.sort((p, q) => { const dz = lage(p)[3] - lage(q)[3]; return Math.abs(dz) > 1 ? dz : lage(p)[2] - lage(q)[2] })
  return (id) => { const [typ, n] = TEIL[id] || []; return (je[typ] || []).at(n) }
}

/** Alles, was Drehbuch und Zeichnung des Abwassers brauchen; null, wenn der Export es noch nicht enthält */
export function abwasser(exp) {
  const teile = exp.bauteile.filter((b) => b.modul === 'AB' && b.familie && b.familie.orte), technik = teile.some((b) => b.familie.orte[0][0] === 'PP-SILENT-75-A50'), T = sucher(teile)
  const ort = (id) => T(id).familie.orte[0].slice(1, 4)
  const wand = (id) => exp.bauteile.filter((b) => b.modul === id && b.rolle === 'BP' && b.lage).map(box)
  const w = wand('W18'), q = wand('W16'), vent = exp.bauteile.find((b) => b.rolle === 'SLR' && b.familie && b.familie.orte), platte = (exp.decken || []).find((d) => d.art === 'bodenplatte')
  if (!w.length || !q.length || !vent || !platte || !['ABF05', 'ABR05', 'ABF09', 'ABF13', 'ABR07', 'RSC06', 'MSC03'].every(T)) return null
  const boden = platte.oberkante || 0, y0 = q[0].hi[1] + GK
  const mm = (id) => [ort(id)[0] + T(id).familie.orte[0][7] / 2, ort(id)[1], ort(id)[2] + T(id).familie.orte[0][9] / 2] // Mitte eines Rohrs durch die Wand
  const staender = exp.bauteile.filter((b) => b.modul === 'W18' && b.lage && b.bauteilart === 'Ständer').map((b) => ({ b, ...box(b) }))
  return {
    teile, T, ort, vent, technik, boden, ff: FUSSBODEN, staender,
    xB: w[0].lo[0] - GK, xT: w[0].hi[0] + GK, // Oberfläche der Wand im Bad und in der Technik
    y0, y1: Math.max(...w.map((b) => b.hi[1])), // fertige Querwand (hier wird angelegt) und Nordende
    strang: ort('ABF03'), wc: ort('ABF05'), wt: ort('ABF09'), lochWc: ort('ABF05'), lochWt: mm('ABR05'),
    /** Maß in cm ab der fertigen Querwand bzw. über der Rohplatte */
    ab: (y) => cm(y - y0), ueber: (z) => cm(z - boden),
  }
}

/** Kreis auf einer Wandfläche (x fest) aus kurzen Strichen: angezeichnetes Bohrloch */
const loch = (x, [, y, z], d, ab, n = 28) => Array.from({ length: n }, (_, i) => {
  const p = (j) => { const w = (j / n) * 2 * Math.PI; return [x, y + Math.cos(w) * d / 2, z + Math.sin(w) * d / 2] }
  return { a: p(i), b: p(i + 1), breit: 5, rund: true, ab }
})
const strich = (a, b, ab = 0) => ({ a, b, breit: 5, rund: true, ab })
/** Bleistiftstriche auf dem Gipskarton über den Ständern */
const staenderStriche = (a, x, z0, z1, ab = 0) => a.staender.map((q) => (q.lo[1] + q.hi[1]) / 2).filter((y) => y > a.y0 + 40 && y < a.y1 - 80).map((y) => ({ ...strich([x, y, z0], [x, y, z1], ab), breit: 3 }))
const WAND = ['W18'] // steht immer; alle anderen Wände bleiben nur weg, wenn sie zwischen Kamera und Arbeit stehen (roofScene.imWeg)

function kameras(a) {
  const m = (a.y0 + a.y1) / 2
  return {
    haus: { pos: [a.xT + 4200, a.y1 + 7600, 8600], ziel: [a.xB + 100, a.y0 + 900, 700] },
    technik: { pos: [a.xT + 3300, a.y1 - 250, 2150], ziel: [a.xT, m - 420, 1050] },
    bad: { pos: [a.xB - 3300, a.y1 - 150, 2050], ziel: [a.xB, m - 150, 760] },
    /** Nahaufnahme um einen Punkt von der Technikseite */
    nah: ([x, y, z], r = 900, dy = 0.75, dz = 0.55) => ({ pos: [x + r, y + r * dy, z + r * dz], ziel: [x, y, z] }),
    nahBad: ([x, y, z], r = 900, dy = 0.6, dz = 0.5) => ({ pos: [x - r, y + r * dy, z + r * dz], ziel: [x, y, z] }),
  }
}

/* ── AB.01 Anzeichnen, Löcher (die Geberit-Elemente kommen erst nach den Rohren, sonst sind die Schellen verdeckt) ── */
function anzeichnen(a) {
  const K = kameras(a), { xB, xT, y0, y1, boden, ff, lochWc: wc, lochWt: wt } = a, m = ff + 1000, wtA = a.wt[1], xb = xB - 3, xt = xT + 3
  const neben = a.staender.map((q) => q.lo[1] - (wt[1] + 35)).filter((d) => d > -30).sort((p, q) => p - q)[0]
  const meter = (ab = 0) => [strich([xb, y0, m], [xb, y1, m], ab), strich([xt, y0, m], [xt, y1, m], ab)]
  const achsen = (ab = 0) => [wc[1], wtA].map((y, i) => strich([xb, y, boden], [xb, y, 1500], ab + i * 1.2))
  return [
    {
      titel: 'Hier arbeitet ihr', dauer: 5.5, kamera: K.haus,
      text: 'Das Haus ist dicht, alle Wände sind gedämmt und mit Gipskarton geschlossen. Es geht um die Wand zwischen Bad und Technik. Dach und Decke lassen wir im Bild weg, damit ihr hineinseht.',
      fahnen: [{ an: [a.xB - 1100, (y0 + y1) / 2, 2300], text: 'Bad', dx: 90, dy: -170 }, { an: [a.xT + 850, (y0 + y1) / 2, 2300], text: 'Technik', dx: -110, dy: -120 }, { an: [(xB + xT) / 2, (y0 + y1) / 2, 2750], text: 'diese Wand', dx: 0, dy: -110, ab: 1 }],
    },
    {
      titel: 'Was ihr vorhabt', dauer: 5, kamera: K.bad, schnitt: WAND,
      text: 'Ihr zeichnet an und bohrt zwei Löcher durch die Wand. Die Rohre kommen vor die fertige Wand, deshalb ist der Gipskarton schon dran. Die Elemente für WC und Waschtisch stellt ihr erst nach den Rohren auf, sonst kommt ihr nicht mehr an die Schellen.',
      fahnen: [{ an: [xb, wc[1], 900], text: 'hier das WC', dx: 60, dy: -90 }, { an: [xb, wtA, 1000], text: 'hier der Waschtisch', dx: -40, dy: -110 }],
      personen: [{ nr: 1, pos: [xB - 900, wc[1] - 350, boden], blick: [xB, wc[1]] }, { nr: 2, pos: [xB - 900, y1 - 500, boden], blick: [xB, wtA] }],
    },
    {
      titel: 'Meterriss auf beide Wandseiten', dauer: 8, kamera: K.bad, schnitt: WAND,
      text: `Mit dem Rotationslaser einen Strich ${a.ueber(m)} cm über der Rohplatte ziehen, auf beiden Seiten der Wand. Er liegt genau 1 m über dem fertigen Fußboden. Ab jetzt messt ihr jede Höhe von diesem Strich.`,
      schnur: [...meter(0.8), strich([xb, y0, ff], [xb, y1, ff], 3.4)],
      masse: [{ a: [xb, wtA + 420, boden], b: [xb, wtA + 420, m], text: `${a.ueber(m)} cm`, dx: 46, ab: 1.6 }, { a: [xb, wc[1], ff], b: [xb, wc[1], m], text: '100 cm', dx: 42, ab: 4 }],
      fahnen: [{ an: [xb, y0 + 500, m], text: 'Meterriss', dx: 20, dy: -80, ab: 1.2 }, { an: [xb, wtA - 380, ff], text: `fertiger Fußboden, ${a.ueber(ff)} cm über der Rohplatte`, dx: 0, dy: 80, ab: 3.8 }],
    },
    {
      titel: 'Ständer und zwei Achsen anzeichnen', dauer: 8, kamera: K.bad, schnitt: WAND,
      text: `Zuerst die Ständer hinter dem Gipskarton orten und anzeichnen, auf beiden Seiten. Dann von der fertigen Querwand aus messen: Mitte WC bei ${a.ab(wc[1])} cm, Mitte Waschtisch bei ${a.ab(wtA)} cm. Beide Achsen lotrecht anzeichnen.`,
      schnur: [...meter(), ...staenderStriche(a, xb, 1500, 1700, 0.3), ...achsen(1.2)],
      masse: [{ a: [xb, y0, 620], b: [xb, wc[1], 620], text: `${a.ab(wc[1])} cm`, dy: 20, ab: 1 }, { a: [xb, y0, 1420], b: [xb, wtA, 1420], text: `${a.ab(wtA)} cm`, dy: -20, ab: 2.2 }],
      fahnen: [{ an: [xb, y0, 1420], text: 'hier anlegen: fertige Querwand', dx: 60, dy: -80, ab: 1 }],
    },
    {
      titel: 'Löcher anzeichnen und bohren', dauer: 11, kamera: { pos: [xT + 1900, wt[1] + 900, 1150], ziel: [xT, (wc[1] + wt[1]) / 2 - 180, 480] }, schnitt: WAND,
      text: `Für das WC ein Loch von ${LOCH_WC} mm, für den Waschtisch eins von ${LOCH_WT} mm. Beide gehen durch den Gipskarton auf beiden Seiten und zwischen den Ständern hindurch, das kleine ${Math.round(neben / 10)} cm neben dem nächsten.`,
      schnur: [...loch(xt, wc, LOCH_WC, 1), ...loch(xt, wt, LOCH_WT, 4), ...staenderStriche(a, xt, boden + 60, 1000)], bohren: [7, 8.4],
      masse: [
        { a: [xt, y0, wc[2]], b: [xt, wc[1], wc[2]], text: `${a.ab(wc[1])} cm`, dy: 20, ab: 1.4 }, { a: [xt, wc[1], boden], b: [xt, wc[1], wc[2]], text: `${a.ueber(wc[2])} cm`, dx: -44, ab: 2.2 },
        { a: [xt, y0, wt[2] + 120], b: [xt, wt[1], wt[2] + 120], text: `${a.ab(wt[1])} cm`, dy: -20, ab: 4.4 }, { a: [xt, wt[1], boden], b: [xt, wt[1], wt[2]], text: `${a.ueber(wt[2])} cm`, dx: 46, ab: 5.2 },
      ],
      fahnen: [{ an: [xt, wc[1] - 57, wc[2] + 10], text: `Loch ${LOCH_WC} mm, WC`, dx: -170, dy: -60, ab: 1.4 }, { an: [xt, wt[1] + 35, wt[2]], text: `Loch ${LOCH_WT} mm, Waschtisch`, dx: 150, dy: -60, ab: 4.4 }],
    },
    {
      titel: 'Kontrolle', dauer: 5, kamera: K.technik, schnitt: WAND,
      text: 'Meterriss auf beiden Seiten gleich hoch, beide Achsen im Lot, beide Löcher frei von Ständern. In den Löchern darf die Dämmung nicht herausfallen, sonst zurückstopfen.',
      schnur: meter(),
      fahnen: [{ an: [xt, wc[1], wc[2]], text: 'WC', dx: 70, dy: 60 }, { an: [xt, wt[1], wt[2]], text: 'Waschtisch', dx: -90, dy: -60 }],
    },
  ]
}

/* ── AB.02 Strang und WC ── */
const DREH = -0.14 // rad: so weit steht die Leitung beim Zusammenstecken von der Wand ab (8°)
const gedreht = ([x, y, z]) => [x * Math.cos(DREH) - y * Math.sin(DREH), x * Math.sin(DREH) + y * Math.cos(DREH), z]

function strangUndWc(a) {
  const K = kameras(a), { T, ort, strang: s, xT, xB, boden, ff, wc } = a, nr = (id) => T(id).buchstabe, L = (id) => cm(T(id).laenge)
  const N = a.technik, angel = [s[0], s[1], 0], kDreh = N ? 9 : 8, kRohr = kDreh - 3, zahl = N ? 'Vier' : 'Drei'
  // Leitung zum WC: hängt gedreht am Strang und schwenkt in Kapitel kDreh mit ihm in das Wandloch
  const mit = (id, start, von, dauer = 1.1) => ({ b: T(id), start, dauer, von, angel, winkel0: DREH, stationen: [{ start, dauer, lage: [0, 0, 0], winkel: DREH }, { kapitel: kDreh, start: 1, dauer: 2.6, lage: [0, 0, 0], winkel: 0 }] })
  const rohr = ort('ABR02'), hoch = 140, vent = a.vent, zu = (z) => [s[0], s[1], z], st = ort('ABF02'), zw = ort('ABF08'), schiene = ['MSC01', 'MSC02', 'MSC03'].map((id) => ort(id)), nz = N ? ort('N-ABF')[2] : 0, schelle = ['RSC01', 'RSC02', 'RSC03'].map((id) => ort(id))
  const technik = { ...K.technik }, leitung = { pos: [xT + 1500, wc[1] + 750, 1050], ziel: [xT + 60, (s[1] + wc[1]) / 2 + 60, 400] }
  return [
    {
      titel: 'Überblick', dauer: 5.5, kamera: technik, schnitt: WAND,
      text: 'In der Technik steht ein einziger Strang: unten in der Muffe der Bodenplatte, oben am Entlüftungsrohr in der Decke. An ihn kommen Dusche, WC und Waschtisch.',
      // Entlüftungsrohr aus der Decke: wird später hochgeschoben, damit das Rohr darunter hineinpasst
      bewegungen: [{ b: vent, start: 0, dauer: 0.05, von: [0, 0, 0], stationen: [{ start: 0, dauer: 0.05, lage: [0, 0, 0] }, { kapitel: kRohr, start: N ? 0.6 : 3, dauer: 1.2, lage: [0, 0, hoch] }, { kapitel: kRohr, start: 8.4, dauer: 1.2, lage: [0, 0, 0] }] }],
      grau: [vent],
      fahnen: [{ an: zu(boden + 5), text: 'Muffe DN 100 in der Bodenplatte', dx: -120, dy: 50 }, { an: zu(rohr[2] + 40), text: 'Entlüftung DN 70', chip: vent.buchstabe, dx: -120, dy: 40 }, { an: [xT, wc[1], wc[2]], text: 'Loch für das WC', dx: 110, dy: -40 }],
      schnur: loch(xT + 3, wc, LOCH_WC, 0),
      personen: [{ nr: 1, pos: [xT + 750, s[1] + 2300, boden], blick: [xT, s[1]] }],
    },
    {
      titel: `${zahl} Schienen anschrauben`, dauer: 9, schnitt: WAND, grau: [vent], kamera: { pos: [xT + 3500, s[1] + 2500, 2000], ziel: [xT, s[1] + 330, 1050] },
      text: `Hinter den Rohren steht hier kein Ständer. Darum ${zahl.toLowerCase()} Montageschienen (${nr('MSC01')}) waagerecht durch den Gipskarton in je zwei Ständer schrauben. ${N ? `Auf ${a.ueber(schiene[0][2])}, ${a.ueber(schiene[1][2])}, ${a.ueber(ort('N-MSC')[2])} und ${a.ueber(schiene[2][2])} cm Höhe über der Rohplatte.` : 'Alle drei schneidet ihr aus einer Stange von 2 m.'}`,
      schnur: [...staenderStriche(a, xT + 3, boden + 60, 1000), ...staenderStriche(a, xT + 3, 2250, 2500)],
      bewegungen: ['MSC01', 'MSC02', ...(N ? ['N-MSC'] : []), 'MSC03'].map((id, i) => ({ b: T(id), start: 0.6 + i * 1.6, dauer: 1.1, von: [380, 0, 0] })),
      masse: [{ a: [xT + 25, s[1] + 1150, boden], b: [xT + 25, s[1] + 1150, schiene[1][2]], text: `${a.ueber(schiene[1][2])} cm`, dx: 48, ab: 3.4 }, { a: [xT + 25, s[1] + 420, boden], b: [xT + 25, s[1] + 420, schiene[0][2]], text: `${a.ueber(schiene[0][2])} cm`, dx: -40, ab: 1.8 }, { a: [xT + 25, a.y0 + 60, boden], b: [xT + 25, a.y0 + 60, schiene[2][2]], text: `${a.ueber(schiene[2][2])} cm`, dx: -48, ab: 5 }],
      fahnen: [{ an: [xT + 21, s[1] + 700, schiene[1][2]], text: `Schiene ${L('MSC02')} cm`, chip: nr('MSC02'), dx: 70, dy: -70, ab: 3 }, { an: [xT + 21, s[1] + 200, schiene[2][2]], text: `Schiene ${L('MSC03')} cm`, chip: nr('MSC03'), dx: 110, dy: -30, ab: 4.8 }],
    },
    {
      titel: 'Zuerst die Schellen, noch offen', dauer: 8, schnitt: WAND, grau: [vent], kamera: { pos: [xT + 1500, s[1] + 1250, 1150], ziel: [xT + 50, s[1] + 170, 470] },
      text: `Jetzt die Unterteile der Rohrschellen auf die Schienen schrauben: ${N ? 'drei' : 'zwei'} für den Strang (${nr('RSC01')}), eine für die Leitung zum WC (${nr('RSC03')}). Die Deckel legt ihr zur Seite. Später wird jedes Rohr nur noch hineingelegt.`,
      bewegungen: ['RSC01', 'RSC03', ...(N ? ['N-RSC'] : []), 'RSC02'].map((id, i) => ({ b: T(id), teil: 'unten', start: 0.6 + i * 1.5, dauer: 1.1, von: [220, 0, 0] })),
      fahnen: [{ an: [s[0], s[1], schelle[0][2]], text: N ? 'Schelle DN 70, eine darüber, eine ganz oben' : 'Schelle DN 70, die zweite sitzt oben', chip: nr('RSC01'), dx: -20, dy: -120, ab: 1.6 }, { an: [s[0], schelle[2][1], schelle[2][2]], text: 'Schelle DN 90', chip: nr('RSC03'), dx: 130, dy: 70, ab: 3.1 }],
      masse: [{ a: [xT + 25, a.y0, schelle[2][2] - 90], b: [xT + 25, schelle[2][1], schelle[2][2] - 90], text: `${a.ab(schelle[2][1])} cm`, dy: 22, ab: 3.4 }],
    },
    {
      titel: 'Abzweig für die Dusche in die Bodenmuffe', dauer: 7.5, schnitt: WAND, grau: [vent], kamera: { pos: [xT + 900, s[1] + 1050, 720], ziel: [s[0] - 20, s[1] + 40, 120] },
      text: `Den Abzweig (${nr('ABF01')}) in die Muffe der Bodenplatte stecken. Von vorn ansetzen, die untere Schiene sitzt schon. Der seitliche Anschluss zeigt schräg zur Wand, dort kommt später die Dusche an. Bis dahin bleibt er mit dem Stopfen (${nr('ABF02')}) zu.`,
      bewegungen: [{ b: T('ABF01'), start: 0.6, dauer: 1.2, von: [360, 0, 110], stationen: [{ start: 0.6, dauer: 1.2, lage: [0, 0, 110] }, { start: 1.9, dauer: 0.7, lage: [0, 0, 0] }] }, { b: T('ABF02'), start: 3.2, dauer: 1.2, von: [-110, 110, 0] }],
      fahnen: [{ an: zu(80), text: 'Abzweig DN 100/50', chip: nr('ABF01'), dx: 120, dy: -70, ab: 2.4 }, { an: [st[0] - 32, st[1] + 32, st[2]], text: 'Stopfen, bis die Dusche kommt', chip: nr('ABF02'), dx: 70, dy: 70, ab: 4.4 }],
    },
    {
      titel: 'Jede Steckverbindung gleich', dauer: 9, schnitt: WAND, grau: [vent], kamera: { pos: [xT + 950, s[1] + 1050, 900], ziel: [s[0], s[1] + 40, 300] },
      text: `Rohr DN 100 (${nr('ABR01')}) auf ${L('ABR01')} cm plus Muffe ablängen, entgraten, trocken stecken und anzeichnen. Dann Gleitmittel auf das Ende und bis zum Strich hinein. Darauf der Bogenabzweig (${nr('ABF03')}), sein Anschluss zeigt zum WC.`,
      bewegungen: [{ b: T('ABR01'), start: 0.6, dauer: 1.8, von: [0, 0, 420] }, mit('ABF03', 3.6, [0, 0, 380], 1.6)],
      fahnen: [{ an: zu(190), text: `Rohr ${L('ABR01')} cm`, chip: nr('ABR01'), dx: -110, dy: 40, ab: 2.4 }, { an: [s[0] + 20, s[1] + 90, s[2]], text: 'zum WC, noch weggedreht', chip: nr('ABF03'), dx: 30, dy: -110, ab: 5.2 }],
    },
    ...(N ? [{
      titel: 'Unteres Rohr und Abzweig für den Technikraum', dauer: 12, schnitt: WAND, grau: [vent], kamera: { pos: [xT + 1900, s[1] + 1700, 1450], ziel: [s[0], s[1] + 120, 830] },
      text: `Reduktion (${nr('ABF04')}) aufstecken. Rohr DN 70 (${nr('N-ABR')}, ${L('N-ABR')} cm) von vorn in die offenen Schellen legen und hineinschieben. Darauf der Abzweig DN 70/50 (${nr('N-ABF')}), sein Anschluss zeigt nach Norden, weg von der Querwand. Hier kommt später die Waschmaschine an. Bis dahin Stopfen (${nr('N-STOPFEN')}) hinein.`,
      bewegungen: [{ b: T('ABF04'), start: 0.5, dauer: 1.2, von: [0, 0, 300] }, { b: T('N-ABR'), start: 2.4, dauer: 1.5, von: [500, 0, 75], stationen: [{ start: 2.4, dauer: 1.5, lage: [0, 0, 75] }, { start: 4.2, dauer: 0.9, lage: [0, 0, 0] }] },
        { b: T('N-ABF'), start: 5.8, dauer: 1.4, von: [0, 0, 380] }, { b: T('N-STOPFEN'), start: 8, dauer: 1.2, von: [0, 220, 0] }],
      masse: [{ a: [s[0], s[1] + 420, boden], b: [s[0], s[1] + 420, nz], text: `${a.ueber(nz)} cm`, dx: 50, ab: 7.4 }],
      fahnen: [{ an: zu(s[2] + 90), text: 'Reduktion DN 100/70', chip: nr('ABF04'), dx: -120, dy: 40, ab: 1.6 }, { an: zu(760), text: `Rohr ${L('N-ABR')} cm`, chip: nr('N-ABR'), dx: -130, dy: 0, ab: 4.4 }, { an: [s[0], s[1] + 70, nz], text: 'Stopfen, bis der Technikraum dran ist', chip: nr('N-STOPFEN'), dx: 90, dy: -90, ab: 9 }],
    }] : []),
    {
      titel: 'Rohr bis zur Entlüftung', dauer: 11, schnitt: WAND, grau: [], kamera: { pos: [xT + 3300, s[1] + 2500, 1900], ziel: [s[0], s[1] + 150, 1400] },
      text: `${N ? '' : `Reduktion (${nr('ABF04')}) aufstecken. `}Das Entlüftungsrohr ${cm(hoch)} cm nach oben schieben, der Schlauch im Dachraum gibt nach. Rohr DN 70 (${nr('ABR02')}, ${L('ABR02')} cm) von vorn ${N ? 'in die obere offene Schelle legen und in den Abzweig' : 'in die offenen Schellen legen und'} einstecken, dann das Entlüftungsrohr in seine Muffe herunterziehen.`,
      bewegungen: [...(N ? [] : [{ b: T('ABF04'), start: 0.5, dauer: 1.3, von: [0, 0, 300] }]),
        { b: T('ABR02'), start: 4.6, dauer: 1.8, von: [650, 0, 75], stationen: [{ start: 4.6, dauer: 1.8, lage: [0, 0, 75] }, { start: 6.8, dauer: 1.1, lage: [0, 0, 0] }] }],
      fahnen: [...(N ? [] : [{ an: zu(s[2] + 90), text: 'Reduktion DN 100/70', chip: nr('ABF04'), dx: 120, dy: 30, ab: 1.8 }]), { an: zu(2640), text: 'erst hochschieben, dann herunterziehen', chip: vent.buchstabe, dx: 110, dy: 40, ab: N ? 1 : 3 }, { an: zu(N ? 1700 : 1500), text: `Rohr ${L('ABR02')} cm`, chip: nr('ABR02'), dx: 120, dy: 0, ab: 6.6 }],
      personen: [{ nr: 1, pos: [xT + 500, s[1] + 1500, boden], blick: [s[0], s[1]] }],
    },
    {
      titel: 'Deckel auf die Schellen, noch locker', dauer: 6, schnitt: WAND, kamera: K.nah([s[0], s[1], schelle[0][2]], 760, 0.9, 0.5),
      text: `Das Rohr liegt jetzt in den offenen Schellen. Deckel aufsetzen, die Schrauben nur anlegen. Der Strang muss sich gleich noch drehen lassen.`,
      bewegungen: ['RSC01', ...(N ? ['N-RSC'] : []), 'RSC02'].map((id, i) => ({ b: T(id), teil: 'deckel', start: 0.6 + i * 1.4, dauer: 1.2, von: [180, 0, 0] })),
      fahnen: [{ an: [s[0] + 42, s[1], schelle[0][2]], text: 'Deckel mit zwei Schrauben', chip: nr('RSC01'), dx: 100, dy: -90, ab: 1.8 }],
    },
    {
      titel: 'Leitung zum WC zusammenstecken', dauer: 10, schnitt: WAND, kamera: leitung,
      text: `Der Reihe nach vom Strang weg: Rohr DN 90 (${nr('ABR03')}, ${L('ABR03')} cm), Abzweig für den Waschtisch (${nr('ABF08')}) mit dem Anschluss schräg nach oben, dann die zwei Bögen 45° (${nr('ABF06')}), vorher zusammengesteckt.`,
      bewegungen: [mit('ABR03', 0.6, gedreht([0, 330, 5]), 1.5), mit('ABF08', 2.8, gedreht([0, 330, 5]), 1.5), mit('ABF07', 5.2, gedreht([0, 330, 0]), 1.6), mit('ABF06', 5.2, gedreht([0, 330, 0]), 1.6)],
      fahnen: [{ an: [s[0] + 30, s[1] + 210, s[2] - 45], text: `Rohr ${L('ABR03')} cm`, chip: nr('ABR03'), dx: 20, dy: 90, ab: 2.1 }, { an: [zw[0] + 60, zw[1] + 80, zw[2] + 90], text: 'Anschluss für den Waschtisch, zeigt nach oben', chip: nr('ABF08'), dx: 40, dy: -130, ab: 4.3 }, { an: [wc[0] + 420, wc[1] - 40, wc[2]], text: 'zwei Bögen 45°', chip: nr('ABF06'), dx: 130, dy: 60, ab: 6.8 }],
    },
    {
      titel: 'In das Wandloch und in die Schelle drehen', dauer: 8, schnitt: WAND, kamera: leitung,
      text: `Jetzt den Strang mit der ganzen Leitung ein kleines Stück zur Wand drehen.${N ? ' Den Abzweig darüber festhalten, er zeigt weiter genau nach Norden.' : ''} Die Muffe des letzten Bogens verschwindet dabei im Loch, und das Rohr legt sich in die offene Schelle. Deckel darauf, alle Schellen festziehen.`,
      bewegungen: [{ b: T('RSC03'), teil: 'deckel', start: 4.4, dauer: 1.2, von: [180, 0, 0] }],
      schnur: loch(xT + 3, wc, LOCH_WC, 0),
      fahnen: [{ an: [xT + 3, wc[1] + 57, wc[2]], text: 'Muffe sitzt mittig im Loch', dx: -30, dy: -100, ab: 3.8 }, { an: [s[0] + 45, schelle[2][1], schelle[2][2]], text: 'hält die Leitung hinter den Bögen', chip: nr('RSC03'), dx: 40, dy: 120, ab: 5.8 }],
    },
    {
      titel: 'Anschlussstück von der Badseite', dauer: 7, schnitt: WAND, kamera: { pos: [xB - 1150, wc[1] + 700, 850], ziel: [xB - 60, wc[1], wc[2] - 60] },
      text: `Das gerade Anschlussstück (${nr('ABF05')}, ${L('ABF05')} cm) vom Bad durch das Loch in die Muffe schieben. Es bleibt vorerst lose, das WC-Element klemmt es später fest. Den Schutzdeckel bis zur Montage des WC darauf lassen.`,
      bewegungen: [{ b: T('ABF05'), start: 0.8, dauer: 2.6, von: [-520, 0, 0] }],
      schnur: loch(xB - 3, wc, LOCH_WC, 0),
      masse: [{ a: [wc[0], wc[1], boden], b: [wc[0], wc[1], wc[2]], text: `${a.ueber(wc[2])} cm`, dx: 46, ab: 4 }],
      fahnen: [{ an: [wc[0] + 20, wc[1] - 45, wc[2]], text: 'Anschlussstück DN 90', chip: nr('ABF05'), dx: 90, dy: -90, ab: 3.4 }],
    },
    {
      titel: 'Kontrolle', dauer: 6, schnitt: WAND, kamera: technik,
      text: 'Der Strang steht im Lot, die Schellen sind fest, jede Muffe sitzt am Strich. Die Leitung vom WC fällt mit 1,5 % zum Strang, das sind 1,5 cm auf einen Meter.',
      fahnen: [{ an: [s[0], s[1] + 230, s[2]], text: '1,5 % Gefälle zum Strang', dx: 120, dy: 60 }, { an: zu(1600), text: 'im Lot', dx: -110, dy: 0 }, { an: [zw[0], zw[1] + 90, zw[2] + 95], text: 'bleibt offen für den Waschtisch', dx: 140, dy: -90 }],
    },
  ]
}

/* ── AB.03 Waschtisch ── */
function waschtisch(a) {
  const K = kameras(a), { T, ort, xT, xB, boden, wt } = a, nr = (id) => T(id).buchstabe, L = (id) => cm(T(id).laenge)
  const oben = ort('ABF13'), innen = ort('ABF12'), ecke = ort('ABF11'), lang = ort('ABR04'), sch = ['RSC04', 'RSC05', 'RSC06'].map((id) => ort(id)), hoehe = a.lochWt
  const weg = (id, start, von, dauer = 1.2) => ({ b: T(id), start, dauer, von })
  const bad = { pos: [xB - 950, ecke[1] + 700, 980], ziel: [xB - 20, ecke[1] + 60, 540] }
  return [
    {
      titel: 'Überblick', dauer: 5.5, schnitt: WAND, kamera: K.technik,
      text: 'Die Leitung vom Waschtisch läuft im Bad an der Wand entlang, geht durch das kleine Loch in die Technik und dort in den schrägen Anschluss über dem WC-Rohr. Zuerst setzt ihr drei Schellen, dann steckt ihr die Rohre vom Abzweig aus rückwärts.',
      schnur: loch(xT + 3, hoehe, LOCH_WT, 0),
      fahnen: [{ an: [oben[0], oben[1] - 70, oben[2] - 75], text: 'hier geht es los', dx: -30, dy: 80 }, { an: [xT + 3, hoehe[1], hoehe[2]], text: `Loch ${LOCH_WT} mm`, dx: 40, dy: -110 }],
    },
    {
      titel: 'Schelle in der Technik, noch offen', dauer: 5.5, schnitt: WAND, kamera: K.nah([sch[2][0] - 60, sch[2][1] - 60, sch[2][2]], 950, 0.85, 0.6),
      text: `Das Unterteil einer Schelle DN 50 (${nr('RSC06')}) auf das Ende der langen Schiene schrauben, ${a.ab(sch[2][1])} cm ab der Querwand. Sie hält später das Rohr direkt neben dem Bogen.`,
      bewegungen: [{ b: T('RSC06'), teil: 'unten', start: 0.8, dauer: 1.3, von: [220, 0, 0] }],
      fahnen: [{ an: sch[2], text: 'offen lassen', chip: nr('RSC06'), dx: 90, dy: -90, ab: 2.2 }],
    },
    {
      titel: 'Zwei Schellen im Bad, noch offen', dauer: 7.5, schnitt: WAND, kamera: { pos: [xB - 2000, lang[1] + 650, 1300], ziel: [xB - 20, lang[1] - 320, 540] },
      text: `Im Bad sitzen beide Schellen (${nr('RSC04')}) direkt in einem Ständer: ${a.ab(sch[0][1])} und ${a.ab(sch[1][1])} cm ab der Querwand. Die eine hält das Rohr am Waschtisch, die andere vor dem Bogen am Loch. Der größte Abstand für DN 50 ist 75 cm.`,
      schnur: [...staenderStriche(a, xB - 3, a.boden + 60, 1000), ...loch(xB - 3, hoehe, LOCH_WT, 0)],
      bewegungen: ['RSC04', 'RSC05'].map((id, i) => ({ b: T(id), teil: 'unten', start: 0.8 + i * 1.6, dauer: 1.3, von: [-240, 0, 0] })),
      masse: [{ a: [xB - 60, sch[1][1], sch[0][2] + 110], b: [xB - 60, sch[0][1], sch[0][2] + 110], text: `${cm(sch[0][1] - sch[1][1])} cm`, dy: -20, ab: 4 }],
    },
    {
      titel: 'Vom Abzweig nach oben', dauer: 11.5, schnitt: WAND, kamera: { pos: [xT + 1150, oben[1] + 950, 1050], ziel: [oben[0] - 30, oben[1] + 90, 540] },
      text: `Kurzes Rohr DN 50 (${nr('ABR07')}, ${L('ABR07')} cm) in den Abzweig, darauf der Bogen 45° (${nr('ABF13')}), dann das Rohr zum Loch (${L('ABR06')} cm) in die offene Schelle legen und einstecken. Deckel zu.`,
      bewegungen: [weg('ABR07', 0.6, [0, 190, 190]), weg('ABF13', 2.6, [0, 190, 190]), { b: T('ABR06'), start: 4.6, dauer: 1.3, von: [260, 75, 1], stationen: [{ start: 4.6, dauer: 1.3, lage: [0, 75, 1] }, { start: 6.1, dauer: 1, lage: [0, 0, 0] }] }, { b: T('RSC06'), teil: 'deckel', start: 8, dauer: 1.2, von: [180, 0, 0] }],
      fahnen: [{ an: [oben[0], oben[1] - 70, oben[2] - 70], text: `Rohr ${L('ABR07')} cm`, chip: nr('ABR07'), dx: -130, dy: 10, ab: 1.8 }, { an: oben, text: 'Bogen 45°', chip: nr('ABF13'), dx: -70, dy: -110, ab: 3.8 }, { an: [oben[0], (oben[1] + innen[1]) / 2 + 20, oben[2] + 5], text: `Rohr ${L('ABR06')} cm`, chip: nr('ABR06'), dx: 80, dy: -100, ab: 6 }],
    },
    {
      titel: 'Bogen vor das Loch', dauer: 5.5, schnitt: WAND, kamera: K.nah([innen[0], innen[1] - 40, innen[2]], 700, 0.95, 0.6),
      text: `Bogen 87,5° (${nr('ABF12')}) aufstecken und so drehen, dass seine Muffe waagerecht und mittig vor dem Loch sitzt.`,
      bewegungen: [weg('ABF12', 0.8, [0, 260, 0], 1.6)], schnur: loch(xT + 3, hoehe, LOCH_WT, 0),
      fahnen: [{ an: [innen[0], innen[1], innen[2] + 25], text: 'Bogen 87,5°', chip: nr('ABF12'), dx: 80, dy: -90, ab: 2.4 }],
    },
    {
      titel: 'Vom Bad durch die Wand', dauer: 8.5, schnitt: WAND, kamera: bad, schnur: loch(xB - 3, hoehe, LOCH_WT, 0),
      text: `Rohr (${nr('ABR05')}, ${L('ABR05')} cm) durch das Loch in den Bogen schieben. Danach den zweiten Bogen 87,5° (${nr('ABF11')}) in seine Muffe, die Öffnung zeigt zum Waschtisch.`,
      bewegungen: [weg('ABR05', 0.8, [-420, 0, 6], 2), weg('ABF11', 4, [-300, 0, 0], 1.6)],
      fahnen: [{ an: [xB - 20, hoehe[1], hoehe[2] + 25], text: `Rohr ${L('ABR05')} cm`, chip: nr('ABR05'), dx: 120, dy: -80, ab: 2.8 }, { an: ecke, text: 'Bogen 87,5°', chip: nr('ABF11'), dx: 40, dy: 100, ab: 5.6 }],
    },
    {
      titel: 'Rohr in die Schellen legen', dauer: 10, schnitt: WAND, kamera: { pos: [xB - 1700, lang[1] + 500, 1300], ziel: [xB - 20, lang[1] - 300, 540] },
      text: `Rohr (${nr('ABR04')}, ${L('ABR04')} cm) in beide offenen Schellen legen, in den Bogen schieben, Deckel aufsetzen und festziehen. Zum Waschtisch hin steigt das Rohr mit 1,5 %, also ${Math.round(T('ABR04').laenge * 0.015)} mm.`,
      bewegungen: [{ b: T('ABR04'), start: 0.6, dauer: 1.6, von: [-300, 75, 1], stationen: [{ start: 0.6, dauer: 1.6, lage: [0, 75, 1] }, { start: 2.4, dauer: 1, lage: [0, 0, 0] }] }, ...['RSC04', 'RSC05'].map((id, i) => ({ b: T(id), teil: 'deckel', start: 4.4 + i * 1.5, dauer: 1.2, von: [-180, 0, 0] }))],
      masse: [{ a: [lang[0] - 28, lang[1], lang[2] + 30], b: [lang[0] - 28, lang[1] - T('ABR04').laenge, lang[2] + 20], text: `${L('ABR04')} cm`, dy: -20, ab: 3.6 }],
      fahnen: [{ an: [sch[1][0] - 25, sch[1][1], sch[1][2]], text: 'hält das Rohr vor dem Bogen', chip: nr('RSC05'), dx: 60, dy: 100, ab: 7.2 }],
    },
    {
      titel: 'Ende der Leitung am Waschtisch', dauer: 7.5, schnitt: WAND, kamera: K.nahBad([wt[0], wt[1] - 40, wt[2] + 10], 850, 0.7, 0.65),
      text: `Bogen 45° (${nr('ABF10')}) und zuletzt Bogen 87,5° (${nr('ABF09')}) aufstecken. Seine Muffe zeigt nach oben. Hier schließt ihr später das Waschtischelement an.`,
      bewegungen: [weg('ABF10', 0.6, [0, 240, 0], 1.4), weg('ABF09', 2.8, [-170, 170, 0], 1.4)],
      fahnen: [{ an: ort('ABF10'), text: 'Bogen 45°', chip: nr('ABF10'), dx: -90, dy: 90, ab: 2 }, { an: [wt[0], wt[1], wt[2] + 60], text: 'hierhin kommt der Anschluss vom Waschtisch', chip: nr('ABF09'), dx: -20, dy: -110, ab: 4.4 }],
    },
    {
      titel: 'Kontrolle vor dem Schließen', dauer: 7, schnitt: WAND, kamera: K.bad,
      text: 'Alle Schellen fest, Gefälle überall zum Strang, nicht mehr als drei Bögen mit 87,5°. Alle offenen Enden verschließen. Dann prüft der Fachbetrieb die Leitung auf Dichtheit, erst danach wird die Vorwand geschlossen.',
      fahnen: [{ an: [lang[0], (lang[1] + ecke[1]) / 2, lang[2]], text: '1,5 % Gefälle zum Loch', dx: 0, dy: -90 }, { an: [a.wc[0], a.wc[1], a.wc[2]], text: 'verschließen', dx: 80, dy: 70 }, { an: [wt[0], wt[1], wt[2] + 70], text: 'verschließen', dx: -40, dy: 80 }],
    },
  ]
}

const DREHBUCH = { 'AB.01': anzeichnen, 'AB.02': strangUndWc, 'AB.03': waschtisch }

/** @returns {{kapitel: object[]}|null} */
export function modulRegie(step, exp) {
  if (/^(DK|TG)$/.test(step.modul)) return deckeRegie(step, exp)
  if (step.modul === 'DR') return draussenRegie(step, exp)
  if (step.modul === 'DT') return terrasseRegie(step, exp)
  if (step.modul === 'LU') return lukeRegie(step, exp)
  if (step.modul === 'ZP') return zaehlerRegie(step, exp)
  if (step.modul === 'TW') return trinkwasserRegie(step, exp, abwasser(exp))
  if (step.modul === 'KW') return kuecheRegie(step, exp, abwasser(exp))
  if (/^(FB|AD)$/.test(step.modul)) return fussbodenRegie(step, exp, abwasser(exp))
  if (step.modul === 'TE') return technikRegie(step, exp, abwasser(exp))
  if (/^(DU|VO)$/.test(step.modul)) return vorwandRegie(step, exp, abwasser(exp))
  const f = DREHBUCH[step.id], a = f && abwasser(exp)
  if (!a) return null
  const kapitel = f(a), frueher = exp.bauteile.filter((b) => b.modul === 'TW' || (b.modul === 'AB' && b.schritt < step.id))
  for (const q of kapitel) q.farbig = frueher // schwarze Rohre bleiben schwarz, hellgrau gehen sie vor dem Gipskarton unter
  const k = kapitel.find((q) => q.bohren)
  return { kapitel, loecher: k ? [[a.lochWc, LOCH_WC], [a.lochWt, LOCH_WT]].map(([p, d], i) => ({ wand: 'W18', p, d, kapitel: k, ab: k.bohren[i] })) : [] }
}
