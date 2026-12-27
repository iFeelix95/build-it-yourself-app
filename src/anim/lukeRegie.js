/**
 * Drehbuch Bodenluke im Flur (LU.01 Wechsel, LU.02 Öffnung, LU.03 Bodentreppe, LU.04 Schutzgeländer). Spielt in der Decken-Szene (Modul DK).
 * Öffnung = lichter Raum zwischen zwei Deckenbalken und den beiden Wechseln (Rolle LUW), alles in Revit-mm aus den Bauteilen.
 */
import { cm } from './stepPlan.js'
import { raender } from './regieHilfe.js'
import { kreis, strich } from './trinkwasserRegie.js'

const ROH = -15, S = ['W11', 'W12', 'W14', 'W15'], fertig = new WeakMap()
const huelle = (b) => { const h = raender(b); return [0, 1, 2].map((i) => [Math.min(...h.map((c) => c[i][0])), Math.max(...h.map((c) => c[i][1]))]) }

/** Alles zur Luke oder null ohne Wechsel im Export. */
export function luke(exp) {
  if (!fertig.has(exp)) fertig.set(exp, lesen(exp))
  return fertig.get(exp)
}
function lesen(exp) {
  const art = (r) => exp.bauteile.filter((b) => b.rolle === r), wechsel = art('LUW').map((b) => ({ b, h: huelle(b) })).sort((p, q) => p.h[1][0] - q.h[1][0])
  if (wechsel.length !== 2) return null
  const x = wechsel[0].h[0], y = [wechsel[0].h[1][1], wechsel[1].h[1][0]], u = wechsel[0].h[2][0], o = wechsel[0].h[2][1]
  // Deckenplatten, die über der Öffnung liegen: Sie werden in LU.02 durchgesägt
  const platten = exp.bauteile.filter((b) => b.rolle === 'DBL' && b.profil && b.profil.von < x[1] && b.profil.bis > x[0]).filter((b) => { const v = b.profil.punkte.map((p) => p[0]); return Math.min(...v) < y[1] && Math.max(...v) > y[0] })
  const balken = exp.bauteile.filter((b) => b.rolle === 'DB' && b.lage).filter((b) => { const [bx, by] = huelleHolz(b); return by[0] < y[0] && by[1] > y[1] && (Math.abs(bx[1] - x[0]) < 5 || Math.abs(bx[0] - x[1]) < 5) })
  const nord = Math.max(...exp.bauteile.filter((b) => b.rolle === 'DKF').flatMap((b) => raender(b)).map((h) => h[1][1]))
  return { x, y, u, o, m: [(x[0] + x[1]) / 2, (y[0] + y[1]) / 2], wechsel, platten, balken, nord, vg: art('LUV'), hb: art('LUS'), kasten: art('LUK')[0], halt: art('LUF')[0], deckel: art('LUD')[0], treppe: art('LUL').sort((p, q) => p.reihenfolge - q.reihenfolge), pfosten: art('LUG'), rohre: art('LUR'), buegel: art('LUB')[0], fuss: art('LUH')[0], klein: art('LUM')[0] }
}
function huelleHolz(b) { const { ursprung: o, x, y, z } = b.lage, e = [0, 1, 2].map((i) => { const v = [0, b.laenge].flatMap((p) => [0, b.b].flatMap((q) => [0, b.h].map((r) => o[i] + x[i] * p + y[i] * q + z[i] * r))); return [Math.min(...v), Math.max(...v)] }); return e }

/* Klappbewegung in der Ebene y/z: Drehung um einen Punkt, Bewegungen hintereinander [Winkel, dy, dz] */
const drehe = ([w, y, z], [a, b]) => [Math.cos(w) * a - Math.sin(w) * b + y, Math.sin(w) * a + Math.cos(w) * b + z]
const um = ([a, b], w) => { const [c, d] = drehe([w, 0, 0], [a, b]); return [w, a - c, b - d] }
const nach = (p, q) => { const [y, z] = drehe(p, [q[1], q[2]]); return [p[0] + q[0], y, z] } // erst q, dann p
const teil = (s, von) => Math.max(0, Math.min(1, s - von)), GRAD = Math.PI / 180
/** Wie weit die Treppe offen ist: 0 zu, 1 Deckel auf 45°, 2 mittleres Teil, 3 unteres Teil ausgeklappt, 4 unten aufgesetzt */
export function klappen(L) {
  const [t1, t2, t3] = L.treppe.map(huelle), d = huelle(L.deckel), H = [d[1][0], d[2][0]]
  const P2 = [(t1[1][1] + t2[1][1]) / 2, (t1[2][1] + t2[2][0]) / 2], P3 = [t3[1][0], (t2[2][1] + t3[2][0]) / 2]
  // Winkel, bei dem die unterste Kante auf der Rohplatte steht
  const lang = 2 * P2[0] - P3[0] + (t3[1][1] - t3[1][0]) - H[0], dick = t1[2][0] - H[1]
  let auf = 45; while (auf < 85 && H[1] - lang * Math.sin(auf * GRAD) + dick * Math.cos(auf * GRAD) > ROH) auf += 0.1
  const deckel = (s) => um(H, -GRAD * (45 * teil(s, 0) + (auf - 45) * teil(s, 3)))
  const zwei = (s) => nach(deckel(s), um(P2, -Math.PI * teil(s, 1)))
  return { auf, lang, f: [deckel, deckel, zwei, (s) => nach(zwei(s), um(P3, Math.PI * teil(s, 2)))] } // Deckel, Teil 1, 2, 3
}

/** Rest OSB, der die Öffnung oben abdeckt, bis das Geländer steht: liegt links und rechts auf den Balken, passt zwischen die Pfosten */
const deckplatte = (L, mehr = {}) => ({ a: [L.m[0], L.y[0] + 10, L.o + 33], b: [L.m[0], L.y[1] - 10, L.o + 33], breit: L.x[1] - L.x[0] + 320, holz: 20, ...mehr })
/** Ränder der Öffnung als Linienzug auf der Höhe z */
const rand = (L, z, ab, takt = 0, breit = 6, dunkel = false) => { const { x, y } = L, e = [[x[0], y[0], z], [x[1], y[0], z], [x[1], y[1], z], [x[0], y[1], z]]; return e.map((p, i) => ({ ...strich(p, e[(i + 1) % 4], ab + i * takt, breit), dunkel })) }
const von = (L, d = 1500, tief = 2050, dx = -260) => ({ pos: [L.m[0] + dx, L.y[0] - d, L.u - tief], ziel: [L.m[0], L.m[1] + 80, L.u] })
/** zwei kleine Bühnen vor und hinter der Öffnung, dazwischen bleibt Platz für den Kasten */
function buehnen(L, ab = 0) {
  const o = ROH + 550, stand = [L.y[0] - 480, L.y[1] + 480], c = L.m[0]
  return {
    schnur: stand.flatMap((v) => [{ a: [c, v - 380, o - 20], b: [c, v + 380, o - 20], breit: 420, holz: 40, ab }, ...[-260, 260].flatMap((d) => [-170, 170].map((e) => ({ a: [c + e, v + d, ROH], b: [c + e, v + d, o - 40], breit: 60, holz: 60, ab })))]),
    personen: stand.map((v, i) => ({ nr: i + 1, pos: [c, v, o], blick: [c, L.m[1], o] })),
  }
}

/* ── LU.01 ── */
function wechsel(L) {
  const { x, y, u, wechsel: [w1, w2], vg, nord, m } = L, breit = x[1] - x[0], lang = y[1] - y[0], nr = w1.b.buchstabe, ns = vg[0].buchstabe, z = u - 5
  const orte = vg.map((b) => b.familie.orte.map((o, i) => ({ i, p: o.slice(1, 4) }))), v2 = vg.find((b) => Math.abs(b.familie.orte[0][2] - y[1]) < 5), v1 = vg.find((b) => b !== v2), O = v2 === vg[0] ? orte[0] : orte[1], links = O.filter((q) => q.p[0] < m[0]), eck = links[1].p
  const ein = (w, start) => ({ b: w.b, start, dauer: 0.1, von: [0, 0, -1500], stationen: [{ start: start + 0.1, dauer: 1.2, lage: [0, 0, -320] }, { start: start + 1.6, dauer: 1.6, lage: [0, 0, 0] }] })
  const schrauben = (b, start, takt) => b.familie.orte.map((o, i) => ({ b, teil: i, start: start + i * takt, dauer: takt * 0.8, von: [o[4] * 170, o[5] * 170, 0] })), dia = Math.hypot(breit, lang)
  return [
    {
      titel: 'Hier kommt die Luke hin', dauer: 8.5, schnitt: S, kamera: von(L, 1900, 2250),
      text: 'Ihr steht im Flur und schaut an die Decke. Zwischen zwei Balken entsteht der Zugang zum Spitzboden, mit einer Treppe zum Ausklappen. Die Balken bleiben ganz, keiner wird durchgesägt. Macht das vor der Dämmung, danach kommt ihr nicht mehr an die Balken.',
      schnur: rand(L, z, 1, 0.4), fahnen: [{ an: [m[0], m[1], u], text: 'hier die Öffnung', dx: 90, dy: 80, ab: 2.4 }, { an: [x[0] - 40, y[0] - 500, u], text: 'Balken bleibt ganz', dx: -60, dy: 90, ab: 3.4 }],
    },
    {
      titel: 'Öffnung anzeichnen', dauer: 11, schnitt: S, kamera: { pos: [m[0] - 420, y[0] - 700, u - 2300], ziel: [m[0], (y[0] + nord) / 2 + 100, u] },
      text: `Ab der Außenwand im Norden messen, innen ab der OSB: ${cm(nord - y[1])} cm und ${cm(nord - y[0])} cm, an beiden Balken. Dazwischen liegt die Öffnung, ${cm(lang)} cm lang. Vom einen Balken zum anderen müssen es ${cm(breit)} cm sein. Messt nach, bevor ihr die Treppe bestellt.`,
      schnur: [strich([x[0] - 70, y[1], z], [x[1] + 70, y[1], z], 1, 6), strich([x[0] - 70, y[0], z], [x[1] + 70, y[0], z], 3.4, 6)],
      masse: [{ a: [x[1] + 60, nord, z], b: [x[1] + 60, y[1], z], text: `${cm(nord - y[1])} cm`, dx: 60, ab: 1.2 }, { a: [x[0] - 60, nord, z], b: [x[0] - 60, y[0], z], text: `${cm(nord - y[0])} cm`, dx: -60, ab: 3.6 }, { a: [x[0], m[1], z], b: [x[1], m[1], z], text: `${cm(breit)} cm`, dy: 30, ab: 6 }],
    },
    {
      titel: 'Erstes Querholz einklopfen', dauer: 10.5, schnitt: S, kamera: { pos: [m[0] - 300, y[1] - 1750, u - 1050], ziel: [m[0], y[1] + 20, u + 90] },
      text: `Zwei Hölzer 8 × 28 cm (${nr}) auf ${cm(breit)} cm schneiden, sie heißen Wechsel. Das erste hochkant zwischen die Balken klopfen, außerhalb des Strichs. Oben stößt es an die Deckenplatte, unten ist es bündig mit den Balken. Es soll von allein klemmen.`,
      schnur: [strich([x[0] - 70, y[1], z], [x[1] + 70, y[1], z], 0, 6)], bewegungen: [ein(w2, 0.8)],
      masse: [{ a: [x[0], y[1] - 5, u - 4], b: [x[1], y[1] - 5, u - 4], text: `${cm(breit)} cm`, dy: 30, ab: 4.6 }, { a: [x[1] - 60, y[1] - 5, u], b: [x[1] - 60, y[1] - 5, L.o], text: '28 cm', dx: -44, ab: 5.4 }],
      fahnen: [{ an: [m[0], y[1], u + 150], text: 'Wechsel', chip: nr, dx: -110, dy: -90, ab: 4 }],
    },
    {
      titel: 'Schräg in den Balken schrauben', dauer: 12.5, schnitt: S, glas: [w2.b], kamera: { pos: [x[0] + 430, y[1] - 620, u - 190], ziel: [x[0] + 40, y[1] + 30, u + 130] },
      text: `Das Holz ist hier durchsichtig. Je Ende drei Schrauben 8 × 140 (${ns}): ${cm(eck[0] - x[0])} cm neben dem Balken ansetzen, ${links.map((q) => cm(q.p[2] - u)).join(', ')} cm über der Unterkante. Waagerecht unter 45 Grad in den Balken drehen, bis der Kopf im Holz sitzt. Ansetzen und die ersten Umdrehungen gerade bohren, dann schräg stellen.`,
      bewegungen: schrauben(v2, 1.2, 1.25),
      masse: [{ a: [x[0], y[1] - 5, u + 20], b: [eck[0], y[1] - 5, u + 20], text: `${cm(eck[0] - x[0])} cm`, dy: 34, ab: 4 }, ...links.slice(0, 1).map((q) => ({ a: [eck[0] + 26, y[1] - 5, u], b: [eck[0] + 26, y[1] - 5, q.p[2]], text: `${cm(q.p[2] - u)} cm`, dx: 56, ab: 5 }))],
      fahnen: [{ an: eck, text: '45 Grad', chip: ns, dx: 90, dy: -70, ab: 2.6 }],
    },
    {
      titel: 'Zweites Querholz genauso', dauer: 12, schnitt: S, kamera: { pos: [m[0] + 280, y[0] + 1750, u - 1050], ziel: [m[0], y[0] - 20, u + 90] },
      text: 'Das zweite Holz am anderen Strich, wieder außerhalb der Öffnung. Auch hier drei Schrauben je Ende, von der Seite der Öffnung aus.',
      bewegungen: [ein(w1, 0.6), ...schrauben(v1, 4.4, 0.95)],
    },
    {
      titel: 'Kontrolle über Eck', dauer: 8.5, schnitt: S, kamera: von(L, 900, 2050, -200),
      text: `Beide Diagonalen messen. Sie müssen gleich lang sein, rechnerisch ${cm(dia)} cm. Sind sie verschieden, klemmt später der Deckel: Holz mit dem Hammer nachrücken, bevor alle Schrauben ganz fest sind.`,
      schnur: [strich([x[0], y[0], z], [x[1], y[1], z], 0.8, 5), strich([x[1], y[0], z], [x[0], y[1], z], 2, 5)],
      fahnen: [{ an: [x[0] + breit * 0.25, y[0] + lang * 0.25, z], text: `${cm(dia)} cm`, dx: -80, dy: 70, ab: 1.4 }, { an: [x[1] - breit * 0.25, y[0] + lang * 0.25, z], text: `${cm(dia)} cm`, dx: 80, dy: 70, ab: 2.6 }],
    },
  ]
}

/* ── LU.02 ── */
function oeffnung(L) {
  const { x, y, u, o, m, hb } = L, z = o - 3, ns = hb[0].buchstabe, ecken = [[x[0] + 14, y[0] + 14], [x[1] - 14, y[0] + 14], [x[1] - 14, y[1] - 14], [x[0] + 14, y[1] - 14]], kam = { pos: [m[0] - 380, y[0] - 420, u - 1500], ziel: [m[0], m[1] + 30, o] }
  const loch = (p, ab) => [...kreis([p[0], p[1], z], [1, 0, 0], [0, 1, 0], 14, ab).map((q) => ({ ...q, breit: 7, dunkel: true })), ...kreis([p[0], p[1], u - 3], [1, 0, 0], [0, 1, 0], 90, ab)], unten = ROH + 12, g = y[1] - y[0]
  const kap = [
    {
      titel: 'Vier Löcher in die Ecken', dauer: 9, schnitt: S, kamera: kam,
      text: 'Bisher war die Decke zu, damit beim Dachbau niemand hineinfällt. In jeder Ecke zwischen Balken und Wechsel ein Loch von 12 mm nach oben durch die Deckenplatte bohren. Schutzbrille aufsetzen. Vorher nachsehen, dass oben niemand steht und nichts liegt.',
      schnur: ecken.flatMap((p, i) => loch(p, 0.8 + i * 1.2)), fahnen: [{ an: [...ecken[0], z], text: 'Loch 12 mm', dx: -90, dy: 80, ab: 1.2 }],
    },
    {
      titel: 'An den Balken entlang sägen', dauer: 11, schnitt: S, kamera: kam,
      text: 'Säbelsäge mit langem Blatt flach an das Holz legen und von Loch zu Loch sägen, zuerst die beiden langen Seiten. Höchstens 5 mm Platte dürfen über die Balken hinausstehen. In die Balken nicht hineinsägen.',
    },
    {
      titel: 'Platte abfangen', dauer: 8, schnitt: S, kamera: von(L, 1500, 1500, -420),
      text: 'Vor dem letzten Schnitt hält die zweite Person das Stück mit einer Latte von unten. Es wiegt rund 9 kg und kommt in zwei Teilen, weil hier ein Plattenstoß liegt. Nicht darunter stehen. Ein Stück aufheben: Es deckt gleich die Öffnung ab.',
    },
    {
      titel: 'Oben festschrauben', dauer: 10.5, schnitt: ['DEP'], kamera: { pos: [m[0] - 800, y[0] - 850, o + 1150], ziel: [m[0], m[1], o] },
      text: `Auf der Stehleiter durch die Öffnung greifen. Je Seite drei Schrauben 5 × 80 (${ns}) durch die Deckenplatte in den Wechsel drehen, 4 cm neben der Kante. So ist der neue Plattenrand gehalten. Kanten mit dem Schleifklotz brechen.`,
      bewegungen: hb.flatMap((b, j) => b.familie.orte.map((_, i) => ({ b, teil: i, start: 0.8 + (j * 3 + i) * 1.1, dauer: 0.9, von: [0, 0, 170] }))),
      masse: [{ a: [x[1] + 60, y[1], o + 25], b: [x[1] + 60, y[1] + 40, o + 25], text: '4 cm', dx: 50, ab: 6 }], fahnen: [{ an: [m[0], y[0] - 40, o + 22], text: '3 Schrauben je Seite', chip: ns, dx: -110, dy: 70, ab: 3 }],
    },
    {
      titel: 'Öffnung oben abdecken', dauer: 7.5, schnitt: ['DEP'], kamera: { pos: [m[0] - 1450, y[0] - 1550, o + 1900], ziel: [m[0], m[1], o] },
      text: `Ab jetzt ist hier eine Absturzstelle. Einen Rest OSB, ${cm(y[1] - y[0] - 20)} × ${cm(x[1] - x[0] + 320)} cm, schräg durch die Öffnung schieben und oben querlegen, die lange Kante längs. Er liegt breit auf beiden Balken. Von unten zwei kurze Latten dagegenschrauben, die stramm zwischen den Balken sitzen. So rutscht nichts weg. Mit „Loch“ beschriften.`,
      schnur: [deckplatte(L, { ab: 1.2 })], fahnen: [{ an: [m[0], m[1], o + 45], text: 'Rest OSB, von unten gesichert', dx: 90, dy: -80, ab: 2 }],
    },
  ]
  const e = [[x[0] + 4, y[0] + 4], [x[0] + 4, y[1] - 4], [x[1] - 4, y[1] - 4], [x[1] - 4, y[0] + 4]]
  // lange Seiten zuerst, je Stück ein kurzer Zug
  kap[1].schnur = [[0, 1], [3, 2], [0, 3], [1, 2]].flatMap(([a, b], i) => Array.from({ length: 8 }, (_, k) => { const p = (f) => [0, 1].map((n) => e[a][n] + (e[b][n] - e[a][n]) * f); return { a: [...p(k / 8), z], b: [...p((k + 1) / 8), z], breit: 7, dunkel: true, ab: 1 + i * 2 + k * 0.22 } }))
  // erst hängt das gesägte Stück an der Latte der zweiten Person, dann liegt es auf dem Boden
  const halb = (dz, ab, bis) => [[y[0] + 6, y[0] + g * 0.38], [y[0] + g * 0.42, y[1] - 6]].map(([a, b], i) => ({ a: [m[0], a, dz + i * 26], b: [m[0], b, dz + i * 26], breit: x[1] - x[0] - 12, holz: 22, ab, bis }))
  kap[2].schnur = [...halb(u - 420, 1.4, 5), { a: [m[0], m[1], ROH], b: [m[0], m[1], u - 432], breit: 60, holz: 40, ab: 0.4, bis: 5 }, ...halb(unten, 5)]
  for (const k of kap) k.farbig = L.wechsel.map((q) => q.b)
  // Loch in jeder Deckenplatte über der Öffnung, offen ab dem Abfangen
  return { kapitel: kap, loecher: L.platten.map((b) => ({ stab: b, rechteck: [x, y], kapitel: kap[2], ab: 1.4 })) }
}

/* ── LU.03 ── */
function treppe(L) {
  const { x, y, u, m, kasten, halt, deckel, treppe: t } = L, k = huelle(kasten), kl = klappen(L), nr = kasten.buchstabe, ns = halt.buchstabe, tief = Math.floor(u - k[2][0]), boden = [0, 0, ROH - k[2][0] + 3], luft = (x[1] - x[0] - (k[0][1] - k[0][0])) / 2
  const alle = [deckel, ...t], packVon = [0, -1180, ROH - huelle(t[0])[2][0] + 3], F = kl.f
  const mit = (b) => ({ b, start: 0.3, dauer: 0.1, von: boden, stationen: [{ kapitel: 2, start: 1, dauer: 4, lage: [0, 0, -6] }, { kapitel: 3, start: 1, dauer: 1.2, lage: [0, 0, 0] }] })
  const gelenk = (i) => ({ f: F[i], stationen: [
    { kapitel: 5, start: 1.6, dauer: 1.6, von: 0, bis: 1 }, { kapitel: 6, start: 1, dauer: 2, von: 1, bis: 2 }, { kapitel: 6, start: 3.4, dauer: 2, von: 2, bis: 3 }, { kapitel: 6, start: 5.8, dauer: 1.6, von: 3, bis: 4 },
    { kapitel: 7, start: 5, dauer: 1, von: 4, bis: 3 }, { kapitel: 7, start: 6, dauer: 1, von: 3, bis: 2 }, { kapitel: 7, start: 7, dauer: 1, von: 2, bis: 1 }, { kapitel: 7, start: 8.2, dauer: 1.6, von: 1, bis: 0 }] })
  const ecken = [y[0] + 130, y[1] - 130], kloetze = ecken.flatMap((v) => [x[0] - 45, x[1] + 45].map((q) => ({ a: [q, v - 60, u - 27], b: [q, v + 60, u - 27], breit: 40, holz: 54 }))), latten = (ab) => ecken.map((v) => ({ a: [x[0] - 110, v, u - tief - 21], b: [x[1] + 110, v, u - tief - 21], breit: 60, holz: 36, ab }))
  const seite = { pos: [m[0] - 3300, y[0] - 1500, 1500], ziel: [m[0], m[1] + 60, 1500], hochkant: { pos: [m[0] - 1900, y[0] - 2600, 1500], ziel: [m[0], m[1] + 60, 1480] } }, orte = halt.familie.orte
  const kapitel = [
    {
      titel: 'Treppe aus dem Kasten nehmen', dauer: 9.5, schnitt: S, kamera: { pos: [m[0] - 900, y[0] - 3300, 2100], ziel: [m[0], y[0] - 100, 150] },
      text: `Die Bodentreppe (${nr}) kommt fertig zusammengebaut, als Sondermaß ${cm(k[1][1] - k[1][0] + 15)} × ${cm(x[1] - x[0])} cm. Erst die Anleitung des Herstellers lesen. Dann die dreiteilige Treppe vom Deckel aushängen und zur Seite legen. Der Kasten ist jetzt leicht genug für zwei.`,
      bewegungen: [mit(kasten), { ...mit(deckel), gelenk: gelenk(0) }, ...t.map((b, i) => ({ b, start: 0.3, dauer: 0.1, von: boden, stationen: [{ start: 2.6, dauer: 1.2, lage: [0, 0, boden[2] + 650] }, { start: 3.8, dauer: 1.6, lage: [0, packVon[1], boden[2] + 650] }, { start: 5.4, dauer: 1, lage: packVon }, { kapitel: 5, start: 1.6, dauer: 0.1, lage: packVon }, { kapitel: 5, start: 4, dauer: 3, lage: [0, 0, 0] }], gelenk: gelenk(i + 1) }))],
      fahnen: [{ an: [m[0], y[1] - 200, ROH + 360], text: 'Kasten mit Deckel', chip: nr, dx: 90, dy: -90, ab: 1 }, { an: [m[0], y[0] - 700, ROH + 260], text: 'Treppe, dreiteilig', dx: -70, dy: -120, ab: 6.6 }],
    },
    {
      titel: 'Auflager für den Kasten bauen', dauer: 10, schnitt: S, kamera: { pos: [m[0] - 380, y[0] - 1150, u - 1300], ziel: [m[0], m[1] - 60, u - 40] },
      text: `Über Kopf halten geht nicht lange gut. Vier Klötze 4 × 6 cm hochkant neben die Ecken unter die Balken schrauben. Darunter kommen zwei Hilfslatten, jede hängt erst an einer Schraube und ist zur Seite gedreht. Am Ende kommt alles wieder ab.`,
      schnur: [...kloetze.map((q, i) => ({ ...q, ab: 0.8 + i * 0.8 })), ...ecken.map((v, i) => ({ a: [x[0] - 45, v, u - tief - 21], b: [x[0] - 45, v + (i ? 1 : -1) * 700, u - tief - 21], breit: 60, holz: 36, ab: 4.4 + i * 1.2 }))],
      fahnen: [{ an: [x[0] - 45, ecken[0], u - 40], text: 'Klotz 4 × 6 cm', dx: -80, dy: -90, ab: 2 }, { an: [x[0] - 45, ecken[1] + 450, u - tief - 30], text: 'Hilfslatte, weggedreht', dx: -60, dy: -80, ab: 6 }],
    },
    {
      titel: 'Kasten hochschieben', dauer: 9.5, schnitt: S, kamera: seite, personen: buehnen(L).personen,
      text: 'Vorher die zwei Latten unter der Abdeckung abschrauben, die Platte bleibt oben lose liegen. Dann den Kasten zu zweit in die Öffnung schieben, der Deckel bleibt zu. Jeder dreht mit einer Hand eine Hilfslatte unter den Kasten und setzt die zweite Schraube. Erst loslassen, wenn beide Latten fest sind.',
      schnur: [...buehnen(L).schnur, ...kloetze, ...latten(6)],
    },
    {
      titel: 'Genau ausrichten', dauer: 11, schnitt: S, kamera: { pos: [x[0] - 330, y[0] - 560, u - 420], ziel: [x[0] + 190, y[0] + 210, u - 30] },
      text: `Mit Keilen anheben, bis die Unterkante genau ${cm(tief)} cm unter den Balken liegt: Dort endet später der Gipskarton. Rundum bleibt gleich viel Luft, knapp 1 cm je Seite. Beide Diagonalen im Kasten messen, sie müssen gleich sein.`,
      schnur: [...kloetze, ...latten(0)],
      masse: [{ a: [k[0][0] - 2, y[0] + 330, k[2][0]], b: [k[0][0] - 2, y[0] + 330, u], text: `${cm(tief)} cm`, dx: -50, ab: 2.6 }],
      fahnen: [{ an: [x[0] + luft / 2, y[0] + 20, u], text: 'knapp 1 cm Luft', dx: -40, dy: 110, ab: 4 }],
    },
    {
      titel: 'Kasten an die Balken schrauben', dauer: 11, schnitt: S, glas: [kasten, deckel], kamera: { pos: [m[0] - 330, y[0] - 700, u - 700], ziel: [m[0], m[1] - 100, u + 100] },
      text: `Der Kasten ist hier durchsichtig. Wo eine Schraube sitzt, dünnes Holz in die Fuge schieben, sonst verzieht er sich. Je Balken drei Schrauben 6 × 100 (${ns}) durch den Kasten drehen, ${cm(orte[0][3] - u)} cm über der Balkenunterkante. Danach Diagonalen noch einmal messen.`,
      schnur: kloetze, bewegungen: orte.map((q, i) => ({ b: halt, teil: i, start: 1 + i * 1.3, dauer: 1, von: [q[4] * 170, q[5] * 170, 0] })),
      fahnen: [{ an: orte[0].slice(1, 4), text: '3 Schrauben je Balken', chip: ns, dx: 100, dy: -70, ab: 2.4 }],
    },
    {
      titel: 'Treppe einhängen', dauer: 9, schnitt: S, kamera: seite, personen: buehnen(L).personen.slice(0, 1).map((p) => ({ ...p, pos: [m[0], y[1] + 750, ROH], blick: [m[0], m[1], ROH] })),
      text: 'Hilfslatten und Klötze abschrauben. Deckel öffnen, bis er schräg hängt. Dann die Treppe zusammengeklappt zu zweit auf den Deckel heben und einhängen. Den Deckel dabei festhalten: Die Federn sind auf das Gewicht der Treppe eingestellt.',
    },
    {
      titel: 'Ausklappen und Länge prüfen', dauer: 11, schnitt: S, kamera: seite,
      text: 'Erst das mittlere Teil ausklappen, dann das untere, zuletzt aufsetzen. Alle drei Teile müssen eine gerade Linie bilden, ohne Knick. Das untere Teil jetzt noch nicht kürzen: Der fertige Fußboden wird 19 cm höher. Gekürzt wird erst danach, nach Anleitung des Herstellers.',
      fahnen: [{ an: [m[0] + 150, y[0] + 900, 600], text: 'keine Knicke', dx: 90, dy: -40, ab: 8 }],
    },
    {
      titel: 'Schließen, Fuge ausstopfen', dauer: 14, schnitt: S, kamera: { pos: [m[0] - 420, y[0] - 1500, u - 1750], ziel: [m[0], m[1] - 60, u - 40] },
      text: 'Oben bleibt die Abdeckung liegen, bis im nächsten Schritt das Geländer steht. Treppe wieder zusammenklappen und schließen, der Deckel darf nirgends streifen. Fuge rundum mit Mineralwolle ausstopfen. Luftdicht wird sie erst mit der Folie.',
      schnur: rand(L, u - 2, 10.4, 0.5, 9).map((q) => ({ ...q, holz: 8 })), fahnen: [{ an: [x[0] + 6, m[1], u], text: 'Mineralwolle in die Fuge', dx: -60, dy: 100, ab: 11 }],
    },
  ]
  for (const q of kapitel) { q.farbig = L.wechsel.map((w) => w.b); q.schnur = [deckplatte(L), ...(q.schnur || [])] }
  return kapitel
}

/* ── LU.04 ── */
const lage = (b) => b.familie.orte[0].slice(1, 4)
function gelaender(L) {
  const { x, y, o, m, pfosten, rohre, buegel, fuss, klein } = L, ok = Math.min(...pfosten.map((b) => lage(b)[2])), nr = pfosten[0].buchstabe, S4 = ['DEP'], oben = Math.max(...pfosten.map((b) => huelle(b)[2][1])) - ok
  const P = pfosten.map(lage), h = new Map([...pfosten, ...rohre, buegel].map((b) => [b, huelle(b)])), frei = P.map((p) => Math.min(Math.abs(p[1] - y[0]), Math.abs(p[1] - y[1])))[0]
  // Lager: alle Teile liegen westlich der Öffnung nebeneinander auf dem Boden
  const west = x[0] - 420, rohrLager = rohre.map((b, i) => { const q = h.get(b), lang = q[1][1] - q[1][0] > 500; return lang ? [west - i * 70 - q[0][0], 0, ok - q[2][0]] : [west - 1270 - q[0][0], m[1] - 200 + i * 70 - q[1][0], ok - q[2][0]] })
  const pfostenLager = P.map((p, i) => [west - 340 - i * 90 - p[0], m[1] - 550 - p[1], 25])
  const stehen = (p) => (s) => um([p[1], ok], -GRAD * 90 * (1 - s)) // 0 liegt nach Norden, 1 steht
  const pf = pfosten.map((b, i) => ({ b, start: 0.2, dauer: 0.1, von: pfostenLager[i], stationen: [{ kapitel: 2, start: 1 + i * 1.6, dauer: 1.3, lage: [0, 0, 0] }], gelenk: { f: stehen(P[i]), stationen: [{ kapitel: 2, start: 1 + i * 1.6, dauer: 1.2, von: 0, bis: 1 }] } }))
  const ro = rohre.map((b, i) => { const q = h.get(b), quer = q[0][1] - q[0][0] > 200, s = 0.8 + i * 1.5; return { b, start: 0.2, dauer: 0.1, von: rohrLager[i], stationen: [...(quer ? [{ kapitel: 3, start: s, dauer: 0.35, lage: [rohrLager[i][0], 260, ok + 1120 - q[2][0]] }, { kapitel: 3, start: s + 0.35, dauer: 0.45, lage: [0, 260, ok + 1120 - q[2][0]] }, { kapitel: 3, start: s + 0.8, dauer: 0.3, lage: [0, 260, 0] }] : [{ kapitel: 3, start: s, dauer: 0.7, lage: [Math.sign(q[0][0] - m[0]) * 260, 0, 200] }]), { kapitel: 3, start: s + 1.1, dauer: 0.35, lage: [0, 0, 0] }] } })
  const bq = h.get(buegel), H = [P.filter((p) => p[1] < m[1]).sort((a, b) => a[0] - b[0])[0][0] + 35, bq[2][0] + 17], zu = (s) => um(H, GRAD * 80 * s)
  const bu = { b: buegel, start: 0.2, dauer: 0.1, von: [west - 1270 - bq[0][0], m[1] + 250 - bq[1][0], ok - bq[2][0]], stationen: [{ kapitel: 6, start: 0.8, dauer: 1.4, lage: [0, 0, 0] }], gelenk: { f: zu, quer: true, stationen: [{ kapitel: 6, start: 0.7, dauer: 0.05, von: 0, bis: 1 }, { kapitel: 6, start: 4.4, dauer: 1.4, von: 1, bis: 0 }, { kapitel: 7, start: 5, dauer: 1.2, von: 0, bis: 1 }, { kapitel: 7, start: 7.6, dauer: 1.2, von: 1, bis: 0 }] } }
  const weit = { pos: [m[0] - 1900, y[0] - 1750, o + 1900], ziel: [m[0] - 120, m[1], o + 330], hochkant: { pos: [m[0] - 1900, y[0] - 2100, o + 2250], ziel: [m[0] - 60, m[1], o + 330] } }
  const lager = { pos: [m[0] - 1300, y[0] - 2100, o + 2300], ziel: [m[0] - 750, m[1], o], hochkant: { pos: [m[0] - 1100, y[0] - 2500, o + 2700], ziel: [m[0] - 780, m[1] - 60, o] } }
  const person = (px, py, i = 0) => ({ nr: i + 1, pos: [px, py, o + 22], blick: [m[0], py, o] }), d2 = Math.hypot(P[3][0] - P[0][0], P[3][1] - P[0][1]), so = fuss.familie.orte, vorn = so.filter((q) => q[2] < m[1]), ecke = P[0], eckS = vorn.filter((q) => Math.abs(q[1] - ecke[0]) < 5)
  const kapitel = [
    {
      titel: 'Teile hochreichen', dauer: 9, schnitt: S4, kamera: lager,
      text: `Ihr schaut von oben in den Spitzboden, das Dach ist weggelassen. Das Geländer (${nr}) kommt als Paket mit allen Schrauben. Abdeckung zur Seite schieben, eine Person steigt hinauf, die andere reicht die Teile einzeln hoch. Kopf einziehen, am Ausstieg sind es nur rund 163 cm bis zu den Sparren.`,
      bewegungen: [...pf, ...ro, bu], fahnen: [{ an: [west, m[1] - 500, ok + 40], text: 'Rohre zum Ausziehen', chip: nr, dx: 60, dy: 100, ab: 1.5 }, { an: [west - 480, m[1] + 300, ok + 40], text: '4 Pfosten', chip: nr, dx: -30, dy: -90, ab: 2.5 }],
    },
    {
      titel: 'Öffnung wieder abdecken', dauer: 7, schnitt: S4, kamera: lager,
      text: 'Bevor ihr anfangt, kommt die Platte zurück über das Loch, genau zwischen die Plätze der Pfosten. Wer oben arbeitet, schaut auf die Schrauben und nicht auf seine Füße. Die zweite Person bleibt unten und meldet sich, bevor die Platte wieder aufgeht.',
      schnur: [deckplatte(L, { ab: 1.2 })],
    },
    {
      titel: 'Vier Pfosten an die Ecken stellen', dauer: 11, schnitt: S4, kamera: weit,
      text: `Die Pfosten kommen dorthin, wo Holz unter der Platte ist: auf die Mitte von Balken und Querholz, ${cm(frei)} cm neben die Kanten der Öffnung. Die Nagelreihen im Boden zeigen euch die Balken. Der Pfosten mit dem kleinen Auflager gehört in die Südostecke, dort liegt später der Bügel auf.`,
      schnur: P.flatMap((p, i) => kreis([p[0], p[1], ok + 2], [1, 0, 0], [0, 1, 0], 70, 0.4 + i * 1.6)),
      masse: [{ a: [P[0][0] - 60, P[0][1], ok + 6], b: [P[2][0] - 60, P[2][1], ok + 6], text: `${cm(P[2][1] - P[0][1])} cm`, dx: -60, ab: 7.6 }, { a: [P[0][0], P[0][1] - 90, ok + 6], b: [P[1][0], P[1][1] - 90, ok + 6], text: `${cm(P[1][0] - P[0][0])} cm`, dy: 34, ab: 8.6 }],
    },
    {
      titel: 'Rohre ausziehen und einstecken', dauer: 11.5, schnitt: S4, kamera: weit,
      text: 'Jedes Rohr besteht aus einem dicken und einem dünnen Teil. Ausziehen, bis es genau zwischen zwei Pfosten passt. An drei Seiten kommt je eines nach oben und eines auf halbe Höhe. Die Seite zum Süden bleibt frei, dort steigt ihr aus.',
      fahnen: [{ an: [m[0], P[0][1], ok + 850], text: 'bleibt frei: Ausstieg', dx: 110, dy: 130, ab: 9.6 }],
    },
    {
      titel: 'Pfosten festschrauben', dauer: 12, schnitt: S4, kamera: { pos: [ecke[0] - 300, ecke[1] - 420, ok + 420], ziel: [ecke[0] + 40, ecke[1] + 20, ok + 40] },
      text: `Erst ausrichten: Beide Diagonalen von Pfostenmitte zu Pfostenmitte messen ${cm(d2)} cm, die Pfosten stehen lotrecht. Dann die Schrauben 6 × 50 (${fuss.buchstabe}) durch die Fußplatte und den Boden ins Holz drehen. An der Ausstiegsseite je Pfosten zwei, weil dort kein Rohr quer hält. Hinten je eine.`,
      bewegungen: [...eckS, ...so.filter((q) => !eckS.includes(q))].map((q, i) => ({ b: fuss, teil: so.indexOf(q), start: 1.4 + i * 1.3, dauer: 1, von: [0, 0, 160] })),
      fahnen: [{ an: eckS[0].slice(1, 4), text: 'bis ins Holz darunter', chip: fuss.buchstabe, dx: -80, dy: 80, ab: 2.6 }],
    },
    {
      titel: 'Rohre mit Blechschrauben sichern', dauer: 10, schnitt: S4, kamera: { pos: [P[2][0] - 700, P[2][1] - 750, ok + 1550], ziel: [P[2][0] + 120, P[2][1] - 60, ok + 900] },
      text: `Jedes Rohrende bekommt eine kleine Blechschraube (${klein.buchstabe}), zusammen ${klein.familie.orte.length} Stück. Danach lässt sich kein Rohr mehr auseinanderziehen. Handfest genügt, sonst dreht das Gewinde im dünnen Blech durch.`,
      bewegungen: klein.familie.orte.map((q, i) => ({ q, i })).sort((a, b) => Math.hypot(a.q[1] - P[2][0], a.q[2] - P[2][1]) - Math.hypot(b.q[1] - P[2][0], b.q[2] - P[2][1])).map(({ i }, k) => ({ b: klein, teil: i, start: 0.8 + k * 0.65, dauer: 0.55, von: [0, 0, 130] })),
      fahnen: [{ an: [P[2][0], P[2][1] - 50, ok + oben], text: 'je Rohrende eine', chip: klein.buchstabe, dx: -90, dy: -70, ab: 2.4 }],
    },
    {
      titel: 'Bügel am Ausstieg einhängen', dauer: 9, schnitt: S4, kamera: { pos: [m[0] - 500, y[0] - 1500, ok + 1450], ziel: [m[0], P[0][1], ok + 900] },
      text: 'Der Bügel dreht sich um den langen Bolzen M8 am westlichen Pfosten. Mutter nur so fest ziehen, dass er sich noch leicht bewegt. Auf der anderen Seite fällt er von oben in das Auflager und bleibt von allein liegen.',
      fahnen: [{ an: [H[0], P[0][1], ok + oben - 20], text: 'Bolzen M8', dx: -70, dy: 90, ab: 2.6 }, { an: [P[1][0] - 30, P[1][1], ok + oben - 30], text: 'Auflager', dx: 70, dy: 90, ab: 6.4 }],
    },
    {
      titel: 'Rütteln, dann Abdeckung weg', dauer: 11, schnitt: S4, kamera: { ...weit, pos: [m[0] - 2350, y[0] - 2150, o + 2000], ziel: [m[0] + 100, m[1], o + 700] }, personen: [person(x[1] + 650, m[1])],
      text: 'An allen Seiten kräftig rütteln, nichts darf wackeln oder knarren. Erst dann die Abdeckung unter der Knieleiste zur Seite herausziehen. Zum Hinuntersteigen den Bügel anheben, durchgehen und hinter euch wieder schließen. Ab jetzt bleibt er immer zu, wenn niemand durchsteigt.',
      schnur: [deckplatte(L, { bis: 3.4 })], masse: [{ a: [P[2][0] - 60, P[2][1] + 60, ok], b: [P[2][0] - 60, P[2][1] + 60, ok + oben], text: `${cm(oben)} cm`, dx: -56, ab: 9 }],
    },
  ]
  for (const q of kapitel.slice(2, 7)) q.schnur = [deckplatte(L), ...(q.schnur || [])]
  return kapitel
}

export function lukeRegie(step, exp) {
  const L = luke(exp)
  if (!L) return null
  if (step.id === 'LU.02') return oeffnung(L)
  const f = { 'LU.01': wechsel, 'LU.03': treppe, 'LU.04': L.buegel && gelaender }[step.id]
  return f ? { kapitel: f(L) } : null
}
