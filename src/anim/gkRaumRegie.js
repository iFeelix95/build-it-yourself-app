/**
 * Drehbuch Gipskarton Raum für Raum: DK.05 Decke, GA.xx Außenwände samt Fensterlaibung (hsb_gipskarton_raum.py). Platten, Schrauben,
 * Dosen und Latten kommen aus den Bauteilen, Revit-mm. Gezeigt wird jeder Handgriff an Schlafzimmer 1.
 */
import { cm } from './stepPlan.js'
import { cm2, raender } from './regieHilfe.js'
import { ROH, S, decken, rahmen } from './deckeRegie.js'
import { ZAHL, reihung } from './gkRegie.js'
import { kreis, strich } from './trinkwasserRegie.js'

const mitteVon = (q) => (q[0] + q[1]) / 2, gross = (t) => String(t).replace(/^./, (c) => c.toUpperCase()), zahl = (n) => ZAHL[n] || String(n)
const plus = (a, b, f = 1) => a.map((v, i) => v + b[i] * f), skalar = (a, b) => a.reduce((s, v, i) => s + v * b[i], 0)
const huelle = (b) => { const h = raender(b); return [0, 1, 2].map((i) => [Math.min(...h.map((c) => c[i][0])), Math.max(...h.map((c) => c[i][1]))]) }
const sanft = (x) => 1 - (1 - Math.min(1, Math.max(0, x))) ** 3
/** Löcher und Ausschnitt einer Platte in ihren eigenen Achsen (x = Breite ab links, y = Länge ab der Einfügeecke) */
export const formVon = (b, exp) => { const k = exp.familien[b.familie.typ].koerper[0]; return { loecher: k.loecher || [], fenster: (k.fenster || [])[0] || null } }

/* ── Decke ── */
export const LIFT = 1050 // so hoch liegt die Platte auf dem abgelassenen Lift

/** Alles zur Decke eines Raums; null ohne Platten im Export */
export function deckenPlatten(exp) {
  const alle = exp.bauteile.filter((b) => b.rolle === 'DKP')
  if (!alle.length) return null
  const a = decken(exp).find((r) => alle.some((b) => { const q = huelle(b); return r.x[0] < q[0][0] + 5 && r.x[1] > q[0][1] - 5 && r.y[0] < q[1][0] + 5 && r.y[1] > q[1][1] - 5 }))
  const sch = exp.bauteile.filter((b) => b.rolle === 'DKQ')
  const platten = alle.sort((p, q) => p.reihenfolge - q.reihenfolge).map((b, i) => {
    const [x, y, z] = huelle(b), s = sch.find((q) => { const o = q.familie.orte[0]; return o[1] > x[0] && o[1] < x[1] && o[2] > y[0] && o[2] < y[1] })
    const koepfe = s.familie.orte.map((o, n) => ({ n, p: o.slice(1, 4) })), reihen = [...new Set(koepfe.map((k) => Math.round(k.p[1])))].sort((p, q) => q - p).map((v) => koepfe.filter((k) => Math.abs(k.p[1] - v) < 2).sort((p, q) => p.p[0] - q.p[0]))
    return { b, s, nr: i + 1, x, y, z, m: [mitteVon(x), mitteVon(y)], reihen, ...formVon(b, exp) }
  })
  const reihe = [...new Set(platten.map((q) => q.x[0]))].sort((p, q) => p - q).map((v) => platten.filter((q) => q.x[0] === v))
  // Innenwände: Seite 1 trägt schon Gipskarton, Seite 2 folgt erst nach der Decke. Sichtbare Fläche und Luft bis zur Deckenplatte
  const zu = exp.bauteile.filter((b) => b.rolle === 'GKP' && /\.09$/.test(b.schritt)).map(huelle), nah = (i, v) => zu.some((h) => Math.abs((h[i][0] + h[i][1]) / 2 - v) < 13 && h[1 - i][0] < [a.y, a.x][i][1] && h[1 - i][1] > [a.y, a.x][i][0])
  const ost = { zu: nah(0, a.x[1]), luft: a.x[1] - Math.max(...platten.map((q) => q.x[1])) }, sued = { zu: nah(1, a.y[0]), luft: Math.min(...platten.map((q) => q.y[0])) - a.y[0] }
  for (const q of [ost, sued]) { q.dick = q.zu ? 12.5 : 0; q.luft -= q.dick }
  return { a, platten, reihe, unten: platten[0].z[0], oben: platten[0].z[1], ost, sued }
}

/** Plattenlift: Dreibein, Mast und zwei Träger unter der Platte. fahrt = { start, dauer } hebt mit der Platte; ohne fahrt steht er oben (hoch) oder unten */
function lift(q, unten, { fahrt = null, hoch = false, ab = 0 } = {}) {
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
  const alt = [...a.felder.flatMap((f) => f.stuecke), ...a.bahnen, ...a.klammern, ...a.stoss, ...a.rand, ...latten, ...latten.map((q) => q.schrauben), ...a.kabel, ...a.schellen].map((q) => q.b)
  const [p1, p2] = platten, mitLoch = platten.find((q) => q.loecher.length), rest = platten.filter((q) => q !== p1 && q !== p2 && (!mitLoch || q.nr > mitLoch.nr)), tief = [0, 0, ROH + LIFT - unten]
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
      text: `${gross(zahl(platten.length))} Stücke Gipskarton (${n}) schließen die Decke in ${a.name}. Danach kommt niemand mehr an Kabel und Folie. Fangt erst an, wenn der Elektrobetrieb die Leitungen freigegeben hat und Fotos mit Zollstock gemacht sind.`,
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
    text: `${anzahl} Schrauben sind drin, kein Kopf steht vor. Drückt gegen jede Platte: Sie darf nicht nachgeben. Den Platz des Rauchmelders behaltet ihr auf dem Zettel, er wird erst nach dem Streichen angeschraubt. Gespachtelt wird, wenn der Estrich trocken ist.`,
    fahnen: mitLoch ? [{ an: [mitLoch.x[0] + mitLoch.loecher[0][0], mitLoch.y[1] - mitLoch.loecher[0][1], unten - 130], text: 'Kabel hängt frei', dx: 90, dy: 60, ab: 1.2 }] : [],
  })
  return { kapitel: kap }
}

/* ── Außenwände ── */
const VOR = 560 // Platte steht beim Zuschneiden auf dem Boden vor der Wand
export const RAUM = { 'GA.01': { name: 'Schlafzimmer 1', wand: ['W9', 'W10', 'W11', 'W12'] } }
const HIMMEL = (n) => (n[0] > 0.5 ? 'West' : n[0] < -0.5 ? 'Ost' : n[1] > 0.5 ? 'Süd' : 'Nord')

/** Wandseiten eines Raums in der Reihenfolge der Arbeit; u von innen gesehen nach rechts ab der linken Plattenkante, t vor den Latten, z = Höhe */
export function raumWaende(step, exp) {
  const im = (r) => exp.bauteile.filter((b) => b.rolle === r && b.schritt === step.id).sort((a, b) => a.reihenfolge - b.reihenfolge), gap = im('GAP')
  if (!gap.length || !RAUM[step.id]) return null
  const seiten = [], latten = exp.bauteile.filter((b) => b.rolle === 'ILA').map((b) => ({ b, h: huelle(b) }))
  gap.forEach((b, i) => {
    const o = b.familie.orte[0], n = o.slice(10, 13); let s = seiten.find((q) => skalar(q.n, n) > 0.9)
    if (!s) seiten.push((s = { n, d: o.slice(4, 7), name: HIMMEL(n), platten: [], o: o.slice(1, 4) }))
    s.platten.push({ b, nr: i + 1, o: o.slice(1, 4) })
  })
  for (const s of seiten) {
    const { d, n } = s, o = s.platten.map((q) => q.o).sort((p, q) => skalar(p, d) - skalar(q, d))[0]
    s.P = (u, t, z) => [0, 1].map((i) => o[i] + d[i] * u + n[i] * t).concat(z)
    s.T = (p) => { const v = [p[0] - o[0], p[1] - o[1], 0]; return [skalar(v, d), skalar(v, n), p[2]] }
    s.raus = (t, z = 0, quer = 0) => [n[0] * t + d[0] * quer, n[1] * t + d[1] * quer, z]
    s.lage = (b) => { const h = huelle(b), p = [0, 1].map((i) => s.T(h.map((q) => q[i]))); return { u0: Math.min(p[0][0], p[1][0]), u1: Math.max(p[0][0], p[1][0]), t0: Math.min(p[0][1], p[1][1]), t1: Math.max(p[0][1], p[1][1]), z0: h[2][0], z1: h[2][1] } }
    for (const q of s.platten) {
      const [u] = s.T(q.o), sb = im('GAS').find((e) => { const [v, t] = s.T(e.familie.orte[0].slice(1, 4)); return Math.abs(t) < 40 && v > u && v < u + q.b.h })
      const koepfe = sb.familie.orte.map((p, i) => ({ n: i, p: s.T(p.slice(1, 4)) }))
      Object.assign(q, { u0: u, u1: u + q.b.h, br: q.b.h, u: u + q.b.h / 2, z0: q.o[2], z1: q.o[2] + q.b.laenge, s: sb, ...formVon(q.b, exp), reihen: [...new Set(koepfe.map((k) => Math.round(k.p[0])))].sort((a, b) => a - b).map((v) => koepfe.filter((k) => Math.abs(k.p[0] - v) < 2).sort((a, b) => a.p[2] - b.p[2])) })
    }
    s.lang = Math.max(...s.platten.map((q) => q.u1)); s.z0 = s.platten[0].z0; s.z1 = s.platten[0].z1; s.D = gap[0].b
    s.latten = latten.map((q) => ({ b: q.b, ...s.lage(q.b) })).filter((q) => Math.abs(q.t1) < 3 && q.u1 > 5 && q.u0 < s.lang - 5).map((q) => ({ ...q, u: mitteVon([q.u0, q.u1]), seite: q.z0 > 200 && q.z1 - q.z0 > 1000 })).sort((a, b) => a.u - b.u)
    s.dosen = im('GAD').map((b) => ({ b, m: s.T(b.familie.orte[0].slice(1, 4)) })).filter((q) => Math.abs(q.m[1] - 12.5) < 3)
    s.fenster = s.platten.filter((q) => q.fenster).map((q) => ({ q, u0: q.u0 + q.fenster[0], u1: q.u0 + q.fenster[2], z0: q.z0 + q.fenster[1], z1: q.z0 + q.fenster[3] }))
    const gal = im('GAL').map((b) => ({ b, ...s.lage(b), oben: Math.abs(b.familie.orte[0][12]) > 0.5 })), gat = im('GAT')
    s.laibung = s.fenster.map((f) => ({ f, teile: gal.filter((q) => q.u0 > f.u0 - 5 && q.u1 < f.u1 + 5).map((q) => ({ ...q, s: gat.find((e) => { const p = s.T(e.familie.orte[0].slice(1, 4)); return p[0] > q.u0 - 5 && p[0] < q.u1 + 5 && p[2] > q.z0 - 5 && p[2] < q.z1 + 5 }) })) })).filter((q) => q.teile.length)
  }
  return { ...RAUM[step.id], seiten, D: 12.5, platten: seiten.flatMap((s) => s.platten.map((q) => ({ ...q, s2: s }))) }
}

export function gkRaum(step, exp) {
  const g = raumWaende(step, exp)
  if (!g) return null
  const [A, B] = g.seiten, D = g.D, W = g.wand, n = A.platten[0].b.buchstabe, ns = A.platten[0].s.buchstabe, uk = A.z0
  const alt = exp.bauteile.filter((b) => /^(DKP|ILA|ILB|ELK|ELH|GKP)$/.test(b.rolle))
  const eckeR = Math.abs(skalar(B.P(0, 0, 0), A.d) - skalar(A.P(A.lang, 0, 0), A.d)) < 200 // liegt die Hausecke an Wand A rechts?
  const ecke = eckeR ? A.lang : 0, r = eckeR ? -1 : 1 // r = Richtung von der Ecke in den Raum
  const m = A.P(ecke, 0, 0), raum = { pos: plus(plus(m, A.n, 4300), B.n, 4300).slice(0, 2).concat(2050), ziel: plus(plus(m, A.n, 900), B.n, 900).slice(0, 2).concat(1150) }
  raum.hochkant = { pos: plus(plus(m, A.n, 5600), B.n, 5600).slice(0, 2).concat(2150), ziel: plus(plus(m, A.n, 950), B.n, 950).slice(0, 2).concat(1200) }
  const vorA = (u, weit = 3900, z = 1700) => ({ pos: A.P(u + r * 500, weit, z), ziel: A.P(u, 0, 1300) })
  const mann = (s, nr, u, t, bu) => ({ nr, pos: s.P(u, t, ROH), blick: s.P(bu, 0, ROH) }), rein = (s) => s.raus(65)
  const rest = (q, ohne = []) => q.reihen.map((l) => l.map((k) => k.n).filter((i) => !ohne.includes(i))).filter((l) => l.length)
  const schrauben = (s, q, start, dauer) => rest(q).map((l, i, a) => ({ b: q.s, teil: l, start: start + (i * dauer) / a.length, dauer: Math.min(0.5, dauer / a.length), von: rein(s) }))
  const [e] = A.platten, F = A.platten.find((q) => q.fenster), f = A.fenster[0], X = A.platten.find((q) => q.loecher.length), kg = Math.round(1.25 * 2.6 * 8.5)
  const steht = (kapitel, s) => ({ lager: s.raus(VOR), kran: { kapitel, start: 0.2, dauer: 0.5, hoehe: 0 } })
  const zahlen = g.seiten.flatMap((s) => s.platten.map((q) => ({ an: s.P(q.u, D, q.fenster ? 700 : 1500), text: String(q.nr), dx: 0, dy: 0, q })))
  const anzahl = g.platten.reduce((t, q) => t + q.s.familie.orte.length, 0) + A.laibung.flatMap((l) => l.teile).reduce((t, q) => t + q.s.familie.orte.length, 0)
  const maxi = Math.max(...g.platten.flatMap((q) => q.reihen.flatMap((l) => l.slice(1).map((k, i) => k.p[2] - l[i].p[2]))))
  const kap = [{
    titel: 'Überblick', dauer: 8, schnitt: W, kamera: raum, farbig: alt,
    text: `Zwei Außenwände in ${g.name}: ${zahl(g.platten.length)} Platten (${n}), alle stehend, dazu drei Streifen am Fenster. Decke und Innenwände sind schon zu. Fangt erst an, wenn die Kabel freigegeben und fotografiert sind. Eine ganze Platte wiegt ${kg} kg, tragt sie hochkant zu zweit.`,
    fahnen: zahlen.map(({ q, ...z }, i) => ({ ...z, an: plus(z.an, [0, 0, q.fenster ? 0 : i % 2 ? 350 : -250]), text: `${q.nr}: ${cm2(q.br)}`, ab: 0.8 + i * 0.4 })),
  }, {
    titel: 'Lattenmitten oben und unten anzeichnen', dauer: 8, schnitt: W, kamera: raum, farbig: alt,
    text: 'Die Mitte jeder Latte unten auf dem Beton und oben an der Decke markieren. Neben den Latten laufen Kabel: Eine Schraube daneben hält nicht und kann ein Kabel treffen.',
    schnur: g.seiten.flatMap((s) => s.latten.filter((q) => q.z1 - q.z0 > 2000).flatMap((q, i) => [strich(s.P(q.u, 4, ROH + 2), s.P(q.u, 130, ROH + 2), 0.8 + i * 0.3, 16), strich(s.P(q.u, 4, s.z1 - 4), s.P(q.u, 130, s.z1 - 4), 0.8 + i * 0.3, 16), strich(s.P(q.u, 2, ROH + 100), s.P(q.u, 2, s.z1), 0.8 + i * 0.3, 9)])),
  }]
  const kz = kap.length
  kap.push({
    titel: 'Mit der Hausecke anfangen', dauer: 8.5, schnitt: W, kamera: { pos: A.P(e.u + r * 1500, 3700, 1750), ziel: A.P(e.u + r * 300, 250, 1250) }, farbig: alt,
    text: `Platte 1 wird ${cm2(e.br)} cm breit und bleibt ${cm(e.z1 - e.z0)} cm hoch. Karton ritzen, brechen, hinten durchschneiden, Kante hobeln. Diese Platte muss zuerst hängen: Sie rutscht hinter die erste Latte der ${B.name}wand. Hinge ihre Nachbarin schon, käme sie nicht mehr hinein.`,
    masse: [{ a: A.P(e.u0 + r * 60, VOR + D, 1750), b: A.P(e.u1 + r * 60, VOR + D, 1750), text: `${cm2(e.br)} cm`, dy: -18, ab: 1 }, { a: A.P(eckeR ? e.u0 : e.u1, VOR + D, uk), b: A.P(eckeR ? e.u0 : e.u1, VOR + D, e.z1), text: `${cm(e.z1 - e.z0)} cm, nicht kürzen`, dx: -70, ab: 1.6 }],
  }, {
    titel: 'Auf Klötze stellen und in die Ecke schieben', dauer: 9, schnitt: W, kamera: { pos: A.P(ecke + r * 900, 1250, 900), ziel: A.P(ecke + r * 170, 40, 330) }, farbig: alt,
    text: `Zwei Klötze ${cm(uk - ROH)} cm hoch unterlegen: ein Rest Kantholz (8 cm) und ein Rest der 22er OSB. Die Platte ein Stück neben der Ecke andrücken, dann seitlich hinter die Latte der ${B.name}wand schieben. Zur OSB bleibt ein halber Zentimeter Luft.`,
    bewegungen: [{ b: e.b, start: 0.5, dauer: 0.1, von: A.raus(VOR, 0, r * 60), stationen: [{ start: 0.5, dauer: 2.2, lage: A.raus(1, 0, r * 60) }, { start: 3.2, dauer: 1.4, lage: [0, 0, 0] }], kran: { kapitel: kz, start: 0.2, dauer: 0.5, hoehe: 0 } }],
    schnur: [e.u0 + 220, e.u1 - 220].map((u) => ({ a: A.P(u, -30, (uk + ROH) / 2), b: A.P(u, 60, (uk + ROH) / 2), breit: 90, holz: uk - ROH })),
    masse: [{ a: A.P(e.u - 60, D + 2, ROH), b: A.P(e.u - 60, D + 2, uk), text: `${cm(uk - ROH)} cm`, dx: -56, ab: 5 }],
    fahnen: [{ an: B.P(80, 0, 700), text: `erste Latte der ${B.name}wand`, dx: 60, dy: -90, ab: 1.6 }],
  })
  // Nahaufnahme Schrauben an der Stoßkante
  const kante = eckeR ? e.reihen[0] : e.reihen[e.reihen.length - 1], xr = eckeR ? e.u0 : e.u1, nah = kante.filter((k) => k.p[2] > (f ? f.z0 - 850 : 800)).slice(0, 4), uk0 = nah[0].p[0], fertig = nah.map((k) => k.n)
  kap.push({
    titel: 'Mitten in die Latte schrauben', dauer: 9, schnitt: W, kamera: { pos: A.P(uk0 + r * 420, 1000, nah[1].p[2] + 330), ziel: A.P(uk0 + r * 60, 0, nah[1].p[2] + 90) }, farbig: alt,
    text: `Schnellbauschrauben 3,9 × 35 (${ns}), höchstens ${cm(Math.ceil(maxi))} cm auseinander. Am Stoß sitzen sie ${cm(Math.abs(uk0 - xr))} cm vom Rand, die andere Hälfte der Latte bleibt für die Nachbarplatte. Der Kopf liegt eine Spur tiefer als der Karton.`,
    bewegungen: [...nah.map((k, i) => ({ b: e.s, teil: k.n, start: 0.6 + i * 1.3, dauer: 1, von: rein(A) })), ...rest(e, fertig).map((l, i, a) => ({ b: e.s, teil: l, start: 6.2 + (i * 1.6) / a.length, dauer: 0.5, von: rein(A) }))],
    schnur: [-30, 30].map((v) => strich(A.P(xr + v, D + 1, nah[0].p[2] - 200), A.P(xr + v, D + 1, nah[3].p[2] + 100), 0.2, 2.5)),
    masse: [{ a: A.P(uk0, D + 2, nah[0].p[2]), b: A.P(uk0, D + 2, nah[1].p[2]), text: `${cm(nah[1].p[2] - nah[0].p[2])} cm`, dx: r * 60, ab: 3 }, { a: A.P(xr, D + 2, nah[2].p[2] + 40), b: A.P(uk0, D + 2, nah[2].p[2] + 40), text: `${cm(Math.abs(uk0 - xr))} cm`, dy: -24, ab: 4 }],
  })
  if (F) {
    const v = VOR + D, k = kap.length
    kap.push({
      titel: 'Fensterausschnitt sägen', dauer: 11, schnitt: W, kamera: { pos: A.P(F.u + r * 500, 3900, 1750), ziel: A.P(F.u, 250, 1300) }, farbig: alt,
      text: `Platte ${F.nr} ist eine ganze Platte mit Ausschnitt. Messt euer Fenster nach, dann anzeichnen und mit der Stichsäge sägen: ${cm(f.u1 - f.u0)} × ${cm(f.z1 - f.z0)} cm. Hebt das Stück auf, daraus schneidet ihr die Streifen für die Laibung. Neben dem Fenster bleiben nur ${cm(f.u0 - F.u0)} cm: Tragt die Platte stehend und zu zweit.`,
      saegen: [{ b: F.b, start: 5.4, schritt: step.id }], bewegungen: [],
      masse: [{ a: A.P(F.u0, v, f.z0 + 500), b: A.P(f.u0, v, f.z0 + 500), text: `${cm(f.u0 - F.u0)} cm`, dy: 30, ab: 1 }, { a: A.P(f.u0, v, f.z0 + 250), b: A.P(f.u1, v, f.z0 + 250), text: `${cm(f.u1 - f.u0)} cm`, dy: -18, ab: 1.6 }, { a: A.P(f.u1, v, f.z0 + 500), b: A.P(F.u1, v, f.z0 + 500), text: `${cm(F.u1 - f.u1)} cm`, dy: 30, ab: 2.2 }, { a: A.P(F.u, v, F.z0), b: A.P(F.u, v, f.z0), text: `${cm(f.z0 - F.z0)} cm`, dx: 54, ab: 3 }, { a: A.P(f.u1 - 250, v, f.z0), b: A.P(f.u1 - 250, v, f.z1), text: `${cm(f.z1 - f.z0)} cm`, dx: 58, ab: 3.8 }],
    }, {
      titel: `Platte ${F.nr} am Fenster`, dauer: 8, schnitt: W, kamera: { pos: A.P(F.u + r * 500, 3500, 1650), ziel: A.P(F.u, 0, 1350) }, farbig: alt,
      text: 'Auf die Klötze stellen, dicht an Platte 1 schieben und andrücken. Der Ausschnitt schließt ringsum bündig mit der Fensteröffnung ab. Die schmalen Streifen links und rechts sitzen auf den Latten direkt neben dem Fenster, dort zuerst schrauben.',
      bewegungen: [{ b: F.b, start: 0.5, dauer: 2, ...steht(k, A) }, ...schrauben(A, F, 3, 3.2)],
      schnur: [F.u0 + 220, F.u1 - 220].map((u) => ({ a: A.P(u, -30, (uk + ROH) / 2), b: A.P(u, 60, (uk + ROH) / 2), breit: 90, holz: uk - ROH })),
      personen: [mann(A, 1, F.u + r * (F.br / 2 + 330), 480, F.u)],
      fahnen: A.latten.filter((q) => q.seite).map((q, i) => ({ an: A.P(q.u, D, 1900 - i * 300), text: 'Latte am Fenster', dx: i ? 90 : -90, dy: -40, ab: 2.8 })),
    })
  }
  if (X) {
    const us = X.loecher.map((l) => X.u0 + l[0]), z = X.z0 + X.loecher[0][1], k = kap.length, v = VOR + D, links = us[0] - X.u0, um = mitteVon([us[0], us[us.length - 1]])
    kap.push({
      titel: `${gross(zahl(us.length))} Dosenlöcher sägen`, dauer: 9.5, schnitt: W, kamera: { pos: A.P(um - 500, 2350, z + 480), ziel: A.P(um - 180, VOR, z - 60) }, farbig: alt,
      text: `Platte ${X.nr} wird ${cm2(X.br)} cm breit. Löcher mit der Lochsäge 68 mm von der Sichtseite her, Mitte auf ${cm(z - X.z0)} cm Höhe: das erste ${cm2(links)} cm von der linken Kante, die anderen je ${cm(us[1] - us[0])} cm weiter. Messt vorher nach, wo eure Kabel wirklich aus der Wand kommen.`,
      saegen: [{ b: X.b, start: 5, schritt: step.id }],
      masse: [{ a: A.P(X.u0, v, z + 110), b: A.P(us[0], v, z + 110), text: `${cm2(links)} cm`, dy: -20, ab: 1 }, { a: A.P(us[0], v, z - 75), b: A.P(us[1], v, z - 75), text: `${cm(us[1] - us[0])} cm`, dy: 24, ab: 2 }, { a: A.P(us[0] - 200, v, X.z0), b: A.P(us[0] - 200, v, z), text: `${cm(z - X.z0)} cm`, dx: -58, ab: 2.8 }],
      fahnen: [{ an: A.P(us[us.length - 1], v, z), text: 'Lochsäge 68 mm', dx: 80, dy: 80, ab: 5 }],
    }, {
      titel: `Kabel durchziehen, Platte ${X.nr} andrücken`, dauer: 8.5, schnitt: W, kamera: { pos: A.P(X.u - 300, 3300, 1500), ziel: A.P(X.u, 0, 1150) }, farbig: alt,
      text: `Dicht vor die Wand stellen und jedes Kabel durch sein Loch ziehen, dann erst andrücken. Zur Innenwand hin bleibt ein halber Zentimeter Luft, die abgeflachte Kante stößt an Platte ${F ? F.nr : e.nr}. Prüfen, dass kein Kabel zwischen Latte und Platte klemmt.`,
      bewegungen: [{ b: X.b, start: 0.5, dauer: 2.4, ...steht(k, A) }, ...schrauben(A, X, 3.6, 3)],
      schnur: [X.u0 + 220, X.u1 - 220].map((u) => ({ a: A.P(u, -30, (uk + ROH) / 2), b: A.P(u, 60, (uk + ROH) / 2), breit: 90, holz: uk - ROH })),
      personen: [mann(A, 1, X.u - r * (X.br / 2 + 450), 420, X.u)],
    })
  }
  const weitere = A.platten.filter((q) => q !== e && q !== F && q !== X)
  if (weitere.length) kap.push({ titel: `Übrige Platten der ${A.name}wand`, dauer: 1 + weitere.length * 3.4, schnitt: W, kamera: vorA(A.lang / 2), farbig: alt, text: 'Genauso weiter bis zur Innenwand.', bewegungen: weitere.flatMap((q, i) => [{ b: q.b, start: 0.5 + i * 3.4, dauer: 1.3, von: A.raus(650) }, ...schrauben(A, q, 2 + i * 3.4, 1.6)]) })
  if (B) {
    const bl = B.platten, takt = 3.4, ub = eckeR ? 0 : B.lang
    kap.push({
      titel: `${B.name}wand: stumpf davorstellen`, dauer: 8, schnitt: W, kamera: { pos: plus(plus(m, A.n, 1000), B.n, 1150).slice(0, 2).concat(1750), ziel: plus(plus(m, A.n, 40), B.n, 20).slice(0, 2).concat(1450) }, farbig: alt,
      text: `Jetzt die ${B.name}wand. Platte ${bl[0].nr} (${cm2(bl[0].br)} cm) stößt mit der gesägten Kante vorn gegen Platte 1. Die Ecke ist damit geschlossen, die Fuge wird später gespachtelt.`,
      bewegungen: [{ b: bl[0].b, start: 0.6, dauer: 2, von: B.raus(600) }, ...schrauben(B, bl[0], 3.4, 2.4)],
      schnur: [strich(B.P(ub, D + 1, 1100), B.P(ub, D + 1, 1900), 2.8, 5)], fahnen: [{ an: B.P(ub, D, 1600), text: 'stößt gegen Platte 1', dx: 70, dy: -90, ab: 2.8 }],
    }, {
      titel: `Die anderen Platten der ${B.name}wand`, dauer: 1.4 + (bl.length - 1) * takt, schnitt: W, kamera: { pos: B.P(B.lang / 2 + 200, 4700, 1850), ziel: B.P(B.lang / 2, 0, 1250) }, farbig: alt,
      text: `Der Reihe nach ${reihung(bl.slice(1).map((q) => `${cm2(q.br)} cm`))} breit. Jeder Stoß liegt mitten auf einer Latte und ohne Lücke. Die letzte gesägte Kante kommt an die Innenwand.`,
      bewegungen: bl.slice(1).flatMap((q, i) => [{ b: q.b, start: 0.5 + i * takt, dauer: 1.3, von: B.raus(650) }, ...schrauben(B, q, 2 + i * takt, 1.5)]),
      fahnen: bl.map((q, i) => ({ an: B.P(q.u, D, 1500), text: String(q.nr), dx: 0, dy: 0, ab: i ? 1.8 + (i - 1) * takt : 0 })),
      personen: [mann(B, 1, B.lang * 0.03, 600, B.lang * 0.5)],
    })
  }
  if (A.dosen.length) {
    const ds = A.dosen, z = ds[0].m[2], um = mitteVon([ds[0].m[0], ds[ds.length - 1].m[0]]), cd = ds[0].b.buchstabe, kamera = { pos: A.P(um + r * 430, 900, z + 330), ziel: A.P(um, 0, z) }
    kap.push({
      titel: 'Flache Dosen einsetzen', dauer: 9, schnitt: W, kamera, farbig: alt,
      text: `Hinter der Platte sind nur 4 cm Platz bis zur OSB. Deshalb passen hier nur flache Dosen (${cd}), 47 mm tief. An jeder Dose hinten eine Öffnung ausbrechen, das beschriftete Kabel hindurchziehen und die Dose bündig eindrücken.`,
      bewegungen: ds.map((q, i) => ({ b: q.b, start: 0.8 + i * 1.5, dauer: 1.2, von: A.raus(200) })),
      masse: [{ a: A.P(ds[0].m[0], D + 3, z - 62), b: A.P(ds[1].m[0], D + 3, z - 62), text: `${cm(ds[1].m[0] - ds[0].m[0])} cm`, dy: 24, ab: 7 }], fahnen: [{ an: A.P(ds[0].m[0], D, z + 30), text: 'flache Dose, 47 mm', chip: cd, dx: -70, dy: -90, ab: 2 }],
    }, {
      titel: 'Krallen festziehen', dauer: 6.5, schnitt: W, kamera, farbig: alt, glas: [X.b],
      text: 'Die Platte ist hier durchsichtig. Zwei Schrauben je Dose ziehen hinten eine Kralle an die Platte. Nur handfest, sonst bricht der Gips. Steckdosen und Netzwerkdosen setzt der Elektrobetrieb ein.',
      fahnen: [{ an: A.P(ds[ds.length - 1].m[0], D - 6, z + 28), text: 'Krallenschraube', dx: 80, dy: 80, ab: 0.8 }],
    })
  }
  for (const l of A.laibung) {
    const o = l.teile.find((q) => q.oben), sn = l.teile.filter((q) => !q.oben), um = mitteVon([l.f.u0, l.f.u1]), t1 = D, tiefe = o.t1 - o.t0, zs = l.f.z1
    const eckig = (q, ab) => { const p = q.oben ? [[q.u0, q.t0, zs - 2], [q.u1, q.t0, zs - 2], [q.u1, t1, zs - 2], [q.u0, t1, zs - 2]] : [[q.u0 < um ? q.u0 + 2 : q.u1 - 2, q.t0, q.z0], [q.u0 < um ? q.u0 + 2 : q.u1 - 2, t1, q.z0], [q.u0 < um ? q.u0 + 2 : q.u1 - 2, t1, q.z1], [q.u0 < um ? q.u0 + 2 : q.u1 - 2, q.t0, q.z1]]; const w = p.map((c) => A.P(...c)); return w.map((c, i) => strich(c, w[(i + 1) % 4], ab, 5)) }
    const kopf = (q) => q.s.familie.orte.map((c, i) => ({ n: i, p: A.T(c.slice(1, 4)) })), kO = kopf(o), hinten = kO.filter((k) => k.p[1] < mitteVon([o.t0, o.t1])).map((k) => k.n), vorn = kO.map((k) => k.n).filter((i) => !hinten.includes(i))
    kap.push({
      titel: 'Drei Streifen für die Laibung', dauer: 8.5, schnitt: W, kamera: { pos: A.P(um + r * 900, 2100, 1350), ziel: A.P(um, -40, 1780) }, farbig: alt,
      text: `Laibung heißt die Fläche rings um das Fenster in der Wand. Aus dem Ausschnitt drei Streifen schneiden, alle ${cm2(tiefe)} cm breit: einen mit ${cm(o.u1 - o.u0)} cm für oben, zwei mit ${cm2(sn[0].z1 - sn[0].z0)} cm für die Seiten. Unten bleibt frei, dort kommt später die Fensterbank hin.`,
      schnur: [...eckig(o, 0.8), ...sn.flatMap((q, i) => eckig(q, 2 + i * 0.8))],
      masse: [{ a: A.P(o.u0, t1 + 3, zs - 60), b: A.P(o.u1, t1 + 3, zs - 60), text: `${cm(o.u1 - o.u0)} cm`, dy: 30, ab: 1 }, { a: A.P(sn[0].u0 + 60, t1 + 3, sn[0].z0), b: A.P(sn[0].u0 + 60, t1 + 3, sn[0].z1), text: `${cm2(sn[0].z1 - sn[0].z0)} cm`, dx: 70, ab: 2.4 }],
    }, {
      titel: 'Oben anfangen', dauer: 9, schnitt: W, kamera: { pos: A.P(um + r * 330, 520, zs - 900), ziel: A.P(um + r * 60, -60, zs - 60) }, farbig: alt,
      text: `Streifen nach oben andrücken und hinten dicht an den Fensterrahmen schieben, vorn schließt er bündig mit der Wandplatte ab. ${gross(zahl(kO.length))} Schrauben senkrecht nach oben, alle in den Fenstersturz, das dicke Holz über dem Fenster.`,
      bewegungen: [{ b: o.b, start: 0.6, dauer: 0.1, von: A.raus(420, -60), stationen: [{ start: 0.6, dauer: 1.6, lage: A.raus(30, -60) }, { start: 2.2, dauer: 0.6, lage: A.raus(30, 0) }, { start: 2.8, dauer: 0.6, lage: [0, 0, 0] }] }, { b: o.s, teil: hinten, start: 3.8, dauer: 1, von: [0, 0, -60] }, { b: o.s, teil: vorn, start: 5.2, dauer: 1, von: [0, 0, -60] }],
      fahnen: [{ an: A.P(o.u1 - 150, t1, zs - 8), text: 'vorn bündig', dx: 70, dy: 80, ab: 3 }, { an: A.P(o.u0 + 180, o.t0, zs - 16), text: 'dicht am Fensterrahmen', dx: -60, dy: 110, ab: 3.4 }],
    }, {
      titel: 'Seiten darunterstellen', dauer: 9.5, schnitt: W, kamera: { pos: A.P(um + r * 1050, 1500, 1500), ziel: A.P(um - r * 100, -60, 1700) }, farbig: alt,
      text: `Die Seitenteile stehen auf dem Brüstungsholz und stützen den oberen Streifen. Je ${zahl(sn[0].s.familie.orte.length)} Schrauben: eine Reihe hinten in den Ständer, eine vorn in die Latte neben dem Fenster. Die Kante zur Wandplatte bekommt beim Spachteln ein Eckprofil.`,
      bewegungen: sn.flatMap((q, i) => { const ks = kopf(q), tm = mitteVon([q.t0, q.t1]), quer = q.u0 < um ? 40 : -40; return [{ b: q.b, start: 0.6 + i * 3.6, dauer: 0.1, von: A.raus(420, 0, quer), stationen: [{ start: 0.6 + i * 3.6, dauer: 1.2, lage: A.raus(0, 0, quer) }, { start: 1.9 + i * 3.6, dauer: 0.5, lage: [0, 0, 0] }] }, ...[ks.filter((k) => k.p[1] < tm), ks.filter((k) => k.p[1] >= tm)].map((t, j) => ({ b: q.s, teil: t.map((k) => k.n), start: 2.6 + i * 3.6 + j * 0.7, dauer: 0.6, von: A.raus(0, 0, q.u0 < um ? 60 : -60) }))] }),
    })
  }
  kap.push({
    titel: 'Kontrolle', dauer: 8, schnitt: W, kamera: raum, farbig: alt,
    text: `${anzahl} Schrauben sind drin, kein Kopf steht vor. Klötze herausziehen: Der Spalt am Boden bleibt, ihn verdeckt später der Fußboden. Alle Kabel sind in ihren Dosen. Gespachtelt wird erst, wenn der Estrich trocken ist, sonst reißen die Fugen.`,
    fahnen: zahlen.map(({ q, ...z }) => ({ ...z, text: String(q.nr) })),
  })
  return { kapitel: kap }
}
