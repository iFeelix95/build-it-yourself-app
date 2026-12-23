/**
 * Drehbücher der Dachhaut (DH.01 bis DH.14). Beide Dachseiten aus denselben Bauteilen, Nord gespiegelt.
 * D(teile, haus) liefert Punkte auf der Dachfläche: P(t, o) = t mm vom Sparrenfuß aufwärts, o mm über der Sparrenoberkante.
 */
import { cm } from './stepPlan.js'
import { dach, mitte, nachX, quaderMitte } from './regieHilfe.js'

const reihe = (n, ab = 0) => Array.from({ length: Math.max(0, n - ab) }, (_, i) => i + ab)
const zahl = (n) => n.toLocaleString('de-DE')

/** Ein Verbinder-Satz (12 Schrauben je Brett o. ä.) aus einer Richtung */
const satz = (b, nr, start, dauer, von) => ({ b, ...(nr == null ? {} : { teil: nr }), start, dauer, ...(von ? { von } : {}) })
const zylAb = (b) => b.teile.zyl

/* ── DH.02 Stirnbretter ── */
function stirnbrett(step, teile, h, alle) {
  const d = dach(h, alle), br = (S) => nachX(S.von(teile.filter((b) => b.rolle === 'STB'))), sb = (S) => nachX(S.von(teile.filter((b) => b.rolle === 'SBS')))
  const S = d.sued, N = d.nord, bs = br(S), ss = sb(S), bn = br(N), sn = sb(N)
  if (bs.length !== 3 || ss.length !== 3 || bn.length !== 3) return null
  const p = bs[0].b.profil.punkte, ya = Math.min(...p.map((q) => q[0])), zo = Math.max(...p.map((q) => q[1])), zu = Math.min(...p.map((q) => q[1])), z = zylAb(ss[0].b)
  const x1 = z[0][0], x2 = z[2][0], stoss = bs[0].b.profil.bis, ue = d.xs[0] - 40 - bs[0].b.profil.von, von = [0, -500, 0]
  return { kapitel: [
    { titel: 'Überblick', dauer: 4.5, kamera: S.weit, text: 'An beide Traufen kommt vorn vor die Sparrenfüße ein Stirnbrett (AX), 20 cm hoch. Daran hängt später die Dachrinne.',
      fahnen: [{ an: [h.x0 + 5000, ya, zo], text: 'Traufe Süd: 3 Bretter', dx: 20, dy: 110 }] },
    { titel: 'Schnur für die Oberkante spannen', dauer: 6, ohne: S.ohne, kamera: { pos: [h.x0 - 700, h.y0 - 2400, 3500], ziel: [h.x0 + 700, h.y0 - 500, 2840] },
      text: `Das Brett steht ${cm(zo - d.fuss[1])} cm höher als die vordere Sparrenkante, denn so hoch liegt später die Holzfaserplatte. Schnur auf dieser Höhe vom ersten zum letzten Sparren.`,
      schnur: { a: [d.xs[0] - 40, ya - 6, zo], b: [d.xs[19] + 40, ya - 6, zo], ab: 0.6 },
      masse: [{ a: [d.xs[1], ya - 6, d.fuss[1]], b: [d.xs[1], ya - 6, zo], text: `${cm(zo - d.fuss[1])} cm`, dx: 40, ab: 1.2 }],
      fahnen: [{ an: [d.xs[2], ya - 6, zo], text: 'Schnur = Oberkante Brett', dx: 60, dy: -90, ab: 1.4 }] },
    { titel: 'Erstes Brett anhalten', dauer: 6, kamera: { pos: [h.x0 - 500, h.y0 - 4200, 3700], ziel: [h.x0 + 1700, h.y0 - 400, 2850] }, ohne: S.ohne,
      text: `Vom Gerüst aus zu zweit an die Schnur halten. Das Brett steht am Giebel ${cm(ue)} cm über den Sparren hinaus und endet genau auf der Mitte eines Sparrens.`,
      bewegungen: [satz(bs[0].b, null, 0.6, 1.8, von)], personen: [S.stand(1, h.x0 + 600), S.stand(2, h.x0 + 3000)],
      masse: [{ a: [bs[0].b.profil.von, ya, zo], b: [d.xs[0] - 40, ya, zo], text: `${cm(ue)} cm`, dy: -22, ab: 2.6 }],
      fahnen: [{ an: [stoss, ya, zu + 100], text: 'Ende auf Sparrenmitte', chip: 'AX', dx: 40, dy: 100, ab: 2.6 }] },
    { titel: '2 Schrauben je Sparren', dauer: 7.5, glas: [bs[0].b, ...alle.filter((b) => b.rolle === 'SP' && mitte(b)[1] < d.mid && mitte(b)[0] < x2 + 50)], ohne: S.ohne,
      kamera: { pos: [x1 - 330, ya - 620, 3040], ziel: [x1 + 60, ya + 30, 2755] },
      text: 'Holzbauschrauben 5 × 80 (BK), mittig auf dem Sparren: die obere 4 cm, die untere 13 cm unter der Sparrenoberkante.',
      bewegungen: [satz(ss[0].b, 0, 0.8, 1.8, [0, -130, 0]), satz(ss[0].b, 1, 3, 1.8, [0, -130, 0]), satz(ss[0].b, [2, 3], 5.4, 0.8, [0, -100, 0])],
      masse: [{ a: [x1 - 42, ya - 1, d.fuss[1]], b: [x1 - 42, ya - 1, z[0][2]], text: '4 cm', dx: -38, ab: 0.6 }, { a: [x1 + 42, ya - 1, d.fuss[1]], b: [x1 + 42, ya - 1, z[1][2]], text: '13 cm', dx: 42, ab: 2.8 }],
      fahnen: [{ an: z[0].slice(0, 3), text: 'Holzbauschraube 5 × 80', chip: 'BK', dx: -110, dy: -110, ab: 2 }] },
    { titel: 'Traufe Süd fertig machen', dauer: 6.5, kamera: S.traufe, ohne: S.ohne,
      text: 'Brett 2 und 3 stumpf anstoßen, immer mitten auf einem Sparren. Am Stoß bekommt jedes Brettende eigene Schrauben.',
      bewegungen: [satz(ss[0].b, reihe(zylAb(ss[0].b).length, 4), 0.2, 0.7), ...[1, 2].flatMap((i) => [satz(bs[i].b, null, 0.6 + (i - 1) * 2.4, 1, von), satz(ss[i].b, null, 1.8 + (i - 1) * 2.4, 0.7)])],
      fahnen: bs.map((q, i) => ({ an: [q.m[0], ya, zu + 100], text: `Brett ${i + 1}: ${cm(q.b.laenge)} cm`, dx: 0, dy: 80, ab: i ? 1.6 + (i - 1) * 2.4 : 0 })) },
    { titel: 'Traufe Nord genauso', dauer: 5.5, kamera: N.traufe, ohne: N.ohne, text: 'Auf der anderen Hausseite dieselben drei Bretter an der Schnur entlang.',
      bewegungen: bn.flatMap((q, i) => [satz(q.b, null, 0.4 + i * 1.4, 0.8, [0, 500, 0]), satz(sn[i].b, null, 1.3 + i * 1.4, 0.5)]) },
    { titel: 'Kontrolle', dauer: 4.5, kamera: S.traufe, ohne: S.ohne, text: 'Von der Hausecke aus an der Oberkante entlang schauen: Sie ist über die ganze Länge gerade. Kein Schraubenkopf steht vor.' },
  ] }
}

/* ── DH.03 Windrispenbänder, danach Montagelatten weg ── */
function windrispen(step, teile, h, alle) {
  const d = dach(h, alle), S = d.sued, N = d.nord, b = S.von(teile).map((q) => ({ b: q, m: mitte(q) })).sort((p, q) => p.m[0] - q.m[0]), nb = nachX(N.von(teile))
  if (b.length !== 2 || nb.length !== 2) return null
  const w = b[0].b, z = w.teile.zyl, q = w.teile.quader[0], ende = [0, 1, 2].map((i) => q[i] + q[3 + i] * q[12] + q[6 + i] * q[13] / 2), an = [0, 1, 2].map((i) => q[i] + q[6 + i] * q[13] / 2)
  const n1 = z[2], mlt = alle.filter((x) => x.rolle === 'MLT'), glas = alle.filter((x) => x.rolle === 'SP')
  const einer = (x, t) => [satz(x, 'blech', t, 1, S.hoch(300)), satz(x, reihe(x.teile.zyl.length), t + 1.1, 0.7)]
  return { kapitel: [
    { titel: 'Überblick', dauer: 5, kamera: S.weit, text: 'Auf jede Dachseite kommen zwei schräge Stahlbänder (BB). Sie halten das Dach gegen Wind in Längsrichtung und ersetzen die Montagelatten.',
      fahnen: [{ an: an, text: 'Band 1: von der Ecke West', dx: -40, dy: 120 }, { an: S.P(h.x1 - 200, 900, 0), text: 'Band 2: von der Ecke Ost', dx: 30, dy: 110 }] },
    { titel: 'Band schräg auflegen', dauer: 6.5, kamera: { pos: [h.x0 - 1500, h.y0 - 4300, 6600], ziel: [h.x0 + 2300, h.y0 + 1700, 3900] },
      text: `Unten auf dem Giebelsparren über der Wand anfangen und schräg nach oben ziehen, bis kurz unter den First: ${cm(ende[0] - an[0])} cm in Hausrichtung. Mit dem Bandspanner straff ziehen.`,
      bewegungen: [satz(w, 'blech', 0.6, 2, S.hoch(350))],
      fahnen: [{ an, text: 'unten: Giebelsparren', chip: 'BB', dx: -60, dy: 100, ab: 2.8 }, { an: ende, text: 'oben: kurz unter dem First', dx: 50, dy: -90, ab: 2.8 }],
      masse: [{ a: [an[0], ende[1], ende[2]], b: ende, text: `${cm(ende[0] - an[0])} cm`, dy: -22, ab: 3.2 }] },
    { titel: 'Auf jedem Sparren 2 Kammnägel', dauer: 7, kamera: { pos: [n1[0] - 420, n1[1] - 420, n1[2] + 480], ziel: [n1[0], n1[1] + 20, n1[2]] },
      text: 'Kammnägel 4 × 40 durch zwei Löcher im Band in die Sparrenmitte schlagen. Nie zwischen den Sparren nageln, das Band liegt dort frei.',
      bewegungen: [satz(w, 2, 0.8, 1.6, S.hoch(80)), satz(w, 3, 2.8, 1.6, S.hoch(80)), satz(w, [0, 1], 5, 0.6, S.hoch(60))],
      fahnen: [{ an: n1.slice(0, 3), text: 'Kammnagel 4 × 40', dx: 130, dy: -90, ab: 2 }, { an: S.P(d.xs[1] - 15, d.sued.T(n1)[0] - 170, 0), text: 'Sparren', chip: 'BE', dx: 90, dy: 80 }] },
    { titel: 'Band 1 fertig nageln, dann Band 2', dauer: 6, kamera: S.weit, text: `Von unten nach oben, ${z.length} Nägel je Band. Das zweite Band kommt spiegelbildlich vom Giebel Ost.`,
      bewegungen: [satz(w, reihe(z.length, 4), 0.4, 1), ...einer(b[1].b, 2.2)] },
    { titel: 'Dachseite Nord genauso', dauer: 5.5, kamera: N.weit, text: 'Auch hier ein Band vom Giebel West und eins vom Giebel Ost.',
      bewegungen: nb.flatMap((x, i) => [satz(x.b, 'blech', 0.4 + i * 2, 0.9, N.hoch(300)), satz(x.b, reihe(x.b.teile.zyl.length), 1.4 + i * 2, 0.7)]) },
    { titel: 'Jetzt kommen die Montagelatten weg', dauer: 7, kamera: S.weit, glas,
      text: 'Erst wenn alle 4 Bänder fest sind: die 4 Montagelatten innen und die 2 Streben an den Giebeln abnehmen. Die Bänder übernehmen ihre Aufgabe.',
      weg: mlt.map((x, i) => ({ b: x, start: 2.4 + i * 0.6 })),
      fahnen: mlt.slice(0, 3).map((x, i) => ({ an: mitte(x), text: 'abnehmen', chip: 'AZ', dx: 0, dy: i % 2 ? -100 : 110 })) },
    { titel: 'Kontrolle', dauer: 4.5, kamera: S.weit, text: 'Alle 4 Bänder sind straff und auf jedem Sparren mit 2 Nägeln fest. Der Dachraum ist wieder frei.' },
  ] }
}

/* ── DH.04/05 Unterdeckplatten ── */
function unterdeck(step, teile, h, alle) {
  const d = dach(h, alle), S = mitte(teile[0])[1] > d.mid ? d.nord : d.sued, o = 19
  const pl = teile.filter((b) => b.rolle === 'UDP').map((b) => ({ b, m: mitte(b), x0: b.profil.von, x1: b.profil.bis, t: S.T(mitte(b))[0], t0: Math.min(...b.profil.punkte.map((p) => S.T([0, ...p])[0])), t1: Math.max(...b.profil.punkte.map((p) => S.T([0, ...p])[0])) })).sort((a, c) => a.t - c.t || a.x0 - c.x0)
  const kl = teile.filter((b) => b.rolle === 'UDK'), klammer = (p) => kl.find((b) => { const m = mitte(b); const t = S.T(m)[0]; return m[0] > p.x0 && m[0] < p.x1 && t > p.t0 && t < p.t1 - 11 })
  const ring = teile.filter((b) => b.rolle === 'DUA'), R = []
  for (const p of pl) { const r = R[R.length - 1]; if (r && Math.abs(r[0].t - p.t) < 60) r.push(p); else R.push([p]) }
  if (R.length < 4 || !pl.every(klammer)) return null
  const p1 = R[0][0], q1 = R[1][0], n = pl.length, letzte = R[R.length - 1], K = klammer(p1), kq = K.teile.quader, kt = S.T(quaderMitte(kq[1]))[0]
  const oben = R[0][0].t1 - 11, rest = pl.filter((p) => !R[0].includes(p) && p !== q1), takt = 0.32
  const nr = (p) => ({ an: S.P((p.x0 + p.x1) / 2, p.t, 22), text: String(pl.indexOf(p) + 1), dx: 0, dy: 0 })
  const nahX = quaderMitte(kq[1])[0], kante = S.P(q1.x0, q1.t0 + 5, 11)
  const gegen = alle.filter((b) => b.rolle === 'UDP' && b.schritt !== step.id)
  const fk = Math.max(...letzte.map((p) => p.t1)), luft = Math.abs(S.P(0, fk, 0)[1] - d.mid)
  return { kapitel: [
    { titel: 'Überblick', dauer: 5, kamera: S.weit, text: `${n} Holzfaserplatten (BD) in ${R.length} Reihen von der Traufe zum First. Sie machen das Dach dicht gegen Regen, bis die Dachsteine liegen.`,
      fahnen: [{ an: S.P(p1.x0 + 200, 100, 22), text: 'Start: Ecke West an der Traufe', dx: S.nord ? 40 : -40, dy: 110 }, { an: S.P(h.x0 + 5600, d.L - 200, 22), text: `Reihe ${R.length} am First`, dx: 20, dy: -90 }] },
    { titel: 'Erste Platte an die Traufe legen', dauer: 6.5, ohne: S.ohne, kamera: { pos: [h.x0 - 1100, S.Y(h.y0 - 3300), 4700], ziel: [h.x0 + 1200, S.Y(h.y0 - 300), 2950] },
      text: 'Vom Gerüst aus: Unterkante bündig mit der Vorderkante der Sparren, dicht hinter dem Stirnbrett. Am Giebel bleibt 1 cm Sparren frei. Die Feder zeigt nach oben.',
      bewegungen: [satz(p1.b, null, 0.6, 2, [0, -S.v * 700, 500])], personen: [S.stand(1, h.x0 + 3100)],
      fahnen: [{ an: S.P(p1.x0 + 900, p1.t1 - 4, o), text: 'Feder zeigt zum First', dx: 40, dy: -100, ab: 2.8 }, { an: S.P(p1.x0 + 1400, p1.t0, 22), text: 'bündig mit dem Stirnbrett', chip: 'BD', dx: 70, dy: 100, ab: 2.8 }] },
    { titel: 'Mit Klammern halten', dauer: 7, ohne: S.ohne, kamera: { pos: [nahX - 380, S.P(0, kt - 620, 0)[1], S.P(0, kt, 0)[2] + 520], ziel: S.P(nahX + 20, kt - 20, 20) },
      text: `Auf jedem Sparren eine Breitrückenklammer 50 mm (BH), ${cm(oben - kt)} cm unter der oberen Kante. Sie hält nur, bis die Konterlatten daraufgeschraubt sind.`,
      bewegungen: [satz(K, 1, 0.8, 1.4, S.hoch(120)), satz(K, [0, ...reihe(kq.length, 2)], 3.2, 0.8, S.hoch(80))],
      masse: [{ a: S.P(nahX + 24, kt, 23), b: S.P(nahX + 24, oben, 23), text: `${cm(oben - kt)} cm`, dx: 44, ab: 2.2 }],
      fahnen: [{ an: S.P(nahX, kt, 23), text: 'Klammer 50 mm, quer', chip: 'BH', dx: -130, dy: 60, ab: 2.2 }] },
    { titel: 'Reihe 1: 5 ganze Platten', dauer: 6, kamera: S.weit, text: 'Platte an Platte bis zum Giebel Ost. Stöße dürfen zwischen den Sparren liegen, denn Nut und Feder laufen an allen vier Kanten herum.',
      bewegungen: R[0].slice(1).flatMap((p, i) => [satz(p.b, null, 0.3 + i * 1.2, 0.7, [0, -S.v * 600, 400]), satz(klammer(p), null, 1.05 + i * 1.2, 0.3)]),
      fahnen: R[0].map((p, i) => ({ ...nr(p), ab: i ? i * 1.2 - 0.1 : 0 })), personen: [S.stand(1, R[0][3].x0 + 600)] },
    { titel: 'Reihe 2: Nut auf die Feder', dauer: 6.5, grau: [p1.b], ohne: [...S.ohne, 'West'], kamera: { pos: [q1.x0 - 230, kante[1] - S.v * 40, kante[2] + 70], ziel: [q1.x0 + 10, kante[1] + S.v * 6, kante[2] - 4] },
      text: 'Die neue Platte von oben auf die Feder schieben. Schlagholz an die obere Kante legen und mit dem Hammer nachtreiben, bis die Fuge zu ist.',
      bewegungen: [satz(q1.b, null, 0.6, 3.4, [0, S.v * 60 * d.c, 60 * d.s])],
      fahnen: [{ an: [q1.x0, kante[1], kante[2]], text: 'Feder steckt in der Nut', dx: 120, dy: 90, ab: 4.1 }, { an: S.P(q1.x0, q1.t0 + 4, 22), text: 'oben keine Fuge', dx: -110, dy: -80, ab: 4.1 }] },
    { titel: 'Mit einer halben Platte beginnen', dauer: 6, kamera: { pos: [h.x0 - 300, S.Y(h.y0 - 3600), 6200], ziel: [h.x0 + 1700, S.Y(h.y0 + 100), 3250] },
      text: `Reihe 2 startet mit der halben Platte (${cm(q1.x1 - q1.x0)} cm), die andere Hälfte kommt ans Reihenende. So liegen die Stöße versetzt und nichts bleibt übrig.`,
      bewegungen: [satz(klammer(q1), null, 0.4, 0.5)], fahnen: [nr(p1), nr(q1)],
      masse: [{ a: S.P(q1.x1, q1.t0 + 15, 23), b: S.P(p1.x1, q1.t0 + 15, 23), text: `${cm(p1.x1 - q1.x1)} cm Versatz`, dy: -22, ab: 1 }] },
    { titel: `Reihe 2 bis ${R.length}`, dauer: 0.4 + rest.length * takt + 1.2, kamera: S.weit, leitern: [S.leiter(h.x0 + 7600, 22)],
      text: 'Ab Reihe 2 arbeitet ihr von der Auflegeleiter, die am First eingehängt ist. Tretet nie zwischen den Sparren auf die Platten. Von unten anreichen.',
      bewegungen: rest.flatMap((p, i) => [satz(p.b, null, 0.3 + i * takt, 0.45, S.hoch(350)), satz(klammer(p), null, 0.75 + i * takt, 0.25)]),
      fahnen: R.map((r, k) => ({ an: S.P(r[0].x0, r[0].t, 22), text: `Reihe ${k + 1}`, dx: S.nord ? 50 : -50, dy: 0, ab: k < 2 ? 0 : 0.6 + rest.indexOf(r[0]) * takt })),
      personen: [S.auf(1, h.x0 + 7600, 2300, 60)] },
    ...ring.map((b) => { const m = mitte(b), p = S.T(m)[0]; return { titel: 'Loch für die Entlüftung', dauer: 7.5, ohne: S.ohne, kamera: { pos: [m[0] - 900, S.P(0, p - 1100, 0)[1], m[2] + 900], ziel: m },
      text: `Lochmitte ${cm(p)} cm über der Traufkante und ${cm(m[0] - h.x0)} cm ab der Hausecke West. Mit der Schablone aus dem Bausatz anzeichnen, mit der Stichsäge ausschneiden. Anschlussring (${b.buchstabe}) eindrehen und mit Klebeband verschließen, bis die Dachsteine liegen.`,
      bewegungen: [satz(b, null, 1.6, 1.6, S.hoch(220))],
fahnen: [{ an: S.P(m[0], p, 34), text: 'Anschlussring', chip: b.buchstabe, dx: 110, dy: 70, ab: 3.4 }] } }),
    { titel: 'Am First bleibt ein Spalt', dauer: 6, kamera: { pos: [h.x0 - 1100, d.mid - S.v * 900, d.first + 520], ziel: [h.x0 + 200, d.mid, d.first - 60] }, ohne: ['West'],
      text: `Die letzte Reihe auf Breite schneiden: ${cm(fk - letzte[0].t0)} cm. Oben bleiben auf jeder Seite ${Math.round(luft / 10)} cm bis zur Firstmitte offen, dort zieht später die warme Luft ab.`,
      masse: [{ a: S.P(p1.x0, fk, 22), b: [p1.x0, d.mid, S.P(0, fk, 22)[2]], text: `${Math.round(luft / 10)} cm`, dy: -24, ab: 0.6 }],
      fahnen: [{ an: [d.xs[0], d.mid, d.first], text: 'Firstmitte', dx: 60, dy: -90 }] },
    { titel: 'Kontrolle', dauer: 4.5, kamera: S.weit, text: gegen.length && S.nord ? 'Beide Dachseiten sind geschlossen, alle Fugen dicht. Die Platten halten Regen nur einige Wochen aus: zügig mit Rinne und Latten weitermachen.' : `Dachseite ${S.name} ist geschlossen, alle Fugen sind dicht. Weiter geht es mit der Dachseite Nord, dort läuft alles gleich.` },
  ] }
}

/* ── DH.06 Rinne ── */
function rinne(step, teile, h, alle) {
  const d = dach(h, alle), seite = (S) => {
    const b = (r) => S.von(teile.filter((x) => x.rolle === r))[0]
    const t = { S, RHT: b('RHT'), RIN: b('RIN'), RVB: b('RVB'), REN: b('REN'), RST: b('RST') }, o = (x) => x.familie.orte
    t.tief = o(t.RST)[0]; t.ht = o(t.RHT).map((q, i) => ({ i, p: q.slice(1, 4) })).sort((a, c) => c.p[2] - a.p[2]) // hoch → tief
    const naeher = (l) => l.map((q, i) => ({ i, p: q.slice(1, 4) })).sort((a, c) => Math.abs(a.p[0] - t.tief[1]) - Math.abs(c.p[0] - t.tief[1]))
    const rl = o(t.RIN), ri = rl.map((q, i) => ({ i, x: q[1] + q[7] * 1500 })).sort((a, c) => Math.abs(a.x - t.tief[1]) - Math.abs(c.x - t.tief[1]))
    return { ...t, ri, rv: naeher(o(t.RVB)), re: naeher(o(t.REN)) }
  }
  const A = seite(d.sued), B = seite(d.nord)
  if (![A, B].every((q) => q.RHT && q.RIN && q.RVB && q.REN && q.RST && q.ri.length === 4)) return null
  const S = d.sued, hoch = A.ht[0], tief = A.ht[A.ht.length - 1], len = Math.abs(tief.p[0] - hoch.p[0]), fall = hoch.p[2] - tief.p[2]
  const zs = Math.max(...alle.filter((b) => b.rolle === 'STB').slice(0, 1).flatMap((b) => b.profil.punkte.map((p) => p[1]))), ys = hoch.p[1]
  const st = A.tief.slice(1, 4), v = st[0] > d.xs[10] ? 1 : -1, ende = A.re[0].p, stoss = A.rv[A.rv.length - 1].p, vorn = [0, -500, 120]
  const l = (x) => ({ pos: [x, S.Y(h.y0 - 4300), 3900], ziel: [x + 400, h.y0 - 500, 2800] })
  return { kapitel: [
    { titel: 'Überblick', dauer: 5.5, kamera: S.weit, text: 'An beide Traufen kommt eine Dachrinne. Das Wasser läuft auf der Südseite nach Osten, auf der Nordseite nach Westen, dort sitzt je ein Ablauf.',
      fahnen: [{ an: hoch.p, text: 'hohes Ende', dx: -40, dy: 100 }, { an: st, text: 'tiefes Ende: Ablauf', chip: 'BX', dx: 20, dy: 100 }] },
    { titel: 'Ersten Halter ans hohe Ende', dauer: 7, ohne: ['Süd', 'West'], kamera: { pos: [hoch.p[0] - 520, ys - 620, hoch.p[2] + 330], ziel: [hoch.p[0] + 60, ys + 30, hoch.p[2] - 40] },
      text: `Rinnenhalter (BZ) mit 2 Schrauben 5 × 40 ans Stirnbrett. Die Mitte der Rinne liegt hier ${cm(zs - hoch.p[2])} cm unter der Oberkante des Bretts.`,
      bewegungen: [satz(A.RHT, hoch.i, 0.8, 2, [0, -300, 0])],
      masse: [{ a: [hoch.p[0] + 40, ys + 68, hoch.p[2]], b: [hoch.p[0] + 40, ys + 68, zs], text: `${cm(zs - hoch.p[2])} cm`, dx: 46, ab: 3 }],
      fahnen: [{ an: [hoch.p[0], ys - 40, hoch.p[2] - 48], text: 'Halter NW 125', chip: 'BZ', dx: -90, dy: 90, ab: 3 }, { an: [hoch.p[0], ys + 66, hoch.p[2] - 45], text: '2 Schrauben 5 × 40', dx: 130, dy: 70, ab: 3 }] },
    { titel: 'Letzten Halter tiefer setzen', dauer: 6, kamera: S.traufe, ohne: S.ohne,
      text: `2 mm Gefälle je Meter: Auf ${zahl(Math.round(len / 100) / 10)} m sitzt der letzte Halter ${cm(fall)} cm tiefer als der erste. Mit Wasserwaage oder Schlauchwaage anzeichnen.`,
      bewegungen: [satz(A.RHT, tief.i, 0.6, 1.2, [0, -300, 0])],
      schnur: { a: [hoch.p[0], ys - 64, hoch.p[2]], b: [tief.p[0], ys - 64, tief.p[2]], ab: 2 },
      masse: [{ a: [hoch.p[0], ys - 64, hoch.p[2] - 60], b: [tief.p[0], ys - 64, tief.p[2] - 60], text: `${zahl(Math.round(len / 100) / 10)} m, Gefälle ${cm(fall)} cm`, dy: 24, ab: 2.4 }] },
    { titel: 'Alle anderen Halter an die Schnur', dauer: 6.5, ohne: S.ohne, kamera: S.traufe,
      text: `Schnur zwischen beiden Haltern spannen. An die Sparrenköpfe kommt alle 62,5 cm ein Halter, die Vorderkante genau an der Schnur. Zusammen ${A.ht.length} Stück.`,
      schnur: { a: [hoch.p[0], ys - 64, hoch.p[2]], b: [tief.p[0], ys - 64, tief.p[2]] },
      bewegungen: A.ht.slice(1, -1).map((q, k) => satz(A.RHT, q.i, 0.4 + k * 0.24, 0.5, [0, -250, 0])),
      masse: [2, 3, 4].map((i) => ({ a: [A.ht[i].p[0], ys - 64, A.ht[i].p[2] + 4], b: [A.ht[i + 1].p[0], ys - 64, A.ht[i + 1].p[2] + 4], text: `${cm(Math.abs(A.ht[i + 1].p[0] - A.ht[i].p[0]))} cm`, dy: 26, ab: 1.6 + i * 0.3 })) },
    { titel: 'Ablauf in das erste Rinnenstück', dauer: 8, ohne: [...S.ohne, v > 0 ? 'Ost' : 'West'], kamera: { pos: [st[0] + v * 900, ys - 1250, st[2] + 120], ziel: [st[0] - v * 120, ys, st[2] - 60] },
      text: `Am Boden vorbereiten: ${cm(Math.abs(ende[0] - st[0]))} cm vor dem Rinnenende ein Loch ausschneiden und den Ablaufstutzen (BX) von unten einklipsen. Dann das Stück einhängen.`,
      bewegungen: [satz(A.RIN, A.ri[0].i, 0.6, 1.8, vorn), satz(A.RST, 0, 0.6, 1.8, vorn)],
      masse: [{ a: [st[0], ys - 66, st[2] + 6], b: [ende[0], ys - 66, st[2] + 6], text: `${cm(Math.abs(ende[0] - st[0]))} cm`, dy: -24, ab: 3 }],
      fahnen: [{ an: [st[0], ys - 40, st[2] - 130], text: 'Ablaufstutzen DN 100', chip: 'BX', dx: -140, dy: 40, ab: 3 }, { an: [st[0] - v * 500, ys - 62, st[2]], text: 'Rinne NW 125', chip: 'BU', dx: -60, dy: -90, ab: 3 }] },
    { titel: 'Rinnenstücke verbinden', dauer: 7.5, ohne: S.ohne, kamera: { pos: [A.rv[0].p[0] - 650, ys - 950, A.rv[0].p[2] + 480], ziel: [A.rv[0].p[0], ys, A.rv[0].p[2] - 40] },
      text: 'Das nächste Stück mit etwa 5 mm Luft dagegen legen, damit sich das Blech bei Hitze dehnen kann. Verbinder (BV) mit Dichtung von unten andrücken und einklicken.',
      bewegungen: [satz(A.RIN, A.ri[1].i, 0.4, 1.4, vorn), satz(A.RVB, A.rv[0].i, 2.6, 1.6, [0, -60, -260])],
      fahnen: [{ an: [A.rv[0].p[0], ys - 60, A.rv[0].p[2] - 20], text: 'Klick-Verbinder mit Dichtung', chip: 'BV', dx: 120, dy: 80, ab: 4.4 }] },
    { titel: 'Rest einhängen, Enden schließen', dauer: 7, kamera: S.weit,
      text: 'Bis zum hohen Ende weiter. Auf beide Enden ein Endstück (BW) stecken. Zum Schluss die Klappen der Halter über den vorderen Wulst biegen.',
      bewegungen: [satz(A.RIN, A.ri[2].i, 0.3, 0.9, vorn), satz(A.RVB, A.rv[1].i, 1.3, 0.5, [0, 0, -250]), satz(A.RIN, A.ri[3].i, 2, 0.9, vorn), satz(A.RVB, A.rv[2].i, 3, 0.5, [0, 0, -250]), ...A.re.map((q, i) => satz(A.REN, q.i, 4 + i * 0.8, 0.6, [(q.p[0] > d.xs[10] ? 1 : -1) * 250, 0, 0]))],
      fahnen: A.re.map((q, i) => ({ an: q.p, text: 'Endstück', chip: 'BW', dx: i ? -60 : 50, dy: 90, ab: 4.6 + i * 0.8 })) },
    { titel: 'Traufe Nord: Ablauf im Westen', dauer: 8, kamera: d.nord.weit, text: 'Auf der Nordseite dieselbe Reihenfolge, nur das Gefälle läuft andersherum: hohes Ende im Osten, Ablauf an der Hausecke Nordwest.',
      bewegungen: [satz(B.RHT, B.ht[0].i, 0.3, 0.4, [0, 300, 0]), satz(B.RHT, B.ht[B.ht.length - 1].i, 0.8, 0.4, [0, 300, 0]), satz(B.RHT, B.ht.slice(1, -1).map((q) => q.i), 1.4, 0.7, [0, 300, 0]),
        satz(B.RST, 0, 2.6, 0.7, [0, 500, 120]), ...B.ri.map((q, i) => satz(B.RIN, q.i, 2.6 + i * 0.9, 0.7, [0, 500, 120])), ...B.rv.map((q, i) => satz(B.RVB, q.i, 4.2 + i * 0.9, 0.35, [0, 0, -250])), ...B.re.map((q, i) => satz(B.REN, q.i, 6.4 + i * 0.5, 0.4, [(q.p[0] > d.xs[10] ? 1 : -1) * 250, 0, 0]))],
      fahnen: [{ an: B.tief.slice(1, 4), text: 'Ablauf Nordwest', chip: 'BX', dx: 40, dy: 100, ab: 3.4 }] },
    { titel: 'Kontrolle', dauer: 5, ohne: S.ohne, kamera: l(tief.p[0] - 3200), text: 'Einen Eimer Wasser am hohen Ende hineingießen: Es läuft vollständig zum Ablauf, nichts steht, kein Stoß tropft. Das Fallrohr kommt beim Schritt Fassade.' },
  ] }
}

/* ── DH.07 Traufblech ── */
function traufblech(step, teile, h, alle) {
  const d = dach(h, alle), S = d.sued, a = S.von(teile)[0], b = d.nord.von(teile)[0], rst = (Q) => Q.von(alle.filter((x) => x.rolle === 'RST'))[0]
  if (!a || !b || !rst(S)) return null
  const ordn = (x, Q) => { const e = rst(Q).familie.orte[0][1]; return x.familie.orte.map((o, i) => ({ i, m: quaderMitte(x.teile.quader[i]), l: x.teile.quader[i][12] })).sort((p, q) => Math.abs(p.m[0] - e) - Math.abs(q.m[0] - e)) }
  const oa = ordn(a, S), ob = ordn(b, d.nord), p1 = oa[0], p2 = oa[1], q = a.teile.quader[p1.i], v = p1.m[0] > p2.m[0] ? 1 : -1
  const xE = p1.m[0] + v * p1.l / 2, xS = p1.m[0] - v * p1.l / 2, lapp = Math.abs(xS - (p2.m[0] + v * p2.l / 2)), stb = Math.min(...alle.filter((x) => x.rolle === 'STB').flatMap((x) => x.profil.punkte.map((k) => k[0]))), tropf = stb - Math.round((stb - (p1.m[1] - q[13] / 2)) / 5) * 5
  const von = S.hoch(300)
  return { kapitel: [
    { titel: 'Überblick', dauer: 4.5, kamera: S.weit, text: 'Ein Blech (BT) leitet das Wasser vom Rand der Holzfaserplatte in die Rinne. Ihr beginnt am tiefen Ende der Rinne, beim Ablauf.',
      fahnen: [{ an: S.P(p1.m[0], 120, 24), text: 'Start: am Ablauf', dx: 20, dy: 100 }] },
    { titel: 'Erstes Blech auflegen', dauer: 7.5, ohne: [...S.ohne, v > 0 ? 'Ost' : 'West'], kamera: { pos: [xE + v * 620, h.y0 - 1150, 3130], ziel: [xE - v * 60, h.y0 - 610, 2850] },
      text: `Oben liegt es auf der Holzfaserplatte, vorn ist es nach unten gekantet. Die Tropfkante steht ${cm(stb - tropf)} cm vor dem Stirnbrett und hängt in der Rinne.`,
      bewegungen: [satz(a, p1.i, 0.8, 2, von)],
      masse: [{ a: [xE, stb, a.familie.orte[p1.i][3] - 8], b: [xE, tropf, a.familie.orte[p1.i][3] - 8], text: `${cm(stb - tropf)} cm`, dy: 30, ab: 3.2 }],
      fahnen: [{ an: [xE - v * 40, tropf, 2815], text: 'Tropfkante hängt in der Rinne', chip: 'BT', dx: -120, dy: -90, ab: 3.2 }, { an: S.P(xE - v * 40, 150, 24), text: 'liegt auf der Holzfaserplatte', dx: 90, dy: -90, ab: 3.2 }] },
    { titel: 'Nächstes Blech 10 cm überlappen', dauer: 6.5, ohne: S.ohne, kamera: { pos: [xS - v * 260, h.y0 - 1350, 3420], ziel: [xS + v * 40, h.y0 - 560, 2900] },
      text: `Das neue Blech liegt ${cm(lapp)} cm auf dem vorigen. So läuft das Wasser immer über den Stoß weg. Oben alle 30 cm ein Breitkopfstift.`,
      bewegungen: [satz(a, p2.i, 0.8, 1.8, von)],
      masse: [{ a: S.P(xS, 120, 26), b: S.P(xS + v * lapp, 120, 26), text: `${cm(lapp)} cm`, dy: -24, ab: 3 }] },
    { titel: 'Traufe Süd fertig', dauer: 5.5, kamera: S.weit, text: `Bis zum hohen Ende weiter, ${oa.length} Bleche je Seite. Das letzte mit der Blechschere bündig zum Stirnbrett schneiden.`, bewegungen: oa.slice(2).map((q2, i) => satz(a, q2.i, 0.3 + i * 0.9, 0.7, von)) },
    { titel: 'Traufe Nord', dauer: 5.5, kamera: d.nord.weit, text: 'Auch hier am Ablauf beginnen, also an der Hausecke Nordwest.', bewegungen: ob.map((q2, i) => satz(b, q2.i, 0.3 + i * 0.65, 0.6, d.nord.hoch(300))) },
    { titel: 'Kontrolle', dauer: 4.5, ohne: S.ohne, kamera: S.traufe, text: 'Etwas Wasser auf das Blech gießen: Es muss ganz in die Rinne laufen, nichts darf dahinter am Stirnbrett herunterlaufen.' },
  ] }
}

/* ── DH.08 Konterlatten ── */
function konterlatten(step, teile, h, alle) {
  const d = dach(h, alle), sl = (S) => { const kl = S.von(teile.filter((b) => b.rolle === 'KL')), ks = S.von(teile.filter((b) => b.rolle === 'KLS')); return d.xs.map((x) => { const f = (l) => l.filter((b) => Math.abs(mitte(b)[0] - x) < 60).sort((a, c) => mitte(a)[2] - mitte(c)[2]); return { x, l: f(kl), s: f(ks) } }) }
  const S = d.sued, A = sl(S), B = sl(d.nord)
  if (![...A, ...B].every((q) => q.l.length === 2 && q.s.length === 2)) return null
  const a = A[1], z = a.s[0].teile.zyl, t = z.map((q) => S.T(q)[0]), x = a.x, o = S.T(z[0])[1], ks = Math.max(...a.l[0].profil.punkte.map((p) => S.T([0, ...p])[0]))
  const t0 = Math.min(...a.l[0].profil.punkte.map((p) => S.T([0, ...p])[0])), sparren = alle.filter((b) => b.rolle === 'SP' && Math.abs(mitte(b)[0] - x) < 50 && mitte(b)[1] < d.mid)
  const alles = (Q, W, i, s) => [satz(W.l[0], null, s, 0.35, Q.hoch(300)), satz(W.s[0], null, s + 0.3, 0.2, Q.hoch(80)), satz(W.l[1], null, s + 0.15, 0.35, Q.hoch(300)), satz(W.s[1], null, s + 0.45, 0.2, Q.hoch(80))]
  const rest = A.filter((q) => q !== a), von = S.hoch(260)
  return { kapitel: [
    { titel: 'Überblick', dauer: 4.5, kamera: S.weit, text: 'Auf jeden Sparren kommt eine Konterlatte (AZ) von der Traufe bis zum First. Unter den Dachsteinen entsteht so ein Luftraum, in dem Wasser ablaufen kann.',
      fahnen: [{ an: S.P(d.xs[1], 1200, 22), text: 'genau über jedem Sparren', dx: -40, dy: -110 }] },
    { titel: 'Untere Latte auflegen', dauer: 6.5, ohne: S.ohne, kamera: { pos: [x - 1300, h.y0 - 2700, 4700], ziel: [x + 300, h.y0 - 100, 3150] },
      text: 'Latte 30/50 flach auflegen, die breite Seite nach unten. Unten endet sie bündig mit der Vorderkante der Platte. Die Klammern zeigen, wo der Sparren liegt.',
      bewegungen: [satz(a.l[0], null, 0.6, 1.8, von)],
      schnur: { a: S.P(x, 0, 23), b: S.P(x, d.L - 60, 23) },
      fahnen: [{ an: S.P(x, t0, 52), text: 'unten bündig', chip: 'AZ', dx: -70, dy: 110, ab: 2.6 }, { an: S.P(x, 1300, 54), text: 'Schlagschnur = Sparrenmitte', dx: 80, dy: -60 }], personen: [S.stand(1, x + 900)] },
    { titel: 'Durch die Platte in den Sparren schrauben', dauer: 8, glas: [a.l[0], ...sparren, ...alle.filter((b) => b.rolle === 'UDP' && b.profil.von < x && b.profil.bis > x && mitte(b)[1] < h.y0 + 600)], ohne: S.ohne,
      kamera: { pos: [x - 620, S.P(0, t[0] - 420, 0)[1], S.P(0, t[0], 0)[2] + 560], ziel: S.P(x + 20, t[0] + 190, 10) },
      text: `Tellerkopfschraube 6 × 120 (BI), mittig und rechtwinklig zum Dach. Die erste ${cm(t[0] - t0)} cm vom Lattenende, dann alle ${cm(t[1] - t[0])} cm.`,
      bewegungen: [satz(a.s[0], 0, 0.8, 1.8, S.hoch(150)), satz(a.s[0], 1, 3.2, 1.4, S.hoch(150)), satz(a.s[0], reihe(z.length, 2), 5.4, 1, S.hoch(100))],
      masse: [{ a: S.P(x + 27, t0, o), b: S.P(x + 27, t[0], o), text: `${cm(t[0] - t0)} cm`, dx: 44, dy: 6, ab: 2.8 }, { a: S.P(x + 27, t[0], o), b: S.P(x + 27, t[1], o), text: `${cm(t[1] - t[0])} cm`, dx: 44, dy: 6, ab: 4.8 }],
      fahnen: [{ an: z[0].slice(0, 3), text: 'Tellerkopfschraube 6 × 120', chip: 'BI', dx: -140, dy: -70, ab: 2.8 }, { an: S.P(x + 40, t[0] + 330, -60), text: 'Sparren darunter', dx: 130, dy: 70 }] },
    { titel: 'Obere Latte stumpf anstoßen', dauer: 6.5, leitern: [S.leiter(x + 520, 22)], kamera: { pos: [x - 1700, h.y0 - 900, 6300], ziel: S.P(x + 200, ks + 700, 30) },
      text: 'Die zweite Latte beginnt genau am Ende der ersten und wird am First senkrecht abgeschnitten. Gearbeitet wird von der Auflegeleiter.',
      bewegungen: [satz(a.l[1], null, 0.6, 1.6, von), satz(a.s[1], null, 2.8, 1, S.hoch(100))],
      fahnen: [{ an: S.P(x, ks, 52), text: 'Stoß auf dem Sparren', dx: -120, dy: 40, ab: 2.4 }, { an: S.P(x, d.L - 40, 52), text: 'am First senkrecht geschnitten', dx: -60, dy: -90, ab: 2.4 }] },
    { titel: 'Alle Sparren der Südseite', dauer: 0.4 + rest.length * 0.32 + 1.2, kamera: S.weit, text: `Latte für Latte, zusammen ${A.length * 2} Stück mit je ${z.length} Schrauben. Ab jetzt halten die Latten die Holzfaserplatten endgültig fest.`, bewegungen: rest.flatMap((q, i) => alles(S, q, i, 0.3 + i * 0.32)) },
    { titel: 'Dachseite Nord genauso', dauer: 0.4 + B.length * 0.28 + 1.2, kamera: d.nord.weit, text: 'Auf der Nordseite dieselbe Reihenfolge, auch hier genau über jedem Sparren.', bewegungen: B.flatMap((q, i) => alles(d.nord, q, i, 0.3 + i * 0.28)) },
    { titel: 'Kontrolle', dauer: 5, kamera: S.weit, text: 'Achsabstand 62,5 cm, unten alle auf einer Linie. Dreht eine Schraube plötzlich leicht durch, hat sie den Sparren verfehlt: neu setzen.',
      masse: [2, 3, 4, 5].map((i) => ({ a: S.P(d.xs[i], 0, 55), b: S.P(d.xs[i + 1], 0, 55), text: `${cm(d.xs[i + 1] - d.xs[i])} cm`, dy: 24 })) },
  ] }
}

/* ── DH.09 Traufbohle und Traglatten ── */
function traglatten(step, teile, h, alle) {
  const d = dach(h, alle), S = d.sued, N = d.nord, r = (n, Q) => Q.von(teile.filter((b) => b.rolle === n))
  const zeilen = (Q) => {
    const l = r('TL', Q).map((b) => { const ts = b.profil.punkte.map((p) => S.T([0, ...(Q.nord ? [h.y0 + h.y1 - p[0], p[1]] : p)])); return { b, x0: b.profil.von, t0: Math.min(...ts.map((p) => p[0])), t1: Math.max(...ts.map((p) => p[0])) } }).sort((a, c) => a.t0 - c.t0 || a.x0 - c.x0), R = []
    for (const q of l) { const z = R[R.length - 1]; if (z && Math.abs(z[0].t0 - q.t0) < 40) z.push(q); else R.push([q]) }
    return R
  }
  const nag = (q, n) => teile.find((b) => b.rolle === n && b.teile.zyl.every((z) => z[0] > q.b.profil.von - 1 && z[0] < q.b.profil.bis + 1) && Math.abs(mitte(b)[1] - mitte(q.b)[1]) < 60 && Math.abs(mitte(b)[2] - mitte(q.b)[2]) < 60)
  const R = zeilen(S), Q = zeilen(N), tb = (P) => nachX(r('TB', P)), ta = tb(S), tn = tb(N)
  const alleL = [...R.flat(), ...Q.flat()]
  if (R.length < 5 || !alleL.every((q) => nag(q, 'TLN')) || ![...ta, ...tn].every((q) => nag(q, 'TBN'))) return null
  const kt0 = 0, a = R[0][0], b1 = R[0][1], z = nag(a, 'TLN').teile.zyl, maz = R[1][0].t1 - R[0][0].t1, fuss = a.t1, ue = d.xs[0] - 40 - a.x0, o = 85, von = S.hoch(220)
  const tbz = nag(ta[0], 'TBN').teile.zyl, xs = a.b.profil.bis, kl = alle.filter((b) => b.rolle === 'KL' && mitte(b)[1] < d.mid && Math.abs(mitte(b)[0] - z[1][0]) < 50)
  const zeile = (row, s, H) => row.flatMap((q, i) => [satz(q.b, null, s + i * 0.12, 0.35, H), satz(nag(q, 'TLN'), null, s + 0.4 + i * 0.12, 0.2)])
  const tw = 0.62
  return { kapitel: [
    { titel: 'Überblick', dauer: 5, kamera: S.weit, text: `Quer über die Konterlatten kommen je Dachseite ${R.length} Reihen Traglatten (AZ). An ihnen hängen die Dachsteine, deshalb muss der Abstand genau stimmen.`,
      fahnen: [{ an: S.P(h.x0 + 4000, 0, 60), text: 'zuerst: Traufbohle', dx: -20, dy: 110 }, { an: S.P(h.x0 + 5000, 2600, 60), text: `dann ${R.length} Reihen von unten nach oben`, dx: 0, dy: -150 }] },
    { titel: 'Traufbohle hochkant an den Fuß', dauer: 7, ohne: S.ohne, kamera: { pos: [z[0][0] - 500, h.y0 - 1500, 3400], ziel: [z[0][0] + 130, h.y0 - 600, 2920] },
      text: 'Dachlatte hochkant auf das untere Ende der Konterlatten, ein Nagel 3,1 × 90 (BJ) je Konterlatte. Sie hebt die erste Steinreihe an, damit alle Steine gleich schräg liegen.',
      bewegungen: [satz(ta[0].b, null, 0.6, 1.6, von), satz(nag(ta[0], 'TBN'), 0, 2.8, 1, von), satz(nag(ta[0], 'TBN'), reihe(tbz.length, 1), 4.4, 0.8)],
      fahnen: [{ an: tbz[1].slice(0, 3), text: 'Traufbohle, 5 cm hoch', chip: 'AZ', dx: 90, dy: -110, ab: 2.4 }, { an: tbz[0].slice(0, 3), text: 'Nagel 3,1 × 90', chip: 'BJ', dx: -120, dy: -60, ab: 3.9 }] },
    { titel: 'Lattmaß anreißen', dauer: 8, kamera: { pos: [d.xs[0] - 1700, h.y0 - 1900, 4700], ziel: S.P(d.xs[0] + 500, 520, 50) }, ohne: [...S.ohne, 'West'],
      text: `Auf der ersten und letzten Konterlatte messen: Oberkante Latte 1 bei ${cm(fuss - kt0)} cm, dann immer ${cm(maz)} cm. Schlagschnur dazwischen, so wird jede Reihe gerade.`,
      schnur: R.slice(0, 5).map((row, i) => ({ a: S.P(d.xs[0] - 20, row[0].t1, 54), b: S.P(d.xs[19] + 20, row[0].t1, 54), ab: 1.4 + i * 0.9, nur: false })),
      masse: [{ a: S.P(d.xs[0], kt0, 54), b: S.P(d.xs[0], fuss, 54), text: `${cm(fuss - kt0)} cm`, dx: -44, ab: 0.8 }, ...[1, 2, 3].map((i) => ({ a: S.P(d.xs[0], R[i - 1][0].t1, 54), b: S.P(d.xs[0], R[i][0].t1, 54), text: `${cm(R[i][0].t1 - R[i - 1][0].t1)} cm`, dx: -44, ab: 1.4 + i * 0.9 }))],
      fahnen: [{ an: S.P(d.xs[2], R[1][0].t1, 54), text: 'Strich = Oberkante der Latte', dx: 90, dy: -90, ab: 2.4 }] },
    { titel: 'Erste Latte nageln', dauer: 7.5, glas: kl, ohne: S.ohne, kamera: { pos: [z[1][0] - 430, S.P(0, a.t0 - 480, 0)[1], S.P(0, a.t0, 0)[2] + 480], ziel: S.P(z[1][0], a.t0 + 20, 45) },
      text: 'Latte flach mit der Oberkante an den Strich. Auf jeder Konterlatte ein Rillennagel 3,1 × 90 (BJ) mittig durch die Latte.',
      bewegungen: [satz(a.b, null, 0.5, 1.4, von), satz(nag(a, 'TLN'), 1, 2.4, 1.6, S.hoch(110)), satz(nag(a, 'TLN'), reihe(z.length).filter((i) => i !== 1), 4.8, 0.8, S.hoch(80))],
      fahnen: [{ an: z[1].slice(0, 3), text: 'Rillennagel 3,1 × 90', chip: 'BJ', dx: 130, dy: -80, ab: 4 }, { an: S.P(z[1][0] + 10, a.t0 - 190, 52), text: 'Konterlatte', dx: 110, dy: 70 }] },
    { titel: 'Stoß auf der Konterlatte', dauer: 6.5, ohne: S.ohne, kamera: { pos: [xs - 330, S.P(0, a.t0 - 420, 0)[1], S.P(0, a.t0, 0)[2] + 430], ziel: S.P(xs, a.t0 + 20, 60) },
      text: 'Zwei Latten treffen sich genau auf der Mitte einer Konterlatte. Jedes Ende bekommt einen eigenen Nagel, 12 mm neben der Fuge. Löcher vorbohren, sonst spaltet das Holz.',
      bewegungen: [satz(b1.b, null, 0.5, 1.4, [350, 0, 0]), satz(nag(b1, 'TLN'), null, 2.6, 0.8, S.hoch(100))],
      masse: [{ a: S.P(xs, a.t1 + 4, 83), b: S.P(nag(b1, 'TLN').teile.zyl.map((q) => q[0]).sort((p, q) => p - q)[0], a.t1 + 4, 83), text: '1,2 cm', dy: -24, ab: 3.8 }],
      fahnen: [{ an: S.P(xs, a.t0, 83), text: 'Fuge = Mitte Konterlatte', dx: 90, dy: 90, ab: 2.2 }] },
    { titel: `Reihe 1 bis ${R.length}`, dauer: 0.4 + R.length * tw + 1.4, kamera: S.weit, text: 'Von unten nach oben. Jede genagelte Latte ist die Trittstufe für die nächste: Tretet immer dorthin, wo sie auf einer Konterlatte liegt.',
      bewegungen: [...ta.slice(1).flatMap((q, i) => [satz(q.b, null, 0.2 + i * 0.15, 0.3, von), satz(nag(q, 'TBN'), null, 0.55 + i * 0.15, 0.2)]), ...zeile(R[0].slice(2), 0.5, von), ...R.slice(1).flatMap((row, i) => zeile(row, 0.9 + i * tw, von))],
      fahnen: R.map((row, i) => ({ an: S.P(row[0].x0, row[0].t0 + 25, 80), text: String(i + 1), dx: -30, dy: 0, ab: i ? 1.2 + (i - 1) * tw : 0 })), personen: [S.auf(1, h.x0 + 6000, R[1][0].t0 + 20, 85)] },
    { titel: 'Am Giebel stehen die Latten über', dauer: 6, ohne: ['West', ...S.ohne], kamera: { pos: [h.x0 - 1300, h.y0 - 1500, 4600], ziel: S.P(h.x0 - 50, 700, 40) },
      text: `Alle Latten ragen ${cm(ue)} cm über den Giebelsparren hinaus. An ihren Enden hängt im nächsten Schritt das Ortgangbrett.`,
      masse: [{ a: S.P(a.x0, R[2][0].t0 - 5, 83), b: S.P(d.xs[0] - 40, R[2][0].t0 - 5, 83), text: `${cm(ue)} cm`, dy: 26 }] },
    { titel: 'Dachseite Nord genauso', dauer: 0.4 + (Q.length + 1) * 0.5 + 1, kamera: N.weit, text: `Traufbohle, Lattmaß, dann ${Q.length} Reihen. Die Maße sind auf beiden Seiten gleich, damit sich die Steine am First treffen.`,
      bewegungen: [...tn.flatMap((q, i) => [satz(q.b, null, 0.2 + i * 0.12, 0.3, N.hoch(220)), satz(nag(q, 'TBN'), null, 0.5 + i * 0.1, 0.2)]), ...Q.flatMap((row, i) => zeile(row, 0.7 + i * 0.5, N.hoch(220)))] },
    { titel: 'Kontrolle mit zwei Dachsteinen', dauer: 6, ohne: S.ohne, kamera: { pos: [h.x0 + 300, h.y0 - 2700, 4400], ziel: S.P(h.x0 + 1400, 450, 60) },
      text: `Vor dem Weitermachen zwei Steine übereinander einhängen: Der obere liegt mindestens 7,5 cm auf dem unteren. Lattmaß überall ${cm(maz)} cm.`,
      stapel: probe(alle, h, 0), masse: [{ a: S.P(d.xs[2], R[2][0].t1, 85), b: S.P(d.xs[2], R[3][0].t1, 85), text: `${cm(maz)} cm`, dx: 50 }] },
  ] }
}
/** Zwei Probesteine: gleiche Lage wie später im gedeckten Dach */
const probe = (alle, h, i) => alle.filter((b) => b.rolle === 'DST' && b.familie && mitte(b)[1] < (h.y0 + h.y1) / 2).sort((a, c) => mitte(a)[2] - mitte(c)[2]).slice(0, 2).map((b, k) => ({ b, ort: i + 2, n: 1, ab: 0.4 + k * 0.8 }))

/* ── DH.10 Ortgangbretter ── */
function ortgang(step, teile, h, alle) {
  const d = dach(h, alle), S = d.sued, f = (r, west, Q) => Q.von(teile.filter((b) => b.rolle === r)).find((b) => (mitte(b)[0] < d.xs[10]) === west)
  const g = [[true, S], [true, d.nord], [false, S], [false, d.nord]].map(([w, Q]) => ({ b: f('OGB', w, Q), n: f('OGN', w, Q) }))
  if (!g.every((q) => q.b && q.n)) return null
  const p = g[0].b.profil, xa = p.von, z = g[0].n.teile.zyl, k = z[1], ys = Math.min(...p.punkte.map((q) => q[0])), fz = Math.max(...p.punkte.map((q) => q[1]))
  const K = { pos: [h.x0 - 6300, h.y0 - 3300, 6200], ziel: [h.x0, h.y0 + 2700, 3900] }, nah = { pos: [xa - 700, k[1] - 420, k[2] + 330], ziel: [xa + 40, k[1] + 30, k[2] - 20] }
  const latten = alle.filter((b) => b.rolle === 'TL' && mitte(b)[1] < d.mid && Math.abs(S.T(mitte(b))[0] - S.T(k)[0]) < 80 && b.profil.von < h.x0)
  const zwei = (q, s, v) => [satz(q.b, null, s, 1.2, [v * 500, 0, 0]), satz(q.n, null, s + 1.4, 0.7)]
  return { kapitel: [
    { titel: 'Überblick', dauer: 4.5, kamera: K, text: 'Der seitliche Dachrand heißt Ortgang. An jedem Giebel deckt je Dachseite ein Brett (AX) die Enden der Traglatten ab.', fahnen: [{ an: S.P(h.x0 - 200, 2500, 60), text: 'Ortgang West', dx: -90, dy: -90 }] },
    { titel: 'Lattenenden auf eine Linie schneiden', dauer: 6, kamera: K, ohne: ['West'], text: `Schnur von der Traufe zum First spannen, ${cm(d.xs[0] - 40 - p.bis)} cm neben dem Giebelsparren. Alle Lattenenden an dieser Linie absägen.`,
      schnur: [{ a: S.P(p.bis, 0, 86), b: S.P(p.bis, d.L - 20, 86), ab: 0.6 }, { a: d.nord.P(p.bis, 0, 86), b: d.nord.P(p.bis, d.L - 20, 86), ab: 1.2 }],
      fahnen: [{ an: S.P(p.bis, 1500, 86), text: 'Schnittlinie', dx: -80, dy: -90, ab: 1 }] },
    { titel: 'Brett anhalten', dauer: 6.5, kamera: K, ohne: ['West'], text: 'Vom Giebelgerüst zu zweit (11 kg): einer unten, einer am First. Oberkante bündig mit der Oberkante der Latten, oben senkrecht auf die Hausmitte geschnitten.',
      bewegungen: [satz(g[0].b, null, 0.6, 2, [-500, 0, 0])], fahnen: [{ an: [xa, d.mid, fz - 60], text: 'Schnitt auf Hausmitte', dx: 50, dy: -80, ab: 2.8 }, { an: [xa, ys + 60, 2850], text: 'unten bündig mit dem Stirnbrett', chip: 'AX', dx: 60, dy: 110, ab: 2.8 }] },
    { titel: 'In jedes Lattenende eine Schraube', dauer: 7, kamera: nah, ohne: ['West', 'Süd'], glas: [g[0].b, ...latten], text: `Holzbauschraube 5 × 80 (BK) mittig in den Lattenkopf. Vorbohren, sonst spaltet die Latte. ${z.length} Schrauben je Brett.`,
      bewegungen: [satz(g[0].n, 1, 0.8, 2, [-140, 0, 0]), satz(g[0].n, reihe(z.length).filter((i) => i !== 1), 3.6, 1.2, [-100, 0, 0])],
      fahnen: [{ an: k.slice(0, 3), text: 'Holzbauschraube 5 × 80', chip: 'BK', dx: -120, dy: -90, ab: 2.8 }, { an: [p.bis + 60, k[1] - 10, k[2] + 14], text: 'Lattenende', dx: 110, dy: -80 }] },
    { titel: 'Zweites Brett zum First', dauer: 6, kamera: { pos: [h.x0 - 3300, d.mid - 2000, fz + 700], ziel: [h.x0 - 100, d.mid + 100, fz - 400] }, ohne: ['West'], text: 'Brett der Nordseite genauso. Am First stoßen beide stumpf zusammen.', bewegungen: zwei(g[1], 0.6, -1), fahnen: [{ an: [xa, d.mid, fz - 90], text: 'stumpfer Stoß', dx: 60, dy: -90, ab: 2 }] },
    { titel: 'Giebel Ost genauso', dauer: 6.5, kamera: { pos: [h.x1 + 6300, h.y0 - 3300, 6200], ziel: [h.x1, h.y0 + 2700, 3900] }, text: 'Auf der Ostseite erst die Lattenenden an der Schnur schneiden, dann beide Bretter.', bewegungen: [...zwei(g[2], 0.4, 1), ...zwei(g[3], 3, 1)] },
    { titel: 'Kontrolle', dauer: 4.5, kamera: K, text: 'Von unten am Brett entlang schauen: Es läuft gerade zum First. Ein Brett auf die Latten legen: Es wippt nicht, die Oberkanten sind bündig.' },
  ] }
}

/* ── DH.01 Traufstreifen und Lüftungsgitter ── */
function traufstreifen(step, teile, h, alle) {
  const d = dach(h, alle), S = d.sued, r = (n, Q) => nachX(Q.von(teile.filter((b) => b.rolle === n))), a = r('HFT', S), s = r('HFS', S), n = r('HFT', d.nord), ns = r('HFS', d.nord), g = S.von(teile.filter((b) => b.rolle === 'LGT'))[0], gn = d.nord.von(teile.filter((b) => b.rolle === 'LGT'))[0]
  if (!a.length || a.length !== s.length || n.length !== ns.length || !g || !gn) return null
  const p = a[0].b.profil.punkte, ya = Math.min(...p.map((q) => q[0])), zu = Math.min(...p.map((q) => q[1])), zo = Math.max(...p.map((q) => q[1])), z = s[0].b.teile.zyl, x0 = a[0].b.profil.von, gq = g.teile.quader
  const K = { pos: [h.x0 - 700, h.y0 - 3000, 3250], ziel: [h.x0 + 1300, h.y0 - 40, 2900] }, nah = (x, zz) => ({ pos: [x - 330, h.y0 - 1050, zz - 60], ziel: [x + 60, h.y0 - 40, zz] })
  const db = alle.filter((b) => (b.rolle === 'DB' || b.rolle === 'RB') && mitte(b)[0] < z[2][0] + 60), von = [0, -400, -200]
  const lang = { pos: [h.x0 - 1500, h.y0 - 4600, 3500], ziel: [h.x0 + 3000, h.y0 - 200, 2850] }, langN = { pos: [h.x0 - 1500, h.y1 + 4600, 3500], ziel: [h.x0 + 3000, h.y1 + 200, 2850] }
  const m0 = quaderMitte(gq[1]), gz = gq[1][2] + gq[1][14]
  return { kapitel: [
    { titel: 'Überblick', dauer: 5, ohne: S.ohne, kamera: K, text: 'Zwischen den Sparren sind die Enden der Deckenbalken noch offen. Davor kommt ein Holzfaserstreifen (K), darüber in jedes Feld ein Lüftungsgitter (BR).',
      fahnen: [{ an: [d.xs[2], h.y0, 2880], text: 'Balkenkopf', dx: -60, dy: 110 }, { an: [d.xs[1] + 312, h.y0, 3080], text: 'hier strömt Luft in den Dachraum', dx: 70, dy: -60 }] },
    { titel: 'Ersten Streifen hinstellen', dauer: 6.5, ohne: S.ohne, kamera: K, text: `6 cm dick, ${cm(zo - zu)} cm hoch, ${cm(a[0].b.laenge)} cm lang. Er steht außen vor den Balkenköpfen und reicht bis dicht unter die Sparren.`,
      bewegungen: [satz(a[0].b, null, 0.6, 1.8, von)], personen: [S.stand(1, h.x0 + 2900)],
      masse: [{ a: [x0 + 300, ya, zu], b: [x0 + 300, ya, zo], text: `${cm(zo - zu)} cm`, dx: 48, ab: 2.8 }], fahnen: [{ an: [x0, ya, zu + 60], text: 'deckt auch die Randbalken', chip: 'K', dx: -60, dy: 90, ab: 2.8 }] },
    { titel: 'In jeden Balken eine Schraube', dauer: 7, ohne: S.ohne, kamera: nah(z[2][0], 2850), glas: [a[0].b, ...db], text: 'Tellerkopfschraube 6 × 120 (BI) waagerecht durch die Platte mittig in jeden Balkenkopf. Der Teller liegt bündig an, er darf nicht einsinken.',
      bewegungen: [satz(s[0].b, 2, 0.8, 2, [0, -160, 0]), satz(s[0].b, reihe(z.length).filter((i) => i !== 2), 3.8, 1, [0, -120, 0])], fahnen: [{ an: z[2].slice(0, 3), text: 'Tellerkopfschraube 6 × 120', chip: 'BI', dx: -110, dy: 100, ab: 2.8 }, { an: [z[2][0] + 20, h.y0 + 60, 2990], text: 'Balkenkopf', chip: 'AR', dx: 110, dy: -60 }] },
    { titel: 'Traufe Süd: alle Streifen', dauer: 6.5, ohne: S.ohne, kamera: lang, text: 'Streifen stumpf und dicht aneinander stoßen, damit kein Wind durch die Fuge zieht.',
      bewegungen: a.slice(1).flatMap((q, i) => [satz(q.b, null, 0.4 + i * 1.3, 0.8, von), satz(s[i + 1].b, null, 1.3 + i * 1.3, 0.4)]) },
    { titel: 'Lüftungsgitter in jedes Feld', dauer: 7, ohne: S.ohne, kamera: nah(m0[0], 3020), text: 'Gitter (BR) mit der Blechschere auf die Feldbreite schneiden, unten am Streifen und seitlich an den Sparren anklammern. Es lässt Luft durch und hält Insekten und Mäuse draußen.',
      bewegungen: [satz(g, 1, 0.8, 1.8, von)], masse: [{ a: [gq[1][0], ya - 3, gq[1][2] + 60], b: [gq[1][0] + gq[1][12], ya - 3, gq[1][2] + 60], text: `${cm(gq[1][12])} cm`, dy: 24, ab: 3 }], fahnen: [{ an: [m0[0], m0[1], gz - 30], text: 'Luft muss frei durchströmen: nie zustopfen', chip: 'BR', dx: 60, dy: -80, ab: 3 }] },
    { titel: 'Alle Felder Süd', dauer: 5, ohne: S.ohne, kamera: lang, text: `${gq.length} Felder je Dachseite, die beiden Randfelder an den Giebeln sind schmaler.`, bewegungen: [0, ...reihe(gq.length, 2)].map((i, k) => satz(g, i, 0.3 + k * 0.2, 0.4, von)) },
    { titel: 'Traufe Nord genauso', dauer: 7, ohne: d.nord.ohne, kamera: langN, text: 'Erst alle Streifen, dann alle Gitter.',
      bewegungen: [...n.flatMap((q, i) => [satz(q.b, null, 0.3 + i * 0.7, 0.5, [0, 400, -200]), satz(ns[i].b, null, 0.9 + i * 0.7, 0.3)]), ...gn.teile.quader.map((_, i) => satz(gn, i, 4.2 + i * 0.1, 0.4, [0, 400, -200]))] },
    { titel: 'Kontrolle', dauer: 4.5, ohne: S.ohne, kamera: K, text: 'Unten dicht, oben luftig: keine Lücke am Holzfaserstreifen, jedes Feld darüber hat ein Gitter und freien Luftdurchgang.' },
  ] }
}

/* ── DH.11 Steine hochfördern, Traufkamm ── */
function hochfoerdern(step, teile, h, alle) {
  const d = dach(h, alle), S = d.sued, k = S.von(teile)[0], kn = d.nord.von(teile)[0], st = (Q) => Q.von(alle.filter((b) => b.rolle === 'DST')).sort((a, c) => mitte(a)[2] - mitte(c)[2])
  const A = st(S), B = st(d.nord)
  if (!k || !kn || A.length < 6) return null
  const n = alle.filter((b) => b.rolle === 'DST' || b.rolle === 'OGS').reduce((s, b) => s + b.familie.orte.length, 0), o1 = k.familie.orte[0].slice(1, 4), xl = h.x0 + 8300
  const stapel = (R) => [2, 5, 8, 11].flatMap((r, i) => [3, 10, 17, 24, 31].map((ort, j) => ({ b: R[r], ort: ort + (i % 2) * 2, n: 6, ab: 1.2 + i * 1 + j * 0.15 })))
  const breite = k.familie.orte[1][1] - k.familie.orte[0][1], kreihe = (b, Q, s) => b.familie.orte.map((_, i) => satz(b, i, s + i * 0.28, 0.4, Q.hoch(200)))
  return { kapitel: [
    { titel: 'Überblick', dauer: 5.5, kamera: S.weit, text: `Rund ${zahl(Math.round(n / 10) * 10)} Dachsteine mit zusammen ${cm(n * 4.35 / 100)} Tonnen müssen aufs Dach. Dafür mietet ihr einen Dachdeckeraufzug, getragen wird nichts.`,
      fahnen: [{ an: S.P(xl, 0, 80), text: 'Aufzug an der Südtraufe', dx: 40, dy: 110 }] },
    { titel: 'Zuerst den Traufkamm annageln', dauer: 7, ohne: S.ohne, kamera: { pos: [o1[0] - 350, o1[1] - 900, 3300], ziel: [o1[0] + 420, o1[1] + 20, 2930] },
      text: 'Kunststoffkamm (BQ) vorn auf die Traufbohle nageln, Zähne nach oben. Er lässt Luft unter die Steine und hält Vögel draußen.',
      bewegungen: [satz(k, 0, 0.8, 2, S.hoch(220))], fahnen: [{ an: [o1[0] + 300, o1[1] - 20, 2945], text: 'Zähne nach oben', chip: 'BQ', dx: 50, dy: -110, ab: 3 }, { an: S.P(o1[0] + 700, 10, 60), text: 'Traufbohle', dx: 110, dy: 60 }] },
    { titel: 'Traufkamm auf beiden Seiten', dauer: 7.5, kamera: S.weit, text: `Stücke von 1 m stumpf aneinander, ${k.familie.orte.length} Stück je Traufe. Danach die Nordseite genauso.`,
      bewegungen: [...kreihe(k, S, 0.3).slice(1), ...kreihe(kn, d.nord, 3.6)] },
    { titel: 'Aufzug aufstellen', dauer: 6, kamera: { pos: [xl - 6500, h.y0 - 9000, 5200], ziel: [xl - 600, h.y0 - 1300, 2300] }, ohne: S.ohne,
      text: 'Den Schrägaufzug auf festen Boden stellen und oben an der Traufe anlegen, so wie es die Verleihfirma zeigt. Unten belädt einer, oben nimmt einer ab.',
      leitern: [{ a: [xl, h.y0 - 3300, -250], b: S.P(xl, 250, 110), breite: 500 }], personen: [{ nr: 1, pos: [xl - 900, h.y0 - 3400, -250], blick: [xl, h.y0 - 3400] }, S.auf(2, xl - 700, 620, 85)],
      fahnen: [{ an: [xl, h.y0 - 2000, 1350], text: 'Dachdeckeraufzug (Miete)', dx: 110, dy: 40 }] },
    { titel: 'Steine auf der Südseite verteilen', dauer: 8, kamera: S.weit, text: 'Stapel zu 6 Steinen quer auf die Latten legen, immer über einem Sparren und gleichmäßig verteilt. Nie einen großen Haufen an einer Stelle.',
      stapel: stapel(A), leitern: [{ a: [xl, h.y0 - 3300, -250], b: S.P(xl, 250, 110), breite: 500 }], personen: [S.auf(2, xl - 700, 620, 85)] },
    { titel: 'Nordseite im Wechsel beladen', dauer: 7, kamera: d.nord.weit, text: 'Beide Dachseiten abwechselnd beladen, damit das Dach gleichmäßig belastet ist. Die Ortgangsteine legt ihr getrennt an die Giebel.', stapel: B.length ? stapel(B) : [] },
    { titel: 'Kontrolle', dauer: 5, kamera: S.weit, stapel: stapel(A).map((q) => ({ ...q, ab: 0 })), text: 'Kein Stapel rutscht, alle liegen über einem Sparren. Niemand hält sich unter der Dachkante auf, solange Steine lose auf dem Dach liegen.' },
  ] }
}

/* ── DH.12/13 Dachsteine decken ── */
function decken(step, teile, h, alle) {
  const d = dach(h, alle), S = mitte(teile[0])[1] > d.mid ? d.nord : d.sued, R = teile.filter((b) => b.rolle === 'DST').sort((a, c) => mitte(a)[2] - mitte(c)[2])
  const og = teile.filter((b) => b.rolle === 'OGS').sort((a, c) => (mitte(a)[0] - mitte(c)[0]) * S.v), oss = teile.find((b) => b.rolle === 'OSS'), skl = teile.find((b) => b.rolle === 'SKL')
  if (R.length < 6 || og.length !== 2 || !oss || !skl) return null
  const [li, re] = og, n = R[0].familie.orte.length, Rn = R.length // von der Traufe gesehen links / rechts
  const vr = (r) => R[r].familie.orte.map((o, i) => ({ i, x: o[1] })).sort((a, c) => (c.x - a.x) * S.v).map((q) => q.i) // rechts → links
  const kopf = (r) => R[r].familie.orte[0], ogI = (b, r) => b.familie.orte.map((o, i) => [Math.abs(o[3] - kopf(r)[3]), i]).sort((a, c) => a[0] - c[0])[0][1]
  const ossI = (r, rechts) => oss.teile.zyl.map((q, i) => ({ i, q })).filter(({ q }) => (q[0] > d.xs[10]) === (rechts === !S.nord)).sort((a, c) => a.q[2] - c.q[2])[r].i
  const sk = skl.teile.quader.map((q, i) => ({ i, m: quaderMitte(q) })), zeileK = (r) => sk.filter((q) => Math.abs(q.m[2] - kopf(r)[3]) < 80).sort((a, c) => (c.m[0] - a.m[0]) * S.v)
  if (reihe(Rn).some((r) => !zeileK(r).length)) return null
  const T0 = R[0].familie.orte[vr(0)[0]], s1 = vr(0), k0 = zeileK(0), xr = re.familie.orte[ogI(re, 0)][1], v = S.v, x1 = T0[1] // rechte Kante des ersten Steins
  // Traufkamm: Die Zähne legen sich unter die Steine. Starr gezeichnet stächen sie hindurch, darum verschwindet jedes Stück mit seinem Stein
  const kamm = S.von(alle.filter((b) => b.rolle === 'TKM'))[0], kt = kamm ? kamm.familie.orte.map((o, i) => ({ i, x: o[1] })).sort((p, q) => (q.x - p.x) * S.v).map((q) => q.i) : []
  const kammWeg = (l, start) => (kamm ? [{ b: kamm, teil: l, start }] : []), rand = [...S.ohne, S.nord ? 'West' : 'Ost']
  const auf = S.hoch(260), teileR = (l, m) => { const g = [], w = Math.ceil(l.length / m); for (let i = 0; i < l.length; i += w) g.push(l.slice(i, i + w)); return g }
  const mz = kopf(2)[3] - kopf(1)[3], lm = Math.hypot(kopf(2)[2] - kopf(1)[2], mz), ueb = 420 - lm
  const ot = S.T(T0.slice(1, 4)), eck = { pos: [x1 + v * 900, S.Y(h.y0 - 2500), 4200], ziel: [x1 - v * 250, S.P(0, 160, 80)[1], 3010] }
  const nah = { pos: [x1 - v * 250, S.P(0, -780, 0)[1], S.P(0, 200, 0)[2] + 700], ziel: S.P(x1 - v * 230, 190, 90) }
  const tk = 0.85, pfanne = teile.find((b) => b.rolle === 'DUR'), schlauch = teile.find((b) => b.rolle === 'DUS'), po = pfanne && pfanne.familie.orte[0]
  const rp = po ? reihe(Rn).reduce((a, r) => (Math.abs(kopf(r)[3] - po[3]) < Math.abs(kopf(a)[3] - po[3]) ? r : a), 0) : -1, mitP = rp > 1 && rp < Rn - 1
  const zeile = (r, s) => [satz(re, ogI(re, r), s, 0.2, auf), satz(oss, ossI(r, true), s + 0.2, 0.1), ...teileR(vr(r), 4).map((g, i) => satz(R[r], g, s + 0.1 + i * 0.12, 0.25, auf)), satz(skl, zeileK(r).map((q) => q.i), s + 0.55, 0.15), satz(li, ogI(li, r), s + 0.55, 0.2, auf), satz(oss, ossI(r, false), s + 0.75, 0.1)]
  const lz = Rn - 1
  return { kapitel: [
    { titel: 'Überblick', dauer: 5, kamera: S.weit, text: `${Rn} Reihen mit je ${n + 2} Steinen, von der Traufe zum First. In jeder Reihe von rechts nach links, von außen auf das Dach gesehen.`,
      fahnen: [{ an: S.P(xr - v * 150, 100, 85), text: 'Start: unten rechts', dx: 0, dy: 110 }] },
    { titel: 'Schnur für die erste Reihe', dauer: 5.5, ohne: rand, kamera: eck, text: 'Schnur längs der Traufe spannen: 10 cm vor dem Stirnbrett, auf Höhe der Steinunterkante. Daran liegt die Vorderkante aller Steine der ersten Reihe.',
      schnur: { a: S.P(h.x0 - 230, S.T(quaderMitte(R[0].teile.quader[0]))[0] - 212, 78), b: S.P(h.x1 + 230, S.T(quaderMitte(R[0].teile.quader[0]))[0] - 212, 78), ab: 0.6 } },
    { titel: 'Ortgangstein zuerst', dauer: 7.5, ohne: rand, weg: kammWeg(kt.slice(0, 1), 1.8), kamera: eck, text: 'Rechts außen kommt der Ortgangstein (BN). Sein Seitenlappen greift über das Ortgangbrett. Durch das Loch oben eine Edelstahlschraube 4,5 × 60 (CC) in die Latte.',
      bewegungen: [satz(re, ogI(re, 0), 0.6, 1.8, auf), satz(oss, ossI(0, true), 3.4, 1.4, S.hoch(120))],
      fahnen: [{ an: [xr, S.P(0, 60, 60)[1], S.P(0, 60, 40)[2]], text: 'Lappen über dem Ortgangbrett', chip: 'BN', dx: 60 * v, dy: 110, ab: 2.8 }, { an: oss.teile.zyl[ossI(0, true)].slice(0, 3), text: 'Edelstahlschraube 4,5 × 60', chip: 'CC', dx: 60 * v, dy: -100, ab: 4.8 }] },
    { titel: 'Stein einhängen und Klammer setzen', dauer: 9, ohne: rand, weg: kammWeg(kt.slice(1, 2), 1.4), kamera: nah, text: 'Stein (BM) mit der Nase über die Latte hängen, rechte Kante über den Falz des Nachbarn. Dann die Sturmklammer (CD) links über den offenen Falz in die Latte schlagen.',
      bewegungen: [satz(R[0], s1[0], 0.6, 1.8, auf), satz(skl, k0[0].i, 3, 1.4, S.hoch(130)), satz(R[0], s1[1], 5.2, 1.6, auf), satz(skl, k0[1].i, 7.4, 0.9, S.hoch(130))],
      fahnen: [{ an: k0[0].m, text: 'Sturmklammer', chip: 'CD', dx: -90 * v, dy: -110, ab: 4.4 }, { an: S.P(x1 - v * 150, 0, 90), text: 'Dachstein 33 × 42 cm', chip: 'BM', dx: 100 * v, dy: 80, ab: 2.4 }] },
    { titel: 'Erste Reihe fertig', dauer: 6.5, ohne: S.ohne, weg: kt.slice(2).flatMap((i, k) => kammWeg([i], 0.6 + k * 0.42)), kamera: { pos: [d.xs[10] + v * 1500, S.Y(h.y0 - 7600), 6000], ziel: [d.xs[10], S.Y(h.y0 + 300), 3200] }, text: `In der ersten Reihe bekommt jeder Stein eine Klammer, hier greift der Wind am stärksten an. Links endet die Reihe mit dem linken Ortgangstein.`,
      bewegungen: [...teileR(s1.slice(2), 7).map((g, i) => satz(R[0], g, 0.3 + i * 0.6, 0.45, auf)), satz(skl, k0.slice(2).map((q) => q.i), 4.4, 0.5), satz(li, ogI(li, 0), 5, 0.5, auf), satz(oss, ossI(0, false), 5.6, 0.3)] },
    { titel: 'Zweite Reihe überdeckt die erste', dauer: 8, ohne: rand, kamera: { pos: [x1 + v * 500, S.P(0, -900, 0)[1], S.P(0, 400, 0)[2] + 1050], ziel: S.P(x1 - v * 350, 430, 80) }, text: `Gleiche Reihenfolge eine Latte höher. Jeder Stein liegt ${cm(ueb)} cm auf dem unteren. In den mittleren Reihen reicht die Klammer neben den Ortgangsteinen.`,
      bewegungen: [satz(re, ogI(re, 1), 0.4, 0.9, auf), satz(oss, ossI(1, true), 1.4, 0.4), satz(R[1], vr(1)[0], 2, 0.9, auf), satz(skl, zeileK(1)[0].i, 3, 0.6, S.hoch(120)), satz(R[1], vr(1)[1], 3.8, 0.8, auf), satz(R[1], vr(1)[2], 4.7, 0.6, auf), satz(R[1], vr(1).slice(3), 5.6, 0.7, auf), satz(skl, zeileK(1).slice(1).map((q) => q.i), 6.4, 0.3), satz(li, ogI(li, 1), 6.5, 0.5, auf), satz(oss, ossI(1, false), 7.1, 0.3)],
      masse: [{ a: S.P(x1 - v * 640, S.T(kopf(1).slice(1, 4))[0] - 420, 118), b: S.P(x1 - v * 640, S.T(kopf(0).slice(1, 4))[0], 118), text: `${cm(ueb)} cm Überdeckung`, dx: -90 * v, dy: 0, ab: 6.4 }] },
    ...(mitP ? [reihe(rp, 2), reihe(Rn - 1, rp + 1)] : [reihe(Rn - 1, 2)]).flatMap((rows, k) => [
      { titel: `Reihe ${rows[0] + 1} bis ${rows[rows.length - 1] + 1}`, dauer: 0.4 + rows.length * tk + 1, kamera: S.weit, text: k ? 'Über der Durchgangspfanne geht es weiter wie vorher: von rechts nach links, Schnur alle 3 bis 4 Reihen.' : 'Alle 3 bis 4 Reihen mit der Schnur prüfen, ob die Reihe gerade läuft. Beim Gehen nur dort auftreten, wo unter der Latte ein Sparren liegt.',
        bewegungen: rows.flatMap((r, i) => zeile(r, 0.3 + i * tk)), fahnen: reihe(rows[rows.length - 1] + 1).map((r) => ({ an: [h.x0 - 230, ...S.P(0, S.T(kopf(r).slice(1, 4))[0] - 150, 110).slice(1)], text: String(r + 1), dx: S.nord ? 26 : -26, dy: 0, ab: r < rows[0] ? 0 : 0.6 + (r - rows[0]) * tk })) },
      ...(mitP && !k ? [
        { titel: `Durchgangspfanne in Reihe ${rp + 1}`, dauer: 8, ohne: S.ohne, kamera: { pos: [po[1] - 900, S.P(0, S.T(po.slice(1, 4))[0] - 1500, 0)[1], po[3] + 900], ziel: [po[1] + 150, po[2], po[3]] },
          text: `Über dem Anschlussring liegt statt eines Dachsteins die Durchgangspfanne (${pfanne.buchstabe}). Rohr durch den Ring stecken, Oberrohr mit der Wasserwaage lotrecht stellen, Wetterkappe aufsetzen.`,
          bewegungen: [...zeile(rp, 0.3), satz(pfanne, null, 2.4, 1.8, [0, 0, 420])],
          fahnen: [{ an: [po[1] + 150, po[2], po[3] + 60], text: 'Durchgangspfanne', chip: pfanne.buchstabe, dx: 110, dy: 70, ab: 4.4 }] },
        ...(schlauch ? [{ titel: 'Schlauch im Spitzboden anschließen', dauer: 6.5, kamera: { pos: [mitte(schlauch)[0] - 1500, mitte(schlauch)[1] - S.v * -1300, mitte(schlauch)[2] + 250], ziel: mitte(schlauch) },
          text: `Von innen den Schlauch (${schlauch.buchstabe}) auf das Rohr der Pfanne schieben und mit der Schelle festziehen. Das untere Ende hochbinden, bis später das Abwasserrohr von unten kommt.`,
          bewegungen: [satz(schlauch, null, 0.8, 1.6, [0, 0, -350])],
          fahnen: [{ an: mitte(schlauch), text: 'steigt ohne Durchhang', chip: schlauch.buchstabe, dx: 110, dy: 40, ab: 2.6 }] }] : []),
      ] : []),
    ]),
    { titel: 'Letzte Reihe am First', dauer: 6.5, kamera: { pos: [h.x0 - 1700, S.Y(d.mid - 2600), d.first + 1300], ziel: [h.x0 + 1400, S.Y(d.mid - 250), d.first - 50] }, text: 'Auch in der obersten Reihe jeden Stein klammern. Der Spalt zur anderen Dachseite bleibt offen, ihn deckt später der Firststein ab.',
      bewegungen: [satz(re, ogI(re, lz), 0.3, 0.5, auf), satz(oss, ossI(lz, true), 0.9, 0.3), ...teileR(vr(lz), 6).map((g, i) => satz(R[lz], g, 0.8 + i * 0.5, 0.45, auf)), satz(skl, zeileK(lz).map((q) => q.i), 4.2, 0.5), satz(li, ogI(li, lz), 4.6, 0.5, auf), satz(oss, ossI(lz, false), 5.2, 0.4)] },
    { titel: 'Kontrolle', dauer: 5, kamera: S.weit, text: `Dachseite ${S.name}: Alle Reihen laufen gerade, kein Stein wackelt, kein Stein ist gerissen. Ein gerissener Stein wird sofort getauscht.` },
  ] }
}

/* ── DH.14 First ── */
function firstDecken(step, teile, h, alle) {
  const d = dach(h, alle), r = (n) => teile.filter((b) => b.rolle === n), fl = r('FLH')[0], fi = nachX(r('FIL')), lf = r('LFR')[0], fs = r('FST')[0], fk = r('FKL')[0], fe = nachX(r('FES'))
  if (!fl || !fi.length || !lf || !fs || !fk || fe.length !== 2) return null
  const ho = fl.familie.orte, z = fi[0].b.profil.punkte.map((p) => p[1]), zo = Math.max(...z), zu = Math.min(...z), so = fs.familie.orte, m = so.length, y = d.mid
  // vom Giebel Ost nach West: gegen die Hauptwindrichtung
  const ord = so.map((o, i) => ({ i, x: o[1] })).sort((a, c) => c.x - a.x).map((q) => q.i), zk = fk.teile.zyl, xo = Math.max(...so.map((o) => o[1])), ab = Math.abs(so[1][1] - so[0][1])
  const West = { pos: [h.x0 - 1500, y - 1700, zo + 900], ziel: [h.x0 + 900, y, zo - 60] }, Ost = { pos: [xo + 1200, y - 1500, zo + 900], ziel: [xo - 500, y, zo - 40] }
  const weit = { pos: [h.x0 - 3000, h.y0 - 5200, 9000], ziel: [h.x0 + 4700, y - 300, 4600] }, hx = ho[1].slice(1, 4)
  const kl = (i) => ['q' + i, i], hebe = [0, 0, 300]
  return { kapitel: [
    { titel: 'Überblick', dauer: 5, kamera: weit, text: 'Zum Schluss wird der Spalt am First geschlossen. Darunter bleibt ein Weg für die Luft, die an der Traufe hineinströmt und hier wieder herauskommt.', fahnen: [{ an: [h.x0 + 5000, y, d.first + 100], text: 'offener First', dx: 0, dy: -90 }] },
    { titel: 'Firstlattenhalter setzen', dauer: 6.5, kamera: { pos: [hx[0] - 700, y - 750, hx[2] + 420], ziel: [hx[0] + 60, y, hx[2] - 10] }, text: `Auf jeden Sparren ein Halter (CA), genau über der Hausmitte. Zusammen ${ho.length} Stück. Erst den ersten und letzten, dann alle an der Schnur dazwischen.`,
      bewegungen: [satz(fl, 1, 0.6, 1.8, hebe), satz(fl, [0, ...reihe(ho.length, 2)], 3, 0.9, hebe)], fahnen: [{ an: hx, text: 'Firstlattenhalter', chip: 'CA', dx: 120, dy: -80, ab: 2.6 }] },
    { titel: 'Firstlatte hochkant einlegen', dauer: 7, kamera: West, text: `Dachlatte (AZ) hochkant in die Halter, Stöße im Halter. Höhe so einstellen, dass die Oberkante auf ganzer Länge an der Schnur liegt, ${cm(zo - d.first)} cm über der Sparrenspitze.`,
      bewegungen: fi.map((q, i) => satz(q.b, null, 0.5 + i * 1.6, 1.1, [0, 0, 350])), schnur: { a: [h.x0 - 200, y, zo + 2], b: [h.x1 + 200, y, zo + 2] },
      fahnen: [{ an: [h.x0 - 200, y, zu + 25], text: 'Firstlatte 30/50 hochkant', chip: 'AZ', dx: -50, dy: 110, ab: 1.8 }] },
    { titel: 'Firstrolle ausrollen', dauer: 6.5, kamera: West, text: 'Lüftungsrolle (BS) mittig auf die Latte tackern. Die Ränder mit den Klebestreifen auf die sauberen, trockenen Steine drücken, in jede Welle hinein.',
      bewegungen: [satz(lf, [0, 1], 0.6, 1.6, hebe)], fahnen: [{ an: [h.x0 + 300, y - 100, zo - 55], text: 'lässt Luft raus, hält Regen ab', chip: 'BS', dx: -90, dy: 100, ab: 2.4 }] },
    { titel: 'Erster Firststein im Osten', dauer: 8, kamera: Ost, text: 'Am Giebel Ost beginnen, damit die Überlappungen vom Westwind weg zeigen. Erst die Endscheibe (BP), dann den Stein (BO) auflegen und mit der Klammer (CE) an die Latte nageln.',
      bewegungen: [satz(fe[1].b, null, 0.5, 1, [350, 0, 0]), satz(fs, ord[0], 2, 1.4, hebe), satz(fk, kl(ord[0]), 4.2, 1, [0, 0, 160])],
      fahnen: [{ an: mitte(fe[1].b), text: 'Endscheibe', chip: 'BP', dx: 60, dy: 90, ab: 1.6 }, { an: [zk[ord[0]][0], y, zk[ord[0]][2]], text: 'Firstklammer mit Nagel', chip: 'CE', dx: -100, dy: -90, ab: 5.2 }] },
    { titel: 'Nächster Stein deckt die Klammer ab', dauer: 6.5, kamera: Ost, text: `Der zweite Stein liegt über dem Ende des ersten und verdeckt dessen Klammer. Von Stein zu Stein ${cm(ab)} cm.`,
      bewegungen: [satz(fs, ord[1], 0.6, 1.6, hebe), satz(fk, kl(ord[1]), 2.8, 0.9, [0, 0, 160])], masse: [{ a: [zk[ord[0]][0], y, zo + 34], b: [zk[ord[1]][0], y, zo + 34], text: `${cm(ab)} cm`, dy: -26, ab: 4 }] },
    { titel: 'Bis zum Giebel West', dauer: 0.4 + (m - 2) * 0.24 + 1.6, kamera: weit, text: `${m} Firststeine. Die letzten 5 zuerst lose auflegen und die Abstände leicht anpassen, dann müsst ihr keinen Stein schneiden. Endscheibe West nicht vergessen.`,
      bewegungen: [...ord.slice(2).flatMap((i, k) => [satz(fs, i, 0.3 + k * 0.24, 0.4, hebe), satz(fk, kl(i), 0.65 + k * 0.24, 0.2, [0, 0, 120])]), satz(fe[0].b, null, 0.4 + (m - 2) * 0.24 + 0.6, 0.6, [-350, 0, 0])] },
    { titel: 'Kontrolle', dauer: 5.5, kamera: weit, text: 'Das Dach ist dicht. Vom Boden aus rundum prüfen: Der First läuft gerade, kein Stein steht hoch, die Rinne ist frei von Bruchstücken.' },
  ] }
}

export const DREHBUCH3 = {
  'DH.01': traufstreifen, 'DH.02': stirnbrett, 'DH.03': windrispen, 'DH.04': unterdeck, 'DH.05': unterdeck, 'DH.06': rinne, 'DH.07': traufblech,
  'DH.08': konterlatten, 'DH.09': traglatten, 'DH.10': ortgang, 'DH.11': hochfoerdern, 'DH.12': decken, 'DH.13': decken, 'DH.14': firstDecken,
}
