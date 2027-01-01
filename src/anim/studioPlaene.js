/**
 * Zeichnungen Gartenstudio, Pilot Rückwand (Reiter „Maße“), passend zu studioRegie.js. Alle Bilder schneidet bauBild.js
 * aus den Bauteilen des Exports. hilfe = gemeinsame Zeichenhelfer aus wandPlaene.js. Von innen gesehen: links = Wandanfang.
 */
import { cm } from './stepPlan.js'
import { AKZENT, M, blatt, cm2, linie, poly, text, titel } from './zeichnen.js'
import { C } from './roofPlan.js'
import { ANSICHT, bild, liste, stapel, tabelle } from './bauBild.js'
import { studioGrund } from './studioRegie.js'

const HOLZ = ['ES', 'AS', 'ST', 'BP', 'TP'], LATTE = ['#caa36a', C.jetztRand], STAHL = ['#8d9ba7', '#36424d'], OSB = ['#e3bf85', C.jetztRand], ERDE = ['#c9b08c', '#8d7350']
const mitte = (q) => (q.s0 + q.s1) / 2

/* ── 01 Rahmen liegend ── */
export function studioRahmen({ laufend, kette, fertig }, w, step, exp) {
  const { P, V, im, b, lang, tief, H } = w, o = [], st = im('ES', 'AS', 'ST'), bp = im('BP')[0], tp = im('TP')[0], su = im('SU'), so = im('SO'), holz = im(...HOLZ), us = st.map((q) => q.u), d = bp.z1, dia = `${cm(Math.hypot(lang, H))} cm`
  return fertig(step, o, [
    ['Plan', (y, nr) => {
      const k = bild(o, exp, { nr, t: 'Rückwand, so liegt der Rahmen vor euch', sub: 'Von oben auf den liegenden Rahmen gesehen. Ihr steht unten am Rähm, oben ist der Platz der Wand.', y, ansicht: V.liegend, f: [-60, -H - 40, lang + 60, 40], w: 1060, h: 700, x: 130 })
      k.zeichne(b(holz), { art: 'jetzt' })
      st.forEach((q, i) => k.nr(P(q.u, 0, 1500), i + 1, { r: 15 }))
      kette(k, w, [0, ...us, lang], H); laufend(k, P, us, H); k.label(P(0, 0, H), 'ab links:', { dy: 78, dx: -52, g: 16, farbe: '#6b5a48' })
      k.mass(P(0, 0, H), P(lang, 0, H), `${cm2(lang)}  Gesamtlänge`, { ab: -132, seite: -1 }).mass(P(0, 0, 0), P(0, 0, H), cm(H), { ab: 44 })
      k.hin(P(lang - 90, 0, d / 2), 110, -20, 'Schwelle', { chip: bp.b.buchstabe }).hin(P(lang - 90, 0, H - d / 2), 110, 20, 'Rähm', { chip: tp.b.buchstabe }).hin(P(lang - 15, 0, 1100), 85, 0, 'Ständer', { chip: st[0].b.buchstabe })
      text(o, 130, k.y1 + 166, `Obere Zeile: Abstand von Mitte zu Mitte. Untere Zeile: Maßband ab dem linken Ende. Ständer 2 und ${st.length - 1} stehen dicht an der Ecke, dort schließt später die Innenplatte an.`, { g: 18 })
      return k.y1 + 184
    }],
    ['Zuschnitt', (y, nr) => {
      titel(o, String(nr), M, y + 40, 'Diese Hölzer sägt ihr zu', 'Jede Länge erst messen, dann sägen. Die Ständer mit einem Anschlag sägen, dann werden alle gleich.')
      const zeile = (n, t, l) => [l[0].b.buchstabe, t, `${cm(Math.min(l[0].b.b, l[0].b.h))} × ${cm(Math.max(l[0].b.b, l[0].b.h))}`, String(l.length), `${cm(l[0].b.laenge)} cm`]
      const e = tabelle(o, 90, y + 120, 'Schnittliste', [['Teil', 60], ['Bauteil', 300], ['Querschnitt', 170, 'end'], ['Stück', 110, 'end'], ['Länge', 160, 'end']], [zeile(1, 'Schwelle und Rähm', [bp, tp]), zeile(1, 'Ständer', st)], { g: 19, zh: 32 })
      tabelle(o, 1000, y + 120, 'Schrauben', [['Teil', 60], ['Maß', 130], ['wofür', 220], ['Stück', 90, 'end']], [[su[0].b.buchstabe, `6 × ${Math.round(su[0].b.laenge)}`, 'Schwelle und Rähm', String(su.length + so.length)]], { g: 19, zh: 32 })
      return e + 10
    }],
    ['Verbindung', (y, nr) => {
      const q0 = st[3], a = su.filter((q) => Math.abs(q.u - q0.u) < 5), s = a.map(mitte).sort((p, q) => p - q)
      const k = bild(o, exp, { nr, t: 'Ständer an die Schwelle', sub: 'Schnitt durch einen Ständer, links außen. Oben am Rähm genauso.', y, ansicht: V.quer, f: [-40, -20, tief + 40, 250], w: 560, h: 560, x: 170 })
      k.zeichne([bp.b], { art: 'jetzt', schnitt: -q0.u }).zeichne([q0.b], { farbe: ['#ecd0a0', C.jetztRand], schnitt: -q0.u }).zeichne(b(a), { art: 'jetzt' })
      k.mass(P(q0.u, 0, 0), P(q0.u, s[0], 0), cm(s[0]), { ab: -30, seite: -1 }).mass(P(q0.u, s[0], 0), P(q0.u, s[1], 0), cm(s[1] - s[0]), { ab: -30, seite: -1 }).mass(P(q0.u, s[1], 0), P(q0.u, tief, 0), cm(tief - s[1]), { ab: -30, seite: -1 }).mass(P(q0.u, 0, 0), P(q0.u, 0, d), cm(d), { ab: 30 })
      k.label(P(q0.u, 80, 200), 'Ständer').label(P(q0.u, 80, d / 2), 'Schwelle')
      liste(o, k.x1 + 160, k.y0 + 60, 'So geht es ohne Spalt', [['Ständer genau auf den Strich stellen', 'und von oben fest anpressen'], ['Schraube gerade ansetzen, mittig in', 'der 6 cm breiten Stirnseite'], [`6 × ${Math.round(su[0].b.laenge)}: ${cm(d)} cm im Querholz,`, `${cm(su[0].b.laenge - d)} cm im Ständer`], ['Bleibt ein Spalt, Schraube zurückdrehen,', 'zusammendrücken, neu eindrehen']])
      return k.y1 + 70
    }],
    ['Prüfen', (y, nr) => {
      const k = bild(o, exp, { nr, t: 'Rechter Winkel und Prüfliste', sub: 'Diagonalen messen, bevor ihr aufrichtet. Danach lässt sich der Rahmen kaum noch schieben.', y, ansicht: V.liegend, f: [-60, -H - 40, lang + 60, 40], w: 800, h: 520, x: 120 })
      k.zeichne(b(holz)).schnur(P(0, 0, 0), P(lang, 0, H), { farbe: AKZENT, w: 3, strich: '' }).schnur(P(lang, 0, 0), P(0, 0, H), { farbe: AKZENT, w: 3, strich: '' })
      for (const u of [0.25, 0.75]) k.label(P(lang * u, 0, H * 0.25), dia, { g: 22, fett: true, farbe: AKZENT })
      liste(o, k.x1 + 90, k.y0 + 20, 'Fertig, wenn alles stimmt', [['Beide Diagonalen gleich lang,', 'höchstens 3 mm Unterschied'], 'Jeder Ständer steht auf seinem Strich', 'Schwelle und Rähm an beiden Enden bündig', ['An jedem Ständer 2 Schrauben oben', 'und 2 unten'], ['Kein Schraubenkopf steht unter', 'der Schwelle vor']], { haken: true })
      return k.y1 + 40
    }],
  ])
}

/* ── 02 Aufrichten und festschrauben ── */
export function studioAufrichten({ neben, laufend, kette, fertig, flaeche, cm1 }, w, step, exp) {
  const { P, V, im, b, lang, tief, H } = w, o = [], sf = im('SF'), anb = im('ANB')[0], stw = im('STW'), ern = im('ERN'), mdg = im('MDG')[0], alt = w.bis(...HOLZ), bp = w.rolle('BP')[0], d = bp.z1
  const gb = (r) => exp.bauteile.filter((x) => x.modul === 'GB' && x.rolle === r), osb = exp.bauteile.filter((x) => x.modul === 'GB' && x.lage && w.ort(x).z1 <= 1 && w.ort(x).z0 > -30), balken = exp.bauteile.filter((x) => x.modul === 'GB' && x.lage && w.ort(x).z0 < -100), sfu = gb('SFU'), gel = exp.projekt.gelaende
  const ks = mitte(sf[0]), us = sf.map((q) => q.u), zOsb = Math.round(-Math.min(...osb.map((x) => w.ort(x).z0))), boden = (k, q) => k.zeichne(balken, q).zeichne(osb, { ...q, farbe: OSB })
  const erde = (k, u, s0, s1, t = 130) => flaeche(o, k, [P(u, s0, gel), P(u, s1, gel), P(u, s1, gel - t), P(u, s0, gel - t)], ...ERDE, 1.4)
  return fertig(step, o, [
    ['Schrauben', (y, nr) => {
      const k = bild(o, exp, { nr, t: 'Schwelle von oben: wo die Schrauben sitzen', sub: 'Maße ab dem linken Ende, von innen gesehen. Außen ist oben.', y, ansicht: V.oben, f: [-60, -tief - 90, lang + 60, 90], w: 1380, h: 260, x: 110, oben: 90 })
      k.zeichne([bp.b], { art: 'jetzt' }).zeichne([anb.b], { farbe: LATTE, vm: false }).zeichne(b(sf), { art: 'jetzt' })
      for (const q of w.rolle('ES', 'AS', 'ST')) k.zeichne([q.b], { farbe: ['#ecd0a0', C.jetztRand], schnitt: 1000 })
      sf.forEach((q, i) => k.nr(P(q.u, tief * 0.68, d), i + 1, { r: 13, fill: C.vm }))
      kette(k, w, [0, ...us, lang], d, { eng: true }, tief); laufend(k, P, us, d, tief, cm1)
      k.hin(P(anb.u0 + 100, -15, d), 90, -62, 'Anschlagbrett außen', { chip: anb.b.buchstabe })
      text(o, 110, k.y1 + 124, `${sf.length} Schrauben 8 × ${Math.round(sf[0].b.laenge)} (${sf[0].b.buchstabe}), jede ${cm(ks)} cm von der Außenkante. Unterste Zeile: Maßband ab dem linken Ende.`, { g: 18 })
      return k.y1 + 140
    }],
    ['Wandfuß', (y, nr) => {
      const q = sf[3], u = q.u, k = bild(o, exp, { nr, t: 'Schnitt durch Schwelle und Studioboden', sub: 'Links außen, rechts innen. Die Schraube muss in den schmalen Randbalken treffen.', y, ansicht: V.quer, f: [-110, -260, tief + 190, 190], w: 620, h: 760, x: 200 })
      boden(k, { schnitt: -u, vm: false }).zeichne([bp.b], { art: 'jetzt', schnitt: -u }).zeichne([anb.b], { farbe: LATTE, vm: false }).zeichne([q.b], { art: 'jetzt' })
      k.mass(P(u, 0, d), P(u, ks, d), cm(ks), { ab: 30 }).mass(P(u, tief, 0), P(u, tief, d), cm(d), { ab: -30 }).mass(P(u, tief, q.z0), P(u, tief, -zOsb), `${cm(-zOsb - q.z0)} im Randbalken`, { ab: -30 }).mass(P(u, -24, 0), P(u, -24, anb.z1), cm(anb.z1), { ab: 26 })
      k.hin(P(u, -12, 110), -70, -50, 'außen', { chip: anb.b.buchstabe }).hin(P(u, tief + 150, -zOsb / 2), 70, -40, 'OSB-Boden').hin(P(u, 30, -220), 210, 20, 'Randbalken, 6 cm breit').label(P(u, tief * 0.68, d / 2), 'Schwelle')
      liste(o, k.x1 + 230, k.y0 + 90, 'So trefft ihr den Randbalken', [[`Strich ${cm(ks)} cm von der Außenkante`, 'auf die ganze Schwelle ziehen'], ['Schraube genau auf dem Strich', 'und senkrecht ansetzen'], ['Kopf bündig mit dem Holz, nicht tiefer'], ['Dreht die Schraube am Ende ganz leicht,', 'hat sie den Balken verfehlt: 5 cm daneben', 'noch eine setzen']])
      return k.y1 + 40
    }],
    ['Aufrichten', (y, nr) => {
      const r = H, k = bild(o, exp, { nr, t: 'Hochkippen, von der Seite gesehen', sub: 'Der Rahmen dreht sich um die Innenkante der Schwelle (Punkt D).', y, ansicht: V.quer, f: [-300, gel - 60, tief + r + 560, H + 330], w: 1000, h: 780, x: 120 })
      const ganz = [-300, tief + r + 560]; erde(k, 1, ...ganz, 60)
      boden(k, { vm: false }).zeichne(sfu, { farbe: STAHL }).zeichne([anb.b], { farbe: LATTE, vm: false })
      const rahmen = (g, fill, strich = '') => { const c = Math.cos(g * Math.PI / 180), s = Math.sin(g * Math.PI / 180), T = (a, h) => P(0, tief + h * s - (tief - a) * c, h * c + (tief - a) * s); flaeche(o, k, [T(0, 0), T(tief, 0), T(tief, r), T(0, r)], fill, C.jetztRand, 2, strich ? `stroke-dasharray="${strich}"` : ''); return T }
      const T0 = rahmen(90, C.jetzt), T1 = rahmen(48, '#f3e3c8', '9 6'); rahmen(0, '#f3e3c8', '9 6')
      const B = (g) => P(0, tief + (r + 110) * Math.sin(g), (r + 110) * Math.cos(g)), bogen = Array.from({ length: 16 }, (_, i) => k.p(B((84 - i * 4.8) * Math.PI / 180)))
      for (let i = 1; i < bogen.length; i++) linie(o, bogen[i - 1], bogen[i], { farbe: AKZENT, w: 4 })
      k.pfeil(B(0.21), B(0.08)).nr(P(0, tief, 0), 'D', { r: 15, fill: C.vm }).label(T0(tief / 2, r / 2), 'Rahmen liegt').label(T1(tief / 2, r * 0.6), 'unterwegs', { dreh: -42 })
      k.mass(P(0, tief, gel), P(0, tief + r, gel), `${cm(r)}  so viel Platz braucht der Rahmen`, { ab: -30, seite: -1 }).hin(P(0, -12, 100), -30, -90, 'Anschlag')
      const kg = step.montage?.gewicht_kg || 0
      liste(o, k.x1 + 60, k.y0 + 60, 'Sicher aufrichten', [`Rahmen wiegt rund ${Math.round(kg / 10) * 10} kg`, ['zu zweit am Anfang rund', `${Math.round(kg / 4)} kg je Person,`, `zu dritt rund ${Math.round(kg / 6)} kg`], ['Handschuhe an, aus den', 'Knien heben'], ['Stützen und Schrauber', 'vorher bereitlegen'], ['sonst niemand im', 'Kippbereich'], ['bei Wind nicht', 'aufrichten']])
      return k.y1 + 70
    }],
    ['Stützen', (y, nr) => {
      const k = bild(o, exp, { nr, t: 'Latte innen und Stützen hinten', sub: 'Von innen gesehen. Erst Lot prüfen und Schwelle festschrauben, dann die Latte nageln.', y, ansicht: V.innen, f: [-60, gel - 40, lang + 60, H + 40], w: 800, h: 600, x: 130 })
      k.zeichne(b(stw), { farbe: STAHL, vm: true }).zeichne(balken, { vm: false }).zeichne(osb, { farbe: OSB }).zeichne(b(alt)).zeichne([mdg.b], { art: 'jetzt' })
      stw.forEach((q, i) => k.nr(P(q.u, tief, 1200), `S${i + 1}`, { r: 17 }))
      const z = mdg.b.teile.zyl.map(w.Q), un = z.filter((q) => q[2] < d), ob = z.filter((q) => q[2] > H - d), m = (l) => l.reduce((a, q) => a + q[0], 0) / l.length
      kette(k, w, [0, ...stw.map((q) => q.u), lang], gel); k.mass(P(0, tief, H), P(m(ob), tief, H), cm(Math.round(m(ob) / 10) * 10), { ab: 30 }).mass(P(m(un), tief, H), P(lang, tief, H), cm(Math.round((lang - m(un)) / 10) * 10), { ab: 30 })
      k.hin(P(m(un), tief, d / 2), -190, -28, `${un.length} Nägel`).hin(P(m(ob), tief, H - d / 2), 130, 34, `${ob.length} Nägel 3,1 × 90`, { chip: mdg.b.buchstabe })
      const q = stw[0], zy = q.b.teile.zyl, fuss = -w.Q(zy[0].slice(3, 6))[1], kz = zy.slice(2).map((v) => w.Q(v)[2]), kopf = (Math.min(...kz) + Math.max(...kz)) / 2, e = ern.filter((x) => Math.abs(x.u - q.u) < 300)
      const s = neben(o, exp, { t: 'Stütze hinten, von der Seite', y, ansicht: V.quer, f: [-1650, gel - 800, tief + 260, H + 40], w: 480, h: 720, x: 1060 })
      erde(s, q.u, -1650, tief + 260, 800)
      boden(s, { schnitt: -q.u, vm: false }).zeichne(sfu, { farbe: STAHL }).zeichne(b(alt.filter((x) => Math.abs(x.u - q.u) < 60 || /^(BP|TP)$/.test(x.b.rolle)))).zeichne([q.b], { farbe: STAHL }).zeichne(e.map((x) => x.b), { art: 'jetzt' })
      s.mass(P(q.u, 0, 0), P(q.u, 0, kopf), cm(kopf), { ab: 30 }).mass(P(q.u, -fuss, gel), P(q.u, 0, gel), cm(fuss), { ab: -40, seite: -1 }).mass(P(q.u, tief, 0), P(q.u, tief, H), cm(H), { ab: -28 })
      s.hin(P(q.u, e[0].s0, gel - 350), 90, 60, '2 Erdnägel, 80 cm', { chip: e[0].b.buchstabe }).hin(P(q.u, -fuss / 2, (kopf + gel) / 2), -40, -110, 'Richtstütze', { chip: q.b.buchstabe })
      return Math.max(k.y1 + 100, s.y1 + 60)
    }],
  ])
}

/* ── Studioboden ── */
const geplant = (b) => ({ ...b, svg: b.svg.replace('aus dem Revit-Modell', 'aus der Planung, noch nicht aus Revit') })
const ERDSCHNITT = (o, k, x0, x1, gel, unten) => poly(o, [[x0, gel], [x1, gel], [x1, unten], [x0, unten]].map(([x, z]) => k.p([x, 0, z])), ...ERDE, 1.4)
const KREUZ = (k, [x, y]) => { for (const v of [1, -1]) k.schnur([x - 70, y - 70 * v, 0], [x + 70, y + 70 * v, 0], { farbe: AKZENT, w: 3.4, strich: '' }) }

function absteckBlatt(plan, exp) {
  const g = studioGrund(exp), o = [], { xs, x0, x1, y0, y1, seile, pfl } = g, dia = `${cm(Math.round(g.diag))} cm`
  const B = stapel(o, [
    ['Absteckplan', (y, nr) => {
      const k = bild(o, exp, { nr, t: 'Absteckplan von oben', sub: 'Unten ist die Türseite. Alle Maße gehen bis zur Mitte der Fundamente und starten an der linken Kreuzung.', y, ansicht: ANSICHT.oben, f: [-g.weit - 100, -g.weit - 100, g.lang + g.weit + 100, g.breit + g.weit + 100], w: 1180, h: 960, x: 190, oben: 30 })
      const rand = [[0, 0], [g.lang, 0], [g.lang, g.breit], [0, g.breit]]
      poly(o, rand.map((q) => k.p([...q, 0])), '#f1ebe1', C.wand, 1.6); k.label([g.lang / 2, g.breit / 2, 0], 'Boden des Studios', { g: 20, farbe: '#6b5a48' })
      for (const [a, b] of seile) k.schnur([...a, 0], [...b, 0], { strich: '', w: 2.4 })
      k.zeichne(pfl, { art: 'jetzt' })
      ;[y0, y1].forEach((q, j) => xs.forEach((x, i) => { KREUZ(k, [x, q]); k.nr([x + (i ? -170 : 170), q + (j ? -170 : 170), 0], j * xs.length + i + 1) }))
      xs.slice(1).forEach((x, i) => k.mass([xs[i], y0, 0], [x, y0, 0], cm(x - xs[i]), { ab: -60, seite: -1 }).mass([x0, y0, 0], [x, y0, 0], '', { ab: 0 }))
      k.mass([x0, y0, 0], [x1, y0, 0], `${cm(x1 - x0)}`, { ab: -112, seite: -1 }).mass([x0, y0, 0], [x0, y1, 0], cm(y1 - y0), { ab: 74 })
      k.mass([-g.weit, y1, 0], [0, y1, 0], cm(g.weit), { ab: 40 }).hin([x1, g.breit + g.weit, 0], 60, -4, ['Holzpflock'], { chip: pfl[0].buchstabe }).hin([g.lang + g.weit * 0.5, y1, 0], 40, -60, 'Maurerschnur')
      text(o, 190, k.y1 + 40, `Maßband ab der linken Kreuzung: ${xs.map((x) => cm(x - x0)).join(' / ')} cm. Vorn und hinten gleich.`, { g: 20, fett: true })
      return k.y1 + 60
    }],
    ['Winkel prüfen', (y, nr) => {
      const k = bild(o, exp, { nr, t: 'Beide Diagonalen messen', sub: 'Von Kreuzung zu Kreuzung, direkt an der Schnur.', y, ansicht: ANSICHT.oben, f: [-g.weit - 60, -g.weit - 60, g.lang + g.weit + 60, g.breit + g.weit + 60], w: 720, h: 600, x: 110, oben: 20 })
      for (const [a, b] of seile) k.schnur([...a, 0], [...b, 0], { strich: '', w: 2 })
      k.zeichne(pfl, { art: 'vorher' }).schnur([x0, y0, 0], [x1, y1, 0], { farbe: AKZENT, w: 3, strich: '' }).schnur([x1, y0, 0], [x0, y1, 0], { farbe: AKZENT, w: 3, strich: '' })
      for (const u of [0.25, 0.75]) k.label([x0 + (x1 - x0) * u, y0 + (y1 - y0) * 0.25, 0], dia, { g: 22, fett: true, farbe: AKZENT })
      liste(o, k.x1 + 80, k.y0 + 30, 'Fertig, wenn alles stimmt', [['Leitungspläne geprüft, hier liegt nichts'], ['Beide Diagonalen gleich lang,', 'höchstens 5 mm Unterschied'], ['Alle Schnüre auf einer Höhe,', `am höchsten Punkt ${cm(g.schnur - g.gel)} cm über dem Boden`], ['Keine Schnur berührt den Boden'], ['Zehn Farbpunkte am Boden']], { haken: true })
      return k.y1 + 30
    }],
  ])
  return geplant(blatt(o, B.h, plan.step, B.tabs))
}

function eindrehBlatt(plan, exp) {
  const g = studioGrund(exp), o = [], { xs, x0, x1, y0, y1, sfu, kopf, gel, schnur: z } = g, n = xs.length, unten = kopf - sfu[0].laenge, b = sfu[0].buchstabe
  const B = stapel(o, [
    ['Schnitt', (y, nr) => {
      const k = bild(o, exp, { nr, t: 'Ein Fundament im Boden', sub: 'Schnitt an der vorderen linken Ecke. So tief und so hoch sitzt jedes der zehn Fundamente.', y, ansicht: ANSICHT.sued, f: [x0 - 620, unten - 90, x0 + 620, z + 110], w: 760, h: 1000, x: 170, oben: 20 })
      ERDSCHNITT(o, k, x0 - 620, x0 + 620, gel, unten - 90)
      k.zeichne([sfu[0]], { farbe: STAHL }).schnur([x0 - 620, 0, z], [x0 + 620, 0, z], { strich: '', w: 3 })
      k.mass([x0 + 95, 0, kopf], [x0 + 95, 0, unten], cm(sfu[0].laenge), { ab: -90 }).mass([x0 - 95, 0, gel], [x0 - 95, 0, unten], `${cm(gel - unten)} im Boden`, { ab: 60 })
      k.hin([x0 - 400, 0, z], -20, -34, 'Richtschnur').hin([x0 + 400, 0, gel], 60, -46, 'Gelände').hin([x0 + 30, 0, gel - 300], 160, 30, 'Schraubfundament', { chip: b })
      liste(o, k.x1 + 90, k.y0 + 60, 'So sitzt es richtig', [['Rohr steht im Lot, zwei Mal über Eck geprüft'], [`Flansch ${cm(z - kopf)} cm unter der Schnur`], ['Nie zurückdrehen, sonst sitzt es locker'], ['Dreht es bis zuletzt ganz leicht,', 'trägt der Boden nicht: stoppen', 'und beim Händler nachfragen'], ['Der Rasen darf direkt an das Rohr,', 'Beton braucht ihr keinen']])
      return k.y1 + 20
    }],
    ['Höhe', (y, nr) => {
      const k = bild(o, exp, { nr, t: 'Höhe am Flansch', sub: 'Ausschnitt von vorn. Mit dem Zollstock von der Schnur nach unten messen.', y, ansicht: ANSICHT.sued, f: [x0 - 260, gel - 70, x0 + 260, z + 50], w: 760, h: 420, x: 170, oben: 30 })
      ERDSCHNITT(o, k, x0 - 260, x0 + 260, gel, gel - 70)
      k.zeichne([sfu[0]], { farbe: STAHL }).schnur([x0 - 260, 0, z], [x0 + 260, 0, z], { strich: '', w: 3 })
      k.mass([x0 - 95, 0, kopf], [x0 - 95, 0, z], cm(z - kopf), { ab: 40 }).mass([x0 + 95, 0, gel], [x0 + 95, 0, kopf], cm(kopf - gel), { ab: -40 }).mass([x0 + 95, 0, gel], [x0 + 95, 0, z], cm(z - gel), { ab: -110 })
      k.hin([x0 - 200, 0, z], -40, -26, 'Schnur').hin([x0 - 80, 0, kopf - 5], -70, 50, ['Flansch,', '19 cm breit'])
      text(o, k.x1 + 110, k.y0 + 40, 'Zwischen Flansch und Balken bleiben 6 cm.', { g: 19 }); text(o, k.x1 + 110, k.y0 + 68, 'Dort sitzt im nächsten Schritt der Träger,', { g: 19 }); text(o, k.x1 + 110, k.y0 + 96, 'der sich in der Höhe verstellen lässt.', { g: 19 })
      return k.y1 + 30
    }],
    ['Reihenfolge', (y, nr) => {
      const k = bild(o, exp, { nr, t: 'Reihenfolge und Prüfliste', sub: 'Rot zuerst: die vier Ecken 1, 5, 10, 6. Danach 2, 3, 4 und 7, 8, 9. Gleiche Nummern wie im Absteckplan.', y, ansicht: ANSICHT.oben, f: [-260, -260, g.lang + 260, g.breit + 260], w: 720, h: 540, x: 110, oben: 30 })
      poly(o, [[0, 0], [g.lang, 0], [g.lang, g.breit], [0, g.breit]].map((q) => k.p([...q, 0])), '#f6f1e8', C.wand, 1.4)
      const ecke = [0, n - 1, 2 * n - 1, n]
      sfu.forEach((q, i) => k.nr([...g.ort(q).slice(0, 2), 0], i + 1, { r: 18, fill: ecke.includes(i) ? C.vm : undefined }))
      k.label([g.lang / 2, 0, 0], 'Türseite', { dy: 44, farbe: '#6b5a48' })
      liste(o, k.x1 + 80, k.y0 + 30, 'Fertig, wenn alles stimmt', [['Zehn Fundamente, alle im Lot'], ['Höhe überall gleich, höchstens 1 cm Unterschied'], ['Jede Mitte sitzt auf der Schnur, höchstens 1 cm daneben'], [`Außenmaß der Mitten ${cm(x1 - x0)} × ${cm(y1 - y0)} cm`], ['Keines wackelt, wenn ihr kräftig am Flansch drückt']], { haken: true })
      return k.y1 + 60
    }],
  ])
  return geplant(blatt(o, B.h, plan.step, B.tabs))
}
export const BLATT_STUDIO = { 'GB.01': absteckBlatt, 'GB.02': eindrehBlatt }
