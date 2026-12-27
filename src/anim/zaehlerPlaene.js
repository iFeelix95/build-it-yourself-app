/** Zeichenblätter Zählerplatz (ZP.01 bis ZP.03). Wand vom Technikraum aus gesehen: Süden, die Wand zum Wohnraum, liegt rechts. */
import { C } from './roofPlan.js'
import { ANSICHT, bild, liste, stapel, tabelle } from './bauBild.js'
import { cm } from './stepPlan.js'
import { ganz, schnittmass, zaehlerplatz } from './zaehlerRegie.js'
import { M, blatt, titel } from './zeichnen.js'

const WAND = ['#efe9df', '#b9b1a6'], HOLZ = ['#dcb984', '#7a5a2a'], WEISS = ['#ffffff', '#4b4b4b'], GRAU = ['#c9cdd0', '#5d6469'], SCHWARZ = ['#4a4f54', '#15181a'], ROT = '#a92f22', ROH = -15
const kontrolle = (o, y, nr, kopf, zeilen) => { titel(o, String(nr), M, y + 40, 'Fertig, wenn alles stimmt'); return liste(o, 90, y + 90, kopf, zeilen, { haken: true }) + 20 }
const mitte = (q, i) => (q.h[i][0] + q.h[i][1]) / 2
const staender = (exp) => exp.bauteile.filter((b) => b.modul === 'W19' && b.lage && /^(Ständer|Schwelle\/Rähm)$/.test(b.bauteilart))
const punkte = (k, b, farbe = ROT) => b.familie.orte.forEach((p) => k.nr(p.slice(1, 4), '', { r: 7, fill: farbe }))

function holzBlatt(plan, exp) {
  const a = zaehlerplatz(exp), o = [], { holz, felder: [r, l], xH, rohSued, schrauben } = a, X = xH, n = holz[0].b.buchstabe, ns = schrauben[0].buchstabe, hoehen = [mitte(r[0], 2), mitte(r[1], 2)], y1 = l[0].h[1][1], len = (q) => schnittmass(q.h[1][1] - q.h[1][0])
  const B = stapel(o, [
    ['Ansicht', (y, nr) => {
      const k = bild(o, exp, { nr, t: 'Vier Querhölzer in der offenen Wand', sub: 'Vom Technikraum aus gesehen. Höhen über der Bodenplatte bis zur Mitte der Hölzer.', y, ansicht: ANSICHT.west, f: [-y1 - 420, -60, -rohSued + 60, 2300], w: 900, h: 1250, x: 250, oben: 40 })
      k.zeichne(staender(exp), { farbe: WAND }).zeichne(holz.map((q) => q.b), { farbe: HOLZ }); schrauben.forEach((b) => punkte(k, b))
      hoehen.forEach((z, i) => k.mass([X, y1 + 140 + i * 160, ROH], [X, y1 + 140 + i * 160, z], a.roh(z), { ab: 0 }))
      k.schnur([X, y1 + 420, ROH], [X, rohSued - 60, ROH], { farbe: C.linie, w: 4, strich: '' })
      for (const q of [r[1], l[1]]) k.mass([X, q.h[1][0], q.h[2][1] + 60], [X, q.h[1][1], q.h[2][1] + 60], len(q), { ab: 0 })
      k.hin([X, mitte(r[0], 1), mitte(r[0], 2)], 40, 90, '6 × 10 cm', { chip: n }).hin([X, (r[0].h[1][1] + l[0].h[1][0]) / 2, 1420], 130, -40, 'breiter Ständer').label([X, rohSued, 2230], 'Wand zum Wohnraum', { an: 'end', dx: 20 })
      const e = tabelle(o, k.x1 + 60, k.y0 + 40, `Zuschnitt (${n})`, [['Stück', 80], ['Feld', 100], ['lang', 100, 'end']], [['2', 'rechts', len(r[0])], ['2', 'links', len(l[0])]])
      liste(o, k.x1 + 60, e + 50, 'Schrauben', [[`16 Stück 6 × 100 (${ns})`], ['je Ende zwei, 5 cm', 'übereinander'], ['3 cm neben dem Ende,', 'schräg unter 45 Grad']])
      return k.y1 + 40
    }],
    ['Grundriss', (y, nr) => {
      const z = hoehen[0], k = bild(o, exp, { nr, t: 'Schnitt durch die Wand', sub: 'Von oben gesehen, auf Höhe des unteren Holzes. Links der Technikraum.', y, ansicht: ANSICHT.oben, f: [xH - 160, r[0].h[1][0] - 110, xH + 230, r[0].h[1][1] + 130], w: 900, h: 1000, x: 220, oben: 50 })
      k.zeichne(staender(exp), { farbe: WAND, schnitt: z }).zeichne([r[0].b], { farbe: HOLZ, schnitt: z })
      const b = schrauben.find((q) => q.familie.orte.every((p) => p[2] < r[0].h[1][1] + 5 && Math.abs(p[3] - z) < 60)); k.zeichne([b], { art: 'jetzt' })
      const p = b.familie.orte[0]; k.mass([xH - 30, r[0].h[1][0], z], [xH - 30, p[2], z], cm(p[2] - r[0].h[1][0]), { ab: 0 }).mass([r[0].h[0][0], r[0].h[1][1] + 80, z], [r[0].h[0][1], r[0].h[1][1] + 80, z], '6', { ab: 0 }).mass([r[0].h[0][1], r[0].h[1][1] + 80, z], [xH + 100, r[0].h[1][1] + 80, z], cm(100 - (r[0].h[0][1] - xH)), { ab: 0 })
      k.hin([xH, mitte(r[0], 1), z], -60, -60, 'vorn bündig').hin([xH + 85, mitte(r[0], 1), z], 110, 40, 'Platz für Dämmung')
      return k.y1 + 40
    }],
    ['Kontrolle', (y, nr) => kontrolle(o, y, nr, 'Querhölzer', [['Höhen stimmen an allen drei Ständern'], ['vorn bündig, nichts steht über'], ['kein Holz lässt sich bewegen'], ['kein Kabel eingeklemmt'], ['Foto mit Zollstock gemacht'], ['Verschraubung ist noch nicht statisch nachgewiesen']])],
  ])
  return blatt(o, B.h, plan.step, B.tabs)
}

/** Wandansicht mit allem, was am Zählerplatz hängt */
function ansicht(o, exp, a, y, nr, t, sub, voll) {
  const { sued, kasten, xW, ff, schrank, kanal, deckel } = a, k = bild(o, exp, { nr, t, sub, y, ansicht: ANSICHT.west, f: [-kasten.h[1][1] - 260, ff - 60, -sued + 60, 2760], w: 1000, h: 1200, x: 200, oben: 40 })
  const decke = kanal[0].h[2][1]
  k.schnur([xW, kasten.h[1][1] + 260, ff], [xW, sued - 60, ff], { farbe: C.linie, w: 4, strich: '' }).schnur([xW, sued, ff], [xW, sued, decke], { farbe: C.linie, w: 4, strich: '' }).schnur([xW, kasten.h[1][1] + 260, decke], [xW, sued - 60, decke], { farbe: C.linie, w: 3, strich: '' })
  k.zeichne([schrank.b, ...(voll ? [] : a.innen.slice(0, 1))], { farbe: voll ? WEISS : GRAU }); if (!voll) k.zeichne(a.innen.slice(1), { farbe: SCHWARZ })
  if (voll) k.zeichne([kasten.b], { farbe: GRAU }).zeichne([a.patch], { farbe: SCHWARZ }).zeichne(deckel.map((q) => q.b), { farbe: WEISS }); else k.zeichne([kasten.b, ...deckel.map((q) => q.b)], { farbe: ['#ffffff', '#c9c2b6'], strich: '8 6' })
  k.label([xW, sued + 20, ff], 'fertiger Fußboden', { an: 'end', dy: 26, farbe: '#6b5a48' })
  return k
}

function schrankBlatt(plan, exp) {
  const a = zaehlerplatz(exp), o = [], { schrank: { b, h }, sued, xW, ff, ueber, halt } = a, orte = halt.familie.orte, ns = halt.buchstabe, hz = [...new Set(orte.map((p) => Math.round(p[3])))].sort((p, q) => p - q)
  const B = stapel(o, [
    ['Ansicht', (y, nr) => {
      const k = ansicht(o, exp, a, y, nr, 'Lage des Zählerschranks', 'Vom Technikraum aus gesehen, Tür offen. Höhen über dem fertigen Fußboden. Gestrichelt: kommt im nächsten Schritt.', false)
      punkte(k, halt)
      k.mass([xW, sued, h[2][0] + 180], [xW, h[1][0], h[2][0] + 180], ganz(h[1][0] - sued), { ab: 0 }).mass([xW, h[1][0], ff + 420], [xW, h[1][1], ff + 420], cm(h[1][1] - h[1][0]), { ab: 0 }).mass([xW, h[1][1] + 90, ff], [xW, h[1][1] + 90, h[2][0]], ueber(h[2][0]), { ab: 0 }).mass([xW, h[1][1] + 90, h[2][0]], [xW, h[1][1] + 90, h[2][1]], cm(h[2][1] - h[2][0]), { ab: 0 })
      hz.forEach((z, i) => k.mass([xW, h[1][1] + 330 + i * 190, ff], [xW, h[1][1] + 330 + i * 190, z], ueber(z), { ab: 0 }))
      k.hin(orte.find((p) => p[2] < (h[1][0] + h[1][1]) / 2).slice(1, 4), 70, 70, 'ins Querholz', { chip: ns })
      const r = liste(o, k.x1 + 50, k.y0 + 60, 'Nur Elektrobetrieb', [['setzen, anschließen, prüfen,', 'beim Netzbetreiber anmelden'], ['Schrankgröße vorher mit', 'ihm abstimmen'], [`4 Schrauben 5 × 80 (${ns})`], ['davor 120 cm frei halten']])
      return Math.max(k.y1, r) + 60
    }],
    ['Kontrolle', (y, nr) => kontrolle(o, y, nr, 'Zählerschrank', [['Wand dahinter war fertig gestrichen'], ['alle vier Schrauben sitzen im Querholz'], ['jeder Stromkreis ist beschriftet'], ['Prüfprotokoll vom Elektrobetrieb liegt vor'], ['Zähler ist beim Netzbetreiber angemeldet']])],
  ])
  return blatt(o, B.h, plan.step, B.tabs)
}

function kanalBlatt(plan, exp) {
  const a = zaehlerplatz(exp), o = [], { kanal: [gr, kl], kasten: n, sued, xW, ff, ueber, duebel, ws, schrank } = a, hoch = (q) => schnittmass(q.h[2][1] - q.h[2][0]), nd = duebel[0].buchstabe
  const B = stapel(o, [
    ['Ansicht', (y, nr) => {
      const k = ansicht(o, exp, a, y, nr, 'Kanäle und Netzwerkkasten', 'Vom Technikraum aus gesehen. Rot: Schrauben in den Ständer, blau: Hohlraumdübel.', true)
      punkte(k, ws); duebel.forEach((b) => punkte(k, b, '#1d5fa8'))
      k.mass([xW, n.h[1][1] + 90, ff], [xW, n.h[1][1] + 90, n.h[2][0]], ueber(n.h[2][0]), { ab: 0 }).mass([xW, sued, n.h[2][0] - 130], [xW, n.h[1][0], n.h[2][0] - 130], ganz(n.h[1][0] - sued), { ab: 0 }).mass([xW, kl.h[1][1] + 90, kl.h[2][0]], [xW, kl.h[1][1] + 90, kl.h[2][1]], hoch(kl), { ab: 0 }).mass([xW, gr.h[1][1] + 90, gr.h[2][0]], [xW, gr.h[1][1] + 90, gr.h[2][1]], hoch(gr), { ab: 0 }).mass([xW, sued, gr.h[2][1] - 130], [xW, gr.h[1][0], gr.h[2][1] - 130], ganz(gr.h[1][0] - sued), { ab: 0 })
      k.label([xW, mitte(gr, 1), 2480], 'Strom', { fett: true }).label([xW, mitte(kl, 1) - 60, 2300], 'Netzwerk', { an: 'start', fett: true }).label([xW, mitte(schrank, 1), 1350], 'Zählerschrank', { fett: true })
      const r = tabelle(o, k.x1 + 50, k.y0 + 40, 'Zuschnitt', [['Kanal', 150], ['lang', 90, 'end']], [[`6 × 23 (${gr.b.buchstabe})`, hoch(gr)], [`6 × 6 (${kl.b.buchstabe})`, hoch(kl)]])
      liste(o, k.x1 + 50, r + 50, 'Halt', [[`${ws.familie.orte.length} Schrauben 5 × 40 (${ws.buchstabe})`], [`${duebel.reduce((s, b) => s + b.familie.orte.length, 0)} Hohlraumdübel (${nd}),`, 'Loch 8 mm'], [`Netzwerkkasten ${n.b.buchstabe}`], [`Patchfeld ${a.patch.buchstabe}`]])
      return k.y1 + 60
    }],
    ['Löcher', (y, nr) => {
      const zeile = (was, b, q) => b.familie.orte.map((p, i) => [i ? '' : was, cm(p[2] - sued), ueber(p[3])]), von = (q) => duebel.find((b) => b.familie.orte.every((p) => p[2] > q.h[1][0] - 2 && p[2] < q.h[1][1] + 2 && p[3] > q.h[2][0] - 2 && p[3] < q.h[2][1] + 2))
      titel(o, String(nr), M, y + 40, 'Alle Bohrpunkte', 'Von rechts = ab der fertigen Wand zum Wohnraum. Höhe über dem fertigen Fußboden.')
      return tabelle(o, 120, y + 130, 'Bohrpunkte', [['wofür', 420], ['von rechts', 150, 'end'], ['Höhe', 150, 'end']], [...zeile('breiter Kanal, Schraube', ws), ...zeile('breiter Kanal, Dübel', von(gr)), ...zeile('schmaler Kanal, Dübel', von(kl)), ...zeile('Netzwerkkasten, Dübel', von(n))]) + 30
    }],
    ['Kontrolle', (y, nr) => kontrolle(o, y, nr, 'Kanäle und Netzwerk', [['Strom und Netzwerk laufen getrennt'], ['kein Kabel ist im Deckel eingeklemmt'], ['alle sieben Leitungen beschriftet und getestet'], ['gleiches Farbschema (T568A) an beiden Enden'], ['Deckel eingerastet, Glastür schließt']])],
  ])
  return blatt(o, B.h, plan.step, B.tabs)
}

export const BLATT_ZAEHLER = { 'ZP.01': holzBlatt, 'ZP.02': schrankBlatt, 'ZP.03': kanalBlatt }
