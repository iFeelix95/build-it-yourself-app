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

/**
 * Fallrohr in eigenen Koordinaten, von außen gesehen: x = nach rechts ab Rohrachse, r = Abstand vor dem Ständerwerk, z = Höhe.
 * Teile von oben nach unten: Bogen, Zwischenstück, Bogen, senkrechtes Rohr.
 */
export function fallrohre(teile, h) {
  const mid = (h.y0 + h.y1) / 2
  return teile.filter((b) => b.rolle === 'FAR' && b.familie && b.familie.orte && b.familie.orte.length === 4).map((b) => {
    const o = b.familie.orte.map((q) => q.slice(1, 4)), laengs = (n) => b.familie.orte[n].slice(7, 10).map((w) => w * 1000)
    const aus = o[0][1] > mid ? 1 : -1, v = -aus, wand = aus > 0 ? h.y1 : h.y0, x0 = o[0][0]
    const sch = teile.find((t) => t.rolle === 'FRS' && t.familie && Math.sign(t.familie.orte[0][2] - mid) === aus)
    return { b, sch, o, aus, v, x0, seite: aus > 0 ? 'Nord' : 'Süd', P: (x, r, z) => [x0 + v * x, wand + aus * r, z], V: (x, r, z) => [v * x, aus * r, z],
      kurz: laengs(1), lang: laengs(3), ende: summe(o[3], laengs(3)), r: Math.abs(o[3][1] - wand), z: [...new Set(sch ? sch.familie.orte.map((q) => q[3]) : [])].sort((a, c) => a - c) }
  }).filter((g) => g.sch).sort((a, c) => a.aus - c.aus)
}

function fallrohrMontage(step, teile, h) {
  const G = fallrohre(teile, h)
  if (!G.length) return null
  const g = G[0], { P, V, o } = g, k = g.b.buchstabe, ks = g.sch.buchstabe, unterkante = -20
  const ohne = ['Süd', 'Nord', 'West', 'Ost'], hinten = g.z.map((z) => g.sch.familie.orte.findIndex((q) => q[3] === z && /^FRS/.test(q[0]))), vorn = g.z.map((z) => g.sch.familie.orte.findIndex((q) => q[3] === z && /^FRV/.test(q[0])))
  const lKurz = Math.hypot(...g.kurz), lLang = Math.hypot(...g.lang), dir = g.kurz.map((q) => q / lKurz), zurueck = (d) => dir.map((q) => q * d)
  const oben = { pos: P(-1500, 2300, 2050), ziel: P(60, 380, 2380) }, ganz = { pos: P(-2100, 4600, 1500), ziel: P(150, 200, 1330) }, nahSchelle = { pos: P(-560, 640, g.z[0] + 300), ziel: P(10, 150, g.z[0]) }
  const wer = (nr, x, r) => ({ nr, pos: P(x, r, -250), blick: P(0, g.r, 0).slice(0, 2) })
  // Bögen und kurzes Rohr werden am Boden verbunden und als Ganzes gerade hochgeschoben: schräg schieben geht nicht, da ist die Wand
  const park = V(-700, 700, -1500)
  const nordweg = (q) => [
    { b: q.sch, teil: q.z.map((z) => q.sch.familie.orte.findIndex((w) => w[3] === z && /^FRS/.test(w[0]))), start: 0.4, dauer: 0.8, von: q.V(0, 260, 0) },
    ...[0, 1, 2].map((teil) => ({ b: q.b, teil, start: 1.6, dauer: 1.6, von: q.V(0, 120, -160) })),
    { b: q.b, teil: 3, start: 4.1, dauer: 1, von: q.V(0, 420, -60) },
    { b: q.sch, teil: q.z.map((z) => q.sch.familie.orte.findIndex((w) => w[3] === z && /^FRV/.test(w[0]))), start: 5.4, dauer: 0.8, von: q.V(0, 260, 0) },
  ]
  return { kapitel: [
    {
      titel: 'Überblick', dauer: 6, kamera: { pos: P(-6200, 7200, 3000), ziel: P(-1700, 0, 1400) }, ohne,
      text: `Zwei Fallrohre (${k}): eins an der Südseite rechts, eins an der Nordseite rechts. Jedes besteht aus zwei Bögen und zwei geraden Stücken.`,
      fahnen: [{ an: o[0], text: 'Stutzen der Rinne', dx: -90, dy: -90 }, { an: P(0, 100, 1000), text: 'hier läuft das Rohr herunter', dx: -120, dy: 60 }],
    },
    {
      titel: 'Achse und Schellen anzeichnen', dauer: 7, kamera: ganz, ohne,
      text: `Lot vom Stutzen auf die Fassade übertragen: die Achse liegt 20 cm neben der Hausecke des Rahmens, dahinter steht ein Ständer. Zwei Punkte für die Schellen (${ks}) anzeichnen.`,
      schnur: { a: P(0, 134, 2500), b: P(0, 134, unterkante), ab: 0.4 },
      masse: [
        { a: P(120, 134, unterkante), b: P(120, 134, g.z[0]), text: `${cm(g.z[0] - unterkante)} cm`, dx: 50, ab: 1.6 },
        ...g.z.slice(1).map((z, i) => ({ a: P(120, 134, g.z[i]), b: P(120, 134, z), text: `${cm(z - g.z[i])} cm`, dx: 50, ab: 2.6 + i })),
      ],
      fahnen: [{ an: P(0, 134, unterkante), text: 'ab Unterkante Brett messen', dx: -120, dy: 60, ab: 1.6 }],
    },
    {
      titel: 'Hintere Schellenhälften eindrehen', dauer: 8, kamera: nahSchelle, ohne,
      text: `Mit 8 mm vorbohren. Stockschraube durch Brett und Holzfaser ${komma(275 - g.r, 0)} cm tief in den Ständer drehen, bis die Rohrachse ${cm(g.r - 131)} cm vor der Schalung steht.`,
      bewegungen: hinten.map((teil, i) => ({ b: g.sch, teil, start: 0.6 + i * 2.6, dauer: 2, von: V(0, 260, 0) })),
      fahnen: [{ an: P(0, g.r - 60, g.z[0]), text: 'Schelle offen, Laschen waagerecht', chip: ks, dx: 90, dy: 80, ab: 2.8 }],
    },
    {
      titel: 'Rohr zuschneiden', dauer: 6, kamera: ganz, ohne,
      text: `Ein Rohr von 3 m reicht: ${cm(lKurz)} cm für das Stück zwischen den Bögen und ${cm(lLang)} cm für das senkrechte Rohr. Metallsäge statt Winkelschleifer, sonst rostet die Schnittkante. Grat entfernen.`,
      fahnen: [{ an: summe(o[1], mal(g.kurz, 0.5)), text: `${cm(lKurz)} cm schräg`, dx: -100, dy: -50, ab: 0.6 }, { an: P(0, g.r, 1000), text: `${cm(lLang)} cm senkrecht`, dx: -120, dy: 30, ab: 1.4 }],
    },
    {
      titel: 'Schrägstück am Boden zusammenstecken', dauer: 9, kamera: { pos: summe(P(-1500, 2300, 2050), park), ziel: summe(P(60, 380, 2380), park) }, ohne,
      text: `Bogen, kurzes Rohr (${cm(lKurz)} cm), Bogen, jeweils 4 cm überdeckt. Regel für jede Verbindung: Das obere Teil steckt im unteren, dann läuft kein Wasser heraus. Beide Enden stehen parallel.`,
      bewegungen: [0, 1, 2].map((teil) => ({ b: g.b, teil, start: 0.3 + teil * 1.8, dauer: 1.6, von: summe(park, zurueck(teil * 160 + (teil ? 120 : 0))), stationen: [{ kapitel: 4, start: 0.3 + teil * 1.8, dauer: 1.6, lage: park }, { kapitel: 5, start: 0.4, dauer: 2, lage: [0, 0, -45] }, { kapitel: 5, start: 3.2, dauer: 1.6, lage: [0, 0, 0] }] })),
      fahnen: [{ an: summe(o[0], [0, 0, 70], park), text: 'Muffe oben', chip: k, dx: -110, dy: -40, ab: 2 }, { an: summe(o[1], mal(g.kurz, 0.5), park), text: 'Rohr', chip: k, dx: 110, dy: 0, ab: 3.8 }, { an: summe(o[2], park), text: 'Auslauf parallel zum Einlauf', chip: k, dx: 110, dy: 60, ab: 5.6 }],
    },
    {
      titel: 'Schrägstück auf den Stutzen schieben', dauer: 8, kamera: oben, ohne,
      text: 'Fertiges Stück gerade nach oben 4 cm auf den Stutzen schieben, Auslauf zur Wand. Eine Person hält, bis das lange Rohr steht.',
      fahnen: [{ an: summe(o[0], [0, 0, 70]), text: '4 cm überdeckt', dx: 100, dy: 40, ab: 5 }, { an: o[2], text: 'Auslauf über der Schelle', dx: 110, dy: 40, ab: 5 }],
    },
    {
      titel: 'Senkrechtes Rohr einsetzen', dauer: 8, kamera: ganz, ohne,
      text: 'Rohr unten ins Standrohr stellen, oben in die offenen Schellen drücken und 4 cm auf den Bogen hochschieben. Das Standrohr im Boden liegt schon.',
      bewegungen: [{ b: g.b, teil: 3, start: 0.6, dauer: 1.8, von: V(0, 520, -45), stationen: [{ kapitel: 6, start: 0.6, dauer: 1.8, lage: [0, 0, -45] }, { kapitel: 6, start: 3.2, dauer: 1.2, lage: [0, 0, 0] }] }],
      fahnen: [{ an: summe(o[2], [0, 0, -75]), text: '4 cm auf den Bogen', dx: 120, dy: -30, ab: 4.4 }, { an: P(0, g.r, -60), text: 'ins Standrohr', dx: 110, dy: 30, ab: 2.4 }],
      personen: [wer(1, -620, 500), wer(2, 700, 700)],
    },
    {
      titel: 'Schellen schließen', dauer: 7, kamera: nahSchelle, ohne,
      text: 'Vordere Hälften aufsetzen und mit je zwei Schrauben anziehen. Das Rohr sitzt fest, wird aber nicht gequetscht. Mit der Wasserwaage prüfen, ob es lotrecht steht.',
      bewegungen: vorn.map((teil, i) => ({ b: g.sch, teil, start: 0.6 + i * 2, dauer: 1.4, von: V(0, 220, 0) })),
      fahnen: [{ an: P(65, g.r + 5, g.z[0]), text: 'je Seite eine Schraube', chip: ks, dx: 90, dy: 70, ab: 2.4 }],
    },
    ...(G[1] ? [{
      titel: 'Zweites Fallrohr', dauer: 8, kamera: { pos: G[1].P(-2100, 4600, 1500), ziel: G[1].P(150, 200, 1330) }, ohne,
      text: `An der Seite ${G[1].seite} genauso: gleiche Maße, gleiche Reihenfolge.`,
      bewegungen: nordweg(G[1]),
    }] : []),
    {
      titel: 'Kontrolle', dauer: 7, kamera: ganz, ohne,
      text: 'Einen Eimer Wasser in die Rinne gießen: Es läuft zum Stutzen, alle Steckstellen bleiben trocken, unten kommt alles im Standrohr an.',
      fahnen: [{ an: summe(o[0], [0, 0, 60]), text: 'trocken?', dx: -90, dy: -50, ab: 0.8 }, { an: o[2], text: 'trocken?', dx: 100, dy: -30, ab: 1.6 }, { an: P(0, g.r, 1200), text: 'lotrecht', dx: 100, dy: 40, ab: 2.4 }],
    },
  ] }
}

const aussenAlle = ['Süd', 'Nord', 'West', 'Ost']
/** Schritt HU.01: Anschlussband und Tragklötze auf den Brüstungen, von innen gebaut */
function bruestungen(step, teile, h, alle, exp) {
  const fen = alle.filter((b) => b.rolle === 'FEN' && b.familie && b.familie.orte), bd = teile.filter((b) => b.rolle === 'FBD'), kz = teile.filter((b) => b.rolle === 'FKZ')
  if (!fen.length || !exp || !bd.length || bd[0].teile.quader.length < 4) return null
  const naechste = (l, p) => [...l].map((b) => ({ b, d: Math.hypot(...b.teile.quader[0].slice(0, 2).map((q, i) => q - p[i])) })).sort((a, c) => a.d - c.d)[0].b
  const F = fen.map((b) => { const f = fenster(b, alle), m = f.P(f.W / 2, 0, 0); return { ...f, bd: naechste(bd, m), kz: naechste(kz, m) } }), f = F[0], { P, V, Q, W } = f, zb = -12
  const waende = exp.module.filter((m) => m.art === 'AW').map((m) => m.id)
  const spanne = (q) => { const a = Q(q.slice(0, 3)), e = Q(q.slice(0, 3).map((w, i) => w + q[3 + i] * q[12] + q[6 + i] * q[13])); return [Math.min(a[0], e[0]), Math.max(a[0], e[0])] }
  const kl = f.kz.teile.quader.map((q, i) => ({ i, u: spanne(q) })).sort((a, b) => a.u[0] - b.u[0]), kb = f.bd.buchstabe, kk = f.kz.buchstabe
  const seiten = f.bd.teile.quader.map((q, i) => ({ i, u: spanne(q)[0], h: q[14] })).filter((q) => q.h > 45 && q.h < 55).sort((a, b) => a.u - b.u)
  const innen = { pos: P(W * 0.5 - 500, 1500, 900), ziel: P(W * 0.5, 0, -60) }, ecke = { pos: P(520, 640, 420), ziel: P(20, 0, 0) }, aussen = { pos: P(W * 0.5 + 700, -1500, 420), ziel: P(W * 0.5, 0, -60) }
  const basis = { waende, ohne: aussenAlle }
  return { kapitel: [
    {
      titel: 'Überblick', dauer: 6, ohne: aussenAlle, kamera: { pos: [h.x0 - 6200, h.y0 - 7200, 4200], ziel: [h.x0 + 2600, h.y0 + 2200, 1500] },
      text: `${F.length} Fensteröffnungen bekommen unten ein Dichtband (${kb}) und Klötze (${kk}). Das Band leitet Wasser nach außen, auf den Klötzen steht später das Fenster.`,
      fahnen: F.map((g, i) => [g, i]).filter(([g]) => g.n[0] > 0.5 || g.n[1] > 0.5).map(([g, i]) => ({ an: g.P(g.W / 2, 0, 0), text: `Öffnung ${i + 1}`, dx: i ? 20 : -60, dy: 90 + (i % 2) * 40 })),
    },
    {
      titel: 'Band auf die Brüstung kleben', dauer: 7, kamera: innen, ...basis,
      text: `Brüstung abfegen. Band 20 cm breit und ${cm(W + 24 + 100)} cm lang abschneiden, Schutzfolie abziehen. 10 cm liegen auf der Brüstung, der Rest steht außen über.`,
      bewegungen: [{ b: f.bd, teil: 0, start: 0.6, dauer: 1.8, von: V(0, 0, 260) }],
      masse: [{ a: P(W * 0.3, -60, zb + 4), b: P(W * 0.3, 41, zb + 4), text: '10,1 cm', dx: -60, ab: 2.6 }],
    },
    {
      titel: 'Außen nach unten umlegen', dauer: 6, kamera: aussen, ...basis,
      text: 'Den Überstand außen über die Kante nach unten legen, 8 cm auf die Holzfaser. An beiden Enden steht das Band 5 cm über die Öffnung hinaus.',
      bewegungen: [{ b: f.bd, teil: 1, start: 0.5, dauer: 1.4, von: V(0, -160, 60) }],
      masse: [{ a: P(W * 0.75, -64, zb), b: P(W * 0.75, -64, zb - 80), text: '8 cm', dx: 60, ab: 2 }, { a: P(-62, -64, zb - 40), b: P(-12, -64, zb - 40), text: '5 cm', dy: 50, ab: 3 }],
    },
    {
      titel: 'An den Seiten hochziehen', dauer: 6, kamera: ecke, ...basis,
      text: 'Links und rechts das Band 5 cm an der Laibung hochführen. In der Ecke falten, nicht einschneiden: ein Schnitt genau hier ist später das Leck.',
      bewegungen: seiten.map((q, i) => ({ b: f.bd, teil: q.i, start: 0.5 + i * 1.2, dauer: 1.1, von: V(i ? -140 : 140, 0, 60) })),
      masse: [{ a: P(-9, 40, zb), b: P(-9, 40, zb + 51), text: '5 cm', dx: 60, ab: 2 }],
      fahnen: [{ an: P(-11, -20, zb + 1), text: 'gefaltet, nicht geschnitten', chip: kb, dx: 120, dy: 90, ab: 2.8 }],
    },
    {
      titel: 'Fest andrücken', dauer: 5, kamera: innen, ...basis,
      text: 'Mit der Andrückrolle von der Mitte nach außen rollen, bis keine Falte und keine Blase mehr da ist. Butyl klebt nur unter Druck.',
      fahnen: [{ an: P(W * 0.5, -10, zb), text: 'von der Mitte nach außen rollen', dx: 60, dy: -110, ab: 0.6 }],
    },
    {
      titel: 'Klötze legen', dauer: 8, kamera: { pos: P(W * 0.35, 1100, 620), ziel: P(W * 0.4, 20, -20) }, ...basis,
      text: `${kl.length} Klötze (${kk}, 1,2 cm dick) auf das Band legen, innen bündig mit dem Ständer. Maß jeweils von der linken Laibung. So trifft später keine Schraube einen Klotz.`,
      bewegungen: kl.map((q, i) => ({ b: f.kz, teil: q.i, start: 0.5 + i * 1, dauer: 0.8, von: V(0, 0, 160) })),
      masse: kl.map((q, i) => ({ a: P(-12, 84 + i * 45, zb + 4), b: P(q.u[0], 84 + i * 45, zb + 4), text: `${cm(q.u[0] + 12)} cm`, dy: 26, ab: 1.4 + i * 1 })),
    },
    {
      titel: 'Übrige Öffnungen', dauer: 7, ohne: aussenAlle, kamera: { pos: [h.x0 - 6200, h.y0 - 7200, 4200], ziel: [h.x0 + 2600, h.y0 + 2200, 1500] },
      text: `Bei den anderen ${F.length - 1} Öffnungen genauso. Das kleine Badfenster hat nur zwei Klötze.`,
      bewegungen: F.slice(1).flatMap((g, i) => [{ b: g.bd, start: 0.4 + i * 1, dauer: 0.7, von: g.V(0, 0, 200) }, { b: g.kz, start: 1 + i * 1, dauer: 0.5, von: g.V(0, 0, 200) }]),
    },
    {
      titel: 'Kontrolle', dauer: 6, kamera: innen, ...basis,
      text: 'Wasserwaage über die Klötze legen: Sie liegen waagerecht, höchstens 1 mm Unterschied. Sonst dünne Plättchen unterlegen. Das Band hat keine Falten.',
      schnur: { a: P(kl[0].u[0], 40, zb + 14), b: P(kl[kl.length - 1].u[1], 40, zb + 14), ab: 0.5 },
    },
  ] }
}

/** Außenwandseiten in eigenen Koordinaten, von außen gesehen: x = von links nach rechts ab Rahmenecke, r = vor dem Ständerwerk */
export function seiten(h) {
  return [['Süd', 0, -1, h.y0], ['West', 1, -1, h.x0], ['Nord', 0, 1, h.y1], ['Ost', 1, 1, h.x1]].map(([name, L, aus, ebene]) => {
    const T = 1 - L, v = L === 0 ? -aus : aus, lo = L ? h.y0 : h.x0, hi = L ? h.y1 : h.x1, x0 = v > 0 ? lo : hi
    const P = (x, r, z) => (L === 0 ? [x0 + v * x, ebene + aus * r, z] : [ebene + aus * r, x0 + v * x, z])
    const Q = (p) => [v * (p[L] - x0), aus * (p[T] - ebene), p[2]]
    return { name, L, T, v, aus, breite: hi - lo, P, Q, V: (x, r, z) => (L === 0 ? [v * x, aus * r, z] : [aus * r, v * x, z]) }
  })
}
const huelleQ = (S, qs) => { const p = qs.flatMap(quaderCorners).map(S.Q), g = (i, f) => f(...p.map((q) => q[i])); return { x0: g(0, Math.min), x1: g(0, Math.max), r0: g(1, Math.min), r1: g(1, Math.max), z0: g(2, Math.min), z1: g(2, Math.max) } }
/** Bauteile einer Rolle auf einer Seite; nah = größter Abstand der Innenkante vom Ständerwerk */
const aufSeite = (S, l) => l.map((b) => ({ b, m: S.Q(mitteVon(b)) })).filter((q) => q.m[1] > 0 && q.m[1] < 200 && q.m[0] > -150 && q.m[0] < S.breite + 150)
const mitteVon = (b) => { const p = b.teile.quader ? b.teile.quader.flatMap(quaderCorners) : b.teile.zyl.flatMap((q) => [q.slice(0, 3), q.slice(3, 6)]); return [0, 1, 2].map((i) => (Math.min(...p.map((q) => q[i])) + Math.max(...p.map((q) => q[i]))) / 2) }

/** Holzfaserplatten im Giebeldreieck je Giebelseite, von links nach rechts mit ihren Schrauben (li/re = Höhe der Kanten) */
export function giebelplatten(teile, h) {
  return seiten(h).filter((S) => S.L).map((S) => {
    const platten = teile.filter((b) => b.rolle === 'HFG').map((b) => {
      const x = Math.abs(b.profil.von - h.x0) < 200 ? b.profil.von : b.profil.bis, p = b.profil.punkte.map(([y, z]) => S.Q([x, y, z])), xs = p.map((q) => q[0]), x0 = Math.min(...xs), x1 = Math.max(...xs), z0 = Math.min(...p.map((q) => q[2]))
      const hoehe = (u) => Math.max(...p.filter((q) => Math.abs(q[0] - u) < 1).map((q) => q[2])) - z0
      return { b, r: p[0][1], x0, x1, z0, li: hoehe(x0), re: hoehe(x1) }
    }).filter((q) => q.r > 0 && q.r < 100).sort((a, b) => a.x0 - b.x0)
    for (const b of teile.filter((q) => q.rolle === 'HGS')) { const m = S.Q(b.teile.zyl[0]); if (m[1] < 0 || m[1] > 100) continue; const p = platten.find((q) => m[0] > q.x0 && m[0] < q.x1); if (p) p.hgs = b }
    return { S, platten }
  }).filter((q) => q.platten.length && q.platten.every((p) => p.hgs))
}

/** Lattung je Seite: Latten von links nach rechts mit ihren Schrauben, Lüftungswinkel nach Lage */
export function lattung(teile, h) {
  return seiten(h).map((S) => {
    const [flp] = aufSeite(S, teile.filter((b) => b.rolle === 'FLP')), [flv] = aufSeite(S, teile.filter((b) => b.rolle === 'FLV'))
    if (!flp || !flv || !flp.b.familie) return null
    const latten = aufSeite(S, teile.filter((b) => b.rolle === 'FLA')).map(({ b }) => ({ b, ...huelleQ(S, b.teile.quader), schrauben: [] })).sort((a, b) => a.x0 - b.x0 || a.z0 - b.z0)
    flv.b.teile.zyl.forEach((q, i) => { const p = S.Q(q); const l = latten.find((w) => p[0] > w.x0 && p[0] < w.x1 && p[2] > w.z0 && p[2] < w.z1); if (l) l.schrauben.push({ i, z: p[2] }) })
    latten.forEach((l) => l.schrauben.sort((a, b) => a.z - b.z))
    const winkel = flp.b.teile.quader.map((q, i) => ({ i, ...huelleQ(S, [q]) })).sort((a, b) => a.x0 - b.x0)
    return { S, flp: flp.b, flv: flv.b, latten, winkel, unten: winkel.filter((w) => w.z0 < 5) }
  }).filter(Boolean)
}

function lattungSetzen(step, teile, h) {
  const D = lattung(teile, h)
  if (D.length < 4) return null
  const d = D[0], { S, latten, winkel, unten, flp, flv } = d, { P, V } = S, ke = latten[0].b.buchstabe, ka = latten[2].b.buchstabe, ks = flv.buchstabe, kp = flp.buchstabe, ohne = aussenAlle
  const ecke = latten[0], zwei = latten.find((l) => l.x0 > ecke.x1 + 50), weit = { pos: P(-2500, 7600, 2900), ziel: P(4600, 0, 1150) }, links = { pos: P(-900, 3600, 1700), ziel: P(1500, 60, 1250) }, nah = { pos: P(-330, 760, 380), ziel: P(170, 70, 40) }
  const oben = winkel.filter((w) => w.z0 > 2700), mitte = winkel.filter((w) => w.z0 > 5 && w.z0 < 2700)
  // erste Fensteröffnung der Seite: Winkel oben und unten, Latten links und rechts
  const o = mitte.find((w) => mitte.some((q) => q !== w && Math.abs(q.x0 - w.x0) < 5 && q.z0 < w.z0 - 300)) || mitte[0], mo = mitte.filter((w) => Math.abs((w.x0 + w.x1) / 2 - (o.x0 + o.x1) / 2) < 5)
  const lo = latten.filter((l) => Math.abs(l.x1 - o.x0) < 3 || Math.abs(l.x0 - o.x1) < 3), uw = Math.min(...mo.map((w) => w.z0)), ow = Math.max(...mo.map((w) => w.z1)), um = (o.x0 + o.x1) / 2
  const fertig = new Set([ecke, ...lo]), rest = latten.filter((l) => !fertig.has(l))
  const G = giebelplatten(teile, h), g = G[0], gm = g && g.platten[Math.ceil(g.platten.length / 2) - 1], kg = gm && gm.b.buchstabe, kt = gm && gm.hgs.buchstabe
  const platte = (p, S, t, dauer) => [{ b: p.b, start: t, dauer, von: S.V(0, 420, 0) }, { b: p.hgs, start: t + dauer + 0.1, dauer: 0.5, von: S.V(0, 160, 0) }]
  const giebelBlick = (S) => ({ pos: S.P(S.breite * 0.32, 7200, 4300), ziel: S.P(S.breite * 0.5, 0, 3650) })
  const latte = (l, t, dauer, b = flv) => [{ b: l.b, start: t, dauer, von: V(0, 260, 0) }, ...(l.schrauben.length ? [{ b, teil: l.schrauben.map((q) => q.i), start: t + dauer, dauer: Math.min(0.4, dauer) }] : [])]
  const sz = ecke.schrauben, je = 7 / rest.length, je2 = D.slice(1).map((q) => 2.6 / q.latten.length)
  return { kapitel: [
    {
      titel: 'Überblick', dauer: 6, kamera: weit, ohne,
      text: `Senkrechte Latten 3 × 5 cm (${ka}) halten die Schalung und schaffen dahinter 3 cm Luft. Unten, oben und an jeder Öffnung sperrt ein gelochter Winkel (${kp}) Insekten aus.`,
      fahnen: [{ an: P(ecke.x0 + 25, 60, 1500), text: 'hier anfangen', dx: -60, dy: -80 }],
    },
    ...(!g ? [] : [
      {
        titel: 'Giebeldreieck: erste Platte', dauer: 9, kamera: { pos: g.S.P(g.S.breite * 0.3, 4200, 4100), ziel: g.S.P((gm.x0 + gm.x1) / 2, 0, 3850) }, ohne,
        text: `Über der Giebelwand fehlt noch die Holzfaser (${kg}, 6 cm). Erste Platte: 125 cm breit, links ${cm(gm.li)} cm, rechts ${cm(gm.re)} cm hoch, oben 30° schräg gesägt. Auf die Wandplatte stellen, rechte Kante auf die Mitte des Firstständers.`,
        bewegungen: [{ b: gm.b, start: 0.6, dauer: 1.8, von: g.S.V(0, 700, 0) }],
        masse: [{ a: g.S.P(gm.x0, 66, gm.z0), b: g.S.P(gm.x0, 66, gm.z0 + gm.li), text: `${cm(gm.li)} cm`, dx: -44, ab: 2.8 }, { a: g.S.P(gm.x1, 66, gm.z0), b: g.S.P(gm.x1, 66, gm.z0 + gm.re), text: `${cm(gm.re)} cm`, dx: 44, ab: 2.8 }, { a: g.S.P(gm.x0, 66, gm.z0), b: g.S.P(gm.x1, 66, gm.z0), text: '125 cm', dy: 34, ab: 2.8 }],
        fahnen: [{ an: g.S.P(gm.x1, 62, gm.z0 + 900), text: 'Mitte Firstständer', dx: 90, dy: -30, ab: 4.4 }],
      },
      {
        titel: 'Platte festschrauben', dauer: 8, kamera: { pos: g.S.P(g.S.breite * 0.3, 4200, 4100), ziel: g.S.P((gm.x0 + gm.x1) / 2, 0, 3850) }, ohne,
        text: `${gm.hgs.teile.zyl.length} Tellerkopfschrauben 6 × 120 (${kt}): auf jedem Ständer ${gm.hgs.teile.zyl.length / 3} Stück, höchstens 85 cm auseinander. Die unterste greift in den Randbalken, die oberste in den Giebelsparren. Teller bündig, nicht tiefer.`,
        bewegungen: gm.hgs.teile.zyl.map((q, i) => ({ b: gm.hgs, teil: i, start: 0.6 + i * 0.45, dauer: 0.4, von: g.S.V(0, 200, 0) })),
        fahnen: [{ an: g.S.P(gm.x0 + 20, 62, gm.z0 + 80), text: '8 cm über der Wandplatte', chip: kt, dx: -120, dy: 60, ab: 1.6 }],
      },
      ...G.map((q, n) => {
        const rest = q.platten.filter((p) => p !== gm), je = (n ? 5 : 6) / rest.length
        return {
          titel: `Giebeldreieck ${q.S.name} fertig`, dauer: n ? 7 : 8, kamera: giebelBlick(q.S), ohne,
          text: n ? 'Gegenüber genauso, dieselben Zuschnitte.' : 'Weiter von der Mitte nach außen. Jeder Stoß liegt mitten auf einem Ständer, die Platten sitzen dicht aneinander. So bläst kein Wind in die Dämmung über der Decke, und die Latten liegen bis oben auf.',
          bewegungen: rest.slice().sort((a, b) => Math.abs((a.x0 + a.x1) / 2 - q.S.breite / 2) - Math.abs((b.x0 + b.x1) / 2 - q.S.breite / 2)).flatMap((p, i) => platte(p, q.S, 0.4 + i * je, je * 0.6)),
        }
      }),
    ]),
    {
      titel: 'Ständer anzeichnen', dauer: 7, kamera: links, ohne,
      text: `Die Schrauben müssen die Ständer hinter der Holzfaser treffen. Achsen mit der Schlagschnur von der Bodenplatte bis zur Traufe übertragen: der erste ${cm((zwei.x0 + zwei.x1) / 2)} cm neben der Ecke, dann im 62,5er Raster.`,
      schnur: { a: P((zwei.x0 + zwei.x1) / 2, 62, 0), b: P((zwei.x0 + zwei.x1) / 2, 62, 2850), ab: 0.6 },
      masse: [{ a: P(0, 64, 500), b: P((zwei.x0 + zwei.x1) / 2, 64, 500), text: `${cm((zwei.x0 + zwei.x1) / 2)} cm`, dy: 34, ab: 1.6 }],
      fahnen: [{ an: P(0, 62, 500), text: 'Ecke des Rahmens', dx: -40, dy: -90, ab: 1.6 }],
    },
    {
      titel: 'Lüftungswinkel unten', dauer: 8, kamera: nah, ohne,
      text: `Winkel (${kp}) auf Höhe Oberkante Bodenplatte nach der Schnur ansetzen. Der gelochte Schenkel zeigt nach außen, der glatte nach oben: ihn auf die Holzfaser tackern. An Türen aussetzen.`,
      schnur: { a: P(-80, 92, 0), b: P(4200, 92, 0), ab: 0.2 },
      bewegungen: unten.map((w, i) => ({ b: flp, teil: w.i, start: 0.6 + i * 0.9, dauer: 1, von: V(0, 260, 0) })),
      fahnen: [{ an: P(120, 76, 1), text: 'Löcher: hier strömt die Luft ein', chip: kp, dx: 110, dy: 90, ab: 2.4 }, { an: P(260, 61, 14), text: 'glatter Schenkel, festgetackert', dx: 60, dy: -110, ab: 3.4 }],
    },
    {
      titel: 'Brett an der Hausecke', dauer: 8, kamera: { pos: P(-1000, 3000, 1500), ziel: P(420, 60, 1330) }, ohne,
      text: `An der Ecke steht statt der Latte ein Brett 3 × 10 cm (${ke}), ${cm(ecke.z1 - ecke.z0)} cm lang: Darauf treffen sich später Eckbrett und Schalung. Auf den Winkel stellen, bündig mit dem Rahmen. ${sz.length} Schrauben 6 × 140 (${ks}) durch Brett und Holzfaser in den Ständer.`,
      bewegungen: [{ b: ecke.b, start: 0.5, dauer: 1.4, von: V(0, 420, 0) }, ...sz.map((q, i) => ({ b: flv, teil: q.i, start: 2.4 + i * 0.55, dauer: 0.5, von: V(0, 160, 0) }))],
      masse: [{ a: P(ecke.x1 + 20, 92, sz[1].z), b: P(ecke.x1 + 20, 92, sz[2].z), text: `${cm(sz[2].z - sz[1].z)} cm`, dx: 54, ab: 4.4 }, { a: P(ecke.x0, 92, 700), b: P(ecke.x1, 92, 700), text: `${cm(ecke.x1 - ecke.x0)} cm`, dy: 30, ab: 2 }],
      personen: [{ nr: 1, pos: P(-500, 900, -250), blick: P(60, 0, 0).slice(0, 2) }, { nr: 2, pos: P(1100, 1000, -250), blick: P(60, 0, 0).slice(0, 2) }],
    },
    {
      titel: 'An den Öffnungen', dauer: 9, kamera: { pos: P(um - 1500, 3300, 2100), ziel: P(um, 60, (uw + ow) / 2) }, ohne,
      text: 'Links und rechts jeder Öffnung steht eine Latte bündig mit der Laibung. Über der Öffnung und unter der Fensterbank schließt je ein Winkel die Luftschicht gegen Insekten.',
      bewegungen: [...mo.map((w, i) => ({ b: flp, teil: w.i, start: 0.5 + i * 0.9, dauer: 0.9, von: V(0, 260, 0) })), ...lo.flatMap((l, i) => latte(l, 2.8 + i * 1.6, 1))],
      fahnen: [{ an: P(o.x0, 75, (uw + ow) / 2), text: 'bündig mit der Laibung', chip: ka, dx: -90, dy: -40, ab: 4.2 }, { an: P(um, 78, ow), text: 'Winkel', chip: kp, dx: 60, dy: -80, ab: 1.4 }, { an: P(um, 78, uw), text: 'Winkel', chip: kp, dx: 60, dy: 80, ab: 2.2 }],
    },
    {
      titel: 'Seite Süd fertig', dauer: 10, kamera: weit, ohne,
      text: 'Alle übrigen Latten auf die Ständerachsen, auch die kurzen über und unter den Öffnungen. Zuletzt der Winkel an der Traufe, sein glatter Schenkel zeigt nach unten.',
      bewegungen: [...mitte.filter((w) => !mo.includes(w)).map((w, i) => ({ b: flp, teil: w.i, start: 0.3 + i * 0.12, dauer: 0.4, von: V(0, 260, 0) })), ...rest.flatMap((l, i) => latte(l, 0.6 + i * je, Math.min(0.5, je * 2))), ...oben.map((w, i) => ({ b: flp, teil: w.i, start: 8.2 + i * 0.2, dauer: 0.5, von: V(0, 260, -60) }))],
    },
    ...D.slice(1).map((q, n) => ({
      titel: `Seite ${q.S.name}`, dauer: 5, kamera: { pos: q.S.P(-2500, 7600, 2900), ziel: q.S.P(q.S.breite * 0.45, 0, 1300) }, ohne,
      text: q.S.L ? 'Gleiche Reihenfolge. Lange Latten auf Höhe der Wandoberkante stoßen, oben enden sie 2 cm unter der Traglattung.' : 'Gleiche Reihenfolge wie Seite Süd, an der Haustür läuft der untere Winkel nicht durch.',
      bewegungen: [...q.winkel.map((w, i) => ({ b: q.flp, teil: w.i, start: 0.2 + i * 0.08, dauer: 0.4, von: q.S.V(0, 260, 0) })), ...q.latten.flatMap((l, i) => latte(l, 1 + i * je2[n], Math.min(0.4, je2[n] * 3), q.flv).map((m) => (m.b === l.b ? { ...m, von: q.S.V(0, 260, 0) } : m)))],
    })),
    {
      titel: 'Kontrolle', dauer: 7, kamera: links, ohne,
      text: 'Richtlatte oder Schnur quer über alle Latten: Sie liegen in einer Flucht, höchstens 3 mm Unterschied. Eine wellige Lattung sieht man später an jedem Brett.',
      schnur: { a: P(-60, 92, 1500), b: P(S.breite * 0.45, 92, 1500), ab: 0.6 },
    },
  ] }
}

/** Laibungskästen (Seiten links/rechts und Kopf) und Eckbretter mit ihren Schrauben, Seite für Seite */
export function kaesten(teile, h) {
  const K = [], E = [], fev = teile.filter((b) => b.rolle === 'FEV')
  for (const S of seiten(h)) {
    const kasten = aufSeite(S, teile.filter((b) => b.rolle === 'FLB')).map(({ b }) => {
      const q = b.teile.quader.map((w, i) => ({ i, ...huelleQ(S, [w]) })), kopf = q.reduce((a, c) => (c.x1 - c.x0 > a.x1 - a.x0 ? c : a)), [links, rechts] = q.filter((c) => c !== kopf).sort((a, c) => a.x0 - c.x0)
      return { S, b, kopf, links, rechts, x0: links.x0, x1: rechts.x1, z0: links.z0, z1: kopf.z1, tief: kopf.r1 - kopf.r0, tuer: links.z0 < 100, sKopf: [], sSeite: [] }
    }).sort((a, c) => a.x0 - c.x0)
    const ecken = aufSeite(S, teile.filter((b) => b.rolle === 'FEB')).map(({ b }) => ({ S, b, ...huelleQ(S, b.teile.quader), schrauben: [] })).filter((w) => w.r1 - w.r0 < 60)
    const [f] = fev.filter((b) => { const m = S.Q(mitteVon(b)); return m[1] > 0 && m[1] < 200 })
    if (!f) continue
    f.teile.zyl.forEach((c, i) => {
      const a = S.Q(c), e = S.Q(c.slice(3)), q = { b: f, i, x: a[0], z: a[2] }
      if (Math.abs(e[1] - a[1]) > 30) { const l = ecken.find((w) => a[0] > w.x0 && a[0] < w.x1); if (l) l.schrauben.push(q); return }
      const k = kasten.find((w) => a[0] > w.x0 - 5 && a[0] < w.x1 + 5 && a[2] > w.z0 - 5 && a[2] < w.z1 + 5)
      if (k) (a[2] > k.kopf.z0 ? k.sKopf : k.sSeite).push(q)
    })
    ecken.forEach((w) => w.schrauben.sort((a, c) => a.z - c.z))
    K.push(...kasten); E.push(...ecken)
  }
  // Ecken als Paar: das schmale Brett zuerst, das breite der Nachbarseite deckt seine Kante
  const paare = E.filter((e) => e.b.h < 170).map((s) => ({ s, v: E.filter((e) => e.b.h > 170).sort((a, c) => Math.hypot(mitteVon(a.b)[0] - mitteVon(s.b)[0], mitteVon(a.b)[1] - mitteVon(s.b)[1]) - Math.hypot(mitteVon(c.b)[0] - mitteVon(s.b)[0], mitteVon(c.b)[1] - mitteVon(s.b)[1]))[0] }))
  return { K, paare }
}

function eckenUndKaesten(step, teile, h) {
  const { K, paare } = kaesten(teile, h), k = K.find((q) => q.S.name === 'Süd' && !q.tuer)
  if (!k || paare.length !== 4) return null
  const { S } = k, { P, V } = S, kb = k.b.buchstabe, ks = k.sSeite[0].b.buchstabe, ohne = aussenAlle, um = (k.x0 + k.x1) / 2, zm = (k.z0 + k.z1) / 2
  // Vorbauen vor der Wand am Boden, dann als Ganzes hochheben und gerade hineinschieben
  const park = V(0, 1300, -(k.z0 + 235)), davor = V(0, 420, 0), weg = [{ kapitel: 2, start: 0.5, dauer: 2.2, lage: davor }, { kapitel: 2, start: 3.1, dauer: 1.6, lage: [0, 0, 0] }]
  const Pp = (x, r, z) => summe(P(x, r, z), park), teil = (q, start, von) => ({ b: k.b, teil: q.i, start, dauer: 1.2, von: summe(park, von), stationen: [{ kapitel: 1, start, dauer: 1.2, lage: park }, ...weg] })
  const boden = { pos: Pp(um - 900, 2500, k.z0 + 1750), ziel: Pp(um, 60, zm - 100) }, vorn = { pos: P(um - 1300, 3300, k.z0 + 1100), ziel: P(um, 60, zm) }
  const weit = { pos: P(-2500, 7600, 2900), ziel: P(4600, 0, 1150) }, hinten = Math.round(k.links.z1 - k.links.z0), vornH = Math.round(hinten - k.tief * Math.tan(Math.PI / 12))
  const rest = K.filter((q) => q !== k), je = 8 / rest.length
  const alle = (q, t, d) => [...['links', 'rechts', 'kopf'].map((n) => ({ b: q.b, teil: q[n].i, start: t, dauer: d, von: q.S.V(0, 420, 0) })), { b: q.sSeite[0].b, teil: [...q.sKopf, ...q.sSeite].map((s) => s.i), start: t + d, dauer: 0.3 }]
  // Ecke Süd/West zuerst, dort steht man schon
  const e = [...paare].sort((a, b) => Math.hypot(mitteVon(a.s.b)[0] - h.x0, mitteVon(a.s.b)[1] - h.y0) - Math.hypot(mitteVon(b.s.b)[0] - h.x0, mitteVon(b.s.b)[1] - h.y0))
  const { s, v } = e[0], m = mitteVon(v.b), raus = [m[0] - (h.x0 + h.x1) / 2, m[1] - (h.y0 + h.y1) / 2].map(Math.sign), eck = [h.x0, h.y0]
  const eckBlick = { pos: [eck[0] + raus[0] * 2500, eck[1] + raus[1] * 3300, 1500], ziel: [eck[0], eck[1], 1250] }, eckNah = { pos: [eck[0] + raus[0] * 700, eck[1] + raus[1] * 900, 480], ziel: [eck[0] - raus[0] * 40, eck[1] - raus[1] * 40, 90] }
  const ausS = s.S.V(0, 1, 0), ausV = v.S.V(0, 1, 0), dreh = (q, n) => q.schrauben.map((c, i) => ({ b: c.b, teil: c.i, start: 2.2 + i * (n / q.schrauben.length), dauer: 0.35, von: q.S.V(0, 160, 0) }))
  const reihen = [...new Set(v.schrauben.map((c) => Math.round(c.x)))].length
  return { kapitel: [
    {
      titel: 'Überblick', dauer: 6, kamera: weit, ohne,
      text: `Bevor die Schalung kommt, braucht sie an jeder Öffnung und an jeder Hausecke einen Anschlag: ${K.length} Laibungskästen (${kb}) und vier Ecken aus je zwei Brettern (${s.b.buchstabe} und ${v.b.buchstabe}).`,
      fahnen: [{ an: P(um, 60, k.z1), text: 'Laibungskasten', dx: 40, dy: -90 }, { an: P(0, 60, 900), text: 'Eckbretter', dx: -60, dy: -60, ab: 1 }],
    },
    {
      titel: 'Kasten am Boden vorbauen', dauer: 11, kamera: boden, ohne,
      text: `Bretter (${kb}) auf ${cm(k.tief)} cm Breite sägen. Zwei Seiten, hinten ${cm(vornH)} und vorn ${cm(hinten)} cm lang, unten 15° schräg. Kopf ${cm(k.kopf.x1 - k.kopf.x0)} cm dazwischen, je Seite zwei Schrauben (${ks}). Vorbohren, sonst reißt das Brett.`,
      bewegungen: [teil(k.links, 0.4, V(-300, 0, 0)), teil(k.rechts, 1.4, V(300, 0, 0)), teil(k.kopf, 2.6, V(0, 0, 260)), ...k.sKopf.map((q, i) => { const start = 4.4 + i * 0.6, au = V(q.x < um ? -160 : 160, 0, 0); return { b: q.b, teil: q.i, start, dauer: 0.5, von: summe(park, au), stationen: [{ kapitel: 1, start, dauer: 0.5, lage: park }, ...weg] } })],
      masse: [{ a: Pp(k.x0, k.tief, k.links.z0), b: Pp(k.x0, k.tief, k.z1), text: `${cm(hinten)} cm`, dx: -50, ab: 6.8 }, { a: Pp(k.kopf.x0, k.tief, k.z1), b: Pp(k.kopf.x1, k.tief, k.z1), text: `${cm(k.kopf.x1 - k.kopf.x0)} cm`, dy: -36, ab: 6.8 }],
      fahnen: [{ an: Pp(k.x1, k.tief, k.links.z0 + 10), text: ['unten 15° schräg,', 'die lange Seite ist vorn'].join(' '), dx: 90, dy: -40, ab: 7.6 }],
    },
    {
      titel: 'Kasten einschieben', dauer: 8, kamera: vorn, ohne,
      text: 'Zu zweit hochheben und gerade in die Öffnung schieben, bis er hinten am Blendrahmen anliegt. Unten bleibt Platz für die Fensterbank.',
      fahnen: [{ an: P(k.x1 - 10, k.tief, zm), text: 'sitzt innen an der Latte', chip: kb, dx: 90, dy: -40, ab: 5.2 }],
    },
    {
      titel: 'Ausrichten und anschrauben', dauer: 9, kamera: { pos: P(k.x0 + 1500, 1500, zm + 350), ziel: P(k.x0 + 120, 50, zm) }, ohne,
      text: `Vorderkante ${cm(k.tief - 90)} cm vor die Latte stellen, so tief wird die Schalung. Diagonalen gleich, dann von innen durch die Seitenbretter in die Latten schrauben, alle 45 cm.`,
      bewegungen: [...k.sSeite].sort((a, b) => a.x - b.x || a.z - b.z).map((q, i) => ({ b: q.b, teil: q.i, start: 1.4 + i * 0.6, dauer: 0.5, von: V(q.x < um ? 160 : -160, 0, 0) })),
      masse: [{ a: P(k.x0 - 25, 90, zm + 250), b: P(k.x0 - 25, k.tief, zm + 250), text: `${cm(k.tief - 90)} cm`, dx: -50, ab: 0.6 }],
    },
    {
      titel: 'Übrige Öffnungen', dauer: 10, kamera: { pos: P(S.breite + 2200, 7600, 3000), ziel: P(S.breite * 0.55, 0, 1200) }, ohne,
      text: 'Alle anderen Fenster genauso. An den Türen enden die Seiten unten gerade geschnitten auf Höhe der Wandschwelle.',
      bewegungen: rest.flatMap((q, i) => alle(q, 0.4 + i * je, je * 0.6)),
    },
    {
      titel: 'Seitliches Eckbrett', dauer: 9, kamera: eckBlick, ohne,
      text: `Brett 4,5 × 14,5 (${s.b.buchstabe}), ${cm(s.z1 - s.z0)} cm lang, auf das Brett der Hausecke setzen. Es endet unten ${cm(-s.z0)} cm unter der Oberkante der Bodenplatte. Mit der Wasserwaage lotrecht stellen, alle 50 cm eine Schraube.`,
      bewegungen: [{ b: s.b, start: 0.5, dauer: 1.4, von: mal(ausS, 420) }, ...dreh(s, 4.5)],
      fahnen: [{ an: s.S.P((s.x0 + s.x1) / 2, s.r1, 1500), text: 'schmales Brett zuerst', chip: s.b.buchstabe, dx: -110, dy: -60, ab: 2 }],
    },
    {
      titel: 'Vorderes Eckbrett', dauer: 11, kamera: eckBlick, ohne,
      text: `Brett 4,5 × 19,5 (${v.b.buchstabe}) davor setzen, seine Kante deckt das schmale Brett. ${reihen} Schraubenreihen: eine in das Brett der Hausecke, eine in die Kante des schmalen Bretts. So geht die Ecke nicht auf.`,
      bewegungen: [{ b: v.b, start: 0.5, dauer: 1.4, von: mal(ausV, 420) }, ...dreh(v, 6.5)],
      fahnen: [{ an: v.S.P((v.x0 + v.x1) / 2, v.r1, 1500), text: 'deckt die Kante', chip: v.b.buchstabe, dx: 110, dy: -60, ab: 2 }],
    },
    {
      titel: 'Untere Enden', dauer: 6, kamera: eckNah, ohne,
      text: 'Beide Bretter enden auf gleicher Höhe und berühren nirgends den Boden. Hirnholz unten vor dem Einbau mit Hirnholzwachs streichen, dort zieht das Holz sonst Wasser.',
      masse: [{ a: v.S.P(v.x0 > 1000 ? v.x0 : v.x1, v.r1, 0), b: v.S.P(v.x0 > 1000 ? v.x0 : v.x1, v.r1, v.z0), text: `${cm(-v.z0)} cm`, dx: 60, ab: 0.6 }],
    },
    {
      titel: 'Übrige Ecken', dauer: 9, kamera: { pos: P(S.breite + 5200, 7600, 3400), ziel: P(S.breite * 0.75, -2500, 1300) }, ohne,
      text: 'Immer zuerst das schmale, dann das breite Brett. An den Giebeln reichen die Bretter etwas höher als an den Traufen.',
      bewegungen: e.slice(1).flatMap((q, i) => [q.s, q.v].flatMap((w, j) => [{ b: w.b, start: 0.4 + i * 2.7 + j * 1.2, dauer: 0.8, von: w.S.V(0, 420, 0) }, { b: w.schrauben[0].b, teil: w.schrauben.map((c) => c.i), start: 1.25 + i * 2.7 + j * 1.2, dauer: 0.3 }])),
    },
    {
      titel: 'Kontrolle', dauer: 7, kamera: weit, ohne,
      text: 'Schnur von Ecke zu Ecke spannen: Alle Kästen berühren sie gerade eben. Was jetzt vorsteht oder zurückspringt, sieht man später an jedem Brett.',
      schnur: { a: P(-60, 137, 2000), b: P(S.breite + 60, 137, 2000), ab: 0.6 },
    },
  ] }
}
/** Fensterbänke: Koordinaten x = entlang der Bank ab ihrem Ende, r = vor dem Fensterrahmen, z = über der Bank-Innenkante */
export function fensterbaenke(teile) {
  return teile.filter((b) => b.rolle === 'FBA' && b.familie && b.familie.orte).map((b) => {
    const o = b.familie.orte[0], u = o.slice(1, 4), l = Math.hypot(o[4], o[5]), x = [o[4] / l, o[5] / l], n = o.slice(7, 9), W = Math.round(l * 1000)
    const P = (a, r, z) => [u[0] + x[0] * a + n[0] * r, u[1] + x[1] * a + n[1] * r, u[2] + z], Q = (q) => { const d = [q[0] - u[0], q[1] - u[1]]; return [d[0] * x[0] + d[1] * x[1], d[0] * n[0] + d[1] * n[1], q[2] - u[2]] }
    const fbk = teile.filter((t) => t.rolle === 'FBK').find((t) => { const q = Q(mitteVon(t)); return q[0] > 0 && q[0] < W && q[1] > 0 && q[1] < 100 && Math.abs(q[2]) < 60 })
    const klotz = fbk ? fbk.teile.quader.map((q, i) => { const p = quaderCorners(q).map(Q), g = (k, m) => m(...p.map((c) => c[k])); return { i, x0: g(0, Math.min), x1: g(0, Math.max), r0: g(1, Math.min), r1: g(1, Math.max), z0: g(2, Math.min), z1: g(2, Math.max) } }).sort((a, c) => a.x0 - c.x0) : []
    return { b, W, n, u, P, Q, fbk, klotz, V: (a, r, z) => [x[0] * a + n[0] * r, x[1] * a + n[1] * r, z], schrauben: b.familie.orte.map((q, i) => ({ i, x: Q(q.slice(1, 4))[0], s: /^SCH/.test(q[0]) })).filter((q) => q.s) }
  }).filter((f) => f.fbk).sort((a, b) => (b.n[1] < -0.5) - (a.n[1] < -0.5) || a.u[0] - b.u[0])
}

function fensterbankMontage(step, teile, h, alle) {
  const F = fensterbaenke(teile), f = F[0]
  if (!f) return null
  const { P, V, W, b, fbk, klotz } = f, kk = fbk.buchstabe, kb = b.buchstabe, ohne = aussenAlle
  // Fenster, Band und Laibungskasten bleiben farbig: daran richtet man die Bank aus
  const farbig = alle.filter((t) => /^(FEN|FFL|FGL|FBD|FLB)$/.test(t.rolle) && (t.familie || t.teile)), basis = { ohne, farbig }
  const ende = { pos: P(-420, 900, 420), ziel: P(170, 40, 0) }, ganz = { pos: P(W * 0.2, 2100, 900), ziel: P(W * 0.5, 40, 60) }, tief = 650, park = V(0, tief, 60), Pp = (a, r, z) => summe(P(a, r, z), park)
  const weg = [{ kapitel: 3, start: 0.6, dauer: 1.6, lage: V(0, 200, 0) }, { kapitel: 3, start: 2.6, dauer: 1.4, lage: [0, 0, 0] }]
  const rest = F.slice(1), je = 8 / rest.length
  return { kapitel: [
    {
      titel: 'Überblick', dauer: 6, ...basis, kamera: { pos: P(W * 0.2, 4200, 1500), ziel: P(W * 0.6, 0, 500) },
      text: `${F.length} Fensterbänke aus Alu (${kb}) führen das Regenwasser vom Fenster über die Schalung nach vorn. Sie kommen jetzt, weil die Schalung darunter erst danach eingepasst wird.`,
      fahnen: [{ an: P(W * 0.5, 60, 0), text: 'hier sitzt die Bank', dx: 60, dy: 90 }],
    },
    {
      titel: 'Klötze aufkleben', dauer: 8, ...basis, kamera: { pos: P(-250, 800, 480), ziel: P(W * 0.35, 30, -10) },
      text: `Unter der Bank sind 2 cm Luft. ${klotz.length} Klötze 4 × 5 cm aus Brettresten (${kk}) tragen sie, sonst biegt sie sich beim Aufstützen durch. Montagekleber auf das Dichtband, Vorderkante ${cm(klotz[0].r1)} cm vor dem Rahmen.`,
      bewegungen: klotz.map((q, i) => ({ b: fbk, teil: q.i, start: 0.6 + i * 1.2, dauer: 1, von: V(0, 160, 120) })),
      masse: [{ a: P(klotz[0].x1 + 14, 0, klotz[0].z1), b: P(klotz[0].x1 + 14, klotz[0].r1, klotz[0].z1), text: `${cm(klotz[0].r1)} cm`, dx: 56, ab: 4.4 }],
    },
    {
      titel: 'Bank zuschneiden, Abschlüsse aufstecken', dauer: 9, ...basis, kamera: { pos: Pp(W * 0.2, 1600, 1000), ziel: Pp(W * 0.5, 60, 0) },
      text: `Länge = Abstand der Laibungsbretter minus 6 mm, hier ${cm(W)} cm. Mit Alu-Sägeblatt schneiden, entgraten. Dann links und rechts den Abschluss aufstecken, seine Kante steht hoch und hält das Wasser von den Brettern fern.`,
      bewegungen: [0, 1, 2].map((teil) => { const start = [0.4, 2.6, 4][teil], von = summe(park, [V(0, 260, 0), V(-180, 0, 0), V(180, 0, 0)][teil]); return { b, teil, start, dauer: 1.1, von, stationen: [{ kapitel: 2, start, dauer: 1.1, lage: park }, ...weg] } }),
      masse: [{ a: Pp(0, 168, -45), b: Pp(W, 168, -45), text: `${cm(W)} cm`, dy: 34, ab: 5.4 }],
      fahnen: [{ an: Pp(4, 90, 0), text: 'Abschluss', chip: kb, dx: -80, dy: -60, ab: 3.8 }, { an: Pp(W * 0.7, 3, 18), text: 'Aufkantung: kommt an den Rahmen', dx: 50, dy: -90, ab: 6 }],
    },
    {
      titel: 'Gerade einschieben', dauer: 8, ...basis, kamera: ganz,
      text: 'Kleber auf die Klötze geben. Bank zwischen die Laibungsbretter halten und gerade nach hinten schieben, bis die Aufkantung am Fensterrahmen anliegt. An beiden Enden bleiben 3 mm Luft, weil Alu sich in der Sonne ausdehnt.',
      fahnen: [{ an: P(0, 120, -8), text: '3 mm Luft', dx: -70, dy: 60, ab: 4.6 }, { an: P(W, 120, -8), text: '3 mm Luft', dx: 70, dy: 60, ab: 4.6 }],
    },
    {
      titel: 'An den Rahmen schrauben', dauer: 8, ...basis, kamera: ende,
      text: `${f.schrauben.length} Fensterbankschrauben 3,9 × 25 mit Dichtscheibe durch die Aufkantung in den Fensterrahmen. Die erste sitzt 10 cm neben dem Ende. Handfest: Die Dichtscheibe liegt an, quillt aber nicht heraus.`,
      bewegungen: f.schrauben.map((q, i) => ({ b, teil: q.i, start: 0.6 + i * 1.4, dauer: 1, von: V(0, 170, 0) })),
      masse: [{ a: P(0, 4, 30), b: P(f.schrauben[0].x, 4, 30), text: `${cm(f.schrauben[0].x)} cm`, dy: -34, ab: 2 }],
      fahnen: [{ an: P(W * 0.32, 4, 24), text: 'Schlitze im Rahmen darüber frei lassen', dx: 60, dy: -110, ab: 4.6 }],
    },
    ...(rest.length ? [{
      titel: 'Übrige Fensterbänke', dauer: 9, ohne, kamera: { pos: [h.x0 - 6200, h.y0 - 7200, 4200], ziel: [h.x0 + 2600, h.y0 + 2200, 1500] },
      text: `Bei den anderen ${rest.length} Fenstern genauso. Das kleine Badfenster braucht nur zwei Klötze und zwei Schrauben.`,
      bewegungen: rest.flatMap((q, i) => [{ b: q.fbk, start: 0.3 + i * je, dauer: 0.4, von: q.V(0, 160, 120) }, { b: q.b, start: 0.8 + i * je, dauer: 0.7, von: q.V(0, 420, 0) }]),
    }] : []),
    {
      titel: 'Kontrolle', dauer: 7, ...basis, kamera: ende,
      text: 'Ein Glas Wasser auf die Bank gießen: Es läuft nach vorn ab und tropft an der Kante, nichts läuft zum Rahmen oder seitlich an die Bretter.',
      fahnen: [{ an: P(200, 164, -18), text: 'Gefälle nach außen', dx: 90, dy: 60, ab: 0.8 }],
    },
  ] }
}

/** Haustür oder Hebeschiebetür in Koordinaten des Rahmens: u = nach rechts von innen gesehen, v = nach innen, z = ab Unterkante Schwelle */
export function tuer(teile) {
  const g = (r) => teile.filter((b) => b.rolle === r), b = g('HTU')[0] || g('HST')[0]
  if (!b || !b.familie || !b.familie.orte || !g('TWV').length) return null
  const o = b.familie.orte[0], ur = o.slice(1, 4), x = o.slice(4, 7), n = o.slice(10, 13), [W, H] = o[0].match(/(\d+)x(\d+)$/).slice(1).map(Number)
  const V = (u, v, z) => summe(mal(x, u), mal(n, v), [0, 0, z]), P = (u, v, z) => summe(ur, V(u, v, z)), Q = (p) => { const d = p.map((q, i) => q - ur[i]); return [d[0] * x[0] + d[1] * x[1], d[0] * n[0] + d[1] * n[1], d[2]] }
  const lage = (t) => t.teile.quader.map((q, i) => { const p = quaderCorners(q).map(Q), m = (k, h) => h(...p.map((c) => c[k])); return { i, u0: m(0, Math.min), u1: m(0, Math.max), v0: m(1, Math.min), v1: m(1, Math.max), z0: m(2, Math.min), z1: m(2, Math.max) } })
  const f = { b, W, H, x, n, P, V, Q, lage, hst: b.rolle === 'HST', dba: g('DBA')[0], tsp: g('TSP')[0], twv: g('TWV')[0], band: g('FMB')[0], schrauben: g('FSR')[0], blatt: g('HTB')[0], fluegel: g('HSF'), glas: g('HSG') }
  f.profil = lage(f.tsp)[0]; f.boden = f.profil.z0 - 2
  f.winkel = Array.from({ length: f.twv.familie.orte.length / 4 }, (_, i) => ({ i: i * 4, u: Q(f.twv.familie.orte[i * 4].slice(1, 4))[0] })).sort((a, c) => a.u - c.u)
  return f
}

function tuerEinsetzen(step, teile, h, alle, exp) {
  const f = tuer(teile)
  if (!f || !exp) return null
  const { P, V, W, H, boden, hst, profil } = f, kr = f.b.buchstabe, kd = f.dba.buchstabe, kp = f.tsp.buchstabe, kw = f.twv.buchstabe, kb = f.band.buchstabe, ks = f.schrauben.buchstabe
  const waende = exp.module.filter((m) => m.art === 'AW').map((m) => m.id), drinnen = { waende, ohne: aussenAlle }
  const raum = { pos: P(W / 2 - 600, hst ? 5200 : 3300, 1500), ziel: P(W / 2, 0, hst ? 850 : 900) }, unten = { pos: P(hst ? 300 : -350, 1700, 700), ziel: P(W * (hst ? 0.35 : 0.5), 60, boden + 60) }, aussen = { pos: P(W / 2 + 900, -3600, 1500), ziel: P(W / 2, 0, 900) }
  const d = f.lage(f.dba), sr = schrauben(f), folge = ['rechts', 'links', 'oben', 'unten'], seiten2 = [...sr].sort((a, b) => folge.indexOf(a.seite) - folge.indexOf(b.seite) || (a.seite === 'rechts' || a.seite === 'links' ? a.a[2] - b.a[2] : a.a[0] - b.a[0])), zahl = (q) => sr.filter((r) => r.seite === q).length
  const steh = (nr, u, v, zu, z = boden) => ({ nr, pos: P(u, v, z), blick: P(zu[0], zu[1], 0) })
  const anfang = [
    {
      titel: 'Überblick', dauer: 6, kamera: hst ? { pos: P(W / 2 + 2600, -7600, 2600), ziel: P(W / 2, 0, 800) } : { pos: P(W / 2 + 2600, -6400, 2400), ziel: P(W / 2, 0, 800) }, ohne: aussenAlle,
      text: hst ? `Die Hebeschiebetür (${kr}, ${cm(W)} × ${cm(H)} cm) steht auf einem Einstandsprofil, damit die Schwelle später auf Höhe des Fußbodens liegt. Sie kommt in Teilen: Rahmen und zwei Flügel.` : `Die Haustür (${kr}, ${cm(W)} × ${cm(H)} cm) steht auf einem Einstandsprofil, damit die Schwelle später auf Höhe des Fußbodens liegt. Der Fußbodenaufbau innen kommt erst viel später.`,
      fahnen: [{ an: P(W / 2, 0, boden + 90), text: 'Schwelle später hier oben', dx: 60, dy: 90 }],
    },
    {
      titel: 'Dichtband auf die Bodenplatte', dauer: 10, kamera: { pos: P(-700, 1500, 900), ziel: P(W * 0.35, 40, boden + 20) }, ...drinnen,
      text: `Bodenplatte abfegen und grundieren. Butylband (${kd}) 30 cm breit und ${cm(W + 24 + 200)} cm lang: innen 22 cm auf die Platte, außen 8 cm über die Kante nach unten, an beiden Seiten 10 cm an den Ständern hoch. Fest anrollen.`,
      bewegungen: [[0, V(0, 0, 260)], [1, V(0, -160, 60)], [2, V(160, 0, 60)], [3, V(-160, 0, 60)]].map(([teil, von], i) => ({ b: f.dba, teil, start: 0.5 + i * 1.5, dauer: 1.2, von })),
      masse: [{ a: P(W * 0.35, 0, d[0].z1 + 2), b: P(W * 0.35, d[0].v1, d[0].z1 + 2), text: '22 cm', dx: 60, ab: 2 }, { a: P(W + 8, d[0].v1 * 0.6, d[0].z1), b: P(W + 8, d[0].v1 * 0.6, d[0].z1 + 100), text: '10 cm', dx: -56, ab: 6.6 }],
    },
    {
      titel: 'Einstandsprofil aufkleben', dauer: 9, kamera: unten, ...drinnen,
      text: `Druckfestes Dämmprofil (${kp}), ${cm(profil.z1 - profil.z0 + 2)} cm hoch, mit Montagekleber auf das Band setzen, außen bündig mit den Ständern. Links und rechts 12 mm Luft. Waagerecht ausrichten: ${hst ? 'höchstens 1 mm auf der ganzen Länge, darauf läuft später der Flügel' : 'höchstens 1 mm Unterschied'}.`,
      bewegungen: [{ b: f.tsp, start: 0.6, dauer: 2, von: V(0, 420, 60), stationen: [{ start: 0.6, dauer: 1.4, lage: V(0, 0, 60) }, { start: 2.2, dauer: 0.8, lage: [0, 0, 0] }] }],
      masse: [{ a: P(W * 0.7, profil.v1, profil.z0), b: P(W * 0.7, profil.v1, profil.z1), text: `${cm(profil.z1 - profil.z0 + 2)} cm`, dx: 60, ab: 3.6 }],
      fahnen: [{ an: P(W * 0.3, 60, profil.z1), text: 'Oberkante = späterer Fußboden', chip: kp, dx: -30, dy: -90, ab: 4.4 }],
    },
    {
      titel: 'Winkel innen anschrauben', dauer: 3 + f.winkel.length * 1.6, kamera: { pos: P(f.winkel[0].u - 420, 1050, 480), ziel: P(f.winkel[0].u + (hst ? 420 : 200), 100, boden + 30) }, ...drinnen,
      text: `${f.winkel.length} Winkel (${kw}) halten das Profil. Je zwei Schrauben 5 × 40 ins Profil und eine Betonschraube 10 × 60 in die Bodenplatte: 8 mm vorbohren, 7 cm tief, Loch aussaugen. Alles verschwindet später im Fußboden.`,
      bewegungen: f.winkel.flatMap((q, i) => [{ b: f.twv, teil: q.i, start: 0.4 + i * 1.5, dauer: 0.6, von: V(0, 220, 0) }, { b: f.twv, teil: q.i + 1, start: 1.05 + i * 1.5, dauer: 0.25, von: V(0, 120, 0) }, { b: f.twv, teil: q.i + 2, start: 1.25 + i * 1.5, dauer: 0.25, von: V(0, 120, 0) }, { b: f.twv, teil: q.i + 3, start: 1.5 + i * 1.5, dauer: 0.35, von: V(0, 0, 160) }]),
      fahnen: [{ an: P(f.winkel[0].u, profil.v1 + 83, boden + 12), text: 'Betonschraube 10 × 60', chip: kw, dx: -40, dy: 90, ab: 2.2 }],
    },
  ]
  const n0 = anfang.length // Kapitel 4: Tür bereitstellen
  const bandTeile = (lager, von0) => f.lage(f.band).map((q, i) => { const oben = q.u1 - q.u0 > 200, start = 0.6 + i * 1.5, au = oben ? V(0, 0, 200) : V(q.u0 < 0 ? -200 : 200, 0, 0); return { b: f.band, teil: q.i, start, dauer: 1.1, von: summe(lager, au), stationen: [{ start, dauer: 1.1, lage: lager }, ...von0] } })
  const schraubKapitel = {
    titel: 'Rahmen festschrauben', dauer: 2 + seiten2.length * 0.5, kamera: raum, ...drinnen, glas: ['wand'],
    text: `${sr.length} Rahmenschrauben 7,5 × 132 (${ks}), mit 6 mm vorbohren: zuerst die Bandseite rechts, dann links je ${zahl('rechts')}, oben ${zahl('oben')} in den Sturz, unten ${zahl('unten')} durch die Schwelle ins Einstandsprofil. Nur anlegen, nicht anknallen.`,
    bewegungen: seiten2.map((q, i) => ({ b: f.schrauben, teil: q.i, start: 0.5 + i * 0.5, dauer: 0.45 })),
    fahnen: seiten2.map((q, i) => ({ an: P(...q.a), text: String(i + 1), dx: q.seite === 'links' ? 30 : q.seite === 'rechts' ? -30 : 0, dy: q.seite === 'oben' ? 32 : q.seite === 'unten' ? -32 : 0, ab: 0.5 + i * 0.5 })),
  }
  const ausrichten = {
    titel: 'Ausrichten und verkeilen', dauer: 8, kamera: raum, ...drinnen,
    text: `Rahmen mit Keilen und Wasserwaage lot- und waagerecht stellen, außen bündig mit den Ständern. Beide Diagonalen messen: höchstens 2 mm Unterschied.${hst ? ' Die Laufschiene mit der langen Wasserwaage prüfen.' : ''}`,
    masse: [{ a: P(0, 90, 0), b: P(W, 90, H), text: `${komma(Math.hypot(W, H))} cm`, ab: 1 }, { a: P(0, 90, H), b: P(W, 90, 0), text: `${komma(Math.hypot(W, H))} cm`, dy: 46, ab: 2.5 }],
    fahnen: [{ an: P(-6, 60, H * 0.7), text: 'Fuge 12 mm', dx: -80, dy: -30, ab: 4 }],
  }
  if (hst) {
    const lager = V(0, 1500, boden + 40), fest = f.fluegel.find((q) => !/-G$/.test(q.familie.orte[0][0])), lauf = f.fluegel.find((q) => q !== fest), wo = (b) => f.Q(b.familie.orte[0].slice(1, 4))
    const glas = (b) => f.glas.find((q) => Math.abs(wo(q)[0] - wo(b)[0]) < 5), kf = fest.buchstabe, kg = Math.round((888 * 1908 * 30) / 1e6 + 19)
    const rahmenWeg = [{ kapitel: n0 + 2, start: 0.6, dauer: 1.6, lage: V(0, 400, 8) }, { kapitel: n0 + 2, start: 2.4, dauer: 1.2, lage: V(0, 0, 8) }, { kapitel: n0 + 2, start: 3.7, dauer: 0.6, lage: [0, 0, 0] }]
    // Die Flügel müssen herein, solange die Öffnung leer ist; sie warten links und rechts an der Wand
    const warten = (b) => V(b === fest ? -1800 : 1850, 620, boden - 40)
    const fluegelWeg = (b, kapitel) => [b, glas(b)].map((q) => ({ b: q, start: 0.4 + (b === fest ? 0 : 0.9), dauer: 1.3, von: summe(warten(b), V(0, 700, 0)), stationen: [{ start: 0.4 + (b === fest ? 0 : 0.9), dauer: 1.3, lage: warten(b) }, { kapitel, start: 0.4, dauer: 1.6, lage: V(0, 620, 8) }, { kapitel, start: 2.3, dauer: 1.5, lage: V(0, 0, 8) }, { kapitel, start: 4, dauer: 0.6, lage: [0, 0, 0] }] }))
    return { kapitel: [
      ...anfang,
      {
        titel: 'Alles hineintragen', dauer: 7, kamera: raum, ...drinnen,
        text: `Erst die beiden Flügel (${kf}) mit dem gemieteten Vakuum-Glasheber hineinfahren und an die Wand stellen, je etwa ${kg} kg. Dann den leeren Rahmen (${kr}) zu zweit vor die Öffnung stellen. Danach passt nichts Großes mehr hindurch.`,
        bewegungen: [...fluegelWeg(fest, n0 + 5), ...fluegelWeg(lauf, n0 + 6), { b: f.b, start: 3, dauer: 1.4, von: summe(lager, V(0, 1200, 0)), stationen: [{ start: 3, dauer: 1.4, lage: lager }, ...rahmenWeg] }],
        personen: [steh(1, -450, 1600, [W / 2, 1500]), steh(2, W + 450, 1600, [W / 2, 1500])],
      },
      {
        titel: 'Dichtband auf den Rahmen kleben', dauer: 7, kamera: { pos: summe(P(-900, 3400, 1900), V(0, 900, 0)), ziel: summe(P(W * 0.45, 40, H * 0.55), lager) }, ...drinnen,
        text: `Multifunktionsband (${kb}) links, rechts und oben auf die Außenseite des Rahmens kleben, 1 cm hinter der Außenkante. Unten kommt keines hin, dort dichtet das Butylband.`,
        bewegungen: bandTeile(lager, rahmenWeg),
      },
      {
        titel: 'Rahmen auf das Profil stellen', dauer: 7, kamera: raum, ...drinnen,
        text: `Einen Strang Dichtkleber auf das Einstandsprofil ziehen. Rahmen anheben, in die Öffnung schieben und absetzen. Sofort arbeiten, das Band geht schon auf.`,
        fahnen: [{ an: P(W * 0.3, 190, 0), text: 'Schwelle sitzt satt auf', chip: kr, dx: -60, dy: 80, ab: 4.6 }],
        personen: [steh(1, -480, 700, [W / 2, 0]), steh(2, W + 480, 700, [W / 2, 0])],
      },
      ausrichten,
      schraubKapitel,
      {
        titel: 'Festen Flügel einsetzen', dauer: 8, kamera: raum, ...drinnen,
        text: `Nie von Hand, immer mit dem Glasheber. Wer keinen mieten will, bestellt das Einhängen beim Kauf mit. Der feste Flügel (${kf}) kommt links in die äußere Spur.`,
        fahnen: [{ an: P(wo(fest)[0] + 544, 60, H * 0.55), text: 'fester Flügel, äußere Spur', chip: kf, dx: -80, dy: -90, ab: 4.8 }],
      },
      {
        titel: 'Schiebeflügel auf die Schiene heben', dauer: 8, kamera: raum, ...drinnen,
        text: 'Den Flügel mit dem Hebel oben in die Führung stecken, dann langsam auf die Laufschiene ablassen. Er überdeckt den festen Flügel in der Mitte um 8 cm.',
        fahnen: [{ an: P(wo(lauf)[0] + 1038, 200, 1000), text: 'Hebel', chip: kf, dx: 80, dy: -50, ab: 4.8 }, { an: P(wo(lauf)[0] + 500, 145, 52), text: 'Laufschiene', dx: 60, dy: 80, ab: 4.8 }],
      },
      {
        titel: 'Kontrolle', dauer: 7, kamera: raum, ...drinnen,
        text: 'Hebel nach unten: Der Flügel hebt sich und läuft mit einer Hand. Hebel nach oben: Er senkt sich ab und dichtet. Der Spalt ist oben und unten gleich.',
        fahnen: [{ an: P(W - 6, 82, H * 0.6), text: 'Band liegt an, kein Licht zu sehen', chip: kb, dx: 60, dy: -90 }],
      },
    ] }
  }
  // Haustür: der Flur ist eng, darum von außen einsetzen
  const erde = -425, lager = V(0, -1700, erde + 60), innen = V(150, 300, boden - 14), auf = Math.PI / 2, angel = P(W - 25, 104, 0), kt = f.blatt.buchstabe
  const rahmenWeg = [{ kapitel: n0 + 3, start: 0.6, dauer: 1.6, lage: V(0, -450, 8) }, { kapitel: n0 + 3, start: 2.4, dauer: 1.2, lage: V(0, 0, 8) }, { kapitel: n0 + 3, start: 3.7, dauer: 0.6, lage: [0, 0, 0] }]
  const blattWeg = [
    { kapitel: n0 + 1, start: 0.5, dauer: 1.4, lage: lager, winkel: auf }, { kapitel: n0 + 1, start: 2.4, dauer: 0.8, lage: summe(lager, [0, 0, 60]), winkel: auf },
    { kapitel: n0 + 1, start: 3.4, dauer: 1.6, lage: V(-420, -1250, 10), winkel: auf }, { kapitel: n0 + 1, start: 5.2, dauer: 1.8, lage: V(-420, 300, 10), winkel: auf },
    { kapitel: n0 + 1, start: 7.1, dauer: 1.2, lage: innen, winkel: auf },
    { kapitel: n0 + 6, start: 0.4, dauer: 1.6, lage: V(-60, 160, 30), winkel: auf }, { kapitel: n0 + 6, start: 2.3, dauer: 1.2, lage: V(0, 0, 30), winkel: auf },
    { kapitel: n0 + 6, start: 3.7, dauer: 0.6, lage: [0, 0, 0], winkel: auf }, { kapitel: n0 + 6, start: 5.4, dauer: 1.8, lage: [0, 0, 0], winkel: 0 },
  ]
  const hof = { pos: P(W / 2 - 1500, -5600, 1500), ziel: P(W / 2 - 300, -900, 600) }
  return { kapitel: [
    ...anfang,
    {
      titel: 'Tür vor dem Haus bereitstellen', dauer: 6, kamera: hof, ohne: aussenAlle,
      text: 'Die Tür zu zweit vor die Öffnung tragen und auf zwei Latten stellen. Mit Türblatt wiegt sie etwa 75 kg. Von außen einsetzen, der Flur ist innen zu eng.',
      bewegungen: [{ b: f.b, start: 0.3, dauer: 1.2, von: summe(lager, V(0, -900, 0)), stationen: [{ start: 0.3, dauer: 1.2, lage: lager }, ...rahmenWeg] }, { b: f.blatt, start: 0.3, dauer: 1.2, von: summe(lager, V(0, -900, 0)), stationen: [{ start: 0.3, dauer: 1.2, lage: lager }, ...blattWeg], angel }],
      personen: [steh(1, -450, -1900, [W / 2, -1700], erde), steh(2, W + 450, -1900, [W / 2, -1700], erde)],
    },
    {
      titel: 'Türblatt aushängen und hineintragen', dauer: 9.5, kamera: { pos: P(-2300, -4300, 1500), ziel: P(W / 2 - 200, -900, 600) }, ohne: aussenAlle,
      text: `Tür öffnen, die Stifte aus den drei Bändern ziehen, Türblatt (${kt}) nach oben abheben. Zu zweit (50 kg) gleich ins Haus tragen und innen anlehnen: Es ist 3 cm höher als der Durchgang im Rahmen und passt später nicht mehr aufrecht hindurch.`,
      fahnen: [{ an: summe(P(W - 60, 500, H - 300), innen), text: 'wartet innen, auf einer Decke', chip: kt, dx: -80, dy: -90, ab: 8.4 }],
    },
    {
      titel: 'Dichtband auf den Rahmen kleben', dauer: 7, kamera: { pos: summe(P(-1500, -2400, 1500), lager), ziel: summe(P(W * 0.5, 40, H * 0.5), lager) }, ohne: aussenAlle,
      text: `Multifunktionsband (${kb}) links, rechts und oben auf die Außenseite des Rahmens kleben, 1 cm hinter der Außenkante. Unten kommt keines hin, dort dichtet das Butylband.`,
      bewegungen: bandTeile(lager, rahmenWeg),
    },
    {
      titel: 'Rahmen auf das Profil stellen', dauer: 7, kamera: aussen, ohne: aussenAlle,
      text: 'Einen Strang Dichtkleber auf das Einstandsprofil ziehen. Rahmen anheben, in die Öffnung schieben und absetzen. Sofort arbeiten, das Band geht schon auf.',
      fahnen: [{ an: P(W * 0.3, 0, 10), text: 'Schwelle sitzt satt auf', chip: kr, dx: -60, dy: 80, ab: 4.6 }],
      personen: [steh(1, -420, -800, [W / 2, 0], erde), steh(2, W + 420, -800, [W / 2, 0], erde)],
    },
    ausrichten,
    schraubKapitel,
    {
      titel: 'Türblatt einhängen', dauer: 9, kamera: { pos: P(-900, 3300, 1650), ziel: P(W * 0.6, 200, 950) }, ...drinnen,
      text: `Keile heraus. Türblatt (${kt}) in offener Stellung zu zweit von oben auf die drei Bänder setzen, Stifte einschieben. Dann schließen.`,
      fahnen: [180, H / 2, H - 300].map((z, i) => ({ an: P(W - 25, 104, z + 55), text: `Band ${i + 1}`, dx: 80, dy: -20, ab: 5.4 })),
    },
    {
      titel: 'Kontrolle', dauer: 7, kamera: raum, ...drinnen,
      text: 'Die offene Tür bleibt in jeder Stellung stehen. Beim Schließen streift nichts, der Spalt ist rundum gleich, der Riegel fährt leicht aus. Sonst an den Bändern nachstellen.',
      fahnen: [{ an: P(W - 6, 82, H * 0.6), text: 'Band liegt an, kein Licht zu sehen', chip: kb, dx: 60, dy: -90 }],
    },
  ] }
}

export const DREHBUCH_HUELLE = { 'HU.01': bruestungen, 'HU.03': tuerEinsetzen, 'HU.04': tuerEinsetzen, 'HU.05': lattungSetzen, 'HU.06': eckenUndKaesten, 'HU.07': fensterbankMontage, 'HU.02': fensterEinsetzen, 'HU.08': stuelpschalung, 'HU.09': stuelpschalung, 'HU.10': stuelpschalung, 'HU.11': stuelpschalung, 'HU.12': fallrohrMontage }
