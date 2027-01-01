/**
 * Drehbuch Gartenstudio, Pilot Rückwand: Rahmen liegend auf dem Studioboden bauen, aufrichten, festschrauben.
 * Gleicher Standard wie wandRegie.js, von dort aufgerufen. Anders als beim Haus gibt es nur eine Schwelle und keinen Beton:
 * der Rahmen liegt direkt auf dem OSB-Boden und kippt um die Innenkante seiner eigenen Schwelle. Maße kommen aus dem Export.
 */
import { cm } from './stepPlan.js'
import { cm2 } from './regieHilfe.js'

const mann = (w, nr, u, s, z, bu, bs) => ({ nr, pos: w.P(u, s, z), blick: w.P(bu, bs, z) })
const RAHMEN = ['BP', 'TP', 'ES', 'AS', 'ST', 'SU', 'SO']

/* ── 01 Rahmen liegend ── */
export function studioRahmen(w, im) {
  const { P, L, H, lang, tief, richt } = w, kippId = `kipp-${w.modul}`, auf = richt(0, -420, 0)
  const bp = im('BP')[0], tp = im('TP')[0], st = im('ES', 'AS', 'ST'), su = im('SU'), so = im('SO'), d = bp.z1, achsen = st.map((q) => q.u)
  const leg = (q, start) => ({ b: q.b, start, dauer: 0.7, von: auf, kippId })
  const oben = { pos: P(lang * 0.44, 7300, 5000), ziel: P(lang * 0.5, 1900, 0) }, ruhe = H - 2 * d // so weit liegt das Rähm beim Anzeichnen näher an der Schwelle
  const e = st[3], eck = su.filter((q) => Math.abs(q.u - e.u) < 5), kante = Math.min(...eck.map((q) => (q.s0 + q.s1) / 2)), a = eck[0].b, dia = cm(Math.hypot(lang, H))
  return { kapitel: [{
    titel: 'Überblick', dauer: 5, kamera: { pos: P(-2600, 7600, 4700), ziel: P(lang * 0.52, 1700, -500) },
    text: 'Der Studioboden ist fertig und dient euch als Werkbank. Die Rückwand entsteht liegend, direkt vor ihrem Platz. Das Rähm zeigt zur Türseite.',
    schnur: [[P(0, 0, 2), P(lang, 0, 2)], [P(0, tief, 2), P(lang, tief, 2)], [P(0, 0, 2), P(0, tief, 2)], [P(lang, 0, 2), P(lang, tief, 2)]].map(([p, q]) => ({ a: p, b: q, breit: 30 })),
    fahnen: [{ an: P(lang * 0.6, tief / 2, 0), text: 'Hier steht die Rückwand später', dx: 60, dy: -110 }, { an: L(lang * 0.45, tief, 1500), text: 'Hier liegt der Rahmen beim Bauen', dx: -40, dy: 90 }],
    personen: [mann(w, 1, lang * 0.3, 3050, 0, lang * 0.3, 0), mann(w, 2, lang * 0.72, 3050, 0, lang * 0.7, 0)],
  }, {
    titel: 'Schwelle und Rähm zusammen anzeichnen', dauer: 2.6 + achsen.length * 0.45 + 1.4, kamera: { pos: P(lang * 0.5, 3900, 3500), ziel: P(lang * 0.5, 620, 0), fest: true },
    text: 'Beide Hölzer sind gleich lang und gleich dick. Dicht nebeneinander auf die schmale Kante stellen, linke Enden bündig. Jede Ständermitte in einem Strich über beide Hölzer ziehen. Dann passen oben und unten genau zusammen.',
    bewegungen: [leg(bp, 0.3)],
    schnur: achsen.map((u, i) => ({ a: L(u, -1, 0), b: L(u, -1, 2 * d), ab: 2.4 + i * 0.45 })),
    masse: achsen.map((u, i) => ({ a: L(i ? achsen[i - 1] : 0, -2, 2 * d), b: L(u, -2, 2 * d), text: cm2(u - (i ? achsen[i - 1] : 0)), dy: i % 2 ? 46 : 22, ab: 2.4 + i * 0.45 })),
    fahnen: [{ an: L(lang * 0.32, 0, 1.5 * d), text: 'Rähm', chip: tp.b.buchstabe, dx: 0, dy: 130, ab: 1.6 }, { an: L(lang * 0.32, 0, d / 2), text: 'Schwelle', chip: bp.b.buchstabe, dx: -30, dy: -90, ab: 0.8 }],
  }, {
    titel: 'Ständer einlegen', dauer: 2.2 + st.length * 0.6 + 1.2, kamera: oben,
    text: `Das Rähm zur Türseite ziehen. Dann die ${st.length} Ständer (${st[0].b.buchstabe}) dazwischenlegen, jeder ${cm(st[0].z1 - st[0].z0)} cm lang und mittig auf seinem Strich.`,
    bewegungen: [{ b: tp.b, start: 0.3, dauer: 1.5, lager: richt(0, 0, -ruhe), kran: { kapitel: 1, start: 1, dauer: 0.7, hoehe: 300 }, kippId }, ...st.map((q, i) => leg(q, 1.9 + i * 0.6))],
    fahnen: [...st.map((q, i) => ({ an: L(q.u, 0, i % 2 ? 1950 : 1350), text: String(i + 1), dx: 0, dy: -4, ab: 2.5 + i * 0.6 })), { an: L(st[1].u, 0, 420), text: 'Eckständer für die Innenplatte', dx: 90, dy: -80, ab: 3.8 }],
    personen: [mann(w, 1, lang * 0.25, 3400, 0, lang * 0.25, 0), mann(w, 2, lang * 0.78, 3400, 0, lang * 0.78, 0)],
  }, {
    titel: 'Erste Verbindung: zwei Schrauben je Ende', dauer: 7.5, kamera: { pos: P(e.u + 300, -290, 430), ziel: P(e.u + 20, 200, 40) },
    text: `Von außen durch die Schwelle in das Ende des Ständers: 2 Schrauben 6 × ${Math.round(a.laenge)} (${a.buchstabe}), je ${cm(kante)} cm von der Kante. Köpfe bündig eindrehen, auf dieser Seite steht die Wand später.`,
    bewegungen: eck.map((q, i) => ({ b: q.b, start: 0.8 + i * 1.8, dauer: 1.6, kippId })), glas: [bp.b, e.b], bodenGrau: true,
    masse: [{ a: L(e.u, 0, -2), b: L(e.u, kante, -2), text: `${cm(kante)} cm`, dx: 44, ab: 3 }, { a: L(e.u, tief - kante, -2), b: L(e.u, tief, -2), text: `${cm(kante)} cm`, dx: 44, ab: 4.4 }],
    fahnen: [{ an: L(e.u, 40, d + 40), text: `geht ${cm(a.laenge - d)} cm in den Ständer`, dx: 130, dy: -80, ab: 4.6 }],
  }, {
    titel: 'Alle Ständer verschrauben', dauer: 0.6 + (su.length + so.length) * 0.15 + 1.6, kamera: { pos: P(-1900, 6400, 4200), ziel: P(lang * 0.52, 1300, 0) },
    text: `An jedem Ständer unten und oben 2 Schrauben, alle gleich. Zusammen ${su.length + so.length} Stück.`,
    bewegungen: [...su.filter((q) => !eck.includes(q)), ...so].map((q, i) => ({ b: q.b, start: 0.4 + i * 0.15, dauer: 0.5, kippId })),
    fahnen: [{ an: L(lang * 0.4, 0, 0), text: `Schwelle: ${su.length} Schrauben`, dx: 60, dy: -90, ab: 0.4 + su.length * 0.15 }, { an: L(lang * 0.4, 0, H), text: `Rähm: ${so.length} Schrauben`, dx: 40, dy: 80, ab: 0.4 + (su.length + so.length) * 0.15 }],
  }, {
    titel: 'Rechter Winkel: beide Diagonalen gleich', dauer: 7, kamera: { pos: P(lang * 0.5, 5200, 6000), ziel: P(lang * 0.5, 1800, 0) },
    text: `Von Ecke zu Ecke messen. Beide Diagonalen müssen ${dia} cm lang sein, höchstens 3 mm Unterschied. Sonst den Rahmen an der längeren Diagonale zusammenschieben.`,
    schnur: [{ a: L(0, -2, 0), b: L(lang, -2, H), ab: 0.6 }, { a: L(lang, -2, 0), b: L(0, -2, H), ab: 2.4 }],
    masse: [{ a: L(0, -2, 0), b: L(lang, -2, H), text: `1.  ${dia} cm`, dx: 150, dy: 70, ab: 0.8 }, { a: L(lang, -2, 0), b: L(0, -2, H), text: `2.  ${dia} cm`, dx: -150, dy: 70, ab: 2.6 }],
  }, {
    titel: 'Kontrolle', dauer: 5.5, kamera: oben,
    text: 'Sitzt jeder Ständer auf seinem Strich? Stimmen beide Diagonalen? Stehen an der Schwelle keine Schraubenköpfe vor? Dann ist der Rahmen fertig zum Aufrichten.',
    masse: [{ a: L(0, 0, H + 40), b: L(lang, 0, H + 40), text: `${cm(lang)} cm`, dy: 22 }, { a: L(-60, 0, 0), b: L(-60, 0, H), text: `${cm(H)} cm`, dx: -44 }],
  }] }
}

/* ── 02 Aufrichten ── */
export function studioAufrichten(w, im, step, exp) {
  const { P, L, H, lang, tief, richt } = w, kippId = `kipp-${w.modul}`, boden = exp.projekt.gelaende
  const sf = im('SF'), anb = im('ANB')[0], stw = im('STW'), ern = im('ERN'), mdg = im('MDG')[0], bp = w.rolle('BP')[0], d = bp.z1
  const alt = w.rolle(...RAHMEN).map((q) => q.b), kg = Math.round((step.montage.gewicht_kg || 0) / 10) * 10, hand = Math.round((step.montage.gewicht_kg || 0) / 4)
  const innen = { pos: P(-1500, 7600, 3000), ziel: P(lang * 0.52, 700, 450) }, hinten = { pos: P(-3000, -5400, 2300), ziel: P(lang * 0.5, -350, 400) }
  const griff = [lang * 0.25, lang * 0.75], r = H, bei = (nr, i) => mann(w, nr, griff[i], tief + r + 330, 0, griff[i], 0)
  const kopf = (Math.min(...stw[0].b.teile.zyl.slice(2).map((q) => q[2])) + Math.max(...stw[0].b.teile.zyl.slice(2).map((q) => q[2]))) / 2, fuss = -Math.round(w.Q(stw[0].b.teile.zyl[0].slice(3, 6))[1])
  const s1 = sf[0], ks = (s1.s0 + s1.s1) / 2, n = mdg.b.teile.zyl.map((q, i) => ({ i, p: w.Q(q) })), unten = n.filter((q) => q.p[2] < d), oben = n.filter((q) => q.p[2] > H - d), mitte = n.filter((q) => !unten.includes(q) && !oben.includes(q))
  const fu = unten.reduce((a, q) => a + q.p[0], 0) / unten.length, fo = oben.reduce((a, q) => a + q.p[0], 0) / oben.length
  return { kapitel: [{
    titel: 'Überblick', dauer: 5, kamera: { pos: P(-3600, 6600, 3600), ziel: P(lang * 0.45, 1300, 0) }, farbig: alt,
    text: `Der Rahmen liegt fertig vor seinem Platz und wiegt rund ${kg} kg. Ihr kippt ihn um die Innenkante der Schwelle hoch. Legt Stützen, Erdnägel, Latte und Schrauber bereit, bevor ihr anfasst.`,
    fahnen: [{ an: P(lang * 0.3, tief / 2, 0), text: 'Platz der Rückwand', dx: -90, dy: -90 }, { an: L(lang * 0.5, 0, H), text: 'Hier wird angehoben', dx: 60, dy: 90 }],
  }, {
    titel: 'Anschlagbretter hinten anschrauben', dauer: 6, kamera: { pos: P(anb.u0 - 700, -1700, 620), ziel: P(anb.u0 + 250, 40, -40) }, farbig: alt,
    text: `${anb.b.menge} kurze Bretter (${anb.b.buchstabe}) hinten an den Randbalken schrauben, je 4 Schrauben 5 × 80. Sie stehen ${cm(anb.z1)} cm über den Boden. Dort stößt die Schwelle an und kann nicht über die Kante rutschen.`,
    bewegungen: anb.b.teile.quader.flatMap((_, i) => [{ b: anb.b, teil: `q${i}`, start: 0.4 + i * 1.6, dauer: 0.8, von: richt(0, -250, 0) }, { b: anb.b, teil: [0, 1, 2, 3].map((j) => i * 4 + j), start: 1.3 + i * 1.6, dauer: 0.6 }]),
    masse: [{ a: P(anb.u0 - 25, -26, 0), b: P(anb.u0 - 25, -26, anb.z1), text: `${cm(anb.z1)} cm`, dx: -44, ab: 2 }, { a: P(0, -26, 0), b: P((anb.u0 + w.Q(anb.b.teile.quader[0])[0] + 200) / 2, -26, 0), text: `${cm(lang / 2 - (w.Q(anb.b.teile.quader[1])[0] - w.Q(anb.b.teile.quader[0])[0]) / 2)} cm`, dy: -30, ab: 2.6 }],
  }, {
    titel: 'Zu zweit am Rähm anfassen', dauer: 6.5, kamera: { pos: P(-2600, 7000, 2700), ziel: P(lang * 0.5, 2400, 0) }, farbig: alt,
    text: `Das Rähm mit dem Hammer kurz anhebeln, Lattenreste darunterschieben, dann kommt ihr mit den Fingern darunter. Am Anfang hebt jeder rund ${hand} kg, danach wird es leichter. Das ist viel: Mit einer dritten Person in der Mitte geht es deutlich sicherer.`,
    masse: [{ a: L(0, 0, H + 40), b: L(griff[0], 0, H + 40), text: `${cm(griff[0])} cm`, dy: 22, ab: 0.8 }, { a: L(griff[1], 0, H + 40), b: L(lang, 0, H + 40), text: `${cm(lang - griff[1])} cm`, dy: 22, ab: 0.8 }],
    fahnen: griff.map((u, i) => ({ an: L(u, 0, H), text: `Person ${i + 1} fasst hier an`, dx: i ? 110 : -110, dy: -110, ab: 1.6 })),
    personen: [bei(1, 0), bei(2, 1)],
  }, {
    titel: 'Aufrichten', dauer: 10, kamera: { pos: P(-5200, 4300, 2300), ziel: P(lang * 0.36, 1250, 600) }, farbig: alt,
    text: 'Aus den Knien heben und langsam auf die Rückseite zugehen. Erst am Rähm drücken, dann an den Ständern weiter hoch, bis die Schwelle an den Anschlagbrettern steht. Sonst ist niemand in der Nähe.',
    kippen: [{ id: kippId, start: 1, dauer: 7, p: P(0, tief, 0), achse: w.achse, rein: w.rein, neigung: w.neigung }],
    fahnen: [{ an: P(0, tief, 0), text: 'dreht sich um diese Kante', dx: -60, dy: 90, ab: 0.6 }, { an: P(anb.u0 + 100, 0, 145), text: 'Anschlagbrett stoppt', dx: -100, dy: -70, ab: 6.6 }],
    personen: [0, 1].map((i) => ({ ...bei(i + 1, i), mitKippen: { id: kippId, r } })),
  }, {
    titel: 'Hinten abstützen', dauer: 8, kamera: hinten, farbig: alt, grau: [],
    text: `Eine Person hält innen fest. Die andere geht außen herum und schraubt ${stw.length} Richtstützen (${stw[0].b.buchstabe}) an die Ständer, mit 2 Schrauben je Kopf. Hinten stören sie nicht, wenn ihr innen die nächste Wand baut.`,
    bewegungen: stw.map((q, i) => ({ b: q.b, start: 0.5 + i * 1.6, dauer: 1.2, von: richt(0, -500, 200) })),
    masse: [{ a: P(stw[0].u, 0, boden + 6), b: P(stw[0].u, -fuss, boden + 6), text: `${cm(fuss)} cm`, dx: -50, dy: 12, ab: 3.4 }, { a: P(stw[0].u - 90, -4, 0), b: P(stw[0].u - 90, -4, kopf), text: `${cm(kopf)} cm`, dx: 50, ab: 3.8 }],
    personen: [mann(w, 1, lang * 0.5, tief + 450, 0, lang * 0.5, 0), mann(w, 2, lang * 0.42, -1100, boden, stw[0].u, -400)],
  }, {
    titel: 'Fuß mit Erdnägeln sichern', dauer: 6, kamera: { pos: P(stw[0].u - 800, -fuss - 1100, boden + 760), ziel: P(stw[0].u, -fuss + 40, boden) }, farbig: [...alt, ...stw.map((q) => q.b)],
    text: `Durch jede Fußplatte 2 Erdnägel (${ern[0].b.buchstabe}), 80 cm lang, bis auf 10 cm einschlagen. Wackelt ein Nagel, ist der Boden dort zu locker: die Stütze etwas weiter weg stellen.`,
    bewegungen: ern.map((q, i) => ({ b: q.b, start: 0.5 + i * 0.7, dauer: 1.4 })),
    fahnen: [{ an: P(ern[0].u, (ern[0].s0 + ern[0].s1) / 2, boden + 90), text: '2 Erdnägel', chip: ern[0].b.buchstabe, dx: 110, dy: -60, ab: 1.8 }],
  }, {
    titel: 'Lot und Lage prüfen', dauer: 6, kamera: innen, farbig: alt,
    text: 'Die 2-m-Wasserwaage an beide Endständer halten und an den Stützen drehen, bis die Wand senkrecht steht. Die Schwelle muss hinten und an beiden Enden bündig mit dem Boden sein. Jetzt lässt sie sich noch mit dem Hammer schieben.',
    fahnen: [{ an: P(30, tief, 1400), text: 'Lot prüfen', dx: -70, dy: -50, ab: 0.6 }, { an: P(lang - 30, tief, 1400), text: 'Lot prüfen', dx: 80, dy: -50, ab: 1 }, { an: P(0, tief / 2, 0), text: 'Ende bündig', dx: -70, dy: 60, ab: 2 }, { an: P(lang, tief / 2, 0), text: 'Ende bündig', dx: 90, dy: 60, ab: 2.4 }],
    personen: [mann(w, 1, lang * 0.5, tief + 600, 0, lang * 0.5, 0)],
  }, {
    titel: 'Schwelle in den Randbalken schrauben', dauer: 7, kamera: { pos: P(s1.u - 220, -420, 230), ziel: P(s1.u + 10, 60, -80) }, farbig: alt, glas: [bp.b, 'GB'],
    text: `Schraube 8 × ${Math.round(s1.b.laenge)} (${s1.b.buchstabe}) senkrecht von oben, genau ${cm(ks)} cm von der Außenkante. Darunter liegt der Randbalken, er ist nur 6 cm breit. Weiter innen würde die Schraube nur die OSB treffen.`,
    bewegungen: [{ b: s1.b, start: 1, dauer: 2.2 }],
    masse: [{ a: P(s1.u + 45, 0, d + 2), b: P(s1.u + 45, ks, d + 2), text: `${cm(ks)} cm`, dx: -60, dy: -40, ab: 3.2 }],
    fahnen: [{ an: P(s1.u, ks, s1.z0 + 40), text: `steckt ${cm(s1.b.laenge - d - 22)} cm im Randbalken`, dx: 130, dy: 40, ab: 3.6 }],
  }, {
    titel: `Alle ${sf.length} Schrauben setzen`, dauer: 1 + sf.length * 0.6 + 1.2, kamera: { pos: P(lang * 0.5, 5600, 2900), ziel: P(lang * 0.5, 100, 150) }, farbig: alt,
    text: 'In jedes freie Feld eine, mittig zwischen den Ständern. An den schmalen Ecken kommt keine hin, dort sitzen später die Zuganker.',
    bewegungen: sf.slice(1).map((q, i) => ({ b: q.b, start: 0.5 + i * 0.6, dauer: 0.6 })),
    fahnen: sf.map((q, i) => ({ an: P(q.u, ks, d), text: String(i + 1), dx: 0, dy: -46, ab: i * 0.6 })),
  }, {
    titel: 'Latte schräg aufnageln', dauer: 8, kamera: innen, farbig: alt,
    text: `Eine 4 m lange Dachlatte (${mdg.b.buchstabe}) innen schräg über die Ständer: unten an die Schwelle, oben ans Rähm. Je Ende ${unten.length} Nägel 3,1 × 90, auf jedem Ständer dazwischen einer. Sie hält den Rahmen rechtwinklig, bis die OSB dran ist.`,
    bewegungen: [{ b: mdg.b, teil: 'blech', start: 0.5, dauer: 1.4, von: richt(0, 350, 0) }, ...[...unten, ...oben].map((q, i) => ({ b: mdg.b, teil: q.i, start: 2.4 + i * 0.3, dauer: 0.4 })), { b: mdg.b, teil: mitte.map((q) => q.i), start: 5.4, dauer: 0.6 }],
    fahnen: [{ an: P(fu, tief + 30, d / 2), text: `${unten.length} Nägel in die Schwelle`, dx: 90, dy: 60, ab: 3.6 }, { an: P(fo, tief + 30, H - d / 2), text: `${oben.length} Nägel ins Rähm`, dx: -70, dy: -50, ab: 4.8 }],
  }, {
    titel: 'Fertig: die erste Wand steht', dauer: 6.5, kamera: { pos: P(-3000, 6700, 2600), ziel: P(lang * 0.48, 500, 450) }, farbig: alt,
    text: 'Anschlagbretter abschrauben und aufheben. Stützen und Latte bleiben dran, bis beide Seitenwände stehen. Ist Sturm angesagt, richtet die Wand erst danach auf.',
    weg: [{ b: anb.b, start: 1.2 }],
    masse: [{ a: P(-70, tief, 0), b: P(-70, tief, H), text: `${cm(H)} cm`, dx: -44, ab: 2 }],
  }] }
}

/* ── Studioboden: gemeinsame Maße aus dem Export ── */
export function studioGrund(exp) {
  const ort = (b) => b.familie.orte[0].slice(1, 4), sfu = exp.bauteile.filter((b) => b.rolle === 'SFU').sort((a, b) => ort(a)[1] - ort(b)[1] || ort(a)[0] - ort(b)[0]), pfl = exp.bauteile.filter((b) => b.rolle === 'PFL')
  const p = sfu.map(ort), xs = [...new Set(p.map((q) => q[0]))].sort((a, b) => a - b), ys = [...new Set(p.map((q) => q[1]))].sort((a, b) => a - b)
  const x0 = xs[0], x1 = xs[xs.length - 1], y0 = ys[0], y1 = ys[1], kopf = p[0][2], gel = exp.projekt.gelaende, schnur = kopf + 30
  const aussen = (i) => [Math.min, Math.max].map((f) => f(...pfl.map((b) => ort(b)[i])))
  const [px0, px1] = aussen(0), [py0, py1] = aussen(1), randy = exp.bauteile.filter((b) => b.rolle === 'RB').map((b) => b.lage.ursprung[1]), lang = exp.bauteile.find((b) => b.rolle === 'RB').laenge
  /** vier Schnüre: vorn, links, rechts, hinten */
  const seile = [[[px0, y0], [px1, y0]], [[x0, py0], [x0, py1]], [[x1, py0], [x1, py1]], [[px0, y1], [px1, y1]]]
  const anSchnur = ([a, b]) => pfl.filter((q) => { const o = ort(q); return [a, b].some((c) => Math.hypot(c[0] - o[0], c[1] - o[1]) < 2) })
  return { sfu, pfl, ort, xs, ys, x0, x1, y0, y1, kopf, gel, schnur, seile, anSchnur, weit: -px0, tief: -(kopf - sfu[0].laenge - gel), lang, breit: Math.max(...randy) + exp.bauteile.find((b) => b.rolle === 'RB').b, diag: Math.hypot(x1 - x0, y1 - y0) }
}
const dm = (mm) => cm(Math.round(mm))

/* ── GB.01 Abstecken ── */
function studioAbstecken(step, teile, haus, alle, exp) {
  const g = studioGrund(exp), { xs, x0, x1, y0, y1, gel, schnur: z, seile } = g, mx = (x0 + x1) / 2, my = (y0 + y1) / 2
  const seil = (i, ab = 0) => ({ a: [...seile[i][0], z], b: [...seile[i][1], z], breit: 12, rund: true, ab }), alleS = (ab = 0) => [0, 1, 2, 3].map((i) => seil(i, ab))
  const setz = (i, start) => g.anSchnur(seile[i]).map((b, j) => ({ b, start: start + j * 0.6, dauer: 0.6, von: [0, 0, 500] }))
  const weit = { pos: [x0 - 2600, y0 - 5600, 4300], ziel: [mx - 100, my - 200, gel] }, oben = { pos: [mx, y0 - 2900, 7600], ziel: [mx, my - 50, gel] }
  const p = (nr, x, y, bx, by) => ({ nr, pos: [x, y, gel], blick: [bx, by, gel] })
  const kreuz = (x, y, ab) => [[-60, -60, 60, 60], [-60, 60, 60, -60]].map(([a, b, c, d]) => ({ a: [x + a, y + b, gel + 30], b: [x + c, y + d, gel + 30], breit: 26, ab, dunkel: false }))
  return { kapitel: [{
    titel: 'Überblick', dauer: 6, kamera: weit,
    text: `Das Studio steht auf zehn Schraubfundamenten, ganz ohne Beton. In diesem Schritt steckt ihr ab, wo sie hinkommen. Ihr braucht dafür nur acht Pflöcke, Schnur und ein langes Maßband.`,
    schnur: [[[0, 0], [g.lang, 0]], [[g.lang, 0], [g.lang, g.breit]], [[g.lang, g.breit], [0, g.breit]], [[0, g.breit], [0, 0]]].map(([a, b]) => ({ a: [...a, gel + 30], b: [...b, gel + 30], breit: 50 })),
    fahnen: [{ an: [mx, 0, gel], text: 'Türseite', dx: 20, dy: 90, ab: 0.8 }, { an: [mx, my, gel], text: `Boden des Studios, ${(g.lang / 1000).toLocaleString('de-DE', { minimumFractionDigits: 2 })} × ${(g.breit / 1000).toLocaleString('de-DE', { minimumFractionDigits: 2 })} m`, dx: 60, dy: -120, ab: 1.6 }],
    personen: [p(1, x1 + 500, y0 + 900, mx, my), p(2, x1 + 300, y1 + 300, mx, my)],
  }, {
    titel: 'Vordere Schnur spannen', dauer: 8, kamera: weit,
    text: `Zwei Pflöcke (${g.pfl[0].buchstabe}) einschlagen, je ${cm(g.weit)} cm außerhalb des Studios, und die Schnur straff dazwischen spannen. An ihr richtet sich alles andere aus. Nehmt euch hier Zeit: Steht sie parallel zum Zaun oder Haus?`,
    bewegungen: setz(0, 0.6), schnur: [{ ...seil(0, 2.2), nur: false }],
    masse: [{ a: [-g.weit, y0, gel + 4], b: [0, y0, gel + 4], text: `${cm(g.weit)} cm`, dy: 26, ab: 3.6 }],
    fahnen: [{ an: [0, y0, gel], text: 'Hier beginnt später das Studio', dx: 60, dy: -130, ab: 3.6 }],
    personen: [p(1, -g.weit - 500, y0 - 200, mx, y0), p(2, g.lang + g.weit + 500, y0 - 200, mx, y0)],
  }, {
    titel: 'Die drei anderen Schnüre', dauer: 9, kamera: weit,
    text: `Links, rechts und hinten genauso. Zwischen linker und rechter Schnur liegen ${dm(x1 - x0)} cm, zwischen vorderer und hinterer ${dm(y1 - y0)} cm. Wo sich zwei Schnüre kreuzen, kommt ein Eckfundament hin.`,
    bewegungen: [1, 2, 3].flatMap((i) => setz(i, 0.4 + (i - 1) * 1.9)), schnur: [1, 2, 3].map((i) => ({ ...seil(i, 1.7 + (i - 1) * 1.9), nur: false })),
    masse: [{ a: [x0, y0 - 420, z], b: [x1, y0 - 420, z], text: `${dm(x1 - x0)} cm`, dy: 26, ab: 6.2 }, { a: [x1 + 420, y0, z], b: [x1 + 420, y1, z], text: `${dm(y1 - y0)} cm`, dx: 56, ab: 6.8 }],
  }, {
    titel: 'Rechter Winkel: beide Diagonalen gleich', dauer: 8, kamera: oben,
    text: `Von Kreuzung zu Kreuzung messen. Beide Diagonalen müssen ${dm(g.diag)} cm lang sein, höchstens 5 mm Unterschied. Sonst die beiden hinteren Enden der Seitenschnüre gemeinsam nach links oder rechts versetzen.`,
    masse: [{ a: [x0, y0, z], b: [x1, y1, z], text: `1.  ${dm(g.diag)} cm`, dx: -120, dy: -46, ab: 0.8 }, { a: [x1, y0, z], b: [x0, y1, z], text: `2.  ${dm(g.diag)} cm`, dx: 130, dy: -46, ab: 3 }],
  }, {
    titel: 'Alle Schnüre auf eine Höhe', dauer: 8, kamera: { pos: [x0 - 1900, y0 - 1700, 700], ziel: [x0 + 250, y0 + 250, gel + 60] },
    text: `Am höchsten Punkt des Geländes anfangen: dort hängt die Schnur ${cm(z - gel)} cm über dem Boden. Diese Höhe mit dem Laser auf alle acht Pflöcke übertragen. Die Schnüre geben später auch die Höhe der Fundamente vor.`,
    masse: [{ a: [x0, y0 - 330, gel], b: [x0, y0 - 330, z], text: `${cm(z - gel)} cm`, dx: -50, ab: 1 }],
    fahnen: [{ an: [x0, y0, z], text: 'Kreuzung = Mitte Eckfundament', dx: 120, dy: -90, ab: 2.4 }],
  }, {
    titel: 'Zehn Punkte markieren', dauer: 10, kamera: oben,
    text: `Auf der vorderen Schnur von der linken Kreuzung aus messen: ${xs.slice(1).map((x) => dm(x - x0)).join(', ')} cm. Auf der hinteren genauso. An jedem Maß ein Lot an die Schnur halten und den Punkt am Boden mit Farbe markieren.`,
    schnur: [y0, y1].flatMap((y, j) => xs.flatMap((x, i) => kreuz(x, y, 0.8 + (j * xs.length + i) * 0.6))),
    masse: xs.slice(1).map((x, i) => ({ a: [xs[i], y0 - 260, gel + 4], b: [x, y0 - 260, gel + 4], text: dm(x - xs[i]), dy: 24, ab: 1.4 + i * 0.6 })),
    fahnen: [y0, y1].flatMap((y, j) => xs.map((x, i) => ({ an: [x, y, gel + 4], text: String(j * xs.length + i + 1), dx: 0, dy: -38, ab: 1 + (j * xs.length + i) * 0.6 }))),
  }] }
}

/* ── GB.02 Eindrehen ── */
function studioEindrehen(step, teile, haus, alle, exp) {
  const g = studioGrund(exp), { xs, x0, x1, y0, y1, gel, kopf, schnur: z, seile, sfu } = g, mx = (x0 + x1) / 2, my = (y0 + y1) / 2, n = xs.length, hoch = sfu[0].laenge - 100
  const seil = [0, 1, 2, 3].map((i) => ({ a: [...seile[i][0], z], b: [...seile[i][1], z], breit: 12, rund: true })), oben = { pos: [mx - 400, y0 - 3900, 6000], ziel: [mx, my - 250, gel] }
  const p = (nr, x, y, bx, by) => ({ nr, pos: [x, y, gel], blick: [bx, by, gel] }), e = sfu[0], nah = { pos: [x0 - 2100, y0 - 2500, 1250], ziel: [x0 + 100, y0, 250] }
  const kreuz = (x, y) => [[-60, -60, 60, 60], [-60, 60, 60, -60]].map(([a, b, c, d]) => ({ a: [x + a, y + b, gel + 30], b: [x + c, y + d, gel + 30], breit: 26 }))
  const ecken = [n - 1, 2 * n - 1, n], rest = [...Array(n - 2).keys()].flatMap((i) => [i + 1]).concat([...Array(n - 2).keys()].map((i) => n + 1 + i))
  return { kapitel: [{
    titel: 'Überblick', dauer: 6, kamera: oben, farbig: g.pfl,
    text: `Schnüre aushängen, die Pflöcke bleiben stehen. Auf jeden Farbpunkt kommt ein Schraubfundament (${e.buchstabe}), ${cm(e.laenge)} cm lang. Das Eindrehgerät mietet ihr für einen Tag. Vorher geklärt: Hier liegen keine Leitungen im Boden.`,
    schnur: [y0, y1].flatMap((y) => xs.flatMap((x) => kreuz(x, y))),
    fahnen: [y0, y1].flatMap((y, j) => xs.map((x, i) => ({ an: [x, y, gel + 4], text: String(j * n + i + 1), dx: 0, dy: -38, ab: 0.4 }))),
  }, {
    titel: 'Ansetzen und ins Lot stellen', dauer: 8, kamera: nah, farbig: g.pfl,
    text: 'Die Spitze genau auf den Farbpunkt setzen. Eine Person hält das Fundament, die andere legt die Wasserwaage an das Rohr, erst von vorn, dann von der Seite. Auf den ersten 30 cm langsam drehen und immer wieder prüfen. Danach lässt es sich nicht mehr geraderücken.',
    bewegungen: [{ b: e, start: 0.4, dauer: 1, von: [0, 0, hoch + 500], stationen: [{ start: 0.4, dauer: 1, lage: [0, 0, hoch] }, { start: 3, dauer: 3.5, lage: [0, 0, hoch - 300] }, { kapitel: 2, start: 0.8, dauer: 5, lage: [0, 0, 40] }, { kapitel: 3, start: 2.4, dauer: 1.6, lage: [0, 0, 0] }] }],
    schnur: kreuz(x0, y0),
    fahnen: [{ an: [x0 + 38, y0, 500], text: 'Wasserwaage hier anlegen', dx: 130, dy: -50, ab: 1.8 }],
    personen: [p(1, x0 - 620, y0 + 250, x0, y0), p(2, x0 + 750, y0 + 350, x0, y0)],
  }, {
    titel: 'Eindrehen', dauer: 7, kamera: nah, farbig: g.pfl,
    text: 'Gleichmäßig weiterdrehen, das Gerät drückt nicht, das Gewinde zieht sich selbst hinein. Es soll spürbar schwerer gehen. Dreht es bis zuletzt ganz leicht, trägt der Boden hier zu wenig: nicht weiterbauen, erst nachfragen. Bei einem Stein herausdrehen und ihn ausgraben.',
    personen: [p(1, x0 - 620, y0 + 250, x0, y0), p(2, x0 + 750, y0 + 350, x0, y0)],
  }, {
    titel: 'Auf Höhe bringen', dauer: 8, kamera: { pos: [x0 - 620, y0 - 820, 130], ziel: [x0 + 20, y0, kopf] }, farbig: g.pfl,
    text: `Kurz vor dem Ziel die Schnur wieder einhängen. Der Flansch sitzt richtig, wenn er ${cm(z - kopf)} cm unter der Schnur liegt und die Kreuzung über seiner Mitte hängt. Nie zurückdrehen, sonst sitzt das Fundament locker. Lieber 5 mm zu hoch lassen: die Träger gleichen das später aus.`,
    schnur: [seil[0], seil[1]].map((q) => ({ ...q, ab: 0.8 })),
    masse: [{ a: [x0 - 80, y0 - 60, kopf], b: [x0 - 80, y0 - 60, z], text: `${cm(z - kopf)} cm`, dx: -50, ab: 4.4 }, { a: [x0 + 130, y0 - 60, gel], b: [x0 + 130, y0 - 60, kopf], text: `${cm(kopf - gel)} cm`, dx: 50, ab: 5 }],
    fahnen: [{ an: [x0, y0, kopf], text: 'Flansch, 19 cm breit', chip: e.buchstabe, dx: 130, dy: 70, ab: 5 }],
  }, {
    titel: 'Die drei anderen Ecken', dauer: 8, kamera: oben, farbig: [...g.pfl, e],
    text: 'Zuerst die vier Ecken, denn an ihnen hängt die Höhe der ganzen Reihe. Nach jeder Ecke die Schnur einhängen und die Höhe prüfen.',
    bewegungen: ecken.map((i, j) => ({ b: sfu[i], start: 0.6 + j * 2.2, dauer: 2, von: [0, 0, hoch] })),
    schnur: [y0, y1].flatMap((y) => xs.slice(1, -1).flatMap((x) => kreuz(x, y))),
    fahnen: ecken.map((i, j) => ({ an: [...g.ort(sfu[i]).slice(0, 2), kopf], text: String(i + 1), dx: 0, dy: -40, ab: 2.4 + j * 2.2 })),
  }, {
    titel: 'Die sechs dazwischen', dauer: 10, kamera: oben, farbig: g.pfl,
    text: 'Erst vorn, dann hinten. Hier tragen die Fundamente am meisten, also besonders darauf achten, dass sie sich schwer genug eindrehen lassen.',
    bewegungen: rest.map((i, j) => ({ b: sfu[i], start: 0.5 + j * 1.4, dauer: 1.3, von: [0, 0, hoch] })),
    fahnen: rest.map((i, j) => ({ an: [...g.ort(sfu[i]).slice(0, 2), kopf], text: String(i + 1), dx: 0, dy: -40, ab: 1.7 + j * 1.4 })),
  }, {
    titel: 'Kontrolle', dauer: 8, kamera: { pos: [x0 - 2600, y0 - 4600, 2700], ziel: [mx - 100, my - 100, gel] }, farbig: g.pfl,
    text: 'Alle Schnüre noch einmal einhängen. Jeder Flansch liegt 3 cm darunter, höchstens 1 cm daneben. Jede Mitte sitzt auf der Schnur, höchstens 1 cm daneben. Dann die Pflöcke ziehen und aufheben.',
    schnur: seil.map((q) => ({ ...q, ab: 0.4 })), weg: g.pfl.map((b) => ({ b, start: 6.8 })),
    masse: [{ a: [x0, y0, z], b: [x1, y0, z], text: `${dm(x1 - x0)} cm`, dy: 30, ab: 1.4 }, { a: [x0, y0, z], b: [x0, y1, z], text: `${dm(y1 - y0)} cm`, dx: -60, ab: 2 }],
  }] }
}
export const DREHBUCH_STUDIO = { 'GB.01': studioAbstecken, 'GB.02': studioEindrehen }
