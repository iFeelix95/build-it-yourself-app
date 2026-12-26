/**
 * Drehbuch Wasser und Ablauf im Technikraum (Modul TE), Kapitelfelder wie in dachRegie.js.
 * TE.01 Montageplatte und Außenhahn, TE.02 Ablauf, TE.03 Kaltwasser, TE.04 Warmwasser. Alle Punkte in Revit-mm aus den Bauteilen.
 */
import { cm } from './stepPlan.js'
import { kreis, strich } from './trinkwasserRegie.js'
import { raender } from './regieHilfe.js'

/** Alles, was Drehbuch und Zeichnung brauchen; a = abwasser(exp). null ohne TE-Teile im Export */
export function technik(exp, a) {
  const teile = exp.bauteile.filter((b) => b.modul === 'TE' && b.familie && b.familie.orte)
  if (!a || !a.technik || !teile.length) return null
  const o = (b) => b.familie.orte[0].slice(1, 4), typ = (b) => b.familie.orte[0][0], achse = (b, n) => b.familie.orte[0].slice(4 + 3 * n, 7 + 3 * n)
  const N = (id) => teile.find((b) => b.id === `TE-${id}`), art = (re) => teile.filter((b) => re.test(typ(b))), nachX = (p, q) => o(p)[0] - o(q)[0] || o(p)[2] - o(q)[2]
  const latten = art(/^LAT/).sort(nachX), platte = art(/^MPL/)[0], hahn = art(/^AH/)[0], osb = o(latten[0])[1] + 20, p = o(platte)
  const strangRohr = art(/^PP-SILENT-50$/).sort((q, r) => o(r)[1] - o(q)[1])[0], fall = achse(strangRohr, 1)[2] / achse(strangRohr, 1)[1]
  const stelle = (y) => { const h = o(hahn), v = achse(hahn, 1); return [h[0], y, h[2] + (y - h[1]) * v[2] / v[1]] } // Achse des Außenhahns
  const kappe = (y) => exp.bauteile.find((b) => b.modul === 'TW' && b.familie && typ(b) === 'FF-20-KAP' && Math.abs(o(b)[1] - y) < 20)
  // Mitten aller Latten hinter der Platte: die eigenen und die Wandlatten, die schon hängen
  const wandLatten = exp.bauteile.filter((b) => b.rolle === 'ILA' && raender(b)[0][1][0] < osb && raender(b)[0][1][0] > osb - 60)
  const wandX = wandLatten.map((b) => raender(b)[0]).filter((q) => q[0][0] > p[0] - 375 && q[0][1] < p[0] + 375 && q[2][1] - q[2][0] > 2000).map((q) => (q[0][0] + q[0][1]) / 2)
  return {
    wandLatten, wandX, lattenX: [...wandX, ...latten.map((b) => o(b)[0])].sort((q, r) => q - r),
    ...a, teile, o, typ, achse, N, latten, platte, hahn, osb, stelle, vorn: p[1] - 22, px: [p[0] - 375, p[0] + 375], pz: [p[2] - 650, p[2] + 650],
    lattenS: art(/^SCH-HB/).sort(nachX), plattenS: art(/^SCH-WK/).filter((b) => b.schritt === 'TE.01').sort(nachX), manschette: art(/^MAN/)[0],
    aussen: o(hahn)[1] + 455, // Rosette liegt auf der Fassade
    /** Höhe der Ablaufleitung an der Stelle y */
    fallZ: (y) => o(strangRohr)[2] + (y - o(strangRohr)[1]) * fall, rohrX: o(strangRohr)[0], schellen: art(/^RSC-50-L/).sort((q, r) => o(q)[1] - o(r)[1]),
    kappeKalt: kappe(7000), kappeWarm: kappe(7100), von: (x) => cm(x - a.xT),
  }
}

const und = (l) => `${l.slice(0, -1).join(', ')} und ${l[l.length - 1]}`
const S = ['W1', 'W13', 'W18'], WEST = ['W18', 'W16']
/** gefülltes Bohrloch aus dunklen Streifen */
const scheibe = ([x, y, z], d, ab, n = 9) => Array.from({ length: n }, (_, i) => { const h = ((i + 0.5) / n - 0.5) * d, w = Math.sqrt(d * d / 4 - h * h); return { a: [x - w, y, z + h], b: [x + w, y, z + h], breit: d / n + 1, dunkel: true, ab } })

function helfer(a) {
  const { N, o, vorn } = a
  return {
    nr: (id) => N(id).buchstabe, L: (id) => cm(N(id).laenge),
    /** Teile gemeinsam bewegen: ids werden vorher zusammengesteckt */
    zusammen: (ids, start, von, dauer = 1.4, stationen) => ids.map((id) => ({ b: N(id), start, dauer, von, ...(stationen ? { stationen: stationen.map(([s, d, lage]) => ({ start: s, dauer: d, lage })) } : {}) })),
    schelle: (ids, teil, start, von, takt = 1.2) => ids.map((id, i) => ({ b: N(id), teil, start: start + i * takt, dauer: 1, von })),
    hoch: (z, x0 = a.px[0], x1 = a.px[1], ab = 0) => strich([x0, vorn - 3, z], [x1, vorn - 3, z], ab, 4),
    /** Kappe aus dem Bad abziehen und weglegen */
    ab: (b, start, von = 0) => ({ b, start: von, dauer: 0.05, von: [0, 0, 0], stationen: [{ start: von, dauer: 0.05, lage: [0, 0, 0] }, { start, dauer: 0.9, lage: [90, 0, 0] }, { start: start + 0.9, dauer: 1, lage: [420, -260, 160] }] }),
    p: (id) => o(N(id)),
  }
}

/* ── TE.01 ── */
function platteUndHahn(a) {
  const { latten, platte, osb, vorn, px, pz, xT, boden, o, von, ueber, stelle, hahn, lattenS, plattenS, manschette: man, aussen } = a, nr = (b) => b.buchstabe, yo = osb - 3, xs = a.lattenX, da = a.wandX.length, eigen = latten.map((b) => o(b)[0]), n = latten.length, unten = pz[0], mitte = (xs[0] + xs[2]) / 2
  const raum = { pos: [mitte + 900, osb - 3300, 1750], ziel: [mitte + 230, osb, 1150] }, nah = { pos: [mitte + 620, osb - 2750, 1650], ziel: [mitte + 60, osb, 1330] }, h = stelle(yo), aus = stelle(aussen), hoehe = strich([xT, yo, unten], [xs[2] + 330, yo, unten], 0, 4)
  const hNah = { pos: [h[0] - 420, osb - 900, h[2] + 420], ziel: [h[0], osb, h[2]] }, draussen = { pos: [aus[0] - 420, aussen + 980, 1080], ziel: [aus[0], aussen, aus[2] - 20] }, risse = (ab, takt = 0) => eigen.map((x, i) => strich([x, yo, 420], [x, yo, 2150], ab + i * takt, 3))
  const eindrehen = (l, start, takt) => l.map((b, i) => ({ b, start: start + i * takt, dauer: 0.7, von: [0, -120, 0] })), hz = 505
  return [
    {
      titel: 'Hier arbeitet ihr', dauer: 7.5, schnitt: S, kamera: { pos: [mitte + 1500, osb - 4300, 2500], ziel: [mitte + 250, osb, 1000] },
      text: 'Das ist die Nordwand im Technikraum. Durch die Bodenplatte kommt hier das Trinkwasser ins Haus. An dieser Wand sitzen später Zähler, Filter und alle Absperrhähne. Links liegt die Wand zum Bad.',
      fahnen: [{ an: [o(a.N('TVA01'))[0], o(a.N('TVA01'))[1], 60], text: 'hier kommt das Wasser ins Haus', dx: 90, dy: 50, ab: 0.6 }, { an: [mitte, yo, 1400], text: 'hier die Montageplatte', dx: -40, dy: -130, ab: 1.8 }, { an: h, text: 'hier der Außenhahn', dx: 130, dy: -60, ab: 3 }, { an: [xT, osb - 900, 1500], text: 'Wand zum Bad', dx: -60, dy: -110 }],
    },
    {
      titel: da ? 'Mittlere Latte und Höhe anzeichnen' : 'Ständer finden, Höhe anzeichnen', dauer: 11, schnitt: S, kamera: raum,
      text: `Alles muss in den Ständern halten, nie nur in der OSB. ${da ? `Zwei lange Latten hängen schon, dazwischen kommt noch eine kurze. Die Nagelreihe zeigt, wo dort der Ständer steht. Mitte der kurzen Latte ab der fertigen Wand zum Bad: ${von(eigen[0])} cm.` : `Die Nagelreihen zeigen, wo sie stehen. Mitte der Latten ab der fertigen Wand zum Bad: ${und(xs.map(von))} cm.`} Dann ${ueber(unten)} cm über der Rohplatte waagerecht anzeichnen.`,
      schnur: [...risse(0.8, 1.4), { ...hoehe, ab: 5.4 }],
      masse: [...eigen.map((x, i) => ({ a: [xT, yo, 2200 - i * 130], b: [x, yo, 2200 - i * 130], text: `${von(x)} cm`, dy: -18, ab: 1.2 + i * 1.4 })), { a: [xs[2] + 250, yo, boden], b: [xs[2] + 250, yo, unten], text: `${ueber(unten)} cm`, dx: 50, ab: 5.8 }],
    },
    {
      titel: da ? 'Kurze Latte in den Ständer schrauben' : 'Drei Latten in die Ständer schrauben', dauer: da ? 7.5 : 14, schnitt: S, kamera: nah,
      text: da ? `Eine Latte 40 × 60 (${nr(latten[0])}), ${cm(latten[0].laenge)} cm lang, unten auf den Strich setzen. Mit drei Schrauben 6 × 100 (${nr(lattenS[0])}) durch Latte und OSB in den Ständer drehen. Jetzt hat die Montageplatte links, in der Mitte und rechts Halt.` : `Drei Latten 40 × 60 (${nr(latten[0])}), je ${cm(latten[0].laenge)} cm lang, unten auf den Strich setzen. Je Latte drei Schrauben 6 × 100 (${nr(lattenS[0])}) durch Latte und OSB in den Ständer drehen. Zwischen den Latten bleibt Platz für Kabel.`,
      schnur: [hoehe, ...risse(0)],
      bewegungen: latten.flatMap((b, i) => [{ b, start: 0.6 + i * 4.2, dauer: 1.1, von: [0, -420, 0] }, ...eindrehen(lattenS.slice(i * 3, i * 3 + 3), 1.9 + i * 4.2, 0.75)]),
      fahnen: [...(da ? [{ an: [xs[0], osb - 40, 1900], text: 'hängt schon', dx: -110, dy: -40 }, { an: [xs[xs.length - 1], osb - 40, 1900], text: 'hängt schon', dx: 110, dy: -40 }] : []), { an: [eigen[0], osb - 40, 1650], text: `Latte ${cm(latten[0].laenge)} cm`, chip: nr(latten[0]), dx: -110, dy: -60, ab: 1.6 }],
    },
    {
      titel: 'Montageplatte aufschrauben', dauer: 12, schnitt: S, kamera: nah,
      text: `Die Montageplatte (${nr(platte)}) ist OSB 22 mm, ${cm(px[1] - px[0])} × ${cm(pz[1] - pz[0])} cm. Linke Kante ${von(px[0])} cm neben der fertigen Wand zum Bad, Unterkante auf dem Strich. Je Latte drei Schrauben 5 × 50 (${nr(plattenS[0])}). Auf ihr könnt ihr jede Schelle dort setzen, wo ihr sie braucht.`,
      bewegungen: [{ b: platte, start: 0.6, dauer: 1.8, von: [0, -620, 0] }, ...eindrehen(plattenS, 3, 0.75)],
      masse: [{ a: [xT, vorn - 3, pz[1] + 90], b: [px[0], vorn - 3, pz[1] + 90], text: `${von(px[0])} cm`, dy: -20, ab: 2.6 }, { a: [px[0], vorn - 3, pz[0] - 90], b: [px[1], vorn - 3, pz[0] - 90], text: `${cm(px[1] - px[0])} cm`, dy: 22, ab: 2.6 }],
    },
    {
      titel: 'Loch für den Außenhahn anzeichnen', dauer: 8.5, schnitt: S, kamera: { pos: [h[0] - 200, osb - 2300, 1250], ziel: [h[0] - 330, osb, 700] },
      text: `Rechts neben der Platte anzeichnen: ${von(h[0])} cm ab der fertigen Wand zum Bad, ${ueber(h[2])} cm über der Rohplatte. Hier steht kein Ständer im Weg.`,
      schnur: [...kreis([h[0], yo, h[2]], [1, 0, 0], [0, 0, 1], 38, 3), strich([h[0] - 60, yo, h[2]], [h[0] + 60, yo, h[2]], 1, 3), strich([h[0], yo, h[2] - 60], [h[0], yo, h[2] + 60], 1, 3)],
      masse: [{ a: [xT, yo, hz + 60], b: [h[0], yo, hz + 60], text: `${von(h[0])} cm`, dy: 22, ab: 1 }, { a: [h[0] + 120, yo, boden], b: [h[0] + 120, yo, h[2]], text: `${ueber(h[2])} cm`, dx: 48, ab: 2 }],
    },
    {
      titel: 'Mit 6 mm vorbohren und draußen prüfen', dauer: 8.5, schnitt: S, kamera: draussen,
      text: 'Von innen mit einem langen Bohrer 6 mm bis ins Freie bohren, dabei die Maschine ein wenig anheben, damit das Loch nach außen fällt. Draußen nachsehen: Kommt der Bohrer in einer Fassadenlatte heraus? Dann das Loch versetzen, bevor ihr groß bohrt.',
      schnur: [...scheibe([aus[0], aussen + 5, aus[2]], 16, 0.8, 5), ...kreis([aus[0], aussen + 4, aus[2]], [1, 0, 0], [0, 0, 1], 70, 1.6)],
      fahnen: [{ an: [aus[0], aussen + 4, aus[2]], text: 'hier kommt der Bohrer heraus', dx: 120, dy: -80, ab: 1 }],
    },
    {
      titel: 'Loch 38 mm von beiden Seiten', dauer: 9.5, schnitt: S, kamera: hNah,
      text: 'Lochsäge 38 mm auf das kleine Loch setzen, erst innen durch die OSB, dann außen durch Fassade und Holzfaserplatte. Die Dämmung dazwischen mit dem Messer ausschneiden. Eine Lochsäge verdreht sie nur und reißt sie heraus.',
      schnur: [...kreis([h[0], yo - 1, h[2]], [1, 0, 0], [0, 0, 1], 40, 0), ...scheibe([h[0], yo, h[2]], 38, 2.4)],
      fahnen: [{ an: [h[0], yo, h[2]], text: 'Loch 38 mm', dx: 110, dy: -80, ab: 2.6 }],
    },
    {
      titel: 'Außenhahn von außen durchstecken', dauer: 10, schnitt: S, kamera: draussen,
      text: `Die Armatur (${nr(hahn)}) von außen durch die Wand schieben, bis die Rosette anliegt. Ihr Rohr fällt 2 cm je Meter nach außen. Das Ventil schließt innen im Warmen, der Rest läuft leer und friert nicht ein. Rosette festschrauben und zur Fassade abdichten.`,
      schnur: scheibe([aus[0], aussen + 3, aus[2]], 38, 0),
      bewegungen: [{ b: hahn, start: 1, dauer: 3, von: a.achse(hahn, 1).map((c) => c * 720) }],
      fahnen: [{ an: [aus[0], aussen + 60, aus[2]], text: 'Rosette abdichten', chip: nr(hahn), dx: 110, dy: -90, ab: 4.6 }],
    },
    {
      titel: 'Innen luftdicht machen', dauer: 9, schnitt: S, kamera: hNah,
      text: `Die Manschette (${nr(man)}) über das Schutzrohr ziehen und faltenfrei auf die OSB kleben, mit der Rolle fest andrücken. Ohne sie zieht hier Raumluft in die Wand und das Holz wird feucht. Der Stopfen auf dem Rohrende bleibt bis zum Anschluss darauf.`,
      bewegungen: [{ b: man, start: 1, dauer: 1.8, von: [0, -330, 0] }],
      fahnen: [{ an: [h[0] - 60, osb - 3, h[2] + 60], text: 'rundum angedrückt', chip: nr(man), dx: -90, dy: -80, ab: 3.2 }],
    },
    {
      titel: 'Kontrolle', dauer: 7.5, schnitt: S, kamera: raum,
      text: 'Die Platte wackelt nicht, wenn ihr euch daran hängt. Der Außenhahn sitzt fest, die Manschette klebt ohne Falten. Angeschlossen wird er erst, wenn das Kaltwasser verteilt ist. Der Gipskarton endet später an der Kante der Platte.',
      fahnen: [{ an: [mitte, vorn, 1500], text: 'fest in drei Ständern', chip: nr(platte), dx: -60, dy: -120 }, { an: h, text: 'dicht', chip: nr(man), dx: 110, dy: -60, ab: 1 }],
    },
  ]
}

/* ── TE.02 Ablauf ── */
function ablauf(a) {
  const { N, xT, boden, ueber, fallZ, rohrX: x, schellen: sch, y0, o, ab } = a, { nr, L } = helfer(a), S1 = WEST, stopfen = a.T('N-STOPFEN'), rund = (y) => ab(Math.round((y - y0) / 5) * 5 + y0), xw = xT + 3, yN = 6920, yS = a.strang[1], ys = sch.map((b) => o(b)[1]), wm = o(N('TLF01'))[1], tri = o(N('TLF02'))
  const seite = { pos: [xT + 3000, 6500, 1900], ziel: [xT, 5760, 1000] }, strang = { pos: [xT + 1250, yS + 1150, 1620], ziel: [x, yS + 190, 1080] }, riss = strich([xw, yS, fallZ(yS)], [xw, yN, fallZ(yN)], 0, 4), sch4 = ['TLS04', 'TLS03', 'TLS02', 'TLS01']
  return [
    {
      titel: 'Was ihr vorhabt', dauer: 7.5, schnitt: S1, kamera: seite,
      text: 'Die Waschmaschine braucht einen Ablauf. Auch der Filter und später die Heizung lassen ab und zu Wasser ab. Beides läuft in einem Rohr an der Wand zum Bad entlang bis zum Strang. Der Anschluss dort ist schon da.',
      schnur: [{ ...riss, breit: 9, ab: 1 }],
      fahnen: [{ an: o(stopfen), text: 'Anschluss am Strang', chip: stopfen.buchstabe, dx: -60, dy: -110, ab: 0.4 }, { an: [xw, wm, fallZ(wm)], text: 'Waschmaschine', dx: 0, dy: 110, ab: 2 }, { an: [xw, yN, fallZ(yN)], text: 'Trichter für Tropfwasser', dx: 60, dy: -100, ab: 3 }],
    },
    {
      titel: 'Rohrachse mit Gefälle anzeichnen', dauer: 9.5, schnitt: S1, kamera: seite,
      text: `Am Strang ${ueber(fallZ(yS))} cm über der Rohplatte, ${cm(yN - yS)} cm weiter rechts ${ueber(fallZ(yN))} cm. Beide Punkte verbinden. Das sind 1,5 % Gefälle zum Strang: genug, damit das Wasser läuft und nichts liegen bleibt.`,
      schnur: [{ ...riss, ab: 3.4 }],
      masse: [{ a: [xw, yS + 120, boden], b: [xw, yS + 120, fallZ(yS)], text: `${ueber(fallZ(yS))} cm`, dx: 52, ab: 0.8 }, { a: [xw, yN, boden], b: [xw, yN, fallZ(yN)], text: `${ueber(fallZ(yN))} cm`, dx: 50, ab: 2 }, { a: [xw, yS, 520], b: [xw, yN, 520], text: `${cm(yN - yS)} cm`, dy: 22, ab: 2.6 }],
    },
    {
      titel: 'Vier Schellen setzen, noch offen', dauer: 11, schnitt: S1, kamera: seite, schnur: [riss],
      text: `Die Schellen DN 50 (${nr('TLS01')}) haben eine lange Schraube und sitzen in den Ständern: ${und(ys.map(rund))} cm ab der fertigen Querwand. So weit eindrehen, bis die Rohrmitte ${cm(x - xT)} cm vor der Wand liegt. Die Deckel bleiben noch ab.`,
      bewegungen: sch4.map((id, i) => ({ b: N(id), teil: 'unten', start: 0.8 + i * 1.6, dauer: 1.2, von: [260, 0, 0] })),
      masse: ys.map((y, i) => ({ a: [xw, y0, 960 - i * 130], b: [xw, y, 960 - i * 130], text: `${rund(y)} cm`, dy: 18, ab: 1.6 + i * 1.6 })),
    },
    {
      titel: 'Stopfen raus, langes Rohr hinein', dauer: 11.5, schnitt: S1, kamera: strang,
      text: `Den Stopfen (${stopfen.buchstabe}) aus dem Abzweig ziehen. Rohr DN 50 (${nr('TLR01')}, ${L('TLR01')} cm) anfasen, Gleitmittel auf das Ende. In die zwei linken Schellen legen und bis zum Anschlag in den Abzweig schieben.`,
      bewegungen: [{ b: stopfen, start: 0, dauer: 0.05, von: [0, 0, 0], stationen: [{ start: 0, dauer: 0.05, lage: [0, 0, 0] }, { start: 0.8, dauer: 0.9, lage: [0, 70, 0] }, { start: 1.7, dauer: 1.1, lage: [420, 260, 120] }] }, { b: N('TLR01'), start: 3.8, dauer: 1.6, von: [520, 80, 1], stationen: [{ start: 3.8, dauer: 1.6, lage: [0, 80, 1] }, { start: 6.2, dauer: 1.6, lage: [0, 0, 0] }] }],
      weg: [{ b: stopfen, start: 3 }],
      fahnen: [{ an: [x, yS + 420, fallZ(yS + 420)], text: `Rohr ${L('TLR01')} cm`, chip: nr('TLR01'), dx: 70, dy: -100, ab: 5.8 }],
    },
    {
      titel: 'Abzweig, zweites Rohr und Trichter', dauer: 13, schnitt: S1, kamera: { pos: [xT + 1900, 7050, 1750], ziel: [x, 6270, 1130] },
      text: `Abzweig DN 50/50 (${nr('TLF01')}) aufstecken, sein Anschluss zeigt senkrecht nach oben. Danach das zweite Rohr (${nr('TLR02')}, ${L('TLR02')} cm) in die Schellen legen und einschieben. Ans Ende kommt der Ablauftrichter (${nr('TLF02')}), die Öffnung nach oben.`,
      bewegungen: [{ b: N('TLF01'), start: 0.6, dauer: 1.5, von: [0, 330, 5] }, { b: N('TLR02'), start: 3, dauer: 1.5, von: [480, 80, 1], stationen: [{ start: 3, dauer: 1.5, lage: [0, 80, 1] }, { start: 5, dauer: 1.2, lage: [0, 0, 0] }] }, { b: N('TLF02'), start: 7.4, dauer: 1.5, von: [380, 90, 1], stationen: [{ start: 7.4, dauer: 1.5, lage: [0, 90, 1] }, { start: 9.3, dauer: 1.1, lage: [0, 0, 0] }] }],
      fahnen: [{ an: [x, wm, fallZ(wm) + 50], text: 'Anschluss nach oben', chip: nr('TLF01'), dx: -90, dy: -90, ab: 2.2 }, { an: [x, 6480, fallZ(6480)], text: `Rohr ${L('TLR02')} cm`, chip: nr('TLR02'), dx: 0, dy: 100, ab: 5.4 }, { an: [x, tri[1] + 240, tri[2] + 90], text: 'Trichter', chip: nr('TLF02'), dx: 80, dy: -70, ab: 10 }],
    },
    {
      titel: 'Deckel zu und Gefälle prüfen', dauer: 8.5, schnitt: S1, kamera: seite,
      text: 'Deckel aufsetzen und handfest anziehen. Wasserwaage auf das lange Rohr legen: Die Blase muss zum Trichter hin stehen, denn dort ist das Rohr höher. Dann alle Deckel festziehen.',
      bewegungen: sch4.map((id, i) => ({ b: N(id), teil: 'deckel', start: 0.6 + i * 1.3, dauer: 1.1, von: [190, 0, 0] })),
      fahnen: [{ an: [x, 5250, fallZ(5250)], text: 'fällt zum Strang', dx: -30, dy: -110, ab: 5.4 }],
    },
    {
      titel: 'Anschluss der Waschmaschine', dauer: 12, schnitt: S1, kamera: { pos: [xT + 1150, wm + 780, 1700], ziel: [x + 40, wm, 1290] },
      text: `In den Abzweig ein kurzes Rohr (${nr('TLR03')}, ${L('TLR03')} cm), darauf die Reduktion DN 50/40 (${nr('TLF03')}) und den Geruchsverschluss (${nr('TLF04')}). In seinem Bogen bleibt immer etwas Wasser stehen, das hält den Kanalgeruch zurück. Die schwarze Tülle ist für den Schlauch der Maschine.`,
      bewegungen: [{ b: N('TLR03'), start: 0.6, dauer: 1.3, von: [0, 0, 260] }, { b: N('TLF03'), start: 2.8, dauer: 1.3, von: [0, 0, 260] }, { b: N('TLF04'), start: 5.2, dauer: 1.7, von: [0, 0, 280] }],
      fahnen: [{ an: [x, wm, fallZ(wm) + 80], text: 'kurzes Rohr', chip: nr('TLR03'), dx: 90, dy: 60, ab: 1.9 }, { an: [x, wm, o(N('TLF03'))[2] + 10], text: 'Reduktion', chip: nr('TLF03'), dx: 110, dy: 0, ab: 4.2 }, { an: [x + 60, wm - 185, o(N('TLF04'))[2] + 235], text: 'hier kommt der Schlauch dran', chip: nr('TLF04'), dx: -60, dy: -100, ab: 7.4 }],
    },
    {
      titel: 'Wasserprobe', dauer: 7.5, schnitt: S1, kamera: seite,
      text: 'Einen Eimer Wasser langsam in den Trichter gießen. Alle Muffen müssen trocken bleiben und am Ende darf nichts im Rohr stehen. Danach den Trichter bis zur Montage des Filters abdecken, damit kein Schmutz hineinfällt.',
      fahnen: [{ an: [x, tri[1] + 240, tri[2] + 100], text: 'hier hineingießen', chip: nr('TLF02'), dx: 60, dy: -90 }, { an: [x, wm, fallZ(wm)], text: 'trocken?', dx: 0, dy: 100, ab: 1 }, { an: [x, yS + 110, fallZ(yS)], text: 'trocken?', dx: -40, dy: -100, ab: 1.6 }],
    },
  ]
}

/* ── TE.03 Kaltwasser ── */
function kaltwasser(a) {
  const { N, xT, boden, ueber, vorn, px, o, von, ab: abQ, y0 } = a, { nr, L, zusammen, schelle, hoch, ab, p } = helfer(a), kalt = p('TVF01')[1], zf = p('TVF02')[2], zo = p('TVF07')[2], zt = p('TVF06')[2], xz = p('TVF01')[0], xs = p('TVF05')[0], xk = p('TVF08')[0], h = p('TVF12'), wmH = p('TVF17'), bad = p('TVF15')
  const wand = { pos: [23700, kalt - 2500, 1900], ziel: [23130, kalt, 1330] }, nah = (x, z, r = 1150) => ({ pos: [x + r * 0.35, kalt - r, z + r * 0.3], ziel: [x, kalt, z] }), ecke = { pos: [xT + 1450, 5500, 1850], ziel: [22640, 7050, 1200] }, vom = [0, -360, 0]
  const weg = [[[xz, kalt, 60], [xz, kalt, zf]], [[xz, kalt, zf], [xs, kalt, zf]], [[xs, kalt, zf], [xs, kalt, zo]], [[xs, kalt, zo], [p('TVF09')[0], kalt, zo]], [[xk, kalt, zo], [xk, kalt, h[2]]], [[xk, kalt, h[2]], h], [[xs, kalt, zt], [bad[0], kalt, zt]], [[bad[0], kalt, zt], bad], [bad, p('TVF16')], [bad, [wmH[0], wmH[1], zt]]]
  return [
    {
      titel: 'Der Weg des Wassers', dauer: 10, schnitt: S, kamera: { pos: [24500, kalt - 3300, 2300], ziel: [22980, 6600, 1200] },
      text: 'Das Wasser kommt unten aus der Bodenplatte, läuft durch Zähler und Filter und verteilt sich oben: links Bad und Waschmaschine, rechts Küche, Außenhahn und Speicher. Jeder Zweig bekommt einen eigenen Absperrhahn. Ihr steckt und richtet alles aus, der Fachbetrieb presst.',
      schnur: weg.map(([q, r], i) => strich(q, r, 0.6 + i * 0.45, 14)),
      fahnen: [{ an: [xz, kalt, 90], text: 'Hauseingang', dx: 90, dy: 30, ab: 0.6 }, { an: [22924, kalt, zf], text: 'Filter', dx: -20, dy: 90, ab: 1.4 }, { an: [p('TVF09')[0], kalt, zo], text: 'Speicher', dx: 80, dy: -60, ab: 2.4 }, { an: [xk, kalt, 1300], text: 'Küche', dx: 70, dy: -20, ab: 2.8 }, { an: h, text: 'Außenhahn', dx: 90, dy: 40, ab: 3.2 }, { an: p('TVF16'), text: 'Bad', dx: -70, dy: 40, ab: 4.6 }, { an: [wmH[0], wmH[1], zt], text: 'Waschmaschine', dx: -20, dy: -80, ab: 5.2 }],
    },
    {
      titel: 'Höhen anzeichnen, Schellen setzen', dauer: 11, schnitt: S, kamera: nah(23130, 1560, 1700),
      text: `Auf der Platte waagerecht anzeichnen: Filter ${ueber(zf)} cm, obere Leitung ${ueber(zo)} cm über der Rohplatte. Drei Schellen für Rohr d 25 (${nr('TVS01')}) eindrehen, eine unten für das Rohr vom Zähler, zwei auf den oberen Strich. Die Rohrmitte liegt ${cm(vorn - kalt)} cm vor der Platte, dahinter ist Platz für das Warmwasser.`,
      schnur: [hoch(zf, px[0], px[1], 0.6), hoch(zo, px[0], px[1], 1.8), strich([xz, vorn - 3, 800], [xz, vorn - 3, zf], 2.6, 3)],
      bewegungen: schelle(['TVS01', 'TVS02', 'TVS03'], 'unten', 3.4, [0, -240, 0], 1.6),
      masse: [{ a: [px[1] + 60, vorn - 3, boden], b: [px[1] + 60, vorn - 3, zf], text: `${ueber(zf)} cm`, dx: 50, ab: 0.8 }, { a: [px[0] - 60, vorn - 3, boden], b: [px[0] - 60, vorn - 3, zo], text: `${ueber(zo)} cm`, dx: -50, ab: 2 }, { a: [xT, vorn - 3, 1240], b: [xz, vorn - 3, 1240], text: `${von(xz)} cm`, dy: 20, ab: 2.8 }],
    },
    {
      titel: 'Vom Zähler nach oben', dauer: 12.5, schnitt: S, kamera: { pos: [xz + 750, kalt - 1900, 1300], ziel: [xz, kalt, 860] },
      text: `Den Zähler (${nr('TVA01')}) setzt der Wasserversorger, hier ist er nur ein Platzhalter. Darüber kommen der Übergang (${nr('TVF01')}), das Rohr d 25 (${nr('TVR01')}, ${L('TVR01')} cm) im blauen Dämmschlauch (${nr('TVI01')}) und der Bogen (${nr('TVF02')}). Alles zusammenstecken, dann in die Schelle legen.`,
      bewegungen: [...zusammen(['TVA01'], 0.6, [0, -420, 0], 1.6), ...zusammen(['TVF01', 'TVR01', 'TVI01', 'TVI02', 'TVF02'], 4, vom, 1.8)],
      fahnen: [{ an: [xz, kalt - 60, 650], text: 'setzt der Wasserversorger', chip: nr('TVA01'), dx: 130, dy: 30, ab: 2.2 }, { an: [xz, kalt, 1150], text: `Rohr ${L('TVR01')} cm`, chip: nr('TVR01'), dx: 120, dy: -30, ab: 6 }],
    },
    {
      titel: 'Filter mit Druckminderer', dauer: 11.5, schnitt: S, kamera: nah(22950, 1500, 1100),
      text: `Zwei Übergänge (${nr('TVF03')}) mit kurzen Rohrstücken an den Filter (${nr('TVA02')}) schrauben und in den Bogen stecken. Der Pfeil auf dem Gehäuse zeigt nach links, in Fließrichtung. Unter dem Filter bleibt Platz, dort lasst ihr später beim Spülen das Wasser ab.`,
      bewegungen: zusammen(['TVR02', 'TVF03', 'TVA02', 'TVF04', 'TVR03'], 0.8, vom, 2),
      fahnen: [{ an: [22924, kalt - 85, zf + 70], text: 'Druckminderer', dx: 90, dy: -90, ab: 3.2 }, { an: [22924, kalt - 85, zf - 130], text: 'Filter', chip: nr('TVA02'), dx: -110, dy: 50, ab: 4 }],
    },
    {
      titel: 'Hinter dem Filter nach oben', dauer: 12, schnitt: S, kamera: nah(22760, 1690, 950),
      text: `Bogen (${nr('TVF05')}), kurzes Rohr, dann das T-Stück (${nr('TVF06')}). Sein Abgang zeigt nach links zur Wand zum Bad. Darüber wieder ein kurzes Rohr und der Bogen (${nr('TVF07')}) nach rechts. Zwischen zwei Pressstellen müssen die Rohre mindestens ${cm(N('TVR04').laenge).replace(',3', '')} cm lang sein, sonst passt die Zange nicht.`,
      bewegungen: [...zusammen(['TVF05', 'TVR04'], 0.6, [0, -300, 0]), ...zusammen(['TVF06', 'TVR05'], 3, [0, 0, 260]), ...zusammen(['TVF07'], 5.6, [0, 0, 240])],
      fahnen: [{ an: [xs - 25, kalt, zt], text: 'Abgang für Bad und Waschmaschine', chip: nr('TVF06'), dx: -60, dy: 110, ab: 4.4 }],
    },
    {
      titel: 'Obere Leitung in die Schellen legen', dauer: 13, schnitt: S, kamera: { pos: [23450, kalt - 1500, 2250], ziel: [23180, kalt, 1780] },
      text: `Rohr (${nr('TVR06')}, ${L('TVR06')} cm), T-Stück (${nr('TVF08')}) mit dem Abgang nach unten, Absperrhahn für den Speicher (${nr('TVA03')}) und das letzte Stück Rohr mit Kappe (${nr('TVF09')}) zusammenstecken. In die zwei offenen Schellen legen und in den Bogen schieben. An der Kappe geht es mit der Heizung weiter.`,
      bewegungen: zusammen(['TVR06', 'TVI03', 'TVI04', 'TVF08', 'TVR07', 'TVA03', 'TVR08', 'TVI05', 'TVI06', 'TVF09'], 0.8, [90, -420, 0], 1.8, [[0.8, 1.8, [90, 0, 0]], [3.2, 1.2, [0, 0, 0]]]),
      fahnen: [{ an: [xk, kalt, zo - 25], text: 'Abgang Küche und Außenhahn', chip: nr('TVF08'), dx: -70, dy: 90, ab: 4.8 }, { an: p('TVA03'), text: 'Hahn für den Speicher', chip: nr('TVA03'), dx: 40, dy: -110, ab: 5.8 }, { an: p('TVF09'), text: 'Kappe', chip: nr('TVF09'), dx: 90, dy: 50, ab: 6.8 }],
    },
    {
      titel: 'Abgang für Küche und Außenhahn', dauer: 13, schnitt: S, kamera: { pos: [xk + 620, kalt - 1950, 1650], ziel: [xk + 30, kalt, 1230] },
      text: `Eine Schelle d 16 (${nr('TVS04')}) auf ${ueber(p('TVS04')[2])} cm setzen. Dann von oben nach unten: kurzes Rohr, Absperrhahn (${nr('TVA04')}), Rohr d 16 (${nr('TVR10')}, ${L('TVR10')} cm), T-Stück (${nr('TVF10')}) auf ${ueber(h[2])} cm und eine Kappe (${nr('TVF11')}). An der Kappe kommt später das Rohr aus der Küche an.`,
      bewegungen: [...schelle(['TVS04'], 'unten', 0.6, [0, -240, 0]), ...zusammen(['TVR09', 'TVA04', 'TVR10', 'TVI07', 'TVI08', 'TVF10', 'TVR11', 'TVF11'], 2.8, [0, -360, -60], 1.8, [[2.8, 1.8, [0, 0, -60]], [5.2, 1.1, [0, 0, 0]]])],
      fahnen: [{ an: p('TVA04'), text: 'Absperrhahn', chip: nr('TVA04'), dx: 110, dy: -40, ab: 6.4 }, { an: p('TVF10'), text: 'hier zweigt der Außenhahn ab', chip: nr('TVF10'), dx: 100, dy: -90, ab: 7.4 }, { an: p('TVF11'), text: 'Kappe, bis das Küchenrohr kommt', chip: nr('TVF11'), dx: -100, dy: 70, ab: 8.4 }],
    },
    {
      titel: 'Außenhahn anschließen', dauer: 10, schnitt: S, kamera: { pos: [h[0] - 250, kalt - 950, h[2] + 520], ziel: [h[0] - 130, kalt, h[2]] },
      text: `Montagestopfen vom Rohr der Armatur ziehen. Pressbogen 15 mm (${nr('TVF12')}) darauf, dann der Übergang (${nr('TVF13')}) und das Rohr d 16 (${nr('TVR12')}, ${L('TVR12')} cm) zum T-Stück. Der Hahn hängt hinter dem Absperrhahn der Küche. So fließt hier jeden Tag Wasser und nichts steht ab.`,
      bewegungen: [...zusammen(['TVF12'], 0.8, [0, -220, 0]), ...zusammen(['TVR12', 'TVI09', 'TVF13'], 3.2, [0, -300, 0], 1.7)],
      fahnen: [{ an: h, text: 'Pressbogen 15 mm', chip: nr('TVF12'), dx: 70, dy: -90, ab: 2.2 }, { an: p('TVF13'), text: 'Übergang', chip: nr('TVF13'), dx: -20, dy: 100, ab: 5 }],
    },
    {
      titel: 'Kaltes Rohr vom Bad abholen', dauer: 13.5, schnitt: S, kamera: ecke,
      text: `An der Wand zum Bad kommt das kalte Rohr heraus, ${ueber(p('TVF16')[2])} cm über der Rohplatte. Kappe abnehmen, Bogen (${nr('TVF16')}) aufstecken. Darauf Rohr d 20 (${nr('TVR16')}, ${L('TVR16')} cm), Absperrhahn (${nr('TVA05')}) auf ${ueber(p('TVA05')[2])} cm und das zweite Rohr.`,
      bewegungen: [ab(a.kappeKalt, 0.8), ...zusammen(['TVF16'], 3.4, [240, 0, 0]), ...zusammen(['TVR16', 'TVI12', 'TVA05', 'TVR15', 'TVI11'], 5.8, [260, 0, 90], 2, [[5.8, 1.8, [0, 0, 90]], [8, 1.1, [0, 0, 0]]])],
      weg: [{ b: a.kappeKalt, start: 2.9 }],
      fahnen: [{ an: p('TVF16'), text: 'Bogen auf das Rohr vom Bad', chip: nr('TVF16'), dx: 80, dy: 80, ab: 4.8 }, { an: p('TVA05'), text: 'Hahn für das Bad', chip: nr('TVA05'), dx: 100, dy: -60, ab: 9.2 }],
    },
    {
      titel: 'Oben mit dem Verteiler verbinden', dauer: 10.5, schnitt: S, kamera: { pos: [xT + 950, 6330, 2150], ziel: [22640, 7060, 1660] },
      text: `T-Stück (${nr('TVF15')}) auf das Rohr stecken, ein Abgang zeigt zur Außenwand, der dünne zur Waschmaschine. Dann Rohr (${L('TVR14')} cm), Bogen (${nr('TVF14')}) und das kurze Rohr zum T-Stück hinter dem Filter.`,
      bewegungen: [...zusammen(['TVF15'], 0.8, [0, 0, 260]), ...zusammen(['TVR14', 'TVI10', 'TVF14', 'TVR13'], 3.2, [0, 0, 280], 1.8)],
      fahnen: [{ an: [bad[0], bad[1] - 20, bad[2]], text: 'zur Waschmaschine', chip: nr('TVF15'), dx: 60, dy: 100, ab: 2.4 }, { an: p('TVF14'), text: 'zum Filter', chip: nr('TVF14'), dx: 70, dy: -80, ab: 5.4 }],
    },
    {
      titel: 'Wasser für die Waschmaschine', dauer: 14.5, schnitt: ['W18', 'W16', 'W1', 'W13'], kamera: { pos: [xT + 2350, 6000, 2250], ziel: [xT + 40, 6180, 1520] },
      text: `Auf ${ueber(wmH[2])} cm Höhe zwei Schellen d 16 (${nr('TVS05')}) in die Ständer drehen. Wandwinkel (${nr('TVF17')}) mit zwei Schrauben 5 × 50 (${nr('TVB01')}) in den Ständer ${abQ(wmH[1])} cm ab der Querwand schrauben. Rohr (${nr('TVR17')}, ${L('TVR17')} cm) einlegen, zuletzt das Geräteventil (${nr('TVA06')}) eindrehen.`,
      bewegungen: [...schelle(['TVS05', 'TVS06'], 'unten', 0.6, [240, 0, 0], 1.2), ...zusammen(['TVF17'], 3.2, [240, 0, 0], 1.2), ...['TVB01', 'TVB02'].map((id, i) => ({ b: N(id), start: 4.6 + i, dauer: 0.8, von: [120, 0, 0] })), ...zusammen(['TVR17', 'TVI13', 'TVI14', 'TVI15'], 7, [320, 0, 0], 1.6), ...zusammen(['TVA06'], 9.6, [240, 0, 0], 1.3)],
      masse: [{ a: [xT + 5, y0, wmH[2] + 130], b: [xT + 5, wmH[1], wmH[2] + 130], text: `${abQ(wmH[1])} cm`, dy: -20, ab: 3.8 }],
      fahnen: [{ an: [wmH[0] + 90, wmH[1], wmH[2]], text: 'Geräteventil', chip: nr('TVA06'), dx: -50, dy: 100, ab: 11 }, { an: [wmH[0] + 20, 6480, wmH[2]], text: `Rohr ${L('TVR17')} cm`, chip: nr('TVR17'), dx: 60, dy: -90, ab: 8.8 }],
    },
    {
      titel: 'Deckel auf alle Schellen', dauer: 11, schnitt: S, kamera: { pos: [24050, kalt - 2500, 2350], ziel: [22950, 6850, 1450] },
      text: 'Alles liegt in den offenen Schellen. Senkrechte Stücke ins Lot bringen, waagerechte in die Waage. Erst dann die Deckel aufsetzen und festziehen.',
      bewegungen: [...schelle(['TVS01', 'TVS02', 'TVS03', 'TVS04'], 'deckel', 0.8, [0, -190, 0], 1.3), ...schelle(['TVS05', 'TVS06'], 'deckel', 6.2, [190, 0, 0], 1.3)],
    },
    {
      titel: 'Kontrolle', dauer: 8.5, schnitt: S, kamera: wand,
      text: 'Jedes Rohr steckt bis zum Anschlag, im Sichtfenster des Formteils ist es zu sehen. Alle Hähne lassen sich drehen, alle offenen Enden haben eine Kappe. Noch nichts pressen: Erst kommt das Warmwasser, dann der Fachbetrieb für beides zusammen.',
      fahnen: [{ an: p('TVF09'), text: 'Kappe', dx: 80, dy: -70 }, { an: p('TVF11'), text: 'Kappe', dx: -90, dy: 50, ab: 0.6 }, { an: p('TVA03'), text: 'Hebel frei?', dx: 20, dy: -110, ab: 1.2 }],
    },
  ]
}

/* ── TE.04 Warmwasser ── */
function warmwasser(a) {
  const { N, ueber, vorn, px } = a, { nr, L, zusammen, schelle, hoch, ab, p } = helfer(a), y = p('TVF19')[1], z = p('TVF19')[2], xk = p('TVF19')[0], hahn = p('TVA08'), oben = { pos: [23600, y - 1500, 2350], ziel: [23150, y, 1870] }, ecke = { pos: [23950, 5550, 2000], ziel: [22760, 7080, 1420] }, wand = { pos: [23700, y - 2550, 1950], ziel: [23130, y, 1330] }
  const alle = [['TVA05', 'Bad kalt', -120, 70], ['TVA08', 'Bad warm', 110, 90], ['TVA04', 'Küche und Garten kalt', -110, 90], ['TVA07', 'Küche warm', 120, 50], ['TVA03', 'Speicher', 90, -90]]
  return [
    {
      titel: 'Was ihr vorhabt', dauer: 8, schnitt: S, kamera: wand,
      text: 'Das warme Wasser kommt später rechts aus dem Speicher und geht zu Küche und Bad. Die Leitung liegt ganz oben und direkt an der Platte, hinter dem kalten Wasser. So kreuzen sich die Rohre, ohne sich zu berühren.',
      schnur: [[p('TVF18'), [px[0] - 13, y, z]], [[xk, y, z], [xk, y, p('TVF20')[2]]]].map(([q, r], i) => strich(q, r, 0.8 + i, 12)),
      fahnen: [{ an: p('TVF18'), text: 'vom Speicher', dx: 80, dy: -70, ab: 0.8 }, { an: [xk, y, 1560], text: 'zur Küche', dx: 80, dy: 50, ab: 1.8 }, { an: p('TVF22'), text: 'zum Bad', dx: -60, dy: -90, ab: 1.4 }],
    },
    {
      titel: 'Zwei Schellen ganz oben', dauer: 8, schnitt: S, kamera: oben,
      text: `Auf ${ueber(z)} cm über der Rohplatte anzeichnen. Zwei Schellen d 20 (${nr('TVS07')}) so eindrehen, dass die Rohrmitte ${cm(vorn - y)} cm vor der Platte liegt.`,
      schnur: [hoch(z, px[0], px[1], 0.6)], bewegungen: schelle(['TVS07', 'TVS08'], 'unten', 2.2, [0, -240, 0], 1.6),
      masse: [{ a: [px[1] + 50, vorn - 3, a.boden], b: [px[1] + 50, vorn - 3, z], text: `${ueber(z)} cm`, dx: 50, ab: 1 }],
    },
    {
      titel: 'Obere Leitung einlegen', dauer: 11, schnitt: S, kamera: oben,
      text: `Am Boden zusammenstecken: Kappe (${nr('TVF18')}), Rohr d 20 (${nr('TVR18')}), T-Stück (${nr('TVF19')}) mit dem Abgang nach unten, langes Rohr (${L('TVR21')} cm) und den Bogen (${nr('TVF21')}). Das Rohr steckt im roten Dämmschlauch (${nr('TVI16')}). Von oben in die offenen Schellen legen, Deckel zu.`,
      bewegungen: [...zusammen(['TVF18', 'TVR18', 'TVI16', 'TVF19', 'TVR21', 'TVI17', 'TVI18', 'TVI19', 'TVF21'], 0.8, [0, -380, 200], 1.6, [[0.8, 1.6, [0, -130, 0]], [2.8, 1.2, [0, 0, 0]]]), ...schelle(['TVS07', 'TVS08'], 'deckel', 5.4, [0, -190, 0], 1.4)],
      fahnen: [{ an: p('TVF18'), text: 'Kappe für den Speicher', chip: nr('TVF18'), dx: 60, dy: -90, ab: 4.4 }, { an: p('TVF19'), text: 'Abgang zur Küche', chip: nr('TVF19'), dx: -90, dy: -90, ab: 4.8 }],
    },
    {
      titel: 'Abgang zur Küche von unten hochschieben', dauer: 11, schnitt: S, kamera: { pos: [xk + 800, y - 1500, 1500], ziel: [xk - 40, y, 1700] },
      text: `Rohr d 16 (${nr('TVR19')}, ${L('TVR19')} cm), Absperrhahn (${nr('TVA07')}), kurzes Rohr und Kappe (${nr('TVF20')}) zusammenstecken. Dann alles von unten hinter der kalten Leitung in das T-Stück hochschieben. Der Hahn sitzt auf ${ueber(p('TVA07')[2])} cm.`,
      bewegungen: zusammen(['TVR19', 'TVA07', 'TVR20', 'TVF20'], 0.8, [0, -360, -330], 1.8, [[0.8, 1.8, [0, 0, -330]], [3.2, 2, [0, 0, 0]]]),
      fahnen: [{ an: p('TVA07'), text: 'Hahn Küche warm', chip: nr('TVA07'), dx: 110, dy: 20, ab: 5.6 }, { an: p('TVF20'), text: 'Kappe, bis das Küchenrohr kommt', chip: nr('TVF20'), dx: 60, dy: 90, ab: 6.6 }],
    },
    {
      titel: 'In der Ecke zum Bad', dauer: 14, schnitt: S, kamera: ecke,
      text: `Unten die Kappe vom warmen Rohr aus dem Bad abnehmen und den Bogen (${nr('TVF23')}) aufstecken. Darauf das Rohr (${L('TVR24')} cm) mit Absperrhahn (${nr('TVA08')}) auf ${ueber(hahn[2])} cm und das obere Rohr (${L('TVR23')} cm). Zuletzt oben der Bogen (${nr('TVF22')}) mit dem kurzen Rohr nach hinten.`,
      bewegungen: [ab(a.kappeWarm, 0.6), ...zusammen(['TVF23'], 3, [240, -60, 0]), ...zusammen(['TVR24', 'TVI21', 'TVA08', 'TVR23', 'TVI20'], 5.2, [260, -160, 60], 1.8, [[5.2, 1.7, [0, 0, 60]], [7.2, 1, [0, 0, 0]]]), ...zusammen(['TVF22', 'TVR22'], 9.4, [0, -240, 120], 1.6)],
      weg: [{ b: a.kappeWarm, start: 2.6 }],
      fahnen: [{ an: p('TVF23'), text: 'Bogen auf das warme Rohr', chip: nr('TVF23'), dx: 110, dy: 60, ab: 4.4 }, { an: hahn, text: 'Hahn Bad warm', chip: nr('TVA08'), dx: 110, dy: -30, ab: 8.6 }, { an: p('TVF22'), text: 'nach hinten zur oberen Leitung', chip: nr('TVF22'), dx: 80, dy: -80, ab: 11.2 }],
    },
    {
      titel: 'Jetzt kommt der Fachbetrieb', dauer: 9.5, schnitt: S, kamera: wand,
      text: 'Pressen, Druck prüfen und an das Netz anschließen darf bei Trinkwasser nur ein eingetragener Betrieb. Er prüft mit Luft und schreibt ein Protokoll. Mit Wasser gefüllt wird erst kurz vor dem Einzug, sonst steht es wochenlang ab.',
      fahnen: [{ an: p('TVF06'), text: 'jede Verbindung pressen', dx: -60, dy: -110 }, { an: p('TVF10'), text: 'auch hier unten', dx: 100, dy: 60, ab: 1 }],
    },
    {
      titel: 'Jeden Hahn beschriften', dauer: 10.5, schnitt: S, kamera: { pos: [24150, y - 2350, 1950], ziel: [22990, 7050, 1530] },
      text: 'An jeden Absperrhahn kommt ein Schild. Wenn im Bad etwas tropft, muss jeder im Haus sofort den richtigen finden. Danach alles mit angelegtem Maßband fotografieren.',
      fahnen: alle.map(([id, text, dx, dy], i) => ({ an: p(id), text, chip: nr(id), dx, dy, ab: 0.6 + i * 1.2 })),
    },
    {
      titel: 'Was noch fehlt', dauer: 8, schnitt: S, kamera: wand,
      text: 'Fünf Hähne, vier Kappen, ein Prüfprotokoll. Speicher und Sicherheitsgruppe kommen mit der Heizung an die Kappen rechts oben. Die beiden Rohre aus der Küche kommen mit dem Fußboden an die unteren Kappen.',
      fahnen: [{ an: p('TVF18'), text: 'weiter mit der Heizung', dx: 60, dy: -100 }, { an: p('TVF11'), text: 'weiter mit dem Fußboden', dx: 100, dy: 60, ab: 1 }],
    },
  ]
}

const DREHBUCH = { 'TE.01': platteUndHahn, 'TE.02': ablauf, 'TE.03': kaltwasser, 'TE.04': warmwasser }
export function technikRegie(step, exp, a0) {
  const a = DREHBUCH[step.id] && technik(exp, a0)
  if (!a) return null
  const kapitel = DREHBUCH[step.id](a), frueher = exp.bauteile.filter((b) => /^(TW|AB|KW)$/.test(b.modul) || (b.modul === 'TE' && b.schritt < step.id))
  for (const q of kapitel) q.farbig = frueher
  return { kapitel, loecher: [] }
}
