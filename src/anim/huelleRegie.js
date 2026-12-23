/** Drehbuch der Hüllen-Schritte (Fenster), Regeln und Felder wie in dachRegie.js. Reine Daten, Punkte in Revit-mm */
import { cm } from './stepPlan.js'
import { quaderCorners } from './roofPlan.js'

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
  const steht = V(W + 90, 700, zum + 30), park = V(-W - 150, 420, zum + 30)
  const hub = (v, z) => summe(v, [0, 0, z])
  const auf = -Math.PI * 0.5 // von oben gesehen im Uhrzeigersinn: der Flügel öffnet in den Raum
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
  const rahmenWeg = [{ kapitel: 4, start: 0.6, dauer: 1.6, lage: V(0, 380, 0) }, { kapitel: 4, start: 2.4, dauer: 1.6, lage: [0, 0, 0] }]
  const fluegelWeg = [
    { kapitel: 2, start: 0.6, dauer: 1.6, lage: steht, winkel: auf },
    { kapitel: 2, start: 2.8, dauer: 0.8, lage: hub(steht, 60), winkel: auf },
    { kapitel: 2, start: 3.8, dauer: 2.4, lage: hub(park, 60), winkel: 0 },
    { kapitel: 2, start: 6.3, dauer: 0.4, lage: park, winkel: 0 },
    { kapitel: 8, start: 0.3, dauer: 1.6, lage: V(0, 420, 10), winkel: auf },
    { kapitel: 8, start: 2.0, dauer: 0.9, lage: V(0, 0, 10), winkel: auf },
    { kapitel: 8, start: 3.0, dauer: 0.5, lage: [0, 0, 0], winkel: auf },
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
      personen: [steh(1, W * 0.86, 800, [W * 1.5, 700]), steh(2, W * 0.3, 950, [W * 1.5, 700])],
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
        const weg = p[2] < 0 ? V(0, 0, -25) : p[2] > H ? V(0, 0, 160) : V(p[0] < 0 ? -160 : 50, 0, 0)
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

/**
 * Stülpschalung einer Traufseite in eigenen Koordinaten: u = nach rechts (von außen gesehen), z = Höhe, r = Abstand vor der
 * Lattenvorderkante. Reihen von unten nach oben, je Reihe Bretter von links nach rechts mit ihren Schrauben.
 */
export function schalung(teile, alle) {
  const leiste = teile.find((b) => b.rolle === 'FAL'), schr = teile.find((b) => b.rolle === 'FSS'), br = teile.filter((b) => b.rolle === 'FSB'), abschluss = teile.filter((b) => b.rolle === 'FGA')
  if (!leiste || !schr || !br.length) return null
  // L = Achse entlang der Wand, T = Achse durch die Wand; x0/x1 liegen immer entlang der Wand
  const alleEcken = leiste.teile.quader.flatMap(quaderCorners), spanne = (i) => Math.max(...alleEcken.map((q) => q[i])) - Math.min(...alleEcken.map((q) => q[i]))
  const L = spanne(0) > spanne(1) ? 0 : 1, T = 1 - L
  const huelle = (qs) => { const p = qs.flatMap(quaderCorners), g = (i, f) => f(...p.map((q) => q[i])); return { x0: g(L, Math.min), x1: g(L, Math.max), y0: g(T, Math.min), y1: g(T, Math.max), z0: g(2, Math.min), z1: g(2, Math.max) } }
  const l = huelle(leiste.teile.quader), wand = alle.filter((b) => b.rolle === 'FLA' && b.teile).map((b) => b.teile.quader[0][T]), tief = l.y0 < (Math.min(...wand) + Math.max(...wand)) / 2
  // v = Richtung nach rechts (von außen gesehen), aus = Richtung nach außen
  const aus = tief ? -1 : 1, v = L === 0 ? -aus : aus, vor = tief ? l.y1 : l.y0
  const name = L === 0 ? (tief ? 'Süd' : 'Nord') : tief ? 'West' : 'Ost'
  // zt = hintere obere Kante (liegt an der Latte), z1 = vordere
  const q1 = br[0].teile.quader[0], dick = [0, 1, 2].find((i) => Math.abs(q1[12 + i] - 19) < 1), neigung = Math.asin(Math.min(1, Math.abs(q1[5 + 3 * dick])))
  const bretter = br.map((b) => ({ b, ...huelle(b.teile.quader), zt: huelle(b.teile.quader).z1 - 19 * Math.sin(neigung), stuecke: b.teile.quader.length })).sort((a, c) => a.z0 - c.z0)
  const reihen = []
  for (const q of bretter) { const r = reihen[reihen.length - 1]; if (r && Math.abs(r.z0 - q.z0) < 12 && Math.abs(r.z1 - q.z1) < 12) r.bretter.push(q); else reihen.push({ z0: q.z0, z1: q.z1, bretter: [q] }) }
  // ausgeklinkte Bretter liegen mit ihrer Hülle in derselben Reihe
  reihen.forEach((r, i) => { r.nr = i + 1; r.bretter.sort((a, c) => v * (a.x0 - c.x0)); r.bretter.forEach((q) => { q.schrauben = [] }) })
  const vm = (i) => schr.teile.zyl[i], lang = (i) => vm(i)[L]
  const fuss = [], rand = [], vorn = abschluss.length ? huelle(abschluss.flatMap((b) => b.teile.quader)) : null, ga = vorn && (tief ? vorn.y0 : vorn.y1)
  schr.teile.zyl.forEach((q, i) => {
    if (vorn && Math.abs(q[T] - ga) < 6) { rand.push(i); return }
    if (Math.abs(q[T] - vor) < 17 && q[2] < l.z1) { fuss.push(i); return }
    const r = reihen.filter((w) => q[2] > w.z0 + 24 && q[2] < w.z1 + 2).sort((a, c) => c.z0 - a.z0)[0]
    const t = r && r.bretter.find((w) => q[L] > w.x0 - 1 && q[L] < w.x1 + 1)
    if (t) t.schrauben.push(i); else fuss.push(i)
  })
  for (const t of bretter) t.schrauben.sort((a, c) => v * (lang(a) - lang(c)) || vm(a)[2] - vm(c)[2])
  fuss.sort((a, c) => v * (lang(a) - lang(c)))
  const ueber = bretter[0].zt - reihen[1].z0, unten = Math.min(...reihen[0].bretter[0].schrauben.map((i) => vm(i)[2])) - reihen[0].z0
  const weite = (q) => Math.max(...q.bretter.map((w) => w.x1)) - Math.min(...q.bretter.map((w) => w.x0)), giebel = L === 1 && weite(reihen[reihen.length - 1]) < weite(reihen[0]) / 2
  return { giebel, weite, ueber, unten, name, L, T, v, aus, leiste, schr, fuss, rand, abschluss, reihen, bretter, vor, l, vm, lang, deck: reihen[1].z0 - reihen[0].z0,
    /** Punkt: x entlang der Wand, r vor der Lattenvorderkante, z hoch */
    P: (x, r, z) => (L === 0 ? [x, vor + aus * r, z] : [vor + aus * r, x, z]),
    latten: alle.filter((b) => b.rolle === 'FLA').map((b) => ({ b, ...huelle(b.teile ? b.teile.quader : []) })).filter((q) => Math.abs((q.y0 + q.y1) / 2 - vor) < 60) }
}

function stuelpschalung(step, teile, h, alle) {
  const S = schalung(teile, alle)
  if (!S) return null
  const { P, v, reihen: R, schr, leiste, vm, lang, deck, name, abschluss } = S, n = R.length, { giebel, weite } = S
  const xl = v > 0 ? S.l.x0 : S.l.x1, breite = S.l.x1 - S.l.x0, zTraufe = 2894, X = (d) => xl + v * d // d mm rechts vom linken Ende
  const ohne = ['Süd', 'Nord', 'West', 'Ost'], k = leiste.buchstabe, ks = schr.buchstabe
  const erstes = R[0].bretter[0], zweites = R[1].bretter[0]
  const weit = giebel ? { pos: P(X(-1500), 9600, 3300), ziel: P(X(breite / 2), 0, 2350) } : { pos: P(X(-2500), 7600, 2900), ziel: P(X(4600), 0, 1150) }
  const links = { pos: P(X(-1500), 3900, 1500), ziel: P(X(2300), 0, 450) }
  const nah = { pos: P(X(-330), 640, 330), ziel: P(X(210), 10, 95) }
  const q0 = leiste.teile.quader, li = q0.map((q, i) => ({ q, i })).sort((a, b) => v * (a.q[S.L] - b.q[S.L]))
  const vonVorn = P(0, 260, 0).map((w, i) => w - P(0, 0, 0)[i])
  const auf = (b, start, dauer = 0.6) => ({ b, start, dauer, von: [vonVorn[0], vonVorn[1], giebel && b.teile.quader[0][2] > zTraufe ? -170 : 90] }) // im Giebel von schräg unten: darüber stehen die Ortgangsteine vor
  // erster echter Stoß der untersten Reihe (nicht die Türlaibung)
  const ende = (q) => (v > 0 ? q.x1 : q.x0), anfang = (q) => (v > 0 ? q.x0 : q.x1), stossBei = R[0].bretter.find((q, i) => R[0].bretter[i + 1] && Math.abs(anfang(R[0].bretter[i + 1]) - ende(q)) < 12) || R[0].bretter[0]
  const u1 = Math.min(420, Math.abs(ende(erstes) - xl) * 0.8)
  const s1 = erstes.schrauben, x1 = lang(s1[0]), paar = s1.filter((i) => Math.abs(lang(i) - x1) < 5)
  // Reihe mit ausgeklinktem Brett (unter dem ersten Fenster) und die letzte Reihe bekommen eigene Kapitel
  const klink = R.find((r) => r.bretter.some((q) => q.stuecke > 1)), kb = klink && klink.bretter.find((q) => q.stuecke > 1)
  const letzte = R[n - 1], traufReihe = R.filter((q) => weite(q) > weite(R[0]) - 20).length // ab hier wird die Giebelwand schmaler
  const reiheBauen = (r, t0, je) => r.bretter.flatMap((q, i) => [auf(q.b, t0 + i * je, Math.min(0.6, je * 1.6)), ...(q.schrauben.length ? [{ b: schr, teil: q.schrauben, start: t0 + i * je + Math.min(0.55, je * 1.2), dauer: 0.3 }] : [])])
  const block = (rs) => { const je = Math.max(0.12, Math.min(0.3, 9 / rs.reduce((a, r) => a + r.bretter.length, 0))); let t = 0.3; const w = []; for (const r of rs) { w.push(...reiheBauen(r, t, je)); t += r.bretter.length * je } return { w, dauer: t + 1.4 } }
  const ik = klink ? klink.nr - 1 : 2, unten = block(R.slice(2, ik)), oben = block(R.slice(ik + 1, n - 1))
  const wer = (nr, d) => ({ nr, pos: P(X(d), 620, -250), blick: P(X(d), 0, 0).slice(0, 2) })
  const dachhaut = [...new Set(alle.filter((b) => /^DH\./.test(b.schritt || '')).map((b) => b.rolle)), 'FLP']
  const buch = [
    {
      titel: 'Überblick', dauer: 6, kamera: weit, ohne,
      text: `Seite ${name}: ${n} Reihen Bretter (${k}), von unten nach oben. Latten, Eckbretter und Laibungen sitzen schon. Ihr beginnt unten links.`,
      fahnen: [
        { an: P(X(0), 20, 60), text: 'hier anfangen', dx: -50, dy: 90 },
        { an: P(X(-90), 45, 1700), text: 'Eckbrett: Bretter stoßen stumpf an', dx: -40, dy: -110 },
        ...(S.latten.length ? [{ an: P((S.latten[4] || S.latten[0]).x0, 0, 1500), text: 'senkrechte Latten, dahinter Luft', dx: 90, dy: -120 }] : []),
      ],
    },
    {
      titel: 'Anfangsleiste', dauer: 8, kamera: nah, ohne,
      text: `Leiste aus Brettresten (15 mm dick, 4,5 cm hoch) unten auf die Latten schrauben, je Latte eine Schraube (${ks}). Sie hält das erste Brett schräg.`,
      bewegungen: [...li.map(({ i }, j) => ({ b: leiste, teil: i, start: 0.5 + j * 0.5, dauer: 1, von: vonVorn })), ...S.fuss.map((i, j) => ({ b: schr, teil: i, start: 2.2 + Math.min(j * 0.6, 3.6), dauer: 0.5 }))],
      masse: [{ a: P(X(60), 18, S.l.z0), b: P(X(60), 18, 0), text: `${cm(-S.l.z0)} cm`, dx: -44, ab: 2 }],
      fahnen: [{ an: P(X(170), 15, 0), text: 'Oberkante Bodenplatte', dx: 90, dy: 80, ab: 2 }, { an: P(X(u1), 15, 12), text: 'Anfangsleiste', chip: k, dx: 60, dy: -110, ab: 1.6 }],
    },
    {
      titel: 'Erstes Brett anlegen', dauer: 7, kamera: nah, ohne,
      text: 'Brett an das Eckbrett schieben. Oben liegt es an der Latte an, unten auf der Leiste. Unterkanten bündig, waagerecht nach der Schnur.',
      bewegungen: [auf(erstes.b, 0.6, 1.8)],
      schnur: { a: P(X(-60), 44, S.l.z0), b: P(X(5200), 44, S.l.z0), ab: 0.2 },
      fahnen: [
        { an: P(X(120), 6, erstes.z1), text: 'oben an der Latte', dx: 60, dy: -90, ab: 2.6 },
        { an: P(X(150), 40, erstes.z0), text: 'unten bündig mit der Leiste', dx: 90, dy: 80, ab: 3.2 },
      ],
    },
    {
      titel: 'Zwei Schrauben je Latte', dauer: 8, kamera: { pos: P(x1 - v * 330, 520, 330), ziel: P(x1 + v * 40, 10, 80) }, ohne,
      text: `Vorbohren, dann je Latte zwei Schrauben 4,5 × 70 (${ks}): eine 1,7 cm unter der Oberkante, eine ${komma(S.unten, 0)} cm über der Unterkante. Kopf bündig, nicht tiefer.`,
      bewegungen: [...paar.sort((a, b) => vm(b)[2] - vm(a)[2]).map((i, j) => ({ b: schr, teil: i, start: 0.8 + j * 1.8, dauer: 1.5 }))],
      masse: [
        { a: P(x1 + v * 45, 46, erstes.z0), b: P(x1 + v * 45, 46, vm(paar[paar.length - 1])[2]), text: `${komma(S.unten, 0)} cm`, dx: 46, ab: 4.4 },
      ],
      fahnen: [{ an: vm(paar[0]).slice(0, 3), text: 'verdeckt das nächste Brett', chip: ks, dx: 110, dy: -70, ab: 2.4 }],
    },
    {
      titel: 'Erste Reihe fertig', dauer: 7, kamera: links, ohne,
      text: 'Weiter nach rechts. Zwei Bretter treffen sich immer auf der Mitte einer Latte, dort 3 mm Luft lassen und schräg zur Lattenmitte schrauben.',
      bewegungen: [
        { b: schr, teil: s1.filter((i) => !paar.includes(i)), start: 0.4, dauer: 0.8 },
        ...R[0].bretter.slice(1).flatMap((q, i) => [auf(q.b, 1.2 + i * 1.3, 0.9), { b: schr, teil: q.schrauben, start: 2.2 + i * 1.3, dauer: 0.5 }]),
      ],
      fahnen: [{ an: P(ende(stossBei), 30, 70), text: 'Stoß auf Lattenmitte', dx: -40, dy: -110, ab: 2.2 }],
      personen: [wer(1, 2700), wer(2, 4600)],
    },
    {
      titel: 'Zweite Reihe mit der Lehre', dauer: 8, kamera: nah, ohne,
      text: `Nächstes Brett ${komma(S.ueber)} cm über das untere schieben. Eine Lehre aus Brettresten macht jede Reihe gleich: Unterkante zu Unterkante ${komma(deck)} cm.`,
      bewegungen: [auf(zweites.b, 0.6, 1.6), { b: schr, teil: zweites.schrauben, start: 6, dauer: 0.7 }],
      masse: [
        { a: P(X(330), 44, erstes.z0), b: P(X(330), 44, zweites.z0), text: `${komma(deck)} cm`, dx: 48, ab: 2.6 },
        { a: P(X(90), 44, zweites.z0), b: P(X(90), 44, erstes.zt), text: `${komma(erstes.zt - zweites.z0)} cm`, dx: -46, ab: 4 },
      ],
    },
    {
      titel: `Bis Reihe ${ik}`, dauer: Math.max(unten.dauer, 0.5 + R[1].bretter.length * 0.5), kamera: weit, ohne,
      text: 'Reihe für Reihe nach oben. Stöße in jeder Reihe um ein Lattenfeld versetzen, damit nie zwei Fugen übereinander liegen. Alle 5 Reihen die Höhe nachmessen.',
      bewegungen: [...reiheBauen({ bretter: R[1].bretter.slice(1) }, 0, 0.2), ...unten.w],
    },
  ]
  if (klink) {
    const ko = kb.b.teile.quader, xm = (kb.x0 + kb.x1) / 2, a = ko.map((q) => ({ q, z1: Math.max(q[2], q[2] + q[8] * q[13]) })).sort((p, q) => p.z1 - q.z1)[0]
    const [xa, xb] = [a.q[S.L], a.q[S.L] + a.q[3 + S.L] * a.q[12]].sort((p, q) => p - q)
    buch.push({
      titel: 'Am Fenster ausklinken', dauer: 8, kamera: { pos: P(xm - v * 700, 2300, kb.z1 + 520), ziel: P((xa + xb) / 2, 0, kb.z1 + 60) }, ohne,
      text: `Reihe ${klink.nr} läuft unter dem Fenster durch. Ausschnitt am Bauteil anzeichnen, mit der Stichsäge sägen, 5 mm Luft zur Fensterbank lassen.`,
      bewegungen: [...reiheBauen({ bretter: klink.bretter }, 0.6, 1.1)],
      masse: [{ a: P(xa, 50, a.z1 + 6), b: P(xb, 50, a.z1 + 6), text: `${cm(xb - xa)} cm`, dy: -22, ab: 3 }],
    })
  }
  if (giebel) {
    const bisT = block(R.slice(ik + 1, traufReihe)), hoch = block(R.slice(traufReihe + 1)), erste = R[traufReihe], q = erste.bretter[0], xg = anfang(q)
    const reihenfolge = [...S.rand].sort((a, b) => vm(a)[2] - vm(b)[2]), g0 = [...abschluss].sort((a, b) => v * (a.teile.quader[0][S.L] - b.teile.quader[0][S.L]))
    buch.push(
      {
        titel: `Volle Breite bis Reihe ${traufReihe}`, dauer: bisT.dauer, kamera: weit, ohne,
        text: 'Neben dem Fenster stoßen die Bretter stumpf an die Laibung. Über dem Sturz wieder ausklinken. Hirnholz nach jedem Schnitt streichen.',
        bewegungen: bisT.w,
      },
      {
        titel: 'Erste Reihe in der Schräge', dauer: 7, ohne: [...ohne, ...dachhaut], kamera: { pos: P(xg - v * 500, 2300, erste.z1 + 500), ziel: P(xg + v * 450, 0, erste.z1 - 20) },
        text: `Ab Reihe ${erste.nr} endet das Brett am Dach: Enden mit 30° schräg sägen, von unten hinter das Ortgangbrett schieben. Es verdeckt den Schnitt. Dach und Ortgang sind hier ausgeblendet.`,
        bewegungen: reiheBauen(erste, 0.6, 1.1),
        fahnen: [{ an: P(xg + v * 60, 30, erste.z1 - 60), text: '30° schräg sägen, 1 cm Luft zum Dach', dx: 60, dy: -120, ab: 3 }],
      },
      {
        titel: `Giebel bis Reihe ${n}`, dauer: hoch.dauer, kamera: weit, ohne,
        text: 'Vom Gerüst aus Reihe für Reihe bis zum First, jede auf beiden Seiten 21 cm kürzer. Den Anschlag der Kappsäge einmal auf 30° stellen und so lassen.',
        bewegungen: hoch.w,
      },
      ...(abschluss.length ? [{
        titel: 'Abschlussbretter am Dachrand', dauer: 9, ohne, kamera: { pos: P(X(breite * 0.3), 3600, 4300), ziel: P(X(breite * 0.42), 0, 4750) },
        text: `Zwei Bretter (${k}) schräg unter den Dachrand schrauben, am First stumpf gestoßen. Auf jeder Latte eine Schraube (${ks}).`,
        bewegungen: [...g0.map((b, i) => ({ b, start: 0.5 + i * 2.6, dauer: 1.4, von: P(0, 500, 0).map((w, m) => w - P(0, 0, 0)[m]) })), { b: schr, teil: reihenfolge, start: 6, dauer: 0.8 }],
      }] : []),
      {
        titel: 'Kontrolle', dauer: 6, kamera: weit, ohne,
        text: 'Von weitem schauen: alle Linien waagerecht, die Fugen versetzt, am Dachrand sind keine Brettenden zu sehen. Unten bleibt das Lüftungsprofil frei.',
        fahnen: [{ an: P(X(breite * 0.45), 40, S.l.z0), text: 'Luft hinein: Lüftungsprofil frei halten', dx: 20, dy: 80 }],
      },
    )
    return { kapitel: buch }
  }
  buch.push(
    {
      titel: `Bis Reihe ${n - 1}`, dauer: oben.dauer, kamera: weit, ohne,
      text: 'Neben Fenstern und Türen stoßen die Bretter stumpf an die Laibung. Über dem Sturz wieder ausklinken. Hirnholz nach jedem Schnitt streichen.',
      bewegungen: oben.w,
    },
    {
      titel: 'Oberste Reihe', dauer: 7, ohne: [...ohne, ...dachhaut], kamera: { pos: P(X(-250), 1500, letzte.z1 + 330), ziel: P(X(950), 0, letzte.z1 - 90) },
      text: 'Die letzte Reihe passt mit voller Brettbreite. Darüber bleiben 2 cm Luft: Hier strömt die Luft unters Dach. Dach und Rinne sind hier ausgeblendet.',
      bewegungen: reiheBauen(letzte, 0.6, 1.0),
      fahnen: [{ an: P(X(700), 20, letzte.z1 + 8), text: '2 cm Luft, nicht zustopfen', dx: 60, dy: -110, ab: 4 }],
    },
    {
      titel: 'Kontrolle', dauer: 6, kamera: weit, ohne,
      text: 'Von weitem schauen: alle Linien waagerecht, die Fugen versetzt. Unten 2 cm unter der Bodenplatte, Luft kommt unten hinein und oben heraus.',
      fahnen: [{ an: P(X(3600), 40, S.l.z0), text: 'Luft hinein: Lüftungsprofil frei halten', dx: 20, dy: 80 }, { an: P(X(3600), 40, letzte.z1), text: 'Luft heraus', dx: 30, dy: -90 }],
    },
  )
  return { kapitel: buch }
}

export const DREHBUCH_HUELLE = { 'HU.02': fensterEinsetzen, 'HU.08': stuelpschalung, 'HU.09': stuelpschalung, 'HU.10': stuelpschalung, 'HU.11': stuelpschalung }
