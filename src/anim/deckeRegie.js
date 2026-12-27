/**
 * Drehbuch Decke von unten: DK.01 Dämmung, DK.02 Dampfbremsfolie, DK.04 Latten, TG.04 Kabel unter der Decke. Alle vier Schritte
 * spielen in einer Szene (Modul DK). Raum, Balken, Bahnen, Latten und Kabelwege kommen aus den Bauteilen (hsb_decke.py), Revit-mm.
 */
import { cm } from './stepPlan.js'
import { box, cm2, raender } from './regieHilfe.js'
import { kabelWeg } from './elektroRegie.js'
import { ZAHL } from './gkRegie.js'
import { kreis, strich } from './trinkwasserRegie.js'
import { RAUCHMELDER, raumKapitel } from './deckeRaeume.js'
import { luke } from './lukeRegie.js'

export const ROH = -15 // Oberkante Bodenplatte
const plus = (a, b, f = 1) => a.map((v, i) => v + b[i] * f), mitteVon = (q) => (q[0] + q[1]) / 2, zahl = (n) => ZAHL[n] || String(n)
const einmal = (l) => [...new Set(l)].sort((a, b) => a - b)

/** Räume in der Reihenfolge der Arbeit; Kürzel stehen im Namen der Kabel-Familien (…-DECKE-FL-W14-K11), der erste Raum hat keins */
const FOLGE = ['', 'S2', 'FL', 'BA', 'WO', 'WF', 'TE']
export const RAUM = { '': 'Schlafzimmer 1', S2: 'Schlafzimmer 2', FL: 'Flur', BA: 'Bad', WO: 'Wohnen und Küche', WF: 'Windfang', TE: 'Technikraum' }
const fertig = new WeakMap()

/** Alle Räume mit Decke von unten, je Raum alles, was Drehbuch und Zeichnung brauchen; leer ohne Deckenteile im Export */
export function decken(exp) {
  if (!fertig.has(exp)) fertig.set(exp, raeumeVon(exp))
  return fertig.get(exp)
}
/** Der Raum, an dem jeder Handgriff einzeln gezeigt wird; null ohne Deckenteile im Export */
export const decke = (exp) => decken(exp)[0] || null

function raeumeVon(exp) {
  const art = (r) => exp.bauteile.filter((b) => b.rolle === r).map((b) => { const h = raender(b), q = [0, 1, 2].map((i) => [Math.min(...h.map((c) => c[i][0])), Math.max(...h.map((c) => c[i][1]))]); return { b, h, x: q[0], y: q[1], z: q[2], m: q.map(mitteVon) } })
  const alle = Object.fromEntries(['DKD', 'DKF', 'DKC', 'DKB', 'DKL', 'DKS', 'DKH', 'DKK', 'MAN'].map((r) => [r, art(r)]))
  if (!alle.DKF.length || !alle.DKL.length) return []
  const holz = exp.bauteile.filter((b) => b.modul === 'DE' && b.lage && /^(DB|RB)$/.test(b.rolle)).map((b) => ({ b, ...box(b) }))
  // Ein Raum = Folienbahnen, die sich überlappen. Zwischen zwei Räumen steht eine Wand.
  const gruppen = []
  for (const q of alle.DKF) {
    const an = gruppen.filter((g) => g.some((p) => p.h.some((a) => q.h.some((c) => a[0][0] < c[0][1] - 1 && c[0][0] < a[0][1] - 1 && a[1][0] < c[1][1] - 1 && c[1][0] < a[1][1] - 1))))
    for (const g of an) gruppen.splice(gruppen.indexOf(g), 1)
    gruppen.push([q, ...an.flat()])
  }
  const flaeche = (g, x, y) => Math.max(...g.map((p) => p.h.reduce((s, [a, c]) => s + Math.max(0, Math.min(a[1], x[1]) - Math.max(a[0], x[0])) * Math.max(0, Math.min(c[1], y[1]) - Math.max(c[0], y[0])), 0)))
  const kurz = (b) => (b.familie.orte[0][0].match(/-DECKE-(S2|FL|BA|WO|WF|TE)-/) || [0, ''])[1]
  const kabel = alle.DKK.map((q) => ({ ...q, kurz: kurz(q.b), id: q.b.familie.orte[0][0].replace(/^.*-DECKE-(?:(?:S2|FL|BA|WO|WF|TE)-)?/, '').replace('-', ' '), ...kabelWeg(q.b, exp) }))
  const innen = (g, q) => flaeche(g, [q.m[0] - 5, q.m[0] + 5], [q.m[1] - 5, q.m[1] + 5]) > 0
  const raeume = gruppen.map((g) => { const k = kabel.find((c) => { const p = c.at(c.l / 2); return flaeche(g, [p[0] - 5, p[0] + 5], [p[1] - 5, p[1] + 5]) > 0 }); return { g, kurz: k ? k.kurz : '?' } }).sort((p, q) => FOLGE.indexOf(p.kurz) - FOLGE.indexOf(q.kurz))
  // Dämmstücke reichen bis über die Wände: Sie gehören dem Raum mit der größeren Fläche, bei Gleichstand dem späteren
  const wolleVon = (q) => raeume.reduce((a, r) => { const f = flaeche(r.g, q.x, q.y); return f > 0 && f > a.f - 1 ? { r, f } : a }, { f: 0 }).r
  return raeume.map((r) => raumTeile(r, { alle, L: luke(exp), holz, kabel: kabel.filter((k) => k.kurz === r.kurz), wolle: alle.DKD.filter((q) => wolleVon(q) === r), in: (l) => l.filter((q) => innen(r.g, q)) }))
}

function raumTeile({ g, kurz }, { alle, L, holz, kabel, wolle, in: im }) {
  const bahnen = g.slice().sort((p, q) => q.x[1] - p.x[1]), latten = im(alle.DKL).sort((p, q) => q.m[1] - p.m[1] || p.x[0] - q.x[0])
  const x = [Math.min(...bahnen.map((q) => q.x[0])), Math.max(...bahnen.map((q) => q.x[1]))], y = [Math.min(...bahnen.map((q) => q.y[0])), Math.max(...bahnen.map((q) => q.y[1]))]
  const balken = holz.filter((q) => q.b.rolle === 'DB' && q.lo[0] > x[0] - 50 && q.hi[0] < x[1] + 50 && q.lo[1] < y[1] && q.hi[1] > y[0]).sort((p, q) => p.x - q.x), u = Math.min(...balken.map((q) => q.lo[2]))
  const xs = einmal(balken.map((q) => q.x))
  // Felder von West nach Ost, je Feld die Stücke von Nord nach Süd
  const felder = einmal(wolle.map((q) => q.x[0])).map((v, i) => { const s = wolle.filter((q) => q.x[0] === v).sort((p, q) => q.m[1] - p.m[1]); return { nr: i + 1, x: s[0].x, breite: s[0].x[1] - s[0].x[0], stuecke: s } })
  // Bodenluke in diesem Raum: Folie und Band laufen um die Öffnung, das ist weder Wand noch Bahnstoß
  const oeffnung = L && bahnen.some((q) => [q.x, q.y].every(([v, w], i) => v < [L.x, L.y][i][0] && w > [L.x, L.y][i][1])) ? L : null
  const voll = Math.max(...felder.map((f) => f.breite)), baender = im(alle.DKB), anLuke = (q) => oeffnung && [0, 1].every((i) => [q.x, q.y][i][0] > [oeffnung.x, oeffnung.y][i][0] - 80 && [q.x, q.y][i][1] < [oeffnung.x, oeffnung.y][i][1] + 80), band = baender.filter((q) => !anLuke(q))
  /** lichter Raum in Nord-Süd-Richtung an der Stelle v */
  const tiefe = (v) => { if (oeffnung) return y; const h = bahnen.flatMap((q) => q.h).filter((c) => c[0][0] - 1 <= v && v <= c[0][1] + 1); return h.length ? [Math.max(...h.map((c) => c[1][0])), Math.max(...h.map((c) => c[1][1]))] : y }
  const schellen = im(alle.DKH).map((q) => {
    const l = latten.slice().sort((a, b) => Math.abs(a.m[1] - q.m[1]) - Math.abs(b.m[1] - q.m[1]))[0], s = Math.sign(q.m[1] - l.m[1]), rand = l.m[1] + (s * (l.y[1] - l.y[0])) / 2
    return { ...q, achse: q.b.familie.orte[0].slice(1, 4), latte: l, weg: [0, s, 0], m: [q.m[0], rand + s * 8, q.m[2]] }
  })
  for (const l of latten) l.schrauben = im(alle.DKS).find((q) => Math.abs(q.m[1] - l.m[1]) < 5 && q.m[0] > l.x[0] && q.m[0] < l.x[1])
  for (const k of kabel) k.schellen = []
  for (const q of schellen) {
    const fern = (k) => Math.min(...k.p.slice(1).map((b, i) => { const a = k.p[i], d = b.map((v, j) => v - a[j]), l2 = d.reduce((s, v) => s + v * v, 0) || 1, t = Math.max(0, Math.min(1, d.reduce((s, v, j) => s + v * (q.achse[j] - a[j]), 0) / l2)); return Math.hypot(...a.map((v, j) => v + d[j] * t - q.achse[j])) }))
    kabel.map((k) => [k, fern(k)]).sort((a, b) => a[1] - b[1])[0]?.[0].schellen.push(q)
  }
  for (const k of kabel) {
    k.schellen.sort((p, q) => Math.abs(p.m[0] - k.p[0][0]) - Math.abs(q.m[0] - k.p[0][0]))
    k.latte = k.schellen.length ? k.schellen[0].latte : null
    k.ende = k.p[k.p.length - 1]
    k.durch = k.ende[0] < x[0] || k.ende[0] > x[1] || k.ende[1] < tiefe(k.ende[0])[0] || k.ende[1] > tiefe(k.ende[0])[1]; k.licht = !k.durch && k.ende[2] < u - 200
    // Löcher in den Latten: wo das Kabel quer hindurchgeht
    k.loecher = latten.flatMap((l) => k.p.slice(1).flatMap((b, i) => { const a = k.p[i]; if ((a[1] - l.m[1]) * (b[1] - l.m[1]) >= 0) return []; const t = (l.m[1] - a[1]) / (b[1] - a[1]), v = a.map((c, j) => c + (b[j] - c) * t); return v[0] > l.x[0] && v[0] < l.x[1] && v[2] > l.z[0] - 1 ? [{ latte: l, p: v }] : [] }))
  }
  for (const l of latten) l.loecher = kabel.flatMap((k) => k.loecher.filter((q) => q.latte === l).map((q) => q.p)).sort((p, q) => p[0] - q[0])
  return { kurz, name: RAUM[kurz] || 'Raum', x, y, u, tiefe, balken, holz, xs, felder, voll, bahnen, klammern: im(alle.DKC).sort((p, q) => q.m[0] - p.m[0]), stoss: band.filter((q) => q.h.length === 1).sort((p, q) => q.m[0] - p.m[0]), rand: band.filter((q) => q.h.length > 1), luke: oeffnung && { ...oeffnung, band: baender.filter(anLuke) }, latten, schellen, kabel, manschette: im(alle.MAN)[0] || null, mitte: [mitteVon(x), mitteVon(y)] }
}

/** Bohrloch 12 mm als dunkle Scheibe, v = Richtung quer zum Loch */
export const scheibe = (p, ab, v = [0, 1, 0]) => Array.from({ length: 7 }, (_, i) => { const h = ((i + 0.5) / 7 - 0.5) * 12, w = Math.sqrt(36 - h * h); return { a: [p[0] - v[0] * w, p[1] - v[1] * w, p[2] + h], b: [p[0] + v[0] * w, p[1] + v[1] * w, p[2] + h], breit: 2.7, dunkel: true, ab } })
export const buegel = (k, start, takt) => k.schellen.map((q, i) => ({ b: q.b, teil: 'deckel', start: start + i * takt, dauer: 0.45, von: plus([0, 0, -30], q.weg, 38) }))
export const linie = (k, ab) => k.p.slice(1).map((q, i) => strich(plus(k.p[i], [0, 0, -9]), plus(q, [0, 0, -9]), ab, 7))
export const S = ['W9', 'W10', 'W11', 'W12', 'W14']
export function rahmen(a) {
  const { x, y, u, mitte: [cx, cy] } = a
  return {
    cx, cy,
    raum: { pos: [cx - 250, y[0] - 1900, 420], ziel: [cx, cy + 60, u] },
    nah: (p, d = 1100, [dx, dy] = [-0.5, -0.8], tief = 0.75) => ({ pos: [p[0] + dx * d, p[1] + dy * d, p[2] - tief * d], ziel: p }),
    /** Bohle auf zwei Arbeitsböcken, quer zu den Balken; zu zweit darauf */
    buehne: (bx, by, zwei = true, ab = 0) => {
      const o = ROH + 600, l = zwei ? 1150 : 700
      return {
        schnur: [{ a: [bx - l, by, o - 20], b: [bx + l, by, o - 20], breit: 420, holz: 40, ab }, ...[-1, 1].flatMap((s) => [-170, 170].map((v) => ({ a: [bx + s * (l - 250), by + v, ROH], b: [bx + s * (l - 250), by + v, o - 40], breit: 60, holz: 60, ab })))],
        personen: (zwei ? [-1, 1] : [1]).map((s, i) => ({ nr: i + 1, pos: [bx + s * (zwei ? 700 : 0), by, o], blick: zwei ? [bx, by + 260, o] : [bx, by + 900, o] })),
      }
    },
  }
}

/* ── DK.01 Dämmung ── */
function daemmung(a) {
  const { x, y, u, felder, voll, balken, xs } = a, R = rahmen(a), { cx } = R, nr = felder[0].stuecke[0].b.buchstabe
  const breite = felder.filter((f) => f.breite > voll - 5), schmal = felder.filter((f) => f.breite <= voll - 5), f1 = breite[Math.floor(breite.length / 2)], [s1, s2, s3] = f1.stuecke, l = s1.y[1] - s1.y[0], fx = mitteVon(f1.x)
  // Außen liegt das Stück oben auf der Wand: erst im Raum hochheben, dann über die Wand schieben
  const lager = [0, y[1] - 60 - s1.y[1], ROH - u + 2], hoch = (q, start, dauer = 1.1) => {
    const v = [0, q.y[1] > y[1] ? y[1] - 60 - q.y[1] : 0, 0]
    return { b: q.b, start, dauer: 0.1, von: plus(v, [0, 0, -520]), stationen: [{ start, dauer: dauer * 0.6, lage: v }, { start: start + dauer * 0.6, dauer: dauer * 0.4, lage: [0, 0, 0] }] }
  }
  const rest = breite.filter((f) => f !== f1), takt = 0.42
  const riss = (z = u - 3) => [strich([f1.x[0], cy0(a), z], [f1.x[1], cy0(a), z], 0.6, 5)]
  return [
    {
      titel: 'Was ihr vorhabt', dauer: 8, schnitt: S, kamera: R.raum,
      text: `Das ist Schlafzimmer 1, ihr schaut von unten an die Decke. Über den Balken liegen schon die Deckenplatten. Jetzt kommt Dämmung in jedes Feld, danach Folie und Latten. Hier sind es ${zahl(breite.length)} breite Felder und ${zahl(schmal.length)} schmale an den Rändern. Hier zeigen wir jeden Handgriff einzeln, danach kommen die anderen Räume.`,
      fahnen: [{ an: [balken[2].x, R.cy, u], text: 'Deckenbalken', dx: -120, dy: 110, ab: 1 }, { an: [fx, R.cy + 300, u + 250], text: 'dieses Feld zeigen wir genau', dx: 90, dy: -110, ab: 2 }, { an: [cx, y[1], u - 350], text: 'Außenwand', dx: -40, dy: 70, ab: 0.4 }],
    },
    {
      titel: 'Lichte Weite messen', dauer: 7.5, schnitt: S, kamera: R.nah([fx, cy0(a), u], 1250),
      text: `Abstand zwischen zwei Balken messen, von Holz zu Holz. Das normale Feld ist ${cm(voll)} cm breit. Messt jedes Feld einmal: Neben Wänden und an den Giebeln sind sie schmaler.`,
      schnur: riss(), masse: [{ a: [f1.x[0], cy0(a), u - 4], b: [f1.x[1], cy0(a), u - 4], text: `${cm(voll)} cm`, dy: -22, ab: 1 }],
    },
    {
      titel: `Stück ${cm(voll + 10)} cm breit schneiden`, dauer: 9, schnitt: S, kamera: { pos: [fx - 1500, y[1] - 3700, 1500], ziel: [fx + 100, y[1] - 750, 60] },
      text: `Rolle auf der Bodenplatte ausrollen und warten, bis sie dick ist (28 cm). Dann ${cm(voll + 10)} cm abschneiden, 1 cm mehr als das Feld. So klemmt das Stück von allein. Es ist ${cm(l)} cm lang (${nr}). Beim Schneiden Atemschutz, Brille und Handschuhe tragen.`,
      bewegungen: [{ b: s1.b, start: 0.5, dauer: 0.1, von: plus(lager, [0, -500, 0]), stationen: [{ start: 0.6, dauer: 1.6, lage: lager }, { kapitel: 3, start: 0.6, dauer: 2, lage: [0, lager[1], -140] }, { kapitel: 3, start: 3, dauer: 1.1, lage: [0, lager[1], 0] }, { kapitel: 3, start: 4.7, dauer: 1.4, lage: [0, 0, 0] }] }],
      masse: [{ a: [f1.x[0], s1.y[0] + lager[1], ROH + 285], b: [f1.x[1], s1.y[0] + lager[1], ROH + 285], text: `${cm(voll + 10)} cm`, dy: -18, ab: 2.6 }, { a: [f1.x[1] + 30, s1.y[0] + lager[1], ROH + 285], b: [f1.x[1] + 30, s1.y[1] + lager[1], ROH + 285], text: `${cm(l)} cm`, dx: 60, ab: 3.4 }],
    },
    {
      titel: 'Erstes Stück an die Außenwand', dauer: 9, schnitt: S, kamera: { pos: [x[0] + 350, y[1] - 3300, 800], ziel: [fx - 100, y[1] - 500, u - 250] },
      text: 'Zu zweit hochheben, erst die eine lange Kante hineindrücken, dann die andere. Danach ganz nach außen schieben: Das Stück liegt oben auf der Wand, bis zu deren Außenseite. An den Metallwinkeln die Dämmung nur eindrücken, nichts ausschneiden.',
      ...R.buehne(fx, y[1] - 1150, true), bewegungen: [],
      fahnen: [{ an: [fx, y[1] - 40, u + 20], text: 'bis über die Wand schieben', chip: nr, dx: 110, dy: -100, ab: 6 }],
    },
    {
      titel: 'Nächstes Stück dicht daran', dauer: 8, schnitt: S, kamera: { pos: [fx - 1500, y[0] - 900, 900], ziel: [fx, R.cy, u] },
      text: `Das zweite Stück ohne Spalt an das erste stoßen, dann das dritte. Vor der Innenwand bleiben ${cm(s3.y[0] - y[0])} cm offen: Die deckt das Stück vom Schlafzimmer 2 ab, das über der Wand liegt. Setzt es ein, bevor hier die Folie kommt. Unten schließt alles bündig mit den Balken ab.`,
      bewegungen: [hoch(s2, 0.8, 1.5), hoch(s3, 3.4, 1.5)],
      fahnen: [{ an: [fx, s2.y[1], u], text: 'kein Spalt', dx: -110, dy: -70, ab: 2.6 }, { an: [fx, s3.y[1], u], text: 'kein Spalt', dx: 110, dy: 70, ab: 5.2 }],
    },
    {
      titel: 'Alle breiten Felder füllen', dauer: 2.4 + rest.length * 3 * takt + 1.2, schnitt: S, kamera: R.raum,
      text: `Die anderen ${zahl(rest.length)} breiten Felder genauso, je ${zahl(f1.stuecke.length)} Stücke. Immer außen anfangen. Aus einer Rolle werden vier Stücke.`,
      bewegungen: rest.flatMap((f, i) => f.stuecke.map((q, j) => hoch(q, 0.8 + (i * 3 + j) * takt, 1))),
    },
    {
      titel: 'Schmale Felder am Rand', dauer: 9.5, schnitt: S, kamera: R.raum,
      text: `Links bleiben ${cm(schmal[0].breite)} cm, rechts ${cm(schmal[schmal.length - 1].breite)} cm. Streifen schneiden, wieder 1 cm breiter, und hineindrücken. Rechts steht die Innenwand unter dem Feld: Ihr füllt nur bis zur Wandmitte, die andere Hälfte kommt vom Flur aus.`,
      bewegungen: schmal.flatMap((f, i) => f.stuecke.map((q, j) => hoch(q, 0.8 + (i * 3 + j) * 0.8, 1.1))),
      masse: schmal.map((f, i) => ({ a: [f.x[0], y[0] + 300, u - 4], b: [f.x[1], y[0] + 300, u - 4], text: `${cm(f.breite)} cm`, dy: 34, ab: 3.2 + i * 2.6 })),
    },
    {
      titel: 'Kontrolle', dauer: 7.5, schnitt: S, kamera: { pos: [cx - 1700, y[0] - 700, 1000], ziel: [cx, R.cy + 200, u] },
      text: 'Mit der Hand über jeden Stoß streichen. Nichts hängt durch, nirgends seht ihr Licht oder Holzplatten dahinter. Am selben Tag oder am nächsten mit der Folie weitermachen: Ohne sie zieht im Winter feuchte Luft aus dem Raum in die Dämmung.',
      fahnen: [{ an: [fx, s2.y[1], u], text: 'Stoß dicht', dx: 90, dy: -90, ab: 1 }, { an: [xs[1], R.cy - 400, u], text: 'bündig mit dem Balken', dx: -100, dy: 90, ab: 2 }],
    },
  ]
}
const cy0 = (a) => a.mitte[1] - 200

/* ── DK.02 Folie ── */
function folie(a) {
  const { x, y, u, bahnen, klammern, stoss, rand, felder } = a, R = rahmen(a), { cx, cy } = R, nr = bahnen[0].b.buchstabe, nk = klammern[0].b.buchstabe, nb = stoss[0].b.buchstabe, alt = felder.flatMap((f) => f.stuecke.map((q) => q.b))
  const wo = ['rechts', 'in der Mitte', 'links'], bd = (q) => Math.round((q.x[1] - q.x[0]) / 10), z = u - 6, kante = stoss.map((q) => q.m[0]), ueber = bahnen.slice(1).map((q, i) => q.x[1] - bahnen[i].x[0])
  const reihe = (q) => [...q.h.keys()].sort((i, j) => Math.abs(mitteVon(q.h[i][1]) - cy) - Math.abs(mitteVon(q.h[j][1]) - cy) || i - j)
  const tacker = (q, start, takt) => reihe(q).map((i, n) => ({ b: q.b, teil: i, start: start + n * takt, dauer: 0.25, von: [0, 0, -90] }))
  const auf = (q, start) => ({ b: q.b, start, dauer: 1.8, von: [0, 0, -620] })
  // Klammern sitzen je Balken in einer Reihe; Reihen, die unter die nächste Bahn geraten, hält deren Balken mit
  const [k1, ...kr] = klammern, nahK = [mitteVon(k1.h[0][0]), cy, u]
  const rolle = (q) => klammern[bahnen.indexOf(q)]
  const seiten = rand.slice().sort((p, q) => (p.x[1] - p.x[0]) - (q.x[1] - q.x[0])), eck = [x[1], y[1], u]
  return [
    {
      titel: 'Drei Bahnen, luftdicht', dauer: 8.5, schnitt: S, kamera: R.raum, farbig: alt,
      text: `Die Folie hält feuchte Raumluft von der Dämmung fern. Sie muss deshalb überall dicht sein. In diesem Raum sind es ${zahl(bahnen.length)} Bahnen längs der Balken. Ihr beginnt rechts. Nur diese feuchtevariable Folie nehmen: Sie lässt im Sommer Feuchte wieder heraus, eine normale Folie nicht.`,
      schnur: kante.map((v, i) => strich([v, y[0], z], [v, y[1], z], 1.4 + i * 0.7, 6)),
      fahnen: bahnen.map((q, i) => ({ an: [mitteVon([Math.max(q.x[0], kante[i] ?? 0), Math.min(q.x[1], kante[i - 1] ?? 1e9)]), cy, u], text: `Bahn ${i + 1}`, dx: 0, dy: -70, ab: 1.2 + i * 0.8 })),
    },
    {
      titel: 'Ränder abfegen, Bahn zuschneiden', dauer: 8, schnitt: S, kamera: { pos: [cx - 900, y[0] - 700, 1500], ziel: [cx + 500, y[1] - 300, u - 100] }, farbig: alt,
      text: `Oberste 5 cm der Wände und die Unterseite der Balken abfegen, auf Staub hält kein Klebeband. Dann drei Bahnen abrollen, je ${cm(y[1] - y[0] + 50)} cm lang: Raumlänge ${cm(y[1] - y[0])} cm und 5 cm Reserve.`,
      schnur: [strich([x[0], y[1] - 3, u - 50], [x[1], y[1] - 3, u - 50], 0.8, 5), strich([x[1] - 3, y[0], u - 50], [x[1] - 3, y[1], u - 50], 1.2, 5)],
      fahnen: [{ an: [cx + 300, y[1] - 3, u - 25], text: 'bis hier sauber', dx: -80, dy: 90, ab: 1.4 }],
    },
    {
      titel: 'Bahn 1 rechts anhalten', dauer: 9, schnitt: S, kamera: { pos: [cx - 700, y[0] - 1500, 700], ziel: [x[1] - 900, cy, u - 100] }, farbig: alt,
      text: `Die erste Bahn (${nr}) auf ${bd(bahnen[0])} cm Breite schneiden und zu zweit unter die Balken halten, die bedruckte Seite zeigt zu euch. Rechts reicht sie bis in die Ecke. Der Überstand hängt an den Enden herunter und wird später abgeschnitten.`,
      ...R.buehne(mitteVon(bahnen[0].x), cy - 300), bewegungen: [auf(bahnen[0], 0.8)],
      fahnen: [{ an: [mitteVon(bahnen[0].x), cy + 500, u], text: `${bd(bahnen[0])} cm breit geschnitten`, chip: nr, dx: -120, dy: -90, ab: 3.2 }],
    },
    {
      titel: 'Antackern, nur in die Balken', dauer: 10, schnitt: S, kamera: R.nah(nahK, 900, [-0.45, -0.85], 0.7), farbig: alt,
      text: `In der Mitte anfangen und zu den Enden hin glatt streichen. Alle 20 cm eine rostfreie Klammer (${nk}), immer in die Mitte eines Balkens. Die Klammern halten nur, bis die Latten kommen. Trefft ihr kein Holz: Klammer heraus, Loch überkleben.`,
      bewegungen: tacker(k1, 0.8, 0.19),
      masse: [{ a: [nahK[0], nahK[1], u - 5], b: [nahK[0], nahK[1] + 207, u - 5], text: '20 cm', dx: 60, ab: 3 }],
      fahnen: [{ an: [nahK[0], nahK[1] - 205, u - 4], text: 'Klammer im Balken', chip: nk, dx: -90, dy: 90, ab: 4 }],
    },
    ...bahnen.slice(1).map((q, i) => ({
      titel: `Bahn ${i + 2} ${wo[i + 1] || ''} darüber`, dauer: 10.5, schnitt: S, kamera: { pos: [Math.max(mitteVon(q.x) - 400, cx - 900), y[0] - 1500, 650], ziel: [mitteVon(q.x) + 150, cy, u] }, farbig: alt,
      text: `${i ? 'Die letzte Bahn' : 'Die nächste Bahn'} von unten über die Kante der vorigen legen. ${i ? 'Sie' : 'Ihre Kante liegt mitten unter einem Balken und'} überdeckt die vorige um ${cm(ueber[i])} cm, mindestens 10 cm müssen es sein. Wieder von der Mitte aus antackern.${i ? ` Vorher auf ${bd(q)} cm Breite schneiden.` : ''}`,
      bewegungen: [auf(q, 0.6), ...tacker(rolle(q), 3, 6 / rolle(q).h.length)],
      masse: [{ a: [bahnen[i].x[0], cy - 500, u - 5], b: [q.x[1], cy - 500, u - 5], text: `${cm(ueber[i])} cm`, dy: 30, ab: 3.2 }],
      fahnen: [{ an: [q.x[1], cy + 900, u - 3], text: 'Kante mitten unter dem Balken', dx: 130, dy: 60, ab: 4 }],
    })),
    {
      titel: 'Stöße zukleben', dauer: 9, schnitt: S, kamera: { pos: [kante[0] - 700, cy - 1700, 1500], ziel: [kante[0] - 80, cy + 100, u] }, farbig: alt,
      text: `Klebeband 60 mm (${nb}) mittig auf die Kante setzen: 3 cm auf die eine Bahn, 3 cm auf die andere. Mit der Rolle fest anreiben. Der Balken dahinter gibt den Gegendruck, deshalb liegt jeder Stoß unter einem Balken. Das Band deckt auch die Klammern dort zu.`,
      bewegungen: stoss.map((q, i) => ({ b: q.b, start: 0.8 + i * 2.6, dauer: 1.8, von: [0, 0, -260] })),
      masse: [{ a: [stoss[0].x[0], cy - 500, u - 6], b: [stoss[0].x[1], cy - 500, u - 6], text: '6 cm', dx: -50, ab: 3 }],
      fahnen: [{ an: [kante[0], cy + 250, u - 4], text: 'mittig auf der Kante', chip: nb, dx: 100, dy: -80, ab: 3 }],
    },
    {
      titel: 'Ränder an die Wand kleben', dauer: 11, schnitt: S, kamera: { pos: [eck[0] - 1250, eck[1] - 1350, 1850], ziel: [eck[0] - 230, eck[1] - 230, u - 30] }, farbig: alt,
      text: `Überstand in der Ecke abschneiden. Klebeband (${nb}) der Länge nach falten, eine Hälfte auf die Folie, die andere auf die Wand, rundum an allen vier Seiten. Es klebt nur auf den obersten 3 cm. Darunter kommen später Kabel aus der Wand.`,
      bewegungen: seiten.map((q, i) => ({ b: q.b, start: 0.8 + i * 1.7, dauer: 1.3, von: [(cx - q.m[0]) * 0.06, (cy - q.m[1]) * 0.06, -150] })),
      masse: [{ a: [eck[0] - 700, y[1] - 4, u], b: [eck[0] - 700, y[1] - 4, u - 30], text: '3 cm', dx: -44, ab: 8 }],
      fahnen: [{ an: [eck[0] - 320, y[1] - 10, u - 5], text: 'halb Folie, halb Wand', chip: nb, dx: -60, dy: 130, ab: 8 }],
    },
    {
      titel: 'Jede undichte Stelle suchen', dauer: 8.5, schnitt: S, kamera: R.raum, farbig: alt,
      text: 'Mit der Lampe alle Stöße, Ränder und Ecken ablaufen. Klebt das Band überall ohne Falten? Jedes Loch neben einem Balken überkleben. Sind alle Räume so weit, ist der beste Zeitpunkt für den Dichtheitstest (Blower-Door): Noch kommt ihr überall heran.',
      fahnen: [{ an: [kante[0], cy, u], text: 'Stoß dicht', dx: 80, dy: -100, ab: 0.8 }, { an: [cx, y[1], u - 15], text: 'Rand dicht', dx: 60, dy: 70, ab: 1.6 }, { an: [x[0], y[1], u - 15], text: 'Ecken besonders prüfen', dx: 40, dy: 130, ab: 2.4 }],
    },
  ]
}

/* ── DK.04 Latten ── */
function latten(a) {
  const { x, y, u, xs, latten: l, felder, bahnen, klammern, stoss, rand } = a, R = rahmen(a), { cx, cy } = R, alt = [...felder.flatMap((f) => f.stuecke), ...bahnen, ...klammern, ...stoss, ...rand].map((q) => q.b)
  const nr = l[0].b.buchstabe, ns = l[0].schrauben.b.buchstabe, ab = (q) => cm(y[1] - q.m[1]), z = u - 6, dick = l[0].z[1] - l[0].z[0], n = l[0].schrauben.h.length
  const erst = l[Math.floor(l.length / 2)], rest = l.filter((q) => q !== erst), koepfe = (q) => [...q.schrauben.h.keys()].sort((i, j) => Math.abs(mitteVon(q.schrauben.h[i][0]) - cx) - Math.abs(mitteVon(q.schrauben.h[j][0]) - cx) || i - j)
  const dreh = (q, start, takt, dauer = 0.6) => koepfe(q).map((i, k) => ({ b: q.schrauben.b, teil: i, start: start + k * takt, dauer, von: [0, 0, -130] }))
  const maxi = Math.max(...l.slice(1).map((q, i) => l[i].m[1] - q.m[1])), takt = 1.35, ende = x[1] - l[0].x[1]
  return [
    {
      titel: 'Was die Latten tun', dauer: 7.5, schnitt: S, kamera: R.raum, farbig: alt,
      text: `Quer unter die Balken kommen ${zahl(l.length)} Latten 40 × 60 (${nr}). Sie halten die Dämmung und später den Gipskarton. Dazwischen bleiben ${cm(dick)} cm Platz für Kabel, damit nie wieder jemand durch die Folie bohrt.`,
      schnur: l.map((q, i) => strich([x[0], q.m[1], z], [x[1], q.m[1], z], 0.8 + i * 0.35, 5)),
    },
    {
      titel: 'Mitte der Balken anzeichnen', dauer: 9, schnitt: S, kamera: { pos: [cx - 500, y[0] - 1300, 900], ziel: [cx, y[1] - 900, u] }, farbig: alt,
      text: `Die Klammern zeigen, wo ein Balken ist. Mitte jedes Balkens an beiden Wänden mit einem Strich anzeichnen. Von der linken Wand sind es ${cm(xs[0] - x[0])} cm bis zum ersten, danach immer ${cm(xs[1] - xs[0])} cm.`,
      schnur: xs.flatMap((v, i) => [y[1] - 3, y[0] + 3].map((w) => strich([v, w, u - 90], [v, w, u - 34], 0.8 + i * 0.4, 6))),
      masse: [{ a: [x[0], y[1] - 5, u - 70], b: [xs[0], y[1] - 5, u - 70], text: `${cm(xs[0] - x[0])} cm`, dy: 40, ab: 1.4 }, { a: [xs[1], y[1] - 5, u - 70], b: [xs[2], y[1] - 5, u - 70], text: `${cm(xs[2] - xs[1])} cm`, dy: 40, ab: 2.4 }],
    },
    {
      titel: 'Lage der Latten anzeichnen', dauer: 12, schnitt: S, kamera: { pos: [cx - 500, y[0] - 1900, 420], ziel: [cx - 100, cy + 60, u] }, farbig: alt,
      text: `Mitte der Latten ab der Außenwand: ${l.map(ab).join(', ')} cm. Nie mehr als ${cm(maxi)} cm Abstand, aber nicht alle gleich: Dazwischen kommen Kabel aus der Wand. An beiden Wänden anzeichnen und mit der Schlagschnur verbinden, nicht in die Folie ritzen.`,
      schnur: l.map((q, i) => strich([x[0], q.m[1], z], [x[1], q.m[1], z], 0.8 + i * 0.9, 5)),
      masse: l.slice(1).map((q, i) => ({ a: [x[0] + 300 + (i % 2) * 420, l[i].m[1], z], b: [x[0] + 300 + (i % 2) * 420, q.m[1], z], text: cm(l[i].m[1] - q.m[1]), dx: 34, ab: 1.8 + i * 0.9 })),
    },
    {
      titel: 'Erste Latte von der Mitte aus', dauer: 13, schnitt: S, kamera: { pos: [cx - 1500, erst.m[1] - 2500, 900], ziel: [cx, erst.m[1], u - 150] }, farbig: alt,
      text: `Latte auf ${cm(l[0].x[1] - l[0].x[0])} cm schneiden, an jedem Ende bleiben ${cm(ende)} cm frei. Je Balken 6 mm vorbohren, nur durch die Latte. Zu zweit an den Strich halten und die mittleren Schrauben zuerst eindrehen, dann nach außen. ${zahl(n).replace(/^./, (c) => c.toUpperCase())} Schrauben 6 × 100 (${ns}), eine je Balken.`,
      ...R.buehne(cx, erst.m[1] - 420), bewegungen: [{ b: erst.b, start: 0.6, dauer: 1.8, von: [0, 0, -420] }, ...dreh(erst, 3.2, 1.35, 1)],
      fahnen: [{ an: [xs[0], erst.m[1], u - dick], text: 'zuletzt außen', dx: -30, dy: -110, ab: 9 }, { an: [xs[Math.floor(xs.length / 2)], erst.m[1], u - dick], text: 'hier anfangen', chip: ns, dx: 40, dy: 120, ab: 3.2 }],
    },
    {
      titel: 'So tief sitzt die Schraube', dauer: 7.5, schnitt: S, kamera: { pos: [xs[1] - 180, erst.m[1] - 430, u - 190], ziel: [xs[1] + 10, erst.m[1], u - 12] }, farbig: alt, glas: [erst.b],
      schnur: [-30, 30].flatMap((d) => [u - dick, u - 3].map((h) => ({ a: [x[0] + 60, erst.m[1] + d, h], b: [x[1] - 60, erst.m[1] + d, h], breit: 2.5, dunkel: true }))),
      text: `Die Latte ist hier durchsichtig. ${cm(dick)} cm der Schraube stecken in der Latte, ${cm(100 - dick)} cm im Balken. Der Kopf schließt mit dem Holz ab. Die Latte presst die Folie an den Balken, dadurch bleibt das Loch dicht. Trefft ihr keinen Balken: Schraube heraus, Loch sofort überkleben.`,
      masse: [{ a: [xs[1] + 50, erst.m[1] - 32, u - dick], b: [xs[1] + 50, erst.m[1] - 32, u], text: `${cm(dick)} cm`, dx: 60, ab: 1 }],
      fahnen: [{ an: [xs[1], erst.m[1], u - dick], text: 'Kopf bündig', chip: ns, dx: -100, dy: 80, ab: 1.6 }],
    },
    {
      titel: 'Alle anderen Latten', dauer: 1 + rest.length * takt + 2, schnitt: S, kamera: R.raum, farbig: alt,
      text: `Die übrigen ${zahl(rest.length)} Latten genauso, immer von der Mitte nach außen. Zusammen sind es ${l.length * n} Schrauben in diesem Raum.`,
      bewegungen: rest.flatMap((q, i) => [{ b: q.b, start: 0.8 + i * takt, dauer: 0.8, von: [0, 0, -420] }, ...dreh(q, 1.6 + i * takt, 0.12, 0.4)]),
    },
    {
      titel: 'Kontrolle', dauer: 8, schnitt: S, kamera: { pos: [cx - 1600, y[0] - 900, 900], ziel: [cx, cy + 150, u - 40] }, farbig: alt,
      text: `Richtlatte quer unter die Latten halten: Nirgends mehr als 3 mm Luft. Sonst die Schraube etwas lösen und ein dünnes Holz unterlegen. Zwischen Latte und Wand bleiben an beiden Enden ${cm(ende)} cm für Kabel frei.`,
      masse: [{ a: [l[2].x[1], l[2].m[1], u - dick], b: [x[1], l[2].m[1], u - dick], text: `${cm(ende)} cm`, dy: 34, ab: 1.4 }],
      schnur: [{ a: [cx + 500, l[2].m[1] + 100, u - dick - 13], b: [cx + 500, l[2].m[1] - 1900, u - dick - 13], breit: 90, holz: 24, ab: 0.6 }],
      fahnen: [{ an: [cx + 500, l[4].m[1], u - dick - 20], text: 'Richtlatte 2 m', dx: 70, dy: 100, ab: 1 }],
    },
  ]
}

/* ── TG.04 Kabel unter der Decke ── */
function kabelDecke(a) {
  const melder = RAUCHMELDER['']
  const { x, y, u, latten: l, felder, bahnen, klammern, stoss, rand, kabel, schellen } = a, R = rahmen(a), { cx, cy } = R, alt = [...felder.flatMap((f) => f.stuecke), ...bahnen, ...klammern, ...stoss, ...rand, ...l, ...l.map((q) => q.schrauben)].map((q) => q.b)
  const licht = kabel.find((k) => k.licht), netz = kabel.filter((k) => k.durch), dick = l[0].z[1] - l[0].z[0], nh = schellen[0].b.buchstabe, erste = licht.schellen[1] || licht.schellen[0], rest = schellen.filter((q) => q !== erste), takt = 5 / rest.length
  const lampe = licht.ende, gr = Math.max(...kabel.flatMap((k) => k.schellen.slice(1).map((q, i) => Math.abs(q.m[0] - k.schellen[i].m[0]))))
  const loch = netz.map((k) => { const q = Array.from({ length: 400 }, (_, i) => k.at((i / 399) * k.l)).sort((p, r) => Math.abs(p[0] - x[1]) - Math.abs(r[0] - x[1]))[0]; return [x[1] - 3, q[1], q[2]] })
  const legen = (k, start, dauer) => ({ b: k.b, start, dauer: 0.5, von: [0, 0, -260], kurve: {
    laenge: k.l,
    f: (s, r) => { const v = Math.max(0, s - (k.l - r)), q = k.at(s), t = 1 - Math.exp(-((v / 320) ** 2)), zuviel = Math.max(0, q[0] - x[1] + 120) * t; return plus(q, [-zuviel, 0, -480 * t - zuviel]) }, // noch nicht eingelegt: hängt durch, das Ende vor der Wand herunter
    stationen: [{ start: start + 0.6, dauer, von: k.l, bis: 0 }],
  } })
  const name = (k) => (k.licht ? 'Lichtkabel' : `Netzwerkkabel ${netz.indexOf(k) + 1}`), kreuz = (p, ab) => [strich([p[0] - 60, p[1], u - dick - 4], [p[0] + 60, p[1], u - dick - 4], ab, 7), strich([p[0], p[1] - 60, u - dick - 4], [p[0], p[1] + 60, u - dick - 4], ab, 7)]
  const mass = (p, ab) => [{ a: [x[0], p[1], u - dick - 4], b: [p[0], p[1], u - dick - 4], text: `${cm(p[0] - x[0])} cm`, dy: -18, ab }, { a: [p[0], p[1], u - dick - 4], b: [p[0], y[1], u - dick - 4], text: `${cm(y[1] - p[1])} cm`, dx: 56, ab: ab + 0.8 }]
  return [
    {
      titel: 'Drei Kabel in diesem Raum', dauer: 8.5, schnitt: S, kamera: R.raum, farbig: alt,
      text: `Ein Kabel geht zur Deckenleuchte (${licht.b.buchstabe}). Zwei Netzwerkkabel (${netz[0].b.buchstabe}) laufen von der Außenwand quer durch und weiter in den Flur. Verlegt sie nur, wenn euer Elektrobetrieb das vorher zugesagt hat. Kein Ende darf schon angeschlossen sein.`,
      schnur: kabel.flatMap((k, i) => linie(k, 0.8 + i * 1.1)),
      fahnen: [{ an: [lampe[0], lampe[1], u - dick], text: 'Deckenleuchte', dx: -60, dy: 90, ab: 1 }, { an: netz[0].at(netz[0].l * 0.55), text: 'Netzwerk in den Flur', dx: 60, dy: -90, ab: 2.4 }],
    },
    {
      titel: 'So sitzt eine Kabelschelle', dauer: 7.5, schnitt: S, kamera: { pos: [erste.m[0] - 130, erste.m[1] + erste.weg[1] * 260, erste.m[2] - 150], ziel: erste.m }, farbig: alt,
      text: `Unterteil (${nh}) seitlich an die Latte halten und mit einer Schraube 3,5 × 25 festziehen. Der Bügel bleibt noch ab. Nie in die Folie schrauben: Sie ist nur einen Fingerbreit darüber.`,
      bewegungen: [{ b: erste.b, teil: 'unten', start: 0.6, dauer: 1.3, von: plus([0, 0, 0], erste.weg, 130) }, { b: erste.b, teil: 'schraube', start: 2.8, dauer: 1.6, von: plus([0, 0, 0], erste.weg, 75) }],
      fahnen: [{ an: erste.m, text: 'Unterteil', chip: nh, dx: -110, dy: -80, ab: 1.9 }, { an: plus(erste.m, erste.weg, -4), text: 'Schraube 3,5 × 25', dx: 110, dy: 80, ab: 4.4 }],
    },
    {
      titel: `Alle ${schellen.length} Schellen setzen`, dauer: 8.5, schnitt: S, kamera: R.raum, farbig: alt,
      text: `An drei Latten entlang, höchstens ${cm(Math.ceil(gr / 50) * 50)} cm Abstand. Unter „Maße“ steht, an welcher Latte und auf welcher Seite. Ein Zentimeter mehr oder weniger macht nichts.`,
      bewegungen: rest.flatMap((q, i) => [{ b: q.b, teil: 'unten', start: 0.6 + i * takt, dauer: 0.6, von: plus([0, 0, -160], q.weg, 20) }, { b: q.b, teil: 'schraube', start: 1.3 + i * takt, dauer: 0.4, von: plus([0, 0, 0], q.weg, 60) }]),
      schnur: kabel.flatMap((k) => { const s = k.schellen, e = s[s.length - 1]; return [strich(plus(s[0].m, [0, 0, -26]), plus(e.m, [0, 0, -26]), 6.4, 5)] }),
    },
    {
      titel: 'Zwei Löcher zum Flur bohren', dauer: 9.5, schnitt: S, kamera: { pos: [x[1] - 900, mitteVon(loch.map((p) => p[1])) - 900, u - 420], ziel: [x[1], mitteVon(loch.map((p) => p[1])), u - 60] }, farbig: alt,
      text: `Ein Loch 12 mm je Kabel durch das oberste Holz der Innenwand, waagerecht. Die Mitte liegt ${cm2(u - loch[0][2])} cm unter den Balken: unter dem Klebeband und über dem Gipskarton. Vorher im Flur nachsehen, dass dort nichts im Weg ist.`,
      schnur: loch.flatMap((p, i) => [...kreis(p, [0, 1, 0], [0, 0, 1], 26, 1 + i * 0.6), ...scheibe(p, 3.4 + i * 1.4)]),
      masse: [{ a: [x[1] - 4, loch[0][1] - 45, u], b: [x[1] - 4, loch[0][1] - 45, loch[0][2]], text: `${cm2(u - loch[0][2])} cm`, dx: -60, ab: 1.6 }],
      fahnen: loch.map((p, i) => ({ an: p, text: `Loch 12 mm, ${Math.round((y[1] - p[1]) / 10)} cm ab Außenwand`, dx: 40 - i * 90, dy: 130 - i * 220, ab: 3.6 + i * 1.4 })),
    },
    ...[licht, ...netz].map((k, i) => ({
      titel: k.licht ? 'Lichtkabel zur Leuchte' : `${name(k)} zum Flur`, dauer: 9.2, schnitt: S, farbig: alt,
      kamera: k.licht ? { pos: [mitteVon([lampe[0], x[1]]) - 300, lampe[1] - 2700, 1050], ziel: [mitteVon([lampe[0], x[1]]), lampe[1], u - 100] } : R.raum,
      text: k.licht
        ? `Die Rolle aus der Innenwand nehmen (Kabel ${k.name}), an der Latte entlang einlegen und jeden Bügel zudrücken, bis er einrastet. An der Leuchte 25 cm herunterhängen lassen und mit Klebeband beschriften. Nicht anstückeln.`
        : `Die Rolle an der Außenwand nehmen (Kabel ${k.name}), Bügel für Bügel an der Latte entlang${i === 1 ? '' : ', diesmal eine Latte weiter'} und durch das Loch schieben. ${i === 1 ? 'Der Rest hängt aufgerollt im Flur, bis dort die Decke dran ist.' : 'Auch hier bleibt der Rest aufgerollt im Flur hängen.'}`,
      bewegungen: [legen(k, 0.4, 4.2), ...buegel(k, 5.4, Math.min(0.3, 2.8 / k.schellen.length))], schnur: linie(k, 5.2),
      fahnen: [{ an: k.p[0], text: 'Rolle aus der Wand', chip: k.b.buchstabe, dx: k.licht ? -40 : 60, dy: 120, ab: 0.4 }, ...(k.licht ? [] : [{ an: loch[netz.indexOf(k)], text: 'weiter im Flur', dx: -40, dy: 120, ab: 5 }])],
      ...(k.licht ? { masse: [{ a: [lampe[0] - 40, lampe[1], u - dick - 12], b: [lampe[0] - 40, lampe[1], lampe[2]], text: '25 cm', dx: -50, ab: 5.4 }] } : {}),
    })),
    {
      titel: 'Leuchte und Rauchmelder einmessen', dauer: 9, schnitt: S, kamera: { pos: [cx - 250, y[0] - 1500, 600], ziel: [cx - 100, y[1] - 1300, u] }, farbig: alt,
      text: `Bald verdeckt der Gipskarton alles. Schreibt deshalb auf, gemessen ab den OSB-Platten der Wände: Leuchte ${cm(lampe[0] - x[0])} cm von links und ${cm(y[1] - lampe[1])} cm von der Außenwand. Der Rauchmelder hat eine Batterie und kein Kabel, sein Platz ist ${cm(melder[0] - x[0])} und ${cm(y[1] - melder[1])} cm. In den anderen Räumen genauso, die Maße stehen unter „Maße“.`,
      schnur: [...kreuz(lampe, 0.6), ...kreuz(melder, 4)], masse: [...mass(lampe, 1), ...mass(melder, 4.4)],
      fahnen: [{ an: [lampe[0], lampe[1], u - dick], text: 'Leuchte', dx: 90, dy: -80, ab: 0.8 }, { an: [...melder, u - dick], text: 'Rauchmelder', dx: 90, dy: 90, ab: 4.2 }],
    },
    {
      titel: 'Kontrolle und Fotos', dauer: 7.5, schnitt: S, kamera: R.raum, farbig: alt,
      text: 'Alle Bügel eingerastet, kein Kabel liegt unter einer Latte oder hängt tiefer als sie, jedes Ende ist beschriftet. Jetzt Fotos mit angelegtem Zollstock machen. Anklemmen und prüfen macht der Fachbetrieb.',
      fahnen: [{ an: lampe, text: 'beschriftet', dx: -90, dy: 60, ab: 1 }, { an: loch[0], text: 'Rest hängt im Flur', dx: -60, dy: 120, ab: 2 }],
    },
  ]
}

const DREHBUCH = { 'DK.01': daemmung, 'DK.02': folie, 'DK.04': latten, 'TG.04': kabelDecke }

/** @returns {{kapitel: object[]}|null} */
export function deckeRegie(step, exp) {
  const f = DREHBUCH[step.id], a = f && decke(exp)
  if (!a) return null
  const kapitel = f(a)
  for (const r of decken(exp).slice(1)) kapitel.push(...raumKapitel(step.id, r, kapitel.length))
  return { kapitel }
}
