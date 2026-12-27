/** Zeichenblätter Boden im ganzen Haus (AD.01, FB.03 bis FB.11): Verlegepläne je Raum, Heizkreise, Verteiler, Schnitte. Alles aus den Bauteilen des Exports. */
import { C } from './roofPlan.js'
import { ANSICHT, bild, liste, stapel, tabelle } from './bauBild.js'
import { FOLGE, KREIS_FARBE, RAUM, bodenHaus } from './bodenHausRegie.js'
import { abwasser } from './modulRegie.js'
import { cm } from './stepPlan.js'
import { AKZENT, M, TEXT, blatt, linie, text, titel } from './zeichnen.js'

const EPS = ['#f4f5f2', '#9aa0a0'], NOPPE = ['#565d64', '#23282d'], ESTRICH = ['#d3cfc8', '#8f887d'], BELAG = ['#c79f73', '#7d5a35'], BAHN = ['#59636c', '#2b3238'], STREIFEN = ['#6fa3cf', '#1d5fa8'], GLAS = ['#efe9df', '#b9b1a6'], ROT = '#a92f22', BLAU = '#1d5fa8'
const ALLE = ['S1', 'S2', 'FL', 'BD', 'TE', 'WO', 'WF'], zahl = (v) => v.toLocaleString('de-DE', { maximumFractionDigits: 1, minimumFractionDigits: 1 })
const feld = (o, k, p, q, [f, l]) => { const a = k.p(p), b = k.p(q); o.push(`<rect x="${Math.min(a[0], b[0]).toFixed(1)}" y="${Math.min(a[1], b[1]).toFixed(1)}" width="${Math.abs(b[0] - a[0]).toFixed(1)}" height="${Math.abs(b[1] - a[1]).toFixed(1)}" fill="${f}" stroke="${l}" stroke-width="2"/>`) }
const ring = (o, k, pts, f, l, w = 2) => o.push(`<polygon points="${pts.map((p) => k.p(p).slice(0, 2).map((c) => c.toFixed(1)).join(',')).join(' ')}" fill="${f}" stroke="${l}" stroke-width="${w}"/>`)
const flaeche = (r) => Math.abs(r.reduce((s, a, i) => { const b = r[(i + 1) % r.length]; return s + a[0] * b[1] - b[0] * a[1] }, 0)) / 2

function gemeinsam(exp) {
  const h = bodenHaus(exp, abwasser(exp)), w = exp.bauteile.filter((b) => /^W\d+$/.test(b.modul) && b.rolle === 'BP' && b.lage && b.lage.ursprung[2] < 10), o = []
  /** Grundriss: Wände und Räume, Norden oben */
  const plan = (y, nr, t, sub, f, opt = {}) => { const k = bild(o, exp, { nr, t, sub, y, ansicht: ANSICHT.oben, f, x: 90, oben: 20, w: 1400, h: 1150, ...opt }); k.zeichne(w, { farbe: GLAS }); return k }
  const alles = [15000, 0, 26250, 7480], auf = (k, m = 90) => [k.x0 - m, k.y0 - m, k.x1 + m, k.y1 + m]
  const mass = (b) => { const q = h.kasten(b), v = [q.x1 - q.x0, q.y1 - q.y0].sort((p, r) => r - p), u = h.umriss(b); return [cm(Math.round(v[0])), cm(Math.round(v[1])), u.length > 4 ? 'ja' : ''] }
  return { h, o, plan, alles, auf, mass }
}
const SPALTEN = [['Nr', 46], ['lang', 78, 'end'], ['breit', 78, 'end'], ['Ausschnitt', 112, 'end']]

/** Verlegeplan eines Raums: nummerierte Platten, Maßtabelle, Merksätze */
function raumBlatt(z, y, nr, id, l, t, sub, farbe, merken) {
  const { h, o, plan, auf, mass } = z, r = h.raeume[id], quer = r.x1 - r.x0 > (r.y1 - r.y0) * 1.2, f = auf(r)
  const k = plan(y, nr, t, sub, f, quer ? { w: 1400, h: 1000 } : { w: 760, h: 1080 })
  for (const b of l) ring(o, k, h.umriss(b), farbe[0], farbe[1])
  l.forEach((b, i) => k.nr([...h.mitte(b), 0], i + 1, { r: l.length > 40 ? 14 : 16 }))
  const zeilen = l.map((b, i) => [String(i + 1), ...mass(b)]), n = quer ? 4 : 2, je = Math.ceil(zeilen.length / n), x0 = quer ? 90 : k.x1 + 50, y0 = quer ? k.y1 + 50 : k.y0 + 14
  let u = y0
  for (let i = 0; i < n; i++) if (zeilen.length > i * je) u = Math.max(u, tabelle(o, x0 + i * 345, y0, i ? 'cm' : `Teil ${l[0].buchstabe}`, SPALTEN, zeilen.slice(i * je, (i + 1) * je)))
  u = liste(o, x0 + 10, u + 40, 'Merken', merken)
  return Math.max(k.y1, u) + 30
}
const kontrolle = (o, a, b) => ['Kontrolle', (y, nr) => { titel(o, String(nr), M, y + 40, 'Fertig, wenn alles stimmt'); return Math.max(liste(o, 90, y + 90, a[0], a[1], { haken: true }), liste(o, 820, y + 90, b[0], b[1], { haken: true })) + 20 }]
const fertig = (o, plan, bilder) => { const B = stapel(o, bilder); return blatt(o, B.h, plan.step, B.tabs) }

function bahnBlatt(plan, exp) {
  const z = gemeinsam(exp), { h, o } = z, bahn = h.rolle('FBB'), tuer = (b) => { const k = h.kasten(b); return Math.min(k.x1 - k.x0, k.y1 - k.y0) < 200 }
  return fertig(o, plan, [
    ['Bahnenplan', (y, nr) => {
      const k = z.plan(y, nr, 'Abdichtungsbahn im ganzen Haus, von oben', 'Oben ist Norden. Gezeichnet ist das Maß, das jede Bahn abdeckt. Beim Zuschneiden je Stoß 10 cm zugeben.', z.alles)
      for (const id of ALLE) h.inRaum(bahn, id).forEach((b, i) => { ring(o, k, h.umriss(b), i % 2 ? '#dbe3ea' : '#c9d4de', BAHN[1]); if (!tuer(b)) k.nr([...h.mitte(b).slice(0, 2), 0], i + 1) })
      for (const id of ALLE) k.label(id === 'WO' ? [21400, 2150, 0] : [h.raeume[id].x0 + 60, h.raeume[id].y0 + 90, 0], RAUM[id], { an: 'start', fett: true })
      const zeilen = ALLE.flatMap((id) => h.inRaum(bahn, id).map((b, i) => [`${RAUM[id]} ${tuer(b) ? 'Tür' : i + 1}`, ...z.mass(b).slice(0, 2)])), je = Math.ceil(zeilen.length / 3)
      let u = 0
      for (let i = 0; i < 3; i++) u = Math.max(u, tabelle(o, 90 + i * 480, k.y1 + 50, i ? 'cm, ohne Überlappung' : `Teil ${bahn[0].buchstabe}`, [['Bahn', 250], ['lang', 90, 'end'], ['breit', 90, 'end']], zeilen.slice(i * je, (i + 1) * je)))
      return u + 10
    }],
    ['Wandanschluss', (y, nr) => {
      const Y = 5000, x = h.raeume.S1.x0 - 10, k = bild(o, exp, { nr, t: 'Schnitt am Rand', sub: 'So wird die Bahn an jeder Wand hochgeführt. Dicken stark vergrößert.', y, ansicht: ANSICHT.sued, f: [x - 140, -75, x + 420, 210], w: 1050, h: 520, x: 160, oben: 30 })
      feld(o, k, [x - 140, Y, -75], [x + 420, Y, -15], ['#cfd2d3', '#8b8f91']); feld(o, k, [x - 60, Y, -15], [x, Y, 210], GLAS); feld(o, k, [x, Y, -15], [x + 420, Y, -8], BAHN)
      feld(o, k, [x, Y, -8], [x + 100, Y, -3], ['#8fb0cc', BLAU]); feld(o, k, [x, Y, -3], [x + 6, Y, 97], ['#8fb0cc', BLAU])
      k.mass([x, Y, 0], [x + 100, Y, 0], '10', { ab: 26 }).mass([x + 6, Y, -8], [x + 6, Y, 97], '10', { ab: -40 }).hin([x + 4, Y, 80], 230, -60, 'Anschlussstreifen 20 cm', { chip: h.rolle('FBL')[0].buchstabe }).hin([x + 300, Y, -11], 60, -90, 'Bahn', { chip: bahn[0].buchstabe }).label([x + 220, Y, -50], 'Bodenplatte').label([x - 30, Y, 150], 'Wand')
      return k.y1 + 40
    }],
    kontrolle(o, ['Untergrund und Bahn', [['Beton besenrein, trocken und ohne Grate'], ['jeder Stoß 10 cm überlappt und angerollt'], ['keine Falte, keine Blase']]], ['Anschlüsse', [['Streifen an jeder Wand und in jeder Tür'], ['jedes Rohr einzeln abgeklebt'], ['Löcher mit einem Stück Bahn überklebt']]]),
  ])
}

function kuecheBlatt(plan, exp) {
  const z = gemeinsam(exp), { h, o } = z, R = h.raeume, rohr = h.rolle('FBW'), achse = (b) => exp.familien[h.typ(b)].koerper[0].rohr.map((p) => p.map((c, i) => h.o(b)[i] + c)), k0 = achse(rohr.find((b) => /KALT/.test(h.typ(b)))), w0 = achse(rohr.find((b) => /WARM/.test(h.typ(b)))), fx = R.WO.x1 + 10, tw = R.TE.x0 - 10, nw = R.TE.y1 + 10, sw = R.WO.y0 - 10
  return fertig(o, plan, [
    ['Rohrweg', (y, nr) => {
      const k = z.plan(y, nr, 'Küchenrohre auf der Abdichtungsbahn, von oben', 'Blau kalt, rot warm. Maße ab den fertigen Wänden bis zur Rohrmitte.', [22300, 2300, 26250, 7480], { w: 1100, h: 1250, x: 220 })
      for (const [e, f] of [[k0, BLAU], [w0, ROT]]) for (let i = 1; i < 3; i++) k.schnur([...e[i].slice(0, 2), 0], [...e[i + 1].slice(0, 2), 0], { farbe: f, strich: '', w: 8 })
      k.mass([24900, k0[1][1], 0], [24900, w0[1][1], 0], cm(w0[1][1] - k0[1][1]), { ab: 0 }).mass([k0[2][0], 5000, 0], [w0[2][0], 5000, 0], cm(w0[2][0] - k0[2][0]), { ab: 0 }).mass([tw, 5600, 0], [k0[2][0], 5600, 0], cm(k0[2][0] - tw), { ab: 0 })
      k.mass([k0[2][0], k0[3][1], 0], [k0[2][0], nw, 0], cm(nw - k0[3][1]), { ab: 60 }).mass([w0[2][0], w0[3][1], 0], [w0[2][0], nw, 0], cm(nw - w0[3][1]), { ab: -60 }).mass([k0[2][0], 2620, 0], [fx, 2620, 0], cm(fx - k0[2][0]), { ab: 0 })
      k.label([24050, 6400, 0], 'Technikraum', { fett: true }).label([24900, 3750, 0], 'Wohnraum', { fett: true }).label([25700, 2900, 0], 'Küche')
      return liste(o, 120, k.y1 + 50, 'Merken', [[`kaltes Rohr ${cm(k0[1][1] - sw)} cm von der fertigen Südwand`], ['Bögen mindestens 10 cm Radius'], ['Dämmschlauch bleibt durchgehend auf dem Rohr'], ['im Boden keine Verbindung, Kupplungen nur im Technikraum']]) + 10
    }],
    kontrolle(o, ['Verlegt', [['beide Rohre ohne Knick, mit Klebeband fest'], ['Abstand stimmt mit dem Plan überein'], ['Fotos mit Maßband gemacht']]], ['Fachbetrieb', [['Kappen ab, Kupplungen gepresst'], ['Druckprobe bestanden, Protokoll liegt vor'], ['erst danach dämmen']]]),
  ])
}

function daemmBlatt(plan, exp) {
  const z = gemeinsam(exp), { h, o } = z, alle = h.rolle('FBE', 'FB.04'), lage = (n, id) => h.inRaum(alle.filter((b) => (h.o(b)[2] < h.boden + 20) === (n === 1)), id)
  return fertig(o, plan, [
    ...FOLGE.flatMap((id) => [1, 2].map((n) => [`${RAUM[id].replace('Schlafzimmer', 'Schlafen').replace(' mit Küche', '')} ${n}. Lage`, (y, nr) => raumBlatt(z, y, nr, id, lage(n, id), `${RAUM[id]}: ${n === 1 ? 'erste' : 'zweite'} Lage Dämmung`, 'Oben ist Norden. Maße in cm, alle Platten 4 cm dick.', EPS, n === 1 ? [['nach Nummern legen, dicht stoßen'], ...(/TE|WO/.test(id) ? [['Schlitz an den Küchenrohren frei lassen']] : [])] : [['liegt quer zur ersten Lage'], ['keine Fuge über einer Fuge']])])),
    ['Türen', (y, nr) => {
      const k = z.plan(y, nr, 'Stücke in den Türöffnungen', 'In jeder Tür liegen zwei Lagen gleich großer Stücke übereinander.', z.alles)
      for (const id of ALLE) ring(o, k, h.raeume[id].ring, '#faf8f3', '#cfc7bb', 1.4)
      Object.values(h.tueren).forEach((t) => { for (const b of alle.filter((q) => h.raumVon(q) === t.id)) ring(o, k, h.umriss(b), '#f0b98f', AKZENT); k.label([...t.m, 0], t.name, { fett: true, dy: -26 }) })
      return k.y1 + 30
    }],
    kontrolle(o, ['Dämmung', [[`überall ${h.ueber(h.okDaemmung)} cm über der Rohplatte`], ['höchstens 3 mm Unterschied auf 2 m'], ['keine offene Fuge, nichts wackelt']]], ['Rohre', [['Schlitze mit Schüttung gefüllt und abgezogen'], ['Lücken an Abwasser und Hauseinführung gefüllt'], ['Laufbretter liegen bereit']]]),
  ])
}

/** Schnitt durch eine Tür: links und rechts Noppenplatten, in der Mitte das glatte Stück mit Profil */
function tuerSchnitt(z, exp, y, nr, sub = 'In jeder Tür gleich. Estrich und Belag kommen später, sie sind nur zum Verstehen gezeichnet.') {
  const { h, o } = z, t = h.tueren.I1, X = t.m[0], Y = t.m[1] + 200, f = [X - 330, h.boden - 40, X + 330, h.ff + 45], k = bild(o, exp, { nr, t: 'Schnitt durch eine Türöffnung', sub, y, ansicht: ANSICHT.sued, f, w: 1150, h: 520, x: 200, oben: 40 }), b0 = h.boden + 1
  feld(o, k, [f[0], Y, b0], [f[2], Y, b0 + 40], EPS); feld(o, k, [f[0], Y, b0 + 40], [f[2], Y, h.okDaemmung], EPS)
  feld(o, k, [f[0], Y, h.okPlatte], [f[2], Y, h.okEstrich], ESTRICH); feld(o, k, [f[0], Y, h.okEstrich], [f[2], Y, h.ff], BELAG)
  feld(o, k, [f[0], Y, h.okDaemmung], [t.x0, Y, h.okPlatte], NOPPE); feld(o, k, [t.x1, Y, h.okDaemmung], [f[2], Y, h.okPlatte], NOPPE); feld(o, k, [t.x0, Y, h.okDaemmung], [t.x1, Y, h.okPlatte], EPS)
  for (const x of [-290, -240, -190, -140, 140, 190, 240, 290]) feld(o, k, [X + x - 17, Y, h.okPlatte], [X + x + 17, Y, h.okPlatte + 22], NOPPE)
  feld(o, k, [X - 5, Y, h.okPlatte], [X + 5, Y, h.okEstrich], ['#2b2e31', '#111'])
  const zr = h.kreise[1].e[3][2]; feld(o, k, [f[0], Y, zr - 8], [f[2], Y, zr + 8], ['#e9682a', '#8c3610']); feld(o, k, [X - 150, Y, zr - 12.5], [X + 150, Y, zr + 12.5], ['#3d4246', '#111'])
  k.mass([X - 150, Y, h.ff], [X + 150, Y, h.ff], '30', { ab: 24 }).mass([t.x0, Y, b0], [t.x1, Y, b0], cm(t.x1 - t.x0), { ab: -26 }).mass([f[2], Y, h.okPlatte], [f[2], Y, h.okEstrich], cm(h.estrich), { ab: -40 })
  k.hin([X, Y, h.okEstrich - 8], 210, -150, 'Dehnfugenprofil', { chip: t.p.buchstabe }).hin([X - 100, Y, zr], -120, -170, 'Hülse auf dem Heizrohr', { chip: h.rolle('FBS')[0].buchstabe }).hin([X + 40, Y, h.okDaemmung + 10], 160, 170, 'glattes Türstück', { chip: t.b.buchstabe })
  return k.y1 + 90
}

function noppenBlatt(plan, exp) {
  const z = gemeinsam(exp), { h, o } = z, noppen = h.rolle('FBN', 'FB.05')
  return fertig(o, plan, [
    ...FOLGE.map((id) => [RAUM[id].replace(' mit Küche', ''), (y, nr) => raumBlatt(z, y, nr, id, h.inRaum(noppen, id), `${RAUM[id]}: Noppenplatten`, 'Oben ist Norden. Maße in cm. Rundherum steht der Randstreifen, 1 cm dick.', ['#d5dade', NOPPE[1]], [['Ränder ineinanderdrücken'], ['Noppenreihen laufen ohne Sprung durch']])]),
    ['Tür im Schnitt', (y, nr) => tuerSchnitt(z, exp, y, nr)],
    kontrolle(o, ['Rand', [['Streifen ohne Lücke an jeder Wand'], ['jedes Rohr eingewickelt'], ['Folie überall verklebt']]], ['Platten', [['keine Platte kippelt'], ['Noppen fluchten über alle Stöße'], ['glatte Stücke in allen sechs Türen']]]),
  ])
}

function verteilerBlatt(plan, exp) {
  const z = gemeinsam(exp), { h, o } = z, v = h.o(h.verteiler), x = h.xT, zr = v[2], zv = zr + 200, folge = [3, 2, 1, 4, 5, 6, 7]
  return fertig(o, plan, [
    ['Maße', (y, nr) => {
      const yn = h.raeume.TE.y1 + 10, ys = v[1] - 520, f = [ys, h.boden - 60, yn + 90, 1230], k = bild(o, exp, { nr, t: 'Verteiler an der Wand zum Bad', sub: 'Vom Technikraum aus gesehen, rechts die fertige Außenwand. Höhen über der Rohplatte.', y, ansicht: ANSICHT.ost, f, w: 1000, h: 1150, x: 260, oben: 30 })
      k.zeichne(exp.bauteile.filter((b) => b.modul === 'W18' && b.lage && /^(Ständer|Schwelle)/.test(b.bauteilart)), { farbe: GLAS }).zeichne([h.verteiler], { farbe: ['#c3ccd4', '#36424d'], kreise: true })
      k.schnur([x, f[0], h.boden], [x, yn, h.boden], { farbe: C.linie, w: 4, strich: '' }).schnur([x, yn, h.boden], [x, yn, 1230], { farbe: C.wand, w: 4, strich: '' }).schnur([x, f[0], zr], [x, f[2], zr]).schnur([x, f[0], zv], [x, f[2], zv])
      k.mass([x, v[1] + 300, 640], [x, yn, 640], cm(yn - v[1] - 300), { ab: 0 }).mass([x, v[1], 560], [x, v[1] + 50, 560], '5', { ab: 0 }).mass([x, ys + 200, h.boden], [x, ys + 200, zr], h.ueber(zr), { ab: 0 }).mass([x, ys + 90, h.boden], [x, ys + 90, zv], h.ueber(zv), { ab: 0 })
      k.schnur([x, v[1] + 300, 520], [x, v[1] + 300, zv], { strich: '14 6 3 6', w: 1.6 }); folge.forEach((n, i) => k.nr([x, v[1] + i * 50, 1150], n, { r: 14, fill: KREIS_FARBE[n] }))
      k.label([x, ys + 330, zv + 14], 'Vorlauf', { fett: true, farbe: ROT }).label([x, ys + 330, zr + 14], 'Rücklauf', { fett: true, farbe: BLAU })
      return k.y1 + 40
    }],
    kontrolle(o, ['Sitz', [['beide Halter senkrecht, Balken waagerecht'], ['Schrauben im Ständer oder Metalldübel'], ['Verteiler wackelt nicht']]], ['Schilder', [['von links 3, 2, 1, 4, 5, 6, 7'], ['Vorlauf oben, Rücklauf unten']]]),
  ])
}

const rohrzug = (o, k, K, von, bis, farbe, w) => o.push(`<polyline points="${[K.P(von), ...K.weg.filter((q) => q.s > von && q.s < bis).map((q) => q.p), K.P(bis)].map((p) => k.p(p).slice(0, 2).map((c) => c.toFixed(1)).join(',')).join(' ')}" fill="none" stroke="${farbe}" stroke-width="${Math.max(3, w * k.s).toFixed(1)}" stroke-linejoin="round"/>`)

function kreisBlatt(plan, exp, nummern) {
  const z = gemeinsam(exp), { h, o } = z, K = h.kreise, m = (n) => Math.ceil(K[n].L / 1000), abst = (n) => (n < 3 ? 15 : 10) // Schlafzimmer 15 cm, sonst 10 cm wie im Plan
  const einzel = (n) => [`Kreis ${n}`, (y, nr) => {
    const e = K[n].e, bodenP = e.slice(3, -3), f = [Math.min(...bodenP.map((p) => p[0])) - 260, Math.min(...bodenP.map((p) => p[1])) - 260, Math.max(...bodenP.map((p) => p[0])) + 260, Math.max(...bodenP.map((p) => p[1])) + 260]
    const k = z.plan(y, nr, `Kreis ${n}: ${K[n].raum}`, 'Rot der Weg nach innen, blau der Weg zurück. Pfeile zeigen die Richtung beim Verlegen.', f, { x: 120 })
    rohrzug(o, k, K[n], 0, K[n].sWende, ROT, 16); rohrzug(o, k, K[n], K[n].sWende, K[n].L, BLAU, 16)
    for (let i = 1; i < 12; i++) { const s = (K[n].L * i) / 12, a = K[n].P(s - 60), b = K[n].P(s + 60); if (Math.hypot(b[0] - a[0], b[1] - a[1]) > 100) { const p = k.p(a), q = k.p(b), l = Math.hypot(q[0] - p[0], q[1] - p[1]), u = [(q[0] - p[0]) / l, (q[1] - p[1]) / l]; o.push(`<polygon points="${[[q[0] + u[0] * 9, q[1] + u[1] * 9], [q[0] - u[0] * 9 - u[1] * 9, q[1] - u[1] * 9 + u[0] * 9], [q[0] - u[0] * 9 + u[1] * 9, q[1] - u[1] * 9 - u[0] * 9]].map((c) => c.map((v) => v.toFixed(1)).join(',')).join(' ')}" fill="${s < K[n].sWende ? ROT : BLAU}" stroke="#fff" stroke-width="1.5"/>`) } }
    // Abstand der äußersten Bahnen zu den fertigen Wänden, im Raum mit der Wende
    const r = Object.values(h.raeume).find((q) => K[n].wende[0] > q.x0 && K[n].wende[0] < q.x1 && K[n].wende[1] > q.y0 && K[n].wende[1] < q.y1 && (q.id !== 'WO' || K[n].wende[1] < 4300)), drin = bodenP.filter((p) => p[0] > r.x0 && p[0] < r.x1 && p[1] > r.y0 && p[1] < r.y1), g = (i, fn) => fn(...drin.map((p) => p[i])), xm = K[n].wende[0], ym = K[n].wende[1]
    if (g(0, Math.min) - r.x0 < 700) k.mass([r.x0 - 10, ym, 0], [g(0, Math.min), ym, 0], cm(g(0, Math.min) - r.x0 + 10), { ab: 0 })
    if (g(1, Math.min) - r.y0 < 700) k.mass([xm, r.y0 - 10, 0], [xm, g(1, Math.min), 0], cm(g(1, Math.min) - r.y0 + 10), { ab: 0 })
    k.hin([K[n].wende[0], K[n].wende[1], 0], 60, 60, 'hier wenden')
    return liste(o, 120, k.y1 + 50, 'Merken', [[`${m(n)} m Rohr in einem Stück, Rolle mit mindestens ${Math.ceil((m(n) + 3) / 10) * 10} m kaufen`], [`Abstand zwischen zwei Rohren: ${abst(n)} cm im Raum, 5 cm in Türen und auf dem Weg dorthin`], ['nirgends kreuzen'], ['Bögen nie enger als 8 cm Radius'], [`auf dem Hinweg ${2 * abst(n)} cm Abstand lassen, der Rückweg liegt genau dazwischen`]]) + 10
  }]
  return fertig(o, plan, [
    ['Übersicht', (y, nr) => {
      const k = z.plan(y, nr, 'Alle sieben Heizkreise, von oben', 'Oben ist Norden. Die Kreise dieses Schritts sind kräftig gezeichnet.', z.alles)
      for (const q of Object.values(K)) rohrzug(o, k, q, 0, q.L, nummern.includes(q.nr) ? KREIS_FARBE[q.nr] : '#cfc7bb', 20)
      for (const q of Object.values(K)) k.nr([q.wende[0], q.wende[1], 0], q.nr, { r: 20, fill: KREIS_FARBE[q.nr] })
      return tabelle(o, 120, k.y1 + 50, `Heizrohr, Teil ${K[1].b.buchstabe}`, [['Kreis', 90], ['Raum', 420], ['Länge m', 130, 'end']], Object.values(K).map((q) => [String(q.nr), q.raum, zahl(q.L / 1000)])) + 10
    }],
    ...nummern.map(einzel),
    ...(nummern.includes(4) ? [['Tür im Schnitt', (y, nr) => tuerSchnitt(z, exp, y, nr)]] : []),
    kontrolle(o, ['Rohr', [['jeder Kreis ein Stück, kein Knick'], ['nirgends gekreuzt'], ['Hülsen mittig in jeder Tür']]], ['Enden', [['zugeklebt, hochgebunden und beschriftet'], ['Vorlauf und Rücklauf nicht vertauscht'], ['Fotos mit Maßband gemacht']]]),
  ])
}

function anschlussBlatt(plan, exp) {
  const z = gemeinsam(exp), { h, o } = z, folge = [3, 2, 1, 4, 5, 6, 7]
  return fertig(o, plan, [
    ['Belegung', (y, nr) => {
      titel(o, String(nr), M, y + 40, 'Welcher Kreis sitzt wo?', 'Reihenfolge am Verteiler von links nach rechts, Vorlauf und Rücklauf genau übereinander.')
      return tabelle(o, 90, y + 120, `Klemmverschraubung, Teil ${h.rolle('FBY')[0].buchstabe}, je Kreis 2 Stück`, [['Platz', 90], ['Kreis', 90], ['Raum', 440], ['Länge m', 130, 'end'], ['Durchfluss eingestellt', 260, 'end']], folge.map((n, i) => [String(i + 1), String(n), h.kreise[n].raum, zahl(h.kreise[n].L / 1000), '........'])) + 20
    }],
    kontrolle(o, ['Fachbetrieb', [['jeder Kreis einzeln gespült, keine Luft'], ['Druck nach Herstellervorgabe gehalten'], ['Protokoll unterschrieben']]], ['Ihr', [['alle Rohre angesehen, nichts tropft'], ['Anzeige fotografiert'], ['Druck bleibt bis nach dem Estrich']]]),
  ])
}

function estrichBlatt(plan, exp) {
  const z = gemeinsam(exp), { h, o } = z, f = h.rolle('FBZ'), m2 = (b) => flaeche(h.umriss(b)) / 1e6, summe = f.reduce((s, b) => s + m2(b), 0)
  return fertig(o, plan, [
    ['Felder', (y, nr) => {
      const k = z.plan(y, nr, 'Sieben Estrichfelder, von oben', 'In jeder Tür trennt ein Profil die Felder. Die Dusche bleibt frei.', z.alles)
      f.forEach((b) => { ring(o, k, h.umriss(b), ESTRICH[0], ESTRICH[1]); const r = h.raeume[h.typ(b).slice(7)]; k.label([...r.m, 0], r.name.replace(' mit Küche', ''), { fett: true }).label([...r.m, 0], `${zahl(m2(b))} m²`, { dy: 26 }) })
      for (const t of Object.values(h.tueren)) { const q = h.kasten(t.p); k.schnur([q.x0, q.y0, 0], [q.x1, q.y1, 0], { farbe: ROT, strich: '', w: 5 }) }
      return liste(o, 120, k.y1 + 50, 'Für die Bestellung', [[`zusammen ${zahl(summe)} m², ${cm(h.estrich)} cm dick, rund ${zahl((summe * h.estrich) / 1000)} m³`], ['Calciumsulfat-Fließestrich CAF-C25-F5 für Fußbodenheizung'], ['Betrieb misst vor Ort selbst nach']]) + 10
    }],
    ['Höhe', (y, nr) => tuerSchnitt(z, exp, y, nr, 'In jeder Tür gleich. Der Bodenbelag oben kommt später.')],
    kontrolle(o, ['Vorher', [['Folie und Randstreifen ohne Lücke'], ['Duschablauf zugedeckt, Schalung fest'], ['Rohre unter Druck, Protokoll liegt bereit']]], ['Nachher', [[`Oberkante ${h.ueber(h.okEstrich)} cm über der Rohplatte`], ['zwei Tage Fenster und Türen zu'], ['Freigabe zum Betreten notiert']]]),
  ])
}

function heizplanBlatt(plan, exp) {
  const { o } = gemeinsam(exp)
  return fertig(o, plan, [
    ['Aufheizplan', (y, nr) => {
      titel(o, String(nr), M, y + 40, 'Aufheizen, ein übliches Beispiel', 'Es gilt der Plan eures Estrichherstellers. Temperatur des Wassers im Vorlauf.')
      const X = (t) => 170 + t * 72, Y = (g) => y + 640 - g * 8, tage = [[0, 0], [7, 0], [7, 25], [10, 25], [10, 55], [13, 55], [13, 0], [16, 0]]
      o.push(`<rect x="${X(0)}" y="${Y(60)}" width="${X(7) - X(0)}" height="${Y(0) - Y(60)}" fill="#eef3f7"/>`)
      for (const g of [0, 25, 55]) { linie(o, [X(0), Y(g)], [X(17), Y(g)], { farbe: '#cfc7bb', w: 1.2 }); text(o, X(0) - 14, Y(g) + 1, g ? `${g} °C` : 'aus', { an: 'end' }) }
      o.push(`<polyline points="${tage.map(([t, g]) => `${X(t)},${Y(g)}`).join(' ')}" fill="none" stroke="${ROT}" stroke-width="5" stroke-linejoin="round"/>`)
      for (const t of [0, 3, 7, 10, 13]) text(o, X(t), Y(0) + 28, t ? `Tag ${t}` : 'Einbau', { an: 'middle' })
      text(o, X(1.5), Y(8), 'Fenster zu', { an: 'middle' }); linie(o, [X(3), Y(0)], [X(3), Y(20)], { farbe: BLAU, w: 2, strich: '8 6' }); text(o, X(5), Y(8), 'täglich lüften', { an: 'middle' })
      text(o, X(8.5), Y(25) - 18, '3 Tage', { an: 'middle', fett: true }); text(o, X(11.5), Y(55) - 18, '3 Tage, höchstens', { an: 'middle', fett: true }); text(o, X(13) + 14, Y(12), 'abkühlen, danach weiterheizen,', { farbe: TEXT }); text(o, X(13) + 14, Y(12) + 24, 'bis die Messung passt')
      return liste(o, 120, Y(0) + 80, 'Merken', [['jeden Tag Datum und Temperatur aufschreiben'], ['über 55 Grad wird der Estrich weich und reißt'], ['ohne Wärmepumpe: Estrichheizung mieten']]) + 10
    }],
    ['Folienprobe', (y, nr) => {
      titel(o, String(nr), M, y + 40, 'Folienprobe und Messung', 'Erst selbst prüfen, dann den Betrieb rufen.')
      return liste(o, 90, y + 110, 'So geht es', [['Folie 50 × 50 cm rundum mit Klebeband dicht auf den Estrich kleben'], ['24 Stunden warten, die Heizung läuft weiter'], ['Tropfen oder dunkler Fleck: noch zu feucht, weiterheizen'], ['alles trocken: Betrieb misst mit dem CM-Gerät'], ['höchstens 0,5 Prozent: Der Belag darf kommen']]) + 10
    }],
    kontrolle(o, ['Protokoll', [['jeder Tag mit Temperatur eingetragen'], ['CM-Messung mit Ort und Wert'], ['vom Betrieb unterschrieben']]], ['Boden', [['keine Risse, sonst Betrieb fragen'], ['Randstreifen steht noch über'], ['Fotos der Rohre liegen bereit']]]),
  ])
}

export const BLATT_BODENHAUS = { 'AD.01': bahnBlatt, 'FB.03': kuecheBlatt, 'FB.04': daemmBlatt, 'FB.05': noppenBlatt, 'FB.06': verteilerBlatt, 'FB.07': (p, e) => kreisBlatt(p, e, [1, 2]), 'FB.08': (p, e) => kreisBlatt(p, e, [4, 5, 6, 7]), 'FB.09': anschlussBlatt, 'FB.10': estrichBlatt, 'FB.11': heizplanBlatt }
