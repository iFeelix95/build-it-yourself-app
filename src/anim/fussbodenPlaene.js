/** Zeichenblätter Fußboden (Modul FB, Pilot Bad). Bilder aus den Bauteilen des Exports, Höhen über der Rohplatte, waagerecht ab den fertigen Wänden. */
import { C } from './roofPlan.js'
import { BLATT_BODENHAUS } from './bodenHausPlaene.js'
import { ANSICHT, bild, liste, stapel, tabelle } from './bauBild.js'
import { fussboden } from './fussbodenRegie.js'
import { abwasser } from './modulRegie.js'
import { cm } from './stepPlan.js'
import { M, blatt, titel } from './zeichnen.js'

const GLAS = ['#efe9df', '#b9b1a6'], EPS = ['#f4f5f2', '#9aa0a0'], NOPPE = ['#565d64', '#23282d'], ESTRICH = ['#d3cfc8', '#8f887d'], BELAG = ['#c79f73', '#7d5a35'], HOLZ = ['#e6d3b0', '#8a6a3c'], ROT = '#a92f22', BLAU = '#1d5fa8'

function gemeinsam(exp) {
  const a = fussboden(exp, abwasser(exp)), u = a.lage1.concat(a.lage2).flatMap(a.umriss), g = (i, f) => f(...u.map((p) => p[i]))
  const r = { x0: g(0, Math.min), x1: g(0, Math.max), y0: g(1, Math.min), y1: g(1, Math.max) }
  const kasten = (b) => { const q = a.umriss(b), h = (i, f) => f(...q.map((p) => p[i])); return { x0: h(0, Math.min), x1: h(0, Math.max), y0: h(1, Math.min), y1: h(1, Math.max) } }
  const wandlinie = (k) => { const e = [[r.x0, r.y0], [r.x1, r.y0], [r.x1, r.y1], [r.x0, r.y1]].map((p) => [...p, 0]); e.forEach((p, i) => k.schnur(p, e[(i + 1) % 4], { farbe: C.wand, strich: '', w: 3 })); return k }
  const raumNamen = (k) => k.label([(r.x0 + r.x1) / 2, r.y1 + 70, 0], 'Fensterwand', { fett: true }).label([(r.x0 + r.x1) / 2, r.y0 - 120, 0], 'Querwand', { fett: true })
  return { a, r, kasten, wandlinie, raumNamen, ueber: (z) => cm(z - a.boden) }
}
const rund = (v) => cm(Math.round(v / 5) * 5)
/** Gefülltes Feld zwischen zwei Punkten einer Ansicht */
const feld = (o, k, p, q, [f, l]) => { const a = k.p(p), b = k.p(q); o.push(`<rect x="${Math.min(a[0], b[0]).toFixed(1)}" y="${Math.min(a[1], b[1]).toFixed(1)}" width="${Math.abs(b[0] - a[0]).toFixed(1)}" height="${Math.abs(b[1] - a[1]).toFixed(1)}" fill="${f}" stroke="${l}" stroke-width="2"/>`) }

function daemmBlatt(plan, exp) {
  const { a, r, kasten, wandlinie, raumNamen, ueber } = gemeinsam(exp), o = [], { dusche: d } = a, ab = a.o(a.ablauf), rohr = a.du.filter((b) => b !== a.stopfen)
  const lage = (y, nr, l, t, sub, extra) => {
    const k = bild(o, exp, { nr, t, sub, y, ansicht: ANSICHT.oben, f: [r.x0 - 60, r.y0 - 170, r.x1 + 60, r.y1 + 110], w: 760, h: 1130, x: 150, oben: 20 })
    k.zeichne(l, { farbe: EPS }).zeichne(rohr, { kreise: true }); wandlinie(k); raumNamen(k)
    k.schnur([d.x0, d.y1, 0], [d.x1, d.y1, 0], { farbe: BLAU }).schnur([d.x1, d.y0, 0], [d.x1, d.y1, 0], { farbe: BLAU })
    for (const b of a.fuesse) { const q = a.o(b), c = k.p(q); if (q[0] > d.x0 + 100 && q[1] > d.y0 + 100) o.push(`<circle cx="${c[0].toFixed(1)}" cy="${c[1].toFixed(1)}" r="${(40 * k.s).toFixed(1)}" fill="${C.papier}" stroke="${EPS[1]}" stroke-width="1.6"/>`) }
    l.forEach((b, i) => { const q = kasten(b), klein = q.x1 - q.x0 < 260; k.nr([q.x1 - (klein ? (q.x1 - q.x0) / 2 : 130), (q.y0 + q.y1) / 2 + (i === 0 ? -60 : 0), 0], i + 1) })
    const z = l.map((b, i) => { const q = kasten(b), m = [q.x1 - q.x0, q.y1 - q.y0].sort((u, v) => v - u); return [String(i + 1), rund(m[0]), rund(m[1])] }), h = Math.ceil(z.length / 2)
    const u = tabelle(o, k.x1 + 80, k.y0 + 20, `Teil ${l[0].buchstabe}, 4 cm dick`, [['Nr', 60], ['lang', 100, 'end'], ['breit', 110, 'end']], z.slice(0, h)), v = tabelle(o, k.x1 + 380, k.y0 + 20, 'cm', [['Nr', 60], ['lang', 100, 'end'], ['breit', 110, 'end']], z.slice(h))
    liste(o, k.x1 + 110, Math.max(u, v) + 50, 'Merken', extra)
    return k.y1 + 50
  }
  const B = stapel(o, [
    ['Erste Lage', (y, nr) => lage(y, nr, a.lage1, 'Erste Lage Dämmung, von oben', 'Oben ist Norden, rechts die Vorwand. Blau gestrichelt: hier steht später der Duschrahmen.', [['mit Nummer 1 hinten in der Dusche beginnen'], ['die Löcher sind schon drin'], ['Schlitz am Abflussrohr bleibt frei']])],
    ['Zweite Lage', (y, nr) => lage(y, nr, a.lage2, 'Zweite Lage Dämmung, von oben', 'Die Platten liegen quer zur ersten Lage. Löcher und Schlitz liegen genau übereinander.', [['keine Fuge über einer Fuge'], [`fertig ${ueber(a.okDaemmung)} cm über der Rohplatte`], ['ab jetzt nur auf Brettern laufen']])],
    ['Duschrahmen', (y, nr) => {
      const k = bild(o, exp, { nr, t: 'Duschrahmen in der Ecke, von oben', sub: 'Unten die Querwand, links die Türwand. Maße bis zur Mitte der Füße und des Ablaufs.', y, ansicht: ANSICHT.oben, f: [d.x0 - 60, d.y0 - 60, d.x1 + 520, d.y1 + 60], w: 1000, h: 900, x: 240, oben: 110 })
      k.zeichne(a.lage2, { farbe: EPS }).zeichne(rohr, { kreise: true }).zeichne([...a.fuesse, a.rahmen, ...a.schalung, a.ablauf], { art: 'jetzt', kreise: true })
      k.schnur([d.x0, d.y0, 0], [d.x1 + 520, d.y0, 0], { farbe: C.wand, strich: '', w: 3 }).schnur([d.x0, d.y0, 0], [d.x0, d.y1 + 60, 0], { farbe: C.wand, strich: '', w: 3 })
      const fx = [...new Set(a.fuesse.map((b) => a.o(b)[0]))].sort((p, q) => p - q), fy = [...new Set(a.fuesse.map((b) => a.o(b)[1]))].sort((p, q) => p - q)
      k.mass([d.x0, d.y1, 0], [fx[0], d.y1, 0], cm(fx[0] - d.x0), { ab: 40 }).mass([d.x0, d.y1, 0], [ab[0], d.y1, 0], cm(ab[0] - d.x0), { ab: 78 }).mass([d.x0, d.y1, 0], [d.x1, d.y1, 0], cm(d.x1 - d.x0), { ab: 118 })
      k.mass([d.x0, d.y0, 0], [d.x0, ab[1], 0], cm(ab[1] - d.y0), { ab: 40 }).mass([d.x0, d.y0, 0], [d.x0, fy[1], 0], cm(fy[1] - d.y0), { ab: 90 }).mass([d.x0, d.y0, 0], [d.x0, d.y1, 0], cm(d.y1 - d.y0), { ab: 140 })
      k.hin([fx[fx.length - 1], fy[1], 0], 150, -40, ['einer von', 'sieben Füßen'], { chip: a.fuesse[0].buchstabe }).hin([d.x1, d.y1 - 200, 0], 150, -60, 'Schalungsplatte', { chip: a.schalung[0].buchstabe }).hin([ab[0], ab[1] + 40, 0], 110, -190, 'Ablauf', { chip: a.ablauf.buchstabe }).hin([d.x1 + 330, ab[1], 0], 60, -90, ['Abflussrohr zur', 'Wand der Technik'])
      return k.y1 + 60
    }],
    ['Schnitt Dusche', (y, nr) => {
      const L = d.x1 + 300, k = bild(o, exp, { nr, t: 'Schnitt durch die Dusche am Ablauf', sub: 'Blick nach Norden: links die Türwand. So hoch liegt alles über der Rohplatte.', y, ansicht: ANSICHT.sued, f: [d.x0 - 40, a.boden - 40, L, a.ff + 60], w: 1150, h: 420, x: 220, oben: 40 }), Y = ab[1]
      for (const q of [[d.x0, ab[0] - 110], [ab[0] + 110, L]]) for (const [z0, z1] of [[a.boden + 1, a.boden + 41], [a.boden + 41, a.okDaemmung]]) feld(o, k, [q[0], Y, z0], [q[1], Y, z1], EPS)
      k.schnur([d.x0 - 40, Y, a.boden], [L, Y, a.boden], { farbe: C.linie, strich: '', w: 4 }).schnur([d.x0, Y, a.boden], [d.x0, Y, a.ff + 60], { farbe: C.wand, strich: '', w: 4 })
      k.zeichne(rohr, { kreise: true }).zeichne([a.fuesse[0], a.fuesse[1], a.rahmen, a.schalung[0], a.ablauf], { art: 'jetzt', kreise: true })
      k.schnur([d.x0, Y, a.ff], [L, Y, a.ff], { strich: '8 6' }).label([L - 170, Y, a.ff], 'fertiger Boden', { dy: -12 })
      k.mass([L - 60, Y, a.boden], [L - 60, Y, a.okDaemmung], ueber(a.okDaemmung), { ab: -90 }).mass([L - 60, Y, a.boden], [L - 60, Y, a.ff], ueber(a.ff), { ab: -160 }).mass([d.x0, Y, a.boden], [d.x0, Y, a.okRahmen], ueber(a.okRahmen), { ab: 60 })
      liste(o, 120, k.y1 + 50, 'Merken', [['Füße stehen auf der Rohplatte, nicht auf der Dämmung'], [`Rahmen ${ueber(a.okRahmen)} cm hoch, darauf kommt die ${cm(a.ff - a.okRahmen)} cm dicke Duschfläche`], ['Gefälle ist in der Duschfläche schon drin, der Rahmen liegt waagerecht']])
      return k.y1 + 220
    }],
    ['Kontrolle', (y, nr) => {
      titel(o, String(nr), M, y + 40, 'Fertig, wenn alles stimmt')
      const u = liste(o, 90, y + 90, 'Dämmung', [[`überall ${ueber(a.okDaemmung)} cm hoch`], ['keine offenen Fugen, keine Platte wackelt'], ['Schlitz am Rohr gefüllt und abgezogen']], { haken: true })
      const v = liste(o, 820, y + 90, 'Dusche', [['alle sieben Füße stehen fest auf dem Beton'], ['Rahmen in beide Richtungen waagerecht'], ['Wasser läuft ab, Muffe bleibt trocken'], ['Fachbetrieb hat die Dichtheit bestätigt'], ['Deckel auf dem Ablauf, Fotos gemacht']], { haken: true })
      return Math.max(u, v) + 20
    }],
  ])
  return blatt(o, B.h, plan.step, B.tabs)
}

function heizBlatt(plan, exp) {
  const { a, r, kasten, wandlinie, raumNamen, ueber } = gemeinsam(exp), o = [], { dusche: d, ecken: e } = a, n = e.length, yv = e[0][1], yr = e[n - 1][1], xt = a.xT, loch = a.schutz.map((b) => a.o(b)[1]), ye = loch[loch.length - 1]
  const raum = [r.x0 - 60, r.y0 - 170, r.x1 + 60, r.y1 + 110], dusche = (k) => k.zeichne([a.rahmen, ...a.schalung, a.ablauf], { farbe: ['#dfe6ee', '#8ca0b5'], kreise: true })
  const B = stapel(o, [
    ['Bohrlöcher', (y, nr) => {
      const f = [a.y0 - 40, a.boden - 40, ye + 330, 420], k = bild(o, exp, { nr, t: 'Sechs Löcher, von der Technik aus gesehen', sub: 'Links die fertige Querwand. Gebohrt wird in das obere der zwei Hölzer am Boden, hinter dem Gipskarton.', y, ansicht: ANSICHT.ost, f, w: 1150, h: 420, x: 200, oben: 60 })
      k.zeichne(exp.bauteile.filter((b) => b.modul === 'W18' && b.lage && /^(Ständer|Schwelle)/.test(b.bauteilart)), { farbe: GLAS }).zeichne([a.schwelle], { farbe: HOLZ })
      k.schnur([xt, a.y0, a.boden], [xt, a.y0, 420], { farbe: C.linie, w: 3, strich: '' }).schnur([xt, f[0], a.boden], [xt, f[2], a.boden], { farbe: C.linie, w: 4, strich: '' })
      for (const v of loch) { const q = k.p([xt, v, a.zR]); o.push(`<circle cx="${q[0].toFixed(1)}" cy="${q[1].toFixed(1)}" r="${(14 * k.s).toFixed(1)}" fill="#fff" stroke="${ROT}" stroke-width="3"/>`) }
      k.mass([xt, a.y0, 250], [xt, yv, 250], a.ab(yv), { ab: 0 }).mass([xt, a.y0, 330], [xt, ye, 330], a.ab(ye), { ab: 0 }).mass([xt, yv, 200], [xt, loch[1], 200], cm(loch[1] - yv), { ab: 0 }).mass([xt, ye + 130, a.boden], [xt, ye + 130, a.zR], ueber(a.zR), { ab: 0 })
      for (const [v, z] of [[yv, 250], [ye, 330]]) k.schnur([xt, v, a.zR + 18], [xt, v, z + 15], { strich: '14 6 3 6', w: 1.6 })
      liste(o, 120, k.y1 + 50, 'Merken', [['Bohrer 28 mm, waagerecht durch die ganze Wand'], ['von links: zwei für Kreis 3 (Bad), zwei für Kreis 2, zwei für Kreis 1', 'je Paar links der Vorlauf, rechts der Rücklauf'], ['nicht in das untere Holz, nicht in einen Ständer']])
      return k.y1 + 220
    }],
    ['Noppenplatten', (y, nr) => {
      const k = bild(o, exp, { nr, t: 'Randstreifen und Noppenplatten, von oben', sub: 'Oben ist Norden, rechts die Vorwand. Blau: Randstreifen, an der Tür links bleibt offen.', y, ansicht: ANSICHT.oben, f: raum, w: 760, h: 1130, x: 150, oben: 20 })
      for (const b of a.noppen) { const q = a.umriss(b).map(k.p); o.push(`<polygon points="${q.map((p) => p.slice(0, 2).map((c) => c.toFixed(1)).join(',')).join(' ')}" fill="#d5dade" stroke="${NOPPE[1]}" stroke-width="2.4"/>`) }
      dusche(k); wandlinie(k); k.zeichne(a.streifen, { farbe: ['#6fa3cf', BLAU] }); raumNamen(k)
      a.noppen.forEach((b, i) => { const q = kasten(b); k.nr([(q.x0 + q.x1) / 2, (q.y0 + q.y1) / 2, 0], i + 1) })
      k.label([d.x0 + 450, d.y0 + 720, 0], 'Dusche', { fett: true })
      const dr = a.duschrohr ? a.o(a.duschrohr)[1] : d.y0 + 250; k.schnur([d.x1 + 10, dr, 0], [d.x1 + 310, dr, 0], { farbe: ROT, strich: '', w: 5 }).hin([d.x1 + 200, dr, 0], 110, 60, ['Rille unten', '6 × 30 cm'])
      const z = a.noppen.map((b, i) => { const q = kasten(b), m = [q.x1 - q.x0, q.y1 - q.y0].sort((u, v) => v - u); return [String(i + 1), cm(m[0]), cm(m[1])] })
      const u = tabelle(o, k.x1 + 130, k.y0 + 20, `Teil ${a.noppen[0].buchstabe}, 3 cm dick`, [['Nr', 60], ['lang cm', 140, 'end'], ['breit cm', 140, 'end']], z)
      liste(o, k.x1 + 130, u + 50, 'Merken', [['neben der Dusche beginnen'], ['Ränder ineinanderdrücken,', 'Noppenreihen laufen ohne Sprung durch'], ['Folie des Randstreifens darüberkleben']])
      return k.y1 + 50
    }],
    ['Heizrohr', (y, nr) => {
      const k = bild(o, exp, { nr, t: 'So liegt das Heizrohr, von oben', sub: 'Die Nummern sind die Reihenfolge beim Verlegen. Rot der Weg nach innen, blau der Weg zurück.', y, ansicht: ANSICHT.oben, f: [r.x0 - 60, r.y0 - 170, r.x1 + 240, r.y1 + 110], w: 1080, h: 1400, x: 190, oben: 20 })
      dusche(k); wandlinie(k); raumNamen(k)
      const mitte = (a.an(12) + a.an(13)) / 2
      for (const [von, bis, f] of [[0, mitte, ROT], [mitte, a.L, BLAU]]) o.push(`<polyline points="${[a.P(von), ...a.weg.filter((w) => w.s > von && w.s < bis).map((w) => w.p), a.P(bis)].map((p) => k.p(p).slice(0, 2).map((c) => c.toFixed(1)).join(',')).join(' ')}" fill="none" stroke="${f}" stroke-width="${(16 * k.s).toFixed(1)}" stroke-linejoin="round"/>`)
      ;[[2, 3], [3, 4], [5, 6], [8, 9], [12, 13], [15, 16], [19, 20], [22, 23]].forEach(([i, j], q) => k.nr([(e[i][0] + e[j][0]) / 2, (e[i][1] + e[j][1]) / 2, 0], q + 1))
      const xs = [...new Set(e.slice(2, n - 2).map((p) => p[0]))].sort((p, q) => q - p), ys = [...new Set(e.slice(2, n - 2).map((p) => p[1]))].sort((p, q) => p - q), rand = r.x1
      k.mass([xs[0], 4950, 0], [rand, 4950, 0], cm(rand - xs[0]), { ab: 0 }).mass([xs[1], 5250, 0], [xs[0], 5250, 0], cm(xs[0] - xs[1]), { ab: 0 }).mass([xs[2], 5330, 0], [xs[1], 5330, 0], cm(xs[1] - xs[2]), { ab: 0 })
      k.mass([e[3][0] - 500, r.y0, 0], [e[3][0] - 500, ys[0], 0], cm(ys[0] - r.y0), { ab: 0 }).mass([e[6][0], 5900, 0], [r.x0, 5900, 0], cm(e[6][0] - r.x0), { ab: 0 }).mass([d.x1, 5200, 0], [e[4][0], 5200, 0], cm(e[4][0] - d.x1), { ab: 0 })
      k.label([d.x0 + 450, d.y0 + 720, 0], 'Dusche', { fett: true }).label([r.x0 + 900, 6900, 0], 'frei für Kreis 1 und 2', { dy: 0 }).label([r.x1 + 130, yv - 90, 0], 'Vorlauf', { farbe: ROT, fett: true }).label([r.x1 + 130, yr + 60, 0], 'Rücklauf', { farbe: BLAU, fett: true })
      liste(o, 120, k.y1 + 50, 'Merken', [[`${Math.round(a.L / 1000)} m Rohr in einem Stück, nirgends kreuzen`], ['auf dem Hinweg 20 cm Abstand lassen, der Rückweg liegt genau dazwischen'], [`Bögen nie enger als ${cm(a.k.radius)} cm Radius, sonst knickt das Rohr`]])
      return k.y1 + 220
    }],
    ['Schnitt', (y, nr) => {
      const X = e[3][0], f = [X - 330, a.boden - 40, r.x1 + 60, a.ff + 50], k = bild(o, exp, { nr, t: 'Schnitt durch den fertigen Boden an der Vorwand', sub: 'Blick nach Norden. Estrich und Belag kommen später, sie sind nur zum Verstehen gezeichnet.', y, ansicht: ANSICHT.sued, f, w: 900, h: 560, x: 190, oben: 40 }), Y = 5000, R = r.x1 - 10
      feld(o, k, [f[0], Y, a.okPlatte], [R, Y, a.okPlatte + 64], ESTRICH); feld(o, k, [f[0], Y, a.okPlatte + 64], [R, Y, a.ff], BELAG)
      feld(o, k, [f[0], Y, a.boden + 1], [r.x1, Y, a.boden + 41], EPS); feld(o, k, [f[0], Y, a.boden + 41], [r.x1, Y, a.okDaemmung], EPS); feld(o, k, [f[0], Y, a.okDaemmung], [R, Y, a.okPlatte], NOPPE)
      feld(o, k, [R, Y, a.okDaemmung], [r.x1, Y, a.okDaemmung + 150], ['#6fa3cf', BLAU])
      for (const x of [X, X - 100, X - 200, X - 300]) { for (const v of [-25, 25]) feld(o, k, [x + v - 14, Y, a.okPlatte], [x + v + 14, Y, a.okPlatte + 22], NOPPE); const q = k.p([x, Y, a.zR]); o.push(`<circle cx="${q[0].toFixed(1)}" cy="${q[1].toFixed(1)}" r="${(8 * k.s).toFixed(1)}" fill="#fff" stroke="${ROT}" stroke-width="5"/>`) }
      k.schnur([f[0], Y, a.boden], [f[2], Y, a.boden], { farbe: C.linie, strich: '', w: 4 })
      const x = f[0] + 5; let z0 = a.boden
      for (const z of [a.okDaemmung, a.okPlatte, a.okPlatte + 64, a.ff]) { k.mass([x, Y, z0], [x, Y, z], cm(z - z0), { ab: 40 }); z0 = z }
      k.mass([x, Y, a.boden], [x, Y, a.ff], ueber(a.ff), { ab: 105 }).mass([X - 200, Y, a.ff + 15], [X - 100, Y, a.ff + 15], '10', { ab: 8 })
      const t = k.x1 + 60, za = (z, tx) => k.hin([R - 4, Y, z], t - k.p([R, Y, z])[0], 0, tx)
      za(a.ff - 6, 'Belag, später'); za(a.okPlatte + 45, 'Estrich, vom Betrieb'); za(a.okDaemmung + 12, 'Noppenplatte mit Rohr'); za(a.boden + 50, 'Dämmung, zwei Lagen')
      return k.y1 + 60
    }],
    ['Kontrolle', (y, nr) => {
      titel(o, String(nr), M, y + 40, 'Fertig, wenn alles stimmt')
      const u = liste(o, 90, y + 90, 'Platten und Rand', [['Randstreifen ohne Lücke, Folie verklebt'], ['Noppenplatten liegen satt auf, nichts kippelt'], ['Schutzrohre stehen auf beiden Seiten heraus']], { haken: true })
      const v = liste(o, 820, y + 90, 'Heizrohr', [['kein Knick, keine Kreuzung, kein Stück angesetzt'], ['überall 10 cm Abstand'], ['Enden zugeklebt und beschriftet'], ['Fotos mit Maßband gemacht']], { haken: true })
      return Math.max(u, v) + 20
    }],
  ])
  return blatt(o, B.h, plan.step, B.tabs)
}

export const BLATT_FUSSBODEN = { ...BLATT_BODENHAUS, 'FB.01': daemmBlatt, 'FB.02': heizBlatt }
