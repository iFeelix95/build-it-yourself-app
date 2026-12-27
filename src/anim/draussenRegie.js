/**
 * Drehbuch Leuchte und Klingel am Eingang (Modul DR, hsb_draussen.py). DR.01 Löcher und Kabel und DR.02 Montagebretter spielen in der
 * Haus-Szene zwischen Haustür und Fassade, DR.03 (innen abkleben) und DR.04 (Geräte) in der eigenen Szene. Alle Maße aus den Bauteilen, Revit-mm.
 * Die Terrasse (Modul DT, terrasseRegie.js) liegt genau gegenüber: Um 180 Grad gedreht ist auch dort die Tür links und die Fassade zeigt nach +y.
 * draussen(exp, 'DT') liefert deshalb gedrehte Maße, zurueck() dreht das fertige Drehbuch wieder an seinen Platz.
 */
import { cm } from './stepPlan.js'
import { raender } from './regieHilfe.js'
import { kreis, strich } from './trinkwasserRegie.js'
import { kabelWeg } from './elektroRegie.js'
import { bogen } from './bauBild.js'

export const ROH = -15
/** Drehung um die Hochachse, für Punkte und Richtungen; doppelt angewendet hebt sie sich auf */
export const gedreht = ([x, y, z]) => [-x, -y, z]
const gleich = (p) => p
const huelle = (b, R = gleich) => { const h = raender(b), e = [0, 1].map((n) => R([0, 1, 2].map((i) => (n ? Math.max(...h.map((c) => c[i][1])) : Math.min(...h.map((c) => c[i][0])))))); return [0, 1, 2].map((i) => [Math.min(e[0][i], e[1][i]), Math.max(e[0][i], e[1][i])]) }
export const plus = (a, b, f = 1) => a.map((v, i) => v + b[i] * f)
const NAMEN = { DR: ['Klingel', 'Leuchte'], DT: ['Steckdose', 'Leuchte'] }, WAENDE = { DR: ['W1', 'W2'], DT: ['W3', 'W5'] }

/** Einbaupunkte einer Schraubengruppe */
export const punkte = (b) => b.familie.orte.map((o) => o.slice(1, 4))
const fertig = { DR: new WeakMap(), DT: new WeakMap() }
/** Alles zum Eingang (DR) oder zur Terrasse (DT) oder null ohne Teile im Export; g = von unten nach oben */
export function draussen(exp, modul = 'DR') {
  if (!fertig[modul].has(exp)) fertig[modul].set(exp, lesen(exp, modul))
  return fertig[modul].get(exp)
}
function lesen(exp, modul) {
  const R = modul === 'DT' ? gedreht : gleich, H = (b) => huelle(b, R), zVon = (b) => { const h = H(b)[2]; return (h[0] + h[1]) / 2 }
  const art = (r) => exp.bauteile.filter((b) => b.rolle === r && b.modul === modul).sort((p, q) => zVon(p) - zVon(q)), kabel = art('DRK')
  if (kabel.length !== 2) return null
  const grenze = (zVon(kabel[0]) + zVon(kabel[1])) / 2 + 60, erster = (b) => R(punkte(b)[0])[0]
  const g = kabel.map((k, i) => {
    const hier = (r) => art(r).filter((b) => zVon(b) > grenze === !!i), bretter = hier('DRB').map((b) => ({ b, h: H(b) })), latten = hier('DRL').map((b) => ({ b, h: H(b) })).sort((p, q) => q.h[0][0] - p.h[0][0])
    const w = kabelWeg(k, exp).p.map(R), [a, e] = [w[0], w[w.length - 1]], bei = (y) => a[2] + ((e[2] - a[2]) * (y - a[1])) / (e[1] - a[1]), nr = (k.familie.orte[0][0].match(/K\d+$/) || [])[0]
    return {
      name: NAMEN[modul][i], k, nr, bei, x: a[0], ende: a, stummel: e[1], innen: H(hier('DRI')[0])[1][1], ma: hier('DRA')[0], mi: hier('DRI')[0], latten, lv: hier('DRV').sort((p, q) => erster(q) - erster(p)), bretter, bv: hier('DRX'),
      halter: hier('DRH')[0], gehaeuse: hier('DRG')[0], licht: hier('DRS')[0], sensor: hier('DRM')[0], schrauben: hier('DRU')[0], brett: [bretter[0].h[0], bretter[0].h[1], [bretter[0].h[2][0], bretter[bretter.length - 1].h[2][1]]],
      kabelInnen: exp.bauteile.find((b) => b.rolle === 'ELK' && new RegExp(`-AW[NOSW]-${nr}$`).test(b.familie.orte[0][0])),
    }
  })
  const x = g[0].x, vorn = g[0].brett[1][1], hf = g[0].brett[1][0] - 30
  /** senkrechte Fassadenlatten derselben Seite, von der Tür weg sortiert */
  const lattung = exp.bauteile.filter((b) => b.rolle === 'FLA').map((b) => ({ b, h: H(b) })).filter(({ h }) => h[1][0] > hf - 5 && h[1][1] < hf + 40).sort((p, q) => q.h[0][1] - p.h[0][1])
  const tuer = modul === 'DR' ? g[0].brett[0][1] + 4 : Math.min(...lattung.map((q) => q.h[0][1]).filter((v) => v > x + 300))
  return { modul, R, H, waende: WAENDE[modul], g, klingel: g[0], steckdose: g[0], leuchte: g[1], stummel: g[0].stummel, x, tuer, fenster: g[1].brett[0][0] - 4, lattung, hf, vorn }
}
/** Drehbuch aus gedrehten Maßen an seinen Platz drehen: Kameras, Linien, Maße, Fahnen und Bewegungen */
export function zurueck(kapitel) {
  const kam = (k) => k && { ...k, pos: gedreht(k.pos), ziel: gedreht(k.ziel), ...(k.hochkant ? { hochkant: kam(k.hochkant) } : {}) }
  const punkt = (o, ...n) => { const q = { ...o }; for (const i of n) if (q[i]) q[i] = gedreht(q[i]); return q }
  return kapitel.map((k) => ({
    ...k, kamera: kam(k.kamera), ...(k.schnur ? { schnur: k.schnur.map((q) => punkt(q, 'a', 'b')) } : {}), ...(k.masse ? { masse: k.masse.map((q) => punkt(q, 'a', 'b')) } : {}), ...(k.fahnen ? { fahnen: k.fahnen.map((q) => punkt(q, 'an')) } : {}),
    ...(k.bewegungen ? { bewegungen: k.bewegungen.map((q) => ({ ...punkt(q, 'von'), ...(q.stationen ? { stationen: q.stationen.map((c) => punkt(c, 'lage')) } : {}) })) } : {}),
  }))
}

const KABEL = '#8b8f92'
/** Kabelende, das außen herunterhängt, bzw. aufgerollter Rest innen (Hilfslinien, der Rest des Kabels ist noch nicht verlegt) */
export const linie = (p, farbe, breit, ab = 0) => p.slice(1).map((q, i) => ({ a: p[i], b: q, breit, rund: true, farbe, ab }))
export const schwanz = (o, y, ab, dick) => linie(bogen([[0, 0, 0], [0, 80, -4], [0, 84, -200]], 55).map((q) => plus([o[0], y, o[2]], q)), KABEL, dick, ab)
/** Beim Auffädeln steht das Ende gerade ab und fällt erst danach herunter: gerade bis Sekunde `bis`, dann hängend */
export const gerade = (o, bis, dick) => [{ a: o, b: plus(o, [0, 270, -14]), breit: dick, rund: true, farbe: KABEL, ab: 0, bis }]
export const rolle = (o, r, ab, dick, v = -1) => { const m = plus(o, [0, v * 90, 0]), w = (i) => (i / 24) * Math.PI * 2; return [...linie([o, plus(o, [0, v * 60, -12]), plus(m, [0, 0, -30])], KABEL, dick, ab), ...[0, 1, 2].flatMap((n) => linie(Array.from({ length: 25 }, (_, i) => plus(m, [r * Math.sin(w(i)), n * v * 9, -30 - r + r * Math.cos(w(i))])), KABEL, dick, ab))] }
/** gefülltes Bohrloch aus dunklen Streifen */
export const scheibe = ([x, y, z], d, ab, vor = 0, n = 7) => Array.from({ length: n }, (_, i) => { const h = ((i + 0.5) / n - 0.5) * d, w = Math.sqrt(d * d / 4 - h * h); return { a: [x - w, y + vor, z + h], b: [x + w, y + vor, z + h], breit: d / n + 1, dunkel: true, ab } })
export const ueber = (z) => cm(z - ROH), bohr = (z) => cm(Math.round((z - ROH) / 5) * 5)
export const OHNE = { ohne: ['Süd', 'West', 'Nord', 'Ost'] } // Gerüst weglassen

/* ── DR.01 ── */
function loecher(D) {
  const { klingel: K, leuchte: L, x, tuer, hf } = D, a = hf + 2, zk = K.bei(hf), zl = L.bei(hf), nr = (b) => b.buchstabe
  const weit = { pos: [x + 900, hf + 5200, 1900], ziel: [x + 420, hf, 1180], hochkant: { pos: [x + 500, hf + 4300, 1800], ziel: [x + 250, hf, 1350] } }
  const mittel = { pos: [x - 350, hf + 2700, 1950], ziel: [x + 40, hf, 1560], hochkant: { pos: [x - 250, hf + 2000, 1850], ziel: [x + 30, hf, 1480] } }
  const nah = (z, r = 760) => ({ pos: [x - r * 0.55, hf + r, z + r * 0.35], ziel: [x, hf, z - 20] })
  const innen = { pos: [x + 900, K.innen - 2300, 2050], ziel: [x + 60, K.innen, 1780], hochkant: { pos: [x + 500, K.innen - 1750, 1950], ziel: [x + 40, K.innen, 1750] } }
  const drin = { ...OHNE, waende: ['W1', 'W2'] }, riss = strich([x, a, 1350], [x, a, 2330], 0, 4), dK = 7, dL = 8.2, kreuz = (z, ab) => strich([x - 45, a, z], [x + 45, a, z], ab, 4)
  const loch = [...scheibe([x, a, zk], 14, 0), ...scheibe([x, a, zl], 14, 0)], tk = [x, hf + 105, K.bei(hf + 105)], tl = [x, hf + 105, L.bei(hf + 105)], ik = K.ende, il = L.ende
  const enden = (ab = 0) => [...schwanz(tk, tk[1], ab, dK), ...schwanz(tl, tl[1], ab, dL)], rollen = (ab = 0) => [...rolle(ik, 85, ab, dK), ...rolle(il, 85, ab, dL)]
  return [
    {
      titel: 'Was ihr vorhabt', dauer: 8, kamera: weit, ...OHNE,
      text: 'Neben der Haustür kommen eine Leuchte mit Bewegungsmelder und eine Klingel mit Sprechstelle. Die Haustür steht schon, die Fassade fehlt noch. Genau jetzt gehen die zwei Kabel durch die Wand: Später kämt ihr an die Abdichtung nicht mehr heran.',
      schnur: [...kreis([x, a, zl], [1, 0, 0], [0, 0, 1], 90, 1), ...kreis([x, a, zk], [1, 0, 0], [0, 0, 1], 90, 2)],
      fahnen: [{ an: [tuer + 500, hf, 1500], text: 'Haustür', dx: -40, dy: -60 }, { an: [x, a, zl], text: 'hier die Leuchte', dx: 100, dy: -50, ab: 1 }, { an: [x, a, zk], text: 'hier die Klingel', dx: 100, dy: 50, ab: 2 }],
    },
    {
      titel: 'Senkrechten Strich ziehen', dauer: 7, kamera: mittel, ...OHNE,
      text: `Ihr steht draußen, die Haustür ist links. Ab der Kante der Türöffnung ${cm(tuer - x)} cm nach rechts messen, unten und oben. Beide Punkte mit der Wasserwaage zu einem senkrechten Strich verbinden. Hier steht in der Wand kein Ständer.`,
      schnur: [{ ...riss, ab: 2.6 }],
      masse: [{ a: [tuer, a, 2300], b: [x, a, 2300], text: `${cm(tuer - x)} cm`, dy: -20, ab: 0.8 }, { a: [tuer, a, 1370], b: [x, a, 1370], text: `${cm(tuer - x)} cm`, dy: 22, ab: 1.6 }],
    },
    {
      titel: 'Zwei Höhen anzeichnen', dauer: 8, ...OHNE, kamera: { pos: [x - 700, hf + 4000, 1700], ziel: [x + 60, hf, 1080], hochkant: { pos: [x - 400, hf + 3300, 1650], ziel: [x + 40, hf, 1080] } },
      text: `Gemessen wird ab der Rohplatte, also ab dem Beton: ${bohr(zk)} cm für die Klingel und ${bohr(zl)} cm für die Leuchte. Der fertige Boden im Haus liegt später 19 cm höher als der Beton.`,
      schnur: [riss, kreuz(zk, 1.2), kreuz(zl, 3)],
      masse: [{ a: [x - 90, a, ROH], b: [x - 90, a, zk], text: `${bohr(zk)} cm`, dx: 56, ab: 1 }, { a: [x - 210, a, ROH], b: [x - 210, a, zl], text: `${bohr(zl)} cm`, dx: 56, ab: 2.8 }],
      fahnen: [{ an: [x, a, zk], text: 'Klingel', dx: -90, dy: -40, ab: 1.6 }, { an: [x, a, zl], text: 'Leuchte', dx: -90, dy: -40, ab: 3.4 }],
    },
    {
      titel: 'Löcher bohren', dauer: 8, kamera: nah(zl, 900), ...OHNE,
      text: 'Von außen mit dem langen Holzbohrer 14 mm durch die Holzfaserplatte bohren. Dahinter ist das Gefach noch leer. Die Maschine dabei hinten etwas tiefer halten: So steigt das Loch nach innen leicht an und es läuft kein Wasser hinein.',
      schnur: [riss, kreuz(zl, 0), ...scheibe([x, a, zl], 14, 1.4, 4), ...scheibe([x, a, zk], 14, 3.4, 4)],
      fahnen: [{ an: [x, a, zl], text: 'Loch 14 mm', dx: 100, dy: -70, ab: 1.6 }],
    },
    {
      titel: 'Kabel von innen durchschieben', dauer: 10, kamera: innen, ...drin,
      text: `Jetzt innen, im Windfang: Oben kommt das Kabel für die Leuchte hinein (${L.nr}, 3 Adern), unten die dünnere Klingelleitung (${K.nr}, 4 Adern). Beide so weit durchschieben, bis draußen 30 cm heraushängen. Enden sofort beschriften.`,
      bewegungen: [{ b: L.k, start: 1, dauer: 2.2, von: [0, -520, 10] }, { b: K.k, start: 4, dauer: 2.2, von: [0, -520, 10] }],
      schnur: [...rolle(il, 85, 3.4, dL), ...rolle(ik, 85, 6.4, dK)],
      fahnen: [{ an: il, text: `${L.nr} Leuchte`, chip: nr(L.k), dx: 110, dy: -70, ab: 3.4 }, { an: ik, text: `${K.nr} Klingel`, chip: nr(K.k), dx: 110, dy: 70, ab: 6.4 }],
    },
    {
      titel: 'Rest innen aufrollen', dauer: 6.5, kamera: innen, ...drin,
      text: 'Den Rest nicht abschneiden, er reicht bis zum Schalter und zur Sprechstelle. Aufrollen und neben dem Loch anhängen. Wenn später die OSB kommt, fädelt ihr beide Kabel durch die Platte.',
      schnur: rollen(), fahnen: [{ an: plus(il, [0, -90, -110]), text: '5 m', dx: -90, dy: 20 }, { an: plus(ik, [0, -90, -110]), text: '6 m', dx: -90, dy: 40 }],
    },
    {
      titel: 'Grundierung aufstreichen', dauer: 7, kamera: nah(zl), ...OHNE,
      text: 'Wieder draußen: Die Holzfaserplatte ist rau und staubig, darauf hält kein Kleber. Abbürsten und rund um das Loch ein Quadrat von 16 cm mit der Grundierung streichen. Warten, bis sie sich klebrig anfühlt.',
      schnur: [...loch, ...enden(), ...[[-80, -80, 80, -80], [80, -80, 80, 80], [80, 80, -80, 80], [-80, 80, -80, -80]].map(([p, q, r, s], i) => strich([x + p, a, zl + q], [x + r, a, zl + s], 1 + i * 0.5, 5))],
      masse: [{ a: [x - 80, a, zl + 100], b: [x + 80, a, zl + 100], text: '16 cm', dy: -18, ab: 3 }],
    },
    {
      titel: 'Manschette außen aufkleben', dauer: 9.5, kamera: nah(zl), ...OHNE,
      text: `Das Kabelende durch die Manschette (${nr(L.ma)}) stecken. Der Gummi in der Mitte ist enger als das Kabel und schließt dicht. Bis an die Wand schieben, Schutzpapier abziehen, von der Mitte nach außen fest andrücken.`,
      bewegungen: [{ b: L.ma, start: 1, dauer: 2.4, von: [0, 420, 0] }], schnur: [...loch, ...enden()],
      fahnen: [{ an: [x - 50, a, zl + 50], text: 'rundum angedrückt', chip: nr(L.ma), dx: 100, dy: -70, ab: 3.8 }],
    },
    {
      titel: 'Klingelkabel genauso', dauer: 7.5, kamera: nah(zk, 900), ...OHNE,
      text: 'Bei der Klingel wiederholt ihr alles: bürsten, grundieren, warten, Manschette aufkleben.',
      bewegungen: [{ b: K.ma, start: 1, dauer: 2.2, von: [0, 420, 0] }], schnur: [...loch, ...enden()],
      fahnen: [{ an: [x - 50, a, zk + 50], text: 'Klingel', chip: nr(K.ma), dx: 100, dy: -60, ab: 3.4 }],
    },
    {
      titel: 'Kontrolle', dauer: 7, kamera: mittel, ...OHNE,
      text: 'Beide Manschetten kleben ohne Falten. Zieht leicht am Kabel: Der Gummi bewegt sich mit und bleibt dicht. Die offenen Enden mit einer kleinen Tüte und Klebeband vor Regen schützen.',
      schnur: enden(), fahnen: [{ an: [x, a, zl + 60], text: 'dicht', dx: 90, dy: -60 }, { an: [x, a, zk + 60], text: 'dicht', dx: 90, dy: -40, ab: 0.8 }, { an: plus(tk, [0, -20, -180]), text: '30 cm bleiben draußen', dx: 90, dy: 70, ab: 1.6 }],
    },
  ]
}

/* ── DR.02 ── */
function montagebretter(D, exp) {
  const { klingel: K, leuchte: L, x, tuer, hf, vorn } = D, nr = (b) => b.buchstabe, b0 = K.brett[0], a = hf + 32, lat = (g) => g.latten.map((q) => q.h), raus = (n) => [0, n, 0]
  const mittel = { pos: [x - 420, hf + 2500, 1950], ziel: [x - 40, hf, 1800], hochkant: { pos: [x - 300, hf + 2000, 1900], ziel: [x - 30, hf, 1760] } }, nah = (z, r = 1150) => ({ pos: [x - r * 0.5, hf + r, z + r * 0.3], ziel: [x - 20, hf, z] })
  const tuerLatte = (D.lattung.find(({ h }) => Math.abs(h[0][1] - tuer) < 3) || {}).b
  const [l1, l2] = lat(K), [m1] = lat(L), farbig = [K.k, L.k, K.ma, L.ma, tuerLatte].filter(Boolean), basis = { ...OHNE, farbig }, zu = K.bretter[0], zo = K.bretter[1], lb = L.bretter[0]
  const schrauben = (b, start, takt, n = b.familie.orte.length) => Array.from({ length: n }, (_, i) => ({ b, teil: i, start: start + i * takt, dauer: 0.7, von: raus(90) }))
  const latte = (g, i, start) => [{ b: g.latten[i].b, start, dauer: 1, von: raus(420) }, ...schrauben(g.lv[i], start + 1.2, 0.8)]
  const lz = (q, g) => g.bei((q.h[1][0] + q.h[1][1]) / 2) - q.h[2][0], vor = 520, brettVor = (q) => ({ x0: q.h[0][0], x1: q.h[0][1], y: q.h[1][1] + vor + 2, z0: q.h[2][0], z1: q.h[2][1] })
  const V = brettVor(zu), W = brettVor(lb), K0 = [x, D.stummel, K.bei(D.stummel)], L0 = [x, D.stummel, L.bei(D.stummel)], enden = [...schwanz(K0, K0[1], 0, 7), ...schwanz(L0, L0[1], 0, 8.2)]
  const kap = [
    {
      titel: 'Warum ein Montagebrett', dauer: 8, kamera: mittel, ...basis,
      text: 'Die Fassadenbretter sind nur 19 mm dick und stehen schräg. Daran hält kein Gerät und nichts wird gerade. Deshalb kommen jetzt Bretter von 45 mm dahin, wo Leuchte und Klingel sitzen. Die Fassade endet später sauber an ihnen.',
      fahnen: [{ an: [tuer - 25, hf + 30, 1300], text: 'Latte neben der Tür steht schon', dx: -60, dy: 90 }, { an: [x, hf, L.bei(hf)], text: 'Leuchte', dx: 90, dy: -60, ab: 1 }, { an: [x, hf, K.bei(hf)], text: 'Klingel', dx: 90, dy: 40, ab: 1.6 }],
    },
    {
      titel: 'Breiten Ständer anzeichnen', dauer: 7, kamera: nah((l1[2][0] + l1[2][1]) / 2, 1500), ...basis,
      text: `Rechts vom Kabel steht hinter der Holzfaser ein 10 cm breiter Ständer. Er beginnt ${cm(tuer - l1[0][1])} cm neben der Türöffnung und endet bei ${cm(tuer - l2[0][0])} cm. Beide Kanten anzeichnen.`,
      schnur: [strich([l1[0][1], hf + 2, 1450], [l1[0][1], hf + 2, 2300], 1.4, 4), strich([l2[0][0], hf + 2, 1450], [l2[0][0], hf + 2, 2300], 2.6, 4)],
      masse: [{ a: [tuer, hf + 3, 1840], b: [l1[0][1], hf + 3, 1840], text: `${cm(tuer - l1[0][1])} cm`, dy: -18, ab: 1.2 }, { a: [tuer, hf + 3, 2030], b: [l2[0][0], hf + 3, 2030], text: `${cm(tuer - l2[0][0])} cm`, dy: -18, ab: 2.4 }],
    },
    {
      titel: 'Zwei Latten nebeneinander', dauer: 9, kamera: nah((l1[2][0] + l1[2][1]) / 2, 1150), ...basis,
      text: `Zwei kurze Latten 3 × 5 cm (${nr(K.latten[0].b)}), ${cm(l1[2][1] - l1[2][0])} cm lang, dicht nebeneinander auf den Ständer. Unterkante ${ueber(l1[2][0])} cm über der Rohplatte. Je Latte zwei Schrauben 6 × 140 (${nr(K.lv[0])}), vorbohren. Auf der linken hält gleich das Montagebrett, auf der rechten enden später die Fassadenbretter.`,
      bewegungen: [...latte(K, 0, 0.6), ...latte(K, 1, 4)],
      masse: [{ a: [l2[0][0] - 30, a, l1[2][0]], b: [l2[0][0] - 30, a, l1[2][1]], text: `${cm(l1[2][1] - l1[2][0])} cm`, dx: 50, ab: 5.4 }],
    },
    {
      titel: 'Oben für die Leuchte genauso', dauer: 8, kamera: nah((m1[2][0] + m1[2][1]) / 2, 1150), ...basis,
      text: `Diese zwei Latten sind ${cm(m1[2][1] - m1[2][0])} cm lang, Unterkante ${ueber(m1[2][0])} cm über der Rohplatte.`,
      bewegungen: [...latte(L, 0, 0.6), ...latte(L, 1, 3.6)],
      masse: [{ a: [l2[0][0] - 30, a, m1[2][0]], b: [l2[0][0] - 30, a, m1[2][1]], text: `${cm(m1[2][1] - m1[2][0])} cm`, dx: 50, ab: 5 }],
    },
    {
      titel: 'Unteres Brett für die Klingel vorbereiten', dauer: 9.5, kamera: { pos: [x - 200, hf + 1900, V.z0 + 420], ziel: [(b0[0] + b0[1]) / 2, V.y, V.z0 + 60] }, ...basis,
      text: `Ein Brett 4,5 × 14,5 cm (${nr(zu.b)}) auf ${cm(V.x1 - V.x0)} cm schneiden. Loch 20 mm bohren: ${cm(V.x1 - x)} cm vom linken Ende, das zur Tür zeigt, und ${cm(lz(zu, K))} cm über der Unterkante.`,
      bewegungen: [{ b: zu.b, start: 0.4, dauer: 1, von: raus(900), stationen: [{ start: 0.4, dauer: 1, lage: raus(vor) }, { kapitel: 5, start: 1.6, dauer: 1.8, lage: raus(0) }] }],
      masse: [{ a: [V.x1, V.y, V.z1 + 30], b: [x, V.y, V.z1 + 30], text: `${cm(V.x1 - x)} cm`, dy: -18, ab: 2 }, { a: [x - 40, V.y, V.z0], b: [x - 40, V.y, V.z0 + lz(zu, K)], text: `${cm(lz(zu, K))} cm`, dx: 48, ab: 3.2 }, { a: [V.x0, V.y, V.z0 - 30], b: [V.x1, V.y, V.z0 - 30], text: `${cm(V.x1 - V.x0)} cm`, dy: 20, ab: 1.4 }],
    },
    {
      titel: 'Kabel durchfädeln und anschrauben', dauer: 11, kamera: nah(V.z0 + 70, 1150), ...basis,
      text: `Klingelkabel durch das Loch stecken und das Brett an die Latten schieben. Unterkante ${ueber(zu.h[2][0])} cm über der Rohplatte, zur Türkante bleiben 4 mm. Waage anlegen, dann links und rechts je zwei Schrauben 4,5 × 70 (${nr(K.bv[0])}), vorbohren.`,
      bewegungen: schrauben(K.bv[0], 4.4, 0.9),
      fahnen: [{ an: [b0[0] + 3, vorn, zu.h[2][0] + 2], text: `Unterkante ${ueber(zu.h[2][0])} cm`, dx: 90, dy: 60, ab: 3.6 }],
    },
    {
      titel: 'Zweites Brett darauf, oben schräg', dauer: 9.5, kamera: nah(zo.h[2][1], 900), ...basis,
      text: 'Die Klingel ist höher als ein Brett, deshalb kommt ein zweites direkt darüber. Seine Oberkante wird schräg gesägt, 5 Grad, vorn 4 mm niedriger als hinten. So läuft Regen nach vorn ab und steht nicht auf dem Holz.',
      bewegungen: [{ b: zo.b, start: 0.8, dauer: 1.8, von: raus(480) }, ...schrauben(K.bv[1], 3.2, 0.8)],
      fahnen: [{ an: [x - 120, vorn - 5, zo.h[2][1] - 2], text: 'fällt nach vorn ab', chip: nr(zo.b), dx: 80, dy: -80, ab: 2.8 }],
    },
    {
      titel: 'Brett für die Leuchte', dauer: 11, kamera: nah(lb.h[2][0] + 60, 1250), ...basis,
      text: `Ein Brett genügt. Das Loch sitzt wieder ${cm(W.x1 - x)} cm vom linken Ende, hier ${cm(lz(lb, L))} cm über der Unterkante, und die Oberkante ist schräg. Unterkante ${ueber(lb.h[2][0])} cm über der Rohplatte.`,
      bewegungen: [{ b: lb.b, start: 0.6, dauer: 2.2, von: raus(600) }, ...schrauben(L.bv[0], 4, 0.9)],
      fahnen: [{ an: [b0[0] + 3, vorn, lb.h[2][0] + 2], text: `Unterkante ${ueber(lb.h[2][0])} cm`, dx: 90, dy: 60, ab: 3.2 }],
    },
    {
      titel: 'So kommt später die Fassade', dauer: 8, kamera: mittel, ...basis,
      text: 'Die Fassadenbretter enden rechts an den Montagebrettern und werden dort auf die rechte kurze Latte geschraubt. Das Brett genau an der Oberkante bekommt unten einen Ausschnitt und läuft darüber durch. Die Höhen sind so gewählt, dass das Brett darunter ganz bleibt.',
      fahnen: [{ an: [l2[0][0] + 25, a, l1[2][1] - 20], text: 'hier enden die Bretter', dx: 90, dy: -30, ab: 0.6 }, { an: [(b0[0] + b0[1]) / 2, vorn, lb.h[2][1]], text: 'oben läuft ein Brett durch', dx: 40, dy: -90, ab: 1.6 }],
    },
    {
      titel: 'Kontrolle', dauer: 7, kamera: mittel, ...basis,
      text: 'Alle drei Bretter liegen in der Waage und wackeln nicht. Beide Kabel schauen in der Mitte heraus und sind nirgends eingeklemmt. Enden wieder gegen Regen einpacken.',
      fahnen: [{ an: [x, vorn, L.bei(vorn)], text: L.nr, chip: nr(L.k), dx: 90, dy: -50 }, { an: [x, vorn, K.bei(vorn)], text: K.nr, chip: nr(K.k), dx: 90, dy: 50, ab: 0.6 }],
    },
  ]
  const faedeln = { 5: [K0, 3.6, 7, L0, 8.2], 7: [L0, 3, 8.2, K0, 7] } // Kapitel, in denen ein Brett über das Kabel kommt
  kap.forEach((k, i) => { const f = faedeln[i]; k.schnur = [...(k.schnur || []), ...(f ? [...gerade(f[0], f[1], f[2]), ...schwanz(f[0], f[0][1], f[1], f[2]), ...schwanz(f[3], f[3][1], 0, f[4])] : enden)] })
  return kap
}

/* ── DR.03 ── */
function innenKleben(D, exp) {
  const { klingel: K, leuchte: L, x, tuer } = D, y = K.innen, a = y - 2, zk = K.bei(y), zl = L.bei(y), nr = (b) => b.buchstabe, waende = ['W1', 'W2'], ik = [x, y, zk], il = [x, y, zl]
  const raum = { pos: [x + 1000, y - 2500, 2000], ziel: [x + 330, y, 1680], hochkant: { pos: [x + 700, y - 1900, 1900], ziel: [x + 200, y, 1500] } }, nah = (z) => ({ pos: [x + 420, y - 760, z + 270], ziel: [x, y, z - 20] })
  const rollen = [...rolle(ik, 85, 0, 7), ...rolle(il, 85, 0, 8.2)], frei = [...schwanzInnen(ik, 7), ...schwanzInnen(il, 8.2)], loch = [...scheibe([x, a, zk], 14, 0), ...scheibe([x, a, zl], 14, 0)]
  const weg = [L, K].filter((g) => g.kabelInnen).flatMap((g, i) => { const p = kabelWeg(g.kabelInnen, exp).p; return linie(p, i ? '#1d5fa8' : '#b3541e', 13, 0.8 + i * 2) })
  const kap = [
    {
      titel: 'Hier arbeitet ihr', dauer: 8, schnitt: waende, kamera: raum, schnur: [...loch, ...rollen],
      text: `Das ist der Windfang, rechts ist die Haustür. Die OSB ist an der Wand, die zwei Kabel nach draußen habt ihr beim Setzen der Platte durchgefädelt. Sie kommen ${cm(tuer - x)} cm neben der Türöffnung heraus.`,
      masse: [{ a: [tuer, a, 2300], b: [x, a, 2300], text: `${cm(tuer - x)} cm`, dy: -20, ab: 1.4 }],
      fahnen: [{ an: il, text: `${L.nr} Leuchte`, dx: -90, dy: -60, ab: 0.4 }, { an: ik, text: `${K.nr} Klingel`, dx: -90, dy: 80, ab: 0.8 }],
    },
    {
      titel: 'Manschette für das Leuchtenkabel', dauer: 9, schnitt: waende, kamera: nah(zl), schnur: [...loch, ...frei],
      text: `Staub abfegen, das Kabel durch die Manschette (${nr(L.mi)}) ziehen, bis an die OSB schieben und fest andrücken. Grundierung braucht die glatte OSB nicht. Ohne Manschette zieht hier Raumluft in die Dämmung und wird dort zu Wasser.`,
      bewegungen: [{ b: L.mi, start: 1, dauer: 2.2, von: [0, -420, 0] }], fahnen: [{ an: [x + 50, a, zl + 50], text: 'klebt rundum', chip: nr(L.mi), dx: 90, dy: -70, ab: 3.6 }],
    },
    {
      titel: 'Manschette für die Klingel', dauer: 7, schnitt: waende, kamera: nah(zk), schnur: [...loch, ...frei],
      text: 'Unten genauso. Danach beide Kabel wieder aufrollen und anhängen.',
      bewegungen: [{ b: K.mi, start: 0.8, dauer: 2.2, von: [0, -420, 0] }], fahnen: [{ an: [x + 50, a, zk + 50], text: 'klebt rundum', chip: nr(K.mi), dx: 90, dy: -70, ab: 3.4 }],
    },
  ]
  if (weg.length) kap.push({
    titel: 'So geht es weiter', dauer: 10, schnitt: waende, schnur: weg, kamera: { pos: [x + 250, y - 3500, 2000], ziel: [x + 1150, y - 300, 1950], hochkant: { pos: [x + 200, y - 3700, 1950], ziel: [x + 950, y - 300, 1800] } },
    text: 'Das passiert erst mit den Latten der Installationsebene an der Ostwand: Beide Kabel laufen nach oben, über die Haustür und um die Ecke. Das der Leuchte endet am Schalter neben der Tür, das der Klingel an der Sprechstelle. Ein Stück, ohne Verbindung dazwischen.',
    fahnen: [{ an: kabelWeg(L.kabelInnen, exp).p.at(-1), text: 'Schalter', dx: 60, dy: 80, ab: 2 }, { an: kabelWeg(K.kabelInnen, exp).p.at(-1), text: 'Sprechstelle', dx: 70, dy: -50, ab: 4 }],
  })
  return kap
}
export const schwanzInnen = (o, dick) => linie(bogen([[0, 0, 0], [0, -80, -4], [0, -86, -300]], 55).map((q) => plus(o, q)), KABEL, dick)

/* ── DR.04 ── */
function geraete(D) {
  const { klingel: K, leuchte: L, x, vorn } = D, nr = (b) => b.buchstabe, zl = (huelle(L.gehaeuse)[2][0] + huelle(L.gehaeuse)[2][1]) / 2, zk = (huelle(K.gehaeuse)[2][0] + huelle(K.gehaeuse)[2][1]) / 2
  const weit = { pos: [x + 600, vorn + 3700, 1850], ziel: [x + 330, vorn, 1230], hochkant: { pos: [x + 250, vorn + 2700, 1850], ziel: [x + 100, vorn, 1400] } }
  const nah = (z, r = 620) => ({ pos: [x - r * 0.5, vorn + r, z + r * 0.3], ziel: [x, vorn, z] }), h = huelle(L.gehaeuse), g = huelle(K.gehaeuse), el = [x, vorn + 30, L.bei(vorn + 30)], ek = [x, vorn + 30, K.bei(vorn + 30)]
  const adern = (o, farben, dx, dz, ab) => farben.flatMap((f, i) => linie([o, plus(o, [(i - (farben.length - 1) / 2) * dx * 0.5, 26, dz * 0.4]), plus(o, [(i - (farben.length - 1) / 2) * dx, 22, dz])], f, 4, ab + i * 0.7))
  const drei = adern(el, ['#7a4a21', '#2f6fd0', '#3f9a3a'], 34, -26, 1), vier = adern(ek, ['#c0392b', '#23282c', '#e8e8e4', '#d9b21c'], 13, 46, 1)
  const schraube = (b, start) => b.familie.orte.map((_, i) => ({ b, teil: i, start: start + i * 1, dauer: 0.8, von: [0, 80, 0] })), ziel = (o, n, i, dx, dz) => plus(o, [(i - (n - 1) / 2) * dx, 22, dz])
  const kL = [x, D.stummel, L.bei(D.stummel)], kK = [x, D.stummel, K.bei(D.stummel)], hK = schwanz(kK, kK[1], 0, 7)
  const kap = [
    {
      titel: 'Sicherung aus, dann erst anfangen', dauer: 8, kamera: weit,
      text: 'Diesen Schritt macht euer Elektrobetrieb: Am Kabel der Leuchte liegen 230 Volt an. Sicherung ausschalten, gegen Einschalten sichern und an den Adern messen, ob wirklich keine Spannung mehr da ist. Die Klingel läuft mit ungefährlichen 12 Volt.',
      fahnen: [{ an: el, text: '230 Volt', dx: 90, dy: -60, ab: 0.6 }, { an: ek, text: '12 Volt', dx: 90, dy: 40, ab: 1.4 }],
    },
    {
      titel: 'Halter der Leuchte', dauer: 9, kamera: nah(zl), 
      text: `Kabel durch das Loch im Halter (${nr(L.halter)}) stecken, Halter mittig ansetzen und mit der kleinen Waage ausrichten. Zwei Edelstahlschrauben 4,5 × 40 (${nr(L.schrauben)}) ins Montagebrett. Kein verzinkter Stahl: Der rostet draußen und macht dunkle Streifen auf dem Holz.`,
      bewegungen: [{ b: L.halter, start: 0.6, dauer: 1.6, von: [0, 320, 0] }, ...schraube(L.schrauben, 3.2)],
      fahnen: [{ an: [x - 60, vorn + 4, zl + 30], text: 'waagerecht', chip: nr(L.halter), dx: 80, dy: -80, ab: 2.6 }],
    },
    {
      titel: 'Drei Adern anklemmen', dauer: 9, kamera: nah(zl, 420), schnur: drei,
      text: 'Kabel auf 10 cm kürzen und abmanteln. Braun gehört an L, das ist die Ader vom Schalter. Blau gehört an N, Grüngelb an das Zeichen für die Erdung. An jeder Ader einmal ziehen: Sie darf nicht herausrutschen.',
      fahnen: ['L', 'N', 'Erdung'].map((t, i) => ({ an: ziel(el, 3, i, 34, -26), text: t, dx: (1 - i) * 90, dy: 70, ab: 1.4 + i * 0.7 })),
    },
    {
      titel: 'Gehäuse aufsetzen', dauer: 9, kamera: nah(zl, 800),
      text: `Gehäuse mit Leuchtfläche und Bewegungsmelder auf den Halter schieben und seitlich festschrauben. Das Licht zeigt nach unten auf den Weg, der Melder sitzt vorn darunter und darf nicht verdeckt sein.`,
      bewegungen: [L.gehaeuse, L.licht, L.sensor].map((b) => ({ b, start: 0.8, dauer: 2, von: [0, 380, 0] })),
      fahnen: [{ an: [x - 80, h[1][1], h[2][1] - 20], text: 'Gehäuse', chip: nr(L.gehaeuse), dx: 90, dy: -70, ab: 3 }, { an: [x, vorn + 112, h[2][0] - 16], text: 'Bewegungsmelder', dx: 100, dy: 60, ab: 4 }],
    },
    {
      titel: 'Oben und seitlich abdichten', dauer: 7.5, kamera: { pos: [x + 420, vorn + 560, zl + 210], ziel: [x, vorn, zl] },
      text: 'Eine dünne Fuge Silikon oben und an beiden Seiten zwischen Gehäuse und Holz. Unten bleibt offen: Wenn doch einmal Wasser hineinkommt, muss es dort wieder heraus.',
      schnur: linie([[h[0][0] - 2, vorn + 3, h[2][0] + 6], [h[0][0] - 2, vorn + 3, h[2][1] + 2], [h[0][1] + 2, vorn + 3, h[2][1] + 2], [h[0][1] + 2, vorn + 3, h[2][0] + 6]], '#f2f2ee', 6).map((q, i) => ({ ...q, ab: 0.8 + i })),
      fahnen: [{ an: [x, vorn + 3, h[2][1]], text: 'Silikon', dx: 60, dy: -70, ab: 1.8 }, { an: [h[0][1], vorn + 20, h[2][0]], text: 'unten offen', dx: -90, dy: 70, ab: 3.6 }],
    },
    {
      titel: 'Grundplatte der Klingel', dauer: 8.5, kamera: nah(zk, 700),
      text: `Das Kabel kommt im unteren Teil durch die Grundplatte (${nr(K.halter)}). Senkrecht ausrichten, oben und unten je eine Edelstahlschraube.`,
      bewegungen: [{ b: K.halter, start: 0.6, dauer: 1.6, von: [0, 320, 0] }, ...schraube(K.schrauben, 3)],
      fahnen: [{ an: ek, text: 'Kabel kommt unten durch', dx: 100, dy: 70, ab: 2.4 }],
    },
    {
      titel: 'Vier dünne Adern', dauer: 9, kamera: nah(zk - 10, 420), schnur: vier,
      text: 'Die vier Adern kommen an die Klemmen 1, 7, b und c. Welche Farbe wohin geht, ist frei, aber innen an der Sprechstelle müssen dieselben Farben an denselben Klemmen sitzen. Farben und Klemmen fotografieren.',
      fahnen: ['1', '7', 'b', 'c'].map((t, i) => ({ an: ziel(ek, 4, i, 13, 46), text: t, dx: (1.5 - i) * 46, dy: -80, ab: 1.4 + i * 0.7 })),
    },
    {
      titel: 'Front aufsetzen', dauer: 8, kamera: nah(zk, 800),
      text: `Front (${nr(K.gehaeuse)}) oben einhängen, unten andrücken und verschrauben. Oben sitzt der Lautsprecher, unten die Klingeltaste. Namensschild einlegen.`,
      bewegungen: [K.gehaeuse, K.licht, K.sensor].map((b) => ({ b, start: 0.8, dauer: 1.8, von: [0, 340, 0] })),
      fahnen: [{ an: [x, g[1][1], zk + 60], text: 'Lautsprecher', dx: 100, dy: -50, ab: 3 }, { an: [x, g[1][1], zk - 46], text: 'Klingeltaste', dx: 100, dy: 50, ab: 3.8 }],
    },
    {
      titel: 'Einschalten und ausprobieren', dauer: 8, kamera: weit,
      text: `Sicherung ein. Den Bewegungsmelder so einstellen, dass er auf den Weg reagiert und nicht auf die Straße. Einmal klingeln, innen abheben und sprechen. Mitte der Leuchte ${cm(zl - 175)} cm, Mitte der Klingel ${cm(zk - 175)} cm über dem fertigen Boden im Haus.`,
      fahnen: [{ an: [x, h[1][1], zl], text: 'Leuchte', chip: nr(L.gehaeuse), dx: 100, dy: -50 }, { an: [x, g[1][1], zk], text: 'Klingel', chip: nr(K.gehaeuse), dx: 100, dy: 40, ab: 0.8 }],
    },
  ]
  const hinzu = [[...hK, ...schwanz(kL, kL[1], 0, 8.2)], [...hK, ...gerade(kL, kap[1].dauer, 8.2)], hK, hK, hK, gerade(kK, kap[5].dauer, 7)]
  hinzu.forEach((l, i) => { kap[i].schnur = [...(kap[i].schnur || []), ...l] })
  return kap
}

/** Die Haustür bleibt farbig, an ihr orientiert man sich */
export const TUER = /^(HTU|HTB|HSF|HSG|TWV)$/
const BUCH = { 'DR.01': loecher, 'DR.02': montagebretter, 'DR.03': innenKleben, 'DR.04': geraete }
/** @returns {{kapitel: object[]}|null} */
export function draussenRegie(step, exp) {
  const D = BUCH[step.id] && draussen(exp)
  if (!D) return null
  const kapitel = BUCH[step.id](D, exp), vor = exp.bauteile.filter((b) => (b.modul === 'DR' && b.schritt < step.id) || TUER.test(b.rolle))
  for (const k of kapitel) k.farbig = [...(k.farbig || []), ...vor]
  return { kapitel }
}
/** für das Verzeichnis der Haus-Szene (dachRegie.js) */
export const DREHBUCH_DRAUSSEN = { 'DR.01': (step, teile, haus, alle, exp) => draussenRegie(step, exp), 'DR.02': (step, teile, haus, alle, exp) => draussenRegie(step, exp) }
