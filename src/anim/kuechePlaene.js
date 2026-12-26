/** Zeichenblätter Wasseranschluss der Küchenspüle (Modul KW). Bilder aus den Bauteilen des Exports, Höhen über der Rohplatte. */
import { C } from './roofPlan.js'
import { ANSICHT, bild, liste, stapel, tabelle } from './bauBild.js'
import { kueche } from './kuecheRegie.js'
import { abwasser } from './modulRegie.js'
import { cm } from './stepPlan.js'
import { M, blatt, titel } from './zeichnen.js'

const GLAS = ['#efe9df', '#b9b1a6'], OSB = ['#e6d3b0', '#8a6a3c'], WOLLE = ['#eee6c8', '#c9bd94'], BLAU = '#1d5fa8', ROT = '#a92f22'

function spuelenBlatt(plan, exp) {
  const a = kueche(exp, abwasser(exp)), { kalt: k, warm: w, x, z, y0, y1, boden, ff, stoss } = a, o = []
  const w4 = exp.bauteile.filter((b) => b.modul === 'W4' && b.lage), holz = w4.filter((b) => /^(Ständer|Schwelle|Sturz)/.test(b.bauteilart)), xw = a.o(k.winkel)[0], st = (a.staender[1].lo[1] + a.staender[1].hi[1]) / 2
  const an = [a.blech, ...a.schrauben, ...[k, w].flatMap((l) => [l.iso, l.rohr, l.winkel, ...l.schrauben, l.stopfen])], ohneRing = an.filter((b) => !/RING/.test(a.typ(b)))
  const steigt = (b, l, d, f) => { b.schnur([xw, l.y, z - 40], [xw, l.y, boden + 20], { strich: '', w: d, farbe: f }) }
  const B = stapel(o, [
    ['Ansicht', (yy, nr) => {
      const u = [-y1 - 330, boden - 40, -y0 + 520, 1330], b = bild(o, exp, { nr, t: 'Wand unter dem Küchenfenster, vom Raum aus', sub: 'Die Ständer liegen hinter der OSB. Links ist Norden, rechts Süden.', y: yy, ansicht: ANSICHT.west, f: u, w: 1150, h: 960, x: 200, oben: 40 })
      b.zeichne(holz, { farbe: GLAS }).schnur([x, -u[0], boden], [x, -u[2], boden], { farbe: C.linie, w: 3, strich: '' }).schnur([x, -u[0], ff], [x, -u[2], ff], { strich: '4 6' }).label([x, y0 - 330, ff], 'später Fertigfußboden', { dy: -12 })
      b.schnur([x, stoss, boden], [x, stoss, 1050], { strich: '14 5', w: 2.4 })
      for (const [l, f] of [[k, BLAU], [w, ROT]]) steigt(b, l, 12, f)
      b.zeichne(ohneRing, { art: 'jetzt', kreise: true })
      b.mass([x, y0 - 150, boden], [x, y0 - 150, z], a.ueber(z), { ab: 0 }).mass([x, stoss, 950], [x, st, 950], cm(st - stoss), { ab: 0 }).mass([x, k.y, 300], [x, w.y, 300], cm(a.stich), { ab: 0 })
      b.schnur([x, -u[0], ff + 1000], [x, -u[2], ff + 1000], { w: 3 }).label([x, y0 - 330, ff + 1000], 'Meterriss', { dy: -14, farbe: BLAU, fett: true }).mass([x, y1 + 140, z], [x, y1 + 140, ff + 1000], cm(ff + 1000 - z), { ab: 0 })
      b.hin([x, stoss, 480], 170, 30, ['abgeklebter Plattenstoß,', 'dahinter Ständer 1']).hin([x, st, 480], -70, 70, 'Ständer 2').hin([x, y1 - 60, z + 40], -40, -90, 'Montageblech', { chip: a.blech.buchstabe })
      return b.y1 + 60
    }],
    ['Blech', (yy, nr) => {
      const b = bild(o, exp, { nr, t: 'Montageblech mit allen Maßen', sub: 'Alle waagerechten Maße ab dem rechten Rand des Blechs. Die Mitte liegt auf dem Höhenstrich.', y: yy, ansicht: ANSICHT.west, f: [-y1 - 40, z - 150, -y0 + 60, z + 150], w: 1180, h: 520, x: 190, oben: 70 })
      b.zeichne(ohneRing.filter((q) => q !== k.stopfen && q !== w.stopfen), { art: 'jetzt', kreise: true }).schnur([x, stoss, z - 150], [x, stoss, z + 150], { strich: '14 5', w: 2.4 })
      b.mass([x, y0, z + 78], [x, k.y, z + 78], cm(k.y - y0), { ab: 0 }).mass([x, y0, z + 112], [x, w.y, z + 112], cm(w.y - y0), { ab: 0 }).mass([x, y0, z - 80], [x, y0 + a.schraubeAb, z - 80], cm(a.schraubeAb), { ab: 0 }).mass([x, y0, z - 118], [x, y1, z - 118], cm(y1 - y0), { ab: 0 })
      b.label([x, k.y, z - 95], 'kalt', { farbe: BLAU, fett: true }).label([x, w.y, z - 95], 'warm', { farbe: ROT, fett: true }).hin([x, a.o(a.schrauben[3])[1], z - 30], 40, 70, ['4 Schrauben 5 × 50,', 'nur in die Ständer'], { chip: a.schrauben[0].buchstabe })
      return b.y1 + 60
    }],
    ['Schnitt', (yy, nr) => {
      const y = k.y, b = bild(o, exp, { nr, t: 'Schnitt durch die Wand am Kaltwasser', sub: 'Blick nach Norden: links die Küche, rechts die Außenwand. Der Gipskarton kommt erst später.', y: yy, ansicht: ANSICHT.sued, f: [x - 130, z - 150, x + 90, z + 110], w: 800, h: 900, x: 150, oben: 40 })
      const feld = (x0, x1, f, r) => { const p = b.p([x0, y, z + 110]), q = b.p([x1, y, z - 150]); o.push(`<rect x="${p[0].toFixed(1)}" y="${p[1].toFixed(1)}" width="${(q[0] - p[0]).toFixed(1)}" height="${(q[1] - p[1]).toFixed(1)}" fill="${f}" stroke="${r}" stroke-width="2"/>`) }
      feld(x, x + 15, ...OSB); feld(x + 15, x + 90, ...WOLLE)
      for (const q of [x - 40, x - 52.5]) b.schnur([q, y, z - 150], [q, y, z + 110], { strich: '8 6' })
      o.push(...[[34, '#7fa9d8', BLAU], [16, '#ffffff', '#6d6d6d']].map(([d, f, r]) => { const p = b.p([xw - d / 2, y, z - (d > 20 ? 64 : 27)]), q = b.p([xw + d / 2, y, z - 150]); return `<rect x="${p[0].toFixed(1)}" y="${p[1].toFixed(1)}" width="${(q[0] - p[0]).toFixed(1)}" height="${(q[1] - p[1]).toFixed(1)}" fill="${f}" stroke="${r}" stroke-width="2"/>` }))
      b.zeichne([a.blech, ...k.schrauben, k.winkel, k.stopfen], { art: 'jetzt', kreise: true })
      b.mass([x - 40, y, z + 85], [x, y, z + 85], cm(40), { ab: 0 }).mass([xw, y, z - 135], [x, y, z - 135], cm(x - xw), { ab: 0 })
      b.hin([x - 46, y, z - 110], -120, 30, ['später Gipskarton', '12,5 mm']).hin([x - 80, y, z + 8], -70, -110, 'Baustopfen', { chip: k.stopfen.buchstabe }).hin([x - 1, y, z + 50], 120, -70, 'Montageblech 2 mm', { chip: a.blech.buchstabe }).hin([x + 8, y, z - 60], 150, 20, ['OSB 15 mm,', 'bleibt dicht'])
      liste(o, b.x1 + 190, b.y0 + 60, 'Merken', [['Bohrschrauben 4,8 × 16 enden', 'in der OSB'], ['Gewinde endet ungefähr bündig', 'mit dem Gipskarton'], ['Schalldämmunterlage zwischen', 'Winkel und Blech nicht vergessen']])
      return b.y1 + 50
    }],
    ['Von oben', (yy, nr) => {
      const b = bild(o, exp, { nr, t: 'Rohrringe auf dem Boden, von oben', sub: 'Oben ist Norden, rechts die Außenwand. Die Ringe bleiben liegen, bis der Fußboden an der Reihe ist.', y: yy, ansicht: ANSICHT.oben, f: [x - 1150, k.ring[1] - 420, x + 180, w.ring[1] + 420], w: 900, h: 1100, x: 130, oben: 40 })
      b.zeichne(holz.filter((q) => /Schwelle/.test(q.bauteilart)), { farbe: GLAS }).zeichne(exp.bauteile.filter((q) => q.rolle === 'GLR'), { kreise: true }).zeichne([k, w].flatMap((l) => [l.rohr, l.iso, l.kappe]), { art: 'jetzt', kreise: true }).zeichne([a.blech, k.stopfen, w.stopfen], { art: 'jetzt', kreise: true })
      b.label(k.ring, 'kalt', { farbe: BLAU, fett: true, dy: 6 }).label(w.ring, 'warm', { farbe: ROT, fett: true, dy: 6 })
      if (a.abfluss) b.hin([a.abfluss[0], a.abfluss[1], 0], 170, 90, ['Abfluss', 'der Spüle'])
      liste(o, b.x1 + 130, b.y0 + 60, 'Rohrringe', [['Radius am Fuß mindestens 10 cm'], ['zusammenbinden, k und w', 'daraufschreiben'], ['abdecken, nicht darauftreten'], ['nichts kürzen'], ['beim Gipskarton zur Seite schieben']])
      return b.y1 + 50
    }],
    ['Zuschnitt', (yy, nr) => {
      titel(o, String(nr), M, yy + 40, 'Rohre ablängen und Kontrolle')
      const u = tabelle(o, 90, yy + 90, 'Systemrohr d 16, am Stück', [['Teil', 60], ['Wo', 400], ['cm', 100, 'end']], [k, w].flatMap((l, i) => [[l.rohr.buchstabe, `${i ? 'warm' : 'kalt'}, Rohr`, cm(l.rohr.laenge)], [l.iso.buchstabe, `${i ? 'warm' : 'kalt'}, Dämmschlauch 9 mm`, cm(l.iso.laenge)]]))
      const v = liste(o, 820, yy + 90, 'Fertig, wenn alles stimmt', [['Blech sitzt mit vier Schrauben fest'], ['keine Schraube nur in der OSB'], [`beide Winkel ${a.ueber(z)} cm hoch, Abstand ${cm(a.stich)} cm`], ['kalt rechts, warm links'], ['zwei Baustopfen, zwei Kappen'], ['Fachbetrieb hat gepresst und geprüft,', 'schriftlich bestätigt'], ['Fotos mit Maßband gemacht']], { haken: true })
      return Math.max(u, v || 0) + 60
    }],
  ])
  return blatt(o, B.h, plan.step, B.tabs)
}

export const BLATT_KUECHE = { 'KW.01': spuelenBlatt }
