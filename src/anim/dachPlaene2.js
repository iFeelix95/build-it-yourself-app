/**
 * Zeichnungen für Randbalken, Giebeldreiecke und Sparren (DE.02, GW, GO, DA) im Reiter „Maße“. Jedes Blatt beantwortet:
 * Was liegt wo und wo fange ich an (Bild 1)? Wie schneide ich zu? Wie verbinde ich es, mit welchem Maß? Dachhaut: dachPlaene3.js.
 */
import { cm } from './stepPlan.js'
import { cm2, blatt, grundriss, himmel, legende, nord, rahmen, text } from './zeichnen.js'
import { C } from './roofPlan.js'
import { ANSICHT, bild, flach, liste, stapel, tabelle } from './bauBild.js'
import { box, dach, mitte, nachX } from './regieHilfe.js'
import { BLATT3 } from './dachPlaene3.js'

/** Alles, was ein Blatt braucht: Haus, Dachflächen, Bauteile dieses Schritts und alles, was vorher schon steht */
export function lageplan(plan, exp) {
  const lfd = new Map(exp.schritte.map((s) => [s.id, s.lfd])), n = plan.step.lfd, h = rahmen(exp)
  const teile = exp.bauteile.filter((b) => b.schritt === plan.step.id), vor = exp.bauteile.filter((b) => lfd.get(b.schritt) < n && !(b.rolle === 'MLT' && n > 95) && !/^GR/.test(b.rolle))
  const r = (rolle, l = teile) => l.filter((b) => b.rolle === rolle)
  return { h, d: dach(h, exp.bauteile), teile, vor, r, v: (...rollen) => vor.filter((b) => rollen.includes(b.rolle)), wand: vor.filter((b) => /^W\d+$/.test(b.modul) && !(b.teile && !b.lage)) }
}
const nahe = (l, i, w, tol) => l.filter((b) => Math.abs(mitte(b)[i] - w) < tol)
const VORHER = [C.vorher, C.vorherRand, 'steht schon'], HOLZ = (t) => [C.jetzt, C.jetztRand, t], ROT = (t) => [C.vm, C.vm, t]
const WINKEL = 30

/* ── DE.02 Randbalken ── */
function randbalken(plan, exp) {
  const { h, r, wand } = lageplan(plan, exp), o = [], rb = nachX(r('RB'))
  const west = (l) => l.find((b) => mitte(b)[0] < (h.x0 + h.x1) / 2), s1 = west(r('RBS')), v1 = west(r('RBV'))
  if (rb.length !== 4 || !s1 || !v1) return null
  const zs = s1.teile.zyl, zv = v1.teile.zyl, xi = box(rb[1].b).hi[0], z0 = h.z1, z1 = box(rb[0].b).hi[2]
  const B = stapel(o, [
    ['Plan', (y, nr) => {
      const k = bild(o, exp, { nr, t: 'Welcher Balken kommt wohin? (von oben)', sub: 'Je Giebel zwei Balken, erst der äußere, dann der innere.', y, ansicht: ANSICHT.oben, f: [h.x0 - 100, h.y0 - 100, h.x1 + 100, h.y1 + 100], w: 1060, h: 720, x: 110 })
      grundriss(o, exp, (x) => k.p([x, 0, 0])[0], (yy) => k.p([0, yy, 0])[1])
      k.zeichne(r('RB'), { art: 'jetzt', vm: false })
      himmel(o, (x) => k.p([x, 0, 0])[0], (yy) => k.p([0, yy, 0])[1], h, 26)
      ;[0, 1, 3, 2].forEach((i, n) => k.nr([rb[i].m[0], h.y0 + 2200 + (n % 2) * 900, 0], n + 1, { r: 14 }))
      k.label([h.x0, (h.y0 + h.y1) / 2, 0], 'Giebel West: hier anfangen', { dx: -30, dreh: -90, g: 20, farbe: '#c4632a', fett: true }).label([h.x1, (h.y0 + h.y1) / 2, 0], 'Giebel Ost', { dx: 30, dreh: 90, g: 20, farbe: '#6b5a48' })
      k.mass([h.x0, h.y0, 0], [h.x1, h.y0, 0], `${cm(h.x1 - h.x0)}  außen bis außen`, { ab: -64, seite: -1 }); k.mass([h.x1, h.y0, 0], [h.x1, h.y1, 0], cm(h.y1 - h.y0), { ab: -70 })
      nord(o, k.x1 + 160, k.y0 + 20)
      const e = liste(o, k.x1 + 130, k.y0 + 120, 'So liegen sie richtig', ['außen bündig mit der Wand', 'Enden bündig mit der Wand', 'hochkant, 28 cm hoch', ['beide dicht aneinander,', 'keine Fuge'], ['76 kg je Balken:', 'mit dem Ladekran']])
      legende(o, k.x1 + 130, e + 20, [HOLZ('Randbalken (AR)')])
      return k.y1 + 110
    }],
    ['Schnitt', (y, nr) => {
      const ys = zs[1][1], k = bild(o, exp, { nr, t: 'Schnitt durch den Giebel West', sub: 'Vom Haus nach Süden gesehen liegt außen links. Beide Schrauben setzt ihr von innen.', y, ansicht: ANSICHT.sued, f: [h.x0 - 60, z0 - 170, h.x0 + 330, z1 + 30], w: 800, h: 640, x: 330 })
      k.zeichne(nahe(wand, 0, h.x0 + 80, 100).filter((b) => /Schwelle|Rähm/.test(b.bauteilart)), { schnitt: -(ys + 1) }).zeichne(r('RB'), { art: 'jetzt', schnitt: -ys })
      const q = [zs[1], [...zv[1].slice(0, 1), ys, zv[1][2], zv[1][3], ys, zv[1][5], 8]]
      k.zeichne([{ ...s1, teile: { zyl: q } }], { art: 'jetzt' })
      k.mass([h.x0, ys, z1], [xi, ys, z1], `${cm(xi - h.x0)} = Wandbreite`, { ab: 34 }).mass([h.x0, ys, z0], [h.x0, ys, z1], cm(z1 - z0), { ab: 44 })
      k.mass([xi, ys, z0], [xi, ys, zs[1][2]], cm(zs[1][2] - z0), { ab: -40 }).mass([xi, ys, z0], [xi, ys, zv[1][2]], cm(zv[1][2] - z0), { ab: -120 })
      k.hin([zs[1][3] + 40, ys, zs[1][5] + 40], 250, 60, ['8 × 160, im Winkel von 45°', 'nach unten in die Wand'], { chip: 'V' }).hin([zv[1][0] - 20, ys, zv[1][2]], 250, -70, ['8 × 140, waagerecht', 'in den äußeren Balken'], { chip: 'W' })
      k.hin([h.x0 + 40, ys, z0 + 220], -150, 0, 'außen', { chip: 'AR' }).hin([h.x0 + 60, ys, z0 - 60], -150, 40, 'Rähm der Wand')
      return k.y1 + 20
    }],
    ['Schrauben', (y, nr) => {
      const k = bild(o, exp, { nr, t: 'Wo sitzen die Schrauben? (Innenseite des Giebels, Anfang an der Südwand)', sub: 'Maße ab der Außenkante der Südwand. Am Giebel Ost dieselben Maße.', y, ansicht: ANSICHT.quer, f: [h.y0 - 40, z0 - 120, h.y0 + 2150, z1 + 20], w: 1380, h: 420, oben: 40, x: 110 })
      k.zeichne(nahe(wand, 0, h.x0 + 80, 100)).zeichne([rb[1].b], { art: 'jetzt' })
      for (const q of zs) if (q[1] < h.y0 + 2150) k.nr([0, q[1], q[2]], '45°', { r: 14, fill: C.vm })
      for (const q of zv) if (q[1] < h.y0 + 2150) k.zeichne([{ ...v1, teile: { zyl: [[q[0], q[1], q[2], q[3], q[1], q[5], 8]] } }], { art: 'jetzt' })
      const ku = [h.y0, ...zs.map((q) => q[1])]; for (let i = 1; i < 5 && ku[i] < h.y0 + 2150; i++) k.mass([0, ku[i - 1], z0 - 110], [0, ku[i], z0 - 110], cm2(ku[i] - ku[i - 1]), { ab: -26, seite: -1 })
      const ko = [h.y0, ...zv.map((q) => q[1])]; for (let i = 1; i < 5 && ko[i] < h.y0 + 2150; i++) k.mass([0, ko[i - 1], z1], [0, ko[i], z1], cm2(ko[i] - ko[i - 1]), { ab: 24 })
      const zeilen = (l) => l.map((q) => cm2(q[1] - h.y0)).join(' · ')
      text(o, 110, k.y1 + 84, `Schräge Schrauben 8 × 160 (V), Maßband ab Südwand: ${zeilen(zs)}`, { g: 18, farbe: C.vm, fett: true })
      text(o, 110, k.y1 + 116, `Waagerechte Schrauben 8 × 140 (W): ${zeilen(zv)}`, { g: 18, farbe: C.vm, fett: true })
      return k.y1 + 136
    }],
  ])
  return blatt(o, B.h, plan.step, B.tabs)
}

/* ── GW/GO Giebeldreiecke ── */
const giebel = (step, h) => { const west = /^GW/.test(step.id); return { west, name: west ? 'West' : 'Ost', A: west ? ANSICHT.quer : ANSICHT.querOst, x: west ? h.x0 + 80 : h.x1 - 80, u: (y) => (west ? y : -y) } }
const ausschnitt = (G, y0, y1, z0, z1) => (G.west ? [y0, z0, y1, z1] : [-y1, z0, -y0, z1])

function staenderBlatt(plan, exp) {
  const { h, r, vor } = lageplan(plan, exp), G = giebel(plan.step, h), o = [], zo = (b) => b.profil.punkte.map((p) => p[1]), y = (b) => b.profil.punkte.map((p) => p[0])
  const st = r('GST').map((b) => ({ b, m: mitte(b)[1], lang: Math.max(...zo(b)) - Math.min(...zo(b)), kurz: Math.min(...b.profil.punkte.filter((p) => p[1] > Math.min(...zo(b)) + 1).map((p) => p[1])) - Math.min(...zo(b)) })).sort((a, b) => a.m - b.m)
  if (st.length < 5) return null
  const zu = Math.min(...zo(st[0].b)), n = st.length, mi = st[(n - 1) / 2], rb = nahe(vor.filter((b) => b.rolle === 'RB'), 0, G.x, 90), gsf = r('GSF')
  const s0 = gsf.find((b) => Math.abs(mitte(b)[1] - st[0].m) < 60), q = s0.teile.zyl, seite = `vom Dachraum aus gesehen, Süden ist ${G.west ? 'links' : 'rechts'}`
  const B = stapel(o, [
    ['Ansicht', (yy, nr) => {
      const k = bild(o, exp, { nr, t: `Giebel ${G.name}: ${n} Ständer und ihre Achsen`, sub: `Ansicht ${seite}. Nummer 1 steht an der Südseite.`, y: yy, ansicht: G.A, f: ausschnitt(G, h.y0 - 60, h.y1 + 60, zu - 330, zu + 2180), w: 1380, h: 620, x: 110 })
      k.zeichne(rb).zeichne(nahe(vor.filter((b) => b.rolle === 'DBL'), 0, G.x, 900)).zeichne(st.map((s) => s.b), { art: 'jetzt' })
      st.forEach((s, i) => { k.nr([0, s.m, zu + Math.min(s.lang * 0.45, 700)], i + 1, { fill: i ? undefined : '#c4632a' }); k.label([0, s.m, zu + s.lang], cm(s.lang), { dy: s === mi ? -16 : -14, g: 19, farbe: C.mass, fett: true }) })
      const ax = [h.y0, ...st.map((s) => s.m), h.y1]
      for (let i = 1; i < ax.length; i++) k.mass([0, ax[i - 1], zu - 320], [0, ax[i], zu - 320], cm2(ax[i] - ax[i - 1]), { ab: -28, seite: -1, g: 17 })
      st.forEach((s) => k.label([0, s.m, zu - 320], cm2(s.m - h.y0), { dy: 78, g: 17, farbe: '#6b5a48' }))
      k.label([0, h.y0, zu - 320], 'Maßband:', { dy: 78, dx: G.west ? -40 : 44, g: 17, farbe: '#6b5a48' })
      text(o, 110, k.y1 + 116, 'Blau oben: Länge der hohen Kante. Blaue Kette: Abstand von Mitte zu Mitte. Unterste Zeile: laufendes Maß ab Außenkante Südwand. Alles in cm.', { g: 18 })
      return k.y1 + 130
    }],
    ['Zuschnitt', (yy, nr) => {
      const paare = []; for (let i = 0; i < n; i++) { const s = st[i], l = paare.find((p) => Math.abs(p.lang - s.lang) < 1); if (l) l.nr.push(i + 1); else paare.push({ ...s, nr: [i + 1] }) }
      const b = st[1].b, z1 = Math.max(...zo(b)), y0 = Math.min(...y(b)), y1 = Math.max(...y(b)), k = bild(o, exp, { nr, t: 'Ständer zuschneiden', sub: 'Kantholz 8 × 16, oben auf beiden Seiten des Giebels mit 30° Schräge.', y: yy, ansicht: ANSICHT.quer, f: [y0 - 90, z1 - 330, y1 + 90, z1 + 40], w: 420, h: 560, x: 200 })
      k.zeichne([b], { art: 'jetzt' })
      const kz = Math.min(...b.profil.punkte.filter((p) => p[1] > zu + 1).map((p) => p[1]))
      k.schnur([0, y0, kz], [0, y1 + 60, kz], { farbe: C.mass, w: 1.2, strich: '5 4' }).label([0, y1 + 34, kz + 12], `${WINKEL}°`, { g: 20, farbe: C.mass, fett: true })
      k.mass([0, y0, z1 - 200], [0, y1, z1 - 200], cm(y1 - y0), { ab: 0, seite: -1 }).mass([0, y0, kz], [0, y0, z1], cm(z1 - kz), { ab: 30 })
      k.hin([0, y1, z1], 90, -10, 'hohe Kante').hin([0, y0, kz], -40, 90, 'kurze Kante')
      tabelle(o, 860, yy + 130, `Schnittliste Giebel ${G.name}`, [['Ständer', 160], ['Stück', 100, 'end'], ['hohe Kante', 170, 'end'], ['kurze Kante', 170, 'end']], paare.map((p) => [p.nr.join(' und '), String(p.nr.length), `${cm(p.lang)} cm`, p.nr.includes((n + 1) / 2) ? 'Spitze' : `${cm(p.kurz)} cm`]))
      text(o, 860, yy + 130 + 60 + paare.length * 28 + 34, `Ständer ${(n + 1) / 2} hat oben zwei Schrägen, die sich in der Mitte treffen.`)
      text(o, 860, yy + 130 + 60 + paare.length * 28 + 62, 'Ständer auf der Nordseite sind gleich lang, nur gedreht.')
      return Math.max(k.y1 + 10, yy + 560)
    }],
    ['Fuß', (yy, nr) => {
      const m = st[0].m, k = bild(o, exp, { nr, t: 'Ständerfuß: 2 Schrauben schräg', sub: 'Von links und von rechts, in der Mitte der 16 cm breiten Seite.', y: yy, ansicht: ANSICHT.quer, f: [m - 170, zu - 130, m + 170, zu + 190], w: 640, h: 560, x: 260 })
      k.zeichne(rb).zeichne([st[0].b], { art: 'jetzt' }).zeichne([s0], { art: 'jetzt' })
      k.mass([0, m - 40, zu], [0, m - 40, q[0][2]], cm(q[0][2] - zu), { ab: 70 }).mass([0, m - 40, zu + 150], [0, m + 40, zu + 150], cm(80), { ab: 0 })
      k.schnur([0, m, zu + 60], [0, m, zu - 60], { farbe: C.linie, w: 1.6, strich: '14 5 3 5' })
      k.hin([0, m, zu - 40], 260, 60, 'Riss = Mitte Ständer').hin([0, q[1][1] - 20, q[1][2] - 20], 200, -60, ['Tellerkopf 6 × 120,', '45° schräg nach unten'], { chip: 'BI' }).hin([0, m - 120, zu - 70], -150, 40, 'Randbalken', { chip: 'AR' })
      liste(o, 1180, yy + 190, 'Vor dem Schrauben prüfen', [['Ständer steht lotrecht', '(Wasserwaage an 2 Seiten)'], 'Mitte steht auf dem Riss', ['außen und innen bündig', 'mit den Randbalken'], ['Schräge steigt zur', 'Hausmitte']], { haken: true })
      return k.y1 + 20
    }],
  ])
  return blatt(o, B.h, plan.step, B.tabs)
}

function oberraehmBlatt(plan, exp) {
  const { h, r, vor, d } = lageplan(plan, exp), G = giebel(plan.step, h), o = []
  const gor = r('GOR').sort((a, b) => mitte(a)[1] - mitte(b)[1]), gsk = r('GSK').sort((a, b) => mitte(a)[1] - mitte(b)[1]), mlt = r('MLT')[0]
  if (gor.length !== 2 || !gsk.length || !mlt) return null
  const st = nahe(vor.filter((b) => b.rolle === 'GST'), 0, G.x, 90), rb = nahe(vor.filter((b) => b.rolle === 'RB'), 0, G.x, 90), db = vor.filter((b) => b.rolle === 'DBL')
  const P = gor[0].profil.punkte, zu = Math.min(...P.map((p) => p[1])), first = Math.max(...P.map((p) => p[1])), ym = d.mid, zo = Math.max(...db[0].profil.punkte.map((p) => p[1]))
  const F = flach(d.sued), Q = P.map((p) => F.p([G.x, ...p])), t0 = Math.min(...Q.map((p) => p[0])), t1 = Math.max(...Q.map((p) => p[0])), o0 = Math.min(...Q.map((p) => p[1])), o1 = Math.max(...Q.map((p) => p[1]))
  const ob = Q.filter((p) => p[1] > o1 - 2).map((p) => p[0]), un = Q.filter((p) => p[1] < o0 + 2).map((p) => p[0]), z = gsk[2].teile.zyl
  const mz = mlt.teile.zyl, fq = mlt.teile.quader[1], kopfX = mz[0][0], fx = fq[0] + fq[12] / 2
  const B = stapel(o, [
    ['Ansicht', (yy, nr) => {
      const k = bild(o, exp, { nr, t: `Giebel ${G.name}: die zwei schrägen Hölzer`, sub: `Ansicht vom Dachraum aus, Süden ist ${G.west ? 'links' : 'rechts'}. Erst Süd (1), dann Nord (2).`, y: yy, ansicht: G.A, f: ausschnitt(G, h.y0 - 60, h.y1 + 60, zu - 120, first + 80), w: 1380, h: 620, x: 110 })
      k.zeichne(rb).zeichne(nahe(db, 0, G.x, 900)).zeichne(st).zeichne(gor, { art: 'jetzt' })
      gor.forEach((b, i) => { k.nr([0, i ? ym + 2180 : ym - 2180, first - 2180 * d.s / d.c - 100], i + 1, { r: 18, fill: i ? undefined : '#c4632a' }) })
      for (const b of gsk) { const q = b.teile.zyl[0]; k.nr([0, b.teile.zyl.length > 2 ? ym : q[1], q[2] + (b.teile.zyl.length > 2 ? 140 : 90)], `${b.teile.zyl.length}×`, { r: 14, fill: C.vm }) }
      const yf = Math.min(...P.map((p) => p[0]))
      k.mass([0, h.y0, zu - 100], [0, yf, zu - 100], cm(yf - h.y0), { ab: -26, seite: -1 }).mass([0, yf, zu - 100], [0, ym, zu - 100], cm(ym - yf), { ab: -26, seite: -1 })
      k.mass([0, ym, zo], [0, ym, first], `${cm(first - zo)} über den Deckenplatten`, { ab: G.west ? -60 : 60 })
      k.hin([0, ym, first - 20], G.west ? 220 : -220, -10, 'stumpfer Stoß, Mitte Firstständer').hin([0, h.y0 + 1000, zu + (1000 - yf) * d.s / d.c + 40], G.west ? -60 : 60, -120, 'Kantholz 8 × 16', { chip: 'C' })
      return k.y1 + 60
    }],
    ['Zuschnitt', (yy, nr) => {
      const k = bild(o, exp, { nr, t: 'Schräges Holz zuschneiden', sub: `2 Stück je Giebel aus Kantholz 8 × 16, Rohlänge ${cm(Math.ceil((t1 - t0) / 100) * 100)} cm. Liegend gezeichnet: links Traufe, rechts First.`, y: yy, ansicht: F, f: [t0 - 60, o0 - 120, t1 + 60, o1 + 120], w: 1360, h: 300, x: 120, oben: 50 })
      k.zeichne([gor[0]], { art: 'jetzt' })
      const m = (a, b, t, ab, opt) => k.mass([a[0], a[1]], [b[0], b[1]], t, { ab, roh: true, ...opt })
      m([Math.min(...ob), o1], [Math.max(...ob), o1], `Oberkante ${cm(Math.max(...ob) - Math.min(...ob))}`, 36); m([Math.min(...un), o0], [Math.max(...un), o0], `Unterkante ${cm(Math.max(...un) - Math.min(...un))}`, -36, { seite: -1 })
      m([t0 + 1500, o0], [t0 + 1500, o1], cm(o1 - o0), 0)
      k.label([t0 + 330, (o0 + o1) / 2], `Fuß: ${WINKEL}° zur Holzkante`, { roh: true, an: 'start', fett: true }).label([t1 - 230, (o0 + o1) / 2], `First: ${WINKEL}° schräg zum rechten Winkel`, { roh: true, an: 'end', fett: true })
      text(o, 120, k.y1 + 70, 'Fuß = waagerechter Schnitt, das Holz steht damit satt auf dem Randbalken. First = senkrechter Schnitt, beide Hölzer stoßen flach aneinander.')
      return k.y1 + 90
    }],
    ['Schrauben', (yy, nr) => {
      const m = z[0], k = bild(o, exp, { nr, t: 'Ständerkopf: 2 Schrauben von oben', sub: 'Links von der Seite, rechts in Richtung First gesehen.', y: yy, ansicht: ANSICHT.quer, f: [m[1] - 190, m[2] - 260, m[1] + 190, m[2] + 90], w: 620, h: 560, x: 130 })
      k.zeichne(st).zeichne([gor[0]], { art: 'jetzt' }).zeichne([gsk[2]], { art: 'jetzt' })
      k.hin([m[0], m[1] + 10, m[2] - 17], 90, -70, ['rechtwinklig', 'zum schrägen Holz'], { chip: 'BI' })
      const sm = (() => { const s = st.find((q) => Math.abs(mitte(q)[1] - (m[1] + m[4]) / 2) < 60), y = s ? (Math.min(...s.profil.punkte.map((p) => p[0])) + Math.max(...s.profil.punkte.map((p) => p[0]))) / 2 : m[1]; return [0, y, m[2] + (y - m[1]) * d.s / d.c] })()
      if (sm[1] - m[1] > 5) k.mass([0, m[1], m[2]], sm, cm(Math.hypot(sm[1] - m[1], sm[2] - m[2])), { ab: 70 }).schnur([0, sm[1], sm[2] + 50], [0, sm[1], sm[2] - 250], { farbe: C.linie, w: 1.6, strich: '14 5 3 5' }).label([0, sm[1], sm[2] - 240], 'Mitte Ständer', { dx: 12, an: 'start', g: 16 })
      const A = ANSICHT.sued, k2 = bild(o, exp, { nr, t: 'Ständerkopf: 2 Schrauben von oben', sub: '', y: yy, ansicht: A, f: [G.x - 130, m[2] - 260, G.x + 130, m[2] + 90], w: 420, h: 560, x: 960 })
      const b = st.find((q) => Math.abs(mitte(q)[1] - (m[1] + m[4]) / 2) < 60)
      k2.zeichne([b, gor[0]].filter(Boolean).slice(0, 1), {}).zeichne([gor[0]], { art: 'jetzt', schnitt: -m[1] }).zeichne([gsk[2]], { art: 'jetzt' })
      k2.mass(z[0], z[1], cm(Math.abs(z[1][0] - z[0][0])), { ab: 40 }).mass([G.x - 80, 0, m[2]], z[0][0] < z[1][0] ? z[0] : z[1], cm(Math.min(z[0][0], z[1][0]) - (G.x - 80)), { ab: 40 })
      k2.label([G.x, 0, m[2] - 200], 'Ständer', { chip: 'B' })
      return k.y1 + 20
    }],
    ['Strebe', (yy, nr) => {
      const x0 = Math.min(kopfX, fx, G.x) - 200, x1 = Math.max(kopfX, fx, G.x) + 300, k = bild(o, exp, { nr, t: 'Strebe gegen Umkippen', sub: `Von Süden gesehen. Der Giebel ${G.name} steht ${G.west ? 'links' : 'rechts'}. Bleibt stehen bis Schritt „Windrispenbänder“.`, y: yy, ansicht: ANSICHT.sued, f: [x0, zu - 120, x1, first + 60], w: 1000, h: 720, x: 250 })
      k.zeichne([...rb, ...nahe(db, 1, ym, 700).filter((b) => b.profil.von < x1 && b.profil.bis > x0)]).zeichne(st.filter((b) => Math.abs(mitte(b)[1] - ym) < 60)).zeichne([mlt], { art: 'jetzt' })
      k.mass([G.west ? G.x + 80 : G.x - 80, 0, zo], [fq[0], 0, zo], cm(Math.abs(fq[0] - (G.west ? G.x + 80 : G.x - 80))), { ab: -40, seite: -1 }).mass([kopfX, 0, zo], [kopfX, 0, mz[0][2]], cm(mz[0][2] - zo), { ab: G.west ? 110 : -110 })
      const sg = G.west ? 1 : -1
      k.hin(mz[0], sg * 190, -40, ['2 Nägel 3,1 × 90 seitlich', 'in den Firstständer']).hin([fx, 0, fq[2] + 30], sg * 90, -90, ['Fußholz, 2 Schrauben', 'in die Deckenplatte']).hin([(kopfX + fx) / 2, 0, (mz[0][2] + zo) / 2], sg * 160, -40, 'Dachlatte 30/50', { chip: 'AZ' })
      return k.y1 + 70
    }],
  ])
  return blatt(o, B.h, plan.step, B.tabs)
}

/* ── DA Sparren ── */
/** Sparren liegend mit allen Schnittmaßen */
function sparrenZuschnitt(o, exp, d, sp, y, nr, stueck) {
  const F = flach(d.sued), P = sp.profil.punkte, Q = P.map((p) => F.p([0, ...p])), t0 = Math.min(...Q.map((p) => p[0])), t1 = Math.max(...Q.map((p) => p[0])), o0 = Math.min(...Q.map((p) => p[1])), o1 = Math.max(...Q.map((p) => p[1]))
  const iE = P.reduce((a, p, i) => (p[0] >= -1 && p[1] < P[a][1] && p[0] < 5 ? i : a), P.findIndex((p) => Math.abs(p[0]) < 1)), ecke = P.findIndex((p, i) => i > iE && Math.abs(p[0] - P[iE][0]) < 2), ende = ecke + 1
  const E = Q[iE], K = Q[ecke], N = Q[ende], ob = Q.filter((p) => p[1] > o1 - 2).map((p) => p[0])
  const k = bild(o, exp, { nr, t: 'Sparren zuschneiden', sub: `${stueck} Stück aus Kantholz 8 × 18, Rohlänge 550 cm. Liegend gezeichnet: links Traufe, rechts First.`, y, ansicht: F, f: [t0 - 80, o0 - 40, t1 + 80, o1 + 40], w: 1370, h: 220, x: 115, oben: 90 })
  k.zeichne([sp], { art: 'jetzt' })
  const m = (a, b, t, ab, opt) => k.mass(a, b, t, { ab, roh: true, ...opt })
  m([Math.min(...ob), o1], [Math.max(...ob), o1], `Oberkante ${cm(Math.max(...ob) - Math.min(...ob))}`, 34)
  m([t0, o0], [E[0], o0], cm(E[0] - Math.min(...Q.filter((p) => p[1] < o0 + 2).map((p) => p[0]))), -34, { seite: -1 })
  const f = [E[0] - 200, o0 - 60, N[0] + 200, o1 + 30], k2 = bild(o, exp, { nr, t: 'Sparren zuschneiden', sub: `${stueck} Stück aus Kantholz 8 × 18, Rohlänge 550 cm. Liegend gezeichnet: links Traufe, rechts First.`, y, ansicht: F, f, w: 640, h: 380, x: 150, oben: 330 })
  k2.zeichne([sp], { art: 'jetzt' })
  k2.label([(f[0] + f[2]) / 2, o1 - 30], 'Ausschnitt (Kerve), vergrößert', { roh: true, fett: true })
  k2.mass(K, N, cm(Math.hypot(N[0] - K[0], N[1] - K[1])), { ab: 26, roh: true }).mass(E, K, cm(Math.hypot(K[0] - E[0], K[1] - E[1])), { ab: 26, roh: true }).mass(E, N, cm(Math.hypot(N[0] - E[0], N[1] - E[1])), { ab: -34, seite: -1, roh: true })
  const e = liste(o, 880, k2.y0 + 40, 'So reißt ihr an', [`Beide Enden: ${WINKEL}° schräg zum rechten Winkel, parallel zueinander`, `Unterkante: ${cm(E[0] - Math.min(...Q.filter((p) => p[1] < o0 + 2).map((p) => p[0])))} cm vom Fuß bis zur ersten Ecke der Kerve`, `Kerve: ${cm(Math.hypot(K[0] - E[0], K[1] - E[1]))} cm senkrecht, ${cm(Math.hypot(N[0] - K[0], N[1] - K[1]))} cm waagerecht, rechter Winkel`, ['Einen Sparren als Schablone sägen, einpassen,', 'dann erst alle anderen danach anreißen']])
  return Math.max(k2.y1, e) + 20
}
/** Sparrenfuß im Schnitt und von oben */
function fussBild(o, exp, L, sfs, sp, unter, y, nr, was) {
  const { h } = L, f = sfs.teile.zyl, x = mitte(sp)[0]
  const k = bild(o, exp, { nr, t: `Sparrenfuß auf dem ${was}`, sub: 'Links Schnitt durch die Sparrenmitte, rechts Blick von oben auf die Schraubenköpfe.', y, ansicht: ANSICHT.quer, f: [h.y0 - 690, 2560, h.y0 + 420, 3330], w: 940, h: 620, x: 100 })
  k.zeichne(L.wand.filter((b) => Math.abs(mitte(b)[0] - x) < 2500 && box(b).lo[1] < h.y0 + 170), { schnitt: x }).zeichne(L.vor.filter((b) => b.rolle === 'DBL'), { schnitt: x + 12 }).zeichne(unter, { schnitt: x }).zeichne([sp], { art: 'jetzt', schnitt: x }).zeichne([sfs], { art: 'jetzt' })
  const kz = 3030, ke = Math.max(...sp.profil.punkte.filter((p) => Math.abs(p[1] - kz) < 2).map((p) => p[0])), a = Math.min(...sp.profil.punkte.map((p) => p[0]))
  k.mass([0, h.y0, 2640], [0, a, 2640], `${cm(h.y0 - a)} Überstand`, { ab: 0 }).mass([0, h.y0, kz], [0, ke, kz], `${cm(ke - h.y0)} Auflage`, { ab: -190, seite: -1 })
  k.hin(f[0], -190, -60, ['2 × 8 × 300,', '45° nach unten'], { chip: 'BF' }).hin([0, h.y0, 3000], -120, 100, 'Kerve schlägt außen an').hin([0, h.y0 + 330, 2900], 40, 70, was, { chip: 'AR' })
  const k2 = bild(o, exp, { nr, t: `Sparrenfuß auf dem ${was}`, sub: '', y, ansicht: ANSICHT.oben, f: [x - 90, f[0][1] - 170, x + 90, f[0][1] + 330], w: 260, h: 620, x: 1230 })
  k2.zeichne(unter, { vm: false }).zeichne([sp], { art: 'jetzt' }); for (const q of f) k2.nr(q, '', { r: 9, fill: C.vm })
  k2.mass(f[0], f[1], cm(Math.abs(f[1][0] - f[0][0])), { ab: 44 }).mass([x - 40, f[0][1], 0], f[0][0] < f[1][0] ? f[0] : f[1], '', { ab: 44 })
  k2.mass([x - 40, h.y0, 0], [x - 40, f[0][1], 0], cm(Math.abs(f[0][1] - h.y0)), { ab: 40 }).label([x, h.y0, 0], 'Wandaußenkante', { dx: 60, dy: 6, an: 'start', g: 16 }).schnur([x - 90, h.y0, 0], [x + 90, h.y0, 0], { farbe: C.mass, w: 1.4, strich: '6 5' })
  return k.y1 + 40
}
/** Firstlasche mit Nagelbild */
function firstBild(o, exp, d, fl, fln, sp, y, nr) {
  const z = fln.teile.zyl, x = mitte(fl)[0], F = Math.max(...sp[0].profil.punkte.map((p) => p[1])), lt = Math.max(...fl.profil.punkte.map((p) => p[1])), re = z.filter((q) => q[1] < d.mid).sort((a, b) => b[2] - a[2])
  const k = bild(o, exp, { nr, t: 'Firstlasche und Nagelbild', sub: 'Auf beiden Seiten des Sparrenpaars dieselbe Lasche mit denselben Nägeln.', y, ansicht: ANSICHT.quer, f: [d.mid - 420, F - 470, d.mid + 420, F + 30], w: 1000, h: 600, x: 120 })
  k.zeichne(sp, { art: 'vorher' }).zeichne([fl], { art: 'jetzt', deck: 0.85 }).zeichne([fln], { art: 'jetzt' })
  const y0 = Math.min(...fl.profil.punkte.map((p) => p[0])), y1 = Math.max(...fl.profil.punkte.map((p) => p[0])), ys = [...new Set(re.map((q) => Math.round(q[1])))].sort((a, b) => a - b)
  k.mass([x, y0, F - 460], [x, y1, F - 460], cm(y1 - y0), { ab: 0 }).mass([x, d.mid, lt], [x, d.mid, F], cm(F - lt), { ab: -90 })
  for (let i = 1; i < ys.length; i++) { const a = re.filter((q) => Math.round(q[1]) === ys[i - 1])[0], b = re.filter((q) => Math.round(q[1]) === ys[i])[0]; if (i === 1) k.mass(a, b, cm(Math.hypot(b[1] - a[1], b[2] - a[2])), { ab: 60, g: 17 }) }
  const e = re.filter((q) => Math.round(q[1]) === ys[0]); if (e.length > 1) k.mass(e[1], e[0], cm(e[0][2] - e[1][2]), { ab: 60 })
  k.mass([x, y0, e[0][2]], e[0], cm(e[0][1] - y0), { ab: 0, g: 16 })
  liste(o, 1200, y + 190, 'Je Lasche', [`${z.length} Rillennägel 2,8 × 60 (AP)`, `je Sparren 2 Reihen mit ${re.length / 2} Stück`, ['oben 5 mm Luft, damit sie den', 'Dachplatten nicht im Weg ist'], ['Lasche: OSB 22 mm (AU),', '60 cm breit, 20 cm hoch']])
  return k.y1 + 30
}
function achsen(teile, mid) {
  const xs = []; for (const q of nachX(teile.filter((b) => b.rolle === 'SP'))) if (!xs.length || q.m[0] - xs[xs.length - 1] > 60) xs.push(q.m[0])
  return xs.map((x) => { const f = (r) => nahe(teile.filter((b) => b.rolle === r), 0, x, 90); const s = (l) => l.sort((a, b) => mitte(a)[1] - mitte(b)[1]); return { x, sp: s(f('SP')), sfs: s(f('SFS')), gos: s(f('GOS')), fl: f('FL'), fln: f('FLN') } })
}

function giebelsparrenBlatt(plan, exp) {
  const L = lageplan(plan, exp), { h, d, teile, v } = L, o = [], A = achsen(teile, d.mid)
  if (A.length !== 2 || A.some((a) => a.sp.length !== 2)) return null
  const w = A[0], rb = nahe(v('RB'), 0, h.x0 + 80, 90), gor = nahe(v('GOR'), 0, h.x0 + 80, 90), st = nahe(v('GST'), 0, h.x0 + 80, 90), g = w.gos[0].teile.zyl, P = w.sp[0].profil.punkte
  const first = Math.max(...P.map((p) => p[1])), zo = Math.max(...v('DBL')[0].profil.punkte.map((p) => p[1])), fu = P.reduce((a, q) => (q[0] < a[0] - 1 || (Math.abs(q[0] - a[0]) < 1 && q[1] > a[1]) ? q : a))
  const B = stapel(o, [
    ['Ansicht', (y, nr) => {
      const k = bild(o, exp, { nr, t: 'Giebelsparren: Lage und Höhe', sub: 'Giebel West vom Dachraum aus gesehen. Erst Süd (1), dann Nord (2). Giebel Ost genauso.', y, ansicht: ANSICHT.quer, f: [h.y0 - 720, 2560, h.y1 + 720, first + 60], w: 1380, h: 660, x: 110 })
      k.zeichne(nahe(L.wand, 0, h.x0 + 80, 100)).zeichne([...rb, ...nahe(v('DBL'), 0, h.x0 + 100, 900), ...st, ...gor]).zeichne(w.sp, { art: 'jetzt' }).zeichne(nahe(w.fl, 0, w.x + 50, 12), { art: 'jetzt', farbe: '#c98a3a' })
      k.nr([0, d.mid - 2400, first - 2400 * d.s / d.c - 100], 1, { r: 18, fill: '#c4632a' }).nr([0, d.mid + 2400, first - 2400 * d.s / d.c - 100], 2, { r: 18 })
      k.mass([0, d.mid, zo], [0, d.mid, first], `${cm(first - zo)} ab Deckenplatte`, { ab: -60 }).mass([0, fu[0], fu[1]], [0, h.y0, fu[1]], cm(h.y0 - fu[0]), { ab: 60 }).mass([0, h.y0, 2580], [0, h.y1, 2580], cm(h.y1 - h.y0), { ab: 0 })
      k.hin([0, d.mid, first - 6], 200, -20, 'Spitze genau in der Hausmitte').hin([0, h.y0 + 900, first - (d.mid - h.y0 - 900) * d.s / d.c - 100], -90, -130, 'Sparren 8 × 18', { chip: 'BE' }).label([0, h.y0 + 2500, zo + 120], `Dachneigung ${WINKEL}°`, { fett: true })
      return k.y1 + 20
    }],
    ['Zuschnitt', (y, nr) => sparrenZuschnitt(o, exp, d, w.sp[0], y, nr, 4)],
    ['Fuß', (y, nr) => fussBild(o, exp, L, w.sfs[0], w.sp[0], rb, y, nr, 'Randbalken')],
    ['Schräge', (y, nr) => {
      const F = flach(d.sued), t = g.map((q) => d.sued.T(q)[0]), k = bild(o, exp, { nr, t: 'Sparren auf das schräge Holz schrauben', sub: `${g.length} Vollgewindeschrauben 8 × 240 (BL) je Sparren, mittig und rechtwinklig von oben. Dachneigung liegend gezeichnet.`, y, ansicht: F, f: [-40, -430, d.L + 60, 30], w: 1380, h: 300, x: 110, oben: 90 })
      k.zeichne([...rb, ...st, ...gor], { schnitt: w.x }).zeichne([w.sp[0]], { art: 'jetzt', schnitt: w.x }).zeichne([w.gos[0]], { art: 'jetzt' })
      const m = [0, ...t]; for (let i = 1; i < m.length; i++) k.mass([m[i - 1], 0], [m[i], 0], cm(m[i] - m[i - 1]), { ab: 34, roh: true, g: 17 })
      k.label([20, -300], 'Traufe', { roh: true, an: 'start' }).label([d.L - 20, -330], 'First', { roh: true, an: 'end' })
      text(o, 110, k.y1 + 40, `Maßband am unteren Ende der Sparrenoberkante anlegen: ${t.map((q) => cm(q)).join(' · ')}`, { farbe: C.mass, fett: true })
      return k.y1 + 60
    }],
    ['First', (y, nr) => firstBild(o, exp, d, w.fl[1], w.fln[1], w.sp, y, nr)],
  ])
  return blatt(o, B.h, plan.step, B.tabs)
}

function sparrenBlatt(plan, exp) {
  const L = lageplan(plan, exp), { h, d, teile, v } = L, o = [], A = achsen(teile, d.mid)
  if (A.length < 6 || A.some((a) => a.sp.length !== 2)) return null
  const n = A.length, a = A[0], strebe = exp.bauteile.find((b) => b.id === 'GO-MLT01'), first = d.first, zo = Math.max(...v('DBL')[0].profil.punkte.map((p) => p[1]))
  const frei = strebe ? Math.min(...strebe.teile.zyl.map((q) => q[0])) - 100 : h.x1 - 200, kipp = A.filter((q) => q.x + first - zo - 40 < frei).length
  const B = stapel(o, [
    ['Plan', (y, nr) => {
      const k = bild(o, exp, { nr, t: `${n} Sparrenpaare: Achsen und Reihenfolge (von oben)`, sub: 'Jedes Paar steht genau über einem Deckenbalken. Start am Giebel West.', y, ansicht: ANSICHT.oben, f: [h.x0 - 60, h.y0 - 720, h.x1 + 60, h.y1 + 720], w: 1240, h: 900, x: 130 })
      k.zeichne([...v('RB'), ...v('DB'), ...v('DBL')], { art: 'leise', vm: false }).zeichne(v('SP')); A.forEach((q, i) => k.zeichne(q.sp, { art: 'jetzt', farbe: i < kipp ? null : '#c98a3a' }))
      A.forEach((q, i) => k.nr([q.x, d.mid - 500, 0], i + 1, { r: 15, fill: i ? (i < kipp ? undefined : '#7a4a12') : '#c4632a' }))
      k.schnur([h.x0, d.mid, 0], [h.x1, d.mid, 0]).label([h.x1, d.mid, 0], 'Schnur', { dx: 40, an: 'start', farbe: '#1d5fa8', fett: true })
      k.label([h.x0, d.mid, 0], 'Giebel West', { dx: -30, dreh: -90 }).label([h.x1, d.mid - 1800, 0], 'Giebel Ost', { dx: 30, dreh: 90 })
      const ax = [h.x0, ...A.map((q) => q.x)]; for (let i = 1; i < 5; i++) k.mass([ax[i - 1], h.y0 - 640, 0], [ax[i], h.y0 - 640, 0], cm2(ax[i] - ax[i - 1]), { ab: -30, seite: -1, g: 17 })
      A.forEach((q) => k.label([q.x, h.y0 - 640, 0], cm2(q.x - h.x0), { dy: 104, g: 17, dreh: -90, farbe: C.mass, fett: true }))
      text(o, 130, k.y1 + 176, 'Untere Zeile: Zahl am Maßband in cm, Nullpunkt Außenkante Giebel West.', { farbe: C.mass })
      legende(o, 130, k.y1 + 212, [HOLZ(`Paar 1 bis ${kipp}: liegend bauen, hochkippen`), ['#c98a3a', C.jetztRand, `Paar ${kipp + 1} bis ${n}: Sparren einzeln stellen`], VORHER])
      nord(o, k.x1 + 60, k.y0 + 30)
      return k.y1 + 224
    }],
    ['Paar bauen', (y, nr) => {
      const P = a.sp[0].profil.punkte, u0 = Math.min(...P.map((p) => p[0])), k = bild(o, exp, { nr, t: 'Ein Paar liegend auf den Deckenplatten bauen', sub: 'So liegt es vor euch. Erst ausmessen, dann nageln: Nur mit diesem Kontrollmaß passen beide Kerven auf den Balken.', y, ansicht: ANSICHT.quer, f: [u0 - 60, 2560, 2 * d.mid - u0 + 60, first + 60], w: 1380, h: 560, x: 110 })
      k.zeichne(a.sp, { art: 'jetzt' }).zeichne([a.fl[1]], { art: 'jetzt', farbe: '#c98a3a' }).zeichne([a.fln[1]], { art: 'jetzt' })
      k.mass([0, h.y0, 2990], [0, h.y1, 2990], `Kontrollmaß ${cm(h.y1 - h.y0)}: Ecke Kerve bis Ecke Kerve`, { ab: -60, seite: 1 })
      k.hin([0, d.mid, first - 10], 170, -20, 'Spitzen stumpf aneinander').hin([0, d.mid - 200, first - 260], -210, 60, ['je eine Firstlasche', 'unten und oben'], { chip: 'AU' }).hin([0, d.mid + 1800, first - 1800 * d.s / d.c - 90], 110, -70, 'Sparren', { chip: 'BE' })
      return k.y1 + 20
    }],
    ['First', (y, nr) => firstBild(o, exp, d, a.fl[1], a.fln[1], a.sp, y, nr)],
    ['Fuß', (y, nr) => fussBild(o, exp, L, a.sfs[0], a.sp[0], nahe(v('DB'), 0, a.x, 60), y, nr, 'Deckenbalken')],
    ['Zuschnitt', (y, nr) => sparrenZuschnitt(o, exp, d, a.sp[0], y, nr, 2 * n)],
  ])
  return blatt(o, B.h, plan.step, B.tabs)
}

function montagelattenBlatt(plan, exp) {
  const { h, d, r, v } = lageplan(plan, exp), o = [], l = r('MLT').sort((a, b) => mitte(a)[1] - mitte(b)[1] || mitte(a)[0] - mitte(b)[0])
  if (l.length !== 4) return null
  const S = d.sued, b0 = nachX(S.von(l))[0].b, z = b0.teile.zyl, x = z[1][0]
  const B = stapel(o, [
    ['Plan', (y, nr) => {
      const k = bild(o, exp, { nr, t: '4 Montagelatten unter den Sparren (von oben)', sub: 'Die Latten sitzen auf der Innenseite. Von oben sieht man sie nur zwischen den Sparren.', y, ansicht: ANSICHT.oben, f: [h.x0 - 60, h.y0 - 720, h.x1 + 60, h.y1 + 720], w: 1100, h: 860, x: 110 })
      k.zeichne([...v('RB'), ...v('DB')], { art: 'leise', vm: false }).zeichne(l, { art: 'jetzt', vm: false }).zeichne(v('SP'), { deck: 0.55 })
      l.forEach((b, i) => { const m = mitte(b); k.nr(m, i + 1, { r: 17, fill: i ? undefined : '#c4632a' }); for (const q of b.teile.zyl) k.nr(q, '', { r: 5, fill: C.vm }) })
      k.schnur([h.x0, d.mid, 0], [h.x1, d.mid, 0]).label([(h.x0 + h.x1) / 2, d.mid, 0], 'First: Spitzen an der Schnur', { dy: -18, farbe: '#1d5fa8', fett: true })
      k.label([h.x0, d.mid, 0], 'Giebel West', { dx: -28, dreh: -90 }).label([h.x1, d.mid, 0], 'Giebel Ost', { dx: 28, dreh: 90 })
      tabelle(o, k.x1 + 70, k.y0 + 10, 'Wo beginnen, wo enden?', [['Latte', 70], ['unten an', 130], ['oben an', 130]], l.map((b, i) => { const q = [...b.teile.zyl].sort((p, w) => p[2] - w[2]), n = (g) => `Paar ${Math.round((g[0] - d.xs[1]) / 625) + 1}`; return [String(i + 1), n(q[0]), n(q[q.length - 1])] }))
      liste(o, k.x1 + 70, k.y0 + 260, 'Reihenfolge', ['Spitzen an die Schnur schieben', ['Abstand zum Nachbarn messen:', '62,5 cm'], 'dann erst den Nagel setzen', ['1 Nagel 3,1 × 90 je Sparren,', `${z.length} je Latte`]])
      return k.y1 + 10
    }],
    ['Nagel', (y, nr) => {
      const m = z[1], k = bild(o, exp, { nr, t: 'Latte von unten an den Sparren nageln', sub: 'Schnitt durch die Sparrenmitte. Ihr steht auf den Deckenplatten und nagelt schräg nach oben.', y, ansicht: ANSICHT.quer, f: [m[1] - 330, m[2] - 130, m[1] + 330, m[2] + 330], w: 860, h: 600, x: 300 })
      k.zeichne(nahe(v('SP'), 0, x, 50), { schnitt: x }).zeichne([b0], { art: 'jetzt', schnitt: x, vm: false }).zeichne([{ ...b0, teile: { zyl: [m] } }], { art: 'jetzt' })
      k.hin(m, 260, 10, ['Nagel 3,1 × 90', 'von unten, mittig']).hin([0, m[1] - 60, m[2] + 170], -160, -60, 'Sparren', { chip: 'BE' }).hin([0, m[1] + 5, m[2] + 16], 50, 120, ['Dachlatte 30/50, flach', 'an der Unterkante'], { chip: 'AZ' })
      return k.y1 + 20
    }],
  ])
  return blatt(o, B.h, plan.step, B.tabs)
}

export const BLATT2 = {
  'DE.02': randbalken, 'GW.01': staenderBlatt, 'GO.01': staenderBlatt, 'GW.02': oberraehmBlatt, 'GO.02': oberraehmBlatt,
  'DA.01': giebelsparrenBlatt, 'DA.02': sparrenBlatt, 'DA.03': montagelattenBlatt, ...BLATT3,
}
