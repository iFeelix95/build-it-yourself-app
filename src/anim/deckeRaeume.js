/**
 * Decke von unten in den übrigen Räumen. Jeden Handgriff zeigt deckeRegie.js an Schlafzimmer 1; hier folgt je Raum, was wo hinkommt,
 * und einzeln nur, was dort neu ist: Löcher in den Latten, Lattenstoß, Wandecke, Manschette, Kabel durch mehrere Räume.
 */
import { cm } from './stepPlan.js'
import { cm2 } from './regieHilfe.js'
import { ZAHL } from './gkRegie.js'
import { kreis, strich } from './trinkwasserRegie.js'
import { S, buegel, linie, scheibe } from './deckeRegie.js'

const plus = (a, b, f = 1) => a.map((v, i) => v + b[i] * f), mitteVon = (q) => (q[0] + q[1]) / 2, gross = (t) => t.replace(/^./, (c) => c.toUpperCase())
const zahl = (n) => ZAHL[n] || String(n), einmal = (l) => [...new Set(l)]
const aufzaehlen = (l) => (l.length < 2 ? l.join('') : `${l.slice(0, -1).join(', ')} und ${l[l.length - 1]}`)

/** Blick von unten auf einen Ausschnitt der Decke. Lange schmale Räume von der Seite, damit sie quer im Bild liegen. */
export function blick(r, box = null, flach = 1) {
  const [bx, by] = box || [r.x, r.y], w = bx[1] - bx[0], d = by[1] - by[0], c = [mitteVon(bx), mitteVon(by)], seitlich = d > 1.5 * w, [breit, tief] = seitlich ? [d, w] : [w, d]
  const ab = tief / 2 + 1900 * flach * Math.max(0.62, (Math.max(breit, tief * 1.2) / 3500) * (breit > 6000 ? 1.18 : 1)), z = r.u - 2300 * Math.max(0.75, Math.min(1, breit / 3500))
  // Handy hochkant: an der langen Seite entlang schauen, dann füllt der Raum das Bild
  const laengs = w > d ? 0 : 1, l = Math.max(w, d), q = Math.min(w, d), h = 2350, vor = Math.max(800, Math.sqrt(Math.max(0, (q / (q > 4000 ? 0.98 : 0.8)) ** 2 - h * h))), a = (Math.atan2(h, vor) + Math.atan2(h, vor + l)) / 2, ende = laengs ? by[0] - vor : bx[1] + vor, s = laengs ? 1 : -1
  const hochkant = l > 1.3 * q ? { pos: laengs ? [c[0], ende, r.u - h] : [ende, c[1], r.u - h], ziel: laengs ? [c[0], ende + (s * h) / Math.tan(a), r.u] : [ende + (s * h) / Math.tan(a), c[1], r.u] } : undefined
  return { hochkant, pos: seitlich ? [c[0] + (r.kurz === 'FL' ? -ab : ab), c[1] - 250, z] : [c[0] - 250, c[1] - ab, z], ziel: [c[0], c[1], r.u] }
}
const nah = (p, d, [dx, dy] = [-0.5, -0.8], tief = 0.75) => ({ pos: [p[0] + dx * d, p[1] + dy * d, p[2] - tief * d], ziel: p })
/** Alles, was in diesem Raum vor dem Schritt schon hängt: Es bleibt farbig */
const bis = (r, stufe) => [r.felder.flatMap((f) => f.stuecke), [...r.bahnen, ...r.klammern, ...r.stoss, ...r.rand, ...(r.luke ? r.luke.band : []), ...(r.manschette ? [r.manschette] : [])], r.latten.flatMap((q) => [q, q.schrauben])].slice(0, stufe).flat().map((q) => q.b).concat(r.luke ? [r.luke.kasten, r.luke.deckel, ...r.luke.wechsel.map((q) => q.b)] : [])
/** Außenwand, an der man anfängt: Norden, sonst Süden */
export const vonNord = (r) => !/^(S2|WO)$/.test(r.kurz)
export const abAussen = (r, y) => (vonNord(r) ? r.y[1] - y : y - r.y[0])

/* ── DK.01 Dämmung ── */
const WOLLE = {
  S2: 'Schlafzimmer 2 hat dieselben Felder. Die Außenwand ist hier im Süden, dort anfangen. Danach das 30 cm lange Stück im Norden: Es schließt die Lücke über der Wand zwischen den beiden Zimmern. Die mittleren kommen zuletzt.',
  FL: 'Im Flur gibt es ein breites Feld und links und rechts einen Streifen bis zur Mitte der Wand. Zuerst das Stück an der Außenwand, dann das am anderen Ende, zuletzt die mittleren. Im breiten Feld sitzt die Bodentreppe: Die Dämmung stößt vorn und hinten dicht an die Querhölzer.',
  BA: 'Im Bad drei breite Felder und zwei Streifen neben den Wänden. Zuerst das Stück an der Außenwand, dann das 82,5 cm lange über der Wand zum Wohnraum. Das mittlere kommt zuletzt: So habt ihr Platz, die anderen über die Wand zu schieben.',
  WO: 'Die größte Fläche. In jedem Feld zuerst die beiden Stücke, die auf den Wänden liegen, dann die mittleren. Über dem Wohnraum passen drei ganze Stücke und ein Rest von 67,5 cm in jedes Feld, über der Küche vier ganze und ein Rest von 30 cm.',
  WF: 'Im Windfang zwei Stücke je Feld. Der Streifen an der Ostwand ist nur 11 cm breit: an einem geraden Brett entlang schneiden, dann hineindrücken.',
  TE: 'Im Technikraum kommt neben der Badwand das Lüftungsrohr durch die Decke. Die Dämmung dort rund ausschneiden, eng am Rohr. Es darf kein Spalt bleiben.',
}
function wolle(r) {
  // Was über einer Wand liegt, braucht Platz zum Schieben: zuerst die Stücke an den Enden, dann die mittleren
  const ueber = (q) => { const [lo, hi] = r.tiefe(q.m[0]); return q.y[1] > hi + 5 || q.y[0] < lo - 5 }
  const alle = r.felder.flatMap((f) => { const l = vonNord(r) ? f.stuecke : f.stuecke.slice().reverse(); return [...l.filter(ueber), ...l.filter((q) => !ueber(q))] }), takt = Math.min(0.42, 9 / alle.length), schmal = r.felder.filter((f) => f.breite < r.voll - 5)
  const hoch = (q, start) => { // außen und über Innenwänden liegt das Stück oben auf der Wand: erst im Raum hochheben, dann schieben
    const [lo, hi] = r.tiefe(q.m[0]), eng = r.luke && q.y[1] > r.luke.y[0] - 90 && q.y[0] < lo ? 0.4 : 1, v = [0, eng * (q.y[1] > hi ? hi - 60 - q.y[1] : q.y[0] < lo ? lo + 60 - q.y[0] : 0), 0] // eng: zwischen Wand und Querholz der Luke wird das Stück gestaucht
    return { b: q.b, start, dauer: 0.1, von: plus(v, [0, 0, -520]), stationen: [{ start, dauer: 0.7, lage: v }, { start: start + 0.7, dauer: 0.4, lage: [0, 0, 0] }] }
  }
  const gezeigt = einmal(schmal.map((f) => Math.round(f.breite))).map((b) => schmal.find((f) => Math.round(f.breite) === b)), rohr = r.manschette && r.manschette.m
  return [{
    titel: `${r.name}: Felder füllen`, dauer: 0.8 + alle.length * takt + 3, schnitt: S, kamera: blick(r), text: WOLLE[r.kurz] || '',
    bewegungen: alle.map((q, i) => hoch(q, 0.8 + i * takt)),
    masse: gezeigt.map((f) => ({ a: [f.x[0], mitteVon(r.tiefe(mitteVon(f.x))), r.u - 4], b: [f.x[1], mitteVon(r.tiefe(mitteVon(f.x))), r.u - 4], text: `${cm(f.breite)} cm`, dy: 34, ab: 1 + alle.length * takt })),
    fahnen: rohr ? [{ an: [rohr[0], rohr[1], r.u - 60], text: 'Lüftungsrohr', dx: 110, dy: 60, ab: 0.8 }] : [],
  }]
}

/* ── DK.02 Folie ── */
const FOLIE = {
  S2: 'Wie in Schlafzimmer 1: drei Bahnen, im Osten beginnen, jede weitere über die Kante der vorigen legen.',
  FL: 'Im Flur reicht eine einzige Bahn, 115 cm breit geschnitten. In der Mitte anfangen, zu beiden Enden glatt streichen. An der Bodentreppe die Folie noch nicht ausschneiden, das zeigt der nächste Schritt. Einen Stoß gibt es hier nicht.',
  BA: 'Im Bad drei Bahnen, im Osten beginnen. Hier entsteht die meiste Feuchte im Haus: Jeden Rand besonders sorgfältig anreiben.',
  WO: 'Im Wohnraum sechs Bahnen. Über der Küche an der Ostwand beginnen und nach Westen arbeiten. Die Wand springt zweimal: Dort bleibt die Bahn ein Stück und wird nur eingeschnitten.',
  WF: 'Im Windfang zwei Bahnen, an der Ostwand beginnen.',
  TE: 'Im Technikraum zwei Bahnen, im Osten beginnen. Die zweite trifft auf das Lüftungsrohr, wie es dort weitergeht, zeigen die nächsten Schritte.',
}
function folie(r) {
  const { x, y, u, bahnen, klammern, stoss, rand } = r, alt = bis(r, 1), out = [], je = bahnen.length > 4 ? 1.5 : 2.1, t1 = 0.6 + bahnen.length * je, t2 = t1 + stoss.length * 0.6, t3 = t2 + rand.length * 0.35
  const lang = einmal(bahnen.map((q) => cm(q.y[1] - q.y[0] + 50)))
  // Ecke, an der eine Bahn eingeschnitten wird
  const stufe = bahnen.flatMap((q) => (q.h.length > 1 && !r.luke ? [{ q, x: Math.max(...q.h.map((h) => h[0][0])) }] : []))
  out.push({
    titel: `${r.name}: Folie`, dauer: t3 + 2, schnitt: S, kamera: blick(r), farbig: alt,
    text: `${FOLIE[r.kurz] || ''} Zuschnitt ${aufzaehlen(lang)} cm lang. Dann ${stoss.length ? 'Stöße und ' : ''}Ränder verkleben.`,
    bewegungen: [
      ...bahnen.flatMap((q, i) => [{ b: q.b, start: 0.6 + i * je, dauer: je * 0.62, von: [0, 0, -280] }, { b: klammern[i].b, start: 0.6 + i * je + je * 0.66, dauer: je * 0.3, von: [0, 0, -90] }]),
      ...stoss.map((q, i) => ({ b: q.b, start: t1 + i * 0.6, dauer: 0.55, von: [0, 0, -260] })), ...rand.map((q, i) => ({ b: q.b, start: t2 + i * 0.35, dauer: 0.5, von: [0, 0, -150] })),
    ],
    masse: bahnen.map((q, i) => ({ a: [q.x[0], q.m[1] - 350 + (i % 2) * 300, u - 6], b: [q.x[1], q.m[1] - 350 + (i % 2) * 300, u - 6], text: `${Math.round((q.x[1] - q.x[0]) / 10)} cm`, dy: 30, ab: 0.6 + i * je + je * 0.6 })),
  })
  if (stufe.length) {
    const { q, x: e } = stufe[0], unten = r.tiefe(e - 40)[1], p = [e, Math.min(unten, r.tiefe(e + 40)[1]), u]
    out.push({
      titel: `${r.name}: an der Wandecke einschneiden`, dauer: 8.5, schnitt: S, kamera: nah([p[0] + 60, p[1] - 60, u], 1500, [0.45, -0.85], 0.8), farbig: [...alt, ...[...bahnen, ...klammern, ...stoss, ...rand].map((v) => v.b)],
      text: `So sieht die Stelle fertig aus. Die Bahn läuft links und rechts verschieden weit. Folie in die Ecke drücken und mit dem Messer genau von der Ecke nach außen schneiden, nie in die Fläche hinein. Genau in der Ecke bleibt leicht ein Loch: dort ein Stück Klebeband zusätzlich setzen. Das kommt ${zahl(stufe.length)}mal vor.`,
      schnur: [strich([p[0], p[1] - 4, u - 34], [p[0], p[1] - 4, u - 5], 1, 5), ...kreis([p[0], p[1] - 6, u - 6], [1, 0, 0], [0, 1, 0], 130, 1.6)],
      fahnen: [{ an: [p[0], p[1] - 10, u - 6], text: 'Ecke doppelt kleben', chip: rand[0].b.buchstabe, dx: 90, dy: 100, ab: 1.8 }, { an: [q.m[0], r.y[0] + 900, u], text: 'eine Bahn', dx: -90, dy: 60, ab: 0.8 }],
    })
  }
  if (r.luke) {
    const L = r.luke, p = [L.x[0], L.y[0], u], nb = L.band[0].b.buchstabe
    out.push({
      titel: 'Flur: Folie an der Bodentreppe ausschneiden', dauer: 9, schnitt: S, kamera: nah([p[0] + 60, p[1] + 60, u - 30], 1000, [-0.35, -0.85], 0.8), farbig: [...alt, ...[...bahnen, ...klammern, ...rand].map((v) => v.b)],
      text: 'Die Folie läuft erst über die Bodentreppe hinweg. Rund um die Öffnung alle 20 cm in Balken und Querhölzer tackern. Dann von der Mitte aus über Kreuz in die Ecken schneiden und die Folie am Kasten abschneiden. Lieber 1 cm stehen lassen als zu viel wegnehmen.',
      schnur: [strich([L.x[0], L.y[0], u - 5], [L.x[1], L.y[0], u - 5], 1, 6), strich([L.x[1], L.y[0], u - 5], [L.x[1], L.y[1], u - 5], 1.6, 6), strich([L.x[1], L.y[1], u - 5], [L.x[0], L.y[1], u - 5], 2.2, 6), strich([L.x[0], L.y[1], u - 5], [L.x[0], L.y[0], u - 5], 2.8, 6)],
      fahnen: [{ an: [L.x[0] + 150, L.y[0], u - 5], text: 'am Kasten abschneiden', dx: 60, dy: 110, ab: 1.6 }],
    }, {
      titel: 'Flur: Folie an den Kasten kleben', dauer: 9.5, schnitt: S, kamera: nah([p[0] + 60, p[1] + 60, u - 30], 800, [-0.35, -0.85], 0.8), farbig: [...alt, ...[...bahnen, ...klammern, ...rand].map((v) => v.b)],
      text: `Klebeband (${nb}) der Länge nach falten: 3 cm auf die Folie, 3 cm auf den Kasten, an allen vier Seiten. In den Ecken ein zweites Stück darüber. Das Band klebt nur am festen Kasten, nie am Deckel, der muss sich bewegen. Hier entscheidet sich, ob die Decke dicht ist.`,
      bewegungen: L.band.map((q, i) => ({ b: q.b, start: 0.8 + i * 1.4, dauer: 1.1, von: [(L.m[0] - q.m[0]) * 0.3, (L.m[1] - q.m[1]) * 0.15, -160] })),
      fahnen: [{ an: [p[0], p[1] + 200, u - 15], text: 'halb Folie, halb Kasten', chip: nb, dx: -40, dy: 110, ab: 6.4 }],
    })
  }
  if (r.manschette) {
    const m = r.manschette, p = [m.m[0], m.m[1], u], fertig = [...alt, ...[...bahnen, ...klammern, ...stoss, ...rand].map((v) => v.b)], kam = nah([p[0], p[1], u - 40], 950, [0.75, 0.75], 0.75)
    out.push({
      titel: 'Technikraum: Folie am Rohr ausschneiden', dauer: 8, schnitt: S, kamera: kam, farbig: fertig,
      text: 'Das Lüftungsrohr steht im Weg, wenn die zweite Bahn hochkommt. Vor dem Antackern die Stelle auf der Folie anzeichnen und ein Loch schneiden, höchstens 1 cm größer als das Rohr. Von der Kante bis zum Loch einmal aufschneiden, dann passt die Bahn um das Rohr.',
      schnur: [...kreis([p[0], p[1], u - 6], [1, 0, 0], [0, 1, 0], 88, 1), strich([p[0], p[1] - 44, u - 6], [p[0], r.y[0], u - 6], 2.2, 4)],
      fahnen: [{ an: [p[0] + 44, p[1], u - 5], text: 'höchstens 1 cm Luft', dx: 100, dy: -60, ab: 1.6 }, { an: [p[0], mitteVon([p[1] - 44, r.y[0]]), u - 5], text: 'Schnitt, wird überklebt', dx: 80, dy: 110, ab: 2.8 }],
    }, {
      titel: 'Technikraum: Manschette über das Rohr', dauer: 8.5, schnitt: S, kamera: kam, farbig: fertig,
      text: `Schnitt zukleben. Dann die Manschette (${m.b.buchstabe}, 20 × 20 cm) von unten über das Rohr ziehen, bis sie flach an der Folie liegt. Vom Rohr nach außen anreiben, keine Falte lassen. Das ist die einzige Stelle im Haus, an der etwas durch die Folie geht.`,
      bewegungen: [{ b: m.b, start: 0.8, dauer: 3, von: [0, 0, -330] }],
      masse: [{ a: [m.x[0], m.y[1] + 6, u - 5], b: [m.x[1], m.y[1] + 6, u - 5], text: '20 cm', dy: 34, ab: 4.4 }],
      fahnen: [{ an: [m.x[1] - 30, m.y[1] - 30, u - 5], text: 'faltenfrei anreiben', chip: m.b.buchstabe, dx: 90, dy: -70, ab: 4.8 }],
    })
  }
  return out
}

/* ── DK.04 Latten ── */
const LATTEN = {
  S2: 'Die Maße zählen ab der Außenwand im Süden.',
  FL: 'Der Flur ist nur 115 cm breit, die Latten sind kurz und greifen in zwei Balken. Neben der Bodentreppe hängt links und rechts nur ein kurzes Stück an einem Balken, dafür mit zwei Schrauben. Die Maße am Bau prüfen, der Deckel muss frei aufgehen.',
  BA: 'Vier Latten liegen dichter zusammen: Daran laufen später acht Kabel nebeneinander zum Technikraum.',
  WO: 'Die Maße zählen ab der Südwand. Die langen Latten bestehen aus zwei Stücken, über der Küche kommen zwei kurze dazu.',
  WF: 'Der Abstand zur Wand zum Wohnraum ist kleiner als sonst, dort kommen keine Kabel aus der Wand.',
  TE: 'Rechts, über dem Zählerplatz, bleiben 15 cm frei. Zwei Latten beginnen erst neben dem Lüftungsrohr.',
}
/** Abstände der Lattenmitten ab der Außenwand, jede Reihe einmal */
export const reihen = (r) => { const y = einmal(r.latten.map((q) => Math.round(q.m[1]))); return (vonNord(r) ? y : y.reverse()).map((v) => ({ y: v, ab: abAussen(r, v), latten: r.latten.filter((q) => Math.abs(q.m[1] - v) < 2) })) }
function latten(r, nr) {
  const { u, xs, latten: l } = r, alt = bis(r, 2), out = [], n = l[0].b.buchstabe, ns = l[0].schrauben.b.buchstabe, rh = reihen(r), dick = l[0].z[1] - l[0].z[0], mitLoch = l.filter((q) => q.loecher.length), takt = Math.min(1, 11 / l.length)
  const koepfe = (q) => [...q.schrauben.h.keys()]
  let gebohrt = null // diese Latte liegt schon auf dem Boden, wenn die anderen drankommen
  if (r.kurz === 'FL') {
    const q = mitLoch.slice().sort((a, b) => b.loecher.length - a.loecher.length)[0], ab = [0, 0, -1250], p = q.loecher.map((v) => plus([v[0], q.y[0] - 1, v[2]], ab)), w = q.x[0], z = q.z.map((v) => v + ab[2])
    gebohrt = q
    out.push({
      titel: 'Löcher bohren, bevor die Latte hängt', dauer: 11, schnitt: S, kamera: { pos: [mitteVon(q.x) - 100, q.y[0] - 950, z[1] + 420], ziel: [mitteVon(q.x), q.m[1], z[0]] }, farbig: alt,
      text: `Neu ab hier: Manche Kabel laufen quer zu den Latten. Dafür kommen Löcher von 12 mm durch die 6 cm breite Seite, auf halber Höhe. Auf dem Boden oder Arbeitsbock bohren, solange ihr gut herankommt. Wo sie sitzen, steht unter „Maße“, immer ab dem linken Ende der Latte. Mindestens 3 cm Abstand zu jeder Schraube.`,
      bewegungen: [{ b: q.b, start: 0.3, dauer: 0.1, von: ab, stationen: [{ start: 0.4, dauer: 1, lage: ab }, { kapitel: nr + 1, start: 0.8 + l.indexOf(q) * takt, dauer: takt * 0.6, lage: [0, 0, 0] }] }],
      schnur: p.flatMap((v, i) => [...kreis(v, [1, 0, 0], [0, 0, 1], 20, 1.6 + i), ...scheibe(v, 2 + i, [1, 0, 0])]),
      masse: p.map((v, i) => ({ a: [w, q.y[0] - 2, z[1] + 14 + i * 75], b: [v[0], q.y[0] - 2, z[1] + 14 + i * 75], text: `${cm(v[0] - w)} cm`, dy: -14, ab: 2 + i })),
    })
  }
  const lang = einmal(l.map((q) => cm(q.x[1] - q.x[0]))), bohren = mitLoch.length ? ` ${gross(zahl(mitLoch.length))} davon ${mitLoch.length > 1 ? 'bekommen' : 'bekommt'} vorher Löcher für Kabel.` : ''
  out.push({
    titel: `${r.name}: ${zahl(l.length)} Latten`, dauer: 0.8 + l.length * takt + 2.6, schnitt: S, kamera: blick(r), farbig: alt,
    text: `${LATTEN[r.kurz] || ''} ${gross(zahl(l.length))} Latten (${n}), ${lang.length > 3 ? 'Längen stehen unter „Maße“' : `${aufzaehlen(lang)} cm lang`}.${bohren} Je Balken eine Schraube 6 × 100 (${ns}).`,
    bewegungen: l.flatMap((q, i) => [...(q === gebohrt ? [] : [{ b: q.b, start: 0.8 + i * takt, dauer: takt * 0.6, von: [0, 0, -420] }]), ...koepfe(q).map((k, j) => ({ b: q.schrauben.b, teil: k, start: 0.8 + i * takt + takt * 0.6 + j * 0.05, dauer: 0.35, von: [0, 0, -130] }))]),
    masse: rh.map((q, i) => ({ q, v: i ? rh[i - 1] : null })).map(({ q, v }, i) => { const X = Math.max(...q.latten.map((k) => k.x[1])) - 260 - (r.kurz === 'WO' ? (i % 4) * 620 : (i % 2) * 220); return { a: [X, v ? v.y : vonNord(r) ? r.y[1] : r.y[0], u - dick - 3], b: [X, q.y, u - dick - 3], text: cm(v ? Math.abs(q.y - v.y) : q.ab), dx: 34, ab: 1.4 + l.length * takt + i * 0.06 } }),
  })
  const stoss = l.map((q) => [q, l.find((p) => p !== q && Math.abs(p.m[1] - q.m[1]) < 2 && Math.abs(p.x[0] - q.x[1]) < 2)]).filter(([, p]) => p)
  if (stoss.length) {
    const [q, p] = stoss[Math.floor(stoss.length / 2)], v = [q.x[1], q.m[1], u - dick], nb = [q, p].flatMap((k) => k.schrauben.h.map((h) => mitteVon(h[0]))).sort((a, b) => Math.abs(a - v[0]) - Math.abs(b - v[0])).slice(0, 2)
    out.push({
      titel: 'So stoßen zwei Latten zusammen', dauer: 7.5, schnitt: S, kamera: { pos: [v[0] - 200, v[1] - 480, v[2] - 330], ziel: v }, farbig: [...alt, ...l.flatMap((k) => [k.b, k.schrauben.b])],
      text: `Der Stoß liegt genau unter der Mitte eines Balkens. Jedes Lattenende bekommt eine eigene Schraube, ${cm2(Math.abs(nb[0] - v[0]))} cm vom Ende. Hier unbedingt vorbohren, sonst reißt das Holz. Von Reihe zu Reihe liegt der Stoß unter einem anderen Balken.`,
      masse: nb.map((k, i) => ({ a: [v[0], v[1] - 34, v[2] - 2], b: [k, v[1] - 34, v[2] - 2], text: cm2(Math.abs(k - v[0])), dy: 26, dx: i ? 24 : -24, ab: 1.4 })),
      fahnen: [{ an: v, text: 'Stoß unter dem Balken', chip: n, dx: 100, dy: -90, ab: 0.8 }],
    })
  }
  return out
}

/* ── TG.04 Kabel ── */
/** Wohin jedes Kabelstück gehört; art: Licht, Netz oder Strom */
export const KABEL = {
  'S2:W14 K7': ['Licht', 'Leuchte Schlafzimmer 2'], 'S2:W14 K8': ['Licht', 'Lichtschalter am Bett'],
  'FL:W15 K5': ['Licht', 'Flurleuchte Süd'], 'FL:Licht 2': ['Licht', 'Flurleuchte Süd bis Nord'],
  WLAN: ['Netz', 'WLAN-Sender im Flur'], 'W14 K11': ['Netz', 'Schreibtisch Schlafzimmer 2, linke Dose'], 'W14 K12': ['Netz', 'Schreibtisch Schlafzimmer 2, rechte Dose'],
  'AW K4': ['Netz', 'Schreibtisch Schlafzimmer 1, rechte Dose'], 'AW K5': ['Netz', 'Schreibtisch Schlafzimmer 1, linke Dose'],
  'W14 K1': ['Strom', 'Strom Schlafzimmer 1'], 'W14 K5': ['Strom', 'Strom Schlafzimmer 2'], 'W15 K1': ['Strom', 'Strom Flur und Badlicht'],
  'BA:W15 K3': ['Licht', 'Leuchte Bad'], 'BA:W18 K4': ['Licht', 'Badleuchte bis Spiegelleuchte'],
  'WO:W15 K7': ['Licht', 'Leuchte Wohnen'], 'WO:AW K20': ['Licht', 'Leuchte Wohnen bis Schalter Küche'], 'WO:Leselicht': ['Licht', 'Leuchte Leseecke'], 'WO:AW K21': ['Licht', 'Leuchte Küche'], 'WO:Esstisch': ['Licht', 'Leuchte Esstisch'],
  'WO:AW K19': ['Strom', 'Strom Lichtschalter Küche'], 'WO:AW K11': ['Strom', 'Strom Steckdosen Arbeitsplatte'], 'WO:AW K16': ['Strom', 'Strom Spülmaschine'], 'WO:AW K17': ['Strom', 'Strom Herd'], 'WO:AW K18': ['Strom', 'Strom Backofen'],
  'WF:AW K25': ['Licht', 'Leuchte Windfang'], 'WF:AW K26': ['Netz', 'Türsprechstelle'], 'WF:AW K23': ['Strom', 'Strom Lichtschalter Haustür'],
  'TE:W18 K1': ['Strom', 'Strom Waschmaschine'], 'TE:W18 K2': ['Strom', 'Strom Trockner'], 'TE:W18 K3': ['Strom', 'Strom Ventile der Fußbodenheizung'], 'TE:W18 K5': ['Strom', 'Strom Handtuchheizkörper'], 'TE:W16 K1': ['Strom', 'Strom Wohnraum'], 'TE:W16 K3': ['Strom', 'Strom Lichtschalter Technikraum'], 'TE:W16 K4': ['Netz', 'Fernseher'], 'TE:W19 K1': ['Strom', 'Strom Steckdosen Technikraum'], 'TE:W19 K4': ['Strom', 'Strom Hydraulikturm der Wärmepumpe'], 'TE:Licht': ['Licht', 'Leuchte Technikraum'],
}
export const kabelInfo = (r, k) => KABEL[`${r.kurz}:${k.id}`] || KABEL[k.id] || ['Strom', k.id]
/** Kapitel je Raum: [Titel, Kabel in Reihenfolge, Text] */
const LEGEN = {
  S2: [['Licht und Schalter', ['W14 K7', 'W14 K8'], 'Beide Rollen hängen an der Wand zum Flur. Das erste Kabel geht zur Leuchte, dort 25 cm hängen lassen. Das zweite läuft quer durch das Zimmer bis zur Außenwand und dort hinunter zu den Schaltern am Bett. Die Enden, die aus der Außenwand kommen, gehören zum selben Kabel: nicht schneiden.']],
  FL: [
    ['zwei Leuchten', ['W15 K5', 'Licht 2'], 'Das Kabel vom Schalter endet an der südlichen Leuchte. Von dort führt ein zweites an der Bodentreppe vorbei durch {Licht 2} Löcher in den Latten zur nördlichen Leuchte. An jeder Leuchte 25 cm hängen lassen.'],
    ['Netzwerk aus Schlafzimmer 2', ['W14 K11', 'W14 K12'], 'Beide Rollen hängen im Süden an der Wand. Die Kabel laufen erst an der Latte entlang, dann durch die Löcher nach Norden und dort durch die Wand ins Bad. Zu zweit: Einer schiebt, einer zieht. Netzwerkkabel nie knicken.'],
    ['Netzwerk aus Schlafzimmer 1 und WLAN', ['AW K4', 'AW K5', 'WLAN'], 'Zwei Rollen hängen seit Schlafzimmer 1 hier. Dazu kommt ein Kabel vom WLAN-Sender in der Mitte des Flurs. Alle drei gehen durch die Wand ins Bad.'],
    ['Strom für die Schlafzimmer', ['W14 K5', 'W14 K1'], 'Die beiden Stromkabel kommen aus der Wand zu den Schlafzimmern. Eines geht durch ein Loch auf die andere Seite der Latte. Beide weiter ins Bad.'],
  ],
  BA: [
    ['fünf Netzwerkkabel', ['W14 K11', 'W14 K12', 'AW K4', 'WLAN', 'AW K5'], 'Fünf Netzwerkkabel aus dem Flur laufen geradeaus durch das Bad. An einer Lattenseite liegen bis zu zwei übereinander. Zuerst das untere einlegen, dann das obere.'],
    ['drei Stromkabel', ['W15 K1', 'W14 K5', 'W14 K1'], 'Dazu drei Stromkabel. Eines beginnt hier an der Wand zum Flur, zwei kommen aus dem Flur. Alle acht Kabel gehen durch die Wand in den Technikraum.'],
    ['Leuchte und Spiegel', ['W15 K3', 'W18 K4'], 'Das Kabel vom Schalter endet an der Deckenleuchte, ein zweites führt von dort zur Spiegelleuchte. An der Leuchte beide 25 cm hängen lassen.'],
  ],
  WO: [
    ['Leuchten im Wohnraum', ['W15 K7', 'AW K20', 'Leselicht'], 'An der Leuchte Wohnen treffen sich drei Kabel: eines vom Schalter im Flur, eines weiter zum zweiten Schalter in der Küche, eines zur Leseecke. Alle drei Enden dort 25 cm hängen lassen und beschriften.'],
    ['Leuchten Küche und Esstisch', ['AW K21', 'Esstisch'], 'Vom Schalter in der Küche zur Küchenleuchte, von dort weiter über den Esstisch. Das Kabel geht durch {Esstisch} Löcher in den Latten.'],
    ['Strom für Arbeitsplatte, Spülmaschine und Schalter', ['AW K19', 'AW K11', 'AW K16'], 'Drei Rollen hängen in der Ecke am Fenster zum Windfang hin. Die Kabel laufen nach Westen, durch die Wand und hängen dann im Technikraum.'],
    ['Strom für Herd und Backofen', ['AW K17', 'AW K18'], 'Das Herdkabel ist dicker und steifer, in weiten Bögen legen. Beide laufen erst nach Westen, dann durch die Löcher in den Latten nach Norden und durch die Wand in den Technikraum.'],
  ],
  WF: [['drei Kabel', ['AW K25', 'AW K26', 'AW K23'], 'Eines geht zur Leuchte. Die Leitung der Türsprechstelle läuft geradeaus durch die Wand in den Technikraum. Der Strom für die Schalter an der Haustür führt durch die Löcher in den Latten nach Süden und erst dort durch die Wand.']],
  TE: [
    ['Netzwerkkabel zum Zählerplatz', ['W14 K11', 'W14 K12', 'AW K4', 'WLAN', 'AW K5'], 'Die fünf Netzwerkkabel aus dem Bad laufen geradeaus bis vor die Wand zum Windfang. Dort biegen sie im freien Streifen nach links ab und hängen über dem Platz für den Netzwerkkasten herunter. Jedes sofort beschriften, später sehen alle gleich aus.'],
    ['Stromkabel aus dem Bad', ['W15 K1', 'W14 K5', 'W14 K1'], 'Die drei Stromkabel aus dem Bad biegen im freien Streifen nach rechts ab, zum Zählerschrank. Merkt euch: Strom liegt unten und geht nach rechts, Netzwerk liegt darüber und geht nach links.'],
    ['Waschmaschine, Trockner, Heizung', ['W18 K2', 'W18 K1', 'W18 K3', 'W18 K5'], 'Vier Kabel kommen hier aus der Badwand. Zwei davon laufen erst durch die Löcher in den Latten, alle enden über dem Zählerschrank.'],
    ['Wohnraum und Licht', ['W16 K1', 'Licht'], 'Das Kabel für den Wohnraum führt um das Lüftungsrohr herum. Das Lichtkabel geht vom Zählerplatz zur Leuchte. Der Schalter dafür ist schon in der Wand verkabelt.'],
    ['Kabel aus den Wänden daneben', ['W16 K3', 'W19 K1', 'W19 K4', 'W16 K4'], 'Vier Kabel kommen gleich hier aus den Wänden und haben es nicht weit. Drei Stromkabel hängen danach über dem Zählerschrank, das Netzwerkkabel vom Fernseher geht im Streifen nach links zum Netzwerkkasten.'],
  ],
}
const NACH = { FL: 'ins Bad', BA: 'in den Technikraum', WO: 'in den Technikraum', WF: 'in den Technikraum' }
/** Löcher durch die Wand zum nächsten Raum: Punkt auf der Wandfläche dieses Raums, von der Außenwand her sortiert */
export function wandLoecher(r) {
  return r.kabel.filter((k) => k.durch).map((k) => {
    const w = k.ende[0] > r.x[1] ? r.x[1] : Math.min(...r.bahnen.flatMap((q) => q.h).map((h) => h[0][0]).filter((v) => v > k.ende[0])), quer = k.p.map((p, i) => (i > 0 && (p[0] - w) * (k.p[i - 1][0] - w) <= 0 ? i : -1)).filter((i) => i > 0), innen = quer.find((i) => Math.abs(k.p[i][1] - k.ende[1]) < 60) ?? quer[quer.length - 1] ?? -1 // sonst knickt das Kabel erst hinter der Wand ab
    return { k, p: [w, innen > 0 ? k.p[innen][1] : k.ende[1], k.ende[2] > r.u - 60 ? k.ende[2] : r.u - 36], seite: Math.sign(k.ende[0] - w) }
  }).sort((a, b) => b.p[1] - a.p[1])
}
/** Wand, ab der die Wandlöcher gemessen werden, und das Maß dazu */
export const lochWand = (r) => ({ WF: 'Innenwand Süd', WO: 'Innenwand Nord' }[r.kurz] || 'Außenwand')
export const lochAb = (r, p) => { const [a, b] = r.tiefe(p[0] + (p[0] >= r.x[1] - 1 ? -30 : 30)); return r.kurz === 'WF' ? p[1] - a : b - p[1] }
/** Rauchmelder (Batterie, ohne Kabel) aus dem Elektroplan; im Flur und Windfang um 8 bzw. 10 cm verschoben, frei von Kabeln */
export const RAUCHMELDER = { '': [17600, 6400], S2: [18000, 1300], FL: [19450, 4600], WO: [21100, 1700], WF: [25400, 5600] }

/** Kabel wächst von der Rolle aus durch Schellen und Löcher bis zu seinem Ende */
const ziehen = (k, start, dauer) => ({ b: k.b, start, dauer: 0.2, von: [0, 0, 0], kurve: { laenge: k.l, f: (s, rest) => k.at(Math.min(s, k.l - rest)), stationen: [{ start, dauer, von: k.l * 0.985, bis: 0 }] } })

function kabelRaum(r) {
  const { u, latten: l, schellen, kabel } = r, alt = bis(r, 3), dick = l[0].z[1] - l[0].z[0], out = [], takt = Math.min(0.2, 6 / schellen.length), art = (a) => kabel.filter((k) => kabelInfo(r, k)[0] === a), je = ['Licht', 'Netz', 'Strom'].map((a) => art(a).length)
  const satz = aufzaehlen([je[0] && `${zahl(je[0])} für Licht`, je[1] && `${zahl(je[1])} fürs Netzwerk`, je[2] && `${zahl(je[2])} für Strom`].filter(Boolean))
  out.push({
    titel: `${r.name}: ${zahl(kabel.length)} Kabel, ${schellen.length} Schellen`, dauer: 0.8 + kabel.length * 0.3 + schellen.length * takt + 2.4, schnitt: S, kamera: blick(r), farbig: alt,
    text: `Hier laufen ${zahl(kabel.length)} Kabelstücke: ${satz}. Zuerst alle Schellen (${schellen[0].b.buchstabe}) seitlich an die Latten schrauben, der Bügel bleibt noch ab. Liegen zwei Kabel übereinander, sitzen ihre Schellen versetzt.`,
    schnur: kabel.flatMap((k, i) => linie(k, 0.6 + i * 0.3)),
    bewegungen: schellen.flatMap((q, i) => [{ b: q.b, teil: 'unten', start: 1 + kabel.length * 0.3 + i * takt, dauer: 0.5, von: plus([0, 0, -160], q.weg, 20) }, { b: q.b, teil: 'schraube', start: 1.5 + kabel.length * 0.3 + i * takt, dauer: 0.4, von: plus([0, 0, 0], q.weg, 60) }]),
  })
  const loch = wandLoecher(r)
  if (loch.length) {
    const y = loch.map((q) => q.p[1]), m = mitteVon([Math.min(...y), Math.max(...y)]), s = loch[0].seite, w = loch[0].p[0], weit = Math.max(500, (Math.max(...y) - Math.min(...y)) * 1.25), eng = Math.min(...y.slice(1).map((v, i) => y[i] - v))
    out.push({
      titel: `${r.name}: ${zahl(loch.length)} Löcher ${NACH[r.kurz] || 'in den Nachbarraum'}`, dauer: 4 + loch.length * 0.8 + 2, schnitt: S, kamera: { pos: [w - s * weit * 1.25, m - weit * 0.35, u - weit * 0.42], ziel: [w, m, u - 60] }, farbig: alt,
      text: `Je Kabel ein Loch 12 mm waagerecht durch das oberste Holz der Wand, ${cm2(u - loch[0].p[2])} cm unter den Balken. Alle Abstände ab der ${{ WO: 'Wand zum Windfang', WF: 'Wand zum Wohnraum' }[r.kurz] || 'Außenwand'} stehen unter „Maße“. Von Lochmitte zu Lochmitte sind es mindestens ${cm(eng)} cm.${r.kurz === 'WF' ? ' Hier ist es in der Ecke eng: langen Bohrer leicht schräg ansetzen.' : ''} Vorher auf der anderen Seite nachsehen, dass nichts im Weg ist.`,
      schnur: loch.flatMap((q, i) => { const p = [w - s * 3, q.p[1], q.p[2]]; return [...kreis(p, [0, 1, 0], [0, 0, 1], 22, 0.8 + i * 0.2), ...scheibe(p, 2.4 + i * 0.8)] }),
      masse: [{ a: [w - s * 4, loch[0].p[1] + 45, u], b: [w - s * 4, loch[0].p[1] + 45, loch[0].p[2]], text: `${cm2(u - loch[0].p[2])} cm`, dx: 60, ab: 1.4 }],
      fahnen: [loch[0], loch[loch.length - 1]].filter((q, i, a) => a.indexOf(q) === i).map((q, i) => ({ an: [w - s * 3, q.p[1], q.p[2]], text: `${cm(lochAb(r, q.p))} cm`, dx: (i ? 100 : -100) * s, dy: 110, ab: 2.6 + i * 1.4 })),
    })
  }
  for (const [t, ids, roh] of LEGEN[r.kurz] || []) {
    const text = roh.replace(/\{(.+?)\}/, (_, id) => { const k = kabel.find((q) => q.id === id); return k ? zahl(k.loecher.length) : 'die' }) // Zahl der Löcher aus dem Modell
    const ks = ids.map((i) => kabel.find((k) => k.id === i)).filter(Boolean), start = [], pkt = ks.flatMap((k) => k.p.filter((p) => p[0] > r.x[0] - 100 && p[0] < r.x[1] + 100))
    let z = 0.6
    const box = [0, 1].map((i) => { const v = pkt.map((p) => p[i]), a = Math.min(...v), b = Math.max(...v), rand = Math.max(0, 1300 - (b - a)) / 2 + 150; return [Math.max(r.x[0] * (i ? 0 : 1) + (i ? r.y[0] : 0) - 100, a - rand), Math.min((i ? r.y[1] : r.x[1]) + 100, b + rand)] })
    const bewegungen = ks.flatMap((k) => { const d = Math.max(1.4, Math.min(3.4, k.l / 1600)), b = Math.min(0.12, 1 / Math.max(1, k.schellen.length)); start.push(z); const q = [ziehen(k, z, d), ...buegel(k, z + d * 0.9, b)]; z += d + k.schellen.length * b * 0.6 + 0.3; return q })
    const lampen = ks.flatMap((k) => [k.p[0], k.ende].filter((p) => p[2] < u - 200 && r.kurz !== 'TE' && p[0] > r.x[0] && p[0] < r.x[1] && !(k.durch && p === k.ende))).filter((p, i, a) => a.findIndex((q) => Math.hypot(q[0] - p[0], q[1] - p[1]) < 150) === i)
    out.push({
      titel: `${r.name}: ${t}`, dauer: z + 1.8, schnitt: S, kamera: blick(r, box), farbig: alt, text, bewegungen, schnur: ks.flatMap((k, i) => linie(k, (start[i + 1] ?? z) - 0.2)),
      fahnen: [...ks.slice(0, 5).map((k, i) => { const p = k.at(k.l * (0.3 + 0.1 * i)); return { an: p, text: kabelInfo(r, k)[1], chip: k.b.buchstabe, dx: (i % 2 ? 1 : -1) * 70, dy: (i % 2 ? -1 : 1) * (70 + 34 * Math.floor(i / 2)), ab: start[i] + 0.3, bis: ks.length > 2 ? (start[i + 1] ?? z + 2) : undefined } }), ...(ks.length <= 2 ? lampen.slice(0, 3).map((p) => ({ an: p, text: '25 cm hängen lassen', dx: -110, dy: 90, ab: z })) : [])],
    })
  }
  if (r.kurz === 'TE') {
    const p = kabel.filter((k) => k.licht && k.id !== 'Licht').map((k) => k.ende), m = [0, 1, 2].map((i) => mitteVon([Math.min(...p.map((q) => q[i])), Math.max(...p.map((q) => q[i]))]))
    out.push({
      titel: 'Zählerplatz: bündeln und beschriften', dauer: 11, schnitt: S, kamera: { pos: [m[0] - 1900, m[1] - 300, u - 1000], ziel: [m[0], m[1], u - 350] }, farbig: alt,
      text: 'Rechts hängen die Stromkabel für den Zählerschrank, links die Netzwerkkabel für den Netzwerkkasten. Im Streifen vor der Wand gibt es keine Latte für Schellen: Kabel dort alle 30 cm mit Kabelbindern bündeln und an die Lattenenden binden, Strom und Netzwerk getrennt. Jedes Ende 2,5 m lang lassen, aufrollen und beschriften. Der Elektrobetrieb sieht alles an, bevor die Decke zugeht.',
      fahnen: [['Strom', 'Stromkabel', 90], ['Netz', 'Netzwerkkabel', -90]].map(([w, text, dx], i) => { const q = kabel.filter((k) => k.licht && k.id !== 'Licht' && kabelInfo(r, k)[0] === w).map((k) => k.ende); return { an: [m[0], q.reduce((s, v) => s + v[1], 0) / q.length, q[0][2] + 250], text, dx, dy: 90, ab: 1 + i * 1.2 } }),
    })
  }
  return out
}

const TEIL = { 'DK.01': wolle, 'DK.02': folie, 'DK.04': latten, 'TG.04': kabelRaum }
/** Kapitel eines weiteren Raums, nr = Nummer des ersten */
export const raumKapitel = (schritt, r, nr) => TEIL[schritt](r, nr)
