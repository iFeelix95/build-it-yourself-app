/** Zeichenblätter Wasser und Ablauf im Technikraum (Modul TE). Bilder aus den Bauteilen des Exports, Höhen über der Rohplatte. */
import { C } from './roofPlan.js'
import { ANSICHT, bild, liste, stapel, tabelle } from './bauBild.js'
import { abwasser } from './modulRegie.js'
import { cm } from './stepPlan.js'
import { technik } from './technikRegie.js'
import { M, blatt, titel } from './zeichnen.js'

const GLAS = ['#efe9df', '#b9b1a6'], OSB = ['#e6d3b0', '#8a6a3c'], WOLLE = ['#eee6c8', '#c9bd94'], FASER = ['#c9b089', '#8a6a3c'], SCHALUNG = ['#b98260', '#6d3f22'], BLAU = '#1d5fa8', ROT = '#a92f22'

/** Gemeinsames: Nordwand und Badwand von innen, Teile dieses Schritts und die davor */
function zeichner(plan, exp) {
  const a = technik(exp, abwasser(exp)), o = [], { boden, ff, osb, xT } = a
  const holz = (re) => exp.bauteile.filter((b) => re.test(b.modul) && b.lage && /^(Ständer|Schwelle)/.test(b.bauteilart))
  const p = (id) => a.o(a.N(id)), jetzt = a.teile.filter((b) => b.schritt === plan.stepId), vorher = a.teile.filter((b) => b.schritt < plan.stepId && b.rolle !== 'THB')
  /** Punkt auf der Ansicht: u = rechts, z = hoch */
  const N = (u, z) => [u, osb - 60, z], W = (u, z) => [xT, u, z]
  const wand = (seite, y, nr, t, sub, f, opt) => {
    const nord = seite === 'nord', P = nord ? N : W, k = bild(o, exp, { nr, t, sub, y, ansicht: nord ? ANSICHT.sued : ANSICHT.ost, f, w: 1080, h: 1200, x: 210, oben: 30, ...opt })
    k.zeichne(holz(nord ? /^W(1|13)$/ : /^W18$/), { farbe: GLAS }).schnur(P(f[0], boden), P(f[2], boden), { farbe: C.linie, w: 3, strich: '' }).schnur(P(f[0], ff), P(f[2], ff), { strich: '4 6' })
    if (nord) k.schnur(N(xT, boden), N(xT, f[3]), { farbe: C.linie, w: 3, strich: '' }); else k.schnur(W(a.y0, boden), W(a.y0, f[3]), { farbe: C.linie, w: 3, strich: '' })
    return k
  }
  /** Rohre dieses Schritts nach Länge, mit Ort */
  const zuschnitt = (re, wo) => jetzt.filter((b) => re.test(b.rolle)).map((b) => [b.buchstabe, wo(b), cm(b.laenge)])
  return { a, o, p, jetzt, vorher, N, W, wand, zuschnitt, chip: (id) => a.N(id).buchstabe, x: (v) => cm(v - xT), hoch: a.ueber }
}

/* ── TE.01 ── */
function platteBlatt(plan, exp) {
  const z = zeichner(plan, exp), { a, o, jetzt, N, wand, x, hoch } = z, { xT, boden, osb, px, pz, latten, platte, hahn, manschette: man, stelle } = a, xs = latten.map((b) => a.o(b)[0]), da = a.wandX.length, h = stelle(osb), aussen = a.aussen
  const B = stapel(o, [
    ['Ansicht', (y, nr) => {
      const k = wand('nord', y, nr, 'Nordwand im Technikraum, von innen', 'Waagerechte Maße ab der fertigen Wand zum Bad, Höhen ab der Rohplatte. Die Ständer liegen hinter der OSB.', [xT - 60, boden - 60, xT + 1500, 2250], { w: 900 })
      k.zeichne(a.wandLatten, { farbe: ['#efe4cd', '#b59f78'] }).zeichne(latten, { art: 'jetzt' }).zeichne([platte], { art: 'jetzt', deck: 0.45 }).zeichne([...a.plattenS, ...a.lattenS, man, hahn], { art: 'jetzt', kreise: true })
      xs.forEach((q, i) => k.mass(N(xT, 2080 + i * 65), N(q, 2080 + i * 65), x(q), { ab: 0 }))
      k.mass(N(xT, 640), N(px[0], 640), x(px[0]), { ab: 0 }).mass(N(px[0], 640), N(px[1], 640), cm(px[1] - px[0]), { ab: 0 }).mass(N(xT, 420), N(h[0], 420), x(h[0]), { ab: 0 }).schnur(N(h[0], 400), N(h[0], h[2]), { w: 1.6 })
      k.mass(N(px[0] - 60, boden), N(px[0] - 60, pz[0]), hoch(pz[0]), { ab: 0 }).mass(N(px[0] - 60, pz[0]), N(px[0] - 60, pz[1]), cm(pz[1] - pz[0]), { ab: 0 }).mass(N(h[0] + 170, boden), N(h[0] + 170, h[2]), hoch(h[2]), { ab: -10 })
      k.hin(N(px[1] - 30, 1650), 170, -40, ['Montageplatte', 'OSB 22 mm'], { chip: platte.buchstabe }).hin(N(xs[xs.length - 1], 1060), 260, -20, da ? ['kurze Latte dahinter,', '3 Schrauben 6 × 100'] : ['Latte dahinter,', 'je 3 Schrauben 6 × 100'], { chip: latten[0].buchstabe }).hin(N(h[0], h[2]), 190, -70, ['Außenhahn,', 'Loch 38 mm'], { chip: hahn.buchstabe })
      return k.y1 + 60
    }],
    ['Außenhahn', (y, nr) => {
      const X = h[0], f = [osb - 190, h[2] - 210, aussen + 150, h[2] + 210], k = bild(o, exp, { nr, t: 'Schnitt durch die Wand am Außenhahn', sub: 'Links innen, rechts draußen. Das Loch fällt 2 cm je Meter nach außen.', y, ansicht: ANSICHT.ost, f, w: 1180, h: 760, x: 170, oben: 40 })
      const feld = (y0, y1, [fi, ra]) => { const q = k.p([X, y0, f[3]]), r = k.p([X, y1, f[1]]); o.push(`<rect x="${q[0].toFixed(1)}" y="${q[1].toFixed(1)}" width="${(r[0] - q[0]).toFixed(1)}" height="${(r[1] - q[1]).toFixed(1)}" fill="${fi}" stroke="${ra}" stroke-width="2"/>`) }
      feld(osb, osb + 15, OSB); feld(osb + 15, osb + 175, WOLLE); feld(osb + 175, osb + 235, FASER); feld(aussen - 25, aussen, SCHALUNG)
      for (const d of [-19, 19]) k.schnur([X, osb, stelle(osb)[2] + d], [X, aussen, stelle(aussen)[2] + d], { strich: '8 6', w: 2 })
      k.zeichne([hahn, man], { art: 'jetzt', kreise: true })
      k.schnur([X, osb - 40, f[1]], [X, osb - 40, f[3]], { strich: '8 6' }).schnur([X, osb - 52.5, f[1]], [X, osb - 52.5, f[3]], { strich: '8 6' })
      k.mass([X, osb - 52.5, h[2] + 170], [X, aussen, h[2] + 170], cm(aussen - osb + 52.5), { ab: 0 })
      k.hin([X, osb - 46, h[2] - 150], -120, 40, ['später', 'Gipskarton']).hin([X, osb - 3, h[2] + 60], -110, -60, ['Manschette,', 'rundum geklebt'], { chip: man.buchstabe }).hin([X, osb + 8, h[2] - 120], 60, 100, ['OSB, luftdicht']).hin([X, osb + 205, h[2] - 120], 20, 100, ['Holzfaserplatte']).hin([X, aussen + 5, stelle(aussen)[2] + 30], 100, -90, ['Rosette', 'abdichten'], { chip: hahn.buchstabe })
      return k.y1 + 130
    }],
    ['Kontrolle', (y, nr) => {
      titel(o, String(nr), M, y + 40, 'Fertig, wenn alles stimmt')
      const u = liste(o, 90, y + 90, 'Montageplatte', [['jede Latte sitzt in einem Ständer'], [`${a.lattenS.length} Schrauben 6 × 100, ${a.plattenS.length} Schrauben 5 × 50`], ['Platte lotrecht, sie wackelt nicht']], { haken: true })
      const v = liste(o, 820, y + 90, 'Außenhahn', [['Loch liegt neben der Fassadenlatte'], ['Rohr fällt nach außen'], ['Manschette klebt ohne Falten'], ['Rosette außen abgedichtet'], ['Stopfen steckt noch auf dem Rohrende']], { haken: true })
      return Math.max(u, v) + 20
    }],
  ])
  return blatt(o, B.h, plan.step, B.tabs)
}

/* ── TE.02 ── */
function ablaufBlatt(plan, exp) {
  const z = zeichner(plan, exp), { a, o, jetzt, W, wand, chip, p, hoch } = z, { xT, boden, y0, fallZ, rohrX, schellen } = a, wm = p('TLF01')[1], yS = a.strang[1], ab = a.teile.length && exp.bauteile.filter((b) => b.modul === 'AB' && b.familie), yN = 6920, tri = p('TLF02'), sip = p('TLF04')
  const B = stapel(o, [
    ['Ansicht', (y, nr) => {
      const k = wand('west', y, nr, 'Wand zum Bad, vom Technikraum aus', 'Waagerechte Maße ab der fertigen Querwand (links), Höhen über der Rohplatte bis zur Rohrmitte.', [y0 - 40, boden - 60, 7330, 1720], { w: 1180, h: 760, x: 190 })
      k.zeichne(ab, { kreise: true }).zeichne(jetzt, { art: 'jetzt', kreise: true })
      schellen.forEach((b, i) => { const q = a.o(b)[1]; k.mass(W(y0, 900 - i * 95), W(q, 900 - i * 95), cm(Math.round((q - y0) / 5) * 5), { ab: 0 }).schnur(W(q, 880 - i * 95), W(q, a.o(b)[2] - 30), { w: 1.2 }) })
      k.mass(W(yS + 90, boden), W(yS + 90, fallZ(yS)), '', { ab: 0 }).label(W(yS + 110, 330), hoch(fallZ(yS)), { an: 'start', farbe: C.mass, fett: true }).mass(W(yN + 170, boden), W(yN + 170, fallZ(yN)), hoch(fallZ(yN)), { ab: -10 }).mass(W(y0, 1640), W(wm, 1640), a.ab(wm), { ab: 0 }).schnur(W(wm, 1500), W(wm, 1650), { w: 1.2 })
      k.hin(W(tri[1] + 240, tri[2] + 90), 40, -120, ['Trichter für', 'Tropfwasser'], { chip: chip('TLF02') }).hin(W(wm - 185, sip[2] + 200), -150, -40, ['Waschmaschine,', 'Geruchsverschluss'], { chip: chip('TLF04') }).label(W(6400, fallZ(6400) + 70), '1,5 % Gefälle nach links', { farbe: BLAU, fett: true })
      return k.y1 + 60
    }],
    ['Waschmaschine', (y, nr) => {
      const k = bild(o, exp, { nr, t: 'Anschluss der Waschmaschine', sub: 'Von unten nach oben stecken. Links der Blick auf die Wand, rechts die Reihenfolge.', y, ansicht: ANSICHT.ost, f: [wm - 330, fallZ(wm) - 90, wm + 200, sip[2] + 330], w: 640, h: 760, x: 140, oben: 30 })
      k.zeichne(jetzt, { art: 'jetzt', kreise: true }).schnur([rohrX, wm, fallZ(wm)], [rohrX, wm, sip[2] + 130], { strich: '14 6 3 6', w: 1.6 })
      const teile = [['TLF01', 'Abzweig DN 50/50'], ['TLR03', 'Rohr DN 50'], ['TLF03', 'Reduktion DN 50/40'], ['TLF04', 'Geruchsverschluss']]
      const hz = [fallZ(wm), fallZ(wm) + 72, p('TLF03')[2] + 12, sip[2] + 55]
      teile.forEach(([id, t], i) => k.hin([rohrX, wm + 24, hz[i]], 150, -20, t, { chip: chip(id) }))
      const u = tabelle(o, k.x1 + 280, k.y0 + 40, 'Rohre DN 50 ablängen', [['Teil', 60], ['Wo', 260], ['cm', 80, 'end']], [['TLR01', 'Strang bis Abzweig'], ['TLR02', 'Abzweig bis Trichter'], ['TLR03', 'unter der Reduktion']].map(([id, t]) => [chip(id), t, cm(a.N(id).laenge)]))
      liste(o, k.x1 + 280, u + 40, 'Merken', [['Längen ohne Muffe'], ['Rohrmitte 9,8 cm vor der Wand'], ['Schellen erst offen setzen,', 'Rohre hineinlegen, dann Deckel zu'], ['Schlauchtülle zeigt in den Raum']])
      return k.y1 + 50
    }],
    ['Kontrolle', (y, nr) => {
      titel(o, String(nr), M, y + 40, 'Fertig, wenn alles stimmt')
      return liste(o, 90, y + 90, 'Ablauf', [['Rohr fällt überall zum Strang'], ['jede Muffe sitzt am Strich'], ['Eimer Wasser im Trichter: alles bleibt trocken'], ['vier Deckel fest'], ['Trichter abgedeckt, bis der Filter läuft']], { haken: true }) + 20
    }],
  ])
  return blatt(o, B.h, plan.step, B.tabs)
}

/* ── TE.03 ── */
function kaltBlatt(plan, exp) {
  const z = zeichner(plan, exp), { a, o, jetzt, vorher, N, W, wand, chip, p, x, hoch } = z, { xT, boden, px, pz, platte, y0 } = a, xz = p('TVF01')[0], xk = p('TVF08')[0], zf = p('TVF02')[2], zo = p('TVF07')[2], h = p('TVF12'), badX = p('TVF16')[0], wmH = p('TVF17')
  const istWM = (b) => /^TE-(TVA06|TVS05|TVS06|TVF17|TVR17|TVI1[345]|TVB0[12])$/.test(b.id), nord = jetzt.filter((b) => !istWM(b))
  const wo = { TVR01: 'Zähler bis Bogen', TVR02: 'vor dem Filter', TVR03: 'nach dem Filter', TVR04: 'unter dem T-Stück', TVR05: 'über dem T-Stück', TVR06: 'obere Leitung', TVR07: 'vor dem Hahn', TVR08: 'zum Speicher', TVR09: 'über dem Hahn', TVR10: 'Hahn bis T-Stück', TVR11: 'über der Kappe', TVR12: 'zum Außenhahn', TVR13: 'T-Stück zur Ecke', TVR14: 'in der Ecke', TVR15: 'über dem Hahn Bad', TVR16: 'unter dem Hahn Bad', TVR17: 'zur Waschmaschine' }
  const B = stapel(o, [
    ['Nordwand', (y, nr) => {
      const k = wand('nord', y, nr, 'Kaltwasser an der Nordwand, von innen', 'Waagerechte Maße ab der fertigen Wand zum Bad, Höhen über der Rohplatte bis zur Rohrmitte.', [xT - 60, boden - 60, xT + 1330, 2130], { w: 860, x: 250 })
      k.zeichne([platte], { farbe: OSB, deck: 0.35 }).zeichne(nord, { art: 'jetzt', kreise: true })
      for (const q of [zf, zo]) k.schnur(N(xT, q), N(px[1] + 130, q), { w: 1.4, strich: '4 6' })
      k.mass(N(px[1] + 110, boden), N(px[1] + 110, zf), hoch(zf), { ab: -20 }).mass(N(px[1] + 110, boden), N(px[1] + 110, zo), hoch(zo), { ab: -100 })
      k.mass(N(xT, 2080), N(xz, 2080), x(xz), { ab: 0 }).mass(N(xT, 2010), N(xk, 2010), x(xk), { ab: 0 }).mass(N(xT, 620), N(badX, 620), x(badX), { ab: 0 })
      k.hin(N(xz, 650), 130, 90, ['Zähler, setzt der', 'Wasserversorger'], { chip: chip('TVA01') }).hin(N(22924, zf - 130), -230, 100, ['Filter mit', 'Druckminderer'], { chip: chip('TVA02') }).hin(N(p('TVA03')[0], zo + 20), 240, -70, ['Hahn für', 'den Speicher'], { chip: chip('TVA03') }).hin(N(xk, p('TVA04')[2]), 330, 40, ['Hahn Küche', 'und Garten'], { chip: chip('TVA04') }).hin(N(badX, p('TVA05')[2]), -110, -70, ['Hahn', 'Bad'], { chip: chip('TVA05') }).hin(N(h[0], h[2]), 110, 90, 'zum Außenhahn', { chip: chip('TVF12') })
      return k.y1 + 70
    }],
    ['Waschmaschine', (y, nr) => {
      const k = wand('west', y, nr, 'Leitung zur Waschmaschine an der Wand zum Bad', 'Maße ab der fertigen Querwand (links) und über der Rohplatte.', [y0 - 40, boden - 60, 7330, 2000], { w: 1180, h: 800, x: 190 })
      k.zeichne(a.teile.filter((b) => /^TL/.test(b.rolle)), { kreise: true }).zeichne(jetzt.filter((b) => a.o(b)[0] < 22640), { art: 'jetzt', kreise: true })
      k.mass(W(y0, 1860), W(wmH[1], 1860), a.ab(wmH[1]), { ab: 0 }).schnur(W(wmH[1], 1870), W(wmH[1], wmH[2] + 40), { w: 1.2 }).mass(W(5000, boden), W(5000, wmH[2]), hoch(wmH[2]), { ab: 0 }).schnur(W(4980, wmH[2]), W(wmH[1], wmH[2]), { w: 1.2, strich: '4 6' })
      ;['TVS06', 'TVS05'].forEach((id, i) => k.mass(W(y0, 760 - i * 110), W(p(id)[1], 760 - i * 110), a.ab(Math.round((p(id)[1] - y0) / 5) * 5 + y0), { ab: 0 }).schnur(W(p(id)[1], 740 - i * 110), W(p(id)[1], wmH[2]), { w: 1.1, strich: '4 6' }))
      k.mass(W(7230, boden), W(7230, p('TVA05')[2]), hoch(p('TVA05')[2]), { ab: 0 }).hin(W(wmH[1], wmH[2] - 40), -140, 80, ['Wandwinkel mit', 'Geräteventil'], { chip: chip('TVA06') }).hin(W(6500, wmH[2]), 0, -100, 'Rohr d 16', { chip: chip('TVR17') })
      return k.y1 + 50
    }],
    ['Zuschnitt', (y, nr) => {
      titel(o, String(nr), M, y + 40, 'Rohre ablängen')
      const t = (d, re, xx, yy) => tabelle(o, xx, yy, `Rohr ${d}`, [['Teil', 60], ['Wo', 260], ['cm', 80, 'end']], jetzt.filter((b) => b.rolle === 'TVR' && re.test(a.typ(b))).map((b) => [b.buchstabe, wo[b.id.slice(3)], cm(b.laenge)]))
      const u = t('d 25', /25/, 90, y + 90), v = t('d 16', /16/, 560, y + 90), w = t('d 20', /20/, 1030, y + 90)
      const r = liste(o, 560, Math.max(v, w) + 40, 'Merken', [['Längen von Rohrende zu Rohrende, so abschneiden'], ['Zwischen zwei Pressstellen mindestens 7,3 cm'], ['Dämmschlauch endet vor Formteil und Schelle'], ['Rohrmitte an der Platte 10,3 cm vor der Platte']])
      return Math.max(u, r) + 30
    }],
    ['Kontrolle', (y, nr) => {
      titel(o, String(nr), M, y + 40, 'Fertig, wenn alles stimmt')
      return liste(o, 90, y + 90, 'Kaltwasser', [['Pfeil am Filter zeigt in Fließrichtung'], ['jeder Hebel lässt sich ganz drehen'], ['Kappen am Speicher und am Küchenrohr'], ['alle Schellen zu, senkrechte Rohre im Lot'], ['noch nichts gepresst']], { haken: true }) + 20
    }],
  ])
  return blatt(o, B.h, plan.step, B.tabs)
}

/* ── TE.04 ── */
function warmBlatt(plan, exp) {
  const z = zeichner(plan, exp), { a, o, jetzt, vorher, N, wand, chip, p, x, hoch } = z, { xT, boden, px, platte, osb } = a, zw = p('TVF19')[2], xk = p('TVF19')[0], xb = p('TVF23')[0]
  const wo = { TVR18: 'zum Speicher', TVR19: 'T-Stück bis Hahn', TVR20: 'über der Kappe', TVR21: 'obere Leitung', TVR22: 'in der Ecke', TVR23: 'über dem Hahn Bad', TVR24: 'unter dem Hahn Bad' }
  const B = stapel(o, [
    ['Nordwand', (y, nr) => {
      const k = wand('nord', y, nr, 'Warmwasser an der Nordwand, von innen', 'Das Kaltwasser ist hell gezeichnet. Höhen über der Rohplatte bis zur Rohrmitte.', [xT - 60, boden - 60, xT + 1330, 2130], { w: 860, x: 250 })
      k.zeichne([platte], { farbe: OSB, deck: 0.35 }).zeichne(vorher.filter((b) => /^TV/.test(b.rolle)), { farbe: ['#e4e9ee', '#9fb0c0'], kreise: true }).zeichne(jetzt, { art: 'jetzt', kreise: true })
      k.schnur(N(xT, zw), N(px[1] + 130, zw), { w: 1.4, strich: '4 6' }).mass(N(px[1] + 110, boden), N(px[1] + 110, zw), hoch(zw), { ab: -20 }).mass(N(xT, 2090), N(xk, 2090), x(xk), { ab: 0 }).mass(N(xT, 480), N(xb, 480), x(xb), { ab: 0 })
      k.hin(N(p('TVF18')[0], zw), 120, -60, ['vom Speicher,', 'Kappe'], { chip: chip('TVF18') }).hin(N(xk, p('TVA07')[2]), 230, 10, ['Hahn', 'Küche warm'], { chip: chip('TVA07') }).hin(N(xk, p('TVF20')[2]), 220, 90, 'Kappe', { chip: chip('TVF20') }).hin(N(xb, p('TVA08')[2]), -230, 20, ['Hahn', 'Bad warm'], { chip: chip('TVA08') })
      return k.y1 + 60
    }],
    ['Von oben', (y, nr) => {
      const f = [xT - 90, osb - 480, xT + 1130, osb + 30], k = bild(o, exp, { nr, t: 'Abstände von oben', sub: 'Oben die Außenwand, links die Wand zum Bad. Warm liegt an der Platte, kalt davor.', y, ansicht: ANSICHT.oben, f, w: 1180, h: 620, x: 170, oben: 40 }), kalt = p('TVF07')[1], warm = p('TVF19')[1]
      k.schnur([xT, f[1], 0], [xT, osb, 0], { farbe: C.linie, w: 3, strich: '' }).schnur([xT, osb, 0], [f[2], osb, 0], { farbe: C.linie, w: 3, strich: '' })
      k.zeichne([platte, ...a.latten], { farbe: OSB }).zeichne(vorher.filter((b) => /^TV[RFI]/.test(b.rolle) && !/^TE-(TVR17|TVI1[345])$/.test(b.id)), { farbe: ['#cfe0f1', BLAU], kreise: true }).zeichne(jetzt, { art: 'jetzt', kreise: true })
      k.mass([px[1] + 90, a.vorn, 0], [px[1] + 90, warm, 0], '', { ab: 0 }).label([px[1] + 110, (a.vorn + warm) / 2, 0], `warm ${cm(a.vorn - warm)}`, { an: 'start', farbe: ROT, fett: true }).mass([px[1] + 60, a.vorn, 0], [px[1] + 60, kalt, 0], '', { ab: 0 }).label([px[1] + 110, kalt, 0], `kalt ${cm(a.vorn - kalt)}`, { an: 'start', farbe: BLAU, fett: true })
      k.hin([p('TVF16')[0], p('TVF16')[1], 0], 90, 120, 'Bad kalt').hin([xb, p('TVF23')[1], 0], 130, 90, 'Bad warm').hin([px[1] - 200, a.vorn + 11, 0], 60, -110, 'Montageplatte', { chip: platte.buchstabe })
      return k.y1 + 60
    }],
    ['Zuschnitt', (y, nr) => {
      titel(o, String(nr), M, y + 40, 'Rohre ablängen, Hähne beschriften')
      const u = tabelle(o, 90, y + 90, 'Rohr mit rotem Dämmschlauch', [['Teil', 60], ['Wo', 260], ['cm', 80, 'end']], jetzt.filter((b) => b.rolle === 'TVR').map((b) => [b.buchstabe, `${/20/.test(a.typ(b)) ? 'd 20' : 'd 16'}, ${wo[b.id.slice(3)]}`, cm(b.laenge)]))
      const v = tabelle(o, 700, y + 90, 'Fünf Absperrhähne', [['Teil', 60], ['Schild', 320], ['Höhe cm', 120, 'end']], [['TVA05', 'Bad kalt'], ['TVA08', 'Bad warm'], ['TVA04', 'Küche und Garten kalt'], ['TVA07', 'Küche warm'], ['TVA03', 'Speicher']].map(([id, t]) => [chip(id), t, hoch(p(id)[2])]))
      const w = liste(o, 90, Math.max(u, v) + 40, 'Fertig, wenn alles stimmt', [['vier Kappen: zwei zum Speicher, zwei zur Küche'], ['Fachbetrieb hat gepresst und geprüft, schriftlich bestätigt'], ['jeder Hahn hat ein Schild'], ['Fotos mit Maßband gemacht']], { haken: true })
      return w + 30
    }],
  ])
  return blatt(o, B.h, plan.step, B.tabs)
}

export const BLATT_TECHNIK = { 'TE.01': platteBlatt, 'TE.02': ablaufBlatt, 'TE.03': kaltBlatt, 'TE.04': warmBlatt }
