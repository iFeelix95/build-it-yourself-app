/** Zeichnungen der Hüllen-Schritte (Fenster) im Reiter „Maße“. Aufbau wie dachPlaene2.js, geschnitten wird am echten Bauteil */
import { cm } from './stepPlan.js'
import { AKZENT, blatt, cm2, legende, linie, M, nord, TEXT, titel } from './zeichnen.js'
import { C } from './roofPlan.js'
import { ANSICHT, bild, liste, stapel, tabelle } from './bauBild.js'
import { mitte } from './regieHilfe.js'
import { lageplan } from './dachPlaene2.js'
import { fenster, schrauben } from './huelleRegie.js'

const FARBE = { FEN: ['#ffffff', '#4a5157'], FFL: ['#e3edf5', '#2f5f86'], FGL: ['#a9d3e4', '#2f7f9e'], FMB: ['#4b5055', '#15181a'], FKZ: ['#c4632a', '#6d2f10'], FBD: ['#6b5a8a', '#3d3158'] }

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

export const BLATT_HUELLE = { 'HU.02': fensterBlatt }
