/**
 * Drehbuch Gipskarton an der Decke, Raum für Raum (DK.05, hsb_gipskarton_raum.py). Platten, Schrauben und Latten kommen aus den
 * Bauteilen, Revit-mm. Jeden Handgriff zeigt Schlafzimmer 1; in den übrigen Räumen einzeln nur, was dort neu ist.
 */
import { cm } from './stepPlan.js'
import { cm2, raender } from './regieHilfe.js'
import { ROH, S, decken, rahmen } from './deckeRegie.js'
import { ZAHL, reihung } from './gkRegie.js'
import { kreis, strich } from './trinkwasserRegie.js'
import { gkDeckeRaum } from './gkDeckeRaeume.js'

const mitteVon = (q) => (q[0] + q[1]) / 2, gross = (t) => String(t).replace(/^./, (c) => c.toUpperCase()), zahl = (n) => ZAHL[n] || String(n)
const plus = (a, b, f = 1) => a.map((v, i) => v + b[i] * f), skalar = (a, b) => a.reduce((s, v, i) => s + v * b[i], 0)
const huelle = (b) => { const h = raender(b); return [0, 1, 2].map((i) => [Math.min(...h.map((c) => c[i][0])), Math.max(...h.map((c) => c[i][1]))]) }
const sanft = (x) => 1 - (1 - Math.min(1, Math.max(0, x))) ** 3
/** Löcher [x, y, Durchmesser] und Ausschnitte [x0, y0, x1, y1] einer Platte in ihren eigenen Achsen (x = Breite ab links, y = Länge ab der Einfügeecke). Die Ausschnitte stehen im Namen der Familie. */
export const formVon = (b, exp) => ({ loecher: exp.familien[b.familie.typ].koerper.filter((k) => k.o[2] === 0).flatMap((k) => k.loecher || []), schnitte: [...b.familie.typ.matchAll(/-F(\d+)-(\d+)-(\d+)-(\d+)/g)].map((m) => m.slice(1).map(Number)) })

/* ── Decke ── */
/** Alles, was vor den Platten schon unter der Decke hängt: Es bleibt farbig */
export const haengtSchon = (a) => [...a.felder.flatMap((f) => f.stuecke), ...a.bahnen, ...a.klammern, ...a.stoss, ...a.rand, ...a.latten, ...a.latten.map((q) => q.schrauben), ...a.kabel, ...a.schellen].map((q) => q.b)
export const LIFT = 1050 // so hoch liegt die Platte auf dem abgelassenen Lift

const jeRaum = new WeakMap()
/** Alles zur Decke eines Raums (Vorgabe: der erste); null ohne Platten im Export */
export function deckenPlatten(exp, a = decken(exp)[0]) {
  if (!a) return null
  if (!jeRaum.has(exp)) jeRaum.set(exp, new Map())
  const m = jeRaum.get(exp)
  if (!m.has(a)) m.set(a, plattenVon(exp, a))
  return m.get(a)
}
function plattenVon(exp, a) {
  // Die Folie sagt, welcher Raum es ist: Der Wohnraum ist über Eck gebaut, sein Rechteck schließt andere Räume ein
  const im = ([x, y]) => a.bahnen.some((q) => q.h.some((h) => h[0][0] < x && x < h[0][1] && h[1][0] < y && y < h[1][1]))
  const paare = exp.bauteile.filter((b) => b.rolle === 'DKP').sort((p, q) => p.reihenfolge - q.reihenfolge), schr = exp.bauteile.filter((b) => b.rolle === 'DKQ').sort((p, q) => p.reihenfolge - q.reihenfolge)
  const alle = paare.map((b, i) => ({ b, s: schr[i], h: huelle(b) })).filter(({ h }) => im([h[0][1] - 40, h[1][1] - 40]) || im([h[0][0] + 40, h[1][0] + 40]))
  if (!alle.length) return null
  const platten = alle.map(({ b, s, h: [x, y, z] }, i) => {
    const koepfe = s.familie.orte.map((o, n) => ({ n, p: o.slice(1, 4) })), reihen = [...new Set(koepfe.map((k) => Math.round(k.p[1])))].sort((p, q) => q - p).map((v) => koepfe.filter((k) => Math.abs(k.p[1] - v) < 2).sort((p, q) => p.p[0] - q.p[0]))
    const form = formVon(b, exp)
    // Löcher und Ausschnitte im Haus: x nach Osten, y nach Norden; ab links und ab hinten (Norden) angerissen
    return { b, s, nr: i + 1, x, y, z, m: [mitteVon(x), mitteVon(y)], reihen, ...form, loch: form.loecher.map(([u, v, d]) => ({ x: x[0] + u, y: y[1] - v, d, u, v })), aus: form.schnitte.map(([u0, v0, u1, v1]) => ({ x: [x[0] + u0, x[0] + u1], y: [y[1] - v1, y[1] - v0], u0, v0, u1, v1 })) }
  })
  const reihe = [...new Set(platten.map((q) => q.x[0]))].sort((p, q) => p - q).map((v) => platten.filter((q) => q.x[0] === v))
  // Innenwände: Seite 1 trägt schon Gipskarton, Seite 2 folgt erst nach der Decke. Sichtbare Fläche und Luft bis zur Deckenplatte
  const zu = exp.bauteile.filter((b) => b.rolle === 'GKP' && /\.09$/.test(b.schritt)).map(huelle), AUSSEN = [[15175, 26075], [175, 7325]]
  const seite = (name, i, k) => { // i = Achse quer zur Wand, k = 0 Anfang, 1 Ende
    const v = [a.x, a.y][i][k], w = [a.y, a.x][i], aussen = Math.abs(v - AUSSEN[i][k]) < 5, offen = !aussen && !zu.some((h) => Math.abs(mitteVon(h[i]) - v) < 13 && h[1 - i][0] < w[1] && h[1 - i][1] > w[0]), dick = aussen || offen ? 0 : 12.5
    const rand = k ? Math.max(...platten.map((q) => [q.x, q.y][i][1])) : Math.min(...platten.map((q) => [q.x, q.y][i][0]))
    return { name, aussen, zu: !aussen && !offen, dick, luft: Math.abs(v - rand) - dick }
  }
  const rand = { west: seite('West', 0, 0), ost: seite('Ost', 0, 1), nord: seite('Nord', 1, 1), sued: seite('Süd', 1, 0) }
  return { a, platten, reihe, unten: platten[0].z[0], oben: platten[0].z[1], rand, ost: rand.ost, sued: rand.sued }
}

/** Plattenlift: Dreibein, Mast und zwei Träger unter der Platte. fahrt = { start, dauer } hebt mit der Platte; ohne fahrt steht er oben (hoch) oder unten */
export function lift(q, unten, { fahrt = null, hoch = false, ab = 0 } = {}) {
  const [mx, my] = q.m, w = Math.min(420, (q.x[1] - q.x[0]) / 2 - 60), l = Math.min(700, (q.y[1] - q.y[0]) / 2 - 80), teil = (a, b, breit, d, t0, t1) => ({ a, b, breit, holz: d, metall: true, ab: t0, ...(t1 === undefined ? {} : { bis: t1 }) })
  const fuss = [[-430, -420], [430, -420], [0, 520]].map(([dx, dy]) => teil([mx, my, ROH + 190], [mx + dx, my + dy, ROH + 45], 45, 30, ab))
  const oben = (z, t0, t1) => [teil([mx, my, ROH + 150], [mx, my, z - 60], 55, 55, t0, t1), teil([mx, my - l, z - 45], [mx, my + l, z - 45], 40, 40, t0, t1), ...[-1, 1].map((s) => teil([mx - w, my + s * l * 0.8, z - 14], [mx + w, my + s * l * 0.8, z - 14], 40, 26, t0, t1))]
  if (!fahrt) return [...fuss, ...oben(hoch ? unten : ROH + LIFT, ab)]
  const n = 30, z = (t) => ROH + LIFT + (unten - ROH - LIFT) * sanft(t), t = (i) => fahrt.start + (fahrt.dauer * i) / n
  return [...fuss, ...oben(z(0), ab, t(0)), ...Array.from({ length: n }, (_, i) => oben(z(i / n), t(i), t(i + 1))).flat(), ...oben(unten, t(n))]
}

export function gkDecke(step, exp) {
  const d = deckenPlatten(exp)
  if (!d) return null
  const { a, platten, reihe, unten, oben, ost, sued } = d, { x, y, latten } = a, R = rahmen(a), { cx, cy } = R, n = platten[0].b.buchstabe, ns = platten[0].s.buchstabe
  const alt = haengtSchon(a)
  const [p1, p2] = platten, mitLoch = platten.find((q) => q.loecher.length), rest = platten.filter((q) => q !== p1 && q !== p2 && (!mitLoch || q.nr > mitLoch.nr)), andere = decken(exp).slice(1).filter((r) => deckenPlatten(exp, r)), tief = [0, 0, ROH + LIFT - unten]
  const anzahl = platten.reduce((t, q) => t + q.s.familie.orte.length, 0), flaeche = (q) => (q.x[1] - q.x[0]) * (q.y[1] - q.y[0]) / 1e6, kg = Math.round(Math.max(...platten.map(flaeche)) * 8.5)
  const L = (q) => q.y[1] - q.y[0], B = (q) => q.x[1] - q.x[0]
  const nah = p1.reihen[2], halb = Math.floor(nah.length / 2) - 1, vier = nah.slice(halb, halb + 4), uebrig = p1.s.familie.orte.map((_, i) => i).filter((i) => !vier.some((k) => k.n === i))
  const latte = latten.slice().sort((p, q) => q.m[1] - p.m[1]), rein = [0, 0, -70], stossY = p1.y[0], S1 = latten.find((q) => Math.abs(q.m[1] - stossY) < 3)
  const steht = { pos: [cx + 500, y[0] - 2300, 1750], ziel: [p1.m[0] + 500, p1.m[1] - 100, ROH + 900] }
  const schrauben = (q, start, dauer) => q.reihen.map((r, i) => ({ b: q.s, teil: r.map((k) => k.n), start: start + (i * dauer) / q.reihen.length, dauer: Math.min(0.5, dauer / q.reihen.length), von: rein }))
  const umriss = (q, ab) => { const e = [[q.x[0] + 6, q.y[0] + 6], [q.x[1] - 6, q.y[0] + 6], [q.x[1] - 6, q.y[1] - 6], [q.x[0] + 6, q.y[1] - 6]].map((v) => [...v, oben - 3]); return e.map((v, i) => strich(v, e[(i + 1) % 4], ab, 8)) }
  const zahlen = platten.map((q) => ({ an: [...q.m, unten], text: String(q.nr), dx: 0, dy: 0 })), rx = [p1.x[0], reihe[1][0].x[0], reihe[2] && reihe[2][0].x[0]].filter(Boolean)
  const maxi = Math.max(...platten.flatMap((q) => q.reihen.flatMap((r) => r.slice(1).map((k, i) => k.p[0] - r[i].p[0]))))
  const fuehren = (q, start, dauer) => ({ b: q.b, start, dauer, von: tief })
  const kap = [
    {
      titel: 'Was ihr vorhabt', dauer: 8.5, schnitt: S, kamera: R.raum, farbig: alt,
      text: `${gross(zahl(platten.length))} Stücke Gipskarton (${n}) schließen die Decke in ${a.name}. Danach kommt niemand mehr an Kabel und Folie.${andere.length ? ' An diesem Raum zeigen wir jeden Handgriff, die anderen folgen danach.' : ''} Fangt erst an, wenn der Elektrobetrieb die Leitungen freigegeben hat und Fotos mit Zollstock gemacht sind.`,
      schnur: platten.flatMap((q, i) => umriss(q, 0.8 + i * 0.6)), fahnen: platten.map((q, i) => ({ an: [...q.m, oben], text: `${q.nr}: ${cm(B(q))} × ${cm(L(q))} cm`, dx: 0, dy: 0, ab: 1 + i * 0.6 })),
    },
    {
      titel: 'Lattenmitten an die Wände zeichnen', dauer: 8, schnitt: S, kamera: { pos: [x[1] - 1500, cy - 1100, 1500], ziel: [x[1], cy + 350, unten - 120] }, farbig: alt,
      text: 'Hängt die erste Platte, seht ihr die Latten nicht mehr. Deshalb an beiden Wänden neben jeder Latte einen Strich genau in ihrer Mitte ziehen, etwa 10 cm lang nach unten.',
      schnur: latte.flatMap((q, i) => [x[0] + 3, x[1] - ost.dick - 3].map((v) => strich([v, q.m[1], unten - 110], [v, q.m[1], unten - 6], 0.8 + i * 0.4, 10))),
      fahnen: [{ an: [x[1] - ost.dick - 3, latte[2].m[1], unten - 60], text: 'Mitte der Latte', dx: -90, dy: 80, ab: 2 }],
    },
    {
      titel: 'Platte 1 zuschneiden', dauer: 9, schnitt: S, kamera: steht, farbig: alt,
      text: `Eine Platte von ${cm(1250)} × ${cm(2600)} cm auf ${cm(L(p1))} cm kürzen: Karton auf der Sichtseite anritzen, brechen, Rückseite durchschneiden, Kante hobeln. So endet sie genau auf der Mitte einer Latte. Dann mit der Sichtseite nach unten auf den abgelassenen Plattenlift legen.`,
      schnur: lift(p1, unten), masse: [{ a: [p1.x[0], p1.y[0], ROH + LIFT + 14], b: [p1.x[1], p1.y[0], ROH + LIFT + 14], text: `${cm(B(p1))} cm`, dy: 26, ab: 1 }, { a: [p1.x[1], p1.y[0], ROH + LIFT + 14], b: [p1.x[1], p1.y[1], ROH + LIFT + 14], text: `${cm(L(p1))} cm`, dx: 60, ab: 1.6 }],
      fahnen: [{ an: [p1.m[0], p1.y[0] + 300, ROH + 500], text: 'Plattenlift, gemietet', dx: 120, dy: 80, ab: 2.6 }],
      personen: [{ nr: 1, pos: [p1.x[1] + 650, p1.m[1] - 500, ROH], blick: [p1.m[0], p1.m[1]] }, { nr: 2, pos: [p1.x[1] + 650, p1.m[1] + 500, ROH], blick: [p1.m[0], p1.m[1]] }],
    },
    {
      titel: 'Hochkurbeln', dauer: 9, schnitt: S, kamera: { pos: [cx + 700, y[0] - 2300, 1100], ziel: [p1.m[0] + 450, p1.m[1], 1750] }, farbig: alt,
      text: `Eine Person kurbelt, die andere führt die Platte. Sie wiegt bis zu ${kg} kg, haltet sie nie frei über Kopf. Kurz vor den Latten anhalten und ausrichten, dann bis zum Anschlag hoch.`,
      schnur: lift(p1, unten, { fahrt: { start: 0.8, dauer: 5.5 } }), bewegungen: [{ b: p1.b, start: 0.8, dauer: 5.5, lager: tief, kran: { kapitel: 2, start: 0.2, dauer: 0.4, hoehe: 0 } }],
      personen: [{ nr: 1, pos: [p1.x[1] + 380, p1.m[1] - 150, ROH], blick: [p1.m[0], p1.m[1]] }, { nr: 2, pos: [p1.x[1] + 550, p1.m[1] + 900, ROH], blick: [p1.m[0], p1.m[1]] }],
    },
    {
      titel: 'Rand frei lassen', dauer: 8.5, schnitt: S, kamera: { pos: [p1.x[0] + 620, p1.y[1] - 760, unten - 620], ziel: [p1.x[0] + 60, p1.y[1] - 40, unten] }, farbig: alt,
      text: `An den Außenwänden bleiben ${cm(p1.x[0] - x[0])} und ${cm(y[1] - p1.y[1])} cm Luft, an der noch offenen Innenwand ${cm([ost, sued].find((q) => !q.zu).luft)} cm. Durch diese Spalte laufen Kabel von der Decke in die Wand.${[ost, sued].some((q) => q.zu) ? ' An der Innenwand mit Gipskarton genügt ein halber Zentimeter.' : ''} Klemmt keins ein. Den Spalt verdecken später die Platten der Wände.`,
      schnur: lift(p1, unten, { hoch: true }), masse: [{ a: [x[0], p1.y[1] - 190, unten - 3], b: [p1.x[0], p1.y[1] - 190, unten - 3], text: `${cm(p1.x[0] - x[0])} cm`, dy: 40, ab: 1 }, { a: [p1.x[0] + 230, p1.y[1], unten - 3], b: [p1.x[0] + 230, y[1], unten - 3], text: `${cm(y[1] - p1.y[1])} cm`, dx: 54, ab: 2 }],
      fahnen: [{ an: [x[0] + 5, y[1] - 230, unten - 150], text: 'OSB der Außenwand', dx: 60, dy: 90, ab: 3 }],
    },
    {
      titel: 'In jede Latte schrauben', dauer: 10, schnitt: S, kamera: { pos: [vier[1].p[0] + 150, vier[0].p[1] - 330, unten - 300], ziel: [vier[1].p[0] + 70, vier[0].p[1], unten] }, farbig: alt,
      text: `Schnellbauschrauben 3,9 × 35 (${ns}), höchstens ${cm(maxi)} cm auseinander. Der Kopf sitzt eine Spur tiefer als der Karton, ohne ihn aufzureißen. In jeder Latte in der Mitte anfangen. An der gesägten Kante 1,5 cm Abstand zum Rand, an der abgeflachten 1,2 cm. Erst dann den Lift ablassen.`,
      bewegungen: [...vier.map((k, i) => ({ b: p1.s, teil: k.n, start: 0.7 + i * 1.3, dauer: 1, von: rein })), { b: p1.s, teil: uebrig, start: 6.6, dauer: 0.9, von: rein }],
      schnur: [strich([p1.x[0], vier[0].p[1], unten - 1], [p1.x[1], vier[0].p[1], unten - 1], 0.1, 1.5)],
      masse: [{ a: [vier[1].p[0], vier[1].p[1], unten - 3], b: [vier[2].p[0], vier[2].p[1], unten - 3], text: `${cm2(vier[2].p[0] - vier[1].p[0])} cm`, dy: 30, ab: 4.6 }],
      fahnen: [{ an: [vier[0].p[0] - 60, vier[0].p[1], unten - 2], text: 'Mitte der Latte', dx: -50, dy: -90, ab: 0.4 }],
    },
    {
      titel: 'Platte 2: Stoß auf der Latte', dauer: 9, schnitt: S, kamera: { pos: [p2.m[0] + 350, stossY - 1050, unten - 750], ziel: [p2.m[0] + 60, stossY - 60, unten] }, farbig: alt,
      text: `Platte 2 (${cm(B(p2))} × ${cm(L(p2))} cm) stößt ohne Lücke an Platte 1. Beide Kanten teilen sich eine Latte, jede bekommt ihre eigene Reihe Schrauben. Stimmt der Stoß nicht mit der Lattenmitte überein, die Platte nachschneiden.`,
      bewegungen: [{ b: p2.b, start: 0.5, dauer: 2, von: [0, 0, -700] }, ...schrauben(p2, 3.2, 2.4)],
      schnur: [-30, 30].map((v) => ({ ...strich([p2.x[0] + 60, S1.m[1] + v, unten - 1], [p2.x[1] - 60, S1.m[1] + v, unten - 1], 2.8, 3) })),
      masse: [{ a: [p2.m[0] + 160, stossY - 30, unten - 3], b: [p2.m[0] + 160, stossY + 30, unten - 3], text: '6 cm Latte', dx: 74, ab: 3.2 }],
      fahnen: [{ an: [p2.m[0] - 200, stossY, unten - 2], text: 'Stoß', dx: -70, dy: 70, ab: 2.8 }],
    },
  ]
  if (mitLoch) {
    const [lx, ly, ld] = mitLoch.loecher[0], X = mitLoch.x[0] + lx, Y = mitLoch.y[1] - ly, vorLoch = platten.filter((q) => q.nr > 2 && q.nr < mitLoch.nr), h = ROH + LIFT + 14, rolle = kap.length
    if (vorLoch.length) kap.push({
      titel: 'Zweite Reihe mit dem kurzen Stück anfangen', dauer: 7.5, schnitt: S, kamera: R.raum, farbig: alt,
      text: `Die nächste Reihe beginnt an der Außenwand mit dem kurzen Stück, ${cm(L(vorLoch[0]))} cm. So liegen die Stöße nicht nebeneinander, dort würde die Fuge leicht reißen.`,
      bewegungen: vorLoch.flatMap((q) => [fuehren(q, 0.5, 2.4), ...schrauben(q, 3.4, 1.8)]), schnur: lift(vorLoch[0], unten, { fahrt: { start: 0.5, dauer: 2.4 } }).map((q) => ({ ...q, bis: Math.min(q.bis ?? 5.6, 5.6) })),
      masse: [{ a: [p1.x[1], p1.y[0], unten - 3], b: [p1.x[1], vorLoch[0].y[0], unten - 3], text: `${cm(Math.abs(vorLoch[0].y[0] - p1.y[0]))} cm versetzt`, dx: 90, ab: 5.6 }],
      fahnen: [p1, p2, ...vorLoch].map((q) => ({ ...zahlen[q.nr - 1], ab: q.nr > 2 ? 3 : 0 })),
    })
    kap.push({
      titel: 'Loch für die Leuchte bohren', dauer: 9, schnitt: S, kamera: { pos: [X + 1100, mitLoch.y[0] - 1500, 2050], ziel: [mitLoch.m[0] + 60, mitLoch.m[1] + 200, h] }, farbig: alt,
      text: `Durch Platte ${mitLoch.nr} kommt das Kabel der Deckenleuchte. Loch ${ld} mm bohren: ${cm(lx)} cm von der linken und ${cm(ly)} cm von der hinteren Kante. Messt vorher nach, wo euer Kabel wirklich hängt, und nehmt im Zweifel euer Maß.`,
      schnur: [...lift(mitLoch, unten), ...kreis([X, Y, h + 1], [1, 0, 0], [0, 1, 0], 60, 2.6)], saegen: [{ b: mitLoch.b, start: 4, schritt: step.id }],
      masse: [{ a: [mitLoch.x[0], Y, h], b: [X, Y, h], text: `${cm(lx)} cm`, dy: 24, ab: 1 }, { a: [X, Y, h], b: [X, mitLoch.y[1], h], text: `${cm(ly)} cm`, dx: 54, ab: 1.8 }],
      fahnen: [{ an: [X, Y, h], text: `Loch ${ld} mm`, dx: 90, dy: 70, ab: 4 }],
    }, {
      titel: 'Kabel einfädeln und hochkurbeln', dauer: 9.5, schnitt: S, kamera: { pos: [X + 1050, Y - 1900, 1350], ziel: [X, Y, unten - 250] }, farbig: alt,
      text: 'Kurz unter der Decke anhalten und das Kabel durch das Loch stecken. Dann weiter hoch, ausrichten und festschrauben. Das Kabel hängt danach 25 cm in den Raum, die Leuchte schließt der Elektrobetrieb an.',
      schnur: lift(mitLoch, unten, { fahrt: { start: 0.6, dauer: 4 } }).map((q) => ({ ...q, bis: Math.min(q.bis ?? 8, 8) })),
      bewegungen: [{ b: mitLoch.b, start: 0.6, dauer: 4, lager: tief, kran: { kapitel: kap.length > rolle && vorLoch.length ? rolle + 1 : rolle, start: 0.2, dauer: 0.4, hoehe: 0 } }, ...schrauben(mitLoch, 5.2, 2.6)],
      fahnen: [{ an: [X, Y, unten - 130], text: 'Kabel der Leuchte', dx: 90, dy: 50, ab: 4.8 }],
    })
  }
  if (rest.length) kap.push({
    titel: 'Dritte Reihe an der Innenwand', dauer: 2 + rest.length * 4, schnitt: S, kamera: R.raum, farbig: alt,
    text: `Die letzten ${zahl(rest.length)} Stücke sind ${cm(B(rest[0]))} cm breit. Die gesägte Kante kommt an die Innenwand, die abgeflachte an die Platte daneben. Wieder zuerst das ${L(rest[0]) > L(rest[1] || rest[0]) ? 'lange' : 'kurze'} Stück an der Außenwand.`,
    bewegungen: rest.flatMap((q, i) => [fuehren(q, 0.5 + i * 4, 1.8), ...schrauben(q, 2.5 + i * 4, 1.6)]), schnur: rest.flatMap((q, i) => lift(q, unten, { ab: i * 4, fahrt: { start: 0.5 + i * 4, dauer: 1.8 } }).map((l) => ({ ...l, bis: Math.min(l.bis ?? 4 + i * 4, 4 + i * 4) }))),
    fahnen: zahlen.map((q, i) => ({ ...q, ab: rest.includes(platten[i]) ? 2.3 + rest.indexOf(platten[i]) * 4 : 0 })),
  })
  kap.push({
    titel: 'Kontrolle', dauer: 8, schnitt: S, kamera: R.raum, farbig: alt,
    text: `${anzahl} Schrauben sind drin, kein Kopf steht vor. Drückt gegen jede Platte: Sie darf nicht nachgeben. Den Platz des Rauchmelders behaltet ihr auf dem Zettel, er wird erst nach dem Streichen angeschraubt. Gespachtelt wird, wenn der Estrich trocken ist.${andere.length ? ' Danach geht es in den anderen Räumen genauso weiter.' : ''}`,
    fahnen: mitLoch ? [{ an: [mitLoch.x[0] + mitLoch.loecher[0][0], mitLoch.y[1] - mitLoch.loecher[0][1], unten - 130], text: 'Kabel hängt frei', dx: 90, dy: 60, ab: 1.2 }] : [],
  })
  for (const r of andere) kap.push(...gkDeckeRaum(step, deckenPlatten(exp, r), kap.length))
  return { kapitel: kap }
}
