/** Zeichnungen der Hüllen-Schritte (Fenster) im Reiter „Maße“. Aufbau wie dachPlaene2.js, geschnitten wird am echten Bauteil */
import { cm } from './stepPlan.js'
import { AKZENT, blatt, cm2, legende, linie, M, nord, rect, TEXT, titel } from './zeichnen.js'
import { C } from './roofPlan.js'
import { ANSICHT, bild, liste, stapel, tabelle } from './bauBild.js'
import { mitte } from './regieHilfe.js'
import { lageplan } from './dachPlaene2.js'
import { fallrohre, fenster, fensterbaenke, giebelplatten, kaesten, lattung, schalung, schrauben, tuer } from './huelleRegie.js'

const FARBE = { TUER: ['#cfd6db', '#3b464e'], BLATT: ['#b9c6d0', '#2f4a5f'], TSP: ['#e2d3b0', '#8a7350'], DBA: ['#6b5a8a', '#3d3158'], TWV: ['#d5dade', '#5c666d'], BETON: ['#dcdcd8', '#8d8d88'], FEN: ['#ffffff', '#4a5157'], FFL: ['#e3edf5', '#2f5f86'], FGL: ['#a9d3e4', '#2f7f9e'], FMB: ['#4b5055', '#15181a'], FKZ: ['#c4632a', '#6d2f10'], FBD: ['#6b5a8a', '#3d3158'] }

function fensterBlatt(plan, exp) {
  const L = lageplan(plan, exp), { h } = L, teile = exp.bauteile.filter((b) => b.schritt === plan.step.id), fen = teile.filter((b) => b.rolle === 'FEN' && b.familie && b.familie.orte)
  if (!fen.length) return null
  const F = fen.map((b) => fenster(b, teile)), f = F[0], { W, H, P, Q } = f, o = [], sr = schrauben(f), fuge = 12
  const an = f.n.findIndex((v) => Math.abs(v) > 0.5), au = 1 - an
  const INNEN = { p: (q) => { const [u, v, z] = Q(q); return [u, z, v] }, achse: an }
  const WAAG = { p: (q) => { const [u, v, z] = Q(q); return [u, -v, z] }, achse: 2 } // von oben, außen oben im Bild
  const SENK = { p: (q) => { const [u, v, z] = Q(q); return [v, z, u] }, achse: au } // außen links
  const nah = (b) => { const [u, v] = Q(mitte(b)); return u > -900 && u < W + 900 && Math.abs(v) < 400 }
  const wand = exp.bauteile.filter((b) => /^W\d+$/.test(b.modul) && b.lage && !/Verbindung/.test(b.bauteilart) && !/^P[I]$/.test(b.rolle) && nah(b))
  const vorher = exp.bauteile.filter((b) => ['FKZ', 'FBD'].includes(b.rolle) && nah(b))
  const S = (k, c) => {
    k.zeichne(wand, { schnitt: c })
    for (const b of vorher) k.zeichne([b], { schnitt: c, farbe: FARBE[b.rolle] })
    for (const b of [f.band, f.b, f.glas, f.fluegel]) k.zeichne([b], { schnitt: c, farbe: FARBE[b.rolle], rand: 1.8 })
    return k
  }
  const li = sr.filter((q) => q.seite === 'links').sort((a, b) => a.a[2] - b.a[2]), un = sr.filter((q) => q.seite === 'unten').sort((a, b) => a.a[0] - b.a[0]), ob = sr.filter((q) => q.seite === 'oben').sort((a, b) => a.a[0] - b.a[0])
  const imHolz = -li[0].e[0] - fuge, nurZyl = (l) => ({ ...f.schrauben, teile: { zyl: l.map((q) => f.schrauben.teile.zyl[q.i]) } })
  const bs = f.schrauben.buchstabe, z0 = f.z0
  const B = stapel(o, [
    ['Übersicht', (y, nr) => {
      const k = bild(o, exp, { nr, t: `${F.length} Fenster, rundherum`, sub: 'Grundriss. Reihenfolge der Nummern, alle Fenster von innen einsetzen.', y, ansicht: ANSICHT.oben, f: [h.x0 - 700, h.y0 - 700, h.x1 + 700, h.y1 + 700], w: 860, h: 640, x: 60 })
      k.zeichne(exp.bauteile.filter((b) => /^W\d+$/.test(b.modul) && b.lage && b.bauteilart === 'Schwelle/Rähm'), { art: 'leise' })
      F.forEach((g, i) => { linie(o, k.p(g.P(0, 60, 0)), k.p(g.P(g.W, 60, 0)), { farbe: AKZENT, w: 9 }); k.nr(g.P(g.W / 2, -420, 0), i + 1, { fill: i ? TEXT : AKZENT }) })
      nord(o, k.x1 - 10, k.y0 + 20)
      const kg = (g) => Math.round(((g.W - 196) * (g.H - 196) * 30 + 0) / 1e6 + (2 * (g.W + g.H) + 2 * (g.W + g.H - 136)) * 0.003)
      const yy = tabelle(o, k.x1 + 60, k.y0 + 10, 'Fenster (Außenmaß Rahmen, cm)', [['Nr.', 60], ['Teil', 70], ['Breite', 100, 'end'], ['Höhe', 100, 'end'], ['Unterkante', 130, 'end'], ['Gewicht', 120, 'end']],
        F.map((g, i) => [String(i + 1), g.b.buchstabe, cm(g.W), cm(g.H), cm(g.z0), `≈ ${kg(g)} kg`]))
      liste(o, k.x1 + 60, yy + 40, 'Vor dem Auspacken prüfen', [['Öffnung messen: überall 2,4 cm', 'größer als der Rahmen'], ['Unterkante = Höhe über der Bodenplatte'], ['Klötze und Anschlussband liegen']], { haken: true })
      return k.y1 + 20
    }],
    ['Schrauben', (y, nr) => {
      const k = bild(o, exp, { nr, t: 'Fenster 1 von innen, Flügel ausgehängt', sub: 'Hier sitzen die 12 Schrauben und die Klötze. Gleiches Bild für alle Fenster dieser Größe.'.replace('12', sr.length), y, ansicht: INNEN, f: [-330, -230, W + 330, H + 230], w: 1000, h: 1020, x: 230, oben: 40 })
      k.zeichne(wand)
      for (const b of vorher) k.zeichne([b], { farbe: FARBE[b.rolle] })
      k.zeichne([f.band], { farbe: FARBE.FMB }).zeichne([f.b], { farbe: FARBE.FEN, rand: 1.8 }).zeichne([nurZyl(sr)], { art: 'jetzt' })
      for (const b of vorher.filter((q) => q.rolle === 'FKZ')) k.zeichne([b], { farbe: FARBE.FKZ })
      k.mass(P(0, 0, H), P(W, 0, H), `${cm(W)}`, { ab: 120 })
      k.mass(P(W, 0, 0), P(W, 0, H), `${cm(H)}`, { ab: -190 })
      k.mass(P(-fuge, 0, 0), P(-fuge, 0, li[0].a[2]), cm(li[0].a[2]), { ab: 150 })
      li.slice(1).forEach((q, i) => k.mass(P(-fuge, 0, li[i].a[2]), P(-fuge, 0, q.a[2]), cm2(q.a[2] - li[i].a[2]), { ab: 150 }))
      k.mass(P(-fuge, 0, li[li.length - 1].a[2]), P(-fuge, 0, H), cm(H - li[li.length - 1].a[2]), { ab: 150 })
      const kette = [0, ...un.map((q) => q.a[0]), W]
      kette.slice(1).forEach((u, i) => k.mass(P(kette[i], 0, -fuge), P(u, 0, -fuge), cm2(u - kette[i]), { ab: -110, seite: -1 }))
      const xl = k.x1 + 50
      liste(o, xl, k.y0 + 60, 'Merken', [[`${sr.length} Rahmenschrauben (${bs}):`, `je ${li.length} links und rechts,`, `je ${un.length} oben und unten`], ['höchstens 15 cm', 'von der Ecke'], ['höchstens 70 cm', 'dazwischen'], ['Klötze (orange) 2 cm', 'neben den Schrauben'], ['Beide Diagonalen gleich:', `${cm(Math.hypot(W, H))} cm, höchstens`, '2 mm Unterschied']])
      return k.y1 + 90
    }],
    ['Schnitt seitlich', (y, nr) => {
      const c = li[1].a[2], k = S(bild(o, exp, { nr, t: 'Waagerechter Schnitt durch die linke Seite', sub: 'Von oben gesehen, außen ist oben im Bild. Geschnitten in Höhe der mittleren Schraube, Flügel geschlossen.', y, ansicht: WAAG, f: [-190, -175, 190, 75], w: 900, h: 640, x: 330, oben: 90 }), P(0, 0, c)[2] - f.z0)
      k.zeichne([nurZyl([li[1]])], { art: 'jetzt' })
      k.label(P(0, -68, c), 'außen', { dy: -26, fett: true, farbe: AKZENT }).label(P(0, 168, c), 'innen', { fett: true, farbe: AKZENT })
      k.mass(P(li[1].e[0], 0, c), P(-fuge, 0, c), `${cm2(imHolz)} im Holz`, { ab: -260, seite: -1 }).mass(P(-fuge, 0, c), P(0, 0, c), '1,2', { ab: 60 }).mass(P(0, 0, c), P(li[1].a[0], 0, c), cm2(li[1].a[0]), { ab: 60 })
      k.hin(P(-120, 60, c), -70, 70, ['Ständer an', 'der Öffnung']).hin(P(-120, -30, c), -70, -10, 'Holzfaser').hin(P(-6, 72, c), -120, 150, ['Multifunktionsband'], { chip: f.band.buchstabe })
        .hin(P(10, 12, c), 60, -130, 'Blendrahmen', { chip: f.b.buchstabe }).hin(P(80, 95, c), 150, 70, 'Flügel', { chip: f.fluegel.buchstabe }).hin(P(150, 62, c), 90, -30, 'Dreifachglas', { chip: f.glas.buchstabe }).hin(P(li[1].a[0] - 3, li[1].a[1], c), 150, 230, [`Schraube 7,5 × ${Math.round(li[1].laenge)}:`, 'Kopf liegt im Falz an'], { chip: bs })
      return k.y1 + 40
    }],
    ['Schnitt unten', (y, nr) => {
      const kl = vorher.find((q) => q.rolle === 'FKZ'), u = un[0].a[0]
      const k = S(bild(o, exp, { nr, t: 'Senkrechter Schnitt durch die Brüstung', sub: 'Außen ist links. Geschnitten durch die erste untere Schraube. Der Klotz (gestrichelt) liegt 2 cm daneben und trägt das Gewicht.', y, ansicht: SENK, f: [-110, -175, 210, 155], w: 900, h: 700, x: 330, oben: 40 }), u)
      k.zeichne([nurZyl([un[0]])], { art: 'jetzt' }).zeichne([kl], { farbe: ['none', FARBE.FKZ[0]], nur: [0], strich: '9 6', rand: 3 })
      k.label(P(0, -85, 130), 'außen', { fett: true, farbe: AKZENT }).label(P(0, 180, 130), 'innen', { fett: true, farbe: AKZENT })
      k.mass(P(0, 170, -fuge), P(0, 170, 0), '1,2', { ab: -40 }).mass(P(0, 0, 0), P(0, 82, 0), '8,2 Rahmentiefe', { ab: -330, seite: -1 }).mass(P(0, un[0].a[1], un[0].e[2]), P(0, un[0].a[1], -fuge), `${cm2(-un[0].e[2] - fuge)} im Holz`, { ab: -330 })
      k.hin(P(0, 20, -6), -260, 40, ['Tragklotz 10 × 5 × 1,2'], { chip: kl.buchstabe }).hin(P(0, -61, -70), -110, 60, ['Anschlussband führt', 'Wasser nach außen'], { chip: vorher.find((q) => q.rolle === 'FBD').buchstabe }).hin(P(0, 100, -60), 260, 30, ['Brüstungsholz', '8 × 16']).hin(P(0, 10, 35), -200, -60, 'Blendrahmen', { chip: f.b.buchstabe }).hin(P(0, 95, 70), 200, -40, 'Flügel', { chip: f.fluegel.buchstabe })
      legende(o, 90, k.y1 + 50, [[C.vorher, C.vorherRand, 'Wand (steht schon)'], ['none', FARBE.FKZ[0], 'Klotz daneben'], [...FARBE.FMB, 'Multifunktionsband'], [...FARBE.FFL, 'Flügel']])
      return k.y1 + 70
    }],
    ['Kontrolle', (y, nr) => {
      titel(o, String(nr), M, y + 40, 'Fertig, wenn alles stimmt')
      const a = liste(o, 90, y + 90, 'Rahmen', [['Rahmen außen bündig mit den Ständern'], ['lotrecht und waagerecht, Diagonalen gleich'], ['alle Schraubenköpfe liegen an, keiner ist versenkt'], ['Keile sind heraus, Klötze bleiben drin']], { haken: true })
      liste(o, 820, y + 90, 'Flügel und Fuge', [['öffnet, kippt und schließt ohne zu streifen'], ['Spalt zwischen Flügel und Rahmen rundum gleich'], ['nach 2 Stunden: Band füllt die Fuge rundum,', 'nirgends Licht zu sehen']], { haken: true })
      return a + 10
    }],
  ])
  return blatt(o, B.h, plan.step, B.tabs)
}

function schalungBlatt(plan, exp) {
  const teile = exp.bauteile.filter((b) => b.schritt === plan.step.id), S = schalung(teile, exp.bauteile)
  if (!S) return null
  const { h, vor } = lageplan(plan, exp), { v, P, reihen: R, schr, vm, deck, name, L, T, aus } = S, o = [], n = R.length, { giebel } = S
  const seite = (b) => { const m = mitte(b); return Math.abs(m[T] - S.vor) < 420 }
  const rolle = (...r) => vor.filter((b) => r.includes(b.rolle) && (b.teile ? seite(b) : true))
  const wand = vor.filter((b) => /^W\d+$/.test(b.modul) && b.lage && !/Verbindung/.test(b.bauteilart) && seite(b))
  const vorn = ANSICHT[{ Süd: 'sued', Nord: 'nord', West: 'west', Ost: 'ost' }[name]], SENK = { p: (q) => [-aus * (q[T] - S.vor), q[2], q[L]], achse: L } // außen links
  const latte = S.latten.filter((q) => q.x1 - q.x0 < 60 && q.z0 < 10 && q.z1 > 2500).sort((a, b) => v * (a.x0 - b.x0))[2], xs = (latte.x0 + latte.x1) / 2
  const Z = P, brettFarbe = ['#e0b080', '#7a4b1f'], zwei = ['#cf9a66', '#7a4b1f']
  const amSchnitt = (z0, z1) => S.bretter.filter((q) => q.x0 <= xs && q.x1 >= xs && q.z1 > z0 && q.z0 < z1)
  const schraubenBei = (z0, z1) => schr.teile.zyl.map((q, i) => ({ q, i })).filter(({ q }) => Math.abs(q[L] - xs) < 3 && q[2] > z0 && q[2] < z1)
  const schnitt = (k, z0, z1, sr = true) => {
    k.zeichne(wand, { schnitt: xs }).zeichne(rolle('FLA'), { schnitt: xs, farbe: ['#efe3cf', '#8a7350'] }).zeichne(rolle('FLP', 'SP', 'STB', 'HFT', 'LGT', 'DB'), { schnitt: xs, vm: false })
    k.zeichne([S.leiste], { schnitt: xs, farbe: zwei }); amSchnitt(z0, z1).forEach((q) => k.zeichne([q.b], { schnitt: xs, farbe: R.findIndex((r) => r.bretter.includes(q)) % 2 ? zwei : brettFarbe, rand: 2 }))
    if (sr) k.zeichne([{ ...schr, teile: { zyl: schraubenBei(z0, z1).map((e) => e.q) } }], { art: 'jetzt' })
    return k
  }
  const kb = schr.buchstabe, cw = S.leiste.buchstabe, z0 = S.l.z0
  const gruppen = new Map()
  for (const q of S.bretter) { const l = Math.round(q.x1 - q.x0); gruppen.set(l, (gruppen.get(l) || 0) + 1) }
  const laengen = [...gruppen].sort((a, b) => b[0] - a[0]), lfm = S.bretter.reduce((a, q) => a + q.x1 - q.x0, 0) / 1000
  const B = stapel(o, [
    ['Ansicht', (y, nr) => {
      const x0 = Math.min(...S.bretter.map((q) => q.x0)), x1 = Math.max(...S.bretter.map((q) => q.x1)), links = v > 0 ? x0 : -x1
      const k = bild(o, exp, { nr, t: `Seite ${name} von außen: ${n} Reihen, ${S.bretter.length} Bretter`, sub: 'Zahlen links = Reihe. Senkrechte Striche in den Reihen = Stöße, immer auf einer Latte und versetzt.', y, ansicht: vorn, f: [links - 260, -230, links + (x1 - x0) + 260, R[n - 1].z1 + 120], w: 1420, h: 760, x: 100, oben: 70 })
      k.zeichne(rolle('FEB', 'FLB', 'FEN', 'HTU', 'HST', 'HSF', 'FBA'), { art: 'leise' })
      R.forEach((r, i) => r.bretter.forEach((q) => k.zeichne([q.b], { farbe: i % 2 ? zwei : brettFarbe, rand: 1.6 })))
      if (giebel) k.zeichne(rolle('OGB'), { farbe: ['#f4f1ea', '#8a7350'], deck: 0.85 })
      R.forEach((r, i) => { if (i % 2 === 0) k.nr(P(v > 0 ? x0 - 330 : x1 + 330, 0, (r.z0 + r.z1) / 2), r.nr, { r: 13, fill: i ? undefined : AKZENT }) })
      k.pfeil(P(v > 0 ? x0 + 100 : x1 - 100, 0, -170), P(v > 0 ? x0 + 1700 : x1 - 1700, 0, -170)).label(P(v > 0 ? x0 + 1800 : x1 - 1800, 0, -170), 'hier anfangen, von links nach rechts', { an: 'start', farbe: AKZENT, fett: true })
      return k.y1 + 40
    }],
    ['Zuschnitt', (y, nr) => {
      titel(o, String(nr), M, y + 40, 'Zuschnitt', `Alle Bretter Douglasie 1,9 × 14,6 cm (${cw}), Lagerlänge 4 m. Erst sägen, wenn die Reihe darunter sitzt: Nachmessen geht vor Liste.`)
      const je = Math.ceil(laengen.length / 3), t = [0, 1, 2].map((i) => laengen.slice(i * je, (i + 1) * je)).filter((l) => l.length)
      const e = t.map((l, i) => tabelle(o, 90 + i * 330, y + 110, i ? '' : 'Länge in cm', [['Stück', 90], ['Länge', 150, 'end']], l.map(([a, c]) => [`${c} ×`, cm(a)])))
      liste(o, 1110, y + 110, 'Merken', [[`${zahl1(lfm)} m Bretter mit Sägeresten`, 'etwas mehr bestellen'], ['Jede Schnittkante mit', 'Hirnholzschutz streichen'], ['Kurze Reste reichen', 'zwischen den Fenstern'], ['Kein Brett der Länge', 'nach auftrennen: die', 'Höhe geht genau auf']])
      return Math.max(...e, y + 360)
    }],
    ['Fuß', (y, nr) => {
      const b0 = R[0].bretter[0], sr = schraubenBei(-40, 125), so = sr.filter(({ q }) => q[2] > 60)[0], su = sr.filter(({ q }) => q[2] > 15 && q[2] < 60)[0]
      const k = schnitt(bild(o, exp, { nr, t: 'Schnitt unten: Anfangsleiste und erste Reihen', sub: 'Außen ist links. Geschnitten durch eine Latte. Hinter den Brettern steigt Luft auf.', y, ansicht: SENK, f: [-70, -70, 150, 270], w: 620, h: 900, x: 480, oben: 50 }), -100, 270)
      const pl = exp.decken && exp.decken.find((d) => d.art === 'bodenplatte')
      if (pl) { const py = pl.kontur.map((q) => q[T]), rand = -aus * ((aus < 0 ? Math.min(...py) : Math.max(...py)) - S.vor), a = k.auf([rand, 0]), b = k.auf([150, -70]); rect(o, a[0], a[1], b[0], b[1], '#dcdad6', '#8b8780', 1.4) }
      k.label(Z(xs, 62, 262), 'außen', { fett: true, farbe: AKZENT, dy: 10 })
      k.mass(Z(xs, 41, z0), Z(xs, 41, R[1].z0), `${cm(Math.round(deck))} von Reihe zu Reihe`, { ab: 110 }).mass(Z(xs, 41, R[1].z0), Z(xs, 41, b0.zt), `${cm(S.ueber)} überlappt`, { ab: 60 })
      k.mass(Z(xs, -60, z0), Z(xs, -60, 0), '2', { ab: -230 })
      k.hin(Z(xs, 8, z0 + 30), -260, 80, ['Anfangsleiste', '1,5 × 4,5 cm'], { chip: cw }).hin(Z(xs, -15, 215), 300, -20, ['Latte 3 × 5,', 'daneben Luft']).hin(Z(xs, -60, 160), 260, 20, 'Holzfaser').hin(Z(xs, -120, -35), 120, 10, 'Bodenplatte')
      if (so) k.hin(so.q.slice(0, 3), -330, -40, ['obere Schraube: 1,7 cm', 'unter der Brettkante'], { chip: kb })
      if (su) k.hin(su.q.slice(0, 3), -250, 10, [`untere Schraube: ${cm(Math.round(S.unten / 5) * 5)} cm`, 'über der Unterkante'], { chip: kb })
      return k.y1 + 40
    }],
    giebel ? ['Giebel', (y, nr) => {
      const r0 = R.findIndex((r, i) => i && Math.max(...r.bretter.map((q) => q.x1)) - Math.min(...r.bretter.map((q) => q.x0)) < S.l.x1 - S.l.x0 - 20), a = R[r0], xa = (r) => (v > 0 ? Math.min(...r.bretter.map((q) => q.x0)) : Math.max(...r.bretter.map((q) => q.x1))), x = xa(a), o0 = v > 0 ? x : -x
      const k = bild(o, exp, { nr, t: 'Am Dachrand: schräg sägen', sub: 'Von außen. Orange = Ortgangbrett, es sitzt schon 6 cm vor der Schalung und verdeckt die Brettenden.', y, ansicht: vorn, f: [o0 - 560, a.z0 - 300, o0 + 1000, a.z0 + 620], w: 1000, h: 600, x: 90, oben: 60 })
      k.zeichne(rolle('FEB'), { art: 'leise' }); R.forEach((r, i) => r.bretter.forEach((q) => k.zeichne([q.b], { farbe: i % 2 ? zwei : brettFarbe, rand: 1.6 })))
      k.zeichne(rolle('OGB'), { farbe: ['none', AKZENT], rand: 3 })
      k.mass(P(xa(a), 0, R[r0 + 1].z0), P(xa(R[r0 + 1]), 0, R[r0 + 1].z0), cm(Math.abs(xa(R[r0 + 1]) - xa(a))), { ab: 60 })
      liste(o, k.x1 + 60, k.y0 + 20, 'Merken', [['Säge auf 30° stellen,', 'gleicher Winkel für', 'alle Reihen'], ['Länge in der Liste =', 'untere Brettkante, dort', 'anreißen und schräg', 'nach oben sägen'], ['Von unten hinter das', 'Ortgangbrett schieben,', '1 cm Luft zum Dach'], ['Schnittkanten streichen']])
      return k.y1 + 30
    }] : ['Traufe', (y, nr) => {
      const zo = R[n - 1].z1, k = schnitt(bild(o, exp, { nr, t: 'Schnitt oben an der Traufe', sub: 'Die letzte Reihe passt mit voller Brettbreite. Der Spalt darüber bleibt offen.', y, ansicht: SENK, f: [-240, zo - 260, 160, zo + 130], w: 860, h: 780, x: 360, oben: 50 }), zo - 300, zo + 10)
      k.hin(Z(xs, 25, zo + 8), -230, -60, ['hier strömt die Luft', 'heraus: 2 cm frei lassen']).hin(Z(xs, 30, zo - 30), -260, 50, 'letzte Reihe', { chip: cw })
      return k.y1 + 30
    }],
    ['Kontrolle', (y, nr) => {
      titel(o, String(nr), M, y + 40, 'Fertig, wenn alles stimmt')
      const a = liste(o, 90, y + 90, 'Bretter', [['jede Reihe waagerecht, alle 5 Reihen nachgemessen'], ['kein Stoß direkt über dem anderen'], ['3 mm Luft an jedem Stoß und an der Laibung'], ['alle Schnittkanten gestrichen']], { haken: true })
      liste(o, 820, y + 90, 'Schrauben und Luft', [['je Latte zwei Schrauben, Köpfe bündig'], ['unten Lüftungsprofil frei, 30 cm Abstand zum Boden'], [giebel ? 'am Dachrand keine Brettenden zu sehen' : 'oben 2 cm Luft unter dem Dach']], { haken: true })
      return a + 10
    }],
  ])
  return blatt(o, B.h, plan.step, B.tabs)
}
const zahl1 = (q) => Math.round(q).toLocaleString('de-DE')

/** Außenansicht einer Seite; Ausschnitt in Seitenkoordinaten */
const vonAussen = (S) => ({ p: (q) => { const [x, r, z] = S.Q(q); return [x, z, r] }, achse: S.T })
/** Waagerechter Schnitt einer Seite von oben, außen oben im Bild */
const vonOben = (S) => ({ p: (q) => { const [x, r, z] = S.Q(q); return [x, r, z] }, achse: 2 })
/** Senkrechter Schnitt quer durch die Wand, außen links */
const quer = (S) => ({ p: (q) => { const [x, r, z] = S.Q(q); return [-r, z, x] }, achse: S.L })
const anSeite = (S, exp, rollen, breite = 150) => exp.bauteile.filter((b) => rollen.includes(b.rolle) && (b.lage || b.teile || b.profil || b.familie) && (() => { const m = S.Q(mitte(b)); return m[1] > -200 && m[1] < breite && m[0] > -200 && m[0] < S.breite + 200 })())

function lattungBlatt(plan, exp) {
  const { h } = lageplan(plan, exp), teile = exp.bauteile.filter((b) => b.schritt === plan.step.id), D = lattung(teile, h)
  if (D.length < 4) return null
  const o = [], d0 = D[0], ke = d0.latten[0].b.buchstabe, ka = d0.latten[2].b.buchstabe, ks = d0.flv.buchstabe, kp = d0.flp.buchstabe, rahmen = ['BP', 'TP', 'ES', 'AS', 'ST', 'KS', 'TR', 'HD', 'SL', 'CT', 'CB', 'GST', 'GOR', 'RB', 'DBL', 'HFG']
  const hoch = (d) => Math.max(...d.latten.map((l) => l.z1)), listen = (d) => { const m = new Map(); for (const l of d.latten) { const k = `${l.x1 - l.x0 > 60 ? ke : ka}|${Math.round(l.z1 - l.z0)}`; m.set(k, (m.get(k) || 0) + 1) } return [...m].map(([q, n]) => [...q.split('|'), n]).sort((a, b) => (a[0] === ke ? 0 : 1) - (b[0] === ke ? 0 : 1) || b[1] - a[1]) }
  const G = giebelplatten(teile, h)
  const B = stapel(o, [
    ...G.slice(0, 1).map((g) => ['Giebel', (y, nr) => {
      const { S, platten } = g, p0 = platten[0], top = Math.max(...platten.map((p) => p.z0 + Math.max(p.li, p.re))), kg = p0.b.buchstabe, kt = p0.hgs.buchstabe
      const k = bild(o, exp, { nr, t: `Giebeldreieck ${S.name}: ${platten.length} Holzfaserplatten`, sub: 'Von außen gesehen. Höhen = linke und rechte Plattenkante in cm. Der andere Giebel hat dieselben Zuschnitte.', y, ansicht: vonAussen(S), f: [-200, p0.z0 - 260, S.breite + 200, top + 120], w: 1240, h: 500, x: 90, oben: 40 })
      k.zeichne(anSeite(S, exp, rahmen, 10), { art: 'leise', vm: false }).zeichne(platten.map((p) => p.b), { art: 'jetzt' }).zeichne(platten.map((p) => p.hgs))
      platten.forEach((p, i) => { k.nr(S.P((p.x0 + p.x1) / 2, 60, p.z0 + Math.min(p.li, p.re) / 2), i + 1); k.mass(S.P(p.x0, 60, p.z0), S.P(p.x1, 60, p.z0), '125', { ab: 26, seite: -1 }) })
      const a = tabelle(o, 90, k.y1 + 60, `Zuschnitt Holzfaser 6 cm (${kg}), je Giebel`, [['Platte', 110], ['links', 130, 'end'], ['rechts', 130, 'end'], ['breit', 130, 'end']], platten.map((p, i) => [String(i + 1), cm(p.li), cm(p.re), '125']))
      const b = liste(o, 820, k.y1 + 60, `Schrauben 6 × 120 (${kt})`, [[`${platten.reduce((n, p) => n + p.hgs.teile.zyl.length, 0)} Stück je Giebel`], ['auf jedem Ständer unter der Platte'], ['unten in den Randbalken, 8 cm hoch'], ['oben in den Giebelsparren'], ['Stoß immer mitten auf dem Ständer']])
      return Math.max(a, b) + 20
    }]),
    ...D.map((d) => [d.S.name, (y, nr) => {
      const { S } = d, H = hoch(d), k = bild(o, exp, { nr, t: `Seite ${S.name} von außen`, sub: 'Maße unten = Lattenmitte ab linker Rahmenecke. Hinter jeder langen Latte steht ein Ständer.', y, ansicht: vonAussen(S), f: [-250, -120, S.breite + 250, H + 120], w: 1240, h: 620, x: 90, oben: 70 })
      k.zeichne(anSeite(S, exp, rahmen, 10), { art: 'leise', vm: false }).zeichne([d.flp], { farbe: ['#5d6b77', '#26303a'] }).zeichne(d.latten.map((l) => l.b), { art: 'jetzt' })
      let zuletzt = -999
      for (const l of d.latten.filter((q) => q.z0 < 5)) { const m = (l.x0 + l.x1) / 2, q = k.p(S.P(m, 60, 0)); const tief = q[0] - zuletzt < 46; if (!tief) zuletzt = q[0]; k.halo(q[0], k.y1 + (tief ? 42 : 20), cm(m), { g: 16, farbe: C.mass, an: 'middle', fett: true }) }
      const l = listen(d), sp = Math.ceil(l.length / 3); let ym = 0
      for (let i = 0; i < 3; i++) { const t = l.slice(i * sp, (i + 1) * sp); if (t.length) ym = Math.max(ym, tabelle(o, 90 + i * 400, k.y1 + 70, i ? ' ' : `Zuschnitt: ${ke} = Brett 3 × 10, ${ka} = Latte 3 × 5`, [['', 70], ['Länge cm', 130, 'end'], ['Stück', 100, 'end']], t.map(([q, a, n]) => [q, cm(+a), String(n)]))) }
      return ym + 20
    }]),
    ['Schnitt', (y, nr) => {
      const { S } = d0, l = d0.latten[0], x = (l.x0 + l.x1) / 2, z = l.schrauben[0].z, k = bild(o, exp, { nr, t: 'Schnitt unten an der Ecke', sub: 'Senkrecht geschnitten durch das Brett an der Hausecke. Außen ist links.', y, ansicht: quer(S), f: [-130, -90, 190, 230], w: 900, h: 760, x: 330, oben: 30 })
      k.zeichne(anSeite(S, exp, [...rahmen, 'PA', 'SPB', 'MB'], 80), { schnitt: x, vm: false }).zeichne([d0.flp], { farbe: ['#26303a', '#26303a'], schnitt: x }).zeichne([l.b], { art: 'jetzt', schnitt: x }).zeichne([d0.flv], { nur: [l.schrauben[0].i], art: 'jetzt' })
      k.mass(S.P(x, 90, 200), S.P(x, 60, 200), '3', { ab: 0 }).mass(S.P(x, 60, 200), S.P(x, 0, 200), '6', { ab: 0 }).mass(S.P(x, 0, z - 28), S.P(x, -50, z - 28), '5 im Holz', { ab: 0 })
      k.hin(S.P(x, 80, 160), -110, -20, ['Brett 3 × 10,', 'nur an der Ecke'], { chip: ke }).hin(S.P(x, 75, 1), -120, 60, ['gelochter Winkel, bündig mit', 'Oberkante Bodenplatte'], { chip: kp }).hin(S.P(x, 30, 180), 60, -150, 'Holzfaser').hin(S.P(x, -40, z), 220, 40, 'Schraube 6 × 140', { chip: ks }).hin(S.P(x, -60, 200), 190, -60, 'Ständer')
      return k.y1 + 40
    }],
    ['Kontrolle', (y, nr) => {
      titel(o, String(nr), M, y + 40, 'Fertig, wenn alles stimmt')
      const a = liste(o, 90, y + 90, 'Latten', [['jede lange Latte sitzt auf einem Ständer'], ['alle in einer Flucht, höchstens 3 mm Unterschied'], ['Schrauben höchstens 50 cm auseinander'], ['neben jeder Öffnung bündig mit der Laibung']], { haken: true })
      liste(o, 820, y + 90, 'Luftschicht', [['Winkel unten, an der Traufe und an jeder Öffnung'], ['kein Loch zugeschraubt oder zugeklebt'], ['nirgends ein Spalt über 1 cm für Mäuse']], { haken: true })
      return a + 10
    }],
  ])
  return blatt(o, B.h, plan.step, B.tabs)
}

function bruestungBlatt(plan, exp) {
  const fen = exp.bauteile.filter((b) => b.rolle === 'FEN' && b.familie && b.familie.orte), teile = exp.bauteile.filter((b) => b.schritt === plan.step.id)
  if (!fen.length || !teile.some((b) => b.rolle === 'FBD')) return null
  const { h } = lageplan(plan, exp), F = fen.map((b) => fenster(b, exp.bauteile)), f = F[0], { P, Q, W } = f, o = [], zb = -12, an = f.n.findIndex((v) => Math.abs(v) > 0.5), au = 1 - an
  const bei = (g, r) => teile.filter((b) => b.rolle === r && (() => { const [u, v] = g.Q(mitte(b)); return u > -200 && u < g.W + 200 && Math.abs(v) < 300 })())
  const bd = bei(f, 'FBD')[0], kz = bei(f, 'FKZ')[0], kb = bd.buchstabe, kk = kz.buchstabe
  const lagen = (g) => bei(g, 'FKZ')[0].teile.quader.map((q) => { const a = g.Q(q.slice(0, 3)), e = g.Q(q.slice(0, 3).map((w, i) => w + q[3 + i] * q[12] + q[6 + i] * q[13])); return Math.min(a[0], e[0]) + 12 }).sort((a, b) => a - b)
  const nah = exp.bauteile.filter((b) => /^W\d+$/.test(b.modul) && b.lage && !/Verbindung/.test(b.bauteilart) && b.rolle !== 'PI' && (() => { const [u, v] = Q(mitte(b)); return u > -900 && u < W + 900 && Math.abs(v) < 400 })())
  const B = stapel(o, [
    ['Übersicht', (y, nr) => {
      const k = bild(o, exp, { nr, t: `${F.length} Öffnungen`, sub: 'Grundriss mit Nummern. Klotzlage = linke Klotzkante, gemessen von der linken Laibung, von innen gesehen.', y, ansicht: ANSICHT.oben, f: [h.x0 - 700, h.y0 - 700, h.x1 + 700, h.y1 + 700], w: 800, h: 600, x: 60 })
      k.zeichne(exp.bauteile.filter((b) => /^W\d+$/.test(b.modul) && b.lage && b.bauteilart === 'Schwelle/Rähm'), { art: 'leise' })
      F.forEach((g, i) => { linie(o, k.p(g.P(0, 60, 0)), k.p(g.P(g.W, 60, 0)), { farbe: AKZENT, w: 9 }); k.nr(g.P(g.W / 2, -420, 0), i + 1, { fill: i ? TEXT : AKZENT }) })
      nord(o, k.x1 - 10, k.y0 + 20)
      const yy = tabelle(o, k.x1 + 50, k.y0 + 10, 'Zuschnitt und Klötze (cm)', [['Nr.', 60], ['Band', 110, 'end'], ['Klotz 1', 110, 'end'], ['Klotz 2', 110, 'end'], ['Klotz 3', 110, 'end']], F.map((g, i) => { const l = lagen(g); return [String(i + 1), cm(g.W + 124), ...[0, 1, 2].map((q) => (l[q] == null ? '' : cm(l[q])))] }))
      liste(o, k.x1 + 50, yy + 40, 'Vorher prüfen', [['Brüstung trocken und abgefegt'], ['waagerecht, höchstens 2 mm', 'Gefälle auf 1 m']], { haken: true })
      return k.y1 + 20
    }],
    ['Von innen', (y, nr) => {
      const k = bild(o, exp, { nr, t: 'Öffnung 1 von innen', sub: 'Band 5 cm an beiden Laibungen hoch, Klötze auf dem Band.', y, ansicht: { p: (q) => { const [u, v, z] = Q(q); return [u, z, v] }, achse: an }, f: [-200, -220, W + 200, 160], w: 1150, h: 420, x: 110, oben: 40 }), l = lagen(f)
      k.zeichne(nah).zeichne([bd], { farbe: FARBE.FBD }).zeichne([kz], { farbe: FARBE.FKZ })
      l.forEach((a, i) => k.mass(P(-12, 0, zb), P(a - 12, 0, zb), cm(a), { ab: -60 - i * 44, seite: -1 }))
      k.mass(P(W + 12, 0, zb), P(W + 12, 0, zb + 51), '5', { ab: -40 })
      return k.y1 + 40
    }],
    ['Schnitt', (y, nr) => {
      const q0 = lagen(f)[0], u = q0 - 12 + 25, k = bild(o, exp, { nr, t: 'Schnitt durch die Brüstung', sub: 'Außen ist links. Geschnitten durch den ersten Klotz.', y, ansicht: { p: (q) => { const [a, v, z] = Q(q); return [v, z, a] }, achse: au }, f: [-140, -170, 220, 90], w: 1000, h: 680, x: 290, oben: 40 })
      k.zeichne(nah, { schnitt: u }).zeichne([bd], { farbe: [FARBE.FBD[0], FARBE.FBD[0]], schnitt: u, rand: 4 }).zeichne([kz], { farbe: FARBE.FKZ, schnitt: u })
      k.mass(P(u, -61, zb), P(u, 41, zb), '10', { ab: 110 }).mass(P(u, -61, zb), P(u, -61, zb - 80), '8', { ab: 50 }).mass(P(u, 0, zb), P(u, 82, zb), '8,2 Klotz', { ab: 60 })
      k.hin(P(u, -61, zb - 60), -120, 50, ['Band läuft außen', 'über die Kante'], { chip: kb }).hin(P(u, 60, -4), 170, -80, 'Klotz 1,2 cm dick', { chip: kk }).hin(P(u, -30, -120), -160, 90, 'Holzfaser').hin(P(u, 100, -60), 220, 40, ['Brüstungsholz', '8 × 16'])
      return k.y1 + 40
    }],
    ['Kontrolle', (y, nr) => {
      titel(o, String(nr), M, y + 40, 'Fertig, wenn alles stimmt')
      const a = liste(o, 90, y + 90, 'Band', [['keine Falten, keine Blasen'], ['an beiden Seiten 5 cm hoch, nicht eingeschnitten'], ['außen 8 cm auf der Holzfaser']], { haken: true })
      liste(o, 820, y + 90, 'Klötze', [['Wasserwaage liegt auf allen Klötzen auf'], ['Lage wie in der Tabelle, sonst trifft', 'eine Fensterschraube den Klotz']], { haken: true })
      return a + 10
    }],
  ])
  return blatt(o, B.h, plan.step, B.tabs)
}

function fallrohrBlatt(plan, exp) {
  const { h } = lageplan(plan, exp), teile = exp.bauteile.filter((b) => b.schritt === plan.step.id), G = fallrohre(teile, h)
  if (!G.length) return null
  const g = G[0], { P, o: O } = g, o = [], z = g.z, uk = -20, L = (v) => Math.hypot(...v), kurz = L(g.kurz), lang = L(g.lang)
  const nah = exp.bauteile.filter((b) => (b.lage || b.teile || b.profil || b.familie) && b.bauteilart !== 'Gerüst' && b.schritt !== plan.step.id && (() => { const m = mitte(b); return Math.abs(m[0] - g.x0) < 6500 && Math.abs(m[1] - P(0, 0, 0)[1]) < 1300 })())
  const haut = nah.filter((b) => ['FSB', 'FEB', 'FLB', 'RIN', 'RST', 'REN', 'STB', 'FEN', 'FFL', 'FGL', 'HST', 'HSF', 'HSG'].includes(b.rolle)), wand = nah.filter((b) => ['FSB', 'FLA', 'FAL', 'HFU', 'PA', 'DBL', 'RIN', 'RST', 'STB', 'SP', 'BP', 'TP', 'AS', 'BL'].includes(b.rolle) || b.bauteilart === 'Holzfaser')
  const rohr = [g.b, g.sch], B = stapel(o, [
    ['Ansicht', (y, nr) => {
      const k = bild(o, exp, { nr, t: `Fallrohr Seite ${g.seite}, von außen`, sub: 'Alle Höhen ab Unterkante des untersten Bretts. Das zweite Fallrohr hat dieselben Maße.', y, ansicht: g.seite === 'Süd' ? ANSICHT.sued : ANSICHT.nord, f: (() => { const x = (g.seite === 'Süd' ? 1 : -1) * g.x0; return [x - 1500, -330, x + 700, 3000] })(), w: 760, h: 1000, x: 90, oben: 20 })
      k.zeichne(haut).zeichne(rohr, { farbe: ['#5d6b77', '#26303a'] })
      k.mass(P(0, 0, uk), P(0, 0, z[0]), cm(z[0] - uk), { ab: 80 })
      z.slice(1).forEach((q, i) => k.mass(P(0, 0, z[i]), P(0, 0, q), cm(q - z[i]), { ab: 80 }))
      k.mass(P(0, 0, z[0] + 420), P(200, 0, z[0] + 420), '20', { ab: 0 })
      k.hin(O[0], -110, -40, 'Stutzen')
      const yy = tabelle(o, k.x1 + 60, k.y0 + 20, 'Teile für ein Fallrohr', [['Teil', 70], ['Was', 260], ['Länge', 100, 'end'], ['Stück', 90, 'end']], [
        [g.b.buchstabe, 'Bogen 40°, DN 100', '', '2'], [g.b.buchstabe, 'Rohr schräg', cm(kurz), '1'], [g.b.buchstabe, 'Rohr senkrecht', cm(lang), '1'], [g.sch.buchstabe, 'Schelle mit Stockschraube', '', String(z.length)]])
      liste(o, k.x1 + 60, yy + 40, 'Merken', [['beide Rohrstücke aus', `einem 3-m-Rohr (${cm(kurz + lang)} cm)`], ['20 cm neben der Rahmenecke', 'steht ein Ständer'], ['Metallsäge, Grat entfernen,', 'Schnittkante streichen']])
      return k.y1 + 30
    }],
    ['Seite', (y, nr) => {
      const yw = P(0, 0, 0)[1], a = g.aus, m = (r) => a * r + yw, k = bild(o, exp, { nr, t: 'Vom Stutzen zur Wand', sub: 'Schnitt durch die Rohrachse. Außen ist ' + (a < 0 ? 'links' : 'rechts') + '. Das obere Teil steckt immer 4 cm im unteren.', y, ansicht: ANSICHT.quer, f: [Math.min(m(-190), m(900)), 1660, Math.max(m(-190), m(900)), 2960], w: 1000, h: 1000, x: 260, oben: 30 })
      k.zeichne(wand, { schnitt: g.x0, vm: false }).zeichne(rohr, { farbe: ['#5d6b77', '#26303a'] })
      const ro = Math.abs(O[0][1] - yw)
      k.mass(P(0, g.r, 1740), P(0, ro, 1740), cm(ro - g.r), { ab: 0 }).mass(P(0, 131, 1960), P(0, g.r, 1960), cm(g.r - 131), { ab: -40 })
      k.hin(P(0, ro - 50, O[0][2] + 68), -110, -20, ['Bogen 4 cm über', 'den Stutzen'], { chip: g.b.buchstabe }).hin(summeP(O[1], g.kurz, 0.5), -130, 60, `Rohr ${cm(kurz)} cm`, { chip: g.b.buchstabe }).hin(P(0, g.r + 45, O[2][2] - 75), -140, 50, ['Rohr 4 cm über', 'den Bogen'], { chip: g.b.buchstabe }).hin(P(0, g.r + 52, z[z.length - 1]), -120, 90, 'Schelle', { chip: g.sch.buchstabe })
      return k.y1 + 30
    }],
    ['Schelle', (y, nr) => {
      const zz = z[0], yw = P(0, 0, 0)[1], x = g.x0, a = g.aus, k = bild(o, exp, { nr, t: 'Schelle von oben', sub: `Waagerechter Schnitt. Die Stockschraube steckt ${cm(275 - g.r)} cm im Ständer.`, y, ansicht: { p: (q) => [g.v * (q[0] - x), a * (q[1] - yw), q[2]], achse: 2 }, f: [-230, -120, 230, 300], w: 900, h: 760, x: 330, oben: 30 })
      k.zeichne(nah.filter((b) => !['FLP', 'FAL'].includes(b.rolle)), { schnitt: zz, vm: false }).zeichne(rohr, { schnitt: zz, farbe: ['#5d6b77', '#26303a'], vm: false })
      const q0 = P(0, g.r - 65, zz), q1 = P(0, g.r - 275, zz), A = k.p(q0), E = k.p(q1); linie(o, A, E, { farbe: C.vm, w: 10 * k.s })
      k.mass(P(90, 0, zz), P(90, 131, zz), '13,1', { ab: -60 }).mass(P(90, 131, zz), P(90, g.r, zz), cm(g.r - 131), { ab: -60 }).mass(P(-30, g.r - 275, zz), P(-30, 0, zz), cm(275 - g.r), { ab: 50 })
      k.hin(P(-20, -30, zz), -160, 60, 'Ständer').hin(P(-110, 30, zz), -110, 0, 'Holzfaser').hin(P(-65, g.r + 4, zz), -110, -40, ['Laschen mit je', 'einer Schraube'], { chip: g.sch.buchstabe }).hin(P(35, g.r + 35, zz), 130, -40, 'Fallrohr DN 100', { chip: g.b.buchstabe })
      return k.y1 + 40
    }],
    ['Kontrolle', (y, nr) => {
      titel(o, String(nr), M, y + 40, 'Fertig, wenn alles stimmt')
      const a = liste(o, 90, y + 90, 'Rohr', [['jedes obere Teil steckt 4 cm im unteren'], ['senkrechtes Rohr steht lotrecht'], ['unten im Standrohr, nicht auf dem Boden']], { haken: true })
      liste(o, 820, y + 90, 'Schellen und Wasser', [['Schellen fest, Rohr nicht gequetscht'], ['ein Eimer Wasser in der Rinne läuft', 'ohne Tropfen durch']], { haken: true })
      return a + 10
    }],
  ])
  return blatt(o, B.h, plan.step, B.tabs)
}
const summeP = (a, b, f) => a.map((q, i) => q + b[i] * f)

function kastenBlatt(plan, exp) {
  const { h } = lageplan(plan, exp), teile = exp.bauteile.filter((b) => b.schritt === plan.step.id), { K, paare } = kaesten(teile, h), k0 = K.find((q) => q.S.name === 'Süd' && !q.tuer)
  if (!k0 || paare.length !== 4) return null
  const o = [], kb = k0.b.buchstabe, ks = k0.sSeite[0].b.buchstabe, holz = ['BP', 'TP', 'ES', 'AS', 'ST', 'KS', 'TR', 'HD', 'SL', 'CT', 'CB'], um = (k0.x0 + k0.x1) / 2, S0 = k0.S, zS = (k0.z0 + k0.z1) / 2 + 60
  const vornL = (q) => q.links.z1 - q.links.z0, hintenL = (q) => (q.tuer ? vornL(q) : vornL(q) - q.tief * Math.tan(Math.PI / 12))
  const { s, v } = paare.find((p) => Math.hypot(mitte(p.v.b)[0] - h.x0, mitte(p.v.b)[1] - h.y0) < 400), VS = v.S, SE = VS.v * (h.x0 - (VS.L ? h.y0 : h.x0)) < 1 && v.x0 < 1000, zE = v.schrauben[2].z, spiegel = SE ? 1 : -1, xE = SE ? 0 : VS.breite
  const nahe = (S, x, r = ['PA', ...holz]) => anSeite(S, exp, r, 100).filter((b) => Math.abs(S.Q(mitte(b))[0] - x) < 1400)
  const B = stapel(o, [
    ['Kästen', (y, nr) => {
      const k = bild(o, exp, { nr, t: `${K.length} Laibungskästen`, sub: 'Grundriss mit Nummern. Alle Bretter 1,9 cm dick, unten bei Fenstern 15° schräg gesägt.', y, ansicht: ANSICHT.oben, f: [h.x0 - 700, h.y0 - 700, h.x1 + 700, h.y1 + 700], w: 620, h: 480, x: 60 })
      k.zeichne(exp.bauteile.filter((b) => /^W\d+$/.test(b.modul) && b.lage && b.bauteilart === 'Schwelle/Rähm'), { art: 'leise' })
      K.forEach((q, i) => { linie(o, k.p(q.S.P(q.x0, 60, 0)), k.p(q.S.P(q.x1, 60, 0)), { farbe: AKZENT, w: 9 }); k.nr(q.S.P((q.x0 + q.x1) / 2, 420, 0), i + 1, { fill: q === k0 ? AKZENT : TEXT }) })
      nord(o, k.x1 - 10, k.y0 + 20)
      const yy = tabelle(o, k.x1 + 40, k.y0 + 10, `Zuschnitt (${kb}), ${cm(k0.tief)} cm breit, Längen in cm`, [['Nr.', 60], ['2 × Seite vorn', 170, 'end'], ['hinten', 120, 'end'], ['1 × Kopf', 130, 'end'], ['', 130]], K.map((q, i) => [String(i + 1), cm(vornL(q)), cm(hintenL(q)), cm(q.kopf.x1 - q.kopf.x0), q.tuer ? 'Tür' : 'Fenster']))
      return Math.max(k.y1, yy) + 30
    }],
    ['Laibung', (y, nr) => {
      const k = bild(o, exp, { nr, t: 'Waagerechter Schnitt durch die Laibung', sub: 'Von oben gesehen, außen ist oben. Die Vorderkante steht so weit vor der Latte, wie die Schalung dick wird.', y, ansicht: vonOben(S0), f: [k0.x0 - 190, -170, k0.x0 + 260, 170], w: 1000, h: 760, x: 200, oben: 40 }), z = k0.sSeite.reduce((a, q) => (Math.abs(q.z - zS) < Math.abs(a.z - zS) ? q : a)).z, sch = k0.sSeite.filter((q) => q.x < um && Math.abs(q.z - z) < 1)
      k.zeichne(nahe(S0, k0.x0), { schnitt: z, vm: false }).zeichne(anSeite(S0, exp, ['FLA'], 100), { schnitt: z, farbe: ['#efe3cf', '#8a7350'] }).zeichne(exp.bauteile.filter((b) => b.rolle === 'FEN' && Math.abs(S0.Q(mitte(b))[0] - um) < 300 && Math.abs(S0.Q(mitte(b))[1]) < 300), { schnitt: z, farbe: FARBE.FEN }).zeichne([k0.b], { art: 'jetzt', schnitt: z }).zeichne([sch[0].b], { nur: sch.map((q) => q.i), art: 'jetzt' })
      const P = S0.P, x = k0.x0
      k.mass(P(x, 0, z), P(x, k0.tief, z), cm(k0.tief), { ab: -150 }).mass(P(x - 50, 90, z), P(x - 50, k0.tief, z), cm(k0.tief - 90), { ab: 60 })
      k.hin(P(x + 10, k0.tief - 12, z), 150, -40, 'Laibungsbrett', { chip: kb }).hin(P(x + 14, 75, z), 190, 10, ['Schraube 4,5 × 70, alle 45 cm', 'von innen in die Latte'], { chip: ks }).hin(P(x - 30, 70, z), -150, -60, 'Latte 3 × 5').hin(P(x - 100, 30, z), -130, 40, 'Holzfaser').hin(P(x + 60, -40, z), 200, 60, 'Fensterrahmen')
      return k.y1 + 40
    }],
    ['Hausecke', (y, nr) => {
      const P = VS.P, z = zE, k = bild(o, exp, { nr, t: 'Waagerechter Schnitt durch die Hausecke', sub: 'Von oben gesehen. Das breite Brett deckt die Kante des schmalen.', y, ansicht: vonOben(VS), f: SE ? [-190, -200, 260, 190] : [xE - 260, -200, xE + 190, 190], w: 1000, h: 820, x: 220, oben: 40 })
      const latten = teileLatten(exp), zeile = v.schrauben.filter((q) => Math.abs(q.z - z) < 1)
      k.zeichne([...nahe(VS, xE), ...exp.bauteile.filter((b) => b.rolle === 'PA' && Math.hypot(mitte(b)[0] - h.x0, mitte(b)[1] - h.y0) < 2600)], { schnitt: z, vm: false }).zeichne(latten, { schnitt: z, farbe: ['#efe3cf', '#8a7350'] }).zeichne([s.b], { farbe: ['#e3b98f', C.jetztRand], schnitt: z }).zeichne([v.b], { art: 'jetzt', schnitt: z }).zeichne([zeile[0].b], { nur: zeile.map((q) => q.i), art: 'jetzt' })
      const a = SE ? v.x0 : v.x1, e = SE ? v.x1 : v.x0
      k.mass(P(a, v.r1, z), P(e, v.r1, z), '19,5', { ab: 40 })
      k.hin(P(a + spiegel * 150, v.r1 - 20, z), spiegel * 170, -50, ['breites Brett 4,5 × 19,5,', 'kommt zuletzt'], { chip: v.b.buchstabe }).hin(P(a + spiegel * 22, 20, z), -spiegel * 130, 60, ['schmales Brett', '4,5 × 14,5'], { chip: s.b.buchstabe }).hin(P(a + spiegel * 22, v.r1 - 60, z), -spiegel * 130, -60, ['Schraube in die Kante', 'des schmalen Bretts'], { chip: ks }).hin(P(a + spiegel * 300, 75, z), spiegel * 30, -90, 'Luft 3 cm')
      return k.y1 + 40
    }],
    ['Eckbretter', (y, nr) => {
      titel(o, String(nr), M, y + 40, 'Zuschnitt Eckbretter')
      const g = new Map(); for (const p of paare) for (const w of [p.s, p.v]) { const l = Math.round(w.z1 - w.z0), key = `${w.b.buchstabe}|${w.b.h}|${l}`; g.set(key, (g.get(key) || 0) + 1) }
      const a = tabelle(o, 90, y + 90, 'Douglasie 4,5 cm dick', [['', 70], ['Breite cm', 150, 'end'], ['Länge cm', 150, 'end'], ['Stück', 110, 'end']], [...g].map(([q, n]) => { const [c, b, l] = q.split('|'); return [c, cm(+b), cm(+l), String(n)] }))
      const b = liste(o, 820, y + 90, 'Merken', [[`unten ${cm(-v.z0)} cm unter Oberkante Bodenplatte`], ['Hirnholz unten mit Hirnholzwachs streichen'], ['alle Schrauben vorbohren, Köpfe bündig'], ['lange Bretter gehören an den Giebel']])
      return Math.max(a, b) + 20
    }],
    ['Kontrolle', (y, nr) => {
      titel(o, String(nr), M, y + 40, 'Fertig, wenn alles stimmt')
      const a = liste(o, 90, y + 90, 'Kästen', [['Diagonalen gleich lang, höchstens 3 mm Unterschied'], ['Vorderkanten in einer Flucht (Schnur)'], [`${cm(k0.tief - 90)} cm vor der Latte`]], { haken: true })
      liste(o, 820, y + 90, 'Ecken', [['lotrecht in beide Richtungen'], ['breites Brett deckt das schmale bündig'], ['unteres Ende frei, kein Kontakt zum Boden']], { haken: true })
      return a + 10
    }],
  ])
  return blatt(o, B.h, plan.step, B.tabs)
}
const teileLatten = (exp) => exp.bauteile.filter((b) => b.rolle === 'FLA')

function fensterbankBlatt(plan, exp) {
  const teile = exp.bauteile.filter((b) => b.schritt === plan.step.id), F = fensterbaenke(teile), f = F[0]
  if (!f) return null
  const { h } = lageplan(plan, exp), { P, Q, W, b, fbk, klotz } = f, o = [], kb = b.buchstabe, kk = fbk.buchstabe, an = f.n.findIndex((v) => Math.abs(v) > 0.5), au = 1 - an
  const bei = (g, rollen, weit = 300) => exp.bauteile.filter((t) => rollen.includes(t.rolle) && (() => { const q = g.Q(mitte(t)); return q[0] > -weit && q[0] < g.W + weit && Math.abs(q[1]) < 300 && Math.abs(q[2]) < 2500 })())
  const wand = exp.bauteile.filter((t) => /^W\d+$/.test(t.modul) && t.lage && !/Verbindung/.test(t.bauteilart) && t.rolle !== 'PI' && (() => { const q = Q(mitte(t)); return q[0] > -900 && q[0] < W + 900 && Math.abs(q[1]) < 400 })())
  const B = stapel(o, [
    ['Zuschnitt', (y, nr) => {
      const k = bild(o, exp, { nr, t: `${F.length} Fensterbänke`, sub: 'Grundriss mit Nummern. Länge = Abstand der Laibungsbretter minus 6 mm. Trotzdem an jedem Fenster nachmessen.', y, ansicht: ANSICHT.oben, f: [h.x0 - 700, h.y0 - 700, h.x1 + 700, h.y1 + 700], w: 700, h: 520, x: 60 })
      k.zeichne(exp.bauteile.filter((t) => /^W\d+$/.test(t.modul) && t.lage && t.bauteilart === 'Schwelle/Rähm'), { art: 'leise' })
      F.forEach((g, i) => { linie(o, k.p(g.P(0, 60, 0)), k.p(g.P(g.W, 60, 0)), { farbe: AKZENT, w: 9 }); k.nr(g.P(g.W / 2, 420, 0), i + 1, { fill: i ? TEXT : AKZENT }) })
      nord(o, k.x1 - 10, k.y0 + 20)
      const yy = tabelle(o, k.x1 + 50, k.y0 + 10, 'Zuschnitt', [['Nr.', 60], [`Bank (${kb}) cm`, 170, 'end'], [`Klötze (${kk})`, 150, 'end'], ['Schrauben', 130, 'end']], F.map((g, i) => [String(i + 1), cm(g.W), String(g.klotz.length), String(g.schrauben.length)]))
      return Math.max(k.y1, yy) + 30
    }],
    ['Schnitt', (y, nr) => {
      const x = klotz[0].x0 + 25, k = bild(o, exp, { nr, t: 'Schnitt durch Fenster und Bank', sub: 'Außen ist links. Geschnitten durch Klotz und Schraube, die Schalung folgt in den nächsten Schritten.', y, ansicht: { p: (q) => { const [a, r, z] = Q(q); return [-r, z, a] }, achse: au }, f: [-230, -110, 150, 110], w: 1050, h: 640, x: 260, oben: 60 })
      k.zeichne(wand, { schnitt: x }).zeichne(bei(f, ['FLA']), { schnitt: x, farbe: ['#efe3cf', '#8a7350'] }).zeichne(bei(f, ['FBD']), { schnitt: x, farbe: [FARBE.FBD[0], FARBE.FBD[0]], rand: 3 }).zeichne(bei(f, ['FEN', 'FFL', 'FGL']), { schnitt: x, farbe: FARBE.FEN }).zeichne([fbk], { art: 'jetzt', schnitt: x }).zeichne([b], { schnitt: x, farbe: ['#4a78a8', '#1d3f63'], nur: [0] })
      k.zeichne([b], { nur: [f.schrauben[0].i], schnitt: x, farbe: ['#b3261e', '#7c1610'] })
      k.mass(P(x, 0, 0), P(x, 166, 0), '16,6', { ab: 130 }).mass(P(x, 0, klotz[0].z0), P(x, klotz[0].r1, klotz[0].z0), cm(klotz[0].r1), { ab: -60 }).mass(P(x, -4, 0), P(x, -4, 20), '2', { ab: -60 })
      k.hin(P(x, 120, -10), -120, -80, ['Fensterbank,', '8 % Gefälle'], { chip: kb }).hin(P(x, 165, -40), -70, 0, 'Tropfkante').hin(P(x, 46, klotz[0].z0 + 9), -90, 90, ['Klotz aus Brettrest,', 'geklebt'], { chip: kk }).hin(P(x, -15, 12), 260, -40, ['Schraube 3,9 × 25', 'mit Dichtscheibe']).hin(P(x, 60, klotz[0].z0 - 60), -100, 50, 'Dichtband').hin(P(x, -60, 70), 170, -30, 'Fensterrahmen')
      return k.y1 + 50
    }],
    ['Ende', (y, nr) => {
      const r = 110, k = bild(o, exp, { nr, t: 'Ende der Bank von vorn', sub: 'Schnitt 11 cm vor dem Rahmen. Der Abschluss steht hoch, zum Laibungsbrett bleiben 3 mm Luft.', y, ansicht: { p: (q) => { const [a, v, z] = Q(q); return [a, z, v] }, achse: an }, f: [-90, -90, 130, 70], w: 900, h: 560, x: 260, oben: 40 })
      k.zeichne(bei(f, ['FLB']), { schnitt: r, farbe: ['#e3b98f', C.jetztRand] }).zeichne([b], { schnitt: r, nur: [0], farbe: ['#4a78a8', '#1d3f63'] }).zeichne([b], { schnitt: r, nur: [1, 2], farbe: ['#8fb0d1', '#1d3f63'] })
      k.hin(P(-12, r, 30), -110, -30, 'Laibungsbrett').hin(P(-1.5, r, -30), -110, 50, '3 mm Luft').hin(P(6, r, 0), 170, -70, 'Abschluss, aufgesteckt', { chip: kb }).hin(P(90, r, -10), 120, 60, 'Fensterbank', { chip: kb })
      return k.y1 + 40
    }],
    ['Kontrolle', (y, nr) => {
      titel(o, String(nr), M, y + 40, 'Fertig, wenn alles stimmt')
      const a = liste(o, 90, y + 90, 'Bank', [['Wasser läuft nach vorn ab'], ['beim Aufstützen federt nichts'], ['links und rechts 3 mm Luft']], { haken: true })
      liste(o, 820, y + 90, 'Rahmen', [['Aufkantung liegt überall an'], ['Entwässerungsschlitze im Rahmen frei'], ['Schutzfolie erst nach der Schalung abziehen']], { haken: true })
      return a + 10
    }],
  ])
  return blatt(o, B.h, plan.step, B.tabs)
}

/** Haustür (HU.03) und Hebeschiebetür (HU.04) */
function tuerBlatt(plan, exp) {
  const teile = exp.bauteile.filter((b) => b.schritt === plan.step.id), f = tuer(teile)
  if (!f) return null
  const eins = (v) => cm(Math.round(v)), { h } = lageplan(plan, exp), { W, H, P, Q, hst, boden, profil } = f, o = [], sr = schrauben(f), fuge = 12
  const an = f.n.findIndex((v) => Math.abs(v) > 0.5), au = 1 - an
  const INNEN = { p: (q) => { const [u, v, z] = Q(q); return [u, z, v] }, achse: an }, WAAG = { p: (q) => { const [u, v, z] = Q(q); return [u, -v, z] }, achse: 2 }, SENK = { p: (q) => { const [u, v, z] = Q(q); return [v, z, u] }, achse: au }
  const nah = (b) => { const [u, v] = Q(mitte(b)); return u > -900 && u < W + 900 && Math.abs(v) < 400 }
  const wand = exp.bauteile.filter((b) => /^W\d+$/.test(b.modul) && b.lage && !/Verbindung/.test(b.bauteilart) && b.rolle !== 'PI' && nah(b))
  const platte = { teile: { quader: [[...P(-500, 0, boden - 300), ...f.x, ...f.n, 0, 0, 1, W + 1000, 900, 300]] } }
  const nach = (seite, k) => sr.filter((q) => q.seite === seite).sort((a, b) => a.a[k] - b.a[k]), li = nach('links', 2), ob = nach('oben', 0), un = nach('unten', 0)
  const nur = (l) => ({ ...f.schrauben, teile: { zyl: l.map((q) => f.schrauben.teile.zyl[q.i]) } })
  const [kr, kb, ks, kp, kd, kw] = [f.b, f.band, f.schrauben, f.tsp, f.dba, f.twv].map((q) => q.buchstabe), kf = hst ? f.fluegel[0].buchstabe : f.blatt.buchstabe
  const fluegel = hst ? f.fluegel : [f.blatt], hoch = profil.z1 - boden, name = hst ? 'Hebeschiebetür' : 'Haustür'
  const alles = (k, c) => {
    k.zeichne([platte], { schnitt: c, farbe: FARBE.BETON }).zeichne(wand, { schnitt: c }).zeichne([f.tsp], { schnitt: c, farbe: FARBE.TSP }).zeichne([f.dba], { schnitt: c, farbe: FARBE.DBA }).zeichne([f.band], { schnitt: c, farbe: FARBE.FMB })
    k.zeichne([f.b], { schnitt: c, farbe: FARBE.TUER, rand: 1.8 }).zeichne(f.glas, { schnitt: c, farbe: FARBE.FGL }).zeichne(fluegel, { schnitt: c, farbe: FARBE.BLATT, rand: 1.8 })
    return k
  }
  const B = stapel(o, [
    ['Übersicht', (y, nr) => {
      const k = bild(o, exp, { nr, t: `${name}: wo sie sitzt`, sub: 'Grundriss mit der Einbaustelle.', y, ansicht: ANSICHT.oben, f: [h.x0 - 700, h.y0 - 700, h.x1 + 700, h.y1 + 700], w: 700, h: 520, x: 60 })
      k.zeichne(exp.bauteile.filter((b) => /^W\d+$/.test(b.modul) && b.lage && b.bauteilart === 'Schwelle/Rähm'), { art: 'leise' })
      linie(o, k.p(P(0, 60, 0)), k.p(P(W, 60, 0)), { farbe: AKZENT, w: 9 }); k.nr(P(W / 2, -420, 0), 1, { fill: AKZENT }); nord(o, k.x1 - 10, k.y0 + 20)
      const yy = tabelle(o, k.x1 + 50, k.y0 + 10, 'Das brauchst du (cm)', [['Teil', 70], ['Was', 330], ['Maß', 200, 'end']], [
        [kd, 'Butylband 30 breit', `${cm(W + 24 + 200)} lang`], [kp, 'Einstandsprofil', `${cm(W)} × ${cm(profil.v1 - profil.v0)} × ${cm(hoch)}`], [kw, 'Winkel mit Schrauben', `${f.winkel.length} Stück`],
        [kr, hst ? 'Rahmen' : 'Haustür, Rahmenmaß', `${cm(W)} × ${cm(H)}`], [kb, 'Multifunktionsband', `${cm(W + 2 * H)} lang`], [ks, 'Rahmenschraube 7,5 × 132', `${sr.length} Stück`]])
      liste(o, k.x1 + 50, yy + 40, 'Vor dem Auspacken messen', [[`Öffnung ${cm(W + 2 * fuge)} breit`], [`von der Bodenplatte bis zum Sturz ${cm(hoch + H + fuge)}`], ['Bodenplatte an der Tür eben, höchstens 3 mm']], { haken: true })
      return Math.max(k.y1, yy + 200) + 20
    }],
    ['Schwelle', (y, nr) => {
      const w = f.winkel[0], c = w.u, us = un.reduce((a, b) => (Math.abs(b.a[0] - c) < Math.abs(a.a[0] - c) ? b : a)), g = hst ? 260 : 190
      const k = bild(o, exp, { nr, t: 'Senkrechter Schnitt durch die Schwelle', sub: 'Außen ist links. Geschnitten durch einen Winkel. Die Schraube der Schwelle (grau) sitzt daneben.', y, ansicht: SENK, f: [-150, boden - 130, 340, g], w: 940, h: 1000, x: 330, oben: 30 })
      alles(k, c)
      k.zeichne([f.twv], { nur: null, farbe: FARBE.TWV }).zeichne([nur([us])], { farbe: ['#8d8d88', '#5c5c58'] })
      k.label(P(c, -105, g - 25), 'außen', { fett: true, farbe: AKZENT }).label(P(c, 300, g - 25), 'innen', { fett: true, farbe: AKZENT })
      k.mass(P(c, 320, boden), P(c, 320, profil.z1), `${cm(hoch)}`, { ab: -10 }).mass(P(c, 0, profil.z0), P(c, profil.v1, profil.z0), `${cm(profil.v1)}`, { ab: hst ? -210 : -250, seite: -1 }).mass(P(c, us.a[1], us.e[2]), P(c, us.a[1], 0), `${cm2(-us.e[2])} im Profil`, { ab: hst ? -520 : -480 })
      k.hin(P(c, profil.v1 * 0.3, -110), -260, -20, ['Einstandsprofil,', 'druckfest gedämmt'], { chip: kp }).hin(P(c, -1, boden - 40), -120, 40, ['Butylband 8 cm', 'über die Kante'], { chip: kd }).hin(P(c, profil.v1 + 60, boden + 3), 130, -90, ['Winkel, Betonschraube', '10 × 60'], { chip: kw })
        .hin(P(c, 20, 15), -170, -60, hst ? 'Rahmen' : 'Türschwelle', { chip: kr }).hin(P(c, hst ? 60 : 50, g - 50), -190, -20, hst ? 'fester Flügel' : 'Türblatt', { chip: kf }).hin(P(c, 230, boden - 80), 60, 60, 'Bodenplatte')
      if (hst) k.hin(P(c, 145, 30), 190, -70, ['Laufschiene für', 'den Schiebeflügel'])
      return k.y1 + 60
    }],
    ['Schrauben', (y, nr) => {
      const k = bild(o, exp, { nr, t: `Rahmen von innen, ${hst ? 'ohne Flügel' : 'Türblatt ausgehängt'}`, sub: `Hier sitzen die ${sr.length} Rahmenschrauben und die ${f.winkel.length} Winkel.`, y, ansicht: INNEN, f: [-330, boden - 60, W + 330, H + 230], w: 1000, h: hst ? 900 : 1300, x: 230, oben: 40 })
      k.zeichne(wand).zeichne([platte], { farbe: FARBE.BETON }).zeichne([f.dba], { farbe: FARBE.DBA }).zeichne([f.tsp], { farbe: FARBE.TSP }).zeichne([f.twv], { farbe: FARBE.TWV }).zeichne([f.band], { farbe: FARBE.FMB }).zeichne([f.b], { farbe: FARBE.TUER, rand: 1.8 }).zeichne([nur(sr)], { art: 'jetzt' })
      k.mass(P(0, 0, H), P(W, 0, H), cm(W), { ab: 110 }).mass(P(W, 0, 0), P(W, 0, H), cm(H), { ab: hst ? -110 : -170 })
      const kz = [0, ...li.map((q) => q.a[2]), H], ku = [0, ...un.map((q) => q.a[0]), W], kv = [0, ...f.winkel.map((q) => q.u), W]
      kz.slice(1).forEach((z, i) => k.mass(P(-fuge, 0, kz[i]), P(-fuge, 0, z), eins(z - kz[i]), { ab: 140 }))
      ku.slice(1).forEach((u, i) => k.mass(P(ku[i], 0, 0), P(u, 0, 0), eins(u - ku[i]), { ab: 60 }))
      kv.slice(1).forEach((u, i) => k.mass(P(kv[i], 0, boden), P(u, 0, boden), eins(u - kv[i]), { ab: -60, seite: -1 }))
      liste(o, k.x1 + 80, k.y0 + 60, 'Reihenfolge', [[`${hst ? 'rechte Seite' : 'Bandseite rechts'}: ${li.length}`], [`linke Seite: ${li.length}`], [`oben in den Sturz: ${ob.length}`], [`unten durch die Schwelle`, `ins Profil: ${un.length}`], ['Beide Diagonalen gleich:', `${cm(Math.hypot(W, H))} cm, höchstens`, '2 mm Unterschied']])
      return k.y1 + 110
    }],
    ['Schnitt seitlich', (y, nr) => {
      const c = li[1].a[2], breit = hst ? 330 : 210
      const k = alles(bild(o, exp, { nr, t: 'Waagerechter Schnitt durch die linke Seite', sub: 'Von oben gesehen, außen ist oben im Bild. Geschnitten in Höhe der zweiten Schraube von unten.', y, ansicht: WAAG, f: [-190, -215, breit, 75], w: 900, h: 640, x: 330, oben: 70 }), P(0, 0, c)[2])
      k.zeichne([nur([li[1]])], { art: 'jetzt' })
      k.label(P(0, -68, c), 'außen', { dy: -26, fett: true, farbe: AKZENT }).label(P(0, 208, c), 'innen', { fett: true, farbe: AKZENT })
      k.mass(P(li[1].e[0], 0, c), P(-fuge, 0, c), `${cm2(-li[1].e[0] - fuge)} im Holz`, { ab: hst ? -330 : -400, seite: -1 }).mass(P(-fuge, 0, c), P(0, 0, c), '1,2', { ab: 60 })
      k.hin(P(-120, 60, c), -70, 70, ['Ständer an', 'der Öffnung']).hin(P(-120, -30, c), -70, -10, 'Holzfaser').hin(P(-6, 72, c), -110, 170, 'Multifunktionsband', { chip: kb }).hin(P(12, 14, c), 60, -130, 'Rahmen', { chip: kr }).hin(P(hst ? 100 : 130, hst ? 65 : 50, c), 120, 190, hst ? 'fester Flügel' : 'Türblatt', { chip: kf })
      if (!hst) k.hin(P(166, -92, c), 0, -70, 'Stoßgriff')
      return k.y1 + 40
    }],
    ['Kontrolle', (y, nr) => {
      titel(o, String(nr), M, y + 40, 'Fertig, wenn alles stimmt')
      const a = liste(o, 90, y + 90, 'Rahmen', [['steht satt auf dem Profil, nichts wackelt'], ['außen bündig mit den Ständern'], ['lotrecht und waagerecht, Diagonalen gleich'], ['Keile sind heraus, Band füllt die Fuge']], { haken: true })
      liste(o, 820, y + 90, hst ? 'Flügel' : 'Türblatt', hst ? [['Schiebeflügel läuft mit einer Hand'], ['Hebel schließt ohne Druck'], ['unten und oben gleich viel Luft']] : [['bleibt offen in jeder Stellung stehen'], ['Spalt rundum gleich'], ['Riegel fährt leicht aus']], { haken: true })
      return a + 10
    }],
  ])
  return blatt(o, B.h, plan.step, B.tabs)
}

export const BLATT_HUELLE = { 'HU.03': tuerBlatt, 'HU.04': tuerBlatt, 'HU.01': bruestungBlatt, 'HU.05': lattungBlatt, 'HU.06': kastenBlatt, 'HU.07': fensterbankBlatt, 'HU.02': fensterBlatt, 'HU.08': schalungBlatt, 'HU.09': schalungBlatt, 'HU.10': schalungBlatt, 'HU.11': schalungBlatt, 'HU.12': fallrohrBlatt }
