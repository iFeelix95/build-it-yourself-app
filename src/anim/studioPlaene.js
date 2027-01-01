/**
 * Zeichnungen Gartenstudio, Pilot Rückwand (Reiter „Maße“), passend zu studioRegie.js. Alle Bilder schneidet bauBild.js
 * aus den Bauteilen des Exports. hilfe = gemeinsame Zeichenhelfer aus wandPlaene.js. Von innen gesehen: links = Wandanfang.
 */
import { cm } from './stepPlan.js'
import { AKZENT, M, blatt, cm2, linie, poly, text, titel } from './zeichnen.js'
import { C } from './roofPlan.js'
import { ANSICHT, bild, liste, stapel, tabelle } from './bauBild.js'
import { studioGrund } from './studioRegie.js'
import { BLATT_STUDIO2, paket } from './studioPlaene2.js'

const STAENDER = ['ES', 'AS', 'ST', 'KS'], HOLZ = [...STAENDER, 'BP', 'TP', 'TR', 'HD', 'SL', 'CT', 'CB'], LATTE = ['#caa36a', C.jetztRand], STAHL = ['#8d9ba7', '#36424d'], OSB = ['#e3bf85', C.jetztRand], ERDE = ['#c9b08c', '#8d7350'], BETON = ['#c9ccce', '#6f767b'], HELL = ['#ecd0a0', C.jetztRand]
const NAME = { W1: 'Rückwand', W2: 'Vorderwand', W3: 'Linke Seitenwand', W4: 'Rechte Seitenwand' }
const mitte = (q) => (q.s0 + q.s1) / 2
const geplant = (b) => ({ ...b, svg: b.svg.replace('aus dem Revit-Modell', 'aus der Planung, noch nicht aus Revit') })

/* ── 01 Rahmen liegend ── */
export function studioRahmen({ neben, laufend, kette, fertig }, w, step, exp) {
  const { P, V, im, b, lang, tief, H } = w, o = [], st = im(...STAENDER), bp = im('BP')[0], tp = im('TP')[0], su = im('SU'), holz = im(...HOLZ), us = st.map((q) => q.u), d = bp.z1, dia = `${cm(Math.round(Math.hypot(lang, H)))} cm`
  const schraeg = !!tp.b.profil, hl = st[0].z1 + d, hr = st[st.length - 1].z1 + d, hd = im('HD'), tr = im('TR'), sl = im('SL')[0], sri = im('SRI')
  const blattW = fertig(step, o, [
    ['Plan', (y, nr) => {
      const k = bild(o, exp, { nr, t: `${NAME[w.modul]}, so liegt der Rahmen vor euch`, sub: `Von oben auf den liegenden Rahmen gesehen. Ihr steht unten am Rähm, oben ist der Platz der Wand.`, y, ansicht: V.liegend, f: [-60, -H - 40, lang + 60, 40], w: 1060, h: 760, x: 150 })
      k.zeichne(b(holz), { art: 'jetzt' })
      st.forEach((q, i) => k.nr(P(q.u, 0, 1500), i + 1, { r: 15 }))
      kette(k, w, [0, ...us, lang], H); laufend(k, P, us, H); k.label(P(0, 0, H), 'ab links:', { dy: 78, dx: -52, g: 16, farbe: '#6b5a48' })
      k.mass(P(0, 0, H), P(lang, 0, H), `${cm2(lang)}  Gesamtlänge`, { ab: -132, seite: -1 }).mass(P(0, 0, 0), P(0, 0, hl), cm(Math.round(hl)), { ab: 44 })
      if (schraeg) k.mass(P(lang, 0, 0), P(lang, 0, hr), cm(Math.round(hr)), { ab: -36 })
      hd.forEach((h) => { const t = tr.filter((q) => q.u1 > h.u0 && q.u0 < h.u1), l = t[0].u1, r = t[t.length - 1].u0, unten = sl ? sl.z1 : 0; k.mass(P(l, 0, unten + 420), P(r, 0, unten + 420), `${cm(Math.round(r - l))}`, { ab: 0 }).mass(P(l + 260, 0, unten), P(l + 260, 0, h.z0), cm(Math.round(h.z0 - unten)), { ab: 0 }) })
      const x = schraeg ? 150 : 110
      k.hin(P(lang - 90, 0, d / 2), x, -20, 'Schwelle', { chip: bp.b.buchstabe }).hin(P(lang - 90, 0, hr - d / 2), x, 20, 'Rähm', { chip: tp.b.buchstabe }).hin(P(lang - 15, 0, 1100), x - 25, 0, 'Ständer', { chip: st[0].b.buchstabe })
      if (hd.length) { const h = hd[hd.length - 1], t = tr[tr.length - 1]; k.hin(P(h.u1 - 30, 0, (h.z0 + h.z1) / 2), (lang - h.u1) * k.s + x, -10, 'Sturz', { chip: h.b.buchstabe }).hin(P(t.u, 0, 700), (lang - t.u) * k.s + x - 20, 0, 'dicker Ständer', { chip: t.b.buchstabe }) }
      if (sl) k.hin(P(sl.u1 - 60, 0, (sl.z0 + sl.z1) / 2), (lang - sl.u1) * k.s + x + 20, -10, 'Brüstungsriegel', { chip: sl.b.buchstabe })
      text(o, 150, k.y1 + 166, w.modul === 'W1' ? `Obere Zeile: Abstand von Mitte zu Mitte. Untere Zeile: Maßband ab dem linken Ende. Ständer 2 und ${st.length - 1} stehen dicht an der Ecke, dort schließt später die Innenplatte an.` : schraeg ? 'Jeder Ständer hat eine andere Länge. Die Nummer auf dem Holz gehört auf die Nummer im Plan.' : 'Obere Zeile: Abstand von Mitte zu Mitte. Untere Zeile: Maßband ab dem linken Ende. Gemessen über beide Türen hinweg.', { g: 18 })
      if (schraeg) tabelle(o, 150, k.y1 + 216, 'Länge der Ständer, außen gemessen an der längeren Kante', [['', 130], ...st.map(() => [`${''}`, 118, 'end'])], [['Nummer', ...st.map((_, i) => String(i + 1))], ['Länge (cm)', ...st.map((q) => cm2(Math.round(q.z1 - q.z0)))]], { g: 18, zh: 30 })
      return k.y1 + (schraeg ? 330 : 184)
    }],
    ['Verbindung', (y, nr) => {
      const q0 = im('ST')[0], a = su.filter((q) => Math.abs(q.u - q0.u) < 5), s = a.map(mitte).sort((p, q) => p - q)
      const k = bild(o, exp, { nr, t: 'Ständer an die Schwelle', sub: 'Schnitt durch einen Ständer, links außen. Oben am Rähm genauso.', y, ansicht: V.quer, f: [-40, -20, tief + 40, 250], w: 560, h: 560, x: 170 })
      const schw = im('BP').find((q) => q.u0 <= q0.u && q.u1 >= q0.u)
      k.zeichne([schw.b], { art: 'jetzt', schnitt: -q0.u }).zeichne([q0.b], { farbe: HELL, schnitt: -q0.u }).zeichne(b(a), { art: 'jetzt' })
      k.mass(P(q0.u, 0, 0), P(q0.u, s[0], 0), cm(s[0]), { ab: -30, seite: -1 }).mass(P(q0.u, s[0], 0), P(q0.u, s[1], 0), cm(s[1] - s[0]), { ab: -30, seite: -1 }).mass(P(q0.u, s[1], 0), P(q0.u, tief, 0), cm(tief - s[1]), { ab: -30, seite: -1 }).mass(P(q0.u, 0, 0), P(q0.u, 0, d), cm(d), { ab: 30 })
      k.label(P(q0.u, 80, 200), 'Ständer').label(P(q0.u, 80, d / 2), 'Schwelle')
      if (!hd.length) {
        liste(o, k.x1 + 160, k.y0 + 60, 'So geht es ohne Spalt', [['Ständer genau auf den Strich stellen', 'und von oben fest anpressen'], ['Schraube gerade ansetzen, mittig in', 'der 6 cm breiten Stirnseite'], [`6 × ${Math.round(su[0].b.laenge)}: ${cm(d)} cm im Querholz,`, `${cm(su[0].b.laenge - d)} cm im Ständer`], ['Bleibt ein Spalt, Schraube zurückdrehen,', 'zusammendrücken, neu eindrehen']])
        return k.y1 + 70
      }
      const h = hd[0], n = neben(o, exp, { t: 'Sturz auf dem dicken Ständer', sub: 'Von innen gesehen, linke Seite der Öffnung', y, ansicht: V.innen, f: [h.u0 - 160, h.z0 - 380, h.u0 + 560, Math.min(H, h.z1 + 420)], w: 600, h: 620, x: 860, oben: 60 })
      n.zeichne(b(holz), { art: 'jetzt' }).zeichne(b(sri), { art: 'jetzt' })
      const t = tr.find((q) => q.u1 > h.u0)
      n.hin(P(h.u0 + 400, 0, (h.z0 + h.z1) / 2), 60, 90, 'Sturz, liegt flach', { chip: h.b.buchstabe }).hin(P(t.u, tief, h.z0 - 250), 110, 30, ['dicker Ständer,', '3 Tellerkopfschrauben'], { chip: t.b.buchstabe })
      return Math.max(k.y1 + 70, n.y1 + 40)
    }],
    ['Paket', (y, nr) => paket(o, exp, step, y, nr)],
    ['Prüfen', (y, nr) => {
      const k = bild(o, exp, { nr, t: schraeg ? 'Außenmaße und Prüfliste' : 'Rechter Winkel und Prüfliste', sub: schraeg ? 'Die Diagonalen sind hier ungleich lang. Stimmen diese vier Maße, ist die Wand im Winkel.' : 'Diagonalen messen, bevor ihr aufrichtet. Danach lässt sich der Rahmen kaum noch schieben.', y, ansicht: V.liegend, f: [-60, -H - 40, lang + 60, 40], w: 800, h: 560, x: 150 })
      k.zeichne(b(holz))
      if (schraeg) k.mass(P(0, 0, 0), P(0, 0, hl), cm(Math.round(hl)), { ab: 40 }).mass(P(lang, 0, 0), P(lang, 0, hr), cm(Math.round(hr)), { ab: -36 }).mass(P(0, 0, H), P(lang, 0, H), cm(Math.round(lang)), { ab: -30, seite: -1 })
      else { k.schnur(P(0, 0, 0), P(lang, 0, H), { farbe: AKZENT, w: 3, strich: '' }).schnur(P(lang, 0, 0), P(0, 0, H), { farbe: AKZENT, w: 3, strich: '' }); for (const u of [0.25, 0.75]) k.label(P(lang * u, 0, H * 0.25), dia, { g: 22, fett: true, farbe: AKZENT }) }
      liste(o, k.x1 + 110, k.y0 + 20, 'Fertig, wenn alles stimmt', [schraeg ? ['Alle vier Außenmaße stimmen,', 'höchstens 3 mm Unterschied'] : ['Beide Diagonalen gleich lang,', 'höchstens 3 mm Unterschied'], 'Jeder Ständer steht auf seinem Strich', ...(hd.length ? [[sl ? 'Fensteröffnung 103 × 103 cm' : 'Beide Öffnungen 103 × 202,5 cm,', ...(sl ? [] : ['oben, mittig und unten gemessen'])]] : []), 'Schwelle und Rähm an den Enden bündig', ['An jedem Ständer 2 Schrauben oben', 'und 2 unten'], ...(schraeg ? [] : [['Schräge Latte ist aufgenagelt']]), ['Kein Schraubenkopf steht unter', 'der Schwelle vor']], { haken: true })
      return k.y1 + 70
    }],
  ])
  return geplant(blattW)
}

/* ── 03 Türstürze (nur Vorderwand) ── */
export function studioTuersturz({ neben, fertig }, w, step, exp) {
  const { P, V, im, b, lang, tief, H } = w, o = [], tr = im('TR'), hd = im('HD'), ct = im('CT'), vm = [...im('SRI'), ...im('SO')], neu = b([...tr, ...hd, ...ct]), h = hd[0], t = tr.filter((q) => q.u1 > h.u0 && q.u0 < h.u1), da = w.rolle(...STAENDER, 'BP', 'TP').map((q) => q.b)
  return geplant(fertig(step, o, [
    ['Plan', (y, nr) => {
      const k = bild(o, exp, { nr, t: 'Zwei Rahmen in der stehenden Wand', sub: 'Von innen gesehen. Hell = neu, der Rest steht schon.', y, ansicht: V.innen, f: [-60, -40, lang + 60, H + 40], w: 1060, h: 560, x: 170, oben: 30 })
      k.zeichne(da, { vm: false }).zeichne(neu, { art: 'jetzt' }).zeichne(b(vm), { art: 'jetzt' })
      hd.forEach((q) => { const s = tr.filter((x) => x.u1 > q.u0 && x.u0 < q.u1); k.mass(P(s[0].u1, tief, 400), P(s[1].u0, tief, 400), cm(s[1].u0 - s[0].u1), { ab: 0 }).mass(P((q.u0 + q.u1) / 2 + 200, tief, 0), P((q.u0 + q.u1) / 2 + 200, tief, q.z0), cm(q.z0), { ab: 0 }) })
      k.hin(P(tr[3].u, tief, 1500), (lang - tr[3].u) * k.s + 90, 0, 'dicker Ständer', { chip: tr[0].b.buchstabe }).hin(P(hd[1].u1 - 30, tief, hd[1].z0 + 30), (lang - hd[1].u1) * k.s + 110, 10, 'Sturz', { chip: h.b.buchstabe }).hin(P(ct[1].u, tief, 2280), (lang - ct[1].u) * k.s + 90, -30, 'Füllständer', { chip: ct[0].b.buchstabe })
      return k.y1 + 40
    }],
    ['Rahmen', (y, nr) => {
      const k = bild(o, exp, { nr, t: 'Ein Rahmen und seine Schrauben', sub: 'Linke Tür, von innen gesehen', y, ansicht: V.innen, f: [h.u0 - 130, -20, h.u1 + 130, H + 20], w: 560, h: 940, x: 210, oben: 30 }), te = vm.filter((q) => /TK/.test(q.b.material) && q.u0 < t[0].u1 + 5 && q.u1 > h.u0 - 80).sort((p, q) => p.z0 - q.z0), zs = te.map((q) => (q.z0 + q.z1) / 2)
      k.zeichne(da, { vm: false }).zeichne(neu, { art: 'jetzt' }).zeichne(b(vm), { art: 'jetzt' })
      zs.forEach((z, i) => k.mass(P(t[0].u1, tief, i ? zs[i - 1] : 0), P(t[0].u1, tief, z), cm(Math.round(z - (i ? zs[i - 1] : 0))), { ab: -40 }))
      k.mass(P(h.u0, tief, H), P(h.u1, tief, H), cm(h.u1 - h.u0), { ab: 26 })
      const e = liste(o, k.x1 + 200, k.y0 + 40, 'Reihenfolge', [['Auf dem Boden: Sturz auf beide', 'dicken Ständer, je Ende 2 Schrauben 6 × 140'], ['Rahmen aufstellen, rund 28 kg,', 'und auf die Schwelle schieben'], ['Je Seite 4 Tellerkopfschrauben 6 × 120', 'aus der Öffnung heraus'], ['Füllständer: 2 Schrauben von unten', 'durch den Sturz, 2 von oben durchs Rähm']])
      liste(o, k.x1 + 200, e + 40, 'Fertig, wenn alles stimmt', [['Öffnung 103 cm breit, unten, mittig, oben'], ['202,5 cm hoch ab Studioboden'], ['Alle Hölzer außen bündig'], ['Stützen und Latten sind noch dran']], { haken: true })
      return k.y1 + 40
    }],
    ['Paket', (y, nr) => paket(o, exp, step, y, nr)],
  ]))
}

/* ── 02 Aufrichten und festschrauben ── */
export function studioAufrichten({ neben, laufend, kette, fertig, flaeche, cm1 }, w, step, exp) {
  const { P, V, im, b, lang, tief, H } = w, o = [], sf = im('SF'), anb = im('ANB')[0], stw = im('STW'), ern = im('ERN'), mdg = w.rolle('MDG').find((q) => q.z1 - q.z0 > 1000), sek = im('SEK'), alt = w.bis(...HOLZ), bps = w.rolle('BP'), bp = bps[0], d = bp.z1
  const gb = (r) => exp.bauteile.filter((x) => x.modul === 'GB' && x.rolle === r), osb = exp.bauteile.filter((x) => x.modul === 'GB' && x.rolle === 'DBL'), balken = exp.bauteile.filter((x) => x.modul === 'GB' && /^(RB|DB)$/.test(x.rolle)), sfu = gb('FUN'), gel = exp.projekt.gelaende
  const ks = mitte(sf[0]), us = sf.map((q) => q.u), zOsb = Math.round(-Math.min(...osb.map((x) => w.ort(x).z0))), boden = (k, q) => k.zeichne(balken, q).zeichne(osb, { ...q, farbe: OSB })
  const erde = (k, u, s0, s1, t = 130) => flaeche(o, k, [P(u, s0, gel), P(u, s1, gel), P(u, s1, gel - t), P(u, s0, gel - t)], ...ERDE, 1.4)
  const seite = sek.length > 0, blattA = [
    ['Schrauben', (y, nr) => {
      const k = bild(o, exp, { nr, t: 'Schwelle von oben: wo die Schrauben sitzen', sub: 'Maße ab dem linken Ende, von innen gesehen. Außen ist oben.', y, ansicht: V.oben, f: [-60, -tief - 90, lang + 60, 90], w: 1380, h: 260, x: 110, oben: 90 })
      k.zeichne(b(bps), { art: 'jetzt' }).zeichne([anb.b], { farbe: LATTE, vm: false }).zeichne(b(sf), { art: 'jetzt' })
      for (const q of w.rolle(...STAENDER, 'TR')) k.zeichne([q.b], { farbe: ['#ecd0a0', C.jetztRand], schnitt: 1000 })
      sf.forEach((q, i) => k.nr(P(q.u, tief * 0.68, d), i + 1, { r: 13, fill: C.vm }))
      kette(k, w, [0, ...us, lang], d, { eng: true }, tief); laufend(k, P, us, d, tief, cm1)
      k.hin(P(anb.u0 + 100, -15, d), 90, -62, 'Anschlagbrett außen', { chip: anb.b.buchstabe })
      text(o, 110, k.y1 + 124, `${sf.length} Schrauben 8 × ${Math.round(sf[0].b.laenge)} (${sf[0].b.buchstabe}), jede ${cm(ks)} cm von der Außenkante. Unterste Zeile: Maßband ab dem linken Ende.`, { g: 18 })
      return k.y1 + 140
    }],
    ['Wandfuß', (y, nr) => {
      const q = sf[Math.min(3, sf.length - 2)], u = q.u, sw = bps.find((e) => e.u0 <= u && e.u1 >= u), k = bild(o, exp, { nr, t: 'Schnitt durch Schwelle und Studioboden', sub: 'Links außen, rechts innen. Die Schraube muss in den 6 cm breiten Balken unter der Wand treffen.', y, ansicht: V.quer, f: [-110, -260, tief + 190, 190], w: 620, h: 760, x: 200 })
      boden(k, { schnitt: -u, vm: false }).zeichne([sw.b], { art: 'jetzt', schnitt: -u }).zeichne([anb.b], { farbe: LATTE, vm: false }).zeichne([q.b], { art: 'jetzt' })
      k.mass(P(u, 0, d), P(u, ks, d), cm(ks), { ab: 30 }).mass(P(u, tief, 0), P(u, tief, d), cm(d), { ab: -30 }).mass(P(u, tief, q.z0), P(u, tief, -zOsb), `${cm(-zOsb - q.z0)} im Balken`, { ab: -30 }).mass(P(u, -24, 0), P(u, -24, anb.z1), cm(anb.z1), { ab: 26 })
      k.hin(P(u, -12, 110), -70, -50, 'außen', { chip: anb.b.buchstabe }).hin(P(u, tief + 150, -zOsb / 2), 70, -40, 'OSB-Boden').hin(P(u, 30, -220), 210, 20, w.modul > 'W2' ? 'äußerer Bodenbalken' : 'Randbalken, 6 cm breit').label(P(u, tief * 0.68, d / 2), 'Schwelle')
      liste(o, k.x1 + 230, k.y0 + 90, 'So trefft ihr den Balken', [[`Strich ${cm(ks)} cm von der Außenkante`, 'auf die ganze Schwelle ziehen'], ['Schraube genau auf dem Strich', 'und senkrecht ansetzen'], ['Kopf bündig mit dem Holz, nicht tiefer'], ['Dreht die Schraube am Ende ganz leicht,', 'hat sie den Balken verfehlt: 5 cm daneben', 'noch eine setzen']])
      return k.y1 + 40
    }],
    ['Aufrichten', (y, nr) => {
      const r = H, k = bild(o, exp, { nr, t: 'Hochkippen, von der Seite gesehen', sub: 'Der Rahmen dreht sich um die Innenkante der Schwelle (Punkt D).', y, ansicht: V.quer, f: [-300, gel - 60, tief + r + 560, H + 330], w: 1000, h: 780, x: 120 })
      const ganz = [-300, tief + r + 560]; erde(k, 1, ...ganz, 60)
      boden(k, { vm: false }).zeichne(sfu, { farbe: BETON }).zeichne([anb.b], { farbe: LATTE, vm: false })
      const rahmen = (g, fill, strich = '') => { const c = Math.cos(g * Math.PI / 180), s = Math.sin(g * Math.PI / 180), T = (a, h) => P(0, tief + h * s - (tief - a) * c, h * c + (tief - a) * s); flaeche(o, k, [T(0, 0), T(tief, 0), T(tief, r), T(0, r)], fill, C.jetztRand, 2, strich ? `stroke-dasharray="${strich}"` : ''); return T }
      const T0 = rahmen(90, C.jetzt), T1 = rahmen(48, '#f3e3c8', '9 6'); rahmen(0, '#f3e3c8', '9 6')
      const B = (g) => P(0, tief + (r + 110) * Math.sin(g), (r + 110) * Math.cos(g)), bogen = Array.from({ length: 16 }, (_, i) => k.p(B((84 - i * 4.8) * Math.PI / 180)))
      for (let i = 1; i < bogen.length; i++) linie(o, bogen[i - 1], bogen[i], { farbe: AKZENT, w: 4 })
      k.pfeil(B(0.21), B(0.08)).nr(P(0, tief, 0), 'D', { r: 15, fill: C.vm }).label(T0(tief / 2, r / 2), 'Rahmen liegt').label(T1(tief / 2, r * 0.6), 'unterwegs', { dreh: -42 })
      k.mass(P(0, tief, gel), P(0, tief + r, gel), `${cm(r)}  so viel Platz braucht der Rahmen`, { ab: -30, seite: -1 }).hin(P(0, -12, 100), -30, -90, 'Anschlag')
      const kg = step.montage?.gewicht_kg || 0
      liste(o, k.x1 + 60, k.y0 + 60, 'Sicher aufrichten', [`Rahmen wiegt rund ${Math.round(kg / 10) * 10} kg`, ['zu zweit am Anfang rund', `${Math.round(kg / 4)} kg je Person`], ['Handschuhe an, aus den', 'Knien heben'], ['Stützen und Schrauber', 'vorher bereitlegen'], ['sonst niemand im', 'Kippbereich'], ['bei Wind nicht', 'aufrichten']])
      return k.y1 + 70
    }],
    ['Stützen', (y, nr) => {
      const k = bild(o, exp, { nr, t: 'Wo die zwei Stützen stehen', sub: 'Von innen gesehen, die Stützen stehen draußen. Erst Lot prüfen, dann die Schwelle festschrauben.', y, ansicht: V.innen, f: [-60, gel - 40, lang + 60, H + 40], w: 800, h: 600, x: 130 })
      k.zeichne(b(stw), { farbe: STAHL, vm: true }).zeichne(balken, { vm: false }).zeichne(osb, { farbe: OSB }).zeichne(b(alt)).zeichne([mdg.b], { farbe: LATTE, vm: false })
      stw.forEach((q, i) => k.nr(P(q.u, tief, 1200), `S${i + 1}`, { r: 17 }))
      kette(k, w, [0, ...stw.map((q) => q.u), lang], gel)
      k.hin(P(mdg.u, 0, H / 2), 60, -60, 'Montagelatte, außen', { chip: mdg.b.buchstabe })
      const q = stw[0], zy = q.b.teile.zyl, fuss = -w.Q(zy[0].slice(3, 6))[1], kz = zy.slice(2).map((v) => w.Q(v)[2]), kopf = (Math.min(...kz) + Math.max(...kz)) / 2, e = ern.filter((x) => Math.abs(x.u - q.u) < 300)
      const s = neben(o, exp, { t: 'Stütze außen, von der Seite', y, ansicht: V.quer, f: [-1650, gel - 800, tief + 260, H + 40], w: 480, h: 720, x: 1060 })
      erde(s, q.u, -1650, tief + 260, 800)
      boden(s, { schnitt: -q.u, vm: false }).zeichne(sfu, { farbe: BETON }).zeichne(b(alt.filter((x) => Math.abs(x.u - q.u) < 60 || /^(BP|TP)$/.test(x.b.rolle)))).zeichne([q.b], { farbe: STAHL }).zeichne(e.map((x) => x.b), { art: 'jetzt' })
      s.mass(P(q.u, 0, 0), P(q.u, 0, kopf), cm(kopf), { ab: 30 }).mass(P(q.u, -fuss, gel), P(q.u, 0, gel), cm(fuss), { ab: -40, seite: -1 }).mass(P(q.u, tief, 0), P(q.u, tief, H), cm(H), { ab: -28 })
      s.hin(P(q.u, e[0].s0, gel - 350), 90, 60, '2 Erdnägel, 80 cm', { chip: e[0].b.buchstabe }).hin(P(q.u, -fuss / 2, (kopf + gel) / 2), -40, -110, 'Richtstütze', { chip: q.b.buchstabe })
      return Math.max(k.y1 + 100, s.y1 + 60)
    }],
  ]
  const E = ['Ecke', (y, nr) => { // Seitenwände: Ecke von oben und Höhen der Schrauben
      const e = w.modul === 'W3' ? 0 : lang, ri = e ? -1 : 1, l = sek.filter((q) => Math.abs(q.u - e) < 200).sort((p, q) => p.z0 - q.z0), q = l[1], z = (q.z0 + q.z1) / 2, nach = exp.bauteile.filter((x) => x.modul === 'W2' && /^(ES|AS|BP)$/.test(x.rolle)), eb = w.rolle('ES').find((x) => Math.abs(x.u - e) < 100), us_ = [e - ri * 220, e + ri * 360].sort((p, r) => p - r)
      const k = bild(o, exp, { nr, t: 'Ecke zur Vorderwand', sub: 'Waagerechter Schnitt, von oben gesehen. Außen ist oben.', y, ansicht: V.oben, f: [us_[0], -tief - 60, us_[1], 60], w: 620, h: 420, x: 170, oben: 40 })
      k.zeichne(nach, { schnitt: z }).zeichne([eb.b], { art: 'jetzt', schnitt: z }).zeichne([q.b], { art: 'jetzt' })
      k.hin(P(e + ri * 30, tief * 0.75, z), ri * 90, 120, 'Randständer', { chip: eb.b.buchstabe }).hin(P(e - ri * 30, 120, z), -ri * 60, 150, 'Vorderwand').mass(P(q.u1 > q.u0 ? (ri > 0 ? q.u1 : q.u0) : q.u, 0, z), P(ri > 0 ? q.u1 : q.u0, mitte(q), z), cm(Math.round(mitte(q))), { ab: 50 })
      const s = neben(o, exp, { t: 'Vier Schrauben je Ecke', sub: 'Randständer von innen gesehen', y, ansicht: V.innen, f: [e - 130, -40, e + 130, H + 40], w: 300, h: 720, x: 1010, oben: 60 })
      s.zeichne(nach).zeichne([eb.b], { art: 'jetzt' }).zeichne(b(l), { art: 'jetzt' }); l.forEach((x, i) => s.mass(P(e, 0, i ? (l[i - 1].z0 + l[i - 1].z1) / 2 : 0), P(e, 0, (x.z0 + x.z1) / 2), cm(Math.round((x.z0 + x.z1) / 2 - (i ? (l[i - 1].z0 + l[i - 1].z1) / 2 : 0))), { ab: -90 }))
      liste(o, 170, k.y1 + 110, 'Fertig, wenn alles stimmt', [['Beide Wände außen in einer Flucht'], ['Ecke oben, mittig und unten dicht'], ['4 Schrauben 8 × 160 vorn, 4 hinten'], ['Alle Wände im Lot'], ['Stützen und Montagelatten bleiben dran']], { haken: true })
      return Math.max(k.y1 + 320, s.y1 + 20)
    }]
  const alle = seite ? [...blattA.slice(0, 3), E] : blattA
  return geplant(fertig(step, o, [...alle, ['Paket', (y, nr) => paket(o, exp, step, y, nr, { alt: w.modul === 'W1' ? [] : ['ANB', ...(w.modul === 'W2' ? ['ERN'] : [])] })]]))
}

/* ── Studioboden ── */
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
      liste(o, k.x1 + 80, k.y0 + 30, 'Fertig, wenn alles stimmt', [['Leitungspläne geprüft, hier liegt nichts'], ['Beide Diagonalen gleich lang,', 'höchstens 5 mm Unterschied'], ['Alle Schnüre auf einer Höhe,', `am höchsten Punkt ${cm(g.schnur - g.gel)} cm über dem Boden`], ['Keine Schnur berührt den Boden'], ['Acht Farbpunkte am Boden']], { haken: true })
      return k.y1 + 30
    }],
  ])
  return geplant(blatt(o, B.h, plan.step, B.tabs))
}

export const BLATT_STUDIO = { ...BLATT_STUDIO2, 'GB.01': absteckBlatt }
