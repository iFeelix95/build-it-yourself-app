/**
 * Zeichnungen der Rohbauwände im Reiter „Maße“, passend zu wandRegie.js: Plan, Zuschnitt, Verbindung, Prüfliste je
 * Schritt. Alle Bilder schneidet bauBild.js aus den Bauteilen des Exports. Von innen gesehen: links = Wandanfang.
 */
import { cm } from './stepPlan.js'
import { AKZENT, M, blatt, cm2, kreis, legende, linie, poly, rect, text, titel } from './zeichnen.js'
import { C } from './roofPlan.js'
import { bild, liste, stapel, tabelle } from './bauBild.js'
import { wandLokal } from './regieHilfe.js'
import { alsStab, hatWandRegie } from './wandRegie.js'
import { lochMasse, plattenVon, wandSeite } from './gkRegie.js'
import { kerbenVon, leitungenVon } from './elektroRegie.js'
import { ebeneVon, stelle } from './ebeneRegie.js'

const WOLLE = ['#ecdf8e', '#a8973c'], HFU = ['#a9764a', '#5b3a1f'], OSBF = ['#e3bf85', C.jetztRand], BAND = ['#4a86c5', '#1d3f63'], STAHL = ['#8d9ba7', '#36424d'], BETON = '#dcd8d2'
const STAENDER = ['ES', 'AS', 'ST', 'KS'], HOLZ = [...STAENDER, 'BP', 'TP', 'TR', 'HD', 'SL', 'CT', 'CB', 'QR']
const NAME = { ES: 'Randständer', AS: 'Anschlussständer', ST: 'Ständer', KS: 'Öffnungsständer', TR: 'Laibungsständer', HD: 'Sturz', SL: 'Brüstungsriegel', CT: 'Füllholz über dem Sturz', CB: 'Füllholz unter der Brüstung', FUT: 'Futterstreifen', QR: 'Querriegel', BP: 'Schwelle', TP: 'Rähm' }

/** Wand in eigenen Ansichten + Bauteile dieses Schritts und alles, was an dieser Wand schon sitzt */
function lage(step, exp, modul) {
  const w = wandLokal(exp, modul), tief = w.rein[0] ? 0 : 1, laengs = 1 - tief
  const rolle = (...r) => w.rolle(...r).map((q) => (q.b.bauteilart === 'Verbindungsmittel' ? w.ort(alsStab(q.b)) : q))
  const lfd = new Map(exp.schritte.map((s) => [s.id, s.lfd])), da = exp.bauteile.filter((b) => (lfd.get(b.schritt) ?? 0) < step.lfd)
  const im = (...r) => rolle(...r).filter((q) => q.b.schritt === step.id), bis = (...r) => rolle(...r).filter((q) => (lfd.get(q.b.schritt) ?? 0) <= step.lfd)
  const V = {
    innen: { p: (q) => { const [u, s, z] = w.Q(q); return [u, z, s] }, achse: tief },
    aussen: { p: (q) => { const [u, s, z] = w.Q(q); return [-u, z, -s] }, achse: tief },
    quer: { p: (q) => { const [u, s, z] = w.Q(q); return [s, z, -u] }, achse: laengs }, // außen links, innen rechts
    oben: { p: (q) => { const [u, s, z] = w.Q(q); return [u, -s, z] }, achse: 2 }, // innen unten
    liegend: { p: (q) => { const [u, s, z] = w.Q(q); return [u, -z, -s] }, achse: tief }, // Rahmen liegt, Rähm zu euch
  }
  // Kerben im Rähm gibt es erst ab dem Schritt, der sie sägt
  const b = (l) => l.map((q) => (q.b.kerben ? { ...q.b, kerben: q.b.kerben.filter((k) => (lfd.get(k.schritt) ?? 0) <= step.lfd) } : q.b))
  return { ...w, V, im, bis, b, da, haus: da.filter((x) => x.modul !== modul && x.lage && /^W\d/.test(x.modul)), umfeld: (r) => da.filter((x) => { if (x.rolle !== r) return false; const q = w.ort(x), s = (q.s0 + q.s1) / 2; return s > -40 && s < w.tief + 60 && q.u1 > 0 && q.u0 < w.lang }) }
}
/** Zweites Bild neben dem ersten: eigene Überschrift statt Nummer am Blattrand */
function neben(o, exp, { t = '', sub = '', tx = null, ...opt }) {
  const n = o.length, k = bild(o, exp, { ...opt, nr: '', t: '', sub: '' })
  o.splice(n, 3)
  if (t) text(o, tx ?? opt.x, opt.y + 40, t, { g: 25, fett: true })
  if (sub) text(o, tx ?? opt.x, opt.y + 68, sub, { g: 18, farbe: '#6b5a48' })
  return k
}
/** Laufende Maße unter der Kette; zu enge Zahlen rutschen eine Zeile tiefer */
const laufend = (k, P, us, z, s = 0, f = cm2) => { let alt = -1e9, tief = false; for (const u of us) { const x = k.p(P(u, s, z))[0]; tief = x - alt < 52 && !tief; k.label(P(u, s, z), f(u), { dy: tief ? 98 : 78, g: 16, farbe: '#6b5a48' }); alt = x } }
/** Mehrere Bilder untereinander zu einem Blatt */
const fertig = (step, o, bilder) => { const B = stapel(o, bilder); return blatt(o, B.h, step, B.tabs) }
const kette = (k, w, us, z, opt = {}, s = 0) => { for (let i = 1; i < us.length; i++) k.mass(w.P(us[i - 1], s, z), w.P(us[i], s, z), (opt.eng ? cm1 : cm2)(us[i] - us[i - 1]), { ab: -28 - (opt.eng && i % 2 === 0 && k.p(w.P(us[i], s, z))[0] - k.p(w.P(us[i - 1], s, z))[0] < 62 ? 24 : 0), seite: -1, g: 17, ...opt }) }
/** Seiten benennen: Innenwände haben kein Außen. Vorn = Seite, auf der der Rahmen beim Bauen liegt */
const seiten = (w) => (w.aw ? { a: 'außen', i: 'innen', von: 'von innen', A: 'Außen', merk: '' } : { a: 'Rückseite', i: 'vorn', von: 'von vorn', A: 'Die Rückseite', merk: ' Vorn ist, wo der Rahmen beim Bauen lag.' })
const cm1 = (v) => cm2(Math.round(v))
/** Fläche in Wandkoordinaten (Beton, Nachbarwand) */
const flaeche = (o, k, pts, fill, rand = 'none', w = 1, mehr = '') => poly(o, pts.map((p) => k.p(p)), fill, rand, w, mehr)

/* ── 01 Rahmen liegend ── */
function vormontage(w, step, exp) {
  const { P, V, im, b, lang, tief, H } = w, o = [], st = im(...STAENDER), bp = im('BP'), tp = im('TP')[0], hd = im('HD')[0], tr = im('TR'), all = im('ALL'), soe = im('SOE')[0], sla = im('SLA')[0]
  const su = im('SU'), so = im('SO'), holz = im(...HOLZ), us = st.map((q) => q.u)
  const gruppen = []
  for (const q of holz) { const g = gruppen.find((e) => e.b.rolle === q.b.rolle && e.b.buchstabe === q.b.buchstabe && Math.abs(e.b.laenge - q.b.laenge) < 1); if (g) g.n++; else gruppen.push({ b: q.b, n: 1 }) }
  const latten = [...all.slice(0, 1).map((q) => [q.b.buchstabe, 'Auflagerlatte', '3 × 5', String(all.length), `${cm(q.b.laenge)} cm`]), ...im('FUT').map((q) => [q.b.buchstabe, 'Futterstreifen OSB', `1,2 × ${cm(q.b.b)}`, String(q.b.menge), `${cm(q.b.laenge)} cm`]), ...im('TRL').map((q) => [q.b.buchstabe, 'Latte über der Türöffnung', '3 × 5', '1', `${cm(q.b.laenge)} cm`]), ...im('ULH').map((q) => [q.b.buchstabe, 'Unterleghölzer (Verschnitt)', '8 × 16', String(q.b.menge), `${cm(q.b.laenge)} cm`])]
  gruppen.sort((p, q) => HOLZ.indexOf(p.b.rolle) - HOLZ.indexOf(q.b.rolle))
  return fertig(step, o, [
    ['Plan', (y, nr) => {
      const k = bild(o, exp, { nr, t: `Rahmen ${w.modul}, so liegt er vor euch`, sub: `Von oben auf den liegenden Rahmen gesehen. Ihr steht unten am Rähm, oben ist der Platz der Wand.${w.neigung ? ' Er liegt schräg auf zwei Böcken.' : ''}`, y, ansicht: V.liegend, f: [-60, -H - 40, lang + 60, -40], w: 960, h: 830, x: 130 })
      k.zeichne(b(holz), { art: 'jetzt' }).zeichne(b(all), { farbe: ['#caa36a', C.jetztRand] })
      st.forEach((q, i) => k.nr(P(q.u, 0, 1750), i + 1, { r: 15 }))
      kette(k, w, [0, ...us, lang], H); laufend(k, P, us, H); k.label(P(0, 0, H), 'ab links:', { dy: 78, dx: -52, g: 16, farbe: '#6b5a48' })
      k.mass(P(0, 0, H), P(lang, 0, H), `${cm2(lang)}  Gesamtlänge`, { ab: -132, seite: -1 }).mass(P(0, 0, 80), P(0, 0, H), cm(H - 80), { ab: 44 })
      for (const h of im('HD')) {
        const t = tr.filter((q) => q.u1 > h.u0 && q.u0 < h.u1), l = t[0].u1, r = t[t.length - 1].u0, f = im('SL').find((q) => q.u > l && q.u < r)
        if (!f) { k.mass(P(l, 0, 80), P(r, 0, 80), `${cm(r - l)}  Öffnung`, { ab: 28 }); continue }
        const m = l + (r - l) * (im('CB').length > 1 ? 0.5 : 0.28)
        k.mass(P(l, 0, f.z1 + 140), P(r, 0, f.z1 + 140), cm(r - l), { ab: 0 }).mass(P(m, 0, 80), P(m, 0, f.z1), cm(f.z1 - 80), { ab: 0 }).mass(P(m, 0, f.z1), P(m, 0, h.z0), cm(h.z0 - f.z1), { ab: 0 })
        k.hin(P(f.u1 - 80, 0, (f.z0 + f.z1) / 2), 230 + (lang - f.u1) * k.s, 60, 'Brüstungsriegel', { chip: f.b.buchstabe })
      }
      const x = k.x1 + 60
      k.hin(P(lang - 60, 0, 120), 120, -40, 'obere Schwelle', { chip: bp[0].b.buchstabe }).hin(P(lang - 60, 0, H - 40), 120, 30, 'Rähm', { chip: tp.b.buchstabe })
      if (hd) k.hin(P(hd.u1 - 80, 0, (hd.z0 + hd.z1) / 2), P(lang, 0, 0) && 230 + (lang - hd.u1) * k.s, -40, 'Sturz', { chip: hd.b.buchstabe })
      if (tr.length) k.hin(P(tr[tr.length - 1].u, 0, 1000), 150 + (lang - tr[tr.length - 1].u) * k.s, 0, 'Laibungsständer', { chip: tr[0].b.buchstabe })
      liste(o, x + 60, k.y0 + 420, 'Lesen', ['Kette: Mitte zu Mitte', ['unterste Zeile: Maßband', 'am linken Ende anlegen'], ['Nummern 1 bis ' + st.length + ':', 'die langen Ständer']])
      return k.y1 + 160
    }],
    ['Zuschnitt', (y, nr) => {
      titel(o, String(nr), M, y + 40, 'Diese Hölzer sägt ihr zu', 'Jede Länge erst messen, dann sägen. Gleiche Längen mit einem Anschlag sägen.')
      const e = tabelle(o, 90, y + 120, 'Schnittliste', [['Teil', 60], ['Bauteil', 330], ['Querschnitt', 170, 'end'], ['Stück', 110, 'end'], ['Länge', 160, 'end']], gruppen.map((g) => [g.b.buchstabe, NAME[g.b.rolle] || g.b.rolle_name, `${cm(Math.min(g.b.b, g.b.h))} × ${cm(Math.max(g.b.b, g.b.h))}`, String(g.n), `${cm(g.b.laenge)} cm`]).concat(latten), { g: 19, zh: 32 })
      const vm = [...su, ...so], vg = [...new Set(vm.map((q) => q.b.name))].map((t) => { const l = vm.filter((q) => q.b.name === t); return [l[0].b.buchstabe, `${cm(l[0].b.b * 10)} × ${Math.round(l[0].b.laenge)}`, 'Schwelle und Rähm', String(l.length)] })
      const zaehl = (l) => String(l.reduce((a, q) => a + q.b.teile.zyl.length, 0)), rest = [
        ...(soe ? [[soe.b.buchstabe, '8 × 160', im('SL').length ? 'Sturz und Brüstung' : 'Sturzenden', zaehl(im('SOE'))]] : []), ...(sla ? [[sla.b.buchstabe, '6 × 120', 'Laibungsständer', zaehl(im('SLA'))]] : []),
        ...(all.length || im('TRL').length ? [['BJ', '3,1 × 90', 'Latten (Nägel)', zaehl([...all, ...im('TRL')])]] : [])]
      tabelle(o, 1000, y + 120, 'Schrauben und Nägel', [['Teil', 60], ['Maß', 130], ['wofür', 220], ['Stück', 90, 'end']], [...vg, ...rest], { g: 19, zh: 32 })
      return e + 10
    }],
    ['Verbindung', (y, nr) => {
      const q0 = st[0], a = su.filter((q) => Math.abs(q.u - q0.u) < 5), k = bild(o, exp, { nr, t: 'Ständer an die Schwelle', sub: 'Schnitt durch einen Ständer. Oben am Rähm genauso.', y, ansicht: V.quer, f: [-40, 60, tief + 40, 360], w: 560, h: 560, x: 170 })
      k.zeichne(b(bp), { art: 'jetzt', schnitt: -(q0.u) }).zeichne([q0.b], { farbe: ['#ecd0a0', C.jetztRand], schnitt: -q0.u }).zeichne(b(a), { art: 'jetzt' })
      const s = a.map((q) => (q.s0 + q.s1) / 2).sort((p, q) => p - q)
      k.mass(P(q0.u, 0, 80), P(q0.u, s[0], 80), cm(s[0]), { ab: -30, seite: -1 }).mass(P(q0.u, s[1], 80), P(q0.u, tief, 80), cm(tief - s[1]), { ab: -30, seite: -1 }).mass(P(q0.u, tief, 160), P(q0.u, tief, a[0].z1), cm(a[0].z1 - 160), { ab: -34 })
      k.hin(P(q0.u, s[0], 200), -110, -60, [`${cm(a[0].b.b * 10)} × ${a[0].b.laenge}`], { chip: a[0].b.buchstabe }).label(P(q0.u, 80, 300), 'Ständer').label(P(q0.u, 80, 118), 'Schwelle')
      if (!hd || !soe) return k.y1 + 50
      const z = soe.b.teile.zyl.map(w.Q).filter((v) => v[0] < hd.u), ks = st.filter((q) => q.u1 < hd.u0 + 5).pop(), zs = (hd.z0 + hd.z1) / 2, X = 900, fut = im('FUT'), rand = ks.b.rolle === 'ES'
      const d = neben(o, exp, { t: rand ? 'Sturz an den Randständer' : 'Sturz an den Öffnungsständer', sub: 'Blick von oben auf den stehenden Rahmen', tx: X, y, ansicht: V.oben, f: [ks.u0 - 60, -tief - 40, ks.u1 + 200, 40], w: 520, h: 420, x: X + 60, oben: 100 })
      d.zeichne([ks.b], { art: 'jetzt', schnitt: zs }).zeichne([hd.b], { farbe: ['#ecd0a0', C.jetztRand], schnitt: zs }).zeichne([{ ...soe.b, teile: { zyl: soe.b.teile.zyl.filter((v) => w.Q(v)[0] < hd.u) } }], { art: 'jetzt' })
      const ss = z.map((v) => v[1]).sort((p, q) => p - q)
      d.mass(P(ks.u0, 0, zs), P(ks.u0, ss[0], zs), cm(ss[0]), { ab: 30 }).mass(P(ks.u0, ss[0], zs), P(ks.u0, ss[1], zs), cm(ss[1] - ss[0]), { ab: 30 }).mass(P(hd.u0, tief, zs), P(ks.u0 + 160, tief, zs), cm(ks.u0 + 160 - hd.u0), { ab: -28, seite: -1 })
      d.hin(P(ks.u + 15, 20, zs), 60, -70, rand ? 'Randständer' : 'Öffnungsständer', { chip: ks.b.buchstabe }).label(P(ks.u1 + 110, tief / 2, zs), 'Sturz').hin(P(ks.u0 + 20, ss[1], zs), 20, 110, '2 Schrauben 8 × 160 je Ende', { chip: soe.b.buchstabe })
      return Math.max(k.y1 + 60, d.y1 + 90)
    }],
    ['Prüfen', (y, nr) => {
      const k = bild(o, exp, { nr, t: 'Rechter Winkel und Prüfliste', sub: 'Diagonalen messen, bevor ihr aufrichtet. Danach lässt sich der Rahmen kaum noch schieben.', y, ansicht: V.liegend, f: [-60, -H - 40, lang + 60, -40], w: 700, h: 520, x: 120 })
      k.zeichne(b(holz))
      const di = `${cm(Math.hypot(lang, H - 80))} cm`
      k.schnur(P(0, 0, 80), P(lang, 0, H), { farbe: AKZENT, w: 3, strich: '' }).schnur(P(lang, 0, 80), P(0, 0, H), { farbe: AKZENT, w: 3, strich: '' })
      k.label(P(lang * 0.25, 0, 80 + (H - 80) * 0.25), di, { g: 22, fett: true, farbe: AKZENT }).label(P(lang * 0.75, 0, 80 + (H - 80) * 0.25), di, { g: 22, fett: true, farbe: AKZENT })
      liste(o, k.x1 + 90, k.y0 + 20, 'Fertig, wenn alles stimmt', [['Beide Diagonalen gleich lang,', 'höchstens 3 mm Unterschied'], 'Jeder Ständer steht auf seinem Strich', 'Schwelle und Rähm an beiden Enden bündig', ['An jedem Ständer 2 Schrauben oben und', '2 Schrauben unten'], ...(sla ? ['Köpfe im Laibungsständer bündig'] : []), ...(im('TRL').length ? ['Latte unten über der Türöffnung'] : []), ...(all.length ? ['Auflagerlatten am breiten Ständer'] : [])], { haken: true })
      return k.y1 + 40
    }],
  ])
}

/* ── 02 Aufrichten ── */
function aufrichten(w, step, exp) {
  const S = seiten(w), { P, V, im, b, lang, tief, H } = w, o = [], bp = im('BP'), sb = im('SB'), anb = im('ANB')[0], stw = im('STW'), mdg = im('MDG')[0], spb = w.umfeld('SPB'), auk = w.umfeld('AUK')
  const alt = w.bis(...HOLZ).filter((q) => q.b.schritt !== step.id), kopf = sb.map((q) => w.Q(q.b.teile.zyl[0].slice(0, 3))), us = kopf.map((q) => q[0])
  const beton = (k, u, s0, s1) => flaeche(o, k, [P(u, s0, -15), P(u, s1, -15), P(u, s1, -190), P(u, s0, -190)], BETON, '#8f8a83', 1.6)
  return fertig(step, o, [
    ['Plan', (y, nr) => {
      const k = bild(o, exp, { nr, t: 'Untere Schwelle und Betonschrauben von oben', sub: `Maße ab dem linken Ende, ${S.von} gesehen. ${S.A} ist oben.${S.merk}`, y, ansicht: V.oben, f: [-60, -tief - 90, lang + 60, 130], w: 1380, h: 260, x: 110, oben: 90 })
      k.zeichne(spb, { farbe: ['#7a8189', '#4a4f55'] }).zeichne(b(bp), { art: 'jetzt' }).zeichne(anb ? [anb.b] : [], { farbe: ['#caa36a', C.jetztRand], vm: false })
      sb.forEach((q, i) => k.nr(P(us[i], tief / 2, 80), i + 1, { r: 13, fill: C.vm }))
      bp.forEach((q) => { const l = us.filter((u) => u > q.u0 && u < q.u1); kette(k, w, [q.u0, ...l, q.u1], 80, { eng: true }, tief) })
      k.mass(P(0, tief / 2, 80), P(0, tief, 80), cm(tief / 2), { ab: 30 })
      laufend(k, P, us, 80, tief, cm1)
      if (anb) k.hin(P(anb.u0 + 100, -15, 80), 90, -62, `Anschlagbrett ${w.aw ? 'außen' : 'hinten'}`, { chip: anb.b.buchstabe })
      if (bp.length > 1) k.mass(P(bp[0].u1, 0, 80), P(bp[1].u0, 0, 80), `${cm(bp[1].u0 - bp[0].u1)}  Öffnung`, { ab: 12 })
      legende(o, 1000, k.y1 + 124, [['#7a8189', '#4a4f55', 'Sperrbahn']])
      text(o, 110, k.y1 + 124, `${sb.length} Betonschrauben (${sb[0].b.buchstabe}). Unterste Zeile: Maßband ab dem linken Ende.`, { g: 18 })
      return k.y1 + 140
    }],
    ['Wandfuß', (y, nr) => {
      const u = us[0], k = bild(o, exp, { nr, t: 'Schnitt durch die untere Schwelle', sub: `Links ${S.a}, rechts ${S.i}. Unter der Schwelle: Sperrbahn, darunter 1,5 cm Luft für den Mörtel.`, y, ansicht: V.quer, f: [-120, -150, tief + 160, 330], w: 620, h: 720, x: 200 })
      beton(k, u, -5, tief + 160)
      k.zeichne(auk, { farbe: ['#caa36a', C.jetztRand], vm: false }).zeichne(spb, { schnitt: -u, farbe: ['#4a4f55', '#222'] }).zeichne(b(bp), { art: 'jetzt', schnitt: -u })
      if (anb) k.zeichne([anb.b], { farbe: ['#caa36a', C.jetztRand], vm: false })
      const q = sb[0].b, z0 = kopf[0][2]; k.zeichne([q], { art: 'jetzt' })
      k.mass(P(u, tief, 0), P(u, tief, 80), '8', { ab: -30 }).mass(P(u, tief, z0), P(u, tief, 80), cm(80 - z0), { ab: -90 }).mass(P(u, tief, z0 - q.laenge), P(u, tief, -15), `${cm(-15 - z0 + q.laenge)} im Beton`, { ab: -30 })
      if (anb) k.mass(P(u, -24, 80), P(u, -24, 300), '22', { ab: 26 }).hin(P(u, -12, 260), -90, -30, w.aw ? 'außen' : 'hinten', { chip: anb.b.buchstabe })
      k.hin(P(u, 40, -7), -160, 60, 'Klotz 15 mm').label(P(u, tief / 2, -120), 'Bodenplatte', {})
      liste(o, k.x1 + 210, k.y0 + 90, 'So setzt ihr eine Betonschraube', ['Schwelle mit 30er Forstner 1,2 cm ansenken', 'mit dem Betonbohrer durch Holz und Beton', 'Loch ausblasen oder aussaugen', ['Schraube mit dem Schlagschrauber eindrehen,', 'bis der Kopf unter der Holzkante sitzt'], ['Kopf steht über? Herausdrehen, tiefer bohren.', 'Nie mit Gewalt nachziehen.']])
      return k.y1 + 30
    }],
    ['Aufrichten', (y, nr) => {
      const r = H - 80, sB = -300, liegt = 90 - (w.neigung || 0) * 180 / Math.PI, platz = Math.max(...w.rolle('BOK').map((q) => q.s1 - tief), r * Math.sin(liegt * Math.PI / 180)), k = bild(o, exp, { nr, t: 'Hochkippen, von der Seite gesehen', sub: `Der Rahmen dreht sich um die ${w.aw ? 'Innenkante' : 'Vorderkante'} der unteren Schwelle (Punkt D).`, y, ansicht: { ...V.quer }, f: [sB, -60, tief + r + 700, H + 380], w: 1100, h: 720, x: 120 })
      flaeche(o, k, [P(0, -5, -15), P(0, tief + r + 700, -15), P(0, tief + r + 700, -60), P(0, -5, -60)], BETON, '#8f8a83', 1.4)
      const rahmen = (g, fill, rand, strich = '') => { const c = Math.cos(g * Math.PI / 180), s = Math.sin(g * Math.PI / 180), T = (a, h) => P(0, tief + h * s - (tief - a) * c, 80 + h * c + (tief - a) * s); flaeche(o, k, [T(0, 0), T(tief, 0), T(tief, r), T(0, r)], fill, rand, 2, strich ? `stroke-dasharray="${strich}"` : ''); return T }
      const T0 = rahmen(liegt, C.jetzt, C.jetztRand), T1 = rahmen(liegt > 80 ? 48 : 28, '#f3e3c8', C.jetztRand, '9 6'); rahmen(0, '#f3e3c8', C.jetztRand, '9 6')
      const bok = w.rolle('BOK')[0]; if (bok) k.zeichne([bok.b], { farbe: STAHL })
      k.zeichne([bp[0].b], { art: 'jetzt' }).zeichne(anb ? [anb.b] : [], { farbe: ['#caa36a', C.jetztRand], vm: false })
      const bogen = Array.from({ length: 16 }, (_, i) => { const g = (liegt - 6 - i * (liegt - 18) / 15) * Math.PI / 180; return k.p(P(0, tief + (r + 110) * Math.sin(g), 80 + (r + 110) * Math.cos(g))) })
      for (let i = 1; i < bogen.length; i++) linie(o, bogen[i - 1], bogen[i], { farbe: AKZENT, w: 4 })
      k.pfeil(P(0, tief + (r + 110) * Math.sin(0.21), 80 + (r + 110) * Math.cos(0.21)), P(0, tief + (r + 110) * Math.sin(0.08), 80 + (r + 110) * Math.cos(0.08)))
      k.nr(P(0, tief, 80), 'D', { r: 15, fill: C.vm }).label(T0(tief / 2, r / 2), 'Rahmen liegt', { dreh: liegt - 90 }).label(T1(tief / 2, r * 0.6), 'unterwegs', { dreh: liegt > 80 ? -42 : -62 })
      k.mass(P(0, tief, -15), P(0, tief + platz, -15), `${cm(Math.round(platz))}  so viel Platz braucht ihr ${S.i}`, { ab: -34, seite: -1 })
      if (anb) k.hin(P(0, -12, 280), -30, -70, 'Anschlag')
      const kg = step.montage && step.montage.gewicht_kg
      liste(o, k.x1 + 60, k.y0 + 60, 'Sicher aufrichten', [...(kg ? [`Rahmen wiegt rund ${Math.round(kg / 10) * 10} kg`, ['am Rähm hängt davon die', `Hälfte, rund ${Math.round(kg / 20) * 10} kg`]] : []), ...(kg ? [['zu zweit am Rähm, zu Beginn', `rund ${Math.round(kg / 20) * 5} kg je Person`]] : []), ['Stützen und Schrauber', 'vorher bereitlegen'], ['sonst niemand im', 'Kippbereich'], ['bei starkem Wind', 'nicht aufrichten']])
      return k.y1 + 70
    }],
    ['Stützen', (y, nr) => {
      const k = bild(o, exp, { nr, t: `Stützen und Montagediagonale ${S.von}`, sub: 'Lot prüfen, dann erst die Diagonale nageln.', y, ansicht: V.innen, f: [-60, -40, lang + 60, H + 40], w: 760, h: 700, x: 130 })
      k.zeichne(b(alt)).zeichne(b(bp)).zeichne(b(stw), { farbe: STAHL, vm: true }).zeichne(mdg ? [mdg.b] : [], { art: 'jetzt' })
      stw.forEach((q, i) => k.nr(P(q.u, tief, 1500), `S${i + 1}`, { r: 17 })); kette(k, w, [0, ...stw.map((q) => q.u), lang], 0)
      if (mdg) { const z = mdg.b.teile.zyl.map(w.Q), un = z.filter((q) => q[2] < 200), ob = z.filter((q) => q[2] > H - 100), m = (l) => l.reduce((a, q) => a + q[0], 0) / l.length
        kette(k, w, [0, m(un)], 0, { ab: -72 }); k.hin(P(m(un), tief, 90), 120, -90, '8 Nägel').hin(P(m(ob), tief, H - 45), 90, -50, '8 Nägel 3,1 × 90', { chip: mdg.b.buchstabe }) }
      const q = stw[0], ern = im('ERN').filter((e) => Math.abs(e.u - stw[0].u) < 300), hinten = q.s0 < -300, boden = q.z0, kopf = hinten ? 0 : tief, fuss = hinten ? q.s0 + 100 : q.s1 - 80
      const s = neben(o, exp, { t: hinten ? (w.aw ? 'Stütze außen, von der Seite' : 'Stütze auf der Rückseite') : 'Stütze von der Seite', y, ansicht: V.quer, f: hinten ? [-1700, Math.min(-60, (ern[0]?.z0 ?? 0) - 40), tief + 200, H + 40] : [-60, -60, 1700, H + 40], w: 480, h: 700, x: 1010 })
      if (w.aw && hinten) {
        flaeche(o, s, [P(q.u, 0, -15), P(q.u, 420, -15), P(q.u, 420, -250), P(q.u, 0, -250)], BETON, '#8f8a83', 1.4)
        flaeche(o, s, [P(q.u, -1650, boden), P(q.u, 0, boden), P(q.u, 0, boden - 90), P(q.u, -1650, boden - 90)], '#c9b08c', '#8d7350', 1.4)
      } else flaeche(o, s, [P(q.u, hinten ? -1650 : -5, -15), P(q.u, hinten ? tief + 5 : 1700, -15), P(q.u, hinten ? tief + 5 : 1700, -60), P(q.u, hinten ? -1650 : -5, -60)], BETON, '#8f8a83', 1.4)
      s.zeichne(b(alt.filter((e) => Math.abs(e.u - q.u) < 60 || /^(BP|TP)$/.test(e.b.rolle)))).zeichne([bp[0].b]).zeichne([q.b], { farbe: STAHL }).zeichne(ern.map((e) => e.b), { art: 'jetzt' })
      s.mass(P(q.u, kopf, 0), P(q.u, kopf, 1950), '195', { ab: hinten ? 30 : -30 }).mass(P(q.u, kopf, boden), P(q.u, fuss, boden), cm(Math.abs(fuss - kopf)), { ab: hinten && w.aw ? 60 : -34, seite: hinten && w.aw ? 1 : -1 }).mass(P(q.u, hinten ? tief : 0, 0), P(q.u, hinten ? tief : 0, H), `${cm(H)}`, { ab: hinten ? -28 : 28 })
      if (ern[0]) s.hin(P(q.u, ern[0].s0, boden - 300), -20, 60, '2 Erdnägel, 80 cm', { chip: ern[0].b.buchstabe })
      s.hin(P(q.u, (kopf + fuss) / 2, 1000), hinten ? -60 : 60, -60, 'Richtstütze', { chip: q.b.buchstabe })
      return Math.max(k.y1 + 100, s.y1 + 80)
    }],
  ])
}

/* ── 03 Befestigen ── */
function befestigen(w, step, exp) {
  const { P, V, im, b, lang, tief, H } = w, o = [], sf = im('SF'), sfk = im('SFK'), sv = im('SV'), pi = im('PI'), osn = im('OSN'), klf = im('KLF'), holz = w.bis(...HOLZ), sb = w.bis('SB'), all = w.bis('ALL')
  const bp = w.bis('BP'), us = sf.map((q) => q.u), nach = exp.bauteile.filter((x) => w.nachbarn.includes(x.modul) && x.lage && /^(ES|BP)$/.test(x.rolle))
  const B = [['Plan', (y, nr) => {
    const k = bild(o, exp, { nr, t: `Wandfuß ${w.modul} ${seiten(w).von}`, sub: 'Rot: Schrauben dieses Schritts. Grau: Betonschrauben, dort nicht bohren. Maßband am linken Ende anlegen.', y, ansicht: V.innen, f: [-60, -40, lang + 60, 620], w: 1380, h: 420, x: 110 })
    k.zeichne(b(holz)).zeichne(b(sf), { art: 'jetzt' }).zeichne(b(sfk), { art: 'jetzt' }).zeichne(b(pi), { farbe: OSBF })
    sf.forEach((q, i) => k.nr(P(q.u, tief, 230), i + 1, { r: 14, fill: C.vm })); sb.forEach((q) => k.nr(P(q.u, tief, 40), 'B', { r: 11, fill: '#8c8379' }))
    sfk.forEach((q) => q.b.teile.zyl.forEach((v) => k.nr([v[0], v[1], 270], '45°', { r: 14, fill: C.vm })))
    const alle = [...us, ...sfk.flatMap((q) => q.b.teile.zyl.map((v) => w.Q(v)[0]))].sort((p, q) => p - q)
    kette(k, w, [0, ...alle], 0); laufend(k, P, alle, 0)
    if (pi[0]) k.hin(P(pi[0].u, tief, 450), 130, -20, 'OSB-Streifen', { chip: pi[0].b.buchstabe })
    text(o, 110, k.y1 + 118, `${sf.length} Schrauben 8 × 140 senkrecht${sfk.length ? `, ${sfk.reduce((a, q) => a + q.b.teile.zyl.length, 0)} schräg im 45°-Winkel am kurzen Stück` : ''}${sv.length ? `, ${sv.length} Schrauben 8 × 200 zur Nachbarwand` : ''}.`, { g: 18 })
    return k.y1 + 134
  }]]
  if (sf.length) B.push(['Schrauben', (y, nr) => {
    const q = sf[0], male = (x, t, u, teile, senk) => {
      const k = (x < 500 ? bild : neben)(o, exp, { nr, t: x < 500 ? 'Schnitt durch beide Schwellen' : '', sub: x < 500 ? `Links ${seiten(w).a}, rechts ${seiten(w).i}.` : '', y, ansicht: V.quer, f: [-30, -10, tief + 60, 190], w: 480, h: 460, x, oben: 90 })
      k.zeichne(b(bp), { art: 'vorher', schnitt: -u }).zeichne(teile, { art: 'jetzt' }).label(P(u, 40, 120), 'obere', { g: 17 }).label(P(u, 40, 40), 'untere', { g: 17 }).label(P(u, tief / 2, 190), t, { dy: -40, g: 20, fett: true })
      senk(k); return k
    }
    const k = male(170, 'Im freien Feld: senkrecht', q.u, [q.b], (e) => e.mass(P(q.u, 0, 160), P(q.u, tief / 2, 160), cm(tief / 2), { ab: 26 }).mass(P(q.u, tief, q.z0), P(q.u, tief, 80), cm(80 - q.z0), { ab: -30 }).hin(P(q.u, tief / 2, 130), 190, -50, '8 × 140', { chip: q.b.buchstabe }))
    if (sfk[0]) { const v = w.Q(sfk[0].b.teile.zyl[0]); male(900, `Am kurzen Stück: schräg ${seiten(w).von}`, v[0], [{ ...sfk[0].b, teile: { zyl: [sfk[0].b.teile.zyl[0]] } }], (e) => e.mass(P(v[0], tief, 80), P(v[0], tief, v[2]), cm(v[2] - 80), { ab: -30 }).hin(P(v[0], tief - 25, v[2] - 25), 120, -70, '8 × 140, 45°', { chip: sfk[0].b.buchstabe })) }
    return k.y1 + 30
  }])
  for (const q of pi) B.push(['OSB-Streifen', (y, nr) => {
    const n = osn.find((e) => Math.abs(e.u - q.u) < 40), z = [...new Set(n.b.teile.zyl.map((v) => Math.round(v[2])))].sort((p, r) => p - r), zh = 1200
    const k = bild(o, exp, { nr, t: 'Anschluss der Innenwand, waagerecht geschnitten', sub: 'Außen ist oben. Gestrichelt: die Innenwand, die erst danach kommt.', y, ansicht: V.oben, f: [q.u - 190, -tief - 170, q.u + 190, 10], w: 900, h: 480, x: 130 })
    k.zeichne(nach, { schnitt: zh, art: 'leise', strich: '8 6' }).zeichne(b(holz), { schnitt: zh }).zeichne(b(all), { schnitt: zh, farbe: ['#caa36a', C.jetztRand], vm: false }).zeichne([q.b], { schnitt: zh, farbe: OSBF }).zeichne(b(klf), { schnitt: zh, farbe: BAND })
    k.mass(P(q.u0, tief + 15, zh), P(q.u1, tief + 15, zh), `${cm(q.u1 - q.u0)}`, { ab: -170, seite: -1 })
    k.hin(P(q.u + 20, tief + 8, zh), 300, 80, 'OSB-Streifen', { chip: q.b.buchstabe }); if (klf[0]) k.hin(P(q.u1 + 20, tief + 16, zh), 220, 10, 'Klebeband, halb lose', { chip: klf[0].b.buchstabe }); if (all[0]) k.hin(P(q.u1 + 15, tief - 30, zh), 230, -40, 'Auflagerlatte', { chip: all[0].b.buchstabe })
    k.label(P(q.u, tief / 2, zh), 'Ständer', { g: 17 }).label(P(q.u, tief + 60, zh), 'Innenwand', { g: 17, farbe: '#6b5a48' })
    liste(o, 1180, k.y0 + 160, 'Reihenfolge', [['Streifen auf 1-cm-Klotz', 'stellen, bündig am Ständer'], [`nageln: 2 Reihen, alle ${cm(z[2] - z[1])} cm`, `${n.b.teile.zyl.length} Rillennägel 2,8 × 60 (${n.b.buchstabe})`], ['Klebeband halb aufkleben,', 'Schutzpapier außen dranlassen'], 'erst jetzt die Innenwand stellen'], { haken: true })
    return k.y1 + 60
  }])
  return fertig(step, o, B)
}

/* ── 04 Holzfaser außen ── */
function holzfaser(w, step, exp) {
  const { P, V, im, b, lang, tief, H } = w, o = [], pa = im('PA').reverse(), hfw = im('HFW'), eck = im('DGF'), holz = w.bis(...HOLZ), zu = (q) => hfw.find((e) => e.u > q.u0 && e.u < q.u1)
  const cut = (q) => (q.b.aussparungen || []).length > 0, ueber = pa[0].u1 - lang, bpl = im('PA').length
  const loch = (q) => (w.m.oeffnungen || []).map((f) => { const a = w.Q([w.m.achse.start[0], w.m.achse.start[1], 0])[0]; return { u0: a + f.u0, u1: a + f.u1, z0: f.zs, z1: f.zh } }).filter((f) => f.u1 > q.u0 && f.u0 < q.u1).map((f) => ({ u0: Math.max(f.u0, q.u0), u1: Math.min(f.u1, q.u1), z0: f.z0, z1: f.z1 }))
  return fertig(step, o, [
    ['Verlegeplan', (y, nr) => {
      const k = bild(o, exp, { nr, t: `${w.modul} von außen: ${bpl} Platten`, sub: 'Bei Nummer 1 anfangen. Maße sind Plattenbreiten.', y, ansicht: V.aussen, f: [-lang - 100, -40, 60, H + 40], w: 900, h: 780, x: 150 })
      k.zeichne(b(holz)).zeichne(b(pa), { farbe: HFU, deck: 0.8 }).zeichne(b(hfw), { art: 'jetzt' })
      pa.forEach((q, i) => { k.nr(P(q.u, -60, H - 215), i + 1, { r: 20, fill: i ? undefined : AKZENT }); k.mass(P(q.u1, -60, H), P(q.u0, -60, H), cm2(q.u1 - q.u0), { ab: 32 }) })
      k.mass(P(0, -60, 0), P(0, -60, H), cm(H), { ab: -44 })
      if (ueber > 20) k.label(P(lang, 0, 0), `Hausecke, Platte steht ${cm(ueber)} cm über`, { dy: 34, dx: 130, g: 18, fett: true, farbe: AKZENT })
      liste(o, k.x1 + 150, k.y0 + 60, 'So wird es dicht', ['Unterkante = Unterkante Schwelle', 'jeder Stoß mittig auf einem Ständer', 'Platten dicht aneinander drücken', ['Fugen über 2 mm mit Holzfaser', 'stopfen, nicht mit Schaum'], ['je Ständer 4 Tellerkopfschrauben', `6 × 120 (${hfw[0].b.buchstabe})`]])
      return k.y1 + 60
    }],
    ['Zuschnitt', (y, nr) => {
      titel(o, String(nr), M, y + 40, 'Platten am Boden zuschneiden', 'Von außen gesehen, so wie ihr davorsteht. Alle Platten sind gleich hoch wie die Wand.')
      let x = 110, unten = 0
      for (const [i, q] of pa.entries()) {
        const br = q.u1 - q.u0, s = 0.2, k = neben(o, exp, { y: y + 30, ansicht: V.aussen, f: [-q.u1, 0, -q.u0, H], w: br * s, h: H * s, x, oben: 60 })
        k.zeichne([q.b], { farbe: HFU }); k.nr(P(q.u, -60, H - 190), i + 1)
        k.mass(P(q.u1, -60, H), P(q.u0, -60, H), cm2(br), { ab: 26 }).mass(P(q.u1, -60, 0), P(q.u1, -60, H), cm(H), { ab: 24 })
        for (const f of loch(q)) { if (cut(q)) { k.mass(P(f.u1, -60, f.z0 || 0), P(f.u0, -60, f.z0 || 0), cm2(f.u1 - f.u0), { ab: -26, seite: -1 }); k.mass(P(f.u1 < q.u1 - 5 ? f.u1 : f.u0, -60, f.z0), P(f.u1 < q.u1 - 5 ? f.u1 : f.u0, -60, f.z1), cm(f.z1 - f.z0), { ab: f.u1 < q.u1 - 5 ? -20 : 20 }) } }
        x = k.x1 + 170; unten = k.y1
      }
      return unten + 70
    }],
    ['Hausecke', (y, nr) => {
      const zh = 1200, k = bild(o, exp, { nr, t: 'Hausecke, waagerecht geschnitten', sub: 'Von oben gesehen, außen ist oben. Links geht die Wand weiter, rechts unten steht die Nachbarwand.', y, ansicht: V.oben, f: [lang - 520, -tief - 260, lang + 110, 110], w: 900, h: 520, x: 130 })
      const nachPa = exp.bauteile.filter((e) => w.nachbarnAW.includes(e.modul) && e.lage && e.rolle === 'PA')
      k.zeichne(w.haus, { schnitt: zh, art: 'leise' }).zeichne(nachPa, { schnitt: zh, art: 'leise', strich: '8 6' }).zeichne(b(holz), { schnitt: zh }).zeichne(b(eck), { schnitt: zh, farbe: WOLLE }).zeichne(b(pa), { schnitt: zh, farbe: HFU })
      if (ueber > 20) k.mass(P(lang, -60, zh), P(pa[0].u1, -60, zh), cm(ueber), { ab: 24 })
      if (eck[0]) k.hin(P(eck[0].u, 60, zh), -200, -170, ['Mineralwolle, von außen', 'vor der ersten Platte'], { chip: eck[0].b.buchstabe })
      k.hin(P(lang - 60, -30, zh), 330, -30, 'Platte 1', { chip: pa[0].b.buchstabe }).hin(P(lang + 30, 140, zh), 200, 60, ['Platte der Nachbarwand', 'stößt später hier an'])
      return k.y1 + 40
    }],
    ['Schraubbild', (y, nr) => {
      const q = pa[pa.length - 1], h = zu(q), v = h.b.teile.zyl.map(w.Q), k = bild(o, exp, { nr, t: `Schrauben in Platte ${pa.length}`, sub: 'Von außen. Alle anderen Platten bekommen dieselben Höhen.', y, ansicht: V.aussen, f: [-q.u1 - 30, -30, -q.u0 + 30, H + 30], w: 520, h: 760, x: 260 })
      k.zeichne([q.b], { farbe: ['#c79a70', HFU[1]] }).zeichne([h.b], { art: 'jetzt' })
      const zs = [...new Set(v.map((e) => Math.round(e[2])))].sort((p, r) => p - r), ax = [...new Set(v.map((e) => Math.round(e[0])))].sort((p, r) => r - p)
      ;[0, ...zs].forEach((z, i, l) => i && k.mass(P(q.u1, -60, l[i - 1]), P(q.u1, -60, z), cm(z - l[i - 1]), { ab: 34 }))
      ;[q.u1, ...ax, q.u0].forEach((u, i, l) => i && k.mass(P(l[i - 1], -60, 0), P(u, -60, 0), cm2(l[i - 1] - u), { ab: -28, seite: -1, g: 16 }))
      for (const u of ax) k.schnur(P(u, -60, 0), P(u, -60, H), { w: 1.4 })
      liste(o, k.x1 + 160, k.y0 + 90, 'Prüfen', [`${v.length} Schrauben in dieser Platte`, ['blaue Linie = Ständermitte,', 'vor dem Ansetzen anreißen'], ['Teller bündig mit der Platte,', 'nicht tiefer einziehen'], ['Schraube greift nicht?', 'Ständer verfehlt, 3 cm daneben neu']], { haken: true })
      return k.y1 + 60
    }],
  ])
}

/* ── 06 Dämmung ── */
function daemmung(w, step, exp) {
  const { P, V, im, b, lang, tief, H } = w, o = [], f = im('DGF'), holz = w.bis(...HOLZ), pi = w.bis('PI'), pa = w.bis('PA'), all = w.bis('ALL'), fuge = f.filter((q) => q.u1 - q.u0 <= 120)
  return fertig(step, o, [
    ['Plan', (y, nr) => {
      const k = bild(o, exp, { nr, t: `${w.modul} von innen: ${f.length} Felder`, sub: 'Nummern wie in der Zuschnittliste.', y, ansicht: V.innen, f: [-60, -40, lang + 60, H + 40], w: 860, h: 760, x: 120 })
      k.zeichne(b(f), { farbe: WOLLE }).zeichne(b(holz)).zeichne(b(pi), { farbe: OSBF })
      f.forEach((q, i) => k.nr(P(q.u, tief, q.z0 + (q.z1 - q.z0) * (q.u1 - q.u0 < 120 ? 0.7 : 0.5)), i + 1, { r: 16 })); kette(k, w, [0, ...f.filter((q) => q.z0 < 300).flatMap((q) => [q.u0, q.u1]), lang].filter((u, i, l) => !i || u - l[i - 1] > 1), 0, { g: 15 })
      const e = tabelle(o, k.x1 + 80, k.y0 + 20, 'Mineralwolle zuschneiden', [['Feld', 70], ['Feld lichte', 190, 'end'], ['Zuschnitt', 200, 'end']], f.map((q, i) => [String(i + 1), `${cm(q.u1 - q.u0)} × ${cm(q.z1 - q.z0)}`, `${cm(q.u1 - q.u0 + 10)} × ${cm(q.z1 - q.z0 + 10)}`]), { g: 19, zh: 32 })
      text(o, k.x1 + 86, e + 24, `alles ${cm(tief)} cm dick, 1 cm Übermaß ist eingerechnet`, { g: 17 })
      return k.y1 + 70
    }],
    ['Schnitt', (y, nr) => {
      const zh = 1200, k = bild(o, exp, { nr, t: 'Waagerechter Schnitt: so sitzt die Wolle', sub: 'Außen ist oben. Sie füllt das Feld ganz, von der Holzfaser bis zur Innenkante der Ständer.', y, ansicht: V.oben, f: [-40, -tief - 60, Math.min(lang, 1700), 100], w: 1380, h: 340, x: 110 })
      k.zeichne(b(pa), { schnitt: zh }).zeichne(b(f), { schnitt: zh, farbe: WOLLE }).zeichne(b(holz), { schnitt: zh, farbe: ['#dfb778', C.jetztRand] }).zeichne(b([...pi, ...all]), { schnitt: zh, farbe: OSBF, vm: false })
      k.mass(P(0, 0, zh), P(0, tief, zh), cm(tief), { ab: 26 }).hin(P(f[1].u, 80, zh), 60, 130, 'Mineralwolle, bündig mit dem Ständer', { chip: f[0].b.buchstabe })
      const e = liste(o, 110, k.y1 + 110, 'Prüfen, bevor die OSB kommt', ['kein Spalt an Ständern, Schwelle und Rähm', ...(fuge.length ? ['auch die schmalen Schlitze sind gefüllt'] : []), 'nichts steht über, nichts ist gestaucht', 'Wolle ist trocken. Nasse Stücke austauschen.'], { haken: true })
      return e + 10
    }],
  ])
}

/* ── 07 OSB innen ── */
function osbInnen(w, step, exp) {
  const { P, V, im, b, lang, tief, H } = w, o = [], pi = im('PI'), osn = im('OSN'), klf = im('KLF')[0], klr = im('KLR')[0], holz = w.bis(...HOLZ), mdg = w.bis('MDG')[0], alt = w.bis('PI', 'KLF').filter((q) => q.b.schritt !== step.id)
  const unter = (q) => mdg && q.u1 > mdg.u0 && q.u0 < mdg.u1, folge = [...pi].sort((p, q) => unter(p) - unter(q) || (q.u1 - q.u0) - (p.u1 - p.u0)), nrVon = (q) => folge.findIndex((e) => e.b === q.b) + 1
  const zu = (q) => osn.find((e) => e.u > q.u0 && e.u < q.u1), klink = (q) => (q.b.aussparungen || []).filter((c) => c.u1 < 600), tuer = (q) => (q.b.aussparungen || []).filter((c) => c.u1 >= 600)
  const fuss = (q) => w.Q(q.b.lage.ursprung)
  return fertig(step, o, [
    ['Verlegeplan', (y, nr) => {
      const k = bild(o, exp, { nr, t: `${w.modul} von innen: ${pi.length} OSB-Platten`, sub: 'Nummern = Reihenfolge. Die Platten hinter der Montagediagonale kommen zuletzt.', y, ansicht: V.innen, f: [-60, -40, lang + 60, H + 40], w: 900, h: 780, x: 130 })
      k.zeichne(b(holz)).zeichne(b(pi), { farbe: OSBF, deck: 0.85 }).zeichne(b(alt.filter((q) => q.b.rolle === 'PI')), { farbe: ['#cdbb9c', C.jetztRand] })
      if (mdg) k.zeichne([mdg.b], { farbe: ['none', AKZENT], strich: '8 6', vm: false })
      pi.forEach((q) => k.nr(P(q.u, tief + 15, H - 210), nrVon(q), { r: 20, fill: nrVon(q) === 1 ? AKZENT : undefined }))
      const us = [...pi, ...alt.filter((q) => q.b.rolle === 'PI')].sort((p, q) => p.u0 - q.u0); us.forEach((q) => k.mass(P(q.u0, tief, H), P(q.u1, tief, H), cm2(q.u1 - q.u0), { ab: 32, g: 16 }))
      liste(o, k.x1 + 110, k.y0 + 60, 'Regeln', ['jede Platte auf 1-cm-Klötze stellen', 'Ränder liegen auf Holz', ['erst Platte 1 rundum nageln,', 'dann die nächste ansetzen'], ['Diagonale erst abnehmen, wenn die', 'Platten daneben genagelt sind'], ...(alt.length ? [['graubrauner Streifen: sitzt schon,', 'davor steht die Innenwand']] : [])])
      return k.y1 + 40
    }],
    ['Zuschnitt', (y, nr) => {
      titel(o, String(nr), M, y + 40, 'Platten zuschneiden', 'Von innen gesehen, so wie ihr davorsteht. Ausschnitte vor dem Ansetzen sägen.')
      let x = 120, unten = 0
      for (const q of folge) {
        const br = q.u1 - q.u0, s = 0.2, k = neben(o, exp, { y: y + 30, ansicht: V.innen, f: [q.u0, q.z0, q.u1, q.z1], w: br * s, h: (q.z1 - q.z0) * s, x, oben: 60 }), a = fuss(q), ri = w.Q([0, 1, 2].map((i) => q.b.lage.ursprung[i] + q.b.lage.y[i] * 100))[0] > a[0] ? 1 : -1
        k.zeichne([q.b], { farbe: OSBF }).nr(P(q.u, tief + 15, q.z1 - 200), nrVon(q))
        k.mass(P(q.u0, tief, q.z1), P(q.u1, tief, q.z1), cm2(br), { ab: 26 }).mass(P(q.u0, tief, q.z0), P(q.u0, tief, q.z1), cm(q.z1 - q.z0), { ab: 22 })
        for (const c of [...klink(q), ...tuer(q)]) { const e = [a[0] + ri * c.v0, a[0] + ri * c.v1].sort((p, r) => p - r), t = !klink(q).includes(c); k.mass(P(e[0], tief, q.z0), P(e[1], tief, q.z0), cm2(e[1] - e[0]), { ab: t ? -26 : -58, seite: -1, g: 16 }); k.mass(P(e[1] < q.u1 - 5 ? e[1] : e[0], tief, q.z0 + c.u0), P(e[1] < q.u1 - 5 ? e[1] : e[0], tief, q.z0 + c.u1), cm(c.u1 - c.u0), { ab: e[1] < q.u1 - 5 ? -18 : 18, g: 16 }) }
        x = k.x1 + 160; unten = k.y1
      }
      text(o, 120, unten + 104, 'Die kleinen Ausschnitte unten sind für die Zuganker, mit 5 mm Luft ringsum.', { g: 18 })
      return unten + 124
    }],
    ['Nagelbild', (y, nr) => {
      const q = [...pi].sort((p, r) => (p.b.aussparungen || []).length - (r.b.aussparungen || []).length || (r.u1 - r.u0) - (p.u1 - p.u0))[0], n = zu(q), v = n.b.teile.zyl.map(w.Q), k = bild(o, exp, { nr, t: `Nägel in Platte ${nrVon(q)}`, sub: 'Gezeigt sind die unteren 90 cm. Nach oben geht es genauso weiter.', y, ansicht: V.innen, f: [q.u0 - 20, q.z0 - 20, q.u1 + 20, q.z0 + 900], w: 780, h: 760, x: 200 })
      k.zeichne([q.b], { farbe: OSBF }).zeichne([n.b], { art: 'jetzt' })
      const ax = [...new Set(v.map((e) => Math.round(e[0])))].sort((p, r) => p - r), reihe = (u) => v.filter((e) => Math.abs(e[0] - u) < 2).map((e) => e[2]).sort((p, r) => p - r), rr = reihe(ax[0]), mi = ax.find((u) => u > q.u0 + 60 && u < q.u1 - 60 && reihe(u).length > 10)
      const rz = rr.filter((z) => z > q.z0 + 420).slice(0, 3); for (let i = 1; i < rz.length; i++) k.mass(P(q.u0, tief, rz[i - 1]), P(q.u0, tief, rz[i]), cm(rz[i] - rz[i - 1]), { ab: 36 })
      if (mi != null) { const m = reihe(mi).filter((z) => z > q.z0 + 350).slice(0, 2); k.mass(P(mi, tief, m[0]), P(mi, tief, m[1]), cm(m[1] - m[0]), { ab: -24 }) }
      k.mass(P(ax[ax.length - 1], tief, q.z0), P(q.u1, tief, q.z0), cm(q.u1 - ax[ax.length - 1]), { ab: -28, seite: -1 })
      liste(o, k.x1 + 110, k.y0 + 80, 'Nageln', [`${v.length} Rillennägel 2,8 × 60 (${n.b.buchstabe}) in dieser Platte`, 'Ränder: höchstens alle 7,5 cm', 'Ständer dazwischen: höchstens alle 15 cm', '2 cm Abstand zur Plattenkante', ['Kopf bündig. Druckluftnagler', 'erst an einem Rest einstellen']])
      return k.y1 + 60
    }],
    ['Luftdicht', (y, nr) => {
      const q = folge[0], u = klr.u0 + 160, k = bild(o, exp, { nr, t: 'Anschluss an die Bodenplatte', sub: 'Schnitt durch den Wandfuß. Links außen, rechts innen.', y, ansicht: V.quer, f: [-80, -110, tief + 190, 260], w: 760, h: 620, x: 130 })
      flaeche(o, k, [P(u, -5, -15), P(u, tief + 190, -15), P(u, tief + 190, -110), P(u, -5, -110)], BETON, '#8f8a83', 1.6)
      const S = { schnitt: -u }
      k.zeichne(w.umfeld('QMB'), { ...S, farbe: ['#b7b2aa', '#77726a'] }).zeichne(w.umfeld('SPB'), { ...S, farbe: ['#4a4f55', '#222'] }).zeichne(b(w.bis('PA')), S).zeichne(b(w.bis('BP')), S).zeichne(b(w.bis('DGF')), { ...S, farbe: WOLLE }).zeichne(b(w.bis('PI')), { ...S, farbe: OSBF }).zeichne([klr.b], { ...S, farbe: BAND })
      k.mass(P(u, tief + 15, 0), P(u, tief + 15, 10), '1', { ab: -120 })
      k.hin(P(u, tief + 17, 40), 130, -110, ['Anschlussband 150,', 'halb OSB, halb Beton'], { chip: klr.b.buchstabe }).hin(P(u, tief + 8, 200), 110, -60, 'OSB', { chip: q.b.buchstabe }).label(P(u, tief / 2, 40), 'untere Schwelle', { g: 17 }).label(P(u, tief / 2, 120), 'obere Schwelle', { g: 17 }).label(P(u, tief / 2, -70), 'Bodenplatte', { g: 17 })
      liste(o, k.x1 + 330, k.y0 + 120, 'Fertig, wenn', ['alle 1-cm-Klötze entfernt sind', ['die Sperrbahn bündig mit der', 'OSB abgeschnitten ist'], ['jede Fuge ihr Band hat', klf ? `(${klf.b.buchstabe}, 6 cm, mittig)` : ''], 'das Band keine Falten hat', ['Beton vor dem Kleben', 'grundiert wurde'], ['auch die Ausschnitte an den', 'Zugankern verklebt sind']], { haken: true })
      return k.y1 + 40
    }],
  ])
}

/* ── Innenwand 09 und 11: Gipskarton ── */
const GK = (b) => (/^GKBI/.test(b.material) ? ['#c3d8bb', '#4d6b45'] : ['#f0ece2', '#8b8478'])
function gipskarton(w, step, exp) {
  const { P, V, b, lang, tief, H } = w, o = [], g = plattenVon(w, step, exp), { S, folge, staender, zusatz, davor, dicke, vorn } = g, X = g.X, e = folge[0], uk = e.z0, ok = e.z1
  const ansicht = vorn ? V.innen : V.aussen, rand = (x0, z0, x1, z1) => (vorn ? [x0, z0, x1, z1] : [x0 - lang, z0, x1 - lang, z1])
  const holz = [...w.bis(...HOLZ, 'GKL', 'GKZ'), ...g.fremd], pl = folge.map((q) => q.b), alt = w.bis('GKP').filter((q) => q.b.schritt !== step.id), wolle = w.bis('DGF'), alle = folge.reduce((a, q) => a + q.s.b.familie.orte.length, 0), roh = -15
  const sorten = (k, teile, opt = {}) => { for (const m of [/^GKB-/, /^GKBI/]) { const t = teile.filter((q) => m.test(q.material)); if (t.length) k.zeichne(t, { ...opt, farbe: GK(t[0]) }) } return k }
  // Platten mit Türausschnitt bestehen in der Familie aus zwei Körpern: die Linie dazwischen ist keine Fuge
  const ganz = (k, liste) => { for (const q of liste) if (q.tuer && !q.dosen.length) for (const [c, d] of [[q.x0, q.tuer.x0], [q.tuer.x1, q.x1]]) if (d - c > 5) k.schnur(S(c + 5 / k.s, dicke, uk + q.tuer.h), S(d - 5 / k.s, dicke, uk + q.tuer.h), { farbe: GK(q.b)[0], w: 5, strich: '0' }); return k }
  const auflage = [...staender, ...zusatz].sort((p, q) => p.x - q.x), tueren = folge.filter((q) => q.tuer), xl = Math.min(0, ...folge.map((q) => q.x0)), xr = Math.max(lang, ...folge.map((q) => q.x1))
  const okff = 175 // Oberkante Fertigfußboden über Unterkante Schwelle (tga-plan)
  // Ansichten zeigen gebohrte Platten als glatte Tafel: die Stufe der abgeflachten Kante sähe aus wie eine Fuge
  const tafel = (q) => {
    if (!q.dosen.length) return q.b
    const c = q.b.familie.orte[0], t = q.tuer
    return { ...q.b, familie: undefined, teile: undefined, laenge: q.br, b: ok - uk, h: dicke, lage: { ursprung: c.slice(1, 4), x: c.slice(4, 7), y: c.slice(7, 10), z: c.slice(10, 13) }, ...(t ? { aussparungen: [{ u0: t.x0 - q.x0, u1: t.x1 - q.x0, v0: 0, v1: t.h }] } : {}) }
  }
  const loecher = (k, q) => { for (const d of q.dosen) { const m = k.p(S(d.m[0], dicke, d.m[2])); kreis(o, m[0], m[1], 34 * k.s, C.papier, AKZENT, 2.4) } }
  const kanten = [...new Set(folge.flatMap((q) => [q.x0, q.x1]).map((x) => Math.round(x * 10) / 10))].sort((p, q) => p - q)
  return fertig(step, o, [
    ['Verlegeplan', (y, nr) => {
      const breit = lang > 5000, k = bild(o, exp, { nr, t: `${w.modul}, ${g.seite2 ? 'zweite' : 'erste'} Seite: ${folge.length} Platten stehend`, sub: 'So steht ihr davor. Die Nummern sind die Reihenfolge, gestrichelt sind die Hölzer dahinter.', y, ansicht, f: rand(xl - 60, -40, xr + 60, H + 40), w: breit ? 1360 : 860, h: 780, x: 150 })
      k.zeichne(b(holz)); sorten(k, folge.map(tafel)); ganz(k, folge).zeichne(folge.map((q) => q.s.b), { farbe: ['#36424d', '#36424d'], kreise: true }); folge.forEach((q) => loecher(k, q))
      auflage.forEach((q) => { for (const x of [q.x0, q.x1]) k.schnur(S(x, dicke, uk), S(x, dicke, ok), { farbe: '#a79c90', w: 1.4, strich: '7 7' }) })
      folge.forEach((q) => { const nx = q.tuer ? ((q.tuer.x0 - q.x0 > q.x1 - q.tuer.x1 ? q.x0 + q.tuer.x0 : q.x1 + q.tuer.x1) / 2) : q.x + (q.br > 700 ? 150 : 0); k.nr(S(nx, dicke, 1400), q.nr, { r: 20, fill: q.nr === 1 ? AKZENT : undefined }) })
      for (let i = 1; i < kanten.length; i++) if (folge.some((q) => Math.abs(q.x0 - kanten[i - 1]) < 1 && Math.abs(q.x1 - kanten[i]) < 1)) k.mass(S(kanten[i - 1], dicke, H), S(kanten[i], dicke, H), cm2(kanten[i] - kanten[i - 1]), { ab: 30, g: 17 })
      k.mass(S(xl, dicke, uk), S(xl, dicke, ok), cm(ok - uk), { ab: 30 })
      // Holzmitten für das Anzeichnen; dicht nebeneinander stehende Hölzer teilen sich eine Zahl
      const ax = [0]; for (const q of auflage.slice(1, -1)) if (q.x - ax[ax.length - 1] > (breit ? 250 : 150) && lang - q.x > 150) ax.push(q.x)
      ax.push(lang); for (let i = 1; i < ax.length; i++) k.mass(S(ax[i - 1], dicke, 0), S(ax[i], dicke, 0), cm2(ax[i] - ax[i - 1]), { ab: -30, seite: -1, g: 16 })
      const spalten = [['Platte', 90], ['Teil', 70], ['Breite', 130, 'end'], ['Höhe', 110, 'end'], ...(tueren.length ? [['Tür', 70, 'end']] : [])], tx = breit ? 130 : k.x1 + 80, ty = breit ? k.y1 + 110 : k.y0 + 20
      const t = tabelle(o, tx, ty, 'Zuschnitt', spalten, folge.map((q) => [String(q.nr), q.b.buchstabe, `${cm2(q.br)} cm`, `${cm(ok - uk)} cm`, ...(tueren.length ? [q.tuer ? 'ja' : '–'] : [])]), { g: 19, zh: 32 })
      const u = liste(o, breit ? 820 : tx + 6, breit ? ty : t + 50, 'Regeln', [`${alle} Schrauben 3,9 × 35 (${e.s.b.buchstabe})`, ['Stöße sitzen genau auf der', g.paare.some((q) => q.kurz) ? 'Holzmitte, über Türen auf dem Füllholz' : 'Ständermitte'], ['Schnittkanten kommen in die', 'Raumecken, nie an den Stoß'], ...(tueren.length ? ['nie ein Stoß an der Türkante'] : []), 'Platten nicht in der Höhe kürzen'])
      return Math.max(k.y1 + 70, t, u) + 20
    }],
    ...(davor.length ? [['Zusatzhölzer', (y, nr) => {
      const breit = lang > 5000, latten = davor.filter((q) => q.b.rolle === 'GKL'), k = bild(o, exp, { nr, t: 'Zuerst: Zusatzhölzer', sub: 'So steht ihr davor. Farbig = neu, Maße ab Rahmenende bis Mitte Holz.', y, ansicht, f: rand(-60, -40, lang + 60, H + 40), w: breit ? 1360 : 860, h: 620, x: 150 })
      k.zeichne(b(holz.filter((q) => !davor.some((d) => d.b === q.b)))).zeichne(b(davor), { art: 'jetzt' })
      davor.forEach((q, i) => k.nr(S(q.x, 0, 1100 + (i % 2) * 330), i + 1, { r: 16 }))
      const t = tabelle(o, 130, k.y1 + 60, 'Einbau', [['Nr.', 60], ['Teil', 70], ['Holz', 230], ['ab links', 130, 'end'], ['bündig mit', 210, 'end']], davor.map((q, i) => [String(i + 1), q.b.buchstabe, q.b.rolle === 'GKL' ? 'Latte 3 × 5' : 'Ständer 6 × 10', `${cm2(q.x)} cm`, q.b.rolle === 'GKZ' ? 'beiden Seiten' : (vorn ? q.s1 > tief - 5 : q.s0 < 5) ? 'eurer Seite' : 'der Rückseite']), { g: 19, zh: 32 })
      let u = t
      if (latten.length) {
        const q = latten[0], xs = q.u, sn = staender.map((f) => ({ ...f, d: Math.min(Math.abs(f.u0 - q.u1), Math.abs(f.u1 - q.u0)) })).sort((c, d) => c.d - d.d)[0], z = 1500, m = (Math.min(q.u0, sn.u0) + Math.max(q.u1, sn.u1)) / 2
        const n = neben(o, exp, { t: 'Latte am Ständer', sub: `Waagerecht geschnitten, ${vorn ? 'ihr steht unten' : 'ihr steht oben'}.`, tx: 980, y: k.y1 + 10, ansicht: V.oben, f: [m - 120, -tief - 25, m + 120, 25], w: 460, h: 300, x: 980, oben: 40 })
        n.zeichne(b(holz.filter((f) => f.b !== q.b)), { schnitt: z, farbe: ['#ecd0a0', C.jetztRand] }).zeichne([q.b], { schnitt: z, farbe: ['#caa36a', C.jetztRand] })
        n.mass(P(q.u0, q.s0 < 5 ? 0 : tief, z), P(q.u1, q.s0 < 5 ? 0 : tief, z), cm(q.u1 - q.u0), q.s0 < 5 ? { ab: 24 } : { ab: -24, seite: -1 }).label(P(sn.u, tief / 2, z), 'Ständer', { g: 17 }).label(P(xs, (q.s0 + q.s1) / 2, z), 'Latte', { g: 16 })
        u = Math.max(u, n.y1 + 40)
      }
      return u + 20
    }]] : []),
    ...(tueren.length ? [['Türausschnitte', (y, nr) => {
      titel(o, String(nr), M, y + 40, 'Platten mit Türausschnitt', 'Von vorn gesehen, so wie sie später stehen. Ausschnitt vor dem Aufstellen sägen.')
      let x = 120, unten = 0
      for (const q of tueren) {
        const s = 0.2, br = q.x1 - q.x0, t = q.tuer, k = neben(o, exp, { y: y + 30, ansicht, f: rand(q.x0, uk, q.x1, ok), w: br * s, h: (ok - uk) * s, x, oben: 60 })
        ganz(sorten(k, [tafel(q)]), [q]).nr(S((t.x0 + t.x1) / 2, dicke, ok - (ok - uk - t.h) / 2), q.nr)
        k.mass(S(q.x0, dicke, ok), S(q.x1, dicke, ok), cm2(br), { ab: 26 }).mass(S(q.x0, dicke, uk), S(q.x0, dicke, ok), cm(ok - uk), { ab: 22 })
        for (const [c, d] of [[q.x0, t.x0], [t.x0, t.x1], [t.x1, q.x1]]) if (d - c > 5) k.mass(S(c, dicke, uk), S(d, dicke, uk), cm2(d - c), { ab: -26, seite: -1, g: 16 })
        const m = t.x0 > q.x0 + 5 ? t.x0 : t.x1; k.mass(S(m, dicke, uk), S(m, dicke, uk + t.h), cm(t.h), { ab: m === t.x0 ? -20 : 20, g: 16 })
        x = k.x1 + 130; unten = k.y1
      }
      text(o, 120, unten + 90, 'Der Rand sitzt bündig mit dem Holz der Öffnung, die Türzarge verdeckt ihn später.', { g: 18 })
      return unten + 110
    }]] : []),
    ...(kerbenVon(w, step, g).length ? [['Kerben', (y, nr) => kerbBild(w, step, exp, o, y, nr, g, [])]] : []),
    ...(folge.some((q) => q.dosen.length) ? [['Dosenlöcher', (y, nr) => {
      titel(o, String(nr), M, y + 40, 'Dosenlöcher, Durchmesser 6,8 cm', 'Von vorn gesehen, so wie die Platte später steht. Maße von der Plattenkante bis zur Lochmitte, vor dem Aufstellen sägen.')
      const mit = folge.filter((f) => f.dosen.length), alle = mit.map((q) => ({ q, ...lochMasse(q) }))
      let x = 190, unten = 0
      for (const { q, links, kante, reihen } of alle) {
        const xs = q.dosen.map((d) => d.m[0]), zo = reihen[0].z, von = links ? q.x0 : Math.min(...xs) - 110, bis = links ? Math.max(...xs) + 110 : q.x1, hb = 760, br = Math.min(alle.length > 2 ? 300 : 460, (bis - von) * hb / (zo + 130 - uk))
        const k = neben(o, exp, { t: `Platte ${q.nr}`, sub: `ab ${links ? 'linker' : 'rechter'} Kante`, tx: x, y: y + 95, ansicht, f: rand(von, uk, bis, zo + 130), w: br, h: hb, x, oben: 70 })
        sorten(k, [tafel(q)]); loecher(k, q)
        reihen.forEach((c, i) => {
          for (const v of c.xs) { const m = k.p(S(v, dicke, c.z)); linie(o, [m[0] - 9, m[1]], [m[0] + 9, m[1]], { farbe: AKZENT, w: 1.6 }); linie(o, [m[0], m[1] - 9], [m[0], m[1] + 9], { farbe: AKZENT, w: 1.6 }) }
          const [l, m] = links ? [kante, c.xs[0]] : [c.xs[0], kante]; k.mass(S(l, dicke, c.z + 50), S(m, dicke, c.z + 50), cm1(m - l), { ab: 12, g: 17 })
          const ze = links ? q.x0 : q.x1; k.mass(S(ze, dicke, uk), S(ze, dicke, c.z), cm(c.z - uk), { ab: (links ? 1 : -1) * (24 + (reihen.length - 1 - i) * 46) })
        })
        x = k.x1 + (links ? 150 : 200); unten = Math.max(unten, k.y1)
      }
      const zeilen = alle.flatMap(({ q, links, kante, reihen }) => reihen.map((c, i) => [i ? '' : String(q.nr), i ? '' : links ? 'links' : 'rechts', `${cm(c.z - uk)} cm`, c.xs.map((v) => cm1(Math.abs(v - kante))).join(' · ')]))
      const e = tabelle(o, 130, unten + 70, 'Alle Lochmitten', [['Platte', 90], ['ab Kante', 120], ['Höhe', 120, 'end'], ['  Abstand von der Kante in cm', 420]], zeilen.map((z) => [z[0], z[1], z[2], `  ${z[3]}`]), { g: 19, zh: 32 })
      const u = liste(o, 960, unten + 70, 'So geht es', [['Kreuz anzeichnen, dann mit der', 'Lochsäge 68 mm bohren'], ['von der Sichtseite her, ohne Druck:', 'So reißt der Karton nicht aus'], ['Dosen nebeneinander sitzen immer', '7,1 cm auseinander'], 'Rand der Dose liegt auf dem Karton'])
      return Math.max(e, u) + 30
    }]] : []),
    ['Schnitte', (y, nr) => {
      const paar = g.paare.find((q) => !q.kurz && (q.l === e || q.r === e)) || g.paare.find((q) => !q.kurz) || g.paare[0]
      let y1 = y, fx = 110
      if (paar) {
        const { x, l, r: q } = paar, nah = (f, z) => f.reihen.filter((c) => c.length > (z ? 6 : 0)).sort((c, d) => Math.abs(c[0].p[0] - x) - Math.abs(d[0].p[0] - x))[0], c1 = nah(l), c2 = nah(q), zh = c1.find((k0) => k0.p[2] > 900).p[2], U = X(x)
        const k = bild(o, exp, { nr, t: paar.kurz ? 'Stoß über der Tür' : 'Stoß auf dem Ständer', sub: `Waagerecht geschnitten, ${vorn ? 'ihr steht unten' : 'ihr steht oben'}. Maße in cm.`, y, ansicht: V.oben, f: vorn ? [U - 110, -tief - 45, U + 110, 30] : [U - 110, -tief - 18, U + 110, 45], w: 640, h: 520, x: 110 })
        sorten(k, b(alt), { schnitt: zh }).zeichne(b(wolle), { schnitt: zh, farbe: WOLLE }).zeichne(b(holz), { schnitt: zh, farbe: ['#ecd0a0', C.jetztRand] }); sorten(k, pl, { schnitt: zh }).zeichne([l.s.b, q.s.b], { schnitt: zh, farbe: ['#36424d', '#1d252c'], tol: 12 })
        const st = [...auflage, ...g.kurz].find((f) => f.x0 < x - 5 && f.x1 > x + 5), xs = [c1, c2].map((c) => c[0].p[0]), name = paar.kurz ? 'Füllholz' : 'Ständer'
        k.mass(S(st.x0, -tief, zh), S(st.x1, -tief, zh), `${cm(st.x1 - st.x0)}  ${name}`, { ab: vorn ? 26 : -64, seite: vorn ? 1 : -1 })
        k.mass(S(xs[0], dicke, zh), S(x, dicke, zh), cm(Math.abs(x - xs[0])), { ab: vorn ? -34 : 34, seite: vorn ? -1 : 1 }).mass(S(x, dicke, zh), S(xs[1], dicke, zh), cm(Math.abs(xs[1] - x)), { ab: vorn ? -34 : 34, seite: vorn ? -1 : 1 })
        k.label(P(U - 70, tief / 2, zh), wolle.length && g.seite2 ? 'Mineralwolle' : 'offenes Feld', { g: 17 }).label(P(U, tief / 2, zh), name, { g: 17 })
        y1 = k.y1; fx = 940
      }
      const m = folge.find((q) => !q.tuer) || e, xz = m.tuer ? (m.tuer.x0 - m.x0 > 100 ? (m.x0 + m.tuer.x0) / 2 : (m.x1 + m.tuer.x1) / 2) : m.x - 20, zu = X(xz), fo = (paar ? neben : bild)(o, exp, { nr, t: 'Unterkante auf Klötzen', sub: vorn ? 'Senkrecht geschnitten, ihr steht rechts.' : 'Senkrecht geschnitten, ihr steht links.', tx: fx, y, ansicht: V.quer, f: vorn ? [-30, -90, tief + 150, 330] : [-150, -90, tief + 30, 330], w: 440, h: 620, x: fx, oben: 60 }), a = { schnitt: -zu }
      flaeche(o, fo, [P(zu, -150, roh), P(zu, tief + 150, roh), P(zu, tief + 150, -90), P(zu, -150, -90)], BETON, '#8f8a83', 1.6)
      fo.zeichne(w.umfeld('QMB'), { ...a, farbe: ['#b7b2aa', '#77726a'] }).zeichne(b(w.bis('BP')), { ...a, farbe: ['#ecd0a0', C.jetztRand] }).zeichne(b(wolle), { ...a, farbe: WOLLE }); sorten(fo, b(alt), a); sorten(fo, pl, a)
      fo.schnur(S(X(zu), dicke, okff), S(X(zu), 145, okff), { w: 2.4 }).label(S(X(zu), 85, okff), 'später Fußboden', { dy: -14, g: 16, farbe: '#1d5fa8' })
      fo.mass(S(X(zu), 42, roh), S(X(zu), 42, uk), cm(uk - roh), { ab: 0 })
      fo.label(P(zu, tief / 2, 40), 'Schwelle', { g: 16 }).label(P(zu, tief / 2, 120), 'Schwelle', { g: 16 }).label(P(zu, tief / 2, -60), 'Bodenplatte', { g: 16 })
      return Math.max(y1, fo.y1) + 60
    }],
    ['Schrauben', (y, nr) => {
      const q = [...folge].sort((p, r) => !!p.tuer - !!r.tuer || r.br - p.br)[0], k = bild(o, exp, { nr, t: `Schrauben in Platte ${q.nr}`, sub: 'Gezeigt ist das untere Stück. Nach oben geht es genauso weiter.', y, ansicht, f: rand(q.x0 - 20, uk - 20, q.x1 + 20, uk + 900), w: 820, h: 640, x: 170 })
      sorten(k, [tafel(q)]).zeichne([q.s.b], { farbe: ['#36424d', '#1d252c'], kreise: true })
      auflage.filter((f) => f.x > q.x0 - 5 && f.x < q.x1 + 5).forEach((f) => k.schnur(S(f.x, dicke, uk), S(f.x, dicke, uk + 900), { farbe: '#a79c90', w: 1.6, strich: '9 7' }))
      const l = q.voll[0]; k.mass(S(q.x0, dicke, uk), S(q.x0, dicke, l[0].p[2]), cm(l[0].p[2] - uk), { ab: 30 }).mass(S(q.x0, dicke, l[0].p[2]), S(q.x0, dicke, l[1].p[2]), cm(l[1].p[2] - l[0].p[2]), { ab: 30 }).mass(S(q.x0, dicke, l[1].p[2]), S(q.x0, dicke, l[2].p[2]), cm(l[2].p[2] - l[1].p[2]), { ab: 30 })
      const xs = q.voll.map((r) => r[0].p[0]); for (let i = 1; i < xs.length; i++) k.mass(S(xs[i - 1], dicke, uk), S(xs[i], dicke, uk), cm(xs[i] - xs[i - 1]), { ab: -30, seite: -1, g: 16 })
      liste(o, k.x1 + 100, k.y0 + 30, 'Fertig, wenn', [`je Ständer ${l.length} Schrauben, höchstens 25 cm Abstand`, ...(tueren.length ? [['über der Tür rundum am Holz', 'verschraubt']] : []), ['kein Kopf steht vor und kein', 'Karton ist gerissen'], 'keine Schraube im Rähm', 'keine Lücke am Stoß', 'Klötze wieder herausgezogen', ...(g.seite2 ? [['noch nicht gespachtelt: erst muss', 'der Estrich trocken sein']] : [['andere Seite offen gelassen']])], { haken: true })
      return k.y1 + 60
    }],
  ])
}

/* ── Innenwand 10: Mineralwolle im Hohlraum ── */
function hohlraum(w, step, exp) {
  const { P, V, im, b, lang, tief, H } = w, o = [], erste = w.bis('GKP')[0], vorn = !erste || erste.s0 < tief / 2, S = wandSeite(w, vorn), f = im('DGF').map(S.lage).sort((p, q) => p.x - q.x), holz = w.bis(...HOLZ, 'GKL', 'GKZ'), gk = w.bis('GKP')
  return fertig(step, o, [
    ['Plan', (y, nr) => {
      const k = bild(o, exp, { nr, t: `${w.modul}, offene Seite: ${f.length} Felder`, sub: 'Nummern wie in der Zuschnittliste.', y, ansicht: vorn ? V.innen : V.aussen, f: vorn ? [-60, -40, lang + 60, H + 40] : [-lang - 60, -40, 60, H + 40], w: 860, h: 760, x: 120 })
      k.zeichne(b(f), { farbe: WOLLE }).zeichne(b(holz))
      f.forEach((q, i) => { k.nr(S.S(q.x, 0, q.z0 + (q.z1 - q.z0) * 0.5), i + 1, { r: 18 }); k.mass(S.S(q.x0, 0, 0), S.S(q.x1, 0, 0), cm(q.br), { ab: -28, seite: -1, g: 16 }) })
      const e = tabelle(o, k.x1 + 80, k.y0 + 20, 'Mineralwolle zuschneiden', [['Feld', 70], ['Feld lichte', 190, 'end'], ['Zuschnitt', 200, 'end']], f.map((q, i) => [String(i + 1), `${cm(q.br)} × ${cm(q.z1 - q.z0)}`, `${cm(q.br + 10)} × ${cm(q.z1 - q.z0 + 10)}`]), { g: 19, zh: 32 })
      text(o, k.x1 + 86, e + 24, `alles ${cm(tief)} cm dick, 1 cm Übermaß ist eingerechnet`, { g: 17 })
      return k.y1 + 70
    }],
    ['Schnitt', (y, nr) => {
      const zh = 1200, k = bild(o, exp, { nr, t: 'Waagerechter Schnitt: so sitzt die Wolle', sub: `Sie füllt das Feld ganz und liegt hinten am Gipskarton an. Ihr steht ${vorn ? 'unten' : 'oben'}.`, y, ansicht: V.oben, f: [-40, -tief - 50, Math.min(lang, 1500), 50], w: 1380, h: 340, x: 110 })
      k.zeichne(b(f), { schnitt: zh, farbe: WOLLE }).zeichne(b(holz), { schnitt: zh, farbe: ['#dfb778', C.jetztRand] }).zeichne(b(gk), { schnitt: zh, farbe: gk.length ? GK(gk[0].b) : WOLLE })
      k.mass(P(0, 0, zh), P(0, tief, zh), cm(tief), { ab: 26 })
      return liste(o, 110, k.y1 + 90, 'Prüfen, bevor die Wand zugeht', ['Leitungen fotografiert und abgenommen', 'kein Spalt an Ständern, Schwelle und Rähm', 'nichts steht über, nichts ist gestaucht', 'Wolle ist trocken'], { haken: true }) + 10
    }],
  ])
}

/* ── Innenwand 05: Elektroleitungen ── */
const KABEL = [['#5b93cf', '#1d5fa8'], ['#e08a55', '#a94713'], ['#74b080', '#2b6e3a'], ['#b38bc9', '#6d3f8c'], ['#d9b440', '#80620c'], ['#5fb3b3', '#1d6b6b'], ['#d9829b', '#97304f'], ['#9a9a9a', '#444444'], ['#a5b84f', '#5c6b12'], ['#b08968', '#5e3b1c']], NYLON = ['#7d868c', '#2f363b']
/** Text in Zeilen von höchstens n Zeichen */
const umbruch = (t, n) => t.split(' ').reduce((z, v) => { if (z.length && (z[z.length - 1] + ' ' + v).length <= n) z[z.length - 1] += ` ${v}`; else z.push(v); return z }, [])

/** Kerben im Rähm: Ansicht, Schnitt und Lage; seite = wandSeite, von der aus gesägt wird */
function kerbBild(w, step, exp, o, y, nr, seite, kabel, farbe) {
  const { P, V, b, lang, tief, H } = w, { S, X, vorn } = seite, kerben = kerbenVon(w, step, seite), holz = w.bis(...HOLZ, 'GKL', 'GKZ'), gk = w.bis('GKP').filter((q) => (vorn ? q.s0 < tief / 2 : q.s0 > tief / 2))
  const ansicht = vorn ? V.innen : V.aussen, rand = (x0, z0, x1, z1) => (vorn ? [x0, z0, x1, z1] : [x0 - lang, z0, x1 - lang, z1])
  const laeuft = (q, k) => k.p.some((p) => { const t = seite.T(p); return t[0] > q.x0 && t[0] < q.x1 && t[2] > q.z0 && t[2] < q.z1 && t[1] < 0 && t[1] > -q.tief })
  const q = kerben.find((c) => kabel.some((k) => laeuft(c, k))) || kerben[0], k1 = kabel.find((k) => laeuft(q, k)), st = w.bis(...STAENDER).map(seite.lage).sort((c, d) => Math.abs(c.x - q.x) - Math.abs(d.x - q.x))[0], links = q.x0 < st.x
  const k = bild(o, exp, { nr, t: kerben.length > 1 ? `${kerben.length} Kerben am Rähm` : 'Kerbe am Rähm', sub: `${kerben.length > 1 ? 'Alle gleich, immer' : 'Sie sitzt'} direkt neben dem Ständer. Maße in cm.`, y, ansicht, f: rand(q.x0 - 130, q.z0 - 130, q.x1 + 130, H + 25), w: 480, h: 480, x: 130 })
  k.zeichne(b(holz), { farbe: ['#ecd0a0', C.jetztRand] })
  for (const c of kerben) { const a = k.p(S(c.x0, 0, c.z1)), e = k.p(S(c.x1, 0, c.z0)); if (a[0] > k.x0 && e[0] < k.x1) rect(o, a[0], a[1], e[0], e[1], '#b98a4e', C.jetztRand, 1.6) }
  k.mass(S(q.x0, 0, q.z1), S(q.x1, 0, q.z1), cm(q.x1 - q.x0), { ab: 16 }).mass(S(links ? q.x0 : q.x1, 0, q.z0), S(links ? q.x0 : q.x1, 0, q.z1), cm(q.z1 - q.z0), { ab: links ? 30 : -30 }).label(S(q.x - 95, 0, H - 40), 'Rähm', { g: 17 }).label(S(st.x, 0, q.z0 - 70), 'Ständer', { g: 17 })
  const u = X(q.x), n = neben(o, exp, { t: 'Schnitt durch die Kerbe', sub: `${k1 ? 'So kommt das Kabel ins Feld. ' : ''}${vorn ? 'Ihr steht rechts.' : 'Ihr steht links.'}`, tx: 700, y, ansicht: V.quer, f: vorn ? [-40, q.z0 - 130, tief + 60, H + 25] : [-60, q.z0 - 130, tief + 40, H + 25], w: 480, h: 480, x: 700, oben: 60 }), c = { schnitt: -u }
  n.zeichne(b(gk), { ...c, farbe: gk.length ? GK(gk[0].b) : WOLLE }).zeichne(b(w.bis('TP')), { ...c, farbe: ['#ecd0a0', C.jetztRand] })
  if (k1) {
    const zug = k1.p.map((p) => seite.T(p)).filter((p) => Math.abs(p[0] - q.x) < 60 && p[2] > q.z0 - 140).map((p) => n.p(P(u, vorn ? tief + p[1] : -p[1], p[2])).map((v) => v.toFixed(1)).join(','))
    for (const [f, d] of [[farbe(k1)[1], k1.d * n.s], [farbe(k1)[0], k1.d * n.s - 4]]) o.push(`<polyline points="${zug.join(' ')}" fill="none" stroke="${f}" stroke-width="${d.toFixed(1)}" stroke-linejoin="round"/>`)
  }
  const auf = (t) => (vorn ? tief + t : -t)
  n.mass(P(u, auf(-q.tief), q.z0), P(u, auf(0), q.z0), cm(q.tief), { ab: -110, seite: -1 }).label(P(u, auf(-65), H - 45), 'Rähm', { g: 17 })
  const e = tabelle(o, 1230, y + 90, 'Lage ab linkem Rahmenende', [['Kerbe', 80], ['von', 90, 'end'], ['bis', 90, 'end']], kerben.map((v, i) => [String(i + 1), cm1(v.x0), cm1(v.x1)]), { g: 19, zh: 32 })
  return Math.max(k.y1, n.y1, e) + 70
}

function leitungen(w, step, exp) {
  const { V, b, lang, tief, H } = w, o = [], g = leitungenVon(w, step, exp), { S, X, vorn, kabel, schellen, kerben, plaetze } = g, roh = -15
  const ansicht = vorn ? V.innen : V.aussen, rand = (x0, z0, x1, z1) => (vorn ? [x0, z0, x1, z1] : [x0 - lang, z0, x1 - lang, z1]), holz = w.bis(...HOLZ, 'GKL', 'GKZ'), gk = w.bis('GKP'), fk = (k) => KABEL[kabel.indexOf(k) % KABEL.length]
  const hoch = (z) => cm(z - roh), breit = kabel.length > 1
  const vorne = schellen.filter((q) => q.oben && !q.hinten).sort((p, q) => p.p[0] - q.p[0]), hinten = schellen.filter((q) => q.oben && q.hinten).sort((p, q) => q.p[0] - p.p[0])
  const saeulen = []
  for (const q of schellen.filter((c) => !c.oben).sort((p, c) => p.p[0] - c.p[0])) { const l = saeulen.find((c) => Math.abs(c[0].p[0] - q.p[0]) < 25); if (l) l.push(q); else saeulen.push([q]) }
  const platzBei = (x) => plaetze.filter((q) => Math.abs(q.x - x) < 420).sort((p, q) => Math.abs(p.x - x) - Math.abs(q.x - x))[0]
  return fertig(step, o, [
    ['Verlegeplan', (y, nr) => {
      const k = bild(o, exp, { nr, t: `${w.modul}, von der offenen Seite: ${kabel.length} Kabel, ${schellen.length} Schellen`, sub: `So steht ihr davor.${hinten.length ? ' Gestrichelt = Kabel auf der anderen Seite, im Nebenraum.' : ''}`, y, ansicht, f: rand(-60, -40, lang + 60, H + 60), w: breit ? 1380 : 500, h: breit ? 760 : 700, x: 130, oben: 90 })
      k.zeichne(b(holz))
      for (const c of kabel) {
        const p = c.p.map((q) => ({ v: k.p(q), h: g.T(q)[1] < -tief })); let i = 0
        while (i < p.length - 1) { let j = i + 1; while (j < p.length - 1 && p[j].h === p[i].h) j++; o.push(`<polyline points="${p.slice(i, j + 1).map((q) => q.v.map((v) => v.toFixed(1)).join(',')).join(' ')}" fill="none" stroke="${fk(c)[1]}" stroke-width="4" stroke-linejoin="round"${p[i].h ? ' stroke-dasharray="9 6"' : ''}/>`); i = j }
      }
      for (const q of plaetze) {
        for (const d of q.dosen) { const c = k.p(S(d.p[0], 0, d.p[2])); kreis(o, c[0], c[1], Math.max(8, 34 * k.s), q.offen ? C.papier : 'none', AKZENT, 2.4) }
        const l = q.reihen[q.reihen.length - 1].z; k.nr(S(q.x, 0, l - 150), q.nr, { r: 15, fill: AKZENT })
      }
      // Kabelnamen: am senkrechten Stück, sonst am Rähm, der Reihe nach versetzt
      kabel.forEach((c, i) => { const f = [0.5, 0.4, 0.6][i % 3], t = c.p.map((p) => g.T(p)), senk = t.slice(1).map((q, j) => [t[j], q]).filter(([p, q]) => Math.abs(p[0] - q[0]) < 4 && Math.abs(p[2] - q[2]) > 500).sort((p, q) => Math.abs(q[0][2] - q[1][2]) - Math.abs(p[0][2] - p[1][2]))[0]; const n = saeulen.filter(() => senk).length && senk ? kabel.slice(0, i).filter((d) => d.lx != null && Math.abs(d.lx - senk[0][0]) < 260).length : 0; if (senk) { c.lx = senk[0][0]; k.label(S(senk[0][0], 0, 2250 - n * 230), c.name, { dx: n % 2 ? -24 : 24, g: 18, farbe: fk(c)[1], fett: true }) } else { const q = g.T(c.at(c.l * f)); k.label(S(q[0], 0, q[2]), c.name, { dy: -26, g: 18, farbe: fk(c)[1], fett: true }) } })
      const tx = breit ? 130 : k.x1 + 70, ty = breit ? k.y1 + 60 : k.y0, tb = 1470 - tx, wz = breit ? 72 : Math.floor((tb - 330) / 10)
      const zeilen = kabel.flatMap((c) => umbruch(c.zweck ? c.zweck.replace(/^./, (v) => v.toUpperCase()) : '', wz).map((z, i) => (i ? ['', '', '', '', z] : [c.name, c.b.buchstabe, c.art, `${cm(Math.round(c.l / 10) * 10)} cm`, z])))
      let e = tabelle(o, tx + 26, ty, 'Kabel in dieser Wand', [['', 55], ['Teil', 60], ['Art', 150], ['Länge hier', 110, 'end'], ['wofür', Math.min(tb - 401, 800)]], zeilen, { g: 18, zh: 30 })
      zeilen.forEach((z, i) => { if (z[0]) linie(o, [tx + 2, ty + 36 + 30 * (i + 1) + 3], [tx + 20, ty + 36 + 30 * (i + 1) + 3], { farbe: fk(kabel.find((c) => c.name === z[0]))[1], w: 6 }) })
      if (plaetze.length) e = tabelle(o, tx + 26, e + 40, 'Dosenplätze', [['Nr.', 55], ['Seite', 130], ['Höhe ab Rohplatte', 180, 'end'], ['  Geräte, von oben nach unten', breit ? 460 : tb - 391]], plaetze.map((q) => [String(q.nr), q.offen ? 'offene' : 'Nebenraum', q.reihen.map((c) => hoch(c.z)).join(' / ') + ' cm', `  ${q.was}`]), { g: 18, zh: 30 })
      return Math.max(k.y1, liste(o, tx + 26, e + 40, 'Beim Zuschneiden', [...(plaetze.length ? ['an jeder Dose 20 cm zugeben und erst nach dem Einlegen kürzen'] : []), ...(g.lose.length ? [['Enden, die über diese Wand hinauslaufen, nicht abschneiden: Ein Kabel', 'geht immer am Stück von Dose zu Dose oder bis zum Zählerschrank']] : [])])) + 40
    }],
    ['Schellen', (y, nr) => {
      titel(o, String(nr), M, y + 40, 'Wo die Schellen sitzen', `Mitte der Schelle. ${vorne.length ? `Am Rähm ${cm(H - vorne[0].p[2])} cm unter dessen Oberkante${vorne.some((q) => Math.abs(q.p[2] - vorne[0].p[2]) > 4) || hinten.some((q) => Math.abs(q.p[2] - vorne[0].p[2]) > 4) ? ', wenn nichts anderes dabeisteht' : ''}.` : ''} Gemessen ab dem linken Rahmenende, von der Seite aus, auf der ihr steht.`)
      const ref = (vorne[0] || hinten[0]).p[2], tab = [], sp = [['Nr.', 55], ['ab links', 110, 'end'], ['Kabel', 80, 'end'], ['', 90, 'end']]
      const packe = (t, l, x) => { const n = Math.max(1, Math.ceil(l.length / 16)), je = Math.ceil(l.length / n); for (let i = 0; i < n; i++) tab.push([i ? `${t} (weiter)` : t, sp, l.slice(i * je, (i + 1) * je).map((q, j) => [String(i * je + j + 1), `${cm2(Math.round(x(q)))} cm`, q.k.name, Math.abs(q.p[2] - ref) > 4 ? `−${cm(H - q.p[2])} cm` : ''])]) }
      if (vorne.length) packe('Rähm, offene Seite', vorne, (q) => q.p[0])
      if (hinten.length) packe('Rähm, Plattenseite', hinten, (q) => lang - q.p[0])
      for (const l of saeulen) { const q = platzBei(l[0].p[0]); tab.push([`Ständer bei ${cm2(Math.round(l[0].p[0]))} cm${q ? `, ${q.name}` : ''}`, [['Höhe ab Rohplatte', 200, 'end'], ['Kabel', 100, 'end']], l.sort((c, d) => d.p[2] - c.p[2]).map((d) => [`${hoch(d.p[2])} cm`, d.k.name])]) }
      const unten = [y + 130, y + 130, y + 130, y + 130]
      for (const [t, s, z] of tab) { const i = unten.indexOf(Math.min(...unten)); unten[i] = tabelle(o, 110 + i * 365, unten[i], t, s, z, { g: 18, zh: 29 }) + 40 }
      if (tab.some((t) => t[1] === sp && t[2].some((z) => z[3]))) text(o, 116, Math.max(...unten) - 4, 'Letzte Spalte: so weit unter der Oberkante des Rähms, weil dort zwei Kabel übereinander laufen.', { g: 17 })
      return Math.max(...unten) + 20
    }],
    ...(kerben.length ? [['Kerben', (y, nr) => kerbBild(w, step, exp, o, y, nr, g, kabel, fk)]] : []),
    [saeulen.length ? 'Am Ständer' : 'Prüfen', (y, nr) => {
      let y1 = y + 80, fx = 110
      // Ständer mit den meisten Kabeln, auf der Höhe geschnitten, auf der alle laufen
      const s = saeulen.flatMap((l) => {
        const sp = [...new Set(l.map((q) => q.k))].map((c) => l.filter((q) => q.k === c)).map((q) => ({ q, von: Math.min(...q.map((d) => d.p[2])), bis: Math.max(...q.map((d) => d.p[2])) }))
        return sp.map(({ von, bis }) => { const zh = (von + bis) / 2 + 1; return { l, zh, je: sp.filter((d) => d.von < zh && d.bis > zh).map((d) => d.q) } })
      }).sort((p, q) => q.je.length - p.je.length)[0]
      if (s) {
        const { je, zh } = s, xs = s.l[0].p[0], st = g.staender.slice().sort((c, d) => Math.abs(c.x - xs) - Math.abs(d.x - xs))[0], U = X(xs), r = st.x < xs ? 1 : -1, c = je.map((l) => l[0]).sort((p, q) => q.p[1] - p.p[1])
        const k = bild(o, exp, { nr, t: c.length > 1 ? `${c.length} Kabel an der Ständerseite` : 'Kabel an der Ständerseite', sub: `Waagerecht geschnitten, ${vorn ? 'ihr steht unten' : 'ihr steht oben'}. Maße in cm bis Kabelmitte.`, y, ansicht: V.oben, f: vorn ? [U - 90, -tief - 40, U + 90, 30] : [U - 90, -tief - 30, U + 90, 40], w: 640, h: 560, x: 110 })
        k.zeichne(b(gk), { schnitt: zh, farbe: gk.length ? GK(gk[0].b) : WOLLE }).zeichne(b(holz), { schnitt: zh, farbe: ['#ecd0a0', C.jetztRand] })
        for (const q of c) { const m = k.p(S(q.p[0], q.p[1], zh)), an = k.p(S(q.p[0] - r * 9, q.p[1], zh)); rect(o, Math.min(m[0], an[0]), m[1] - 11 * k.s, Math.max(m[0], an[0]), m[1] + 11 * k.s, NYLON[0], NYLON[1], 1.4); kreis(o, m[0], m[1], (q.k.d / 2) * k.s, fk(q.k)[0], fk(q.k)[1], 2); k.label(S(q.p[0] + r * 13, q.p[1], zh), q.k.name, { g: 16, farbe: fk(q.k)[1], fett: true }) }
        const xm = xs + r * 34, t = [0, ...c.map((q) => q.p[1])]; for (let i = 1; i < t.length; i++) if (t[i - 1] - t[i] > 3) k.mass(S(xm, t[i - 1], zh), S(xm, t[i], zh), cm(t[i - 1] - t[i]), { ab: 0 })
        k.label(S(st.x, -tief / 2, zh), 'Ständer', { g: 17 }); y1 = k.y1; fx = 880
      } else titel(o, String(nr), M, y + 40, 'Vor dem Weiterbauen prüfen')
      const e = liste(o, fx, y + 160, 'Fertig, wenn', ['jede Schelle hörbar eingerastet ist', ['kein Kabel auf einer Holzkante', 'aufliegt oder geknickt ist'], ...(s ? [['jedes Kabel flach an der Ständerseite', 'liegt: Die Schrauben der Platten', 'gehen später nur in die Ständermitte']] : []), ['jedes Ende beschriftet ist, zum', `Beispiel ${w.modul} ${kabel[0].name}`], 'alles mit Zollstock fotografiert ist', 'der Elektrobetrieb zugestimmt hat'], { haken: true })
      return Math.max(y1, e) + 60
    }],
  ])
}

/** Latten vor der OSB, Kabel dazwischen (ebeneRegie.js). Ein Bild je Dosenplatz, eine Tabelle je Kabelstück. */
const LATTE = ['#e6d3b0', '#8a6a3c'], LEISE = ['#f3e7cf', '#cbb58f']
function installationsebene(w, step, exp) {
  const { V, b, tief, H, P } = w, o = [], g = ebeneVon(w, step, exp), { latten, ganz, kabel, schellen, plaetze, raeume, dick, reihe } = g, roh = -15, G = g.P
  const hoch = (z) => cm(z - roh), fk = (k) => KABEL[kabel.indexOf(k) % KABEL.length], holz = w.bis(...HOLZ), osb = w.bis('PI'), L = latten[0].b.buchstabe, S = latten[0].s.b.buchstabe
  const uk = ganz[0].z0, ganzCm = (z) => `${Math.round((z - roh) / 10)} cm`, an = (v, ...r) => exp.bauteile.filter((q) => r.includes(q.rolle)).map(v.ort).filter((q) => q.s0 > v.tief - 5 && q.s1 < v.tief + 60).map((q) => q.b), alleOsb = an(w, 'PI')
  const sichtbar = raeume.map((r) => r.ab.u).filter((u) => u > g.lo - 1200 && u < g.hi + 1200), x0 = Math.min(g.lo, ...sichtbar) - 60, x1 = Math.max(g.hi, ...sichtbar) + 60
  /** Kabelweg als Linie, nur der Teil an der Wand v und im Bild */
  const weg = (k, c, v = w) => {
    const q = c.p.map((p) => ({ e: k.p(p), da: v.Q(p)[1] < v.tief + 400 })), d = Math.max(c.d * k.s, 3)
    for (let i = 1; i < q.length; i++) {
      if (!q[i].da || !q[i - 1].da) continue
      const [a, z] = [q[i - 1].e, q[i].e]; let t0 = 0, t1 = 1
      for (const [j, lo, hi] of [[0, k.x0, k.x1], [1, k.y0, k.y1]]) { const l = z[j] - a[j]; if (Math.abs(l) < 1e-6) { if (a[j] < lo || a[j] > hi) t1 = -1; continue } const x = [(lo - a[j]) / l, (hi - a[j]) / l]; t0 = Math.max(t0, Math.min(...x)); t1 = Math.min(t1, Math.max(...x)) }
      if (t0 < t1) o.push(`<line x1="${(a[0] + (z[0] - a[0]) * t0).toFixed(1)}" y1="${(a[1] + (z[1] - a[1]) * t0).toFixed(1)}" x2="${(a[0] + (z[0] - a[0]) * t1).toFixed(1)}" y2="${(a[1] + (z[1] - a[1]) * t1).toFixed(1)}" stroke="${fk(c)[1]}" stroke-width="${d.toFixed(1)}" stroke-linecap="round"/>`)
    }
  }
  const dosenKreise = (k, p, r = 34) => p.dosen.forEach((u) => { const c = k.p(G(u, 0, p.z)); kreis(o, c[0], c[1], Math.max(6, r * k.s), C.papier, AKZENT, 2.2) })
  const wolle = w.bis('DAE', 'DGF').filter((q) => q.lage || q.teile).map(w.ort)
  const neben_ = (kabel.length && ganz.find((q) => !q.band && schellen.some((c) => c.hier && !c.oben && Math.abs(q.u - c.p[0]) < 80))) || ganz.find((q) => !q.band && q.holz && [-120, 120].every((d) => wolle.some((o) => o.s0 < q.u + d && o.s1 > q.u + d))) || ganz.find((q) => !q.band && q.holz) || ganz[0]
  const wo = (q) => (q.band ? 'auf Klebeband' : q.l < 2400 ? `${{ seitlich: 'neben', unten: 'unter', oben: 'über' }[stelle(q)]} ${latten.some((c) => c.l < 2400 && stelle(c) === 'unten') ? 'dem Fenster' : 'der Tür'}` : q.u1 > w.lang + 5 || q.u0 < -5 ? 'auf dem Wandstoß' : '')
  const wand = (r) => (r.ab.m.art === 'AW' ? 'Raumecke' : r.ab.m.id)
  return fertig(step, o, [
    ['Verlegeplan', (y, n) => {
      const k = bild(o, exp, { nr: n, t: `${w.modul} von innen: ${latten.length} Latten 40 × 60 (${L})`, sub: raeume.length > 1 ? 'Diese Wand steht vor zwei Räumen. In jedem Raum ab seiner eigenen Ecke messen, bis Lattenmitte, in cm.' : `Maße ${raeume[0].ab.m.art === 'AW' ? 'ab der Raumecke' : `ab der Innenwand ${raeume[0].ab.m.id}`} bis Lattenmitte, in cm.`, y, ansicht: V.innen, f: [x0, -60, x1, H + 40], w: 700, h: 780, x: 150, oben: 60 })
      k.zeichne(b(osb), { farbe: LEISE }).zeichne(b(latten), { farbe: LATTE })
      for (const p of plaetze) if (p.dosen[0] > x0 && p.dosen[p.n - 1] < x1) dosenKreise(k, p)
      for (const q of latten) k.nr(G(q.u, 0, q.l > 2400 ? 1650 : stelle(q) === 'seitlich' ? 1900 : (q.z0 + q.z1) / 2), q.nr, { r: 13 })
      let tiefe = 0
      for (const r of raeume) {
        const us = [...new Set(r.latten.map((q) => Math.round(q.u)))].sort((p, q) => r.von(p) - r.von(q)), da = sichtbar.includes(r.ab.u); tiefe = Math.max(tiefe, us.length)
        if (da) { k.schnur(P(r.ab.u, tief, -50), P(r.ab.u, tief, H + 20), { farbe: C.mass, strich: '4 5' }); us.forEach((u, i) => k.mass(P(r.ab.u, tief, -50), P(u, tief, -50), cm2(Math.round(r.von(u))), { ab: -30 - i * 34, seite: -1, g: 17 })) }
        else us.slice(1).forEach((u, i) => k.mass(P(us[i], tief, -50), P(u, tief, -50), cm2(Math.abs(u - us[i])), { ab: -30, seite: -1, g: 17 }))
      }
      const fern = raeume.filter((r) => !sichtbar.includes(r.ab.u))
      const tx = Math.max(k.x1 + 80, 850), e = tabelle(o, tx, k.y0, 'Latten, von links', [['Nr.', 50], ['Mitte', 90, 'end'], ['ab', 130], ['Länge', 105, 'end'], ['Schr.', 65, 'end'], ['', 190]], latten.map((q) => [String(q.nr), cm2(Math.round(q.raum.von(Math.round(q.u)))), wand(q.raum), `${cm(q.l)} cm`, String(q.koepfe.length), `  ${wo(q)}`]), { g: 18, zh: 30 })
      const e3 = liste(o, tx, e + 40, 'So geht es', ['Mitten unten und oben anzeichnen', ...(fern.length ? [[`Die Ecke zur Innenwand ${fern[0].ab.m.id} liegt außerhalb`, 'des Bildes: Maße aus der Tabelle nehmen']] : []), ['Unterkante aller langen Latten:', `${hoch(uk)} cm über der Rohplatte`], ...(latten.some((q) => q.band) ? [['Latten auf Klebeband: dahinter steht', 'kein Ständer']] : []), ...(plaetze.some((p) => p.dosen[0] > x0 && p.dosen[p.n - 1] < x1) ? [['Kreise = Dosenplätze,', 'siehe nächste Bilder']] : [])])
      return Math.max(k.y1 + 60 + tiefe * 34, e3) + 20
    }],
    ['Latte und Schnitt', (y, n) => {
      const q = neben_, zh = q.koepfe[2].z, um = q.u, r = q.raum.ab.r
      const k = bild(o, exp, { nr: n, t: 'So sitzt die Latte', sub: `Waagerecht geschnitten auf Höhe einer Schraube, ihr steht unten. Maße in cm.`, y, ansicht: V.oben, f: [um - 170, -tief - 85, um + 170, 25], w: 780, h: 700, x: 110 })
      k.zeichne(b(w.bis('DAE', 'DGF')), { schnitt: zh, farbe: WOLLE }).zeichne(b(holz), { schnitt: zh, farbe: ['#ecd0a0', C.jetztRand] }).zeichne(b(osb), { schnitt: zh, farbe: OSBF }).zeichne([q.b], { schnitt: zh, farbe: LATTE })
      const spitze = G(um, dick - 100, zh), kopf = G(um, dick, zh); linie(o, k.p(kopf), k.p(spitze), { farbe: STAHL[1], w: 5 })
      const kp = k.p(kopf); linie(o, [kp[0] - 6 * k.s, kp[1]], [kp[0] + 6 * k.s, kp[1]], { farbe: STAHL[1], w: 5 })
      const hier = kabel.flatMap((c) => c.steig.filter((t) => t.latte.b === q.b)).filter((t) => t.schellen[0].p[2] > zh === t.schellen[t.schellen.length - 1].p[2] < zh || t.schellen.length > 4)
      hier.forEach((t, i) => { const d = t.schellen[0], m = k.p(G(d.p[0], d.p[1], zh)), l = t.links ? -1 : 1; kreis(o, m[0], m[1], (t.k.d / 2) * k.s, fk(t.k)[0], fk(t.k)[1], 2); k.hin(G(d.p[0], d.p[1], zh), l * 70, 62 + i * 40, i ? `Kabel ${t.k.name}` : `Kabel ${t.k.name} an der Lattenseite`) })
      k.mass(G(um - 30, dick, zh), G(um + 30, dick, zh), cm(g.breit), { ab: -30, seite: -1 }).mass(G(um - 30, 0, zh), G(um - 30, dick, zh), cm(dick), { ab: 30 })
      const os = hier.length ? (hier[0].links ? 1 : -1) : -r; k.hin(G(um + os * 55, -7, zh), os * 110, 120, 'OSB, dicht').hin(G(um, -40, zh), 60, -60, ['Schraube 6 × 100', `${cm(100 - dick - 15)} cm tief im Ständer`], { chip: S })
      const k2 = neben(o, exp, { t: 'Eine lange Latte', sub: 'von vorn', y, ansicht: V.innen, f: [q.u - 200, roh - 20, q.u + 200, q.z1 + 60], w: 330, h: 820, x: 1130 })
      k2.zeichne([q.b], { farbe: LATTE }); const kl = [G(q.u - 30, 0, roh), G(q.u + 30, 0, uk)].map((v) => k2.p(v)); rect(o, kl[0][0], kl[0][1], kl[1][0], kl[1][1], '#fff', '#8a6a3c', 1.4, 'stroke-dasharray="5 4"')
      for (const c of q.koepfe) { const m = k2.p(G(q.u, dick, c.z)); kreis(o, m[0], m[1], 4.5, STAHL[1], '#fff', 1) }
      q.koepfe.slice(1).forEach((c, i) => k2.mass(G(q.u + 30, 0, q.koepfe[i].z), G(q.u + 30, 0, c.z), cm(c.z - q.koepfe[i].z), { ab: -34, g: 17, seite: 1 }))
      k2.mass(G(q.u - 30, 0, uk), G(q.u - 30, 0, q.z1), cm(q.l), { ab: 34 }).hin(G(q.u - 30, 0, (uk + roh) / 2), -60, 0, [`Klötze ${hoch(uk)} cm`, 'später wieder raus'])
      k2.hin(G(q.u, 0, q.koepfe[q.koepfe.length - 1].z), 60, -46, [`je ${cm(q.koepfe[0].z - uk)} cm vom Ende,`, 'mit 4 mm vorbohren'])
      return Math.max(k.y1, k2.y1) + 40
    }],
    ...(kabel.length ? [['Kabelwege', (y, n) => {
      const am = kabel.flatMap((c) => c.p.map(g.T).filter((p) => p[1] < 400).map((p) => p[0])), a0 = Math.min(g.lo, ...am) - 120, a1 = Math.max(g.hi, ...am) + 120
      const k = bild(o, exp, { nr: n, t: kabel.length > 1 ? `${kabel.length} Kabel in dieser Wand` : 'Ein Kabel in dieser Wand', sub: 'Von innen. Senkrecht an den Latten, waagerecht auf Höhe der Dosen oder über den Latten.', y, ansicht: V.innen, f: [a0, -20, a1, H + 40], w: 760, h: 760, x: 150, oben: 60 })
      k.zeichne(alleOsb, { farbe: LEISE }).zeichne(reihe.map((q) => q.b), { farbe: LATTE })
      for (const c of kabel) weg(k, c)
      const frei = (l, x, y0, br, h) => { let y = y0; while (l.some((q) => Math.abs(q[0] - x) < (q[2] + br) / 2 + 4 && Math.abs(q[1] - y) < h)) y += h; l.push([x, y, br]); return y } // Schilder weichen einander aus
      const schilder = []
      for (const p of plaetze) { dosenKreise(k, p, 30); const c = k.p(G(p.u, 0, p.z)); k.halo(c[0], frei(schilder, c[0], c[1] + 34 * k.s + 14, p.name.length * 7.4, 18), p.name, { an: 'middle', g: 14 }) }
      for (const c of kabel) for (const t of c.steig.filter((q) => q.hier).slice(0, 1)) { const m = k.p(G(t.schellen[0].p[0], 0, 2500)), x = m[0] + (t.links ? -22 : 22), z = k.p(G(0, 0, t.schellen.reduce((a, q) => a + q.p[2], 0) / t.schellen.length))[1]; k.halo(x, frei(schilder, x, c.typ === 'direkt' ? z : m[1], 34, 24), c.name, { an: 'middle', g: 17, farbe: fk(c)[1], fett: true }) }
      const tx = Math.max(k.x1 + 60, 930), kurzArt = (c) => c.art.replace('Netzwerkkabel', 'Netzwerk')
      const e = tabelle(o, tx + 26, k.y0, 'Kabel', [['', 55], ['Teil', 55], ['Art', 135], ['Länge', 95, 'end'], ['', 230]], kabel.map((c) => [c.name, c.b.buchstabe, kurzArt(c), `${(c.l / 1000).toFixed(1).replace('.', ',')} m`, `  ${{ decke: 'geht unter die Decke', ecke: 'geht in die Innenwand', verbindung: c.um ? 'um die Hausecke' : 'von Dose zu Dose', direkt: 'von Dose zu Dose' }[c.typ]}`]), { g: 17, zh: 30 })
      kabel.forEach((c, i) => linie(o, [tx + 2, k.y0 + 39 + 30 * (i + 1)], [tx + 20, k.y0 + 39 + 30 * (i + 1)], { farbe: fk(c)[1], w: 6 }))
      const e2 = liste(o, tx, e + 40, 'Gut zu wissen', [['Länge = nur das Stück in dieser Wand,', 'gemessen von der Dose aus'], ...(kabel.some((c) => /decke|ecke/.test(c.typ)) ? [['Kabel, die weitergehen, nicht abschneiden:', 'Der Rest bleibt auf der Rolle']] : []), ['Enden stehen ' + cm(Math.round(kabel[0].enden.find((c) => c.q[1] < 400).q[1] - dick)) + ' cm vor den Latten']])
      let unten = Math.max(k.y1, e2) + 20
      for (const c of kabel.filter((q) => q.um)) { // der Teil an der Nachbarwand, von dort aus gesehen
        const mod = c.enden.find((q) => q.q[1] > 400).platz.modul, w2 = lage(exp.schritte.find((s) => s.modul === mod && s.vorlage === step.vorlage), exp, mod), q = c.p.map(w2.Q).filter((p) => p[1] < tief + 400).map((p) => p[0]), f0 = Math.min(...q) - 150, f1 = Math.max(...q) + 150
        titel(o, '↳', M, unten + 40, `${c.name} um die Hausecke: Wand ${mod} von innen`, 'Dasselbe Kabel, es wird an der Ecke nicht geschnitten.')
        const k4 = neben(o, exp, { y: unten, ansicht: w2.V.innen, f: [f0, -20, f1, H + 40], w: 1000, h: 560, x: 150, oben: 60 })
        k4.zeichne(an(w2, 'PI'), { farbe: LEISE }).zeichne(an(w2, 'ILA'), { farbe: LATTE }); weg(k4, c, w2)
        const z = c.enden.find((v) => v.q[1] > 400), m = k4.p(z.p); k4.halo(m[0], m[1] + 34, `„${z.platz.name}“`, { an: 'middle', g: 17 })
        unten = k4.y1 + 30
      }
      return unten
    }], ['Dosenplätze', (y, n) => {
      titel(o, String(n), M, y + 40, plaetze.length > 1 ? `${plaetze.length} Dosenplätze` : 'Dosenplatz', 'Von innen, Maße in cm. Nur anzeichnen, gebohrt wird später im Gipskarton.')
      let yy = y + 80, unten = yy
      plaetze.forEach((p, i) => {
        const spalte = i % 2, x = 130 + spalte * 740, q = p.neben, li = q.li ? q.q.u0 - 40 : p.dosen[0] - 150, re = q.li ? p.dosen[p.n - 1] + 230 : q.q.u1 + 40, br = Math.max(620, re - li), c0 = (li + re) / 2
        if (!spalte && i) yy = unten + 20
        const k = neben(o, exp, { t: `„${p.name}“: ${p.geraete}`, sub: p.hier ? '' : `schon angezeichnet in Wand ${p.modul}`, tx: x - 30, y: yy, ansicht: V.innen, f: [c0 - br / 2, p.z - 240, c0 + br / 2, p.z + 190], w: 600, h: 420, x, oben: 10 })
        k.zeichne(alleOsb, { farbe: LEISE }).zeichne(reihe.map((c) => c.b), { farbe: LATTE })
        dosenKreise(k, p); for (const c of p.kabel) weg(k, c)
        for (const s of schellen) if (s.hier && p.kabel.includes(s.k) && !s.oben) { const m = k.p(s.m); if (m[0] > k.x0 + 9 && m[0] < k.x1 - 9 && m[1] > k.y0 + 9 && m[1] < k.y1 - 9) rect(o, m[0] - 7, m[1] - 7, m[0] + 7, m[1] + 7, NYLON[0], NYLON[1], 1.4) }
        const je = p.dosen.map(() => []); for (const c of p.kabel) for (const e of c.enden) if (e.platz.name === p.name) je[e.dose - 1].push(c)
        je.forEach((l, j) => (l.length ? l.forEach((c, m) => k.label(G(p.dosen[j], 0, p.z), c.name, { dy: 34 * k.s + 16 + m * 20, g: 17, farbe: fk(c)[1], fett: true })) : k.label(G(p.dosen[j], 0, p.z), 'Brücke', { dy: 34 * k.s + 16, g: 14 })))
        k.mass(G(q.a, 0, p.z + 110), G(q.b, 0, p.z + 110), cm(Math.abs(q.b - q.a)), { ab: 0 }); p.dosen.slice(1).forEach((u, j) => k.mass(G(p.dosen[j], 0, p.z + 110), G(u, 0, p.z + 110), cm(71), { ab: 0 }))
        const rx = c0 + (q.li ? 1 : -1) * (br / 2 - 60); k.schnur(G(p.dosen[0], 0, p.z), G(rx, 0, p.z), { strich: '4 5', w: 1.4 }).mass(G(rx, 0, p.z - 240), G(rx, 0, p.z), hoch(p.z), { ab: 0, seite: q.li ? 1 : -1 })
        k.label(G(q.q.u, 0, p.z - 190), `Latte ${q.q.nr}${q.q.modul === w.modul ? '' : ` (${q.q.modul})`}`, { g: 16, fett: true })
        unten = Math.max(unten, k.y1)
      })
      const br = plaetze.some((p) => p.dosen.some((_, j) => !p.kabel.some((c) => c.enden.some((e) => e.platz.name === p.name && e.dose === j + 1))))
      return liste(o, 130, unten + 60, 'Gut zu wissen', [['Die senkrechte Zahl ist die Höhe der Dosenmitte über der Rohplatte.'], ['Graue Kästchen = Kabelschellen'], ...(br ? [['„Brücke“: In dieser Dose endet hier kein Kabel. Der Betrieb verbindet sie mit der Dose daneben.']] : [])]) + 20
    }], ['Schellen', (y, n) => {
      titel(o, String(n), M, y + 40, `${schellen.length} Kabelschellen (${schellen[0].b.buchstabe})`, 'Höhen ab Rohplatte. Ein Zentimeter mehr oder weniger macht nichts.')
      const st = kabel.flatMap((k) => k.steig), oben = kabel.map((k) => ({ k, l: k.schellen.filter((q) => q.oben && q.hier).sort((p, q) => p.p[0] - q.p[0]), um: k.schellen.filter((q) => q.oben && !q.hier) })).filter((q) => q.l.length + q.um.length)
      let yy = y + 110, unten = yy
      st.forEach((t, i) => { if (i && i % 4 === 0) yy = unten + 34; unten = Math.max(unten, tabelle(o, 110 + (i % 4) * 345, yy, `${t.k.name}: ${t.name}, ${t.links ? 'links' : 'rechts'}`, [['Höhe', 130, 'end'], ['vor der OSB', 150, 'end']], t.schellen.slice().sort((p, q) => q.p[2] - p.p[2]).map((q) => [ganzCm(q.p[2]), `${cm(Math.min(q.p[1] > 100 ? t.k.steig[0].schellen[0].p[1] : q.p[1], 40))} cm`]), { g: 17, zh: 27 })) })
      if (oben.length) {
        const max = (l) => Math.max(...l.slice(1).map((q, i) => Math.hypot(...q.m.map((v, j) => v - l[i].m[j]))))
        const z = oben.flatMap(({ k, l, um }) => [l.length && [k.name, w.modul, String(l.length), l.length > 1 ? `${cm(Math.ceil(max(l) / 10) * 10)} cm` : '', ganzCm(l[0].p[2]), `zwischen ${[l[0], l[l.length - 1]].map((q) => reihe.slice().sort((a, c) => Math.abs(a.u - q.p[0]) - Math.abs(c.u - q.p[0]))[0]).map((q) => `Latte ${q.nr}${q.modul === w.modul ? '' : ` (${q.modul})`}`).join(' und ')}`], um.length && [k.name, k.enden.find((e) => e.q[1] > 400).platz.modul, String(um.length), `${cm(Math.ceil(max(um) / 10) * 10)} cm`, ganzCm(um[0].p[2]), 'um die Hausecke weiter']].filter(Boolean))
        unten = tabelle(o, 110, unten + 40, 'Oben an der OSB, im Streifen über den Latten', [['Kabel', 80], ['Wand', 80], ['Anzahl', 100, 'end'], ['Abstand höchstens', 200, 'end'], ['Höhe', 120, 'end'], ['   Bereich', 420]], z.map((q) => [...q.slice(0, 5), `   ${q[5]}`]), { g: 17, zh: 28 })
      }
      return unten + 20
    }]] : []),
    ['Prüfen', (y, n) => {
      titel(o, String(n), M, y + 40, 'Vor dem Weiterbauen prüfen')
      const a = liste(o, 110, y + 110, 'Latten', ['jede Latte sitzt mittig auf ihrem Strich', ['ein gerades Brett liegt quer', 'an allen Latten an'], 'alle Schrauben sind bündig', 'die Klötze sind wieder draußen'], { haken: true })
      const c = kabel.length ? liste(o, 780, y + 110, 'Kabel', ['kein Kabel liegt vor einer Latte', 'jede Schelle ist hörbar eingerastet', `jedes Ende ist beschriftet, zum Beispiel ${w.modul} ${kabel[0].name}`, 'alles ist mit Zollstock fotografiert', 'der Elektrobetrieb hat es sich angesehen'], { haken: true }) : a
      return Math.max(a, c) + 40
    }],
  ])
}

const BLATT = {
  'wand.installationsebene': installationsebene,
  'wand.leitungen': leitungen,
  'wand.gk_seite1': gipskarton, 'wand.schliessen': gipskarton, 'wand.daemmung_hohlraum': hohlraum, 'wand.vormontage': vormontage, 'wand.aufrichten': aufrichten, 'wand.befestigen': befestigen, 'wand.wetterschutz': holzfaser, 'wand.daemmung_klemmfilz': daemmung, 'wand.osb_innen': osbInnen }

/** Zeichenblatt eines Wandschritts oder null (dann zeichnet planSvg) */
export function wandBlatt({ id }, exp, modul) {
  const step = exp.schritte.find((s) => s.id === id)
  return hatWandRegie(exp, step) && BLATT[step.vorlage] ? BLATT[step.vorlage](lage(step, exp, modul), step, exp) : null
}
