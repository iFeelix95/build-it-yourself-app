/**
 * Zeichnungen der Dachhaut (DH.01 bis DH.14) im Reiter „Maße“. Beide Dachseiten aus denselben Funktionen: Blick immer von
 * außen auf das Dach, Traufe unten. Aufbau wie dachPlaene2.js: Verlegeplan mit Start, dann die Verbindung in groß mit Maßen.
 */
import { cm } from './stepPlan.js'
import { cm2, blatt, legende, linie, nord, text } from './zeichnen.js'
import { C } from './roofPlan.js'
import { ANSICHT, aufDach, bild, flach, liste, stapel, stirn, tabelle } from './bauBild.js'
import { mitte, nachX, quaderMitte } from './regieHilfe.js'
import { lageplan } from './dachPlaene2.js'

const START = '#c4632a', BLAU = ['#4a78a8', '#1d3f63'], ZWEI = '#c98a3a'
const nahe = (l, i, w, tol) => l.filter((b) => Math.abs(mitte(b)[i] - w) < tol)
const umX = (l, x, tol = 0) => l.filter((b) => (b.profil ? b.profil.von - tol <= x && b.profil.bis + tol >= x : true))
const zahl = (n) => n.toLocaleString('de-DE')
const blattAus = (o, plan, bilder) => { const B = stapel(o, bilder); return blatt(o, B.h, plan.step, B.tabs) }
/** Traufe einer Seite im Schnitt durch die Sparrenmitte x: Wand, Balken, Sparren und alles, was darauf schon liegt */
function traufe(k, L, S, x, rollen = []) {
  const v = L.vor.filter((b) => b.profil || b.lage || b.familie)
  k.zeichne(L.wand.filter((b) => Math.abs(mitte(b)[1] - S.Y(L.h.y0)) < 260 && !/Verbindung/.test(b.bauteilart)), { schnitt: x + 6 })
  k.zeichne(v.filter((b) => ['DB', 'RB', 'SP', 'DBL', 'HFT', 'STB', 'UDP', 'KL', 'TB', 'TL', ...rollen].includes(b.rolle)), { schnitt: x })
  return k
}
/** Ausschnitt um die Traufe Süd (mm: y, z) */
const TRAUFE = (h) => [h.y0 - 860, 2590, h.y0 + 330, 3330]

/* ── DH.01 Traufstreifen und Lüftungsgitter ── */
function traufstreifen(plan, exp) {
  const L = lageplan(plan, exp), { h, d, r, v } = L, S = d.sued, o = [], a = nachX(S.von(r('HFT'))), s = nachX(S.von(r('HFS'))), g = S.von(r('LGT'))[0]
  if (!a.length || !g || a.length !== s.length) return null
  const p = a[0].b.profil.punkte, zu = Math.min(...p.map((q) => q[1])), zo = Math.max(...p.map((q) => q[1])), q = g.teile.quader, z = s[0].b.teile.zyl, x = d.xs[2], sp = S.von(v('SP')), db = [...v('DB'), ...v('RB')]
  return blattAus(o, plan, [
    ['Ansicht', (y, nr) => {
      const k = bild(o, exp, { nr, t: 'Traufe Süd: Streifen und Gitter', sub: 'Von außen gesehen. Unten der Holzfaserstreifen, darüber in jedem Feld ein Gitter. Traufe Nord genauso.', y, ansicht: ANSICHT.sued, f: [h.x0 - 120, zu - 60, h.x1 + 120, zu + 480], w: 1420, h: 200, x: 90, oben: 90 })
      k.zeichne(db, { art: 'leise', vm: false }).zeichne(sp).zeichne([g], { art: 'jetzt' }); a.forEach((t, i) => k.zeichne([t.b], { art: 'jetzt', farbe: i % 2 ? '#d9bb84' : '#c9a25c' }))
      a.forEach((t, i) => { k.nr([t.m[0], 0, (zu + zo) / 2], i + 1, { fill: i ? undefined : START }).mass([t.b.profil.von, 0, zu], [t.b.profil.bis, 0, zu], cm(t.b.laenge), { ab: -40, seite: -1 }) })
      k.pfeil([h.x0 - 60, 0, zu + 640], [h.x0 + 1500, 0, zu + 640]).label([h.x0 + 1600, 0, zu + 640], 'hier anfangen', { an: 'start', farbe: START, fett: true })
      legende(o, 90, k.y1 + 110, [['#c9a25c', C.jetztRand, 'Holzfaserstreifen (K)'], [...BLAU, 'Lüftungsgitter (BR)'], [C.vorher, C.vorherRand, 'Sparren und Balkenköpfe']])
      return k.y1 + 120
    }],
    ['Feld', (y, nr) => {
      const x0 = d.xs[1] - 60, x1 = d.xs[3] + 60, k = bild(o, exp, { nr, t: 'Ein Feld zwischen zwei Sparren', sub: 'Von außen gesehen. Schrauben sitzen genau vor den Balkenköpfen.', y, ansicht: ANSICHT.sued, f: [x0, zu - 40, x1, zu + 460], w: 1050, h: 480, x: 140 })
      k.zeichne(db, { art: 'leise', vm: false }).zeichne(sp).zeichne([g], { art: 'jetzt', deck: 0.55 }).zeichne([a[0].b], { art: 'jetzt', deck: 0.85 }).zeichne([s[0].b], { art: 'jetzt' })
      k.mass([q[1][0], 0, zo + 100], [q[1][0] + q[1][12], 0, zo + 100], `Gitterbreite ${cm(q[1][12])}`, { ab: 0 }).mass([q[2][0] + q[2][12], 0, zo], [q[2][0] + q[2][12], 0, zo + q[2][14]], cm(q[2][14]), { ab: -80 }).mass([x1 - 60, 0, zu], [x1 - 60, 0, zo], cm(zo - zu), { ab: -80 })
      k.mass(z[2], z[3], cm2(z[3][0] - z[2][0]), { ab: -76, seite: -1 }).mass([x0 + 60, 0, zu], [x0 + 60, 0, z[1][2]], cm(z[1][2] - zu), { ab: 90 })
      liste(o, k.x1 + 140, k.y0 + 20, 'Merken', [['1 Schraube je Balkenkopf:', 'Tellerkopf 6 × 120 (BI)'], ['Streifen stumpf und', 'dicht stoßen'], ['Gitter unten am Streifen,', 'seitlich an den Sparren', 'anklammern']])
      return k.y1 + 50
    }],
    ['Schnitt', (y, nr) => {
      const k = traufe(bild(o, exp, { nr, t: 'Schnitt durch die Traufe', sub: 'Unten dicht gegen Wind, oben offen für Luft. Der Sparren ist durchsichtig gezeichnet.', y, ansicht: ANSICHT.quer, f: [h.y0 - 420, 2560, h.y0 + 420, 3280], w: 900, h: 700, x: 330 }), L, S, x)
      k.zeichne([a[0].b], { art: 'jetzt', schnitt: x }).zeichne([{ ...g, teile: { quader: [q[2]] } }], { art: 'jetzt' }).zeichne([{ ...s[0].b, teile: { zyl: [z[2]] } }], { art: 'jetzt' })
      k.mass([0, -60, zu], [0, 0, zu], cm(60), { ab: -40, seite: -1 }).mass([0, -60, zu], [0, -60, zo], cm(zo - zu), { ab: 60 })
      k.hin([0, -61, zo + 60], -180, -10, ['Lüftungsgitter', '(steht im Feld)'], { chip: 'BR' }).hin([0, -30, zu + 40], -240, 60, 'Holzfaser 6 cm', { chip: 'K' }).hin([0, 45, z[2][2]], 330, 60, ['6 × 120, waagerecht', 'mittig in den Balkenkopf'], { chip: 'BI' })
      return k.y1 + 20
    }],
  ])
}

/* ── DH.02 Stirnbrett ── */
function stirnbrett(plan, exp) {
  const L = lageplan(plan, exp), { h, d, r, v } = L, S = d.sued, o = [], b = nachX(S.von(r('STB'))), s = nachX(S.von(r('SBS'))), sp = S.von(v('SP'))
  if (b.length !== 3 || s.length !== 3) return null
  const p = b[0].b.profil.punkte, zu = Math.min(...p.map((q) => q[1])), zo = Math.max(...p.map((q) => q[1])), ya = Math.min(...p.map((q) => q[0])), z = s[0].b.teile.zyl, ue = d.xs[0] - 40 - b[0].b.profil.von, st = b[0].b.profil.bis
  return blattAus(o, plan, [
    ['Ansicht', (y, nr) => {
      const k = bild(o, exp, { nr, t: 'Traufe Süd: 3 Bretter', sub: 'Von außen gesehen. Jeder Stoß liegt auf der Mitte eines Sparrens. Traufe Nord mit denselben Längen.', y, ansicht: ANSICHT.sued, f: [h.x0 - 320, zu - 40, h.x1 + 320, zo + 60], w: 1420, h: 160, x: 90, oben: 80 })
      k.zeichne(sp); b.forEach((t, i) => k.zeichne([t.b], { art: 'jetzt', farbe: i % 2 ? ZWEI : null }))
      for (const x of d.xs) linie(o, k.p([x, 0, zo + 30]), k.p([x, 0, zu - 20]), { farbe: '#7a6a58', w: 1, strich: '7 5' })
      b.forEach((t, i) => k.nr([t.m[0], 0, (zu + zo) / 2], i + 1, { fill: i ? undefined : START }).mass([t.b.profil.von, 0, zu], [t.b.profil.bis, 0, zu], cm2(t.b.laenge), { ab: -40, seite: -1 }))
      k.mass([b[0].b.profil.von, 0, zo], [d.xs[0] - 40, 0, zo], cm(ue), { ab: 26 }).mass([b[2].b.profil.bis, 0, zo], [d.xs[19] + 40, 0, zo], cm(ue), { ab: 26 })
      text(o, 90, k.y1 + 110, `Gestrichelt = Sparrenmitten. An beiden Giebeln steht das Brett ${cm(ue)} cm über den letzten Sparren hinaus, dort sitzt später das Ortgangbrett.`)
      return k.y1 + 120
    }],
    ['Schnitt', (y, nr) => {
      const x = d.xs[1], k = traufe(bild(o, exp, { nr, t: 'Höhe und Schrauben am Sparren', sub: 'Schnitt durch die Sparrenmitte. Das Brett steht höher als der Sparren, denn so dick ist später die Dachplatte.', y, ansicht: ANSICHT.quer, f: [-800, 2560, -240, 3060], w: 800, h: 680, x: 330 }), L, S, x)
      const q = z.filter((c) => Math.abs(c[0] - x) < 30 || Math.abs(c[0] - d.xs[0]) < 30).slice(0, 2)
      k.zeichne([b[0].b], { art: 'jetzt', schnitt: x }).zeichne([{ ...s[0].b, teile: { zyl: q } }], { art: 'jetzt' })
      k.mass([0, ya, zu], [0, ya, zo], cm(zo - zu), { ab: 150 }).mass([0, ya + 24, d.fuss[1]], [0, ya + 24, zo], cm(zo - d.fuss[1]), { ab: -130 }).mass([0, ya, q[0][2]], [0, ya, d.fuss[1]], cm(d.fuss[1] - q[0][2]), { ab: 46 }).mass([0, ya, q[1][2]], [0, ya, q[0][2]], cm(q[0][2] - q[1][2]), { ab: 46 })
      k.hin([0, q[0][1] + 60, q[0][2]], 330, -20, '2 × 5 × 80 je Sparren', { chip: 'BK' }).hin([0, ya + 12, zu + 20], -110, 70, 'Brett 24 × 200', { chip: 'AX' }).hin([0, ya + 24, zo], 230, -70, 'Schnur auf dieser Höhe')
      return k.y1 + 20
    }],
    ['Stoß', (y, nr) => {
      const k = bild(o, exp, { nr, t: 'Stoß auf der Sparrenmitte', sub: 'Von außen gesehen. Jedes Brettende bekommt zwei eigene Schrauben. Vorbohren!', y, ansicht: ANSICHT.sued, f: [st - 230, zu - 60, st + 230, zo + 60], w: 900, h: 600, x: 300 })
      k.zeichne(sp).zeichne([b[0].b], { art: 'jetzt', deck: 0.8 }).zeichne([b[1].b], { art: 'jetzt', farbe: ZWEI, deck: 0.8 }).zeichne([s[0].b, s[1].b], { art: 'jetzt' })
      const l = [...s[0].b.teile.zyl, ...s[1].b.teile.zyl].filter((c) => Math.abs(c[0] - st) < 60).sort((c, e) => c[0] - e[0]), li = l[0], re = l[l.length - 1]
      k.mass([li[0], 0, zo], [st, 0, zo], cm(st - li[0]), { ab: 36 }).mass([st, 0, zo], [re[0], 0, zo], cm(re[0] - st), { ab: 36 })
      for (const c of [st - 40, st + 40]) { linie(o, k.p([c, 0, zu]), k.p([c, 0, zo]), { farbe: '#7a6a58', w: 1.2, strich: '7 5' }) }
      k.label([st - 160, 0, zu + 100], 'Brett 1', { fett: true }).label([st + 160, 0, zu + 100], 'Brett 2', { fett: true }).hin([st + 34, 0, zu + 12], 150, 60, 'gestrichelt: Sparren 8 cm breit')
      return k.y1 + 30
    }],
  ])
}

/* ── DH.03 Windrispenbänder ── */
function windrispen(plan, exp) {
  const L = lageplan(plan, exp), { h, d, r, v } = L, S = d.sued, o = [], w = nachX(S.von(r('WRB'))), n = nachX(d.nord.von(r('WRB'))), mlt = exp.bauteile.filter((b) => b.rolle === 'MLT')
  if (w.length !== 2 || n.length !== 2) return null
  const b = w[0].b, z = b.teile.zyl
  return blattAus(o, plan, [
    ['Plan', (y, nr) => {
      const k = bild(o, exp, { nr, t: '4 Bänder auf den Sparren (von oben)', sub: 'Je Dachseite ein Band vom Giebel West und eins vom Giebel Ost.', y, ansicht: ANSICHT.oben, f: [h.x0 - 60, h.y0 - 720, h.x1 + 60, h.y1 + 720], w: 1080, h: 860, x: 110 })
      k.zeichne(v('SP')).zeichne([...w, ...n].map((q) => q.b), { art: 'jetzt', vm: false, rand: 3 })
      ;[...w, ...n].forEach((q, i) => k.nr([q.m[0], q.m[1], 0], i + 1, { r: 17, fill: i ? undefined : START }))
      const u = (q) => { const t = q.teile.zyl.map((c) => S.T(c)[0]); return [Math.min(...t), Math.max(...t)] }, xs = z.map((c) => c[0]), t = u(b)
      k.mass([d.xs[0], h.y0 - 600, 0], [Math.max(...xs), h.y0 - 600, 0], cm(Math.max(...xs) - Math.min(...xs)), { ab: -50, seite: -1 })
      k.label([h.x0, d.mid, 0], 'Giebel West', { dx: -28, dreh: -90 }).label([h.x1, d.mid, 0], 'Giebel Ost', { dx: 28, dreh: 90 })
      const e = liste(o, k.x1 + 80, k.y0 + 20, 'So läuft jedes Band', [['unten: Giebelsparren,', `${cm(t[0])} cm vom Sparrenfuß`], [`oben: ${cm(d.L - t[1])} cm unter dem First`, `auf Sparren ${d.xs.findIndex((c) => Math.abs(c - Math.max(...xs)) < 20) + 1}, gezählt vom Giebel`], 'mit dem Bandspanner straff', [`${z.length} Kammnägel 4 × 40 je Band,`, '2 auf jedem Sparren']])
      liste(o, k.x1 + 80, e + 30, 'Erst danach abnehmen', [`${mlt.filter((m) => /^DA/.test(m.schritt)).length} Montagelatten innen`, `${mlt.filter((m) => /^G/.test(m.schritt)).length} Streben an den Giebeln`], { haken: true })
      return k.y1 + 70
    }],
    ['Nägel', (y, nr) => {
      const c = z[2], e = z[3], t = S.T(c)[0], k = bild(o, exp, { nr, t: 'Band auf dem Sparren', sub: 'Rechtwinklig auf das Dach gesehen. Zwei Nägel nebeneinander in der Mitte des Sparrens.', y, ansicht: aufDach(S), f: [c[0] - 160, t - 120, c[0] + 160, t + 120], w: 800, h: 560, x: 330 })
      k.zeichne(nahe(S.von(v('SP')), 0, d.xs[1], 50)).zeichne([b], { art: 'jetzt' })
      const m = d.xs[1]; k.schnur(S.P(m, t - 120), S.P(m, t + 120), { farbe: C.linie, w: 1.4, strich: '14 5 3 5' })
      k.mass(S.P(m - 40, t - 100), S.P(m + 40, t - 100), cm(80), { ab: 0 }).mass(c, e, cm(Math.hypot(S.T(c)[0] - S.T(e)[0], c[0] - e[0])), { ab: 60 })
      k.hin(c, 190, 60, ['Kammnagel 4 × 40', 'durch die Löcher im Band'], { chip: 'BB' }).label(S.P(m, t + 100), 'Sparren', {})
      return k.y1 + 20
    }],
  ])
}

/* ── DH.04/05 Unterdeckplatten ── */
function unterdeck(plan, exp) {
  const L = lageplan(plan, exp), { h, d, teile, r, v } = L, S = mitte(teile[0])[1] > d.mid ? d.nord : d.sued, o = [], A = aufDach(S), F = flach(S), sp = S.von(v('SP'))
  const pl = r('UDP').map((b) => { const t = b.profil.punkte.map((p) => S.T([0, ...p])[0]); return { b, x0: b.profil.von, x1: b.profil.bis, t0: Math.min(...t), t1: Math.max(...t), l: b.profil.bis - b.profil.von } }).sort((a, b) => a.t0 - b.t0 || a.x0 - b.x0)
  const R = []; for (const p of pl) { const q = R[R.length - 1]; if (q && Math.abs(q[0].t0 - p.t0) < 40) q.push(p); else R.push([p]) }
  if (R.length < 4) return null
  const voll = Math.max(...pl.map((p) => p.l)), letzte = R[R.length - 1], farbe = (p) => (R.indexOf(letzte) === R.findIndex((q) => q.includes(p)) ? '#a9b98a' : p.l < voll - 5 ? '#b9772a' : R.findIndex((q) => q.includes(p)) % 2 ? '#e8c88c' : '#d9b36a')
  const p1 = R[0].find((p) => p.x0 === Math.min(...R[0].map((q) => q.x0))), kl = r('UDK').find((b) => { const m = mitte(b), t = S.T(m)[0]; return m[0] > p1.x0 && m[0] < p1.x1 && t > p1.t0 && t < p1.t1 }), kq = kl ? kl.teile.quader.map(quaderMitte) : []
  const fk = Math.max(...letzte.map((p) => p.t1)), x = d.xs[2], start = S.nord ? 'Start unten rechts: Giebel West' : 'Start unten links: Giebel West'
  return blattAus(o, plan, [
    ['Verlegeplan', (y, nr) => {
      const k = bild(o, exp, { nr, t: `Verlegeplan Dachseite ${S.name}`, sub: `Von außen auf das Dach gesehen, Traufe unten. ${pl.length} Platten in ${R.length} Reihen, der Reihe nach.`, y, ansicht: A, f: S.nord ? [-h.x1 - 40, -60, -h.x0 + 40, d.L + 60] : [h.x0 - 40, -60, h.x1 + 40, d.L + 60], w: 1330, h: 760, x: 150 })
      k.zeichne(sp); for (const p of pl) k.zeichne([p.b], { art: 'jetzt', farbe: farbe(p), deck: 0.94 })
      for (const q of d.xs) linie(o, k.p(S.P(q, 0)), k.p(S.P(q, d.L)), { farbe: '#8a7a68', w: 0.9, strich: '7 6' })
      pl.forEach((p, i) => k.nr(S.P((p.x0 + p.x1) / 2, (p.t0 + p.t1) / 2), i + 1, { r: 14, fill: i ? undefined : START }))
      R.forEach((q, i) => k.label(S.P(S.nord ? h.x1 : h.x0, (q[0].t0 + q[0].t1) / 2), `Reihe ${i + 1}`, { dx: -14, an: 'end', g: 17 }))
      k.label(S.P(h.x0, 0), start, { an: S.nord ? 'end' : 'start', dy: 40, farbe: START, fett: true, g: 20 }).label(S.P((h.x0 + h.x1) / 2, d.L), 'First', { dy: -26 })
      k.pfeil(S.P(h.x0 + 3300, -290), S.P(h.x0 + 4600, -290))
      const n = (f) => pl.filter(f).length, halb = pl.find((p) => p.l < voll - 5 && !letzte.includes(p))
      legende(o, 150, k.y1 + 84, [['#d9b36a', C.jetztRand, `ganze Platte ${cm(voll)} (${n((p) => p.l > voll - 5 && !letzte.includes(p))})`], ['#b9772a', C.jetztRand, `Zuschnitt ${halb ? cm(halb.l) : ''} (${n((p) => p.l < voll - 5 && !letzte.includes(p))})`], ['#a9b98a', C.jetztRand, `letzte Reihe, ${cm(letzte[0].t1 - letzte[0].t0)} breit (${letzte.length})`]])
      return k.y1 + 100
    }],
    ['Klammern', (y, nr) => {
      const k = bild(o, exp, { nr, t: 'Platte 1: Lage und Klammern', sub: 'Eine Breitrückenklammer 50 mm (BH) je Sparren. Sie hält nur, bis die Konterlatten verschraubt sind.', y, ansicht: A, f: S.nord ? [-p1.x1 - 60, -70, -p1.x0 + 90, 690] : [p1.x0 - 90, -70, p1.x1 + 60, 690], w: 1060, h: 480, x: 150 })
      k.zeichne(sp).zeichne([p1.b], { art: 'jetzt', deck: 0.8 })
      for (const q of kq) k.nr(q, '', { r: 6, fill: C.vm })
      const q = [...kq].sort((a, b) => a[0] - b[0]), t = S.T(q[0])[0]
      const ko = p1.t1 - 11; k.mass(S.P(p1.x1, t), S.P(p1.x1, ko), cm(ko - t), { ab: S.nord ? 60 : -60 }).mass(S.P(p1.x0, p1.t0), S.P(p1.x0, ko), cm(ko - p1.t0), { ab: S.nord ? -70 : 70 })
      for (let i = 1; i < q.length; i++) k.mass(S.P(q[i - 1][0], p1.t0), S.P(q[i][0], p1.t0), cm2(q[i][0] - q[i - 1][0]), { ab: -36, seite: -1, g: 17 })
      k.mass(S.P(d.xs[0] - 40, ko), S.P(p1.x0, ko), cm(p1.x0 - d.xs[0] + 40), { ab: 40 })
      liste(o, 1385, k.y0 + 10, 'Prüfen', [['unten bündig', 'mit dem Sparren'], ['am Giebel 1 cm', 'Sparren frei'], ['Feder zeigt', 'zum First']], { haken: true })
      return k.y1 + 50
    }],
    ['Fuge', (y, nr) => {
      const q1 = R[1].find((q) => q.x0 < x && q.x1 > x), q0 = R[0].find((q) => q.x0 < x && q.x1 > x), t = q1.t0 + 5, k = bild(o, exp, { nr, t: 'Lange Fuge: Nut auf Feder', sub: 'Dachneigung liegend gezeichnet: links Traufe, rechts First.', y, ansicht: F, f: [t - 90, -60, t + 90, 40], w: 1000, h: 440, x: 240 })
      k.zeichne(sp, { schnitt: x }).zeichne([q0.b], { art: 'jetzt', schnitt: x }).zeichne([q1.b], { art: 'jetzt', farbe: '#e8c88c', schnitt: x })
      k.label([t - 60, 11], 'Reihe 1', { roh: true, fett: true }).label([t + 55, 11], 'Reihe 2', { roh: true, fett: true }).label([t - 60, -35], 'Sparren', { roh: true })
      k.pfeil([t + 88, 31], [t + 40, 31], 'Schlagholz, dann Hammer', { roh: true }).hin([t - 2, 22], -90, -40, 'keine offene Fuge', { roh: true }).mass([t - 80, 0], [t - 80, 22], cm(22), { ab: 60, roh: true })
      return k.y1 + 20
    }],
    ['First', (y, nr) => {
      const Fz = d.first, k = bild(o, exp, { nr, t: 'Am First bleibt ein Spalt', sub: 'Schnitt durch den First. Hier zieht später die warme Luft ab: nicht zukleben.', y, ansicht: ANSICHT.quer, f: [d.mid - 420, Fz - 330, d.mid + 420, Fz + 90], w: 1000, h: 520, x: 240 })
      k.zeichne([...v('SP'), ...v('UDP')], { schnitt: x }).zeichne(r('UDP'), { art: 'jetzt', schnitt: x })
      const q = S.P(x, fk, 0); k.mass(q, [x, d.mid, q[2]], cm(Math.abs(q[1] - d.mid)), { ab: 90 })
      k.schnur([x, d.mid, Fz - 330], [x, d.mid, Fz + 80], { farbe: C.linie, w: 1.4, strich: '14 5 3 5' }).label([x, d.mid, Fz + 60], 'Hausmitte', { dx: 12, an: 'start' })
      return k.y1 + 20
    }],
  ])
}

/* ── DH.06 Rinne ── */
function rinne(plan, exp) {
  const L = lageplan(plan, exp), { h, d, r, v } = L, S = d.sued, o = [], b = (n) => S.von(r(n))[0], RHT = b('RHT'), RIN = b('RIN'), RST = b('RST'), RVB = b('RVB'), REN = b('REN'), stb = S.von(v('STB'))
  if (![RHT, RIN, RST, RVB, REN].every((q) => q && q.familie)) return null
  const ht = RHT.familie.orte.map((q) => q.slice(1, 4)).sort((a, c) => a[0] - c[0]), st = RST.familie.orte[0].slice(1, 4), zo = Math.max(...stb[0].profil.punkte.map((p) => p[1])), hoch = ht.reduce((a, q) => (q[2] > a[2] ? q : a)), tief = ht.reduce((a, q) => (q[2] < a[2] ? q : a))
  const west = hoch[0] < tief[0], folge = west ? ht : [...ht].reverse(), en = REN.familie.orte.map((q) => q[1]).sort((a, c) => a - c), rv = RVB.familie.orte.map((q) => q[1]).sort((a, c) => a - c)
  return blattAus(o, plan, [
    ['Ansicht', (y, nr) => {
      const k = bild(o, exp, { nr, t: 'Traufe Süd: Halter und Rinnenstücke', sub: 'Von außen gesehen. Das Wasser läuft nach Osten zum Ablauf. An der Traufe Nord läuft es andersherum nach Westen.', y, ansicht: ANSICHT.sued, f: [h.x0 - 320, 2560, h.x1 + 320, 2920], w: 1420, h: 200, x: 90, oben: 90 })
      k.zeichne(stb).zeichne([RST, RIN, REN, RVB], { art: 'jetzt' })
      ht.forEach((q) => linie(o, k.p([q[0], 0, q[2] + 60]), k.p([q[0], 0, q[2] - 70]), { farbe: BLAU[1], w: 4 }))
      const g = [en[0], ...rv, en[1]], n = g.length - 1; for (let i = 1; i <= n; i++) { const nrS = west ? n - i + 1 : i; k.mass([g[i - 1], 0, 2560], [g[i], 0, 2560], `Stück ${nrS}: ${cm(g[i] - g[i - 1])}`, { ab: -24, seite: -1 }) }
      k.pfeil([h.x0 + 3800, 0, 3060], [h.x0 + 7600, 0, 3060], `Gefälle ${cm(hoch[2] - tief[2])} cm auf ${zahl(Math.round(Math.abs(tief[0] - hoch[0]) / 100) / 10)} m`)
      k.hin([st[0], 0, st[2] - 110], -90, 105, `Ablauf, ${cm(Math.abs((west ? en[1] : en[0]) - st[0]))} cm vom Ende`, { chip: 'BX' })
      return k.y1 + 110
    }],
    ['Halterhöhen', (y, nr) => {
      const k = bild(o, exp, { nr, t: 'Halter anzeichnen', sub: 'Schnitt durch das Stirnbrett. Gemessen wird immer von der Brettoberkante bis zur Rinnenmitte.', y, ansicht: ANSICHT.quer, f: [h.y0 - 850, 2640, h.y0 - 560, 2900], w: 640, h: 600, x: 80 })
      k.zeichne([...stb, ...S.von(v('SP')), ...S.von(v('UDP'))], { schnitt: hoch[0] }).zeichne([RIN], { art: 'jetzt', schnitt: hoch[0] + 20, farbe: ['#36424d', '#36424d'] }).zeichne([RHT], { art: 'jetzt', schnitt: hoch[0] })
      k.mass([0, h.y0 - 655, hoch[2]], [0, h.y0 - 655, zo], cm(zo - hoch[2]), { ab: 0 }).hin([0, h.y0 - 660, hoch[2] - 38], 110, 90, ['Halter mit 2 Schrauben', '5 × 40 am Brett'], { chip: 'BZ' }).hin([0, hoch[1], hoch[2] - 61], 60, 90, 'Rinne NW 125', { chip: 'BU' })
      const z = folge.map((q, i) => [String(i + 1), cm(Math.abs(q[0] - folge[0][0])), cm(zo - q[2])]), H = Math.ceil(z.length / 2), sp = [['Halter', 70], ['Abstand', 120, 'end'], ['unter Brett', 130, 'end']]
      tabelle(o, 900, y + 110, 'Alle Halter, vom hohen Ende (West) gemessen', sp, z.slice(0, H)); tabelle(o, 1240, y + 110, ' ', sp, z.slice(H))
      text(o, 900, y + 110 + 80 + H * 28, 'Abstand vom ersten Halter und Maß unter der Brettoberkante, in cm.', { g: 17 })
      text(o, 900, y + 110 + 108 + H * 28, 'Nordseite: dieselbe Tabelle, vom hohen Ende (Ost) gemessen.', { g: 17 })
      return Math.max(k.y1 + 20, y + 330 + H * 28)
    }],
    ['Ablauf', (y, nr) => {
      const e = west ? en[1] : en[0], k = bild(o, exp, { nr, t: 'Tiefes Ende: Ablauf und Endstück', sub: 'Am Boden vorbereiten, dann das fertige Stück einhängen.', y, ansicht: ANSICHT.sued, f: [st[0] - 460, 2600, st[0] + 330, 2920], w: 1080, h: 440, x: 200 })
      k.zeichne(stb).zeichne([RIN, RST, REN], { art: 'jetzt' }).zeichne([RHT], { art: 'jetzt' })
      k.mass([st[0], 0, 2880], [e, 0, 2880], cm(Math.abs(e - st[0])), { ab: 20 })
      k.hin([st[0], 0, st[2] - 100], 150, 40, ['Stutzen DN 100: Loch ausschneiden,', 'von unten einklipsen'], { chip: 'BX' }).hin([e, 0, st[2] - 30], 60, -90, 'Endstück', { chip: 'BW' }).hin([st[0] - 380, 0, st[2] - 30], -40, 130, 'Rinne', { chip: 'BU' })
      return k.y1 + 50
    }],
  ])
}

/* ── DH.07 Traufblech ── */
function traufblech(plan, exp) {
  const L = lageplan(plan, exp), { h, d, r, v } = L, S = d.sued, o = [], a = S.von(r('TBL'))[0], RST = S.von(v('RST'))[0]
  if (!a || !RST) return null
  const n = a.teile.quader.length, q = a.teile.quader.map((c, i) => ({ i, m: quaderMitte(c)[0], l: c[12] })).map((c) => ({ i: c.i, x0: c.m - c.l / 2, x1: c.m + c.l / 2 })), abl = RST.familie.orte[0][1], f = [...q].sort((p, c) => Math.abs(p.x0 - abl) - Math.abs(c.x0 - abl)), lapp = q[0].x1 - q[1].x0, x = d.xs[5]
  const teil = (i) => ({ ...a, familie: { ...a.familie, orte: [a.familie.orte[i]] } })
  return blattAus(o, plan, [
    ['Plan', (y, nr) => {
      const k = bild(o, exp, { nr, t: 'Traufe Süd: Bleche und Reihenfolge', sub: 'Von außen auf das Dach gesehen. Beginn am Ablauf, damit jede Überlappung mit dem Wasser läuft.', y, ansicht: aufDach(S), f: [h.x0 - 320, -140, h.x1 + 320, 420], w: 1420, h: 240, x: 90, oben: 90 })
      k.zeichne(S.von(v('UDP'))); [...f].forEach((p, i) => { k.zeichne([teil(p.i)], { art: 'jetzt', farbe: [i % 2 ? '#7fa3c7' : '#4a78a8', BLAU[1]] }); k.nr(S.P((p.x0 + p.x1) / 2, 60), i + 1, { fill: i ? undefined : START }) })
      f.forEach((p) => k.mass(S.P(p.x0, -130), S.P(p.x1, -130), cm(p.x1 - p.x0), { ab: -22 - (p.i % 2) * 30, seite: -1, g: 16 }))
      k.hin(S.P(abl, -80), -130, -96, 'Ablauf: hier anfangen')
      text(o, 90, k.y1 + 120, 'Traufe Nord: gleiche Bleche, Beginn am Ablauf im Westen. Das letzte Blech bündig zum Stirnbrett schneiden.')
      return k.y1 + 130
    }],
    ['Schnitt', (y, nr) => {
      const k = traufe(bild(o, exp, { nr, t: 'So liegt das Blech', sub: 'Schnitt durch die Traufe. Das Wasser tropft vom Blech in die Rinne, nie dahinter.', y, ansicht: ANSICHT.quer, f: [h.y0 - 830, 2650, h.y0 - 400, 3000], w: 860, h: 680, x: 320 }), L, S, x)
      k.zeichne(S.von([...v('RIN')]), { schnitt: x + 60, farbe: ['#36424d', '#36424d'] }).zeichne([a], { art: 'jetzt', schnitt: x + 60, rand: 4, farbe: BLAU })
      const K = exp.familien['TBL-ST-250'].koerper[0].kontur, tropf = a.familie.orte[0][2] - Math.max(...K.map((c) => c[0])), stbv = h.y0 - 655.1
      k.mass([0, tropf, 2900], [0, stbv, 2900], cm(stbv - tropf), { ab: 90 }).hin([0, tropf + 3, 2800], -150, 20, ['Tropfkante hängt', 'in der Rinne'], { chip: 'BT' }).hin(S.P(0, 120, 24), 120, -110, ['liegt auf der Holzfaserplatte,', 'alle 30 cm ein Breitkopfstift']).hin([0, h.y0 - 640, 2700], 150, 40, 'Stirnbrett', { chip: 'AX' })
      return k.y1 + 20
    }],
    ['Überlappung', (y, nr) => {
      const [p, c] = f, xe = p.x0 > c.x0 ? p.x0 : p.x1, k = bild(o, exp, { nr, t: 'Bleche 10 cm überlappen', sub: 'Rechtwinklig auf das Dach gesehen. Das neue Blech liegt oben.', y, ansicht: aufDach(S), f: [xe - 380, -140, xe + 480, 260], w: 1050, h: 440, x: 240 })
      k.zeichne(S.von(v('UDP'))).zeichne([teil(p.i)], { art: 'jetzt', farbe: BLAU }).zeichne([teil(c.i)], { art: 'jetzt', farbe: ['#7fa3c7', BLAU[1]], deck: 0.8 })
      k.mass(S.P(xe, 150), S.P(xe + (p.x0 > c.x0 ? lapp : -lapp), 150), cm(lapp), { ab: 40 }).label(S.P(xe + 330, 20), 'Blech 1', { fett: true }).label(S.P(xe - 250, 20), 'Blech 2', { fett: true })
      return k.y1 + 20
    }],
  ])
}

/* ── DH.08 Konterlatten ── */
function konterlatten(plan, exp) {
  const L = lageplan(plan, exp), { h, d, r, v } = L, S = d.sued, o = [], kl = S.von(r('KL')), ks = S.von(r('KLS')), x = d.xs[1], ax = (l) => nahe(l, 0, x, 60).sort((a, b) => mitte(a)[2] - mitte(b)[2]), l = ax(kl), s = ax(ks)
  if (l.length !== 2 || s.length !== 2) return null
  const t = (b) => { const q = b.profil.punkte.map((p) => S.T([0, ...p])[0]); return [Math.min(...q), Math.max(...q)] }, a = t(l[0]), b = t(l[1]), z = [...s[0].teile.zyl, ...s[1].teile.zyl].map((q) => S.T(q)[0]), z0 = s[0].teile.zyl[0]
  return blattAus(o, plan, [
    ['Plan', (y, nr) => {
      const k = bild(o, exp, { nr, t: `${d.xs.length} Konterlatten je Dachseite`, sub: 'Von außen auf das Dach gesehen, Traufe unten. Auf jeden Sparren eine Reihe aus zwei Latten.', y, ansicht: aufDach(S), f: [h.x0 - 60, -60, h.x1 + 60, d.L + 40], w: 1330, h: 660, x: 150 })
      k.zeichne(S.von(v('UDP'))); kl.forEach((q) => k.zeichne([q], { art: 'jetzt', farbe: S.T(mitte(q))[0] > 2500 ? ZWEI : null })); d.xs.forEach((q, i) => k.nr(S.P(q, 1700), i + 1, { r: 13, fill: i ? undefined : START }))
      k.mass(S.P(h.x0, a[0]), S.P(h.x0, a[1]), `${cm(a[1] - a[0])}`, { ab: 40 }).mass(S.P(h.x0, b[0]), S.P(h.x0, b[1]), `${cm(b[1] - b[0])}`, { ab: 40 })
      for (let i = 1; i < 5; i++) k.mass(S.P(d.xs[i - 1], 0), S.P(d.xs[i], 0), cm2(d.xs[i] - d.xs[i - 1]), { ab: -34, seite: -1, g: 16 })
      legende(o, 150, k.y1 + 80, [[C.jetzt, C.jetztRand, 'untere Latte zuerst'], [ZWEI, C.jetztRand, 'obere Latte bis zum First'], [C.vorher, C.vorherRand, 'Holzfaserplatten']])
      return k.y1 + 90
    }],
    ['Schrauben', (y, nr) => {
      const k = bild(o, exp, { nr, t: 'Schraubabstände auf einer Latte', sub: 'Dachneigung liegend gezeichnet: links Traufe, rechts First.', y, ansicht: flach(S), f: [-40, -210, d.L + 40, 80], w: 1380, h: 200, x: 110, oben: 90 })
      k.zeichne([...S.von(v('SP')), ...S.von(v('UDP'))], { schnitt: x }).zeichne([l[0]], { art: 'jetzt', schnitt: x }).zeichne([l[1]], { art: 'jetzt', schnitt: x, farbe: ZWEI }).zeichne(s, { art: 'jetzt' })
      for (let i = 0; i <= 3; i++) k.mass([i ? z[i - 1] : a[0], 52], [z[i], 52], cm(z[i] - (i ? z[i - 1] : a[0])), { ab: 30, roh: true, g: 17 })
      const m = z.findIndex((q) => q > a[1]); k.mass([z[m - 1], 52], [a[1], 52], cm(a[1] - z[m - 1]), { ab: 30, roh: true, g: 17 }).mass([a[1], 52], [z[m], 52], cm(z[m] - a[1]), { ab: 62, roh: true, g: 17 }).hin([a[1], 40], 40, 96, 'Stoß der Latten, stumpf', { roh: true })
      text(o, 110, k.y1 + 74, `Von unten gemessen: ${z.map((q) => cm(q - a[0])).join(' · ')}`, { farbe: C.mass, fett: true }); text(o, 110, k.y1 + 104, `${z.length} Tellerkopfschrauben 6 × 120 (BI) je Sparren`, { fett: true })
      return k.y1 + 114
    }],
    ['Schnitt', (y, nr) => {
      const c = z[0], k = bild(o, exp, { nr, t: 'Durch Latte und Platte in den Sparren', sub: 'Schnitt rechtwinklig zur Dachneigung.', y, ansicht: stirn(S), f: [x - 170, -150, x + 170, 80], w: 900, h: 600, x: 300 })
      k.zeichne([...S.von(v('SP')), ...S.von(v('UDP'))], { schnitt: -c }).zeichne([l[0]], { art: 'jetzt', schnitt: -c }).zeichne([{ ...s[0], teile: { zyl: [z0] } }], { art: 'jetzt' })
      k.mass([x - 25, 52], [x + 25, 52], cm(50), { ab: 60, roh: true }).mass([x - 40, -130], [x + 40, -130], cm(80), { ab: 0, roh: true }).mass([x - 25, 22], [x - 25, 52], cm(30), { ab: 60, roh: true }).mass([x + 170, 0], [x + 170, 22], cm2(22), { ab: -24, roh: true })
      const ein = 120 - 52; k.mass([x + 40, -ein], [x + 40, 0], `${cm(ein)} im Sparren`, { ab: -40, roh: true }).hin([x, 40], -260, -50, '6 × 120', { chip: 'BI', roh: true }).hin([x + 18, 35], 190, -40, 'Latte 30/50, flach', { chip: 'AZ', roh: true })
      return k.y1 + 20
    }],
  ])
}

/* ── DH.09 Traufbohle und Traglatten ── */
function traglatten(plan, exp) {
  const L = lageplan(plan, exp), { h, d, r, v } = L, S = d.sued, o = [], T = (b) => { const q = b.profil.punkte.map((p) => S.T([0, ...p])); return { t0: Math.min(...q.map((p) => p[0])), t1: Math.max(...q.map((p) => p[0])), o1: Math.max(...q.map((p) => p[1])) } }
  const tl = S.von(r('TL')).map((b) => ({ b, ...T(b) })).sort((a, b) => a.t1 - b.t1 || a.b.profil.von - b.b.profil.von), R = []; for (const q of tl) { const p = R[R.length - 1]; if (p && Math.abs(p[0].t1 - q.t1) < 12) p.push(q); else R.push([q]) }
  const tb = nachX(S.von(r('TB'))), x = d.xs[2], kt = Math.min(...S.von(v('KL')).map((b) => T(b).t0)), u = R.map((q) => q[0].t1 - kt), latten = [...S.von(r('TL')), ...S.von(r('TB'))], rest = [...S.von(v('SP')), ...S.von(v('UDP')), ...S.von(v('KL'))]
  if (R.length < 6 || !tb.length) return null
  const a = R[0][0], b1 = R[0][1], ue = d.xs[0] - 40 - a.b.profil.von, nag = r('TLN').filter((b) => mitte(b)[1] < d.mid)
  return blattAus(o, plan, [
    ['Plan', (y, nr) => {
      const k = bild(o, exp, { nr, t: `Traufbohle und ${R.length} Reihen Traglatten`, sub: 'Von außen auf das Dach gesehen, Traufe unten. Von unten nach oben. Dachseite Nord genauso.', y, ansicht: aufDach(S), f: [h.x0 - 300, -80, h.x1 + 300, d.L + 40], w: 1330, h: 680, x: 150 })
      k.zeichne(S.von(v('UDP')), { art: 'leise' }).zeichne(S.von(v('KL'))).zeichne(tb.map((q) => q.b), { art: 'jetzt', farbe: '#b9772a' }); R.forEach((q) => q.forEach((p, i) => k.zeichne([p.b], { art: 'jetzt', farbe: i % 2 ? '#c98a3a' : null })))
      R.forEach((q, i) => k.nr(S.P(h.x0 - 280, q[0].t0 + 25), i + 1, { r: 13, fill: i ? undefined : START })); k.hin(S.P(h.x0 + 1500, 0), 60, 70, 'zuerst die Traufbohle, hochkant')
      R[0].forEach((q) => k.mass(S.P(q.b.profil.von, d.L), S.P(q.b.profil.bis, d.L), cm2(q.b.laenge), { ab: 24 }))
      text(o, 150, k.y1 + 110, `Zwei Farben = einzelne Latten. Jeder Stoß liegt auf einer Konterlatte. An beiden Giebeln ragen die Latten ${cm(ue)} cm über den Sparren hinaus.`)
      const reih = (q) => q.map((p) => cm(p.b.laenge)).join(' + ')
      text(o, 150, k.y1 + 138, `Ungerade Reihen: ${reih(R[0])} cm. Gerade Reihen: ${reih(R[1])} cm. So liegt kein Stoß über dem anderen.`, { fett: true })
      return k.y1 + 150
    }],
    ['Lattmaß', (y, nr) => {
      const k = bild(o, exp, { nr, t: 'Lattmaß: alle Striche in einem Zug', sub: 'Maßband an der Unterkante der Konterlatte anlegen und nicht verrücken. Strich = Oberkante der Latte.', y, ansicht: flach(S), f: [-40, -60, 1600, 130], w: 1000, h: 150, x: 110, oben: 110 })
      k.zeichne(rest, { schnitt: x }).zeichne(latten, { art: 'jetzt', schnitt: x }); k.mass([kt, 90], [R[0][0].t1, 90], cm(u[0]), { ab: 40, roh: true }); for (let i = 1; i < 4; i++) k.mass([R[i - 1][0].t1, 90], [R[i][0].t1, 90], cm(u[i] - u[i - 1]), { ab: 40, roh: true })
      k.label([kt, -60], 'Traufe', { roh: true, dy: 24, an: 'start' }).label([1560, -60], 'weiter zum First', { roh: true, dy: 24, an: 'end' })
      const z = u.map((q, i) => [String(i + 1), cm(q)]), H = Math.ceil(z.length / 2), sp = [['Latte', 70], ['Maßband', 120, 'end']]
      tabelle(o, 1160, y + 60, 'Zahl am Maßband (cm)', sp, z.slice(0, H)); tabelle(o, 1370, y + 60, ' ', sp, z.slice(H))
      return Math.max(k.y1 + 60, y + 130 + H * 28)
    }],
    ['Traufe', (y, nr) => {
      const k = traufe(bild(o, exp, { nr, t: 'Traufbohle und erste Latte', sub: 'Schnitt durch die Traufe. Die hochkant stehende Bohle ersetzt den fehlenden Stein unter der ersten Reihe.', y, ansicht: ANSICHT.quer, f: [h.y0 - 760, 2740, h.y0 - 230, 3150], w: 860, h: 660, x: 320 }), L, S, x)
      k.zeichne(latten, { art: 'jetzt', schnitt: x }).zeichne([{ ...r('TBN')[0], teile: { zyl: [r('TBN')[0].teile.zyl[2]] } }, { ...nag[0], teile: { zyl: [nag[0].teile.zyl[2]] } }], { art: 'jetzt', tol: 900 })
      k.mass(S.P(x, kt, 82), S.P(x, a.t1, 82), cm(u[0]), { ab: 70 }).hin(S.P(x, 6, 80), -130, -80, ['Traufbohle, 5 cm hoch', '1 Nagel 3,1 × 90 je Konterlatte'], { chip: 'AZ' }).hin(S.P(x, a.t0 + 25, 65), 200, 100, ['Latte 1, flach', '1 Nagel 3,1 × 90 mittig'], { chip: 'BJ' }).hin(S.P(x, 200, 36), 120, 170, 'Konterlatte')
      return k.y1 + 20
    }],
    ['Stoß', (y, nr) => {
      const xs = b1.b.profil.von, k = bild(o, exp, { nr, t: 'Lattenstoß auf der Konterlatte', sub: 'Rechtwinklig auf das Dach gesehen. Löcher vorbohren, sonst spaltet das Holz.', y, ansicht: aufDach(S), f: [xs - 150, a.t0 - 70, xs + 150, a.t1 + 60], w: 900, h: 540, x: 300 })
      k.zeichne(S.von(v('UDP')), { art: 'leise' }).zeichne(S.von(v('KL'))).zeichne([a.b], { art: 'jetzt', deck: 0.85 }).zeichne([b1.b], { art: 'jetzt', farbe: ZWEI, deck: 0.85 })
      const n = nag.flatMap((b) => b.teile.zyl).filter((q) => Math.abs(q[0] - xs) < 40 && Math.abs(S.T(q)[0] - a.t0 - 25) < 40).sort((p, q) => p[0] - q[0]); for (const q of n) k.nr(q, '', { r: 7, fill: C.vm })
      if (n.length > 1) k.mass(S.P(n[0][0], a.t1), S.P(xs, a.t1), cm(xs - n[0][0]), { ab: 40 }).mass(S.P(xs, a.t1), S.P(n[n.length - 1][0], a.t1), cm(n[n.length - 1][0] - xs), { ab: 40 })
      k.mass(S.P(xs - 25, a.t0 - 60), S.P(xs + 25, a.t0 - 60), 'Konterlatte 5', { ab: 0, seite: 1 }).label(S.P(xs - 100, a.t0 + 25), 'Latte 1', { fett: true }).label(S.P(xs + 100, a.t0 + 25), 'Latte 2', { fett: true })
      return k.y1 + 20
    }],
  ])
}

/* ── DH.10 Ortgang ── */
function ortgang(plan, exp) {
  const L = lageplan(plan, exp), { h, d, r, v } = L, S = d.sued, o = [], west = (l) => l.filter((b) => mitte(b)[0] < d.xs[10]).sort((a, b) => mitte(a)[1] - mitte(b)[1]), b = west(r('OGB')), n = west(r('OGN'))
  if (b.length !== 2 || n.length !== 2) return null
  const F = flach(S), P = b[0].profil.punkte, Q = P.map((p) => F.p([0, ...p])), t0 = Math.min(...Q.map((p) => p[0])), t1 = Math.max(...Q.map((p) => p[0])), o0 = Math.min(...Q.map((p) => p[1])), o1 = Math.max(...Q.map((p) => p[1])), z = n[0].teile.zyl, zt = z.map((q) => S.T(q)[0]), fz = Math.max(...P.map((p) => p[1]))
  const latten = S.von([...v('TL'), ...v('KL'), ...v('UDP'), ...v('SP')])
  return blattAus(o, plan, [
    ['Ansicht', (y, nr) => {
      const k = bild(o, exp, { nr, t: 'Giebel West von außen: 2 Bretter', sub: 'Norden ist links. Erst Süd (1), dann Nord (2). Giebel Ost genauso.', y, ansicht: { p: (q) => [-q[1], q[2], -q[0]], achse: 0 }, f: [-h.y1 - 740, 2600, -h.y0 + 740, fz + 60], w: 1380, h: 640, x: 110 })
      k.zeichne([...v('RB'), ...v('GST'), ...v('GOR'), ...v('SP')].filter((q) => mitte(q)[0] < h.x0 + 200), { art: 'leise', vm: false }).zeichne(b, { art: 'jetzt' }).zeichne(n, { art: 'jetzt' })
      k.nr([0, d.mid - 2000, fz - 2000 * d.s / d.c - 290], 1, { r: 18, fill: START }).nr([0, d.mid + 2000, fz - 2000 * d.s / d.c - 290], 2, { r: 18 })
      k.hin([0, d.mid, fz - 30], 200, -10, 'stumpfer Stoß auf der Hausmitte').hin(z[6], 60, -90, ['1 Schraube je Lattenende,', `${z.length} je Brett`], { chip: 'BK' }).hin([0, Math.min(...P.map((p) => p[0])) + 10, 2760], -190, 10, 'bündig mit dem Stirnbrett')
      return k.y1 + 20
    }],
    ['Zuschnitt', (y, nr) => {
      const k = bild(o, exp, { nr, t: 'Brett zuschneiden und Löcher anzeichnen', sub: '4 Bretter 24 × 200. Liegend gezeichnet: links Traufe, rechts First.', y, ansicht: F, f: [t0 - 60, o0 - 40, t1 + 60, o1 + 40], w: 1370, h: 230, x: 115, oben: 90 })
      k.zeichne([b[0]], { art: 'jetzt' }); for (const q of z) k.nr(q, '', { r: 4, fill: C.vm })
      const ob = Q.filter((p) => p[1] > o1 - 2).map((p) => p[0]); k.mass([Math.min(...ob), o1], [Math.max(...ob), o1], cm(Math.max(...ob) - Math.min(...ob)), { ab: 40, roh: true }).mass([t0 + 1300, o0], [t0 + 1300, o1], cm(o1 - o0), { ab: 0, roh: true })
      text(o, 115, k.y1 + 40, 'Beide Enden senkrecht schneiden: 30° schräg zum rechten Winkel, parallel zueinander.')
      text(o, 115, k.y1 + 70, `Schrauben, gemessen an der Oberkante ab unterem Ende: ${zt.map((q) => cm(q - Math.min(...ob))).join(' · ')}`, { farbe: C.mass, fett: true, g: 17 })
      return k.y1 + 80
    }],
    ['Schnitt', (y, nr) => {
      const c = zt[3], k = bild(o, exp, { nr, t: 'Brett am Lattenende', sub: 'Schnitt durch eine Traglatte. Links außen, rechts das Dach.', y, ansicht: stirn(S), f: [h.x0 - 290, -190, h.x0 + 190, 130], w: 1000, h: 620, x: 260 })
      k.zeichne(latten, { schnitt: -c }).zeichne([b[0]], { art: 'jetzt', schnitt: -c }).zeichne([{ ...n[0], teile: { zyl: [z[3]] } }], { art: 'jetzt' })
      const xi = b[0].profil.bis, xa = b[0].profil.von
      k.mass([xi, 100], [d.xs[0] - 40, 100], `Lattenüberstand ${cm(d.xs[0] - 40 - xi)}`, { ab: 0, roh: true }).mass([xa, o0], [xi, o0], cm2(xi - xa), { ab: -30, seite: -1, roh: true })
      k.hin([xi + 30, S.T(z[3])[1]], 40, 120, ['5 × 80 in den Lattenkopf', 'vorbohren'], { chip: 'BK', roh: true }).hin([xa + 12, 40], -80, -60, ['Oberkante bündig', 'mit der Latte'], { chip: 'AX', roh: true }).hin([d.xs[0], -100], 160, 40, 'Giebelsparren', { roh: true })
      return k.y1 + 50
    }],
  ])
}

/* ── DH.11 Steine verteilen, Traufkamm ── */
function hochfoerdern(plan, exp) {
  const L = lageplan(plan, exp), { h, d, r, v } = L, S = d.sued, o = [], k0 = S.von(r('TKM'))[0], alle = exp.bauteile.filter((b) => b.rolle === 'DST' || b.rolle === 'OGS'), n = alle.reduce((s, b) => s + b.familie.orte.length, 0)
  const T = (b) => Math.max(...b.profil.punkte.map((p) => S.T([0, ...p])[0])), re = [...new Set(S.von(v('TL')).map((b) => Math.round(T(b))))].sort((a, b) => a - b)
  if (!k0) return null
  const xl = h.x0 + 8300, reihen = [2, 5, 8, 11].map((i) => re[Math.min(i, re.length - 1)]), sp = [1, 4, 7, 10, 13, 16].map((i) => d.xs[i])
  return blattAus(o, plan, [
    ['Plan', (y, nr) => {
      const k = bild(o, exp, { nr, t: 'Wohin mit den Steinstapeln?', sub: `${zahl(Math.round(n / 10) * 10)} Steine, zusammen ${cm(n * 4.35 / 100)} Tonnen. Dachseite Süd von außen gesehen, Nord genauso.`, y, ansicht: aufDach(S), f: [h.x0 - 300, -80, h.x1 + 300, d.L + 40], w: 1100, h: 600, x: 110 })
      k.zeichne(S.von(v('UDP')), { art: 'leise' }).zeichne(S.von([...v('KL'), ...v('TL')])).zeichne([k0], { art: 'jetzt' })
      reihen.forEach((t, i) => sp.forEach((x) => { const q = k.p(S.P(x + (i % 2 ? 625 : 0), t)); o.push(`<rect x="${(q[0] - 19).toFixed(1)}" y="${(q[1] - 13).toFixed(1)}" width="38" height="26" rx="3" fill="#cf6f4d" stroke="#6d2614" stroke-width="1.6"/>`) }))
      const a = k.p(S.P(xl, 0)); linie(o, a, [a[0], a[1] + 90], { farbe: '#36424d', w: 14 }); k.hin(S.P(xl, -100), 60, 60, 'Dachdeckeraufzug (Miete)')
      liste(o, k.x1 + 50, k.y0 + 10, 'Regeln', [['6 Steine je Stapel, quer', 'auf den Latten'], 'immer über einem Sparren', ['Süd und Nord im Wechsel', 'beladen'], ['Ortgangsteine getrennt', 'an die Giebel legen'], ['niemand steht unter', 'der Dachkante']], { haken: true })
      text(o, 110, k.y1 + 120, 'Die Stapel sind ein Beispiel für gleichmäßiges Verteilen, die genaue Lage ist frei.', { g: 17 })
      return k.y1 + 130
    }],
    ['Traufkamm', (y, nr) => {
      const x = d.xs[2], k = traufe(bild(o, exp, { nr, t: 'Traufkamm auf der Traufbohle', sub: `Schnitt durch die Traufe. ${k0.familie.orte.length} Stücke zu 1 m je Traufe, stumpf aneinander, vor den Steinen anbringen.`, y, ansicht: ANSICHT.quer, f: [h.y0 - 800, 2740, h.y0 - 280, 3080], w: 960, h: 620, x: 280 }), L, S, x)
      k.zeichne([k0], { art: 'jetzt', rand: 3 })
      k.hin(S.P(x, S.T(mitte(k0))[0] - 1, S.T(k0.familie.orte[0].slice(1, 4))[1] + 60), -90, -60, ['Kamm mit den Zähnen nach oben,', 'auf die Traufbohle nageln'], { chip: 'BQ' }).hin(S.P(x, 180, 35), 120, 120, 'hier strömt Luft unter die Steine')
      return k.y1 + 20
    }],
  ])
}

/* ── DH.12/13 Dachsteine ── */
function decken(plan, exp) {
  const L = lageplan(plan, exp), { h, d, teile, r, v } = L, S = mitte(teile[0])[1] > d.mid ? d.nord : d.sued, o = [], R = r('DST').sort((a, b) => mitte(a)[2] - mitte(b)[2]), og = r('OGS'), skl = r('SKL')[0], oss = r('OSS')[0]
  if (R.length < 6 || og.length !== 2 || !skl || !oss) return null
  const n = R[0].familie.orte.length + 2, rechts = (b) => S.v * mitte(b)[0], [li, re] = [...og].sort((a, b) => rechts(a) - rechts(b)), ort = (b, i) => b.familie.orte[i].slice(1, 4), lm = S.T(ort(R[2], 0))[0] - S.T(ort(R[1], 0))[0], latten = S.von([...v('TL'), ...v('TB'), ...v('KL'), ...v('UDP'), ...v('SP')])
  const quad = skl.teile.quader.map(quaderMitte)
  return blattAus(o, plan, [
    ['Verlegeplan', (y, nr) => {
      const f = S.nord ? [-h.x1 - 320, -180, -h.x0 + 320, d.L + 40] : [h.x0 - 320, -180, h.x1 + 320, d.L + 40]
      const k = bild(o, exp, { nr, t: `Dachseite ${S.name}: ${R.length} Reihen mit je ${n} Steinen`, sub: 'Von außen gesehen, Traufe unten. Immer von rechts nach links, von unten nach oben.', y, ansicht: aufDach(S), f, w: 1330, h: 760, x: 150 })
      const grob = (b, farbe) => b.familie.orte.forEach((q) => { const a = k.p(q.slice(1, 4)), t = k.s, w = 300 * t, e = k.auf([S.v * (q[1] + q[4] * 300), S.T(q.slice(1, 4))[0]]); o.push(`<rect x="${Math.min(a[0], e[0]).toFixed(1)}" y="${a[1].toFixed(1)}" width="${w.toFixed(1)}" height="${(420 * t).toFixed(1)}" fill="${farbe}" stroke="#6d2614" stroke-width="1"/>`) })
      R.forEach((b, i) => { grob(b, '#d98a6b'); grob(li, i ? 'none' : '#b9573a'); grob(re, i ? 'none' : '#b9573a') }); grob(li, '#b9573a'); grob(re, '#b9573a')
      for (const q of quad) k.nr(q, '', { r: 3.5, fill: '#1d3f63' }); for (const q of oss.teile.zyl) k.nr(q, '', { r: 3.5, fill: C.vm })
      R.forEach((b, i) => k.label([S.nord ? h.x1 : h.x0, S.P(0, S.T(ort(b, 0))[0] - 200)[1], S.P(0, S.T(ort(b, 0))[0] - 200)[2]], `Reihe ${i + 1}`, { dx: -40, an: 'end', g: 15 }))
      k.nr(S.P((S.nord ? h.x0 : h.x1) + S.v * 130, 60), 1, { fill: START, r: 14 })
      k.pfeil(S.P(S.nord ? h.x0 : h.x1, -330), S.P((S.nord ? h.x0 : h.x1) - S.v * 2200, -330)); k.label(S.P(S.nord ? h.x0 : h.x1, -330), 'Start', { dx: 34, an: 'middle', farbe: START, fett: true })
      legende(o, 150, k.y1 + 80, [['#d98a6b', '#6d2614', 'Dachstein (BM)'], ['#b9573a', '#6d2614', 'Ortgangstein (BN)'], ['#1d3f63', '#1d3f63', `Sturmklammer (CD), ${quad.length} Stück`], [C.vm, C.vm, `Schraube (CC), ${oss.teile.zyl.length} Stück`]])
      return k.y1 + 90
    }],
    ['Überdeckung', (y, nr) => {
      const x = d.xs[10], xs = S.nord ? -x : x, z = (l) => k.zeichne(l, { art: 'jetzt', schnitt: xs }), k = bild(o, exp, { nr, t: 'Schnitt: So hängen die Steine', sub: `Schnitt durch die Traufe ${S.name}. Die Nase hängt hinter der Latte.`, y, ansicht: S.nord ? ANSICHT.querOst : ANSICHT.quer, f: S.nord ? [-h.y1 - 850, 2700, -h.y1 + 330, 3480] : [h.y0 - 850, 2700, h.y0 + 330, 3480], w: 1020, h: 680, x: 200 })
      k.zeichne([...latten, ...S.von(v('STB', 'RIN', 'TBL'))], { schnitt: xs }); z(R.slice(0, 4))
      const u = (i) => S.T(ort(R[i], 0))[0]
      k.mass(S.P(x, u(1) - 420, 105), S.P(x, u(0), 105), `${cm(u(0) - u(1) + 420)} Überdeckung`, { ab: 60 }).mass(S.P(x, u(1), 60), S.P(x, u(2), 60), `Lattmaß ${cm(lm)}`, { ab: 130 })
      k.hin(S.P(x, u(0) - 414, 112), -30, -95, 'Vorderkante an der Schnur')
      liste(o, 1270, k.y0 + 140, 'Prüfen', [['Überdeckung', 'mindestens 7,5 cm'], 'Stein wackelt nicht', 'Reihe läuft gerade'], { haken: true })
      return k.y1 + 20
    }],
    ['Falz und Klammer', (y, nr) => {
      const kopf = S.T(ort(R[0], 0))[0], c = quad.filter((q) => Math.abs(S.T(q)[0] - kopf) < 90).sort((a, b) => S.v * (b[0] - a[0]))[1], cx = S.v * c[0], ct = S.T(c)[0], i = quad.indexOf(c)
      const k = bild(o, exp, { nr, t: 'Schnitt: Falz und Sturmklammer', sub: 'In Richtung First gesehen. Der linke Stein liegt immer über dem Falz des rechten.', y, ansicht: stirn(S), f: [cx - 340, 20, cx + 340, 150], w: 1300, h: 340, x: 150, oben: 90 })
      k.zeichne(latten, { schnitt: -ct }).zeichne([R[0]], { art: 'jetzt', schnitt: 150 - kopf }).zeichne(og, { art: 'jetzt', schnitt: 150 - kopf })
      k.zeichne([{ ...skl, teile: { quader: [skl.teile.quader[i]] } }], { art: 'jetzt', farbe: BLAU }).hin(c, -90, -120, ['Sturmklammer: über den offenen', 'Falz links in die Latte schlagen'], { chip: 'CD' })
      const n1 = R[0].familie.orte.map((q) => S.v * q[1]).sort((a, b) => a - b), a1 = n1.filter((q) => q > cx - 60)[0]
      k.mass([a1, 30], [a1 + 300, 30], `Deckbreite ${cm(n1[1] - n1[0])}`, { ab: 0, roh: true })
      const s = (r0) => { const o0 = S.T(ort(R[r0], 0))[0]; return quad.filter((q) => Math.abs(S.T(q)[0] - o0) < 90).length }
      text(o, 150, k.y1 + 40, `Klammern: Reihe 1 und Reihe ${R.length} jeder Stein (${s(0)} und ${s(R.length - 1)}), in den Reihen dazwischen nur neben den Ortgangsteinen (je ${s(3)}).`, { fett: true })
      return k.y1 + 80
    }],
    ['Ortgang', (y, nr) => {
      const u = S.T(re.familie.orte.map((q) => q.slice(1, 4)).sort((a, b) => S.T(a)[0] - S.T(b)[0])[3])[0], ob = S.von(v('OGB')).map((b) => S.v * mitte(b)[0]).sort((a, b) => b - a)[0]
      const q = oss.teile.zyl.filter((c) => S.v * c[0] > ob - 400).sort((a, b) => Math.abs(S.T(a)[0] - u) - Math.abs(S.T(b)[0] - u))[0]
      const k = bild(o, exp, { nr, t: 'Schnitt: Ortgangstein rechts', sub: 'In Richtung First gesehen. Der Lappen deckt das Ortgangbrett ab.', y, ansicht: stirn(S), f: [ob - 400, -160, ob + 60, 150], w: 900, h: 560, x: 300 })
      k.zeichne([...latten, ...S.von(v('OGB'))], { schnitt: -S.T(q)[0] }).zeichne([re, ...R], { art: 'jetzt', schnitt: 150 - u })
      k.zeichne([{ ...oss, teile: { zyl: [q] } }], { art: 'jetzt' }).hin(q, -60, -130, ['Edelstahlschraube 4,5 × 60', 'mit Dichtscheibe'], { chip: 'CC' })
      k.hin([S.v * mitte(S.von(v('OGB')).sort((a, b) => S.v * (mitte(b)[0] - mitte(a)[0]))[0])[0], -100], 110, 40, 'Ortgangbrett', { roh: true, chip: 'AX' })
      return k.y1 + 30
    }],
  ])
}

/* ── DH.14 First ── */
function firstBlatt(plan, exp) {
  const L = lageplan(plan, exp), { h, d, r, v } = L, o = [], fl = r('FLH')[0], fi = nachX(r('FIL')), lf = r('LFR')[0], fs = r('FST')[0], fk = r('FKL')[0], fe = r('FES')
  if (!fl || !fi.length || !lf || !fs || !fk) return null
  const zo = Math.max(...fi[0].b.profil.punkte.map((p) => p[1])), F = d.first, ho = fl.familie.orte.map((q) => q[1]).sort((a, b) => a - b), so = fs.familie.orte.map((q) => q[1]).sort((a, b) => b - a), ab = Math.abs(so[0] - so[1]), x = ho[3]
  return blattAus(o, plan, [
    ['Schnitt', (y, nr) => {
      const k = bild(o, exp, { nr, t: 'Aufbau am First', sub: 'Schnitt durch den First. Die Zahlen sind die Reihenfolge.', y, ansicht: ANSICHT.quer, f: [d.mid - 380, F - 200, d.mid + 380, F + 200], w: 1100, h: 600, x: 240 })
      k.zeichne(v('SP', 'UDP', 'KL', 'TL', 'DST'), { schnitt: x }).zeichne([fl], { art: 'jetzt', schnitt: x, farbe: BLAU }).zeichne(fi.map((q) => q.b), { art: 'jetzt', schnitt: x }).zeichne([lf], { art: 'jetzt', schnitt: x, rand: 5 }).zeichne([fs], { art: 'jetzt', schnitt: x })
      k.mass([0, d.mid, F], [0, d.mid, zo], cm(zo - F), { ab: -330 })
      k.hin([0, d.mid + 16, F + 82], 260, 210, ['1  Firstlattenhalter', 'auf jedem Sparren'], { chip: 'CA' }).hin([0, d.mid, zo - 14], -330, -90, '2  Firstlatte hochkant', { chip: 'AZ' }).hin([0, d.mid - 110, zo - 63], -190, 10, ['3  Lüftungsrolle,', 'auf die Steine kleben'], { chip: 'BS' }).hin([0, d.mid + 90, zo - 18], 210, -90, '4  Firststein und Klammer', { chip: 'BO' })
      return k.y1 + 20
    }],
    ['Verlegeplan', (y, nr) => {
      const k = bild(o, exp, { nr, t: `${so.length} Firststeine, Beginn am Giebel Ost`, sub: 'Von Süden gesehen. So zeigen die Überlappungen vom Westwind weg.', y, ansicht: ANSICHT.sued, f: [h.x0 - 300, F - 160, h.x1 + 300, F + 240], w: 1420, h: 200, x: 90, oben: 80 })
      k.zeichne(v('DST').filter((b) => mitte(b)[2] > F - 300 && mitte(b)[1] < d.mid)).zeichne([...fe, fs], { art: 'jetzt' })
      so.forEach((q, i) => k.nr([q - 195, 0, zo - 25], i + 1, { r: 12, fill: i ? undefined : START }))
      k.pfeil([h.x1, 0, F + 330], [h.x1 - 2200, 0, F + 330]); k.label([h.x1, 0, F + 330], 'Start', { dx: 34, farbe: START, fett: true })
      k.mass([so[15], 0, zo], [so[14], 0, zo], `${cm(ab)} von Stein zu Stein`, { ab: 30, g: 17 })
      text(o, 90, k.y1 + 40, 'Die letzten 5 Steine erst lose auflegen und die Abstände leicht anpassen. An beide Enden kommt eine Endscheibe (BP).')
      return k.y1 + 50
    }],
    ['Halter', (y, nr) => {
      const k = bild(o, exp, { nr, t: `${ho.length} Halter und ${fi.length} Firstlatten`, sub: 'Von oben. Jeder Lattenstoß liegt in einem Halter.', y, ansicht: ANSICHT.oben, f: [h.x0 - 300, d.mid - 180, h.x1 + 300, d.mid + 180], w: 1420, h: 160, x: 90, oben: 60 })
      k.zeichne(v('SP'), { art: 'leise' }); fi.forEach((q, i) => k.zeichne([q.b], { art: 'jetzt', farbe: i % 2 ? ZWEI : null }).mass([q.b.profil.von, d.mid - 170, 0], [q.b.profil.bis, d.mid - 170, 0], cm2(q.b.laenge), { ab: -30, seite: -1 }))
      for (const q of ho) k.nr([q, d.mid, 0], '', { r: 6, fill: BLAU[1] })
      for (let i = 1; i < 5; i++) k.mass([ho[i - 1], d.mid + 150, 0], [ho[i], d.mid + 150, 0], cm2(ho[i] - ho[i - 1]), { ab: 24, g: 16 })
      nord(o, k.x1 + 40, k.y0 + 20)
      return k.y1 + 80
    }],
  ])
}

export const BLATT3 = {
  'DH.01': traufstreifen, 'DH.02': stirnbrett, 'DH.03': windrispen, 'DH.04': unterdeck, 'DH.05': unterdeck, 'DH.06': rinne, 'DH.07': traufblech,
  'DH.08': konterlatten, 'DH.09': traglatten, 'DH.10': ortgang, 'DH.11': hochfoerdern, 'DH.12': decken, 'DH.13': decken, 'DH.14': firstBlatt,
}
