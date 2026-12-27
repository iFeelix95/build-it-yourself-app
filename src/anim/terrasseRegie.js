/**
 * Drehbuch Leuchte und Steckdose an der Terrasse (Modul DT). Gleiche Arbeit wie am Eingang (draussenRegie.js), mit eigenen Maßen: Hier stehen neben
 * der Tür schon zwei Latten nebeneinander, die kurze Latte braucht nur die Steckdose. Gerechnet wird in gedrehten Maßen, zurueck() dreht am Ende zurück.
 */
import { cm } from './stepPlan.js'
import { kreis, strich } from './trinkwasserRegie.js'
import { kabelWeg } from './elektroRegie.js'
import { OHNE, ROH, TUER, bohr, draussen, gerade, linie, plus, rolle, scheibe, schwanz, schwanzInnen, ueber, zurueck } from './draussenRegie.js'

const DICK = 8.2, nr = (b) => b.buchstabe, mitte = (h) => (h[0] + h[1]) / 2

/* ── DT.01 ── */
function loecher(D) {
  const { steckdose: S, leuchte: L, x, tuer, fenster, hf, waende } = D, a = hf + 2, zs = S.bei(hf), zl = L.bei(hf)
  const weit = { pos: [x + 700, hf + 5200, 1800], ziel: [x + 250, hf, 1180], hochkant: { pos: [x + 450, hf + 4300, 1700], ziel: [x + 150, hf, 1250] } }
  const mittel = { pos: [x - 200, hf + 3700, 1700], ziel: [x + 120, hf, 1250], hochkant: { pos: [x - 150, hf + 3500, 1700], ziel: [x + 120, hf, 1250] } }
  const nah = (z, r = 760) => ({ pos: [x - r * 0.45, hf + r, z + r * 0.35], ziel: [x, hf, z - 20] })
  const innen = { pos: [x + 700, S.innen - 3300, 1750], ziel: [x + 40, S.innen, 1230], hochkant: { pos: [x + 450, S.innen - 3300, 1750], ziel: [x + 40, S.innen, 1230] } }, drin = { ...OHNE, waende }
  const riss = strich([x, a, 380], [x, a, 2330], 0, 4), kreuz = (z, ab) => strich([x - 45, a, z], [x + 45, a, z], ab, 4), loch = [...scheibe([x, a, zs], 14, 0), ...scheibe([x, a, zl], 14, 0)]
  const ts = [x, hf + 105, S.bei(hf + 105)], tl = [x, hf + 105, L.bei(hf + 105)], is = S.ende, il = L.ende, enden = [...schwanz(ts, ts[1], 0, DICK), ...schwanz(tl, tl[1], 0, DICK)]
  const grund = (z, ab) => [[-80, -80, 80, -80], [80, -80, 80, 80], [80, 80, -80, 80], [-80, 80, -80, -80]].map(([p, q, r, s], i) => strich([x + p, a, z + q], [x + r, a, z + s], ab + i * 0.4, 5))
  return [
    {
      titel: 'Was ihr vorhabt', dauer: 8, kamera: weit, ...OHNE,
      text: 'An die Terrasse kommen eine Leuchte und unten eine doppelte Steckdose. Beide schaltet ihr später innen neben der Terrassentür. Die Arbeit kennt ihr vom Eingang: Die Kabel müssen durch die Wand, bevor die Fassade kommt.',
      schnur: [...kreis([x, a, zl], [1, 0, 0], [0, 0, 1], 90, 1), ...kreis([x, a, zs], [1, 0, 0], [0, 0, 1], 90, 2)],
      fahnen: [{ an: [tuer + 500, hf, 1500], text: 'Terrassentür', dx: -20, dy: -60 }, { an: [x, a, zl], text: 'hier die Leuchte', dx: 90, dy: -60, ab: 1 }, { an: [x, a, zs], text: 'hier die Steckdose', dx: 90, dy: 40, ab: 2 }],
    },
    {
      titel: 'Senkrechten Strich ziehen', dauer: 8, kamera: mittel, ...OHNE,
      text: `Ihr steht draußen, die Terrassentür ist links, das Fenster rechts. Ab der Kante der Türöffnung ${cm(tuer - x)} cm nach rechts messen, unten und oben, und die Punkte mit der Wasserwaage verbinden. Gegenprobe: Bis zur Fensteröffnung bleiben ${cm(x - fenster)} cm.`,
      schnur: [{ ...riss, ab: 2.6 }],
      masse: [{ a: [tuer, a, 1900], b: [x, a, 1900], text: `${cm(tuer - x)} cm`, dy: -20, ab: 0.8 }, { a: [tuer, a, 420], b: [x, a, 420], text: `${cm(tuer - x)} cm`, dy: 22, ab: 1.6 }, { a: [x, a, 1500], b: [fenster, a, 1500], text: `${cm(x - fenster)} cm`, dy: -20, ab: 4 }],
    },
    {
      titel: 'Zwei Höhen anzeichnen', dauer: 8, ...OHNE, kamera: { pos: [x - 500, hf + 4000, 1700], ziel: [x + 60, hf, 1080], hochkant: { pos: [x - 300, hf + 3500, 1650], ziel: [x + 40, hf, 1080] } },
      text: `Wieder ab der Rohplatte messen, also ab dem Beton: ${bohr(zs)} cm für die Steckdose und ${bohr(zl)} cm für die Leuchte. Der fertige Boden im Haus liegt später 19 cm höher als der Beton.`,
      schnur: [riss, kreuz(zs, 1.2), kreuz(zl, 3)],
      masse: [{ a: [x + 90, a, ROH], b: [x + 90, a, zs], text: `${bohr(zs)} cm`, dx: -56, ab: 1 }, { a: [x + 210, a, ROH], b: [x + 210, a, zl], text: `${bohr(zl)} cm`, dx: -56, ab: 2.8 }],
      fahnen: [{ an: [x, a, zs], text: 'Steckdose', dx: 90, dy: -50, ab: 1.6 }, { an: [x, a, zl], text: 'Leuchte', dx: 90, dy: -40, ab: 3.4 }],
    },
    {
      titel: 'Löcher bohren', dauer: 7.5, kamera: nah(zs, 950), ...OHNE,
      text: 'Von außen mit dem langen Holzbohrer 14 mm durch die Holzfaserplatte bohren, erst unten, dann oben. Die Maschine hinten etwas tiefer halten: So steigt das Loch nach innen leicht an und es läuft kein Wasser hinein.',
      schnur: [riss, kreuz(zs, 0), ...scheibe([x, a, zs], 14, 1.4, 4), ...scheibe([x, a, zl], 14, 3.4, 4)],
      fahnen: [{ an: [x, a, zs], text: 'Loch 14 mm', dx: 100, dy: -70, ab: 1.6 }],
    },
    {
      titel: 'Kabel von innen durchschieben', dauer: 10, kamera: innen, ...drin,
      text: `Jetzt innen, im Wohnzimmer: oben das Kabel für die Leuchte (${L.nr}), unten das für die Steckdose (${S.nr}). Die beiden sehen gleich aus. Beschriftet deshalb jedes Ende sofort, sonst vertauscht der Elektrobetrieb später die Schalter.`,
      bewegungen: [{ b: L.k, start: 1, dauer: 2.2, von: [0, -520, 10] }, { b: S.k, start: 4, dauer: 2.2, von: [0, -520, 10] }],
      schnur: [...rolle(il, 85, 3.4, DICK), ...rolle(is, 85, 6.4, DICK)],
      fahnen: [{ an: il, text: `${L.nr} Leuchte`, chip: nr(L.k), dx: 90, dy: -70, ab: 3.4 }, { an: is, text: `${S.nr} Steckdose`, chip: nr(S.k), dx: 90, dy: 70, ab: 6.4 }],
    },
    {
      titel: 'Rest innen aufrollen', dauer: 6.5, kamera: innen, ...drin,
      text: 'Draußen bleiben 30 cm, innen alles andere. Nicht abschneiden, der Rest reicht bis zu den Schaltern neben der Terrassentür. Aufrollen und neben dem Loch anhängen.',
      schnur: [...rolle(il, 85, 0, DICK), ...rolle(is, 85, 0, DICK)], fahnen: [{ an: plus(il, [0, -90, -110]), text: '2,5 m', dx: -80, dy: 20 }, { an: plus(is, [0, -90, -110]), text: '2,5 m', dx: -80, dy: 40 }],
    },
    {
      titel: 'Oben grundieren und Manschette aufkleben', dauer: 10.5, kamera: nah(zl), ...OHNE,
      text: `Rund um das Loch abbürsten, 16 × 16 cm grundieren und warten, bis es klebrig ist. Dann das Kabelende durch die Manschette (${nr(L.ma)}) stecken, bis an die Wand schieben und von der Mitte nach außen fest andrücken.`,
      bewegungen: [{ b: L.ma, start: 4, dauer: 2.4, von: [0, 420, 0] }], schnur: [...loch, ...enden, ...grund(zl, 0.6)],
      fahnen: [{ an: [x - 80, a, zl - 80], text: 'Grundierung 16 × 16 cm', dx: 60, dy: 90, ab: 2 }, { an: [x - 50, a, zl + 50], text: 'rundum angedrückt', chip: nr(L.ma), dx: 90, dy: -70, ab: 6.8 }],
    },
    {
      titel: 'Unten genauso', dauer: 8, kamera: nah(zs), ...OHNE,
      text: 'Bei der Steckdose alles noch einmal: bürsten, grundieren, warten, Manschette aufkleben.',
      bewegungen: [{ b: S.ma, start: 2.6, dauer: 2.2, von: [0, 420, 0] }], schnur: [...loch, ...enden, ...grund(zs, 0.4)],
      fahnen: [{ an: [x - 50, a, zs + 50], text: 'rundum angedrückt', chip: nr(S.ma), dx: 90, dy: -70, ab: 5.2 }],
    },
    {
      titel: 'Kontrolle', dauer: 7, kamera: mittel, ...OHNE,
      text: 'Beide Manschetten kleben ohne Falten, beide Kabel sind beschriftet. Die offenen Enden mit einer kleinen Tüte und Klebeband vor Regen schützen.',
      schnur: enden, fahnen: [{ an: [x, a, zl + 60], text: `${L.nr} Leuchte`, dx: 90, dy: -60 }, { an: [x, a, zs + 60], text: `${S.nr} Steckdose`, dx: 90, dy: -50, ab: 0.8 }],
    },
  ]
}

/* ── DT.02 ── */
function montagebretter(D) {
  const { steckdose: S, leuchte: L, x, tuer, fenster, hf, vorn } = D, a = hf + 32, raus = (n) => [0, n, 0], bs = S.bretter[0], bl = L.bretter[0], kurz = S.latten[0], zs = S.bei(hf), zl = L.bei(hf)
  const nah = (z, r = 1150, dx = 0) => ({ pos: [x + dx - r * 0.4, hf + r, z + r * 0.35], ziel: [x + dx, hf, z] }), ganz = { pos: [x - 350, hf + 3600, 1750], ziel: [x + 60, hf, 1230], hochkant: { pos: [x - 300, hf + 3300, 1750], ziel: [x + 60, hf, 1230] } }
  const paar = D.lattung.filter(({ h }) => h[0][0] > x + 100 && h[0][1] < x + 300 && h[2][1] - h[2][0] > 2000), [links, rechts] = paar.map((q) => q.h[0]), amFenster = D.lattung.filter(({ h }) => Math.abs(h[0][0] - fenster) < 3)
  const basis = { ...OHNE, farbig: [S.k, L.k, S.ma, L.ma, ...paar.map((q) => q.b), ...amFenster.map((q) => q.b)] }
  const schrauben = (b, start, takt) => b.familie.orte.map((_, i) => ({ b, teil: i, start: start + i * takt, dauer: 0.7, von: raus(90) }))
  const S0 = [x, D.stummel, S.bei(D.stummel)], L0 = [x, D.stummel, L.bei(D.stummel)], enden = [...schwanz(S0, S0[1], 0, DICK), ...schwanz(L0, L0[1], 0, DICK)]
  const vor = 520, lochHoehe = (q, g) => g.bei(mitte(q.h[1])) - q.h[2][0], unten = (q) => ueber(q.h[2][0])
  const zeigen = (q, g, titel, kapitel, extra) => {
    const y = q.h[1][1] + vor + 2, [x0, x1] = q.h[0], [z0, z1] = q.h[2], lz = lochHoehe(q, g)
    return {
      titel, dauer: 9, kamera: { pos: [x - 200, hf + 1900, z0 + 420], ziel: [mitte(q.h[0]), y, z0 + 60] }, ...basis,
      text: `Ein Brett 4,5 × 14,5 cm (${nr(q.b)}) auf ${cm(x1 - x0)} cm schneiden. Loch 20 mm bohren: ${cm(x1 - x)} cm vom linken Ende, das zur Tür zeigt, und ${cm(lz)} cm über der Unterkante. ${extra}`,
      bewegungen: [{ b: q.b, start: 0.4, dauer: 1, von: raus(900), stationen: [{ start: 0.4, dauer: 1, lage: raus(vor) }, { kapitel, start: 1.4, dauer: 1.8, lage: raus(0) }] }],
      masse: [{ a: [x1, y, z1 + 30], b: [x, y, z1 + 30], text: `${cm(x1 - x)} cm`, dy: -18, ab: 2 }, { a: [x - 40, y, z0], b: [x - 40, y, z0 + lz], text: `${cm(lz)} cm`, dx: 48, ab: 3.2 }, { a: [x0, y, z0 - 30], b: [x1, y, z0 - 30], text: `${cm(x1 - x0)} cm`, dy: 20, ab: 1.4 }],
    }
  }
  const kap = [
    {
      titel: 'Zwei Latten stehen schon', dauer: 9, kamera: ganz, ...basis,
      text: `Links vom Kabel stehen zwei Latten dicht nebeneinander auf dem Ständer, ${cm(tuer - links[1])} bis ${cm(tuer - rechts[0])} cm neben der Türöffnung. Auf der rechten halten gleich die Montagebretter, auf der linken enden später die Fassadenbretter. So hat jede Schraube genug Holz.`,
      masse: [{ a: [tuer, a, 1500], b: [links[1], a, 1500], text: `${cm(tuer - links[1])} cm`, dy: -18, ab: 1 }],
      fahnen: [{ an: [mitte(links), a, 1850], text: 'für die Fassade', dx: -70, dy: -70, ab: 2 }, { an: [mitte(rechts), a, 1150], text: 'für die Montagebretter', dx: 100, dy: 70, ab: 3 }],
    },
    {
      titel: 'Eine kurze Latte unter dem Fenster', dauer: 9, kamera: nah(mitte(kurz.h[2]), 1150, -60), ...basis,
      text: `Eine Latte 3 × 5 cm (${nr(kurz.b)}) auf ${cm(kurz.h[2][1] - kurz.h[2][0])} cm schneiden und direkt links neben die Latte am Fenster stellen. Unterkante ${unten(kurz)} cm über der Rohplatte. Zwei Schrauben 6 × 140 (${nr(S.lv[0])}), 2 cm vom linken Rand, vorbohren.`,
      bewegungen: [{ b: kurz.b, start: 0.6, dauer: 1.2, von: raus(420) }, ...schrauben(S.lv[0], 2.2, 1)],
      masse: [{ a: [kurz.h[0][0] - 90, a, kurz.h[2][0]], b: [kurz.h[0][0] - 90, a, kurz.h[2][1]], text: `${cm(kurz.h[2][1] - kurz.h[2][0])} cm`, dx: 50, ab: 4.4 }],
      fahnen: [{ an: [mitte(kurz.h[0]) - 50, a, kurz.h[2][1] + 120], text: 'Latte am Fenster', dx: 70, dy: -70, ab: 1.4 }],
    },
    zeigen(bs, S, 'Brett für die Steckdose vorbereiten', 3, 'Die Oberkante 5 Grad schräg sägen, vorn 4 mm niedriger als hinten.'),
    {
      titel: 'Unteres Brett anschrauben', dauer: 10, kamera: nah(mitte(bs.h[2]), 1150), ...basis,
      text: `Kabel ${S.nr} durch das Loch stecken und das Brett an die Latten schieben. Unterkante ${unten(bs)} cm über der Rohplatte, linkes Ende ${cm(tuer - bs.h[0][1])} cm neben der Türöffnung. Waage anlegen, dann links und rechts je zwei Schrauben 4,5 × 70 (${nr(S.bv[0])}), vorbohren.`,
      bewegungen: schrauben(S.bv[0], 4, 0.9), fahnen: [{ an: [bs.h[0][0] + 3, vorn, bs.h[2][0] + 2], text: `Unterkante ${unten(bs)} cm`, dx: 70, dy: 70, ab: 3.4 }],
    },
    zeigen(bl, L, 'Brett für die Leuchte vorbereiten', 5, 'Auch hier die Oberkante schräg sägen. Dieses Brett ist länger und reicht bis zum Fenster.'),
    {
      titel: 'Oberes Brett anschrauben', dauer: 10, kamera: nah(mitte(bl.h[2]), 1150), ...basis,
      text: `Kabel ${L.nr} durchfädeln. Unterkante ${unten(bl)} cm über der Rohplatte, links genau über dem unteren Brett, rechts bleiben 4 mm bis zum Laibungsbrett des Fensters. Waage anlegen und wieder vier Schrauben.`,
      bewegungen: schrauben(L.bv[0], 4, 0.9), fahnen: [{ an: [bl.h[0][1] - 40, vorn, bl.h[2][0] + 2], text: `Unterkante ${unten(bl)} cm`, dx: -60, dy: 80, ab: 3.4 }, { an: [bl.h[0][0], vorn, mitte(bl.h[2])], text: '4 mm Luft', dx: 80, dy: -50, ab: 4 }],
    },
    {
      titel: 'So kommt später die Fassade', dauer: 8, kamera: ganz, ...basis,
      text: 'Links enden die Fassadenbretter auf der freien Latte. Unten geht es rechts neben dem Montagebrett weiter, geschraubt auf die Latte am Fenster. Das Brett genau an der Oberkante bekommt unten einen Ausschnitt und läuft darüber durch.',
      fahnen: [{ an: [mitte(links), a, zl - 160], text: 'hier enden die Bretter', dx: -60, dy: 80, ab: 0.6 }, { an: [mitte(kurz.h[0]) - 50, a, zs + 10], text: 'hier geht es weiter', dx: 60, dy: -90, ab: 1.6 }],
    },
    {
      titel: 'Kontrolle', dauer: 7, kamera: ganz, ...basis,
      text: 'Beide Bretter liegen in der Waage und wackeln nicht. Die Kabel schauen heraus und sind nirgends eingeklemmt. Enden wieder gegen Regen einpacken.',
      fahnen: [{ an: [x, vorn, L.bei(vorn)], text: `${L.nr} Leuchte`, chip: nr(L.k), dx: 80, dy: -70 }, { an: [x, vorn, S.bei(vorn)], text: `${S.nr} Steckdose`, chip: nr(S.k), dx: 80, dy: 70, ab: 0.6 }],
    },
  ]
  const faedeln = { 3: [S0, 3.2, L0], 5: [L0, 3.2, S0] }
  kap.forEach((k, i) => { const f = faedeln[i]; k.schnur = f ? [...gerade(f[0], f[1], DICK), ...schwanz(f[0], f[0][1], f[1], DICK), ...schwanz(f[2], f[2][1], 0, DICK)] : enden })
  return kap
}

/* ── DT.03 ── */
function innenKleben(D, exp) {
  const { steckdose: S, leuchte: L, x, tuer, waende } = D, y = S.innen, a = y - 2, zs = S.bei(y), zl = L.bei(y), is = [x, y, zs], il = [x, y, zl]
  const raum = { pos: [x + 700, y - 3500, 1750], ziel: [x + 200, y, 1250], hochkant: { pos: [x + 500, y - 3400, 1750], ziel: [x + 150, y, 1250] } }, nah = (z) => ({ pos: [x + 420, y - 760, z + 270], ziel: [x, y, z - 20] })
  const rollen = [...rolle(is, 85, 0, DICK), ...rolle(il, 85, 0, DICK)], frei = [...schwanzInnen(is, DICK), ...schwanzInnen(il, DICK)], loch = [...scheibe([x, a, zs], 14, 0), ...scheibe([x, a, zl], 14, 0)]
  const wege = [L, S].filter((g) => g.kabelInnen).map((g) => kabelWeg(g.kabelInnen, exp).p.map(D.R))
  const kap = [
    {
      titel: 'Hier arbeitet ihr', dauer: 8, schnitt: waende, kamera: raum, schnur: [...loch, ...rollen],
      text: `Das ist das Wohnzimmer, rechts ist die Terrassentür, links das Fenster. Die zwei Kabel habt ihr beim Setzen der OSB durchgefädelt. Sie kommen ${cm(tuer - x)} cm neben der Türöffnung heraus.`,
      masse: [{ a: [tuer, a, 1500], b: [x, a, 1500], text: `${cm(tuer - x)} cm`, dy: -20, ab: 1.4 }],
      fahnen: [{ an: il, text: `${L.nr} Leuchte`, dx: -80, dy: -60, ab: 0.4 }, { an: is, text: `${S.nr} Steckdose`, dx: -80, dy: 80, ab: 0.8 }],
    },
    ...[[L, zl, 'Manschette für das Leuchtenkabel', `Staub abfegen, das Kabel durch die Manschette (${nr(L.mi)}) ziehen, bis an die OSB schieben und fest andrücken. Ohne Manschette zieht hier warme Raumluft in die Dämmung und wird dort zu Wasser.`], [S, zs, 'Manschette für die Steckdose', 'Unten genauso. Danach beide Kabel wieder aufrollen und anhängen.']].map(([g, z, titel, text]) => ({
      titel, dauer: 8, schnitt: waende, kamera: nah(z), schnur: [...loch, ...frei], text,
      bewegungen: [{ b: g.mi, start: 1, dauer: 2.2, von: [0, -420, 0] }], fahnen: [{ an: [x + 50, a, z + 50], text: 'klebt rundum', chip: nr(g.mi), dx: 90, dy: -70, ab: 3.6 }],
    })),
  ]
  if (wege.length === 2) kap.push({
    titel: 'So geht es weiter', dauer: 9, schnitt: waende, kamera: raum, schnur: wege.flatMap((p, i) => linie(p, i ? '#1d5fa8' : '#b3541e', 13, 0.8 + i * 2)),
    text: 'Das passiert erst mit den Latten der Installationsebene: Das Kabel der Leuchte läuft an der Latte nach unten, das der Steckdose nach oben. Beide enden auf Schalterhöhe, jedes an seinem eigenen Schalter.',
    fahnen: [{ an: wege[0].at(-1), text: 'Lichtschalter', dx: 60, dy: -90, ab: 2 }, { an: wege[1].at(-1), text: 'Schalter für die Steckdose', dx: -20, dy: 100, ab: 4 }],
  })
  return kap
}

/* ── DT.04 ── */
function geraete(D) {
  const { steckdose: S, leuchte: L, x, vorn, H } = D, h = H(L.gehaeuse), s = H(S.gehaeuse), zl = mitte(h[2]), zs = mitte(s[2]), el = [x, vorn + 30, L.bei(vorn + 30)], es = [x, vorn + 30, S.bei(vorn + 30)]
  const weit = { pos: [x + 300, vorn + 4000, 1750], ziel: [x + 80, vorn, 1200], hochkant: { pos: [x + 200, vorn + 3500, 1750], ziel: [x + 60, vorn, 1200] } }, nah = (z, r = 620) => ({ pos: [x - r * 0.5, vorn + r, z + r * 0.35], ziel: [x, vorn, z] })
  const ziel = (o, i) => plus(o, [(i - 1) * 34, 22, -26]), adern = (o) => ['#7a4a21', '#2f6fd0', '#3f9a3a'].flatMap((f, i) => linie([o, plus(o, [(i - 1) * 17, 26, -10]), ziel(o, i)], f, 4, 1 + i * 0.7))
  const klemmen = (o) => ['L', 'N', 'Erdung'].map((t, i) => ({ an: ziel(o, i), text: t, dx: (1 - i) * 90, dy: 70, ab: 1.4 + i * 0.7 }))
  const schraube = (b, start) => b.familie.orte.map((_, i) => ({ b, teil: i, start: start + i, dauer: 0.8, von: [0, 80, 0] }))
  const kL = [x, D.stummel, L.bei(D.stummel)], kS = [x, D.stummel, S.bei(D.stummel)], hS = schwanz(kS, kS[1], 0, DICK)
  const kap = [
    {
      titel: 'Sicherung aus, dann erst anfangen', dauer: 8, kamera: weit,
      text: 'Diesen Schritt macht euer Elektrobetrieb: Beide Kabel führen 230 Volt. Sicherung ausschalten, gegen Einschalten sichern und an den Adern messen, ob wirklich keine Spannung mehr da ist.',
      fahnen: [{ an: el, text: '230 Volt', dx: 90, dy: -60, ab: 0.6 }, { an: es, text: '230 Volt', dx: 90, dy: 40, ab: 1.4 }],
    },
    {
      titel: 'Halter der Leuchte', dauer: 9, kamera: nah(zl),
      text: `Kabel ${L.nr} durch das Loch im Halter (${nr(L.halter)}) stecken, Halter mittig ansetzen und mit der kleinen Waage ausrichten. Zwei Edelstahlschrauben 4,5 × 40 (${nr(L.schrauben)}) ins Montagebrett.`,
      bewegungen: [{ b: L.halter, start: 0.6, dauer: 1.6, von: [0, 320, 0] }, ...schraube(L.schrauben, 3.2)], fahnen: [{ an: [x - 60, vorn + 4, zl + 30], text: 'waagerecht', chip: nr(L.halter), dx: 80, dy: -80, ab: 2.6 }],
    },
    {
      titel: 'Drei Adern anklemmen', dauer: 8.5, kamera: nah(zl, 420), schnur: adern(el),
      text: 'Kabel auf 10 cm kürzen und abmanteln. Braun gehört an L, Blau an N, Grüngelb an das Zeichen für die Erdung. An jeder Ader einmal ziehen: Sie darf nicht herausrutschen.', fahnen: klemmen(el),
    },
    {
      titel: 'Gehäuse aufsetzen und abdichten', dauer: 10.5, kamera: nah(zl, 760),
      text: 'Gehäuse aufschieben und seitlich festschrauben. Dann eine dünne Fuge Silikon oben und an beiden Seiten zwischen Gehäuse und Holz ziehen. Unten bleibt offen, damit Wasser wieder herauskommt. Diese Leuchte hat keinen Bewegungsmelder.',
      bewegungen: [L.gehaeuse, L.licht].map((b) => ({ b, start: 0.8, dauer: 2, von: [0, 380, 0] })),
      schnur: linie([[h[0][0] - 2, vorn + 3, h[2][0] + 6], [h[0][0] - 2, vorn + 3, h[2][1] + 2], [h[0][1] + 2, vorn + 3, h[2][1] + 2], [h[0][1] + 2, vorn + 3, h[2][0] + 6]], '#f2f2ee', 6).map((q, i) => ({ ...q, ab: 4 + i })),
      fahnen: [{ an: [x - 80, h[1][1], h[2][1] - 20], text: 'Gehäuse', chip: nr(L.gehaeuse), dx: 90, dy: -60, ab: 3 }, { an: [x + 60, vorn + 3, h[2][1]], text: 'Silikon', dx: -70, dy: -70, ab: 5.4 }],
    },
    {
      titel: 'Bodenplatte der Steckdose', dauer: 9, kamera: nah(zs, 640),
      text: `Kabel ${S.nr} durch die Gummidichtung in der Bodenplatte (${nr(S.halter)}) stecken. Die Dichtung nicht weglassen und nicht zu weit aufschneiden, sonst läuft Regen in die Dose. Waagerecht ausrichten, zwei Edelstahlschrauben.`,
      bewegungen: [{ b: S.halter, start: 0.6, dauer: 1.6, von: [0, 320, 0] }, ...schraube(S.schrauben, 3.2)], fahnen: [{ an: es, text: 'Gummidichtung', dx: 90, dy: 70, ab: 2.4 }],
    },
    {
      titel: 'Wieder drei Adern', dauer: 8.5, kamera: nah(zs, 420), schnur: adern(es),
      text: 'Gleiche Farben, gleiche Klemmen: Braun an L, Blau an N, Grüngelb an die Erdung. Die Erdung schützt euch, wenn ein Gerät im Garten kaputt ist. Sie muss besonders fest sitzen.', fahnen: klemmen(es),
    },
    {
      titel: 'Gehäuse mit Klappdeckeln', dauer: 8.5, kamera: nah(zs, 700),
      text: `Gehäuse (${nr(S.gehaeuse)}) aufsetzen und verschrauben. Jeder der zwei Deckel hat eine Feder und muss von selbst zufallen. Nur mit geschlossenen Deckeln ist die Dose vor Regen geschützt.`,
      bewegungen: [S.gehaeuse, S.licht].map((b) => ({ b, start: 0.8, dauer: 1.8, von: [0, 340, 0] })), fahnen: [{ an: [x - 35, s[1][1] + 15, zs + 10], text: 'Klappdeckel', chip: nr(S.licht), dx: 90, dy: -70, ab: 3 }],
    },
    {
      titel: 'Einschalten und prüfen', dauer: 8.5, kamera: weit,
      text: `Sicherung ein. Innen an der Terrassentür schaltet ein Schalter das Licht, der andere die Steckdose. Dann im Zählerschrank den Prüfknopf am Fehlerstromschutz drücken: Er muss sofort auslösen. Mitte der Leuchte ${cm(zl - 175)} cm, Mitte der Steckdose ${cm(zs - 175)} cm über dem fertigen Boden im Haus.`,
      fahnen: [{ an: [x, h[1][1], zl], text: 'Leuchte', chip: nr(L.gehaeuse), dx: 90, dy: -60 }, { an: [x, s[1][1], zs], text: 'Steckdose', chip: nr(S.gehaeuse), dx: 90, dy: -60, ab: 0.8 }],
    },
  ]
  const hinzu = [[...hS, ...schwanz(kL, kL[1], 0, DICK)], [...hS, ...gerade(kL, kap[1].dauer, DICK)], hS, hS, gerade(kS, kap[4].dauer, DICK)]
  hinzu.forEach((l, i) => { kap[i].schnur = [...(kap[i].schnur || []), ...l] })
  return kap
}

const BUCH = { 'DT.01': loecher, 'DT.02': montagebretter, 'DT.03': innenKleben, 'DT.04': geraete }
/** Türen und Fenster bleiben farbig, an ihnen orientiert man sich */
const ORT = (b) => TUER.test(b.rolle) || /^(HST|HSF|HSG|FEN|FFL|FGL)$/.test(b.rolle)
/** @returns {{kapitel: object[]}|null} */
export function terrasseRegie(step, exp) {
  const D = BUCH[step.id] && draussen(exp, 'DT')
  if (!D) return null
  const kapitel = zurueck(BUCH[step.id](D, exp)), vor = exp.bauteile.filter((b) => (b.modul === 'DT' && b.schritt < step.id) || ORT(b))
  for (const k of kapitel) k.farbig = [...(k.farbig || []), ...vor]
  return { kapitel }
}
/** für das Verzeichnis der Haus-Szene (dachRegie.js) */
export const DREHBUCH_TERRASSE = { 'DT.01': (step, teile, haus, alle, exp) => terrasseRegie(step, exp), 'DT.02': (step, teile, haus, alle, exp) => terrasseRegie(step, exp) }
