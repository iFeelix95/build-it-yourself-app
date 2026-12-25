/**
 * Drehbuch der Vorwand im Bad (Modul VO) und der Ablaufleitung der Dusche (Modul DU), Kapitelfelder wie in dachRegie.js.
 * Alle Punkte in Revit-mm aus den Bauteilen, Maße ab der fertigen Querwand bzw. über der Rohplatte.
 */
import { cm } from './stepPlan.js'
import { NAH, kreis, strich } from './trinkwasserRegie.js'

/** Alles, was Drehbuch und Zeichnung brauchen; a = abwasser(exp). null ohne Vorwand im Export */
export function vorwand(exp, a) {
  const teile = exp.bauteile.filter((b) => /^(DU|VO)$/.test(b.modul) && b.familie && b.familie.orte)
  if (!a || !teile.length) return null
  const o = (b) => b.familie.orte[0].slice(1, 4), typ = (b) => b.familie.orte[0][0], achse = (b, n) => b.familie.orte[0].slice(4 + 3 * n, 7 + 3 * n)
  const rolle = (r) => teile.filter((b) => b.rolle === r), holz = rolle('VWH'), laeuft = (i) => holz.filter((b) => Math.abs(achse(b, 1)[i]) > 0.01)
  const ende = (b) => o(b).map((c, i) => c + achse(b, 1)[i] * 1000)
  const quer = laeuft(1).sort((p, q) => o(p)[2] - o(q)[2] || o(p)[1] - o(q)[1]), staender = laeuft(2).sort((p, q) => o(p)[1] - o(q)[1]), riegel = laeuft(0).sort((p, q) => o(p)[1] - o(q)[1])
  const vorn = o(staender[0])[0] - 40, schr = (r, t) => rolle(r).filter((b) => typ(b) === t), platten = rolle('VWP'), koerper = (b) => exp.familien[typ(b)].koerper[0]
  const lage = (n) => platten.filter((b) => typ(b).startsWith(`VWP-${n}-`)), simsZ = platten.filter((b) => typ(b) === 'GKBI-SIMS').map((b) => o(b)[2])
  const gk = [...schr('VWB', 'SCH-GK-3.9x35'), ...schr('VWB', 'SCH-GK-3.9x45')], xs = [...new Set(gk.filter((b) => achse(b, 0)[0] < -0.9).map((b) => o(b)[0]))].sort((p, q) => q - p)
  return {
    ...a, teile, o, typ, achse, ende, koerper, holz, schwellen: quer.slice(0, -1), raehm: quer[quer.length - 1], staender, riegel, vorn,
    wc: rolle('VWE').find((b) => /WC/.test(typ(b))), wt: rolle('VWE').find((b) => /WT/.test(typ(b))), uebergang: rolle('VWF'),
    lage1: lage(1), lage2: lage(2), sims1: platten.filter((b) => typ(b) === 'GKBI-SIMS' && o(b)[2] === Math.min(...simsZ)), sims2: platten.filter((b) => typ(b) === 'GKBI-SIMS' && o(b)[2] === Math.max(...simsZ)),
    gk1: gk.filter((b) => achse(b, 0)[0] < -0.9 && o(b)[0] === xs[0]), gk2: gk.filter((b) => achse(b, 0)[0] < -0.9 && o(b)[0] === xs[1]), gkSims: gk.filter((b) => achse(b, 0)[2] > 0.9),
    beton: schr('VWB', 'SCH-BS-10x160'), eck: schr('VWB', 'SCH-HB-6x140').filter((b) => Math.abs(achse(b, 0)[2]) > 0.9), wandS: rolle('VWB').filter((b) => /VG-8x240|HB-6x140/.test(typ(b)) && achse(b, 0)[0] < -0.9).sort((p, q) => o(p)[1] - o(q)[1]), element: schr('VWB', 'SCH-SK-8x50'),
    rohr: rolle('DUL')[0], bogen: rolle('DUF').find((b) => /B45/.test(typ(b))), stopfen: rolle('DUF').find((b) => /-ST$/.test(typ(b))), schellen: rolle('DUH').sort((p, q) => o(q)[0] - o(p)[0]),
    kappen: exp.bauteile.filter((b) => b.modul === 'TW' && b.familie && b.familie.orte && typ(b) === 'FF-16-KAP'),
    /** Achse des Duschrohrs an der Stelle x */
    rohrZ: (x) => { const r = rolle('DUL')[0], e = ende(r), t = (x - o(r)[0]) / (e[0] - o(r)[0]); return o(r)[2] + t * (e[2] - o(r)[2]) },
  }
}

const S = ['W18', 'W16', 'W13'], OFFEN = ['W18', 'W16'] // OFFEN: Kamera steht hinter der Außenwand, die bleibt dann weg
const und = (l) => `${l.slice(0, -1).join(', ')} und ${l[l.length - 1]}`
/** Schrauben nacheinander eindrehen, `dauer` für alle zusammen */
const drehen = (a, liste, start, dauer, weg = 120, extra = {}) => liste.map((b, i) => ({ b, start: start + (liste.length > 1 ? i / (liste.length - 1) : 0) * Math.max(0, dauer - 0.7), dauer: 0.7, von: a.achse(b, 0).map((c) => c * weg), ...extra }))

/* ── DU.01 Ablaufleitung der Dusche ── */
function duschrohr(a) {
  const { rohr: r, bogen, schellen: sch, xB, xT, y0, boden, o } = a, nr = (b) => b.buchstabe, y = o(r)[1], x0 = o(r)[0], bod = (x, yy = y) => [x, yy, boden + 3], alt = a.T('ABF02'), m = (x0 + xB) / 2
  const bad = { pos: [m - 250, y + 3000, 1900], ziel: [m, y - 60, 60] }, technik = { pos: [xT + 1050, y + 950, 720], ziel: [xT + 20, y - 40, 90] }
  const ax = a.achse(r, 1).map((c) => c / Math.hypot(...a.achse(r, 1))), entlang = (l) => ax.map((c) => c * l), riss = strich(bod(xB), bod(x0))
  return [
    {
      titel: 'Was ihr vorhabt', dauer: 6.5, schnitt: OFFEN, kamera: { pos: [m - 500, y + 3900, 2900], ziel: [m + 200, y, 150] },
      text: 'Das Wasser aus der Dusche läuft in einem Rohr auf der Rohplatte bis zum Strang in der Technik. Das Rohr muss jetzt liegen, denn gleich steht das Holzgestell davor. Der Duschablauf selbst kommt erst mit dem Fußboden.',
      schnur: [strich(bod(x0), bod(xB), 1, 8)],
      fahnen: [{ an: bod(x0), text: 'hier wird die Dusche', dx: 30, dy: -120, ab: 0.6 }, { an: [xB, y, boden + 40], text: 'Aussparung in der Schwelle', dx: -40, dy: -170, ab: 1.6 }],
    },
    {
      titel: 'Rohrachse anreißen', dauer: 7, schnitt: OFFEN, kamera: bad,
      text: `Auf der Rohplatte ${a.ab(y)} cm neben der fertigen Querwand einen geraden Strich ziehen, von der Wand zur Technik bis zur Mitte der Dusche. Er trifft genau die Aussparung unten in der Wand.`,
      schnur: [{ ...riss, ab: 0.8 }],
      masse: [{ a: bod(x0 + 320, y0), b: bod(x0 + 320), text: `${a.ab(y)} cm`, dx: 56, ab: 1.8 }, { a: bod(x0, y + 160), b: bod(xB, y + 160), text: `${cm(xB - x0)} cm`, dy: 26, ab: 3 }],
    },
    {
      titel: 'Drei Schellen setzen, noch offen', dauer: 9, schnitt: OFFEN, kamera: bad, schnur: [riss],
      text: `Drei Dübel in die Rohplatte, ${und(sch.map((b) => cm(xB - o(b)[0])))} cm vor der Wand. Unterteile der Schellen DN 50 (${nr(sch[0])}) eindrehen. Die Rohrmitte liegt ${und(sch.map((b) => a.ueber(o(b)[2])))} cm über der Rohplatte: Zur Dusche hin wird es höher.`,
      bewegungen: sch.map((b, i) => ({ b, teil: 'unten', start: 0.8 + i * 1.5, dauer: 1.2, von: [0, 0, 220] })),
      masse: sch.map((b, i) => ({ a: bod(xB, y + 120 + i * 130), b: bod(o(b)[0], y + 120 + i * 130), text: `${cm(xB - o(b)[0])} cm`, dy: 18, ab: 1.8 + i * 1.5 })),
      fahnen: [{ an: o(sch[1]), text: 'offen lassen', chip: nr(sch[1]), dx: -30, dy: -120, ab: 3.4 }],
    },
    {
      titel: 'Bogen statt Stopfen', dauer: 9, schnitt: OFFEN, kamera: technik,
      text: `In der Technik den Stopfen (${nr(alt)}) aus dem Abzweig ziehen. Bogen 45° (${nr(bogen)}) mit Gleitmittel einstecken und so drehen, dass seine Muffe durch die Aussparung ins Bad zeigt.`,
      bewegungen: [{ b: alt, start: 0, dauer: 0.05, von: [0, 0, 0], stationen: [{ start: 0, dauer: 0.05, lage: [0, 0, 0] }, { start: 1, dauer: 0.8, lage: [-40, 40, 0] }, { start: 1.8, dauer: 1.2, lage: [40, 420, 260] }] },
        { b: bogen, start: 3.8, dauer: 1.4, von: [40, 420, 260], stationen: [{ start: 3.8, dauer: 1.4, lage: [-38, 38, 0] }, { start: 5.4, dauer: 0.9, lage: [0, 0, 0] }] }],
      weg: [{ b: alt, start: 3.2 }],
      fahnen: [{ an: o(bogen), text: 'Bogen 45°', chip: nr(bogen), dx: 90, dy: -110, ab: 6.4 }],
    },
    {
      titel: 'Rohr hineinlegen und einschieben', dauer: 10, schnitt: OFFEN, kamera: { pos: [m - 700, y + 2700, 1500], ziel: [m + 50, y - 40, 80] },
      text: `Rohr DN 50 (${nr(r)}, ${cm(r.laenge)} cm) anfasen, Gleitmittel auf das Ende. Von oben in die offenen Schellen legen, dann durch die Aussparung bis zum Anschlag in den Bogen schieben.`,
      bewegungen: [{ b: r, start: 0.8, dauer: 1.8, von: entlang(-480).map((c, i) => c + (i === 2 ? 420 : 0)), stationen: [{ start: 0.8, dauer: 1.8, lage: entlang(-480) }, { start: 3.4, dauer: 2.4, lage: [0, 0, 0] }] }],
      fahnen: [{ an: [xB, y, boden + 40], text: 'durch die Aussparung', dx: -30, dy: -150, ab: 3.4 }, { an: [x0 + 500, y, a.rohrZ(x0 + 500)], text: `Rohr ${cm(r.laenge)} cm`, chip: nr(r), dx: -40, dy: -120, ab: 6 }],
    },
    {
      titel: 'Gefälle prüfen, Deckel zu', dauer: 9, schnitt: OFFEN, kamera: bad,
      text: `Wasserwaage auflegen: 1,5 % Gefälle zur Wand, auf dieser Länge ${Math.round(r.laenge * 0.015)} mm. Schellen nachdrehen, bis es stimmt, dann die Deckel verschrauben. Das offene Ende mit dem Stopfen (${nr(a.stopfen)}) verschließen.`,
      bewegungen: [...sch.map((b, i) => ({ b, teil: 'deckel', start: 2 + i * 1.1, dauer: 0.9, von: [0, 0, 160] })), { b: a.stopfen, start: 5.8, dauer: 1.2, von: entlang(-200) }],
      fahnen: [{ an: [m, y, a.rohrZ(m) + 25], text: '1,5 % Gefälle zur Wand', dx: 20, dy: -130, ab: 0.6 }, { an: o(a.stopfen), text: 'Stopfen', chip: nr(a.stopfen), dx: -30, dy: 90, ab: 7 }],
    },
    {
      titel: 'Kontrolle', dauer: 7, schnitt: OFFEN, kamera: bad,
      text: 'Der Fachbetrieb prüft die Leitung auf Dichtheit. Danach den Spalt um das Rohr in der Schwelle mit Mineralwolle ausstopfen. Fotos mit Maßband machen, das Rohr verschwindet später im Fußboden.',
      fahnen: [{ an: [xB, y, boden + 40], text: 'Spalt mit Mineralwolle stopfen', dx: -40, dy: -160 }],
    },
  ]
}

/* ── VO.01 Holzgestell ── */
function gestell(a) {
  const { schwellen, raehm, staender: st, riegel, vorn, xB, y0, y1, boden, o } = a, nr = (b) => b.buchstabe, ym = (y0 + y1) / 2, KIPP = 5, id = 'VO', oben = o(raehm)[2] + 30
  const bad = { pos: [xB - 3000, ym + 700, 2100], ziel: [xB - 60, ym - 60, 700] }, liegt = { pos: [vorn - 1250, ym + 1250, 4300], ziel: [vorn - 600, ym - 40, 60] }
  const boden3 = (x, y) => [x, y, boden + 3], riss = strich(boden3(vorn, y0), boden3(vorn, y1)), L = (b) => cm(b.laenge)
  const liegend = (b, start, von, dauer = 0.9) => ({ b, start, dauer, von, kippId: id })
  const eckU = a.eck.filter((b) => a.achse(b, 0)[2] < 0), eckO = a.eck.filter((b) => a.achse(b, 0)[2] > 0)
  return [
    {
      titel: 'Was ihr vorhabt', dauer: 6.5, schnitt: S, kamera: bad,
      text: 'Alle Leitungen sind geprüft und fotografiert. Jetzt kommt ein Holzgestell davor. Es trägt die beiden Geberit-Elemente für WC und Waschtisch und bekommt danach Gipskarton.',
      schnur: [riss, strich([vorn, y0, oben], [vorn, y1, oben], 0.8), ...[y0 + 6, y1 - 6].map((y) => strich([vorn, y, boden], [vorn, y, oben], 0.8))],
      fahnen: [{ an: [vorn, ym, oben], text: 'so groß wird das Gestell', dx: 0, dy: -90, ab: 0.8 }],
    },
    {
      titel: 'Riss für die Vorderkante', dauer: 6.5, schnitt: S, kamera: { pos: [vorn - 1500, ym + 900, 1900], ziel: [vorn, ym - 200, 60] },
      text: `Auf der Rohplatte ${cm(xB - vorn)} cm vor der fertigen Wand einen Strich ziehen. Dort steht später die Vorderkante des Gestells. Zwischen Strich und Wand Streifen aus Sperrbahn auslegen, wo Schwellen hinkommen.`,
      schnur: [{ ...riss, ab: 0.8 }], masse: [{ a: boden3(vorn, ym - 350), b: boden3(xB, ym - 350), text: `${cm(xB - vorn)} cm`, dy: -26, ab: 1.8 }],
    },
    {
      titel: 'Auf dem Boden auslegen', dauer: 10, schnitt: OFFEN, kamera: liegt, kippen: [],
      text: `Das Gestell liegt mit der Vorderseite nach unten, unter dem oberen Holz Kantholzreste, damit das Rohr der Dusche frei bleibt. Oben das durchgehende Holz (${L(raehm)} cm), unten vier Schwellenstücke, dazwischen sechs Ständer mit ${L(st[0])} cm. Alles aus KVH 6 × 8 cm (${nr(raehm)}).`,
      bewegungen: [liegend(raehm, 0.6, [0, 0, 500]), ...schwellen.map((b, i) => liegend(b, 1.8 + i * 0.5, [0, 0, -400])), ...st.map((b, i) => liegend(b, 4.2 + i * 0.6, [420, 0, 0]))],
      fahnen: [{ an: [vorn - oben, ym + 500, boden + 120], text: 'oben', chip: nr(raehm), dx: -50, dy: -70, ab: 2 }, { an: [vorn, o(schwellen[1])[1] - 50, boden + 60], text: 'Lücke für das Duschrohr', dx: 110, dy: 60, ab: 4 }],
    },
    {
      titel: 'Ständer verschrauben', dauer: 9, schnitt: OFFEN, kamera: liegt,
      text: `Ständermitten ab der Querwand: ${st.map((b) => a.ab(o(b)[1])).join(' / ')} cm. An jedes Ende zwei Holzbauschrauben 6 × 140 (${nr(a.eck[0])}), durch das obere Holz und durch die Schwelle. Die Maße stehen auch im Reiter „Maße“.`,
      bewegungen: [...drehen(a, eckO, 0.8, 3.4, 150, { kippId: id }), ...drehen(a, eckU, 4.4, 3.4, 150, { kippId: id })],
      fahnen: [{ an: [vorn - oben, o(st[2])[1], boden + 150], text: 'je Ende 2 Schrauben', chip: nr(a.eck[0]), dx: -60, dy: -90, ab: 1.6 }],
    },
    {
      titel: 'Prüfen, bevor ihr aufstellt', dauer: 5.5, schnitt: OFFEN, kamera: liegt,
      text: 'Beide Diagonalen messen: Sind sie gleich lang, ist das Gestell rechtwinklig. Wenn nicht, an einer Ecke vorsichtig nachdrücken.',
      fahnen: [{ an: [vorn - oben, y0 + 60, boden + 140], text: 'Diagonale messen', dx: -40, dy: -90 }],
    },
    {
      titel: 'Zu zweit aufstellen', dauer: 8, schnitt: OFFEN, kamera: { pos: [xB - 3300, ym + 900, 2900], ziel: [vorn - 250, ym - 50, 600] }, kippen: [{ id, start: 1, dauer: 4, p: [vorn, 0, boden], achse: [0, -1, 0], neigung: 0.09 }],
      text: 'Unten auf dem Strich halten und oben hochdrücken, bis das Gestell steht. Es wiegt rund 25 kg. Mit der Wasserwaage lotrecht ausrichten, dann hält einer fest.',
      schnur: [riss], personen: [{ nr: 1, pos: [vorn - 1750, ym - 600, boden], blick: [vorn, ym - 600] }, { nr: 2, pos: [vorn - 1750, ym + 650, boden], blick: [vorn, ym + 650] }],
    },
    {
      titel: 'Sechs kurze Riegel bis zur Wand', dauer: 9, schnitt: S, kamera: { pos: [vorn - 1300, ym + 700, 2500], ziel: [vorn + 60, ym - 250, oben] },
      text: `Zwischen das obere Holz und die Wand passen sechs Stücke von ${L(riegel[0])} cm. Sie sitzen dort, wo hinter dem Gipskarton die Ständer der Wand stehen: ${riegel.map((b) => a.ab(o(b)[1])).join(' / ')} cm ab der Querwand.`,
      bewegungen: riegel.map((b, i) => ({ b, start: 0.8 + i * 0.9, dauer: 1, von: [0, 0, 260] })),
      fahnen: [{ an: [xB - 40, o(riegel[2])[1], oben], text: `Riegel ${L(riegel[0])} cm`, chip: nr(riegel[2]), dx: 60, dy: -100, ab: 3.4 }],
    },
    {
      titel: 'Oben in die Wand schrauben', dauer: 9, schnitt: S, kamera: { pos: [vorn - 1500, ym + 900, 1900], ziel: [vorn, ym - 200, oben - 40] },
      text: `Mit 5 mm vorbohren. Fünf lange Schrauben 8 × 240 (${nr(a.wandS[0])}) gehen von vorn durch Holz und Riegel in die Wandständer. Ganz außen steht kein Ständer dahinter: Dort reicht eine 6 × 140 (${nr(a.wandS[5])}) bis in den Riegel.`,
      bewegungen: drehen(a, a.wandS, 0.8, 6, 260),
      fahnen: [{ an: o(a.wandS[2]), text: '8 × 240, bis in den Ständer', chip: nr(a.wandS[2]), dx: -60, dy: 110, ab: 3.4 }],
    },
    {
      titel: 'Unten in die Rohplatte', dauer: 8.5, schnitt: S, kamera: { pos: [vorn - 1500, ym + 900, 1500], ziel: [vorn, ym - 200, 60] },
      text: `Mit dem Bohrhammer durch die Schwelle in den Beton bohren und sechs Betonschrauben 10 × 160 (${nr(a.beton[0])}) eindrehen. Das Duschrohr liegt in der ersten Lücke, dort nicht bohren.`,
      bewegungen: drehen(a, a.beton, 0.8, 6, 260),
      fahnen: [{ an: o(a.beton[2]), text: 'Betonschraube 10 × 160', chip: nr(a.beton[2]), dx: -50, dy: -120, ab: 3 }, { an: [vorn, o(a.rohr)[1], a.rohrZ(vorn)], text: 'Duschrohr', dx: -40, dy: 90, ab: 1 }],
    },
    {
      titel: 'Kontrolle', dauer: 6, schnitt: S, kamera: bad,
      text: `Das Gestell steht lotrecht, Oberkante ${a.ueber(oben)} cm über der Rohplatte. Kein Holz berührt ein Rohr. Die zwei Felder für die Elemente sind mindestens ${cm(o(st[2])[1] - o(st[1])[1] - 60)} cm weit.`,
      masse: [{ a: [vorn, y1 - 60, boden], b: [vorn, y1 - 60, oben], text: `${a.ueber(oben)} cm`, dx: -46, ab: 0.8 }],
      fahnen: [{ an: [vorn, (o(st[1])[1] + o(st[2])[1]) / 2, 700], text: 'WC', dx: 0, dy: -30, ab: 1.6 }, { an: [vorn, (o(st[3])[1] + o(st[4])[1]) / 2, 700], text: 'Waschtisch', dx: 0, dy: -30, ab: 1.6 }],
    },
  ].map((k, i) => { if (k.kippen && !k.kippen.length) delete k.kippen; if (i === KIPP && !k.kippen) throw new Error('Kippkapitel verschoben'); return k })
}

/* ── VO.02 Geberit-Elemente ── */
function elemente(a) {
  const { wc, wt, vorn, xB, y0, y1, boden, ff, o } = a, nr = (b) => b.buchstabe, ym = (y0 + y1) / 2, m = ff + 1000, wcY = o(wc)[1], wtY = o(wt)[1]
  const bad = { pos: [xB - 3000, ym + 700, 2000], ziel: [xB - 60, ym - 60, 700] }, vor = (y) => ({ pos: [vorn - 1750, y + 900, 1500], ziel: [vorn, y, 640] })
  const wtU = a.uebergang.filter((b) => Math.abs(o(b)[1] - wtY) < 200), wcU = a.uebergang.filter((b) => !wtU.includes(b)), kappe = (u) => a.kappen.slice().sort((p, q) => Math.hypot(...o(p).map((c, i) => c - o(u)[i])) - Math.hypot(...o(q).map((c, i) => c - o(u)[i])))[0]
  const meter = strich([vorn - 2, y0, m], [vorn - 2, y1, m]), schr = (e) => a.element.filter((b) => Math.abs(o(b)[1] - o(e)[1]) < 300)
  const ab = (b, start) => ({ b, start: 0, dauer: 0.05, von: [0, 0, 0], stationen: [{ start: 0, dauer: 0.05, lage: [0, 0, 0] }, { start, dauer: 0.5, lage: a.achse(b, 1).map((c) => 0 * c) }, { start: start + 0.1, dauer: 0.9, lage: [-260, 0, 0] }] })
  const us = [...wtU, ...wcU]
  return [
    {
      titel: 'Was ihr vorhabt', dauer: 6, schnitt: S, kamera: bad, schnur: [{ ...meter, ab: 0.8 }],
      text: `Zwei blaue Geberit-Elemente kommen in die breiten Felder: links das für den Waschtisch, rechts das für das WC. Beide sind fertige Bauteile. Den Meterriss auf die Ständer übertragen, er liegt 1 m über dem fertigen Fußboden.`,
      fahnen: [{ an: [vorn, wcY, 750], text: 'WC-Element', dx: 60, dy: 60 }, { an: [vorn, wtY, 750], text: 'Waschtischelement', dx: -50, dy: 60 }, { an: [vorn, ym - 20, m], text: 'Meterriss', dx: 0, dy: -110, ab: 1 }],
    },
    {
      titel: 'WC-Element einschieben', dauer: 9, schnitt: S, kamera: vor(wcY), schnur: [meter],
      text: `Die Füße ${cm(ff - boden)} cm ausziehen. So passt die Marke am Rahmen auf den Meterriss, und das WC hängt später richtig. Das Element (${nr(wc)}) von vorn einschieben: Der Halter unten schiebt sich über das Abflussstück. Vorn bündig mit den Ständern.`,
      bewegungen: [{ b: wc, start: 0.8, dauer: 3, von: [-700, 0, 0] }],
      masse: [{ a: [vorn, wcY - 215, boden], b: [vorn, wcY - 215, ff], text: `${a.ueber(ff)} cm`, dx: 52, ab: 4.2 }],
      fahnen: [{ an: [vorn, wcY, o(a.T('ABF05'))[2]], text: 'Halter umgreift das Abflussstück', dx: -120, dy: 90, ab: 4 }],
    },
    {
      titel: 'Vier Schrauben in die Ständer', dauer: 7.5, schnitt: S, kamera: vor(wcY),
      text: `Rahmen lotrecht ausrichten. Rechts und links je zwei Sechskantschrauben 8 × 50 (${nr(a.element[0])}) durch den Rahmen in die Ständer. Die Füße mit den Schrauben aus dem Karton in die Rohplatte schrauben.`,
      bewegungen: drehen(a, schr(wc), 0.8, 4, 80), fahnen: [{ an: o(schr(wc)[1]), text: 'Schraube 8 × 50', chip: nr(a.element[0]), dx: 80, dy: -70, ab: 2.4 }],
    },
    {
      titel: 'Waschtischelement einschieben', dauer: 8, schnitt: S, kamera: vor(wtY), schnur: [meter],
      text: `Zuerst den Ablaufbogen in der Mitte abnehmen, sonst stößt er an das Rohr. Dann das Element (${nr(wt)}) genauso einschieben, Füße ${cm(ff - boden)} cm ausgezogen, und mit vier Schrauben befestigen.`,
      bewegungen: [{ b: wt, teil: 'unten', start: 0.8, dauer: 2.4, von: [-700, 0, 0] }, ...drehen(a, schr(wt), 3.8, 3.2, 80)],
    },
    {
      titel: 'Ablaufbogen einstecken', dauer: 7, schnitt: S, kamera: { pos: [vorn - 900, wtY + 620, 1150], ziel: [vorn + 20, wtY, 640] },
      text: 'Den Ablaufbogen von oben in die Muffe des Abwasserrohrs stecken und im Halter festklemmen. Er schaut vorn aus der Wand, dort kommt später der Siphon an. Bis dahin bleibt der Schutzdeckel darauf.',
      bewegungen: [{ b: wt, teil: 'deckel', start: 0.8, dauer: 1.6, von: [-300, 0, 45], stationen: [{ start: 0.8, dauer: 1.6, lage: [0, 0, 45] }, { start: 2.8, dauer: 1, lage: [0, 0, 0] }] }],
      fahnen: [{ an: [vorn - 38, wtY, ff + 520], text: 'Ablauf Waschtisch', dx: 110, dy: 70, ab: 3.8 }],
    },
    {
      titel: 'Wasser anschließen: Fachbetrieb', dauer: 10, schnitt: S, kamera: vor((wcY + wtY) / 2),
      text: `Jetzt kommt der Fachbetrieb wieder. Er nimmt die drei Kappen ab und presst je einen Übergang (${nr(us[0])}) auf: zwei für Warm und Kalt am Waschtisch, einen für den Spülkasten. Danach prüft er noch einmal auf Dichtheit.`,
      bewegungen: [...us.map((u, i) => ab(kappe(u), 0.8 + i * 0.6)), ...us.map((b, i) => ({ b, start: 3.4 + i * 1.4, dauer: 1.1, von: [-240, 0, 0] }))],
      weg: us.map((u, i) => ({ b: kappe(u), start: 1.9 + i * 0.6 })),
      fahnen: [{ an: o(wtU[0]), text: 'Warm und Kalt', chip: nr(wtU[0]), dx: -70, dy: 110, ab: 4.6 }, { an: o(wcU[0]), text: 'Spülkasten', chip: nr(wcU[0]), dx: 90, dy: -100, ab: 7 }],
    },
    {
      titel: 'Kontrolle', dauer: 6.5, schnitt: S, kamera: bad, schnur: [meter],
      text: 'Beide Marken liegen auf dem Meterriss, beide Rahmen sind bündig mit den Ständern. Das Prüfprotokoll ist unterschrieben. Alles mit Maßband fotografieren, denn gleich wird die Wand geschlossen.',
    },
  ]
}

/* ── VO.03 Beplanken ── */
function beplanken(a) {
  const { vorn, xB, y0, y1, boden, o, lage1, lage2 } = a, nr = (b) => b.buchstabe, ym = (y0 + y1) / 2, unten = o(lage1[0])[2], br = (b) => a.koerper(b).kontur[1][0], hoch = a.koerper(lage1[0]).kontur[2][1]
  const bad = { pos: [xB - 3000, ym + 750, 1900], ziel: [xB - 60, ym - 60, 700] }, oben = { pos: [vorn - 1300, ym + 900, 2500], ziel: [vorn + 60, ym - 150, 1330] }
  const setzen = (l, start) => l.map((b, i) => ({ b, start: start + i * 1.8, dauer: 1.5, von: [-650, 0, 0] }))
  const stoesse = (l) => l.slice(1).map((b) => o(b)[1]), breiten = (l) => l.map((b) => cm(br(b))).join(' / '), xv = o(lage2[0])[0]
  const loecher = lage1.flatMap((b) => a.koerper(b).loecher.map(([u, v, d]) => ({ d, p: [vorn - 3, o(b)[1] + u, o(b)[2] + v] }))), feld = lage1.flatMap((b) => (a.koerper(b).fenster || []).map(([u0, v0, u1, v1]) => [[u0, v0], [u1, v0], [u1, v1], [u0, v1]].map(([u, v]) => [vorn - 3, o(b)[1] + u, o(b)[2] + v])))
  return [
    {
      titel: 'Erst die Unterschrift, dann schließen', dauer: 7, schnitt: S, kamera: bad,
      text: 'Was hier verschwindet, seht ihr nicht wieder. Schließt die Vorwand erst, wenn das Prüfprotokoll vom Fachbetrieb unterschrieben ist und ihr alle Fotos habt.',
      fahnen: [{ an: [vorn, ym, 1350], text: 'wird jetzt geschlossen', dx: 0, dy: -80 }],
    },
    {
      titel: 'Platten und Löcher vorbereiten', dauer: 8, schnitt: S, kamera: bad,
      text: `Drei grüne Platten 125 × 260 cm auf ${cm(hoch)} cm Höhe halbieren. Dann die Löcher anzeichnen: überall, wo Rohre und Bolzen aus der Wand schauen, dazu das Feld für die Spültaste. Alle Maße stehen im Lochbild im Reiter „Maße“.`,
      schnur: [...loecher.flatMap((q, i) => kreis(q.p, [0, 1, 0], [0, 0, 1], q.d, 0.8 + i * 0.25)), ...feld.flatMap((f) => f.map((p, i) => strich(p, f[(i + 1) % 4], 3.4)))],
      fahnen: [{ an: feld[0][2], text: 'Spültaste', dx: 40, dy: -90, ab: 3.4 }],
    },
    {
      titel: 'Erste Lage', dauer: 9, schnitt: S, kamera: bad,
      text: `Platten auf Klötze stellen, ${a.ueber(unten)} cm über der Rohplatte. Von der Querwand aus ${breiten(lage1)} cm breit. Jeder Stoß sitzt auf der Mitte eines Ständers.`,
      bewegungen: setzen(lage1, 0.8),
      masse: [{ a: [vorn - 15, y0 + 60, boden], b: [vorn - 15, y0 + 60, unten], text: `${a.ueber(unten)} cm`, dx: 54, ab: 2.4 }],
      fahnen: [{ an: [vorn - 13, stoesse(lage1)[0], 1000], text: 'Stoß auf dem Ständer', dx: 50, dy: -120, ab: 4.4 }],
    },
    {
      titel: 'Erste Lage anschrauben', dauer: 7, schnitt: S, kamera: bad,
      text: `Schnellbauschrauben 3,9 × 35 (${nr(a.gk1[0])}), je Ständer drei: unten, Mitte, oben. Der Kopf sitzt knapp unter dem Karton, ohne ihn zu zerreißen. Am Stoß bekommt jede Platte ihre eigene Reihe.`,
      bewegungen: drehen(a, a.gk1, 0.8, 4.8, 70),
    },
    {
      titel: 'Zweite Lage, Stöße versetzt', dauer: 9.5, schnitt: S, kamera: bad,
      text: `Die zweite Lage hat die gleichen Löcher, aber andere Breiten: ${breiten(lage2)} cm. So liegt kein Stoß über dem anderen. Bei diesem Ständerabstand wäre eine Lage für Fliesen zu weich.`,
      bewegungen: setzen(lage2, 0.8),
      schnur: stoesse(lage1).map((y) => strich([xv - 3, y, unten], [xv - 3, y, unten + hoch], 6)),
      fahnen: [{ an: [xv - 3, stoesse(lage1)[0], 1150], text: 'hier liegt der Stoß darunter', dx: 60, dy: -130, ab: 6 }, { an: [xv, stoesse(lage2)[0], 1000], text: 'neuer Stoß', dx: 90, dy: 60, ab: 6 }],
    },
    {
      titel: 'Zweite Lage anschrauben', dauer: 7, schnitt: S, kamera: bad,
      text: `Jetzt die längeren Schrauben 3,9 × 45 (${nr(a.gk2[0])}), je Ständer sieben, etwa alle 20 cm. Sie gehen durch beide Lagen ins Holz.`,
      bewegungen: drehen(a, a.gk2, 0.6, 5, 70),
    },
    {
      titel: 'Ablage oben', dauer: 11, schnitt: S, kamera: oben,
      text: `Aus den Resten Streifen von ${cm(a.koerper(a.sims1[0]).kontur[2][1])} cm schneiden und in zwei Lagen oben auflegen, die Stöße auf den kurzen Riegeln und versetzt. Untere Lage mit 3,9 × 35, obere mit 3,9 × 45 verschrauben.`,
      bewegungen: [...a.sims1.map((b, i) => ({ b, start: 0.6 + i * 0.8, dauer: 0.9, von: [0, 0, 260] })), ...drehen(a, a.gkSims.filter((b) => o(b)[2] === o(a.sims1[0])[2]), 3, 2, 70), ...a.sims2.map((b, i) => ({ b, start: 5.4 + i * 0.8, dauer: 0.9, von: [0, 0, 260] })), ...drehen(a, a.gkSims.filter((b) => o(b)[2] === o(a.sims2[0])[2]), 7.8, 2, 70)],
    },
    {
      titel: 'Kontrolle', dauer: 7, schnitt: S, kamera: bad,
      text: 'Alle Anschlüsse schauen mittig aus ihren Löchern, keine Platte wackelt, kein Schraubenkopf steht vor. Unten bleibt der Spalt zur Rohplatte frei. Fugen und Köpfe spachtelt ihr später mit den anderen Wänden.',
      fahnen: [{ an: [xv, o(a.wc)[1], a.wc && o(a.T('ABF05'))[2]], text: 'WC', dx: 80, dy: 70 }, { an: [xv, o(a.wt)[1], a.ff + 520], text: 'Waschtisch', dx: -90, dy: 60 }],
    },
  ]
}

/** Drehbuch zu einem Schritt der Module DU und VO */
export function vorwandRegie(step, exp, a0) {
  const a = vorwand(exp, a0), f = { 'DU.01': duschrohr, 'VO.01': gestell, 'VO.02': elemente, 'VO.03': beplanken }[step.id]
  if (!a || !f) return null
  const kapitel = f(a), frueher = exp.bauteile.filter((b) => /^(TW|AB|DU|VO)$/.test(b.modul) && b.schritt !== step.id)
  for (const q of kapitel) q.farbig = frueher
  return { kapitel, loecher: [] }
}
