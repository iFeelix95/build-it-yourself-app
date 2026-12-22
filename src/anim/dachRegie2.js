/**
 * Drehbücher für Randbalken, Giebeldreiecke und Sparren (DE.02, GW, GO, DA). Aufbau und Regeln wie in dachRegie.js,
 * Dachhaut in dachRegie3.js. Alle Lagen kommen aus den Bauteilen, die Texte nennen nur, was das Bild zeigt.
 */
import { cm } from './stepPlan.js'
import { belag, box, cm2, mitte, nachX } from './regieHilfe.js'
import { DREHBUCH3 } from './dachRegie3.js'

/** OK der Deckenplatten (Standfläche oben) */
const boden = (alle) => Math.max(3052, ...alle.filter((b) => b.rolle === 'DBL').slice(0, 1).flatMap((b) => b.profil.punkte.map((p) => p[1])))
/** Randbalken unter einem Giebel */
const randB = (alle, x) => alle.filter((b) => b.rolle === 'RB' && Math.abs(mitte(b)[0] - x) < 90)
const bereich = (n, ab = 0) => Array.from({ length: n - ab }, (_, i) => i + ab)

/* ── DE.02 Randbalken ── */
function randbalken(step, teile, h, alle) {
  const rb = nachX(teile.filter((b) => b.rolle === 'RB')).map((q) => ({ ...q, k: box(q.b) }))
  const seite = (r, west) => teile.find((b) => b.rolle === r && (mitte(b)[0] < (h.x0 + h.x1) / 2) === west)
  const rbs = seite('RBS', true), rbv = seite('RBV', true), rbsO = seite('RBS', false), rbvO = seite('RBV', false)
  if (rb.length !== 4 || !rbs || !rbv) return null
  const [wa, wi, oi, oa] = rb, ok = h.z1, zo = wa.k.hi[2], ym = (h.y0 + h.y1) / 2, L = 420
  const ger = alle.filter((b) => b.rolle === 'GRF'), zg = ger.length ? belag(ger, 'Süd', h) : ok - 1000
  const weit = { pos: [h.x0 - 3000, h.y0 - 7400, 7600], ziel: [h.x0 + 4600, h.y0 + 3200, 2200] }
  const ecke = { pos: [h.x0 + 2700, h.y0 - 2300, ok + 1700], ziel: [h.x0 + 250, h.y0 + 1100, ok + 80] }
  const kran = (i) => ({ kapitel: 1, start: 0.4 + i * 2.2, dauer: 1.8, hoehe: 3200 })
  const s1 = rbs.teile.zyl, v1 = rbv.teile.zyl, xi = wi.k.hi[0]
  const leute = [{ nr: 1, pos: [h.x0 + 700, h.y0 - 700, zg], blick: [h.x0, h.y0] }, { nr: 2, pos: [h.x0 + 700, h.y1 + 700, zg], blick: [h.x0, h.y1] }]
  return { kapitel: [
    {
      titel: 'Überblick', dauer: 5, kamera: weit,
      text: 'Auf jede Giebelwand kommen zwei Randbalken (AR) dicht nebeneinander. Zusammen sind sie 16 cm breit, genau wie die Wand darunter.',
      fahnen: [
        { an: [h.x0 + 80, h.y0 + 1800, ok], text: 'Giebel West: 2 Randbalken', dx: -50, dy: -110 },
        { an: [h.x1 - 80, h.y0 + 3400, ok], text: 'Giebel Ost: 2 Randbalken', dx: 10, dy: -90 },
      ],
    },
    {
      titel: 'Ladekran legt je 2 Balken neben den Giebel', dauer: 5.5, kamera: weit,
      text: 'Ein Balken wiegt 76 kg. Der Kran legt je zwei Stück neben dem Giebel ab, quer auf Süd- und Nordwand. Niemand steht unter der Last.',
      seile: [[wa, wi], [oi, oa]].map(([p, q], i) => ({ x: (p.k.x + q.k.x) / 2 + (i ? -L : L), y: ym, z: zo, start: 0.4 + i * 2.2, dauer: 1.8, hoehe: 3200 })),
    },
    {
      titel: 'Äußeren Balken an die Außenkante schieben', dauer: 6, kamera: ecke, ohne: ['Süd', 'West'],
      text: 'Zu zweit, je eine Person pro Ende: Balken hochkant auf die Giebelwand schieben, außen und an beiden Enden bündig mit der Wand.',
      bewegungen: [{ b: wa.b, start: 0.6, dauer: 2.6, lager: [L, 0, 0], hub: 60, kran: kran(0) }],
      fahnen: [
        { an: [h.x0, h.y0 + 700, ok + 140], text: 'außen bündig', dx: -130, dy: -60, ab: 3.4 },
        { an: [wa.k.x, h.y0, ok + 150], text: 'Ende bündig', chip: 'AR', dx: -60, dy: 130, ab: 3.4 },
      ],
      personen: [leute[1]],
    },
    {
      titel: 'Zweiten Balken dicht daneben', dauer: 6, kamera: ecke, ohne: ['Süd', 'West'],
      text: 'Den inneren Balken genauso schieben und mit der Schraubzwinge an den äußeren ziehen. Zwischen beiden bleibt keine Fuge.',
      bewegungen: [{ b: wi.b, start: 0.6, dauer: 2.6, lager: [L, 0, 0], hub: 60, kran: kran(0) }],
      masse: [{ a: [h.x0, h.y0 - 4, zo], b: [xi, h.y0 - 4, zo], text: `${cm(xi - h.x0)} cm = Wandbreite`, dy: -26, ab: 3.6 }],
      personen: [leute[1]],
    },
    {
      titel: 'Schräg in die Wand schrauben', dauer: 7, glas: [wi.b, wa.b, 'wand'], ohne: ['Süd'],
      kamera: { pos: [xi + 640, s1[0][1] - 520, ok + 470], ziel: [xi - 10, s1[0][1] + 60, ok + 75] },
      text: `Von innen eine Vollgewindeschraube 8 × 160 (V) im Winkel von 45° nach unten: ${cm(s1[0][2] - ok)} cm über der Balkenunterkante ansetzen. Sie zieht den Balken auf die Wand.`,
      bewegungen: [{ b: rbs, teil: 0, start: 1.4, dauer: 3, von: [150, 0, 150] }],
      masse: [{ a: [xi + 3, s1[0][1] + 70, ok], b: [xi + 3, s1[0][1] + 70, s1[0][2]], text: `${cm(s1[0][2] - ok)} cm`, dx: 40, ab: 0.4 }],
      fahnen: [
        { an: s1[0].slice(0, 3), text: '45° schräg nach unten in die Wand', chip: 'V', dx: 130, dy: -110, ab: 2 },
        { an: [xi, s1[0][1] + 210, ok - 40], text: 'Rähm der Giebelwand', dx: 100, dy: 90 },
        { an: [xi, s1[0][1] + 230, ok + 210], text: 'innerer Randbalken', chip: 'AR', dx: 60, dy: -60 },
      ],
    },
    {
      titel: 'Alle 62,5 cm eine Schraube', dauer: 6, ohne: ['Süd'],
      kamera: { pos: [xi + 2500, h.y0 + 300, ok + 1150], ziel: [xi, h.y0 + 1500, ok + 80] },
      text: `Die erste sitzt ${cm2(s1[0][1] - h.y0)} cm neben der Hausecke, dann immer 62,5 cm weiter. Das sind ${s1.length} Schrauben je Giebel.`,
      bewegungen: [{ b: rbs, teil: bereich(3, 1), start: 0.8, dauer: 0.8 }, { b: rbs, teil: bereich(s1.length, 3), start: 2, dauer: 1 }],
      masse: [0, 1, 2].map((i) => ({ a: [xi + 3, s1[i][1], s1[i][2]], b: [xi + 3, s1[i + 1][1], s1[i][2]], text: `${cm(s1[i + 1][1] - s1[i][1])} cm`, dy: 22, ab: 2 + i * 0.4 })),
    },
    {
      titel: 'Beide Balken miteinander verbinden', dauer: 7.5, glas: [wi.b, wa.b], ohne: ['Süd'],
      kamera: { pos: [xi + 1500, h.y0 - 350, ok + 900], ziel: [xi, h.y0 + 620, ok + 150] },
      text: `Kürzere Schraube 8 × 140 (W) waagerecht vom inneren in den äußeren Balken: ${cm(v1[0][2] - ok)} cm über der Unterkante, alle ${cm(v1[1][1] - v1[0][1])} cm.`,
      bewegungen: [{ b: rbv, teil: 0, start: 0.6, dauer: 1.8, von: [220, 0, 0] }, { b: rbv, teil: 1, start: 2.6, dauer: 0.8, von: [150, 0, 0] }, { b: rbv, teil: 2, start: 3.4, dauer: 0.8, von: [150, 0, 0] }, { b: rbv, teil: bereich(v1.length, 3), start: 4.4, dauer: 0.8, von: [150, 0, 0] }],
      masse: [
        { a: [xi + 3, v1[0][1], ok], b: [xi + 3, v1[0][1], v1[0][2]], text: `${cm(v1[0][2] - ok)} cm`, dx: -38, ab: 1.6 },
        { a: [xi + 3, v1[0][1], v1[0][2]], b: [xi + 3, v1[1][1], v1[1][2]], text: `${cm(v1[1][1] - v1[0][1])} cm`, dy: -22, ab: 3.2 },
      ],
      fahnen: [{ an: v1[1].slice(0, 3), text: 'waagerecht, 8 × 140', chip: 'W', dx: 130, dy: -90, ab: 3.2 }],
    },
    {
      titel: 'Giebel Ost genauso', dauer: 8,
      kamera: { pos: [h.x1 + 1200, h.y0 - 5600, ok + 3400], ziel: [h.x1 - 1000, h.y0 + 2600, ok - 300] },
      text: 'Am anderen Giebel spiegelbildlich: erst außen bündig, dann der zweite Balken dicht daneben, dann dieselben Schrauben.',
      bewegungen: [
        { b: oa.b, start: 0.4, dauer: 1.6, lager: [-L, 0, 0], hub: 60, kran: kran(1) }, { b: oi.b, start: 2.2, dauer: 1.6, lager: [-L, 0, 0], hub: 60, kran: kran(1) },
        { b: rbsO, start: 4.2, dauer: 0.9 }, { b: rbvO, start: 5.4, dauer: 0.9 },
      ],
      fahnen: [{ an: [h.x1 - 80, h.y0 + 1000, zo], text: 'Giebel Ost', chip: 'AR', dx: 90, dy: -80, ab: 4 }],
    },
    {
      titel: 'Kontrolle', dauer: 5, kamera: weit,
      text: 'Beide Giebel: außen bündig, keine Fuge, alle Schrauben versenkt. Zwischen den Randbalken kommen im nächsten Schritt die 18 Deckenbalken.',
      masse: [{ a: [h.x0, h.y0, zo], b: [h.x1, h.y0, zo], text: `außen ${cm(h.x1 - h.x0)} cm`, dy: 26 }],
    },
  ] }
}

/* ── GW/GO Giebeldreiecke: beide Giebel aus demselben Drehbuch, Ost gespiegelt ── */
const giebel = (h, west) => ({ west, name: west ? 'West' : 'Ost', X: (d) => (west ? h.x0 + d : h.x1 - d), ym: (h.y0 + h.y1) / 2, v: west ? 1 : -1 })
const staender = (teile) => teile.filter((b) => b.rolle === 'GST').map((b) => ({ b, m: mitte(b), top: Math.max(...b.profil.punkte.map((p) => p[1])), fuss: Math.min(...b.profil.punkte.map((p) => p[1])) })).sort((a, c) => a.m[1] - c.m[1])

function giebelStaender(step, teile, h, alle) {
  const G = giebel(h, /^GW/.test(step.id)), { X, ym, v } = G, st = staender(teile), n = st.length
  const schraube = (s) => teile.find((b) => b.rolle === 'GSF' && Math.abs(mitte(b)[1] - s.m[1]) < 50)
  if (n < 5 || !st.every(schraube)) return null
  const zu = st[0].fuss, zo = boden(alle), innen = X(160), firs = st[(n - 1) / 2]
  const weit = { pos: [X(6200), h.y0 - 2700, zu + 3300], ziel: [X(200), ym - 150, zu + 700] }
  const y1 = st[0].m[1], q = schraube(st[0]).teile.zyl
  const laenge = (s) => cm(s.top - s.fuss)
  const risse = st.flatMap((s, i) => [{ a: [X(0), s.m[1], zu + 1], b: [X(160), s.m[1], zu + 1], ab: 0.4 + i * 0.35, nur: false }])
  const rest = st.slice(1), takt = 0.95
  return { kapitel: [
    {
      titel: 'Überblick', dauer: 5, kamera: weit,
      text: `${n} Ständer (B) stehen auf den zwei Randbalken am Giebel ${G.name}. Der längste steht in der Mitte unter dem First, nach außen werden sie kürzer.`,
      fahnen: [
        { an: [X(80), y1, zu], text: 'Start: Südseite', dx: v * -30, dy: 90 }, { an: [X(80), ym, zu], text: `Mitte: ${laenge(firs)} cm lang`, dx: 0, dy: -170 },
      ],
      personen: [{ nr: 1, pos: [X(1100), h.y0 + 1500, zo], blick: [X(0), h.y0 + 1500] }],
    },
    {
      titel: 'Achsen anzeichnen', dauer: 7, kamera: { pos: [X(2300), h.y0 - 700, zu + 1500], ziel: [X(100), h.y0 + 1500, zu] }, ohne: ['Süd'],
      text: `Mitte jedes Ständers oben auf den Randbalken anzeichnen: erst ${cm2(y1 - h.y0)} cm ab der Außenkante Südwand, dann immer 62,5 cm weiter. Dazu kommt ein Strich genau in der Mitte.`,
      schnur: risse,
      masse: [{ a: [innen, h.y0, zu + 2], b: [innen, y1, zu + 2], text: `${cm2(y1 - h.y0)} cm`, dy: 24, ab: 0.6 }, ...[1, 2, 3].map((i) => ({ a: [innen, st[i - 1].m[1], zu + 2], b: [innen, st[i].m[1], zu + 2], text: `${cm(st[i].m[1] - st[i - 1].m[1])} cm`, dy: 24, ab: 0.8 + i * 0.7 }))],
      fahnen: [{ an: [X(80), h.y0, zu], text: 'Hier anlegen: Außenkante Südwand', dx: v * 60, dy: 90 }],
    },
    {
      titel: 'Ersten Ständer stellen', dauer: 6.5, ohne: ['Süd'], kamera: { pos: [X(1900), h.y0 - 500, zu + 1050], ziel: [X(80), y1 + 60, zu + 210] },
      text: `Ständer 1 ist an der langen Seite ${laenge(st[0])} cm hoch, oben mit 30° schräg geschnitten. Die Schräge steigt zur Hausmitte. Mitte auf den Strich, Breitseite quer zur Wand.`,
      bewegungen: [{ b: st[0].b, start: 0.6, dauer: 1.8, von: [0, 0, 420] }],
      fahnen: [
        { an: [innen, y1 + 38, st[0].top - 20], text: 'Schräge steigt zur Mitte', dx: v * 70, dy: -90, ab: 2.6 },
        { an: [innen, y1, zu], text: 'Mitte auf dem Strich', chip: 'B', dx: v * 90, dy: 80, ab: 2.6 },
        { an: [X(0), y1 - 40, zu + 200], text: 'außen bündig', dx: v * -90, dy: -90, ab: 2.6 },
      ],
      masse: [{ a: [innen, y1 + 42, zu], b: [innen, y1 + 42, st[0].top], text: `${laenge(st[0])} cm`, dx: v * 40, ab: 3 }],
    },
    {
      titel: 'Lotrecht stellen, 2 Schrauben schräg', dauer: 8, glas: [st[0].b, ...randB(alle, X(80))], ohne: ['Süd'], kamera: { pos: [X(780), y1 - 520, zu + 330], ziel: [X(90), y1 + 10, zu + 60] },
      text: `Mit der Wasserwaage lotrecht stellen. Dann von links und rechts je eine Tellerkopfschraube 6 × 120 (BI), ${cm(q[0][2] - zu)} cm über dem Fuß, 45° nach unten.`,
      bewegungen: [{ b: schraube(st[0]), teil: 0, start: 1.2, dauer: 2, von: [0, -110, 110] }, { b: schraube(st[0]), teil: 1, start: 3.8, dauer: 2, von: [0, 110, 110] }],
      masse: [{ a: [q[0][0], q[0][1] - 3, zu], b: [q[0][0], q[0][1] - 3, q[0][2]], text: `${cm(q[0][2] - zu)} cm`, dx: -44, dy: 12, ab: 0.4 }],
      fahnen: [{ an: q[0].slice(0, 3), text: 'Tellerkopfschraube 6 × 120', chip: 'BI', dx: -120, dy: -100, ab: 2.2 }, { an: [innen, y1 + 200, zu - 40], text: 'Randbalken', chip: 'AR', dx: 90, dy: 60 }],
    },
    {
      titel: `Ständer 2 bis ${n}`, dauer: 0.4 + rest.length * takt + 1, kamera: weit,
      text: 'Einer nach dem anderen: hinstellen, lotrecht, zwei Schrauben. Die Zahl zeigt die Länge der hohen Kante in cm. Ab der Mitte zeigt die Schräge nach Norden.',
      bewegungen: rest.flatMap((s, i) => [{ b: s.b, start: 0.3 + i * takt, dauer: 0.6, von: [0, 0, 400] }, { b: schraube(s), start: 0.85 + i * takt, dauer: 0.35 }]),
      fahnen: st.map((s, i) => ({ an: [X(80), s.m[1], s.top], text: `${i + 1}: ${laenge(s)}`, dx: s === firs ? 0 : (i - (n - 1) / 2) * 9, dy: s === firs ? -62 : -26, ab: i ? 0.7 + (i - 1) * takt : 0 })),
      personen: [{ nr: 1, pos: [X(1000), h.y0 + 2600, zo], blick: [X(0), h.y0 + 2600] }],
    },
    {
      titel: 'Kontrolle', dauer: 5, kamera: weit,
      text: `Alle Ständer lotrecht, Abstände 62,5 cm, neben dem Mittelständer ${cm2(firs.m[1] - st[(n - 3) / 2].m[1])} cm. Eine Latte auf die Köpfe legen: Sie muss auf jeder Dachseite an allen Köpfen anliegen.`,
      masse: st.slice(1, 5).map((s, i) => ({ a: [innen, st[i].m[1], zu + 60], b: [innen, s.m[1], zu + 60], text: `${cm(s.m[1] - st[i].m[1])} cm`, dy: 20 })),
      schnur: [[st[0], firs], [st[n - 1], firs]].map(([a, b]) => ({ a: [X(170), a.m[1], a.top - (b === firs ? 23 : 0) + 2], b: [X(170), b.m[1], b.top + 2] })),
    },
  ] }
}

function giebelOberraehm(step, teile, h, alle) {
  const G = giebel(h, /^GW/.test(step.id)), { X, ym, v } = G
  const gor = teile.filter((b) => b.rolle === 'GOR').map((b) => ({ b, m: mitte(b) })).sort((a, c) => a.m[1] - c.m[1])
  const gsk = teile.filter((b) => b.rolle === 'GSK').map((b) => ({ b, m: mitte(b) })).sort((a, c) => a.m[1] - c.m[1]), mlt = teile.find((b) => b.rolle === 'MLT')
  if (gor.length !== 2 || !gsk.length || !mlt) return null
  const zo = boden(alle), zu = Math.min(...gor[0].b.profil.punkte.map((p) => p[1])), first = Math.max(...gor[0].b.profil.punkte.map((p) => p[1]))
  const uk = Math.min(...gor[0].b.profil.punkte.filter((p) => p[0] > ym - 5).map((p) => p[1]))
  const weit = { pos: [X(6200), h.y0 - 2700, zu + 3300], ziel: [X(200), ym - 150, zu + 900] }
  const s0 = gsk[2], q = s0.b.teile.zyl, kopf = q[0], mz = mlt.teile.zyl, fuss = mlt.teile.quader[1]
  const fx = fuss[0] + fuss[12] / 2, o = [0, -80, 420]
  const bock = { a: [X(1500), ym + 700, zo], b: [X(420), ym + 700, zo + 1700], quer: [0, 1, 0] }
  const y0 = Math.min(...gor[0].b.profil.punkte.map((p) => p[0]))
  return { kapitel: [
    {
      titel: 'Überblick', dauer: 5, kamera: weit,
      text: 'Zwei schräge Hölzer (C) kommen auf die Ständerköpfe, eins je Dachseite. Darauf liegen später die äußersten Sparren.',
      fahnen: [{ an: [X(80), h.y0 + 1500, zu + 830], text: 'Oberrähm Süd', chip: 'C', dx: -v * 90, dy: -110 }, { an: [X(80), h.y1 - 1500, zu + 830], text: 'Oberrähm Nord', chip: 'C', dx: v * 90, dy: -110 }],
    },
    {
      titel: 'Oberrähm Süd auflegen', dauer: 7, kamera: { pos: [X(4600), h.y0 - 1700, zu + 2500], ziel: [X(100), h.y0 + 1900, zu + 750] }, ohne: ['Süd'],
      text: 'Zu zweit, einer unten, einer am First auf der Bockleiter: Holz (25 kg) auf die Köpfe legen, unten auf den Randbalken, oben bis zur Mitte des längsten Ständers.',
      bewegungen: [{ b: gor[0].b, start: 0.8, dauer: 2.6, von: o }],
      leitern: [bock],
      fahnen: [
        { an: [X(160), y0 + 60, zu + 20], text: 'unten satt auf dem Randbalken', dx: v * 160, dy: 50, ab: 3.6 },
        { an: [X(160), ym, first - 60], text: 'oben: Mitte Firstständer', dx: v * 40, dy: -90, ab: 3.6 },
      ],
      masse: [{ a: [X(160), h.y0, zu + 2], b: [X(160), y0, zu + 2], text: `${cm(y0 - h.y0)} cm`, dy: 24, ab: 3.8 }],
      personen: [{ nr: 1, pos: [X(800), h.y0 + 900, zo], blick: [X(0), h.y0 + 900] }],
    },
    {
      titel: 'Oberrähm Nord stößt am First dagegen', dauer: 6.5, kamera: { pos: [X(1400), ym - 1100, first + 480], ziel: [X(90), ym + 20, first - 130] },
      text: 'Das zweite Holz genauso auflegen. Am First stoßen beide stumpf zusammen, genau über der Mitte des längsten Ständers.',
      bewegungen: [{ b: gor[1].b, start: 0.6, dauer: 2.4, von: [0, 80, 420] }],
      fahnen: [
        { an: [X(160), ym, first - 30], text: 'stumpfer Stoß, keine Lücke', dx: v * 60, dy: -110, ab: 3.2 },
        { an: [X(160), ym, uk - 60], text: 'Firstständer trägt beide', chip: 'B', dx: v * 100, dy: 90, ab: 3.2 },
      ],
    },
    {
      titel: '2 Schrauben in jeden Ständerkopf', dauer: 8, glas: [gor[0].b, ...alle.filter((b) => b.rolle === 'GST' && Math.abs(mitte(b)[0] - X(80)) < 50 && Math.abs(mitte(b)[1] - s0.m[1]) < 50)], ohne: ['Süd'],
      kamera: { pos: [X(80 + 620), s0.m[1] - 560, kopf[2] + 620], ziel: [X(80), s0.m[1] - 10, kopf[2] - 30] },
      text: 'Von oben, rechtwinklig zum schrägen Holz: je Ständer zwei Tellerkopfschrauben 6 × 120 (BI) nebeneinander, 8 cm Abstand. 6 cm unterhalb der Ständermitte ansetzen, dann sitzt die Spitze mitten im Ständer.',
      bewegungen: [{ b: s0.b, teil: 0, start: 1, dauer: 2, von: [0, -90, 156] }, { b: s0.b, teil: 1, start: 3.4, dauer: 2, von: [0, -90, 156] }],
      masse: [{ a: [q[0][0], kopf[1], kopf[2] + 4], b: [q[1][0], kopf[1], kopf[2] + 4], text: `${cm(Math.abs(q[1][0] - q[0][0]))} cm`, dy: -24, ab: 5.4 }],
      fahnen: [{ an: q[0].slice(0, 3), text: 'Tellerkopfschraube 6 × 120', chip: 'BI', dx: -130, dy: -100, ab: 3 }, { an: [X(160), s0.m[1] + 10, kopf[2] - 230], text: 'Ständerkopf', chip: 'B', dx: v * 90, dy: 90 }],
    },
    {
      titel: 'Alle Ständerköpfe verschrauben', dauer: 6.5, kamera: weit,
      text: `Dasselbe an allen ${gsk.length} Ständern. Am First bekommt jedes der beiden Hölzer seine 2 Schrauben, 7,5 cm unter der Spitze. Dort vorbohren, damit das Ende nicht spaltet.`,
      bewegungen: gsk.filter((s) => s !== s0).map((s, i) => ({ b: s.b, start: 0.4 + i * 0.5, dauer: 0.45, von: [0, 0, 160] })),
      fahnen: gsk.map((s, i) => ({ an: [X(80), s.m[1], s.m[2] + 60], text: `${s.b.teile.zyl.length} ×`, dx: 0, dy: -24, ab: s === s0 ? 0 : 0.8 + (i > 2 ? i - 1 : i) * 0.5 })),
    },
    {
      titel: 'Giebel mit einer Strebe sichern', dauer: 8, kamera: { pos: [X(4300), ym - 3000, zu + 1700], ziel: [X(850), ym, zu + 650] },
      text: 'Das Dreieck darf nicht umkippen: Dachlatte (AZ) oben seitlich an den Firstständer nageln, unten gegen ein Holzstück auf den Deckenplatten.',
      bewegungen: [{ b: mlt, teil: ['q1'], start: 0.4, dauer: 0.9, von: [0, 0, 250] }, { b: mlt, teil: bereich(mz.length, 2), start: 1.6, dauer: 0.7, von: [0, 0, 120] }, { b: mlt, teil: ['q0'], start: 2.8, dauer: 1.2, von: [0, 300, 200] }, { b: mlt, teil: [0, 1], start: 4.4, dauer: 0.8, von: [0, 140, 0] }],
      fahnen: [
        { an: [mz[0][0], mz[0][1], mz[0][2]], text: '2 Nägel 3,1 × 90 in den Firstständer', dx: v * 100, dy: -100, ab: 5.2 },
        { an: [fx, fuss[1] + 60, fuss[2] + 30], text: 'Fußholz, 2 Schrauben in die Deckenplatte', dx: v * 60, dy: 90, ab: 2.3 },
        { an: [(mz[0][0] + fx) / 2, mz[0][1] - 40, (mz[0][2] + fuss[2]) / 2 + 30], text: 'Strebe bleibt, bis die Windrispenbänder liegen', chip: 'AZ', dx: v * 170, dy: -60, ab: 5.4 },
      ],
    },
    {
      titel: 'Kontrolle', dauer: 5, kamera: weit,
      text: `Wasserwaage außen an den Firstständer: Der Giebel ${G.name} steht lotrecht und wackelt nicht mehr. Der First liegt ${cm(first - zo)} cm über den Deckenplatten.`,
      masse: [{ a: [X(170), ym + 260, zo], b: [X(170), ym + 260, first], text: `${cm(first - zo)} cm`, dx: 46 }],
    },
  ] }
}

/* ── DA Sparren ── */
/** Sparren, Laschen und Verbinder je Achse */
function sparrenAchsen(teile) {
  const xs = []
  for (const s of nachX(teile.filter((b) => b.rolle === 'SP'))) if (!xs.length || s.m[0] - xs[xs.length - 1] > 60) xs.push(s.m[0])
  const ym = teile.filter((b) => b.rolle === 'SP').flatMap((b) => b.profil.punkte.map((p) => p[0]))
  const mid = (Math.min(...ym) + Math.max(...ym)) / 2
  const auf = (r, x) => teile.filter((b) => b.rolle === r).map((b) => ({ b, m: mitte(b) })).filter((q) => Math.abs(q.m[0] - x) < 90)
  return { mid, achsen: xs.map((x) => {
    const paar = (r) => auf(r, x).sort((a, c) => a.m[1] - c.m[1]).map((q) => q.b)
    const seiten = (r) => auf(r, x).sort((a, c) => a.m[0] - c.m[0]).map((q) => q.b)
    return { x, sp: paar('SP'), sfs: paar('SFS'), gos: paar('GOS'), fl: seiten('FL'), fln: seiten('FLN') }
  }) }
}
const nagelReihen = (b, mid) => { const z = b.teile.zyl; return [z.map((q, i) => i).filter((i) => z[i][1] < mid), z.map((q, i) => i).filter((i) => z[i][1] > mid)] }

function giebelsparren(step, teile, h, alle) {
  const { mid, achsen } = sparrenAchsen(teile)
  if (achsen.length !== 2 || achsen.some((a) => a.sp.length !== 2 || a.fl.length !== 2)) return null
  const [w, o] = achsen, zo = boden(alle), p = w.sp[0].profil.punkte, first = Math.max(...p.map((q) => q[1])), fuss = p.reduce((a, q) => (q[0] < a[0] ? q : a))
  const f = w.sfs[0].teile.zyl, g = w.gos[0].teile.zyl, x = w.x, kz = 3030, schritt = Math.hypot(g[1][1] - g[0][1], g[1][2] - g[0][2])
  const weit = { pos: [h.x0 - 4200, h.y0 - 6600, 7600], ziel: [h.x0 + 2600, h.y0 + 2600, 3300] }
  const giebelK = { pos: [x + 4600, h.y0 - 3300, 5700], ziel: [x + 100, h.y0 + 1900, 3800] }
  const bock = { a: [x + 1500, mid + 700, zo], b: [x + 500, mid + 700, zo + 1900], quer: [0, 1, 0] }
  const n1 = nagelReihen(w.fln[1], mid), z1 = w.fln[1].teile.zyl
  return { kapitel: [
    {
      titel: 'Überblick', dauer: 5, kamera: weit,
      text: '4 Giebelsparren (BE) liegen flach auf den schrägen Hölzern der Giebel. Sie geben die Dachform für alle weiteren Sparren vor.',
      fahnen: [{ an: [x, h.y0 + 1500, 4000], text: 'Start: Giebel West', dx: -60, dy: -100 }, { an: [o.x, mid, first - 200], text: 'dann Giebel Ost', dx: 0, dy: -80 }],
      personen: [{ nr: 1, pos: [x + 1200, h.y0 + 900, zo], blick: [x, h.y0 + 900] }],
    },
    {
      titel: 'Ersten Sparren auflegen', dauer: 6.5, kamera: giebelK, ohne: ['Süd'],
      text: 'Zu zweit (30 kg): Sparren mittig auf das schräge Holz legen und nach unten rutschen lassen, bis der Ausschnitt am Randbalken einrastet.',
      bewegungen: [{ b: w.sp[0], start: 0.6, dauer: 2.6, von: [0, 300, 700] }], leitern: [bock],
      fahnen: [{ an: [x + 40, h.y0 + 40, kz + 60], text: 'Ausschnitt sitzt auf dem Randbalken', dx: 90, dy: 100, ab: 3.4 }, { an: [x + 40, mid - 60, first - 120], text: 'Spitze genau in der Hausmitte', chip: 'BE', dx: 80, dy: -80, ab: 3.4 }],
      personen: [{ nr: 1, pos: [x + 800, h.y0 + 900, zo], blick: [x, h.y0 + 900] }],
    },
    {
      titel: 'So sitzt der Ausschnitt', dauer: 6, kamera: { pos: [x + 900, h.y0 - 900, kz + 380], ziel: [x + 20, h.y0 + 20, kz + 30] }, ohne: ['Süd'],
      text: 'Der Ausschnitt heißt Kerve. Seine waagerechte Fläche steht auf dem Randbalken, die senkrechte schlägt außen an. Der Sparren ragt 63 cm über die Wand hinaus.',
      masse: [{ a: [x + 45, h.y0, kz], b: [x + 45, p.reduce((a, q) => (Math.abs(q[1] - kz) < 2 ? Math.max(a, q[0]) : a), 0), kz], text: `${cm(p.reduce((a, q) => (Math.abs(q[1] - kz) < 2 ? Math.max(a, q[0]) : a), 0) - h.y0)} cm Auflage`, dx: 70, dy: 26 }],
      fahnen: [{ an: [x + 42, h.y0, kz - 20], text: 'schlägt außen am Balken an', dx: -120, dy: 100 }, { an: [x + 42, h.y0 - 330, 2920], text: 'Sparren', chip: 'BE', dx: -60, dy: -100 }],
    },
    {
      titel: 'Fuß festschrauben', dauer: 8, glas: [w.sp[0], ...randB(alle, h.x0 + 80)], kamera: { pos: [x + 700, f[0][1] - 520, f[0][2] + 420], ziel: [x + 10, f[0][1] + 60, f[0][2] - 60] }, ohne: ['Süd'],
      text: '2 Vollgewindeschrauben 8 × 300 (BF) nebeneinander, 45° schräg nach unten durch den Sparren in den Randbalken. Sie halten den ganzen Schub des Dachs.',
      bewegungen: f.map((q, i) => ({ b: w.sfs[0], teil: i, start: 0.8 + i * 2.8, dauer: 2.4, von: [0, -212, 212] })),
      masse: [{ a: [f[0][0], f[0][1], f[0][2] + 4], b: [f[1][0], f[1][1], f[1][2] + 4], text: `${cm(f[1][0] - f[0][0])} cm`, dy: -22, ab: 6 }],
      fahnen: [{ an: f[1].slice(0, 3), text: 'Vollgewindeschraube 8 × 300', chip: 'BF', dx: 120, dy: -90, ab: 3 }, { an: [x + 42, h.y0 + 60, kz - 90], text: 'Randbalken', chip: 'AR', dx: 110, dy: 80 }],
    },
    {
      titel: 'Sparren auf das schräge Holz schrauben', dauer: 7.5, glas: [w.sp[0], ...alle.filter((b) => b.rolle === 'GOR' && Math.abs(mitte(b)[0] - x) < 90)], kamera: { pos: [x + 1900, h.y0 - 500, 5000], ziel: [x + 50, h.y0 + 1000, 3680] }, ohne: ['Süd'],
      text: `Schrauben 8 × 240 (BL) von oben, rechtwinklig zum Sparren, mittig. ${g.length} Stück, alle ${cm(schritt)} cm entlang der Schräge.`,
      bewegungen: g.map((q, i) => ({ b: w.gos[0], teil: i, start: i < 2 ? 0.6 + i * 1.3 : 3.2 + (i - 2) * 0.45, dauer: i < 2 ? 1.2 : 0.42, von: [0, -115, 200] })),
      masse: [0, 1].map((i) => ({ a: g[i].slice(0, 3), b: g[i + 1].slice(0, 3), text: `${cm(schritt)} cm`, dx: -34, dy: -20, ab: 3.2 + i * 0.6 })),
      fahnen: [{ an: g[0].slice(0, 3), text: 'Vollgewindeschraube 8 × 240', chip: 'BL', dx: 40, dy: 110, ab: 1.8 }],
    },
    {
      titel: 'Gegenüber: Sparren Nord', dauer: 6.5, kamera: { pos: [x + 5200, mid - 3400, 6400], ziel: [x + 100, mid + 700, 4100] },
      text: 'Den zweiten Sparren von der Nordseite genauso auflegen. Oben stoßen beide stumpf zusammen. Fuß und Schräge mit denselben Schrauben befestigen.',
      bewegungen: [{ b: w.sp[1], start: 0.5, dauer: 2.2, von: [0, -300, 700] }, { b: w.sfs[1], start: 3, dauer: 0.8 }, { b: w.gos[1], start: 4, dauer: 1 }],
      fahnen: [{ an: [x + 40, mid, first - 40], text: 'stumpfer Stoß am First', dx: 60, dy: -90, ab: 2.8 }],
    },
    {
      titel: 'Firstlaschen annageln', dauer: 9, kamera: { pos: [x + 1050, mid - 850, first + 260], ziel: [x + 20, mid, first - 170] },
      text: `Auf beide Seiten eine Firstlasche (AU), 5 mm unter der Sparrenoberkante. Je Lasche ${z1.length} Rillennägel (AP): 2 Reihen mit 6 Stück in jeden Sparren.`,
      bewegungen: [
        { b: w.fl[1], start: 0.5, dauer: 1.2, von: [300, 0, 0] }, ...n1[0].map((i, k) => ({ b: w.fln[1], teil: i, start: 2 + k * 0.28, dauer: 0.26, von: [90, 0, 0] })), { b: w.fln[1], teil: n1[1], start: 5.6, dauer: 0.8, von: [90, 0, 0] },
        { b: w.fl[0], start: 6.6, dauer: 0.8, von: [-300, 0, 0] }, { b: w.fln[0], start: 7.6, dauer: 0.7, von: [-90, 0, 0] },
      ],
      masse: [{ a: [x + 64, mid, first - 5], b: [x + 64, mid, first], text: '5 mm', dx: 40, dy: -8, ab: 1.8 }],
      fahnen: [{ an: [x + 63, mid + 180, first - 240], text: 'Firstlasche, OSB 60 cm', chip: 'AU', dx: 120, dy: 90, ab: 1.8 }, { an: z1[n1[0][4]].slice(0, 3), text: '2 × 6 Nägel je Sparren', chip: 'AP', dx: -130, dy: 60, ab: 4 }],
    },
    {
      titel: 'Giebel Ost genauso', dauer: 9, kamera: { pos: [o.x + 2600, h.y0 - 6200, 7000], ziel: [o.x - 1200, h.y0 + 2700, 3700] },
      text: 'Am anderen Giebel dieselbe Reihenfolge: Sparren Süd, Sparren Nord, Fuß, Schräge, Firstlaschen.',
      bewegungen: [
        { b: o.sp[0], start: 0.4, dauer: 1.2, von: [0, 300, 700] }, { b: o.sfs[0], start: 1.8, dauer: 0.5 }, { b: o.gos[0], start: 2.4, dauer: 0.6 },
        { b: o.sp[1], start: 3.2, dauer: 1.2, von: [0, -300, 700] }, { b: o.sfs[1], start: 4.6, dauer: 0.5 }, { b: o.gos[1], start: 5.2, dauer: 0.6 },
        ...o.fl.map((b, i) => ({ b, start: 6 + i * 0.5, dauer: 0.5, von: [i ? 250 : -250, 0, 0] })), ...o.fln.map((b, i) => ({ b, start: 7.2 + i * 0.5, dauer: 0.4, von: [i ? 90 : -90, 0, 0] })),
      ],
    },
    {
      titel: 'Kontrolle', dauer: 5, kamera: weit,
      text: 'Schnur von First zu First spannen: Sie ist waagerecht und läuft genau über die Hausmitte. Daran richtet ihr alle anderen Sparren aus.',
      schnur: { a: [w.x, mid, first + 6], b: [o.x, mid, first + 6], ab: 0.4 },
      masse: [{ a: [w.x, mid, zo], b: [w.x, mid, first], text: `${cm(first - zo)} cm`, dx: 44 }],
      fahnen: [{ an: [(w.x + o.x) / 2, mid, first + 6], text: 'Schnur am First, Hausmitte', dx: 0, dy: -70, ab: 0.8 }, { an: [w.x, fuss[0], fuss[1]], text: 'Sparrenfuß', dx: 80, dy: 90 }],
    },
  ] }
}

function sparrenpaare(step, teile, h, alle) {
  const { mid, achsen } = sparrenAchsen(teile)
  if (achsen.length < 6 || achsen.some((a) => a.sp.length !== 2 || a.fl.length !== 2 || a.fln.length !== 2)) return null
  const n = achsen.length, a = achsen[0], zo = boden(alle), p = a.sp[0].profil.punkte, first = Math.max(...p.map((q) => q[1])), kz = 3030
  const pz = zo + 63 // Drehachse: halbe Sparrenbreite 40 + untere Lasche 22, das Paar liegt auf der Lasche
  const spitze = first - pz // so weit ragt das liegende Paar vom Fuß nach Osten
  // Wo das liegende Paar die Strebe am Giebel Ost oder den Giebel selbst treffen würde, werden die Sparren einzeln gestellt
  const strebe = alle.find((b) => b.id === 'GO-MLT01'), frei = strebe ? Math.min(...strebe.teile.zyl.map((q) => q[0])) - 100 : h.x1 - 200
  const kippbar = achsen.filter((q) => q.x + spitze < frei).length, einzeln = n - kippbar
  const kipp = (k, x, start, dauer) => ({ kipp: { kapitel: k, start, dauer, x, z: pz } })
  const weit = { pos: [h.x0 - 3400, h.y0 - 7400, 8800], ziel: [h.x0 + 4700, h.y0 + 2900, 3200] }
  const liegt = { pos: [a.x + 2700, h.y0 - 3200, zo + 5200], ziel: [a.x + 1250, h.y0 + 3100, zo] }
  const lx = (z) => a.x + (z - pz) // Höhe im stehenden Paar → Lage im liegenden
  const lz = (dx) => pz - dx
  const nah = { pos: [lx(first) + 500, mid - 1250, zo + 1050], ziel: [lx(first - 170), mid - 40, zo + 60] }
  const f = a.sfs[0].teile.zyl, KA = 5
  const auf = { start: 0.8, dauer: 3.4 }
  const liegend = (b, start, dauer, von) => ({ b, start, dauer, von, ...kipp(KA, a.x, auf.start, auf.dauer) })
  const takt = 0.95, rest = achsen.slice(1, kippbar), k6 = 0.3
  const s2 = 0.9 // liegend zeigt die Westseite nach oben: `von` [−x] heißt hier von oben
  return { kapitel: [
    {
      titel: 'Überblick', dauer: 5, kamera: weit,
      text: `${n} Sparrenpaare stehen genau über den ${n} Deckenbalken, alle 62,5 cm. Ihr baut jedes Paar liegend zusammen und kippt es dann hoch. Start am Giebel West.`,
      fahnen: [{ an: [a.x, h.y0, kz + 20], text: 'Paar 1 neben dem Giebel West', dx: -40, dy: 100 }, { an: [achsen[n - 1].x, h.y0, kz + 20], text: `Paar ${n}`, dx: 40, dy: 90 }],
      personen: [{ nr: 1, pos: [h.x0 + 3600, h.y0 + 1500, zo], blick: [h.x0, h.y0 + 1500] }, { nr: 2, pos: [h.x0 + 3600, h.y1 - 1500, zo], blick: [h.x0, h.y1 - 1500] }],
    },
    {
      titel: 'Untere Firstlasche auslegen', dauer: 4.5, kamera: { pos: [lx(first) + 1300, mid - 2700, zo + 2300], ziel: [lx(first) - 500, mid, zo] }, ohne: ['Süd'],
      text: 'Gebaut wird flach auf den Deckenplatten. Zuerst liegt eine Firstlasche (AU) in der Hausmitte, darauf kommen gleich die Sparren.',
      bewegungen: [liegend(a.fl[1], 0.6, 1, [-250, 0, 0])],
      fahnen: [{ an: [lx(first - 170), mid, zo + 20], text: 'Firstlasche, Spitze nach Osten', chip: 'AU', dx: 100, dy: -90, ab: 1.6 }],
      schnur: { a: [a.x - 300, mid, zo + 1], b: [a.x + 2600, mid, zo + 1], ab: 0.2 },
    },
    {
      titel: 'Zwei Sparren dazulegen', dauer: 6, kamera: liegt, ohne: ['Süd'],
      text: 'Beide Sparren (BE) so hinlegen, dass sich die Spitzen genau in der Hausmitte stumpf treffen. Die Füße liegen schon neben ihrer Achse.',
      bewegungen: [liegend(a.sp[0], 0.5, 1.4, [-300, -500, 0]), liegend(a.sp[1], 1.9, 1.4, [-300, 500, 0])],
      fahnen: [{ an: [lx(first), mid, zo + 80], text: 'Spitzen stumpf, Hausmitte', dx: 60, dy: -90, ab: 3.5 }, { an: [lx(p[0][1]), h.y0 - 300, zo + 60], text: 'Füße zur Achse', chip: 'BE', dx: -60, dy: 90, ab: 3.5 }],
    },
    {
      titel: 'Obere Lasche auflegen und nageln', dauer: 9, kamera: nah,
      text: 'Zweite Lasche 5 mm unter der Sparrenoberkante auflegen. 24 Rillennägel (AP) einschlagen, in jeden Sparren 2 Reihen mit 6 Stück.',
      bewegungen: [
        liegend(a.fl[0], 0.5, 1.1, [-260, 0, 0]),
        ...nagelReihen(a.fln[0], mid)[0].map((i, k) => ({ b: a.fln[0], teil: i, start: 2 + k * 0.36, dauer: 0.32, von: [-80, 0, 0], ...kipp(KA, a.x, auf.start, auf.dauer) })),
        { b: a.fln[0], teil: nagelReihen(a.fln[0], mid)[1], start: 6.6, dauer: s2, von: [-80, 0, 0], ...kipp(KA, a.x, auf.start, auf.dauer) },
      ],
      masse: [{ a: [lx(first), mid + 6, lz(-64)], b: [lx(first - 5), mid + 6, lz(-64)], text: '5 mm', dx: 30, dy: 26, ab: 1.7 }],
      fahnen: [{ an: [lx(5083), 3578, lz(-64)], text: '2 Reihen × 6 Nägel', chip: 'AP', dx: -110, dy: -110, ab: 3.4 }, { an: [lx(5010), mid + 200, lz(-62)], text: 'obere Lasche', chip: 'AU', dx: 60, dy: 90, ab: 1.7 }],
    },
    {
      titel: 'Untere Seite nageln', dauer: 4.5, kamera: liegt, ohne: ['Süd'],
      text: 'Paar an der Spitze anheben, ein Kantholz unterlegen und auch die untere Lasche mit 24 Nägeln festnageln. Jetzt ist das Paar steif.',
      bewegungen: [{ b: a.fln[1], start: 1, dauer: 1, von: [80, 0, 0], ...kipp(KA, a.x, auf.start, auf.dauer) }],
      fahnen: [{ an: [lx(first - 170), mid, zo + 60], text: 'von unten genauso: 24 Nägel', chip: 'AP', dx: 90, dy: -90, ab: 1.6 }],
    },
    {
      titel: 'Zu zweit aufkippen', dauer: 6.5, kamera: { pos: [a.x + 6000, h.y0 - 4700, zo + 2700], ziel: [a.x + 700, h.y0 + 3100, zo + 1000] },
      text: 'Beide an der Spitze anfassen (32 kg) und hochdrücken, dabei Richtung Fuß gehen. Die Kerven rutschen auf den Deckenbalken, das Paar steht.',
      fahnen: [{ an: [a.x, mid, first], text: 'Spitze an der Firstschnur', dx: 70, dy: -70, ab: 4.4 }, { an: [a.x, h.y0 + 30, kz], text: 'Kerve sitzt auf dem Deckenbalken', dx: 100, dy: 100, ab: 4.4 }],
      personen: [{ nr: 1, pos: [a.x + 900, mid - 900, zo], blick: [a.x, mid - 900] }, { nr: 2, pos: [a.x + 900, mid + 900, zo], blick: [a.x, mid + 900] }],
    },
    {
      titel: 'Sofort den Fuß festschrauben', dauer: 7.5, glas: [a.sp[0], ...alle.filter((b) => b.rolle === 'DB' && Math.abs(mitte(b)[0] - a.x) < 50)], kamera: { pos: [a.x + 760, f[0][1] - 520, f[0][2] + 430], ziel: [a.x + 10, f[0][1] + 60, f[0][2] - 60] }, ohne: ['Süd'],
      text: 'Einer hält, einer schraubt: 2 Vollgewindeschrauben 8 × 300 (BF), 45° schräg durch den Sparren in den Deckenbalken. Erst Süd, dann Nord.',
      bewegungen: [...f.map((q, i) => ({ b: a.sfs[0], teil: i, start: 0.6 + i * 2.3, dauer: 2, von: [0, -212, 212] })), { b: a.sfs[1], start: 5.4, dauer: 1 }],
      masse: [{ a: [f[0][0], f[0][1], f[0][2] + 4], b: [f[1][0], f[1][1], f[1][2] + 4], text: `${cm(f[1][0] - f[0][0])} cm`, dy: -22, ab: 5 }],
      fahnen: [{ an: f[1].slice(0, 3), text: 'Vollgewindeschraube 8 × 300', chip: 'BF', dx: 120, dy: -90, ab: 2.4 }, { an: [a.x + 42, h.y0 + 60, kz - 60], text: 'Deckenbalken', chip: 'AR', dx: 120, dy: 90 }],
    },
    {
      titel: `Paar 2 bis ${kippbar}`, dauer: k6 + rest.length * takt + 1.2, kamera: weit,
      text: 'Jedes Paar gleich: liegend bauen, aufkippen, Fuß schrauben. Danach oben eine Dachlatte quer zum letzten Paar nageln, damit es nicht zurückfällt.',
      bewegungen: rest.flatMap((q, i) => {
        const t = k6 + i * takt, K = (start) => ({ kipp: { start: t + 0.25, dauer: 0.55, x: q.x, z: pz }, start, dauer: 0.2, von: [0, 0, 0] })
        return [...q.sp, ...q.fl, ...q.fln].map((b) => ({ b, ...K(t) })).concat(q.sfs.map((b) => ({ b, start: t + 0.85, dauer: 0.25 })))
      }),
      fahnen: achsen.slice(0, kippbar).map((q, i) => ({ an: [q.x, h.y0 - 600, 2850], text: String(i + 1), dx: 0, dy: 26, ab: i ? k6 + (i - 1) * takt + 0.8 : 0 })),
    },
    {
      titel: `Die letzten ${einzeln} Paare einzeln stellen`, dauer: 1 + einzeln * 1.3 + 1, kamera: { pos: [h.x1 + 2600, h.y0 - 6400, 7600], ziel: [h.x1 - 2200, h.y0 + 2800, 3500] },
      text: 'Vor dem Giebel Ost steht die Strebe im Weg, hier ist kein Platz zum Kippen. Beide Sparren einzeln aufstellen, oben aneinander lehnen, dann Laschen und Fuß befestigen.',
      bewegungen: achsen.slice(kippbar).flatMap((q, i) => {
        const t = 0.8 + i * 1.3
        return [{ b: q.sp[0], start: t, dauer: 0.5, von: [0, -200, 500] }, { b: q.sp[1], start: t + 0.25, dauer: 0.5, von: [0, 200, 500] },
          ...q.fl.map((b, k) => ({ b, start: t + 0.75, dauer: 0.25, von: [k ? 200 : -200, 0, 0] })), ...q.fln.map((b, k) => ({ b, start: t + 1, dauer: 0.2, von: [k ? 80 : -80, 0, 0] })), ...q.sfs.map((b) => ({ b, start: t + 1.05, dauer: 0.2 }))]
      }),
      fahnen: achsen.slice(kippbar).map((q, i) => ({ an: [q.x, h.y0 - 600, 2850], text: String(kippbar + i + 1), dx: 0, dy: 26, ab: 1.4 + i * 1.3 })),
    },
    {
      titel: 'Kontrolle', dauer: 5.5, kamera: { pos: [h.x0 + 500, h.y0 - 4300, 5600], ziel: [h.x0 + 1900, h.y0 + 600, 3300] }, ohne: ['Süd'],
      text: `Achsabstand an First und Traufe messen: überall 62,5 cm. Alle ${n} Paare sind unten mit je 4 Schrauben fest.`,
      masse: achsen.slice(0, 5).map((q, i) => ({ a: [q.x, h.y0 - 400, 2968], b: [achsen[i + 1].x, h.y0 - 400, 2968], text: `${cm(achsen[i + 1].x - q.x)} cm`, dy: 24, ab: i * 0.3 })),
    },
  ] }
}

function montagelatten(step, teile, h, alle) {
  const l = nachX(teile.filter((b) => b.rolle === 'MLT')), zo = boden(alle), mid = (h.y0 + h.y1) / 2
  if (l.length !== 4) return null
  const sued = l.filter((q) => q.m[1] < mid), nordl = l.filter((q) => q.m[1] > mid), b0 = sued[0].b, z = b0.teile.zyl, q0 = b0.teile.quader[0]
  const sp = nachX(alle.filter((b) => b.rolle === 'SP')), first = Math.max(...sp[0].b.profil.punkte.map((p) => p[1]))
  const innen = { pos: [h.x0 + 5900, mid + 1000, zo + 900], ziel: [h.x0 + 1900, h.y0 + 1500, zo + 780] }
  const weit = { pos: [h.x0 - 3400, h.y0 - 7400, 8800], ziel: [h.x0 + 4700, h.y0 + 2900, 3200] }
  const ende = [0, 1, 2].map((i) => q0[i] + q0[3 + i] * q0[12]), n2 = [z[1][0], z[1][1], z[1][2]]
  return { kapitel: [
    {
      titel: 'Warum dieser Schritt', dauer: 5.5, kamera: weit,
      text: 'Noch stehen die Sparren wie Dominosteine. 4 schräge Dachlatten (AZ) auf der Innenseite halten sie, bis die Windrispenbänder und Platten liegen.',
      fahnen: [{ an: [(h.x0 + h.x1) / 2, mid, first], text: 'kann noch in diese Richtung umfallen', dx: 0, dy: -70 }],
    },
    {
      titel: 'Sparren am First ausrichten', dauer: 5.5, kamera: { pos: [h.x0 - 2300, mid - 3300, first + 1500], ziel: [h.x0 + 2600, mid, first - 250] },
      text: 'Die Schnur von Giebel zu Giebel zeigt die Hausmitte. Jede Spitze genau darunter schieben und den Achsabstand 62,5 cm prüfen.',
      schnur: { a: [sp[0].m[0], mid, first + 6], b: [sp[sp.length - 1].m[0], mid, first + 6] },
      masse: [2, 4, 6].map((i, k) => ({ a: [sp[i].m[0], mid - 10, first + 8], b: [sp[i + 2].m[0], mid - 10, first + 8], text: `${cm(sp[i + 2].m[0] - sp[i].m[0])} cm`, dy: -24, ab: 0.6 + k * 0.6 })),
    },
    {
      titel: 'Erste Latte von innen schräg anhalten', dauer: 6.5, kamera: innen, ohne: ['West'],
      text: 'Südseite, Giebel West: Latte unten am ersten Sparrenpaar neben dem Giebel ansetzen und schräg nach oben führen, bis kurz unter den First.',
      bewegungen: [{ b: b0, teil: 'blech', start: 0.8, dauer: 1.8, von: [0, 300, -350] }],
      fahnen: [{ an: z[0].slice(0, 3), text: 'unten: Paar 1 am Giebel', dx: 60, dy: 100, ab: 2.8 }, { an: ende, text: 'oben: kurz unter dem First', chip: 'AZ', dx: 60, dy: -80, ab: 2.8 }],
      personen: [{ nr: 1, pos: [z[0][0] + 300, z[0][1] + 1000, zo], blick: z[0] }],
    },
    {
      titel: 'An jedem Sparren ein Nagel', dauer: 7.5, kamera: { pos: [n2[0] + 900, n2[1] + 1150, n2[2] - 330], ziel: [n2[0], n2[1] - 40, n2[2] + 20] },
      text: `Vor jedem Nagel den Abstand zum Nachbarsparren messen: 62,5 cm. Dann ein Nagel 3,1 × 90 von unten durch die Latte in den Sparren, ${z.length} Stück je Latte.`,
      bewegungen: [{ b: b0, teil: 1, start: 0.8, dauer: 1.6, von: [0, 75, -130] }, ...bereich(z.length).filter((i) => i !== 1).map((i, k) => ({ b: b0, teil: i, start: 3.2 + k * 0.6, dauer: 0.5, von: [0, 45, -78] }))],
      fahnen: [{ an: n2, text: 'Nagel 3,1 × 90 von unten', dx: 110, dy: 80, ab: 1.4 }, { an: [n2[0] - 30, n2[1] - 230, n2[2] + 60 - 130], text: 'Unterseite Sparren', chip: 'BE', dx: -120, dy: -60 }],
    },
    {
      titel: 'Die anderen 3 Latten', dauer: 6.5, glas: sp.map((q) => q.b), kamera: weit,
      text: 'Auf der Südseite kommt eine zweite Latte vom Giebel Ost, auf der Nordseite dieselben beiden. Auf jeder Dachseite laufen sie nach oben zur Mitte.',
      bewegungen: [sued[1], ...nordl].flatMap((q, i) => [{ b: q.b, teil: 'blech', start: 0.4 + i * 1.5, dauer: 0.8, von: [0, 0, -300] }, { b: q.b, teil: bereich(q.b.teile.zyl.length), start: 1.3 + i * 1.5, dauer: 0.5 }]),
      fahnen: l.map((q, i) => ({ an: q.m, text: ['West', 'West', 'Ost', 'Ost'][i], chip: 'AZ', dx: q.m[1] < mid ? -20 : 20, dy: q.m[1] < mid ? 90 : -80, ab: q === sued[0] ? 0 : 1.4 + [sued[1], ...nordl].indexOf(q) * 1.5 })),
    },
    {
      titel: 'Kontrolle', dauer: 5, kamera: weit,
      text: 'Kräftig an einem Sparren rütteln: Nichts bewegt sich. Die Latten sitzen innen und stören oben nicht, sie kommen nach den Windrispenbändern wieder weg.', glas: sp.map((q) => q.b),
    },
  ] }
}

export const DREHBUCH2 = {
  'DE.02': randbalken,
  'GW.01': giebelStaender, 'GO.01': giebelStaender, 'GW.02': giebelOberraehm, 'GO.02': giebelOberraehm,
  'DA.01': giebelsparren, 'DA.02': sparrenpaare, 'DA.03': montagelatten,
  ...DREHBUCH3,
}
