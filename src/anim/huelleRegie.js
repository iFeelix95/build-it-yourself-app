/** Drehbuch der Hüllen-Schritte (Fenster), Regeln und Felder wie in dachRegie.js. Reine Daten, Punkte in Revit-mm */
import { cm } from './stepPlan.js'

const mal = (v, f) => v.map((q) => q * f)
const summe = (...l) => l.reduce((a, v) => a.map((q, i) => q + v[i]), [0, 0, 0])

/**
 * Fenster in eigenen Koordinaten, von innen gesehen: u = nach rechts, z = nach oben (beide ab der unteren linken Außenecke
 * des Blendrahmens), v = von der Außenfläche nach innen. P = Punkt im Haus, V = Versatz.
 */
export function fenster(b, teile) {
  const o = b.familie.orte[0], ur = o.slice(1, 4), x = o.slice(4, 7), n = o.slice(10, 13)
  const V = (u, v, z) => summe(mal(x, u), mal(n, v), [0, 0, z]), P = (u, v, z) => summe(ur, V(u, v, z))
  const Q = (p) => { const d = p.map((q, i) => q - ur[i]); return [d[0] * x[0] + d[1] * x[1], d[0] * n[0] + d[1] * n[1], d[2]] }
  const punkt = (t) => (t.familie ? t.familie.orte[0].slice(1, 4) : t.teile.quader ? t.teile.quader[0].slice(0, 3) : t.teile.zyl[0].slice(0, 3))
  const mein = (rolle) => teile.filter((t) => t.rolle === rolle).map((t) => ({ t, d: Math.hypot(...Q(punkt(t)).slice(0, 2).map((q, i) => q - (i ? 0 : +o[0].match(/(\d+)x/)[1] / 2))) })).sort((a, c) => a.d - c.d)[0].t
  const [W, H] = o[0].match(/(\d+)x(\d+)$/).slice(1).map(Number) // b/h sind im Export nach Größe sortiert
  return { b, W, H, z0: ur[2], x, n, P, V, Q, fluegel: mein('FFL'), glas: mein('FGL'), band: mein('FMB'), schrauben: mein('FSR') }
}

/** Kennmaße der Schrauben eines Fensters: Seite und Lage je Schraube */
export function schrauben(f) {
  return f.schrauben.teile.zyl.map((q, i) => {
    const a = f.Q(q.slice(0, 3)), e = f.Q(q.slice(3, 6)), d = [e[0] - a[0], e[2] - a[2]]
    const seite = Math.abs(d[0]) > Math.abs(d[1]) ? (d[0] < 0 ? 'links' : 'rechts') : d[1] < 0 ? 'unten' : 'oben'
    return { i, a, e, seite, laenge: Math.hypot(...e.map((v, k) => v - a[k])) }
  })
}

const komma = (mm, st = 1) => (mm / 10).toLocaleString('de-DE', { maximumFractionDigits: st })

function fensterEinsetzen(step, teile, h, alle, exp) {
  const fen = teile.filter((b) => b.rolle === 'FEN' && b.familie && b.familie.orte)
  if (!fen.length || !exp) return null
  const F = fen.map((b) => fenster(b, teile)), f = F[0], { P, V, W, H } = f, k = f.b.buchstabe
  const waende = exp.module.filter((m) => m.art === 'AW').map((m) => m.id)
  const sr = schrauben(f), fuge = 12, zum = -f.z0 // Boden unter dem Fenster (Oberkante Bodenplatte = 0)
  // Plätze im Raum: das gelieferte Fenster steht rechts, der Flügel später links an der Wand
  const steht = V(W + 350, 700, zum + 30), park = V(-W - 330, 420, zum + 30)
  const hub = (v, z) => summe(v, [0, 0, z])
  const auf = Math.PI * 0.5
  const raum = { pos: P(W / 2 + 500, 4300, 1750 - f.z0), ziel: P(W / 2 - 150, 150, 1330 - f.z0) }
  const amBoden = { pos: P(W + 250, 4300, 1850 - f.z0), ziel: P(W * 0.85, 450, 820 - f.z0) }
  const ecke = { pos: P(620, 820, 520), ziel: P(90, 30, 90) }
  const steh = (nr, u, v, zu) => ({ nr, pos: P(u, v, -f.z0), blick: P(zu[0], zu[1], 0) })
  const nebenan = alle.filter((b) => /^(FKZ|FBD)$/.test(b.rolle)) // Klötze und Band aus dem vorigen Schritt bleiben farbig
  const drinnen = { waende, farbig: nebenan, ohne: ['Süd', 'West', 'Nord', 'Ost'] }
  const erste = sr.filter((q) => q.seite === 'links').sort((a, b) => a.a[2] - b.a[2])[0]
  const rest = [...sr.filter((q) => q !== erste)].sort((a, b) => ['links', 'rechts', 'unten', 'oben'].indexOf(a.seite) - ['links', 'rechts', 'unten', 'oben'].indexOf(b.seite) || a.a[0] - b.a[0] || a.a[2] - b.a[2])
  const imHolz = -erste.e[0] - fuge
  const jeSeite = sr.filter((q) => q.seite === 'links').length, jeBreite = sr.filter((q) => q.seite === 'oben').length
  const fluegel = [f.fluegel, f.glas]
  const angel = P(25, 94, 0)
  // 0 Überblick, 1 ausgepackt, 2 Flügel ab, 3 Band, 4 Rahmen rein, 5 ausrichten, 6 erste Schraube, 7 Rest, 8 Flügel ein, 9 Fuge, 10 übrige, 11 Kontrolle
  const rahmenWeg = [{ kapitel: 4, start: 0.6, dauer: 1.6, lage: V(0, 380, 40) }, { kapitel: 4, start: 2.4, dauer: 1.4, lage: V(0, 0, 12) }, { kapitel: 4, start: 3.9, dauer: 0.5, lage: [0, 0, 0] }]
  const fluegelWeg = [
    { kapitel: 2, start: 0.6, dauer: 1.6, lage: steht, winkel: auf },
    { kapitel: 2, start: 2.8, dauer: 0.8, lage: hub(steht, 60), winkel: auf },
    { kapitel: 2, start: 3.8, dauer: 2.4, lage: hub(park, 60), winkel: 0 },
    { kapitel: 2, start: 6.3, dauer: 0.4, lage: park, winkel: 0 },
    { kapitel: 8, start: 0.5, dauer: 2.0, lage: V(0, 40, 60), winkel: auf },
    { kapitel: 8, start: 2.6, dauer: 0.8, lage: [0, 0, 0], winkel: auf },
    { kapitel: 8, start: 4.2, dauer: 1.6, lage: [0, 0, 0], winkel: 0 },
  ]
  const weitere = []
  F.slice(1).forEach((g, i) => {
    const s = 0.4 + i * 1.6, von = g.V(0, 700, 60)
    for (const b of [g.b, g.band]) weitere.push({ b, start: s, dauer: 0.9, von })
    weitere.push({ b: g.schrauben, start: s + 0.95, dauer: 0.3 })
    for (const b of [g.fluegel, g.glas]) weitere.push({ b, start: s + 1.1, dauer: 0.7, von })
  })
  const mitte = (g) => g.P(g.W / 2, 0, g.H / 2)
  const weit = { pos: [h.x0 - 6200, h.y0 - 7200, 4200], ziel: [h.x0 + 2600, h.y0 + 2200, 1500] }
  const vorn = F.map((g, i) => [g, i]).filter(([g]) => g.n[0] > 0.5 || g.n[1] > 0.5) // West- und Südseite
  const name = (g) => `${cm(g.W)} × ${cm(g.H)} cm`
  return { kapitel: [
    {
      titel: 'Überblick', dauer: 6, kamera: weit, ohne: ['Süd', 'West', 'Nord', 'Ost'],
      text: `${F.length} Fenster kommen in die Außenwände. Ihr setzt sie alle von innen ein und beginnt mit Fenster 1 in der Westwand.`,
      fahnen: vorn.map(([g, i]) => ({ an: mitte(g), text: `Fenster ${i + 1}: ${name(g)}`, chip: g.b.buchstabe, dx: i ? 20 + i * 8 : -60, dy: i ? 90 + (i % 2) * 44 : -110 })),
    },
    {
      titel: 'Fenster an der Öffnung bereitstellen', dauer: 6, kamera: amBoden, ...drinnen,
      text: `Fenster ${k} zu zweit neben die Öffnung tragen und auf zwei Latten stellen. Mit Glas wiegt es etwa 57 kg.`,
      bewegungen: [
        { b: f.b, start: 0.3, dauer: 0.9, von: steht, stationen: rahmenWeg },
        ...fluegel.map((b) => ({ b, start: 0.3, dauer: 0.9, von: steht, stationen: fluegelWeg, angel })),
      ],
      fahnen: [
        { an: summe(P(W * 0.5, 100, H - 30), steht), text: 'Blendrahmen und Flügel kommen zusammen', chip: k, dx: 40, dy: -80, ab: 1.3 },
        { an: P(W * 0.3, 0, -30), text: 'Klötze und Anschlussband liegen schon', dx: -60, dy: 110, ab: 0.5 },
      ],
      personen: [steh(1, W + 350 - 330, 1000, [W * 1.35, 700]), steh(2, W * 2 + 350 + 330, 1000, [W * 2.35, 700])],
    },
    {
      titel: 'Flügel aushängen', dauer: 8, kamera: amBoden, ...drinnen,
      text: `Griff quer, Flügel (${f.fluegel.buchstabe}) öffnen, oben am Band den Stift ziehen, Flügel gerade nach oben abheben. Zu zweit: er wiegt etwa 42 kg.`,
      fahnen: [
        { an: summe(P(25, 94, H - 70), steht), text: 'zuerst oben: Bandstift ziehen', dx: -60, dy: -90, ab: 2.2 },
        { an: summe(P(W / 2, 100, H - 80), park), text: 'auf eine Decke stellen, anlehnen', chip: f.fluegel.buchstabe, dx: 30, dy: -90, ab: 6.7 },
      ],
    },
    {
      titel: 'Dichtband auf den Rahmen kleben', dauer: 9, ...drinnen,
      kamera: { pos: summe(P(-900, 1500, H + 150), steht), ziel: summe(P(W * 0.45, 40, H * 0.55), steht) },
      text: `Multifunktionsband (${f.band.buchstabe}) rundum auf die Außenseite des Rahmens kleben, 5 mm hinter der Außenkante. Stöße stumpf, dicht gepresst.`,
      bewegungen: f.band.teile.quader.map((q, i) => {
        const p = f.Q(q.slice(0, 3).map((v, j) => v + (q[3 + j] * q[12] + q[6 + j] * q[13] + q[9 + j] * q[14]) / 2))
        const weg = p[2] < 0 ? V(0, 0, -25) : p[2] > H ? V(0, 0, 160) : V(p[0] < 0 ? -160 : 160, 0, 0)
        return { b: f.band, teil: i, start: 0.4 + i * 1.1, dauer: 0.7, von: summe(steht, weg), stationen: [{ start: 0.6 + i * 1.1, dauer: 0.7, lage: steht }, ...rahmenWeg] }
      }),
      fahnen: [
        { an: summe(P(0, 45, H * 0.7), steht), text: 'innen luftdicht, außen regendicht', chip: f.band.buchstabe, dx: -70, dy: -40, ab: 2.4 },
        { an: summe(P(75, 40, 0), steht), text: 'unten Lücken für die Klötze lassen', dx: -60, dy: 60, ab: 6 },
      ],
    },
    {
      titel: 'Rahmen auf die Klötze stellen', dauer: 6, kamera: raum, ...drinnen,
      text: 'Sofort einsetzen, das Band geht schon auf: Rahmen unten auf die Klötze stellen, dann oben in die Öffnung kippen.',
      fahnen: [{ an: P(75, 41, -6), text: 'steht auf den Klötzen', dx: -90, dy: 90, ab: 4.4 }],
      personen: [steh(1, -420, 620, [W / 2, 0]), steh(2, W + 420, 620, [W / 2, 0])],
    },
    {
      titel: 'Ausrichten und verkeilen', dauer: 8, kamera: { pos: P(W / 2, 2300, H / 2 + 150), ziel: P(W / 2, 0, H / 2) }, ...drinnen,
      text: 'Mit Keilen und Wasserwaage lot- und waagerecht stellen, außen bündig mit den Ständern. Beide Diagonalen messen: höchstens 2 mm Unterschied.',
      masse: [
        { a: P(0, 82, 0), b: P(W, 82, H), text: `${komma(Math.hypot(W, H))} cm`, ab: 1 }, { a: P(0, 82, H), b: P(W, 82, 0), text: `${komma(Math.hypot(W, H))} cm`, ab: 2.5 },
      ],
      fahnen: [
        { an: P(-fuge / 2, 60, H * 0.72), text: 'Fuge rundum 12 mm', dx: -90, dy: -30, ab: 4 },
      ],
    },
    {
      titel: 'Erste Schraube', dauer: 9, kamera: ecke, ...drinnen, glas: ['wand'],
      text: `Im Falz mit 6 mm vorbohren, dann die Rahmenschraube 7,5 × ${Math.round(erste.laenge)} (${f.schrauben.buchstabe}) eindrehen, bis der Kopf anliegt. Nicht fester, sonst verzieht sich der Rahmen.`,
      bewegungen: [{ b: f.schrauben, teil: erste.i, start: 1, dauer: 2.4 }],
      masse: [
        { a: P(51, 90, 0), b: P(51, 90, erste.a[2]), text: `${cm(erste.a[2])} cm`, dx: 40, ab: 3.8 },
        { a: P(-fuge, erste.a[1], erste.a[2] + 30), b: P(erste.e[0], erste.a[1], erste.a[2] + 30), text: `${komma(imHolz)} cm im Holz`, dy: -26, ab: 5 },
      ],
      fahnen: [{ an: P(erste.a[0], erste.a[1], erste.a[2]), text: 'Kopf im Falz, vom Flügel verdeckt', chip: f.schrauben.buchstabe, dx: 160, dy: -10, ab: 3.5 }],
    },
    {
      titel: 'Übrige Schrauben', dauer: 1.6 + rest.length * 0.5, kamera: { pos: P(W / 2 + 200, 1900, H / 2 + 200), ziel: P(W / 2, 0, H / 2) }, ...drinnen, glas: ['wand'],
      text: `Links und rechts je ${jeSeite}, oben und unten je ${jeBreite}. Höchstens 15 cm von der Ecke, dazwischen höchstens 70 cm. Unten sitzen die Schrauben neben den Klötzen.`,
      bewegungen: rest.map((q, i) => ({ b: f.schrauben, teil: q.i, start: 0.4 + i * 0.5, dauer: 0.45 })),
      fahnen: [erste, ...rest].map((q, i) => ({ an: P(...q.a), text: String(i + 1), dx: q.seite === 'links' ? 30 : q.seite === 'rechts' ? -30 : 0, dy: q.seite === 'oben' ? 32 : q.seite === 'unten' ? -32 : 0, ab: i ? 0.4 + (i - 1) * 0.5 : 0 })),
    },
    {
      titel: 'Flügel einhängen', dauer: 7.5, kamera: raum, ...drinnen,
      text: `Keile heraus. Flügel (${f.fluegel.buchstabe}) zu zweit offen von oben auf das untere Band setzen, oben den Stift einstecken, dann schließen.`,
      fahnen: [
        { an: P(25, 94, 70), text: 'erst unten aufsetzen', dx: -90, dy: 70, ab: 2.6 },
        { an: P(25, 94, H - 70), text: 'dann oben den Stift einstecken', dx: -90, dy: -60, ab: 3.4 },
      ],
      personen: [steh(1, -480, 700, [100, 300]), steh(2, 620, 1450, [0, 900])],
    },
    {
      titel: `Fenster 2 bis ${F.length}`, dauer: 0.6 + (F.length - 1) * 1.6 + 1, kamera: weit, ohne: ['Süd', 'West', 'Nord', 'Ost'],
      text: 'Alle weiteren Fenster genauso, rund ums Haus. Jedes zuerst ganz fertig machen, erst dann das nächste auspacken.',
      bewegungen: weitere,
      fahnen: vorn.map(([g, i]) => ({ an: mitte(g), text: String(i + 1), dx: 0, dy: -40, ab: i ? 0.4 + (i - 1) * 1.6 + 1.2 : 0 })),
    },
    {
      titel: 'Kontrolle', dauer: 7, kamera: raum, ...drinnen,
      text: 'Fenster öffnen, kippen, schließen: nichts streift, der Spalt ist rundum gleich. Nach 1 bis 2 Stunden füllt das Band die ganze Fuge.',
      fahnen: [
        { an: P(-6, 82, H * 0.6), text: 'Band liegt rundum an, kein Licht zu sehen', chip: f.band.buchstabe, dx: -90, dy: -60 },
        { an: P(W - 76, 150, H / 2), text: 'Griff senkrecht nach unten = zu', dx: 110, dy: 40 },
      ],
    },
  ] }
}

export const DREHBUCH_HUELLE = { 'HU.02': fensterEinsetzen }
