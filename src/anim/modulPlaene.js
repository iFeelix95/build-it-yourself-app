/**
 * Zeichenblätter der Ausbau-Module (Reiter „Maße“), bisher AB = Abwasser an der Wand zwischen Bad und Technik.
 * Alle Bilder kommen über bauBild.js aus den Bauteilen des Exports. Maße ab der fertigen Querwand und über der Rohplatte.
 */
import { C, szeneVon } from './roofPlan.js'
import { ANSICHT, bild, liste, stapel, tabelle } from './bauBild.js'
import { abwasser } from './modulRegie.js'
import { cm2 } from './regieHilfe.js'
import { cm } from './stepPlan.js'
import { BLATT_DECKE } from './deckePlaene.js'
import { BLATT_FUSSBODEN } from './fussbodenPlaene.js'
import { BLATT_GKRAUM } from './gkRaumPlaene.js'
import { BLATT_KUECHE } from './kuechePlaene.js'
import { BLATT_LUKE } from './lukePlaene.js'
import { BLATT_TECHNIK } from './technikPlaene.js'
import { BLATT_TRINKWASSER } from './trinkwasserPlaene.js'
import { BLATT_VORWAND } from './vorwandPlaene.js'
import { BLATT_ZAEHLER } from './zaehlerPlaene.js'
import { AKZENT, M, TEXT, blatt, linie, nummer, titel } from './zeichnen.js'

/** Zuschnittbreite in mm: Dämmung der Decke 1 cm Übermaß zum Klemmen, Folienbahnen ganze cm (Länge mit 5 cm Reserve), Gipskarton genau, sonst 0 */
const zuschnittBreite = (b) => (b.rolle === 'DKD' ? b.teile.quader[0][12] + 10 : b.rolle === 'DKF' ? Math.round(b.h / 10) * 10 : /^(DKP|GAP|GAL)$/.test(b.rolle) ? b.h : 0)

/** Rahmen für StepPlan.jsx: Schritt + Liste der Bauteile */
export function buildModulPlan(exp, stepId) {
  const step = exp.schritte.find((s) => s.id === stepId)
  if (!step || !szeneVon(step, exp) || !abwasser(exp)) return null
  const gruppen = new Map()
  for (const b of exp.bauteile.filter((q) => q.schritt === stepId).sort((p, q) => p.reihenfolge - q.reihenfolge)) {
    const rohr = /^(Rohr|Dämmung)$/.test(b.bauteilart) || /^(MSC|TWH|TWZ|VWH|DKL|LUW|ZPQ|ZPU|ZPO|GAH)$/.test(b.rolle), breite = zuschnittBreite(b), gk = /^(DKP|GAP|GAL)$/.test(b.rolle), k0 = gk && exp.familien[b.familie.typ].koerper[0], loch = k0 && k0.loecher ? k0.loecher.length : 0
    const extra = !k0 ? '' : b.rolle === 'GAL' ? (b.h < 100 ? ', schmaler Streifen' : ', aus dem Ausschnitt') : ((t) => (t.length ? `, mit ${t.join(' und ')}` : ''))([/-F\d/.test(b.familie.typ) && 'Ausschnitt', loch && (loch > 1 ? `${loch} Löchern` : 'Loch')].filter(Boolean))
    const key = `${b.buchstabe}|${rohr || breite ? Math.round(b.laenge) : ''}|${breite || ''}|${extra}`, c = gk ? cm2 : cm
    if (!gruppen.has(key)) gruppen.set(key, { letter: b.buchstabe, name: b.name + extra, mass: breite ? `${c(breite)} × ${c(b.laenge + (b.rolle === 'DKF' ? 50 : 0))}` : rohr ? cm(b.laenge) : '', einheit: rohr || breite ? ' cm' : '', stueck: 0, kz: [], art: b.bauteilart })
    const g = gruppen.get(key); g.stueck += b.menge || 1; g.kz.push(b.id)
  }
  return { typ: 'modul', step, stepId, liste: [...gruppen.values()], runs: [], leer: false }
}

const GLAS = ['#efe9df', '#b9b1a6'], UMRISS = '#1d5fa8'

/** Gemeinsame Bilder: Wand von der Technik, vom Bad, Grundriss */
function zeichner(plan, exp) {
  const a = abwasser(exp), o = [], id = plan.step.id
  const holz = exp.bauteile.filter((b) => b.modul === 'W18' && b.lage && /^(Ständer|Schwelle)/.test(b.bauteilart))
  const jetzt = a.teile.filter((b) => b.schritt === id), vorher = a.teile.filter((b) => b.schritt < id)
  const stutzen = exp.bauteile.filter((b) => b.rolle === 'GLR' || b.rolle === 'GLB')
  const wandAnsicht = (y, nr, t, sub, seite, f, opt = {}) => {
    const k = bild(o, exp, { nr, t, sub, y, ansicht: ANSICHT[seite], f, w: 1080, h: 1150, x: 240, oben: 30, ...opt })
    k.zeichne(holz, { farbe: GLAS })
    k.schnur(P(seite, f[0], a.boden), P(seite, f[2], a.boden), { farbe: C.linie, w: 3, strich: '' }).schnur(P(seite, f[0], a.ff), P(seite, f[2], a.ff), { strich: '4 6' })
    return k
  }
  /** Punkt auf der Wandansicht: rechts-Koordinate der Ansicht → Revit */
  const P = (seite, r, z) => (seite === 'ost' ? [a.xT, r, z] : [a.xB, -r, z])
  return { a, o, jetzt, vorher, stutzen, holz, wandAnsicht }
}

const kreisSchnur = (k, x, [, y, z], d) => { for (let i = 0; i < 24; i++) { const p = (j) => [x, y + Math.cos(j / 12 * Math.PI) * d / 2, z + Math.sin(j / 12 * Math.PI) * d / 2]; k.schnur(p(i), p(i + 1), { strich: '', w: 3, farbe: AKZENT }) } }

function anzeichnenBlatt(plan, exp) {
  const { a, o, wandAnsicht } = zeichner(plan, exp), m = a.ff + 1000, wt = a.wt[1], wc = a.wc[1]
  const kante = (k, x, z0, z1) => k.schnur([x, a.y0, z0], [x, a.y0, z1], { farbe: C.linie, w: 3, strich: '' })
  const B = stapel(o, [
    ['Badseite', (y, nr) => {
      const k = wandAnsicht(y, nr, 'Wand vom Bad aus: Meterriss und Achsen', 'Waagerechte Maße ab der fertigen Querwand (rechts), Höhen ab der Rohplatte. Die Ständer liegen hinter dem Gipskarton und sind hell gezeichnet.', 'west', [-a.y1 - 60, a.boden - 60, -a.y0 + 60, 1620], { x: 180, oben: 90 })
      const x = a.xB
      kante(k, x, a.boden, 1600)
      k.schnur([x, a.y0, m], [x, a.y1, m], { w: 3 }).label([x, a.y0 + 330, m], 'Meterriss', { dy: -18, farbe: UMRISS, fett: true })
      for (const q of [wc, wt]) {
        k.schnur([x, q, a.boden], [x, q, 1500], { strich: '14 6 3 6' })
        const e = [[q - 250, a.ff], [q + 250, a.ff], [q + 250, a.ff + 1120], [q - 250, a.ff + 1120]].map(([u, z]) => [x, u, z]); e.forEach((p, i) => k.schnur(p, e[(i + 1) % 4], { farbe: AKZENT, strich: '', w: 2.4 }))
      }
      k.label([x, wc, 1360], 'WC', { fett: true, g: 22 }).label([x, wt, 1360], 'Waschtisch', { fett: true, g: 22 })
      k.mass([x, a.y0, 1540], [x, wc, 1540], a.ab(wc), { ab: 0 }).mass([x, a.y0, 1590], [x, wt, 1590], a.ab(wt), { ab: 34 })
      k.mass([x, a.y1 - 60, a.boden], [x, a.y1 - 60, a.ff], a.ueber(a.ff), { ab: 60 }).mass([x, a.y1 - 60, a.boden], [x, a.y1 - 60, m], a.ueber(m), { ab: 130 })
      k.hin([x, a.y0 + 60, a.ff], 60, -40, ['fertiger', 'Fußboden']).hin([x, a.y0 + 120, a.boden], 60, 30, 'Rohplatte').hin([x, wc - 250, 900], 160, -70, ['hier stehen', 'später die', 'Elemente'])
      return k.y1 + 70
    }],
    ['Bohrlöcher', (y, nr) => {
      const k = wandAnsicht(y, nr, 'Zwei Löcher, von der Technik aus gesehen', 'Mitte der Löcher ab der fertigen Querwand (links) und über der Rohplatte.', 'ost', [a.y0 - 40, a.boden - 40, 5900, 960], { w: 1050, h: 800, x: 230 }), x = a.xT
      kante(k, x, a.boden, 940)
      kreisSchnur(k, x, a.lochWc, 125); kreisSchnur(k, x, a.lochWt, 70)
      k.mass([x, a.y0, a.lochWc[2]], [x, wc, a.lochWc[2]], a.ab(wc), { ab: 0 }).mass([x, a.y0, 860], [x, a.lochWt[1], 860], a.ab(a.lochWt[1]), { ab: 0 })
      k.schnur([x, a.lochWt[1], a.lochWt[2] + 40], [x, a.lochWt[1], 880], { strich: '14 6 3 6', w: 1.6 })
      k.mass([x, wc, a.boden], [x, wc, a.lochWc[2] - 62], '', { ab: 0 }).label([x, wc + 20, 90], a.ueber(a.lochWc[2]), { an: 'start', farbe: C.mass, fett: true })
      k.mass([x, 5800, a.boden], [x, 5800, a.lochWt[2]], a.ueber(a.lochWt[2]), { ab: -30 }).schnur([x, a.lochWt[1] + 35, a.lochWt[2]], [x, 5830, a.lochWt[2]], { strich: '4 6', w: 1.4 })
      k.hin([x, wc - 40, a.lochWc[2] + 40], -90, -90, ['Loch 125 mm', 'für das WC']).hin([x, a.lochWt[1] + 30, a.lochWt[2] + 18], 150, -100, ['Loch 70 mm für', 'den Waschtisch'])
      return k.y1 + 50
    }],
    ['Kontrolle', (y, nr) => {
      titel(o, String(nr), M, y + 40, 'Fertig, wenn alles stimmt')
      const u = liste(o, 90, y + 90, 'Anzeichnen', [['Meterriss auf beiden Seiten gleich hoch'], ['Ständer auf beiden Seiten angezeichnet'], [`Achsen bei ${a.ab(wc)} und ${a.ab(wt)} cm`], ['beide Achsen im Lot']], { haken: true })
      liste(o, 820, y + 90, 'Löcher', [['kein Ständer angebohrt'], ['Kanten glatt, Dämmung nicht herausgezogen'], ['Rohr geht mit etwas Luft hindurch']], { haken: true })
      return u + 10
    }],
  ])
  return blatt(o, B.h, plan.step, B.tabs)
}

/** Grundriss des Wandstücks mit nummerierten Teilen */
function planBild(z, y, nr, t, sub, f, nummern, opt = {}) {
  const { a, o, jetzt, vorher, holz } = z
  const k = bild(o, z.exp, { nr, t, sub, y, ansicht: ANSICHT.oben, f, w: 1100, h: 1000, x: 200, oben: 30, ...opt })
  k.zeichne(holz.filter((b) => b.bauteilart === 'Ständer'), { farbe: GLAS })
  for (const x of [a.xB, a.xT]) k.schnur([x, Math.max(f[1], a.y0), 0], [x, f[3], 0], { farbe: C.wand, strich: '', w: 2.4 })
  if (f[1] < a.y0) k.schnur([f[0], a.y0, 0], [f[2], a.y0, 0], { farbe: C.wand, strich: '', w: 2.4 })
  k.zeichne(vorher, { art: 'vorher', kreise: true }).zeichne(jetzt, { art: 'jetzt', kreise: true })
  nummern.forEach(([p, dx, dy], i) => { const q = k.p(p); linie(o, q, [q[0] + dx, q[1] + dy], { farbe: TEXT, w: 1.3 }); nummer(o, q[0] + dx, q[1] + dy, i + 1) })
  return k
}
const folge = (a, ids) => ids.map(([id, extra], i) => { const b = a.T(id); return [String(i + 1), b.buchstabe, b.name.replace(/^Silent-PP /, ''), b.bauteilart === 'Rohr' || extra ? cm(b.laenge) : ''] })
/** Mitte eines Rohrs, sonst Einfügepunkt */
const mitteVon = (b) => { const q = b.familie.orte[0]; return b.bauteilart === 'Rohr' ? [0, 1, 2].map((i) => q[1 + i] + q[7 + i] * 500) : q.slice(1, 4) }

function strangBlatt(plan, exp) {
  const z = { ...zeichner(plan, exp), exp }, { a, o, jetzt, stutzen, wandAnsicht } = z, { T, strang: s, wc } = a, x = a.xT, m = (id) => mitteVon(T(id))
  const N = a.technik, senk = ['ABF01', 'ABR01', 'ABF03', 'ABF04', ...(N ? ['N-ABR', 'N-ABF'] : []), 'ABR02'], quer = ['ABR03', 'ABF08', 'ABF07', 'ABF06', 'ABF05']
  const B = stapel(o, [
    ['Strang', (y, nr) => {
      const k = wandAnsicht(y, nr, 'Der Strang, von der Technik aus gesehen', 'Alle Höhen über der Rohplatte. Links steht die fertige Querwand.', 'ost', [a.y0 - 40, a.boden - 140, 5700, 2790], { w: 620, h: 1450, x: 170 })
      k.schnur([x, a.y0, a.boden], [x, a.y0, 2750], { farbe: C.linie, w: 3, strich: '' })
      k.zeichne(stutzen, { farbe: ['#cf8a55', '#7a4318'] }).zeichne([a.vent]).zeichne(jetzt, { art: 'jetzt', kreise: true })
      const [m1, m2, m3] = ['MSC01', 'MSC02', 'MSC03'].map((id) => a.ort(id)[2]), mitS = a.ort('RSC03')
      k.mass([x, 5480, a.boden], [x, 5480, m1], a.ueber(m1), { ab: -30 }).mass([x, 5480, a.boden], [x, 5480, m2], a.ueber(m2), { ab: -110 }).mass([x, 5480, a.boden], [x, 5480, m3], a.ueber(m3), { ab: -190 })
      if (N) k.mass([x, 5480, a.boden], [x, 5480, a.ort('N-MSC')[2]], a.ueber(a.ort('N-MSC')[2]), { ab: -150 }).mass([x, s[1] + 330, a.boden], [x, s[1] + 330, a.ort('N-ABF')[2]], a.ueber(a.ort('N-ABF')[2]), { ab: 0 }).hin([x, s[1] + 60, a.ort('N-ABF')[2] + 10], 130, -90, ['für den Technikraum,', 'verschlossen'], { chip: T('N-STOPFEN').buchstabe })
      k.mass([x, a.y0, 2620], [x, s[1], 2620], a.ab(s[1]), { ab: 0 }).mass([x, a.y0, 640], [x, wc[1], 640], a.ab(wc[1]), { ab: 0 })
      k.hin([x, s[1], 2480], 150, -30, ['Entlüftung', 'aus der Decke'], { chip: a.vent.buchstabe }).hin([x, s[1] + 200, m3], 60, 30, 'Schiene 52 cm', { chip: T('MSC03').buchstabe }).hin([x, 5300, m2], -10, -110, 'Schiene 95 cm', { chip: T('MSC02').buchstabe }).hin([x, s[1] + 35, m3 - 5], 130, 110, 'Schelle DN 70', { chip: T('RSC01').buchstabe }).hin([x, mitS[1], mitS[2] - 40], 60, 150, 'Schelle DN 90', { chip: T('RSC03').buchstabe }).hin([x, s[1], a.boden - 60], 150, 25, ['Muffe in der', 'Bodenplatte'])
      senk.forEach((id, i) => { const p = m(id); k.nr([x, s[1] - 95, id === 'ABF01' ? 40 : id === 'ABF03' ? s[2] - 30 : id === 'ABF04' ? s[2] + 80 : p[2] - (i === 1 ? 40 : 0)], i + 1) })
      const yy = tabelle(o, k.x1 + 210, k.y0 + 30, 'Von unten nach oben stecken', [['Nr', 50], ['Teil', 60], ['Was', 280], ['cm', 80, 'end']], folge(a, senk.map((id) => [id])).map((q) => [q[0], q[1], kurz(q[2]), q[3]]))
      liste(o, k.x1 + 210, yy + 40, 'Merken', [['Längen ohne Muffe'], ['erst trocken stecken und anzeichnen,', 'dann mit Gleitmittel bis zum Strich'], ['Entlüftungsrohr 14 cm hochschieben,', `Rohr ${senk.length} einsetzen, herunterziehen`], ['Schellen zuerst und offen anschrauben,', 'Rohre hineinlegen, dann Deckel zu'], ['festziehen erst, wenn die Leitung', 'zum WC im Loch sitzt']])
      return k.y1 + 40
    }],
    ['Leitung zum WC', (y, nr) => {
      const k = planBild(z, y, nr, 'Leitung zum WC, von oben', 'Oben ist Norden, links das Bad, rechts die Technik. Die Nummern sind die Reihenfolge beim Stecken.', [22120, 4400, 22900, 5400], [[m('ABR03'), 150, -10], [[a.ort('ABF08')[0], a.ort('ABF08')[1] + 60, 0], 150, -10], [m('ABF07'), 150, -50], [m('ABF06'), 90, -110], [[wc[0] + 120, wc[1], 0], -30, -110]], { w: 760, h: 980, x: 130 })
      k.mass([22860, a.y0, 0], [22860, s[1], 0], a.ab(s[1]), { ab: 0 }).mass([22890, a.y0, 0], [22890, wc[1], 0], a.ab(wc[1]), { ab: -20 }).mass([a.xT, 4500, 0], [s[0], 4500, 0], cm(s[0] - a.xT), { ab: 0 })
      k.label([22260, 4500, 0], 'Bad', { fett: true, g: 22 }).label([22800, 5330, 0], 'Technik', { fett: true, g: 22 })
      k.hin([s[0] + 45, a.ort('RSC03')[1] - 20, 0], 60, 110, ['Schelle', 'DN 90'], { chip: T('RSC03').buchstabe }).hin([s[0] - 85, s[1] + 85, 0], -200, -40, ['Dusche, bleibt', 'verschlossen'], { chip: T('ABF02').buchstabe })
      tabelle(o, k.x1 + 130, k.y0 + 30, 'Vom Strang zum Bad stecken', [['Nr', 50], ['Teil', 60], ['Was', 300], ['cm', 80, 'end']], folge(a, quer.map((id) => [id, id === 'ABF05'])).map((q) => [q[0], q[1], kurz(q[2]), q[3]]))
      liste(o, k.x1 + 130, k.y0 + 300, 'Merken', [['Teile 3 und 4 vorher zusammenstecken'], ['alles 8° von der Wand weggedreht stecken,', 'dann mit dem Strang in das Loch drehen'], ['Teil 5 zuletzt vom Bad einschieben'], ['Abzweig von Teil 2 zeigt schräg nach oben']])
      return k.y1 + 40
    }],
    ['Schnitt am WC', (y, nr) => {
      const k = bild(o, exp, { nr, t: 'Schnitt durch das Wandloch am WC', sub: 'Blick nach Norden: links das Bad, rechts die Technik. Der Gipskarton ist nur als Linie gezeichnet.', y, ansicht: ANSICHT.sued, f: [22100, a.boden - 60, 22860, 620], w: 1100, h: 1000, x: 210, oben: 30 })
      for (const q of [a.xB, a.xB + 12.5, a.xT - 12.5, a.xT]) for (const [u, v] of [[a.boden, wc[2] - 62], [wc[2] + 62, 610]]) k.schnur([q, wc[1], u], [q, wc[1], v], { farbe: C.wand, strich: '', w: 2.4 })
      k.schnur([22100, wc[1], a.boden], [22860, wc[1], a.boden], { farbe: C.linie, strich: '', w: 3 }).schnur([22100, wc[1], a.ff], [22860, wc[1], a.ff], { strich: '4 6' })
      k.zeichne(['ABF05', 'ABF06', 'ABF07'].map(T), { art: 'jetzt' })
      k.mass([22130, wc[1], a.boden], [22130, wc[1], wc[2]], a.ueber(wc[2]), { ab: 30 }).mass([wc[0], wc[1], 540], [wc[0] + 315, wc[1], 540], cm(T('ABF05').laenge), { ab: 0 }).mass([a.xB, wc[1], 250], [a.xT, wc[1], 250], cm(a.xT - a.xB), { ab: 0 })
      k.hin([22360, wc[1], wc[2] - 30], -60, 100, ['Anschlussstück'], { chip: T('ABF05').buchstabe }).hin([22590, wc[1], wc[2] - 30], 120, 110, ['Bogen, Muffe', 'steckt in der Wand'], { chip: T('ABF06').buchstabe }).hin([22180, wc[1], a.ff], 60, -40, 'fertiger Fußboden')
      return k.y1 + 40
    }],
    ['Kontrolle', (y, nr) => {
      titel(o, String(nr), M, y + 40, 'Fertig, wenn alles stimmt')
      const u = liste(o, 90, y + 90, 'Strang', [[`steht im Lot, alle ${N ? 'vier' : 'drei'} Schellen fest`], ['jede Muffe sitzt am Strich'], [`Stopfen (${T('ABF02').buchstabe}) am Anschluss für die Dusche`]], { haken: true })
      liste(o, 820, y + 90, 'WC', [['1,5 % Gefälle zum Strang (1,5 cm je Meter)'], ['Anschlussstück bis zum Anschlag gesteckt'], ['Schutzdeckel aufgesetzt']], { haken: true })
      return u + 10
    }],
  ])
  return blatt(o, B.h, plan.step, B.tabs)
}
const kurz = (t) => t.replace(/, zentrisch$/, '').replace(/WC-Anschlussstück/, 'Anschlussstück').replace(/, 87,5°$/, '')

function waschtischBlatt(plan, exp) {
  const z = { ...zeichner(plan, exp), exp }, { a, o, jetzt, vorher, wandAnsicht } = z, { T } = a, m = (id) => mitteVon(T(id)), x = a.xB, sch = ['RSC04', 'RSC05', 'RSC06'].map((id) => a.ort(id)), lang = a.ort('ABR04')
  const ids = ['ABR07', 'ABF13', 'ABR06', 'ABF12', 'ABR05', 'ABF11', 'ABR04', 'ABF10', 'ABF09'], wt = a.wt
  const B = stapel(o, [
    ['Grundriss', (y, nr) => {
      const k = planBild(z, y, nr, 'Leitung zum Waschtisch, von oben', 'Oben ist Norden, links das Bad, rechts die Technik. Ihr beginnt unten am Abzweig und steckt rückwärts bis zum Waschtisch.', [22080, 4860, 22900, 6460], [[m('ABR07'), 170, 30], [m('ABF13'), 170, -10], [m('ABR06'), 170, 0], [m('ABF12'), 130, -50], [m('ABR05'), 60, -120], [m('ABF11'), -130, 50], [m('ABR04'), -130, 0], [m('ABF10'), 90, -40], [m('ABF09'), -110, -50]], { w: 700, h: 1250, x: 130 })
      k.label([22200, 5750, 0], 'Bad', { fett: true, g: 22 }).label([22800, 5900, 0], 'Technik', { fett: true, g: 22 }).label([22250, 5300, 0], 'WC', { farbe: '#6b5a48' })
      k.hin([sch[0][0] - 30, sch[0][1], 0], -100, 40, 'Schelle', { chip: T('RSC04').buchstabe }).hin([sch[1][0] - 30, sch[1][1], 0], -100, -40, 'Schelle', { chip: T('RSC05').buchstabe }).hin([sch[2][0] + 30, sch[2][1], 0], 150, 60, 'Schelle', { chip: T('RSC06').buchstabe })
      tabelle(o, k.x1 + 130, k.y0 + 30, 'Reihenfolge beim Stecken', [['Nr', 50], ['Teil', 60], ['Was', 280], ['cm', 80, 'end']], folge(a, ids.map((id) => [id])))
      liste(o, k.x1 + 130, k.y0 + 420, 'Merken', [['zuerst die drei Schellen, noch offen'], ['Rohre hineinlegen, dann Deckel zu'], ['Längen ohne Muffe'], ['drei Bögen 87,5° sind das Höchste,', 'dann reicht die Leitung ohne Belüftungsventil'], ['bis Teil 4 in der Technik,', 'ab Teil 5 vom Bad aus arbeiten']])
      return k.y1 + 40
    }],
    ['Badseite', (y, nr) => {
      const k = wandAnsicht(y, nr, 'Leitung vom Bad aus gesehen', 'Waagerechte Maße ab der fertigen Querwand (rechts), Höhen über der Rohplatte bis zur Rohrmitte.', 'west', [-6480, a.boden - 40, -a.y0 + 60, 900], { w: 1250, h: 700, x: 170 })
      k.schnur([x, a.y0, a.boden], [x, a.y0, 900], { farbe: C.linie, w: 3, strich: '' })
      k.zeichne(vorher.filter((b) => b === a.T('ABF05')), { kreise: true }).zeichne(jetzt.filter((b) => mitteVon(b)[0] < a.xB + 60), { art: 'jetzt', kreise: true })
      k.mass([x, a.y0, 760], [x, a.lochWt[1], 760], a.ab(a.lochWt[1]), { ab: 0 }).mass([x, a.y0, 860], [x, wt[1], 860], a.ab(wt[1]), { ab: 0 }).mass([x, a.y0, 670], [x, sch[1][1], 670], '', { ab: 0 }).label([x, 4800, 670], a.ab(sch[1][1]), { dy: -16, farbe: C.mass, fett: true }).mass([x, sch[1][1], 670], [x, sch[0][1], 670], cm(sch[0][1] - sch[1][1]), { ab: 0 })
      k.mass([x, 5330, a.boden], [x, 5330, a.ort('ABF11')[2]], a.ueber(a.ort('ABF11')[2]), { ab: 0 }).mass([x, 6420, a.boden], [x, 6420, wt[2]], a.ueber(wt[2]), { ab: 30 })
      k.hin([x, sch[1][1], sch[1][2] - 25], -50, 170, 'Schelle im Ständer', { chip: T('RSC05').buchstabe }).hin([x, sch[0][1], sch[0][2] - 25], 50, 175, 'Schelle im Ständer', { chip: T('RSC04').buchstabe }).hin([x, lang[1] - 60, lang[2] - 25], 20, 90, [`Rohr ${cm(T('ABR04').laenge)} cm,`, '1,5 % Gefälle nach rechts'], { chip: T('ABR04').buchstabe }).hin([x, a.wc[1], a.wc[2] - 45], 90, 60, 'WC')
      return k.y1 + 40
    }],
    ['Kontrolle', (y, nr) => {
      titel(o, String(nr), M, y + 40, 'Fertig, wenn alles stimmt')
      const u = liste(o, 90, y + 90, 'Leitung', [['Gefälle überall zum Strang'], ['jede Muffe sitzt am Strich'], ['alle drei Schellen fest, Rohr nicht gequetscht']], { haken: true })
      liste(o, 820, y + 90, 'Vor dem Schließen', [['alle offenen Enden verschlossen'], ['Dichtheit vom Fachbetrieb geprüft', 'und schriftlich bestätigt'], ['Fotos mit Maßband gemacht']], { haken: true })
      return u + 10
    }],
  ])
  return blatt(o, B.h, plan.step, B.tabs)
}

export const BLATT_MODUL = { ...BLATT_GKRAUM, ...BLATT_TRINKWASSER, ...BLATT_DECKE, ...BLATT_LUKE, ...BLATT_ZAEHLER, ...BLATT_KUECHE, ...BLATT_TECHNIK, ...BLATT_VORWAND, ...BLATT_FUSSBODEN, 'AB.01': anzeichnenBlatt, 'AB.02': strangBlatt, 'AB.03': waschtischBlatt }
