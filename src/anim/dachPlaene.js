/**
 * Zeichnungen der Decke-Schritte im Reiter „Maße“ (Darstellungsstandard: docs/darstellung.md): ein nummerierter Plan mit
 * Startecke und Richtung, darunter beschriftete Details in großem Maßstab. Schritte ohne eigenes Blatt behalten roofSvg.
 *
 * Alle Maße kommen aus dem Export (buildRoofPlan → plan.teile, exp.module, exp.familien), nichts ist geschätzt.
 * Ohne Browser nutzbar (scripts/test-dach-regie.mjs): dachBlatt(plan, exp) → { svg, bilder } oder null.
 */
import { cm } from './stepPlan.js'
import { C, bbox, esc, f1, quaderCorners } from './roofPlan.js'

import { AKZENT, M, TEXT, VW, blatt, cm2, grundriss, himmel, hinweis, kreis, legende, linie, mass, mx, nord, nummer, pfeil, poly, rahmen, rect, rolle, text, titel } from './zeichnen.js'
import { BLATT2 } from './dachPlaene2.js'
import { BLATT_HUELLE } from './huellePlaene.js'
import { BLATT_MODUL } from './modulPlaene.js'
import { BLATT_BODEN } from './bodenPlaene.js'
import { BLATT_STUDIO } from './studioPlaene.js'

/* ── DE.01 Gerüst ── */
function geruestBlatt(plan, exp) {
  const h = rahmen(exp), o = []
  const G = [...rolle(plan, 'GRF'), ...rolle(plan, 'GRN'), ...rolle(plan, 'GRL')]
  if (!G.length) return null
  const e = bbox(G.flatMap((t) => [[t.sh.box.x0, t.sh.box.y0, 0], [t.sh.box.x1, t.sh.box.y1, 0]]))
  const s = Math.min(1180 / (e.x1 - e.x0), 700 / (e.y1 - e.y0)), X = M + 120, Y = 130
  const px = (x) => X + (x - e.x0) * s, py = (y) => Y + (e.y1 - y) * s
  titel(o, '1', M, 40, 'Gerüst rund ums Haus (von oben)', 'Diesen Plan gebt ihr dem Gerüstbauer mit.')
  const boden = [] // Beläge der unteren Lage
  for (const t of rolle(plan, 'GRF')) for (const k of t.b.teile.quader || []) {
    const r = bbox(quaderCorners(k))
    if (r.x1 - r.x0 > 200 && r.y1 - r.y0 > 200) { rect(o, px(r.x0), py(r.y1), px(r.x1), py(r.y0), '#cfd9e2', '#6f8294', 1); boden.push(r) }
  }
  grundriss(o, exp, px, py)
  const zUnten = Math.min(...boden.map((r) => r.z1)), unten = boden.filter((r) => r.z1 < zUnten + 50)
  for (const t of rolle(plan, 'GRN')) {
    const sued = t.sh.box.y1 < h.y0, y = sued ? t.sh.box.y0 : t.sh.box.y1
    linie(o, [px(t.sh.box.x0), py(y)], [px(t.sh.box.x1), py(y)], { farbe: '#1d5fa8', w: 7 })
    hinweis(o, [px(h.x0 + 7600), py(y)], [px(h.x0 + 7600) + 40, py(y) + (sued ? 34 : -30)], 'Schutzwand, 2 m hoch', { chip: t.b.buchstabe })
  }
  const l = rolle(plan, 'GRL')[0]
  rect(o, px(l.sh.box.x0), py(l.sh.box.y1), px(l.sh.box.x1), py(l.sh.box.y0), AKZENT, TEXT, 1.4)
  hinweis(o, [px(l.sh.box.x0), py((l.sh.box.y0 + l.sh.box.y1) / 2)], [px(e.x0) - 18, py((l.sh.box.y0 + l.sh.box.y1) / 2) + 60], ['Leiter'], { an: 'end', chip: l.b.buchstabe })
  text(o, px((h.x0 + h.x1) / 2), py((h.y0 + h.y1) / 2), 'Haus', { g: 30, an: 'middle', farbe: '#8a7a68', fett: true })
  himmel(o, px, py, h, -30)
  const west = unten.filter((r) => r.x1 < h.x0), ost = unten.filter((r) => r.x0 > h.x1), sued = unten.filter((r) => r.y1 < h.y0)
  for (const [liste, t] of [[west, 'Giebel West: 2 Lagen'], [ost, 'Giebel Ost: 2 Lagen']]) {
    const r = bbox(liste.flatMap((q) => [[q.x0, q.y0, 0], [q.x1, q.y1, 0]])); text(o, px((r.x0 + r.x1) / 2), py(h.y0 + 0.8 * (h.y1 - h.y0)), t, { g: 16, an: 'middle', dreh: -90, fett: true })
  }
  const yb = py(e.y0) + 60
  mass(o, [px(e.x0), yb], [px(e.x1), yb], `${cm(e.x1 - e.x0)} Gerüst außen`)
  nord(o, px(e.x1) + 70, Y + 40)
  text(o, px(e.x1) + 50, Y + 150, 'Vor dem Betreten prüfen', { g: 20, fett: true })
  ;['Prüfprotokoll hängt', 'an der Leiter', 'Geländer 1 m hoch,', 'mit Zwischenholm', 'Bordbrett unten', 'Beläge ohne Lücke'].forEach((t, i) => {
    if (i !== 1 && i !== 3) rect(o, px(e.x1) + 50, Y + 181 + i * 30, px(e.x1) + 66, Y + 197 + i * 30, '#fff', TEXT, 1.6)
    text(o, px(e.x1) + 78, Y + 190 + i * 30, t)
  })

  // Schnitt Traufe Süd: Gerüst, Schutzwand, Wand, später Dachrand
  const Y2 = yb + 80
  titel(o, '2', M, Y2, 'Schnitt an der Traufe', 'Diese Maße messt ihr nach dem Aufbau nach.')
  const deck = bbox(sued.flatMap((r) => [[0, r.y0, r.z0], [0, r.y1, r.z1]])), netz = rolle(plan, 'GRN').find((t) => t.sh.box.y1 < h.y0).sh.box
  const terrain = Math.min(...G.map((t) => t.sh.box.z0))
  const dach = exp.bauteile.filter((b) => ['SP', 'RIN'].includes(b.rolle) && (b.profil || b.teile))
  const aus = exp.bauteile.filter((b) => b.rolle === 'FSB' && b.teile).flatMap((b) => (b.teile.quader || []).flatMap(quaderCorners)).filter((p) => p[1] < h.y0)
  const fass = aus.length ? Math.min(...aus.map((p) => p[1])) : null
  const zO = netz.z1 + 150, s2 = 620 / (zO - terrain), yL = netz.y0 - 200, X2 = 420, T2 = Y2 + 70
  const qx = (y) => X2 + (y - yL) * s2, qz = (z) => T2 + (zO - z) * s2
  rect(o, qx(yL) - 60, qz(terrain), qx(h.y0 + 1500), qz(terrain) + 16, '#b9a27e')
  text(o, qx(yL) - 70, qz(terrain) + 8, 'Gelände', { an: 'end', farbe: '#6b5a48' })
  rect(o, qx(h.y0), qz(h.z1), qx(h.y0 + 160), qz(0), '#cfc7bb', C.wand, 1.5)
  rect(o, qx(h.y0), qz(0), qx(h.y0 + 1500), qz(-250), '#bdbdb8', '#8c8c86', 1)
  if (fass != null) rect(o, qx(fass), qz(h.z1), qx(h.y0), qz(0), 'none', C.vorherRand, 1.4, 'stroke-dasharray="7 5"')
  for (const b of dach) {
    if (b.profil && b.rolle === 'SP') {
      const p = b.profil.punkte
      if (Math.min(...p.map((q) => q[0])) < h.y0 + 500) { o.push(`<clipPath id="dr"><rect x="0" y="${f1(T2 - 10)}" width="${f1(qx(h.y0 + 1500))}" height="2000"/></clipPath>`); poly(o, p.map((q) => [qx(q[0]), qz(q[1])]), 'none', C.vorherRand, 1.4, 'stroke-dasharray="7 5" clip-path="url(#dr)"'); break }
    }
  }
  for (const y of [deck.y0 + 25, deck.y1 - 25]) linie(o, [qx(y), qz(terrain)], [qx(y), qz(deck.z0)], { farbe: '#6f8294', w: 7 })
  linie(o, [qx(deck.y0 + 25), qz(deck.z0)], [qx(deck.y0 + 25), qz(deck.z1 + 1000)], { farbe: '#6f8294', w: 7 })
  rect(o, qx(deck.y0), qz(deck.z1), qx(deck.y1), qz(deck.z0), '#cfd9e2', '#6f8294', 1.5)
  linie(o, [qx(netz.y0 + 24), qz(deck.z0)], [qx(netz.y0 + 24), qz(netz.z1)], { farbe: '#1d5fa8', w: 8 })
  mass(o, [qx(h.y0 + 350), qz(h.z1)], [qx(h.y0 + 350), qz(deck.z1)], `${cm(h.z1 - deck.z1)}  Wandoberkante bis Arbeitsboden`, { seite: 1 })
  linie(o, [qx(deck.y1), qz(deck.z1)], [qx(h.y0 + 370), qz(deck.z1)], { w: 0.9, strich: '5 4' })
  mass(o, [qx(h.y0 + 350), qz(deck.z1)], [qx(h.y0 + 350), qz(terrain)], `${cm(deck.z1 - terrain)}  Arbeitsboden über Gelände`, { seite: 1 })
  mass(o, [qx(yL) - 40, qz(netz.z1)], [qx(yL) - 40, qz(deck.z1)], `Schutzwand ${cm(netz.z1 - deck.z1)}`)
  linie(o, [qx(yL) - 50, qz(deck.z1)], [qx(deck.y0), qz(deck.z1)], { w: 0.9, strich: '5 4' })
  mass(o, [qx(deck.y0), qz(deck.z0) + 40], [qx(deck.y1), qz(deck.z0) + 40], cm(deck.y1 - deck.y0), { seite: 1 })
  if (fass != null) {
    const yy = qz(deck.z1) - 40
    mass(o, [qx(deck.y1), yy], [qx(fass), yy], cm(fass - deck.y1))
    hinweis(o, [(qx(deck.y1) + qx(fass)) / 2, yy], [qx(h.y0 + 700), yy + 90], ['Spalt zur fertigen Fassade (gestrichelt):', 'höchstens 30 cm, sonst Geländer innen'])
  }
  hinweis(o, [qx(h.y0 + 900), qz(h.z1 + 620)], [qx(h.y0 + 1500) + 40, qz(h.z1 + 620) - 6], 'später: Sparren')
  hinweis(o, [qx(netz.y0 + 24), qz(netz.z1 - 250)], [qx(yL) - 90, qz(netz.z1) - 8], 'Netz fängt euch auf', { an: 'end', chip: 'DH' })
  return blatt(o, qz(terrain) + 80, plan.step, [['Plan', 0, 0, VW, Y2 - 36], ['Schnitt', 0, Y2 - 36, 1240, qz(terrain) + 80 - Y2]])
}

/** Schenkel eines Winkels von vorn, mit Löchern (offen) und Nägeln (rot) */
function schenkel(o, fam, i, fx, fy, s) {
  const k = fam.koerper[i]
  const p = (q) => (i === 0 ? [fx + q[0] * s, fy - q[1] * s] : [fx + q[1] * s, fy + q[0] * s])
  poly(o, k.kontur.map(p), '#c9ced3', '#5b646c', 2)
  for (const [a, b, d] of k.loecher) { const q = p([a, b]); if (d < 8) kreis(o, q[0], q[1], (d / 2) * s + 1.5, C.vm, '#fff', 1); else kreis(o, q[0], q[1], (d / 2) * s, '#fff', '#5b646c', 1.6) }
}

/* ── DE.03 Deckenbalken ── */
function balkenBlatt(plan, exp) {
  const h = rahmen(exp), o = [], db = rolle(plan, 'DB').sort((a, c) => mx(a) - mx(c)), wv = rolle(plan, 'WV'), rb = rolle(plan, 'RB')
  const fam = wv[0] && wv[0].b.familie && exp.familien && exp.familien[wv[0].b.familie.typ]
  if (!db.length || !fam) return null
  const s = 1360 / (h.x1 - h.x0), X = M + 90, Y = 150
  const px = (x) => X + (x - h.x0) * s, py = (y) => Y + (h.y1 - y) * s
  titel(o, '1', M, 40, 'Wo liegt welcher Balken? (von oben)', `Maßband am Giebel West anlegen und alle ${db.length} Balkenmitten abtragen, auf der Südwand und auf der Nordwand.`)
  const tuer = grundriss(o, exp, px, py)
  for (const t of rb) rect(o, px(t.sh.box.x0), py(t.sh.box.y1), px(t.sh.box.x1), py(t.sh.box.y0), C.vorher, C.vorherRand)
  for (const t of db) rect(o, px(t.sh.box.x0), py(t.sh.box.y1), px(t.sh.box.x1), py(t.sh.box.y0), C.jetzt, C.jetztRand, 1.4, 'fill-opacity="0.85"')
  for (const t of wv) rect(o, px(t.sh.box.x0), py(t.sh.box.y1), px(t.sh.box.x1), py(t.sh.box.y0), C.vm)
  db.forEach((t, i) => nummer(o, px(mx(t)), py((h.y0 + h.y1) / 2), i + 1, { r: 16, fill: i ? TEXT : AKZENT }))
  const zw = px((mx(db[7]) + mx(db[8])) / 2)
  text(o, px(h.x0 + 0.42 * (h.x1 - h.x0)), py(h.y1) - 26, 'Nordwand', { g: 19, an: 'middle', farbe: '#6b5a48' }); text(o, zw, py(h.y0) + 24, 'Südwand', { g: 17, an: 'middle', farbe: '#6b5a48' })
  for (const [x, t, d] of [[px(h.x0) - 26, 'Giebel West', -90], [px(h.x1) + 26, 'Giebel Ost', 90]]) text(o, x, py((h.y0 + h.y1) / 2), t, { g: 19, an: 'middle', dreh: d, farbe: '#6b5a48' })
  for (const [tx, ty] of tuer) hinweis(o, [px(tx), py(ty)], [px(tx) + 40, py(h.y1) - 34], 'Haustür')
  text(o, px(h.x0), py(h.y1) - 40, 'Hier anfangen', { g: 21, farbe: AKZENT, fett: true }); pfeil(o, [px(h.x0) + 160, py(h.y1) - 40], [px(h.x0) + 270, py(h.y1) - 40])
  // laufendes Maß ab West, wie es am Maßband steht
  const yb = py(h.y0) + 74
  linie(o, [px(h.x0), yb], [px(mx(db[db.length - 1])), yb])
  linie(o, [px(h.x0), yb - 12], [px(h.x0), yb + 12], { w: 3 }); text(o, px(h.x0), yb + 26, '0', { an: 'middle', farbe: C.mass, fett: true })
  db.forEach((t) => {
    const x = px(mx(t)); linie(o, [x, py(h.y0) + 4], [x, yb + 8], { w: 1 }); text(o, x, yb + 44, cm2(mx(t) - h.x0), { g: 17, an: 'middle', dreh: -90, farbe: C.mass, fett: true })
  })
  text(o, px(h.x0), yb + 96, `Zahl am Maßband in cm, Nullpunkt Außenkante Giebel West. Von Balken zu Balken immer ${cm(mx(db[1]) - mx(db[0]))} cm.`, { farbe: C.mass })
  legende(o, X, yb + 136, [[C.jetzt, C.jetztRand, 'Deckenbalken (AR)'], [C.vorher, C.vorherRand, 'Randbalken, liegt schon'], [C.vm, C.vm, 'Winkel (BG)'], ['#cfc7bb', C.wand, 'Wände darunter']])

  // Details
  const Y2 = yb + 210, S = 1.75, b0 = db[0].sh.box, w0 = wv.find((t) => Math.abs(mx(t) - mx(db[0])) < 200 && t.sh.box.y1 < (h.y0 + h.y1) / 2).sh.box
  titel(o, '2', M, Y2, 'Balken von der Seite', 'Balkenende bündig mit der Wand, Winkel mittig auf der Wand')
  const wand = rolle(plan, 'DB').length ? 160 : 160, bx = 210, OK = Y2 + 100 + 280 * S
  const ax = (y) => bx + (y - h.y0) * S, az = (z) => OK - (z - h.z1) * S
  rect(o, ax(h.y0), az(h.z1), ax(h.y0 + wand), az(h.z1) + 170, '#e4ded4', C.wand, 1.5)
  text(o, ax(h.y0 + wand / 2), az(h.z1) + 110, 'Südwand', { an: 'middle', farbe: '#6b5a48' })
  rect(o, ax(h.y0), az(h.z1 + b0.z1 - b0.z0), ax(h.y0 + 300), az(h.z1), C.jetzt, C.jetztRand, 2)
  schenkel(o, fam, 0, ax((w0.y0 + w0.y1) / 2), az(h.z1), S)
  linie(o, [ax(w0.y0), az(h.z1) + 6], [ax(w0.y0), az(h.z1) + 46], { w: 0.9 }); linie(o, [ax(w0.y1), az(h.z1) + 6], [ax(w0.y1), az(h.z1) + 46], { w: 0.9 })
  mass(o, [ax(h.y0), az(h.z1) + 40], [ax(w0.y0), az(h.z1) + 40], cm(w0.y0 - h.y0), { seite: 1 })
  mass(o, [ax(w0.y0), az(h.z1) + 40], [ax(w0.y1), az(h.z1) + 40], cm(w0.y1 - w0.y0), { seite: 1 })
  mass(o, [ax(w0.y1), az(h.z1) + 40], [ax(h.y0 + wand), az(h.z1) + 40], cm(h.y0 + wand - w0.y1), { seite: 1 })
  mass(o, [ax(h.y0) - 34, az(h.z1 + 280)], [ax(h.y0) - 34, az(h.z1)], cm(b0.z1 - b0.z0))
  hinweis(o, [ax(h.y0), az(h.z1 + 235)], [ax(h.y0) + 20, az(h.z1 + 280) - 26], 'Balkenende = Wandaußenkante')
  hinweis(o, [ax(h.y0 + 270), az(h.z1 + 200)], [ax(h.y0 + 300) - 90, az(h.z1 + 280) + 56], 'Balken', { an: 'end', chip: 'AR' })

  const X3 = 840
  titel(o, '3', X3, Y2, 'Balken von vorn', 'Balkenmitte auf dem Riss, Winkel in der Ecke')
  const cx = X3 + 120
  rect(o, cx - 90, az(h.z1), cx + 330, az(h.z1) + 170, '#e4ded4', C.wand, 1.5)
  text(o, cx + 120, az(h.z1) + 110, 'Südwand, Oberkante', { an: 'middle', farbe: '#6b5a48' })
  rect(o, cx - 40 * S, az(h.z1 + 280), cx + 40 * S, az(h.z1), C.jetzt, C.jetztRand, 2)
  const e0 = cx + 40 * S
  rect(o, e0, az(h.z1 + 103), e0 + 3 * S, az(h.z1), '#5b646c'); rect(o, e0, az(h.z1 + 3), e0 + 103 * S, az(h.z1), '#5b646c')
  for (const [, z, d] of fam.koerper[0].loecher) if (d < 8) { linie(o, [e0 + 3 * S, az(h.z1 + z)], [e0 - 37 * S, az(h.z1 + z)], { farbe: C.vm, w: 3 }); rect(o, e0 + 3 * S, az(h.z1 + z) - 6, e0 + 3 * S + 4, az(h.z1 + z) + 6, C.vm) }
  for (const [d, , r] of fam.koerper[1].loecher) if (r < 8) { linie(o, [e0 + d * S, az(h.z1 + 3)], [e0 + d * S, az(h.z1 - 37)], { farbe: C.vm, w: 3 }); rect(o, e0 + d * S - 6, az(h.z1 + 3) - 4, e0 + d * S + 6, az(h.z1 + 3), C.vm) }
  linie(o, [cx, az(h.z1 + 280) - 16], [cx, az(h.z1) + 30], { farbe: TEXT, w: 1.6, strich: '14 5 3 5' })
  hinweis(o, [cx, az(h.z1) + 26], [cx - 40, az(h.z1) + 60], 'Riss', { an: 'end' })
  mass(o, [cx - 40 * S, az(h.z1 + 280) - 30], [cx + 40 * S, az(h.z1 + 280) - 30], cm(b0.x1 - b0.x0))
  const nB = fam.koerper[0].loecher.filter((l) => l[2] < 8).length, nW = fam.koerper[1].loecher.filter((l) => l[2] < 8).length
  hinweis(o, [e0 + 3 * S, az(h.z1 + 87)], [e0 + 110, az(h.z1 + 170)], [`${nB} Kammnägel 4 × 40`, 'waagerecht in den Balken'])
  hinweis(o, [e0 + 93 * S, az(h.z1 - 15)], [e0 + 280, az(h.z1 + 40)], [`${nW} Kammnägel 4 × 40`, 'nach unten in die Wand'])
  hinweis(o, [e0 + 40 * S, az(h.z1 + 3)], [e0 + 280, az(h.z1 + 105)], 'Winkel 105 × 105 × 90', { chip: 'BG' })

  const Y4 = az(h.z1) + 240
  titel(o, '4', M, Y4, 'Winkel: welche Löcher?', `In jedes kleine Loch ein Kammnagel, zusammen ${nB + nW} Stück. Die großen Löcher bleiben frei.`)
  const S4 = 2.7, y4 = Y4 + 80
  schenkel(o, fam, 0, 330, y4 + 103 * S4, S4); schenkel(o, fam, 1, 800, y4, S4)
  text(o, 330, y4 + 103 * S4 + 26, `am Balken: ${nB} Nägel`, { an: 'middle', fett: true }); text(o, 800, y4 + 103 * S4 + 26, `auf der Wand: ${nW} Nägel`, { an: 'middle', fett: true })
  kreis(o, 1050, y4 + 60, 9, C.vm, '#fff', 1); text(o, 1074, y4 + 60, 'kleines Loch: Kammnagel 4 × 40')
  kreis(o, 1050, y4 + 100, 13, '#fff', '#5b646c', 1.6); text(o, 1074, y4 + 100, 'großes Loch: bleibt frei')
  text(o, 1037, y4 + 160, `Letzter Balken (${db.length}): Winkel auf die Westseite,`); text(o, 1037, y4 + 184, 'daneben steht der Randbalken im Weg.')
  return blatt(o, y4 + 103 * S4 + 90, plan.step, [['Plan', 0, 0, VW, Y2 - 36], ['Von der Seite', 0, Y2 - 36, 780, Y4 - Y2], ['Von vorn', 800, Y2 - 36, 800, Y4 - Y2], ['Lochbild', 0, Y4 - 36, VW, 103 * S4 + 160]])
}

/* ── DE.04 OSB-Platten ── */
function plattenBlatt(plan, exp) {
  const h = rahmen(exp), o = []
  const pl = rolle(plan, 'DBL').map((t) => { const p = t.b.profil, y0 = Math.min(...p.punkte.map((q) => q[0])); return { x0: p.von, x1: p.bis, y0, y1: y0 + t.b.h, punkte: p.punkte, l: t.b.laenge, d: t.b.b } }).sort((a, c) => a.y0 - c.y0 || a.x0 - c.x0)
  const db = rolle(plan, 'DB').sort((a, c) => mx(a) - mx(c)), nag = rolle(plan, 'DBN')
  if (!pl.length || !db.length || !nag.length) return null
  const reihen = [...new Set(pl.map((p) => Math.round(p.y0)))], voll = Math.max(...pl.map((p) => p.l))
  const laengen = [...new Set(pl.map((p) => p.l))].sort((a, c) => c - a), farben = ['#f0dcbc', '#e0a44f', '#b9772a', '#8fae7e']
  const s = 1330 / (h.x1 - h.x0), X = M + 130, Y = 150
  const px = (x) => X + (x - h.x0) * s, py = (y) => Y + (h.y1 - y) * s
  titel(o, '1', M, 40, 'Verlegeplan (von oben)', `${pl.length} Platten in ${reihen.length} Reihen. Der Reihe nach legen, Nummer 1 in der Ecke Südwest.`)
  rect(o, px(h.x0), py(h.y1), px(h.x1), py(h.y0), '#ece7df', C.wand, 2)
  const pr = (p) => rect(o, px(p.x0), py(p.y1), px(p.x1), py(p.y0), farben[laengen.indexOf(p.l) % 4], C.jetztRand, 2)
  pl.forEach(pr)
  for (const t of db) linie(o, [px(mx(t)), py(h.y1)], [px(mx(t)), py(h.y0)], { farbe: '#7a6a58', w: 1, strich: '7 6' })
  pl.forEach((p, i) => nummer(o, px((p.x0 + p.x1) / 2), py((p.y0 + p.y1) / 2), i + 1, { r: 15, fill: i ? TEXT : AKZENT }))
  reihen.forEach((y, i) => text(o, px(h.x0) - 14, py((y + Math.max(...pl.filter((p) => Math.round(p.y0) === y).map((p) => p.y1))) / 2), `Reihe ${i + 1}`, { an: 'end', g: 17 }))
  himmel(o, px, py, h, 26)
  text(o, px(h.x0) - 70, py(h.y0) + 28, 'Hier anfangen', { g: 21, farbe: AKZENT, fett: true }); pfeil(o, [px(h.x0) + 84, py(h.y0) + 28], [px(h.x0) + 200, py(h.y0) + 28])
  pfeil(o, [px(h.x1) + 30, py(h.y0) - 20], [px(h.x1) + 30, py(h.y0) - 200]); text(o, px(h.x1) + 58, py(h.y0) - 110, 'Reihe für Reihe', { dreh: -90, an: 'middle', farbe: AKZENT, fett: true })
  nord(o, px(h.x1) + 40, Y + 30)
  const y0 = py(h.y0) + 80
  legende(o, X, y0, laengen.map((l, i) => [farben[i % 4], C.jetztRand, l === voll ? `ganze Platte ${cm2(l)} (${pl.filter((p) => p.l === l).length} Stück)` : `Zuschnitt ${cm2(l)} (${pl.filter((p) => p.l === l).length} Stück)`]))
  const r1 = pl.filter((p) => Math.round(p.y0) === reihen[0]), r2 = pl.filter((p) => Math.round(p.y0) === reihen[1])
  text(o, X, y0 + 38, `Gestrichelt = Mitte der Deckenbalken: Jeder kurze Stoß liegt genau darauf. Ungerade Reihen beginnen mit ${cm2(r1[0].l)} cm, gerade mit ${cm2(r2[0].l)} cm.`)

  // 2 Nagelplan der ersten Platte
  const Y2 = y0 + 120, p1 = r1[0], S = 700 / (p1.x1 - p1.x0), X2 = M + 110, T2 = Y2 + 110
  titel(o, '2', M, Y2, 'Nägel in Platte 1', 'auf jedem Balken eine Nagelreihe')
  const qx = (x) => X2 + (x - p1.x0) * S, qy = (y) => T2 + (p1.y1 - y) * S
  for (const t of db) if (mx(t) < p1.x1 + 60) rect(o, qx(t.sh.box.x0), qy(p1.y1) - 28, qx(t.sh.box.x1), qy(p1.y0) + 28, '#e4ded4', C.wand, 1)
  rect(o, qx(p1.x0), qy(p1.y1), qx(p1.x1), qy(p1.y0), farben[laengen.indexOf(p1.l) % 4], C.jetztRand, 2, 'fill-opacity="0.8"')
  const n1 = nag.flatMap((t) => t.b.teile.zyl).filter((q) => q[0] > p1.x0 && q[0] < p1.x1 && q[1] > p1.y0 && q[1] < p1.y1)
  for (const q of n1) kreis(o, qx(q[0]), qy(q[1]), 5, C.vm, '#fff', 1)
  const xs = [...new Set(n1.map((q) => Math.round(q[0])))].sort((a, c) => a - c), ys = [...new Set(n1.map((q) => Math.round(q[1])))].sort((a, c) => a - c)
  const xm = X2 - 26
  mass(o, [xm, qy(p1.y0)], [xm, qy(ys[0])], cm(ys[0] - p1.y0)); for (let i = 1; i < ys.length; i++) mass(o, [xm, qy(ys[i - 1])], [xm, qy(ys[i])], cm(ys[i] - ys[i - 1]))
  const ym = qy(p1.y0) + 56
  mass(o, [qx(p1.x0), ym], [qx(xs[0]), ym], cm2(xs[0] - p1.x0), { seite: 1, g: 17 })
  for (let i = 1; i < xs.length; i++) mass(o, [qx(xs[i - 1]), ym], [qx(xs[i]), ym], cm2(xs[i] - xs[i - 1]), { seite: 1, g: 17 })
  text(o, X2, ym + 56, `letzte Reihe ${cm(p1.x1 - xs[xs.length - 1])} cm vor dem Plattenende, weil dort Platte 2 auf demselben Balken beginnt`, { g: 17 })
  hinweis(o, [qx(xs[1]), qy(ys[ys.length - 1])], [qx(xs[1]) + 60, qy(p1.y1) - 46], `Rillennagel 2,8 × 60, ${n1.length} Stück in dieser Platte`, { chip: 'AP' })

  // 3 Stoß auf dem Balken, 4 Nut und Feder
  const X3 = 1010, S3 = 2.6, B3 = T2 + 30, st = p1.x1, d = p1.d
  titel(o, '3', X3 - 50, Y2, 'Kurzer Stoß', 'genau auf der Balkenmitte')
  const cx = X3 + 190
  rect(o, cx - 40 * S3, B3 + d * S3, cx + 40 * S3, B3 + d * S3 + 120, '#e4ded4', C.wand, 1.6); text(o, cx, B3 + d * S3 + 96, 'Balken', { an: 'middle', farbe: '#6b5a48' })
  rect(o, cx - 210, B3, cx - 1, B3 + d * S3, farben[1], C.jetztRand, 2); rect(o, cx + 1, B3, cx + 210, B3 + d * S3, farben[0], C.jetztRand, 2)
  text(o, cx - 160, B3 + d * S3 / 2, 'Platte 1', { an: 'middle' }); text(o, cx + 160, B3 + d * S3 / 2, 'Platte 2', { an: 'middle' })
  const re = st - xs[xs.length - 1]
  for (const v of [-1, 1]) { const x = cx + v * re * S3; linie(o, [x, B3], [x, B3 + 60 * S3], { farbe: C.vm, w: 4 }); rect(o, x - 9, B3 - 4, x + 9, B3 + 1, C.vm) }
  mass(o, [cx - re * S3, B3 - 26], [cx, B3 - 26], cm(re)); mass(o, [cx, B3 - 26], [cx + re * S3, B3 - 26], cm(re))
  mass(o, [cx + 232, B3], [cx + 232, B3 + d * S3], cm(d), { seite: 1 })

  const Y5 = B3 + d * S3 + 200, S5 = 7, q = r2[0]
  titel(o, '4', X3 - 50, Y5, 'Lange Fuge: Nut auf Feder', 'Feder zeigt immer nach Norden')
  const B5 = Y5 + 80, zmin = Math.min(...p1.punkte.map((a) => a[1])), zmax = zmin + d, gx = X3 + 190
  const clip = `<clipPath id="nf"><rect x="${gx - 210}" y="${B5 - 4}" width="420" height="${d * S5 + 8}"/></clipPath>`
  o.push(clip)
  for (const [p, f] of [[p1, farben[1]], [q, farben[2]]]) poly(o, p.punkte.map((a) => [gx + (a[0] - q.y0) * S5, B5 + (zmax - a[1]) * S5]), f, C.jetztRand, 2, 'clip-path="url(#nf)"')
  text(o, gx - 120, B5 + d * S5 / 2, 'Reihe 1', { an: 'middle', fett: true }); text(o, gx + 145, B5 + d * S5 / 2, 'Reihe 2', { an: 'middle', fett: true })
  pfeil(o, [gx + 205, B5 + d * S5 + 34], [gx + 90, B5 + d * S5 + 34]); text(o, gx + 78, B5 + d * S5 + 34, 'mit Schlagholz zutreiben', { an: 'end', farbe: AKZENT, fett: true })
  hinweis(o, [gx, B5 + 4], [gx + 30, B5 - 22], 'oben dicht geschlossen')
  return blatt(o, Math.max(ym + 110, B5 + d * S5 + 110), plan.step, [['Verlegeplan', 0, 0, VW, Y2 - 36], ['Nägel', 0, Y2 - 36, 936, ym + 130 - Y2], ['Fugen', 936, Y2 - 36, VW - 936, B5 + d * S5 + 110 - Y2]])
}

const BLATT = { 'DE.01': geruestBlatt, 'DE.03': balkenBlatt, 'DE.04': plattenBlatt, ...BLATT2, ...BLATT_BODEN, ...BLATT_HUELLE, ...BLATT_MODUL, ...BLATT_STUDIO }

/** Ein Bild des Blatts als eigenes SVG */
export function blattBild(b, i) {
  const [, x, y, w, h] = b.bilder[i]
  return b.svg.replace(/viewBox="[^"]*" width="\d+" height="\d+"/, `viewBox="${f1(x)} ${f1(y)} ${f1(w)} ${f1(h)}" width="${Math.round(w)}" height="${Math.round(h)}"`)
}
/** Eigenes Blatt des Schritts oder null (dann zeichnet roofSvg) */
export function dachBlatt(plan, exp) {
  const f = BLATT[plan.stepId || plan.step.id]
  return f ? f(plan, exp) : null
}
