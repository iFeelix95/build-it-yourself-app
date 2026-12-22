/**
 * Drehbuch der Schritte auf der Bodenplatte (BO.02 Anreißen und Klötze, BO.03 Sperrbahn) und der Aussteifung nach dem
 * Stellen der Wände (WR.01 Zuganker, WR.02 Windrispenband, WR.03 Lochblech, WR.04 Quellmörtel). Regeln: docs/darstellung.md.
 * Reine Daten ohne Three.js, alle Maße aus dem Export. Aufbau der Kapitel wie in dachRegie.js.
 */
import { cm } from './stepPlan.js'
import { box, quaderMitte } from './regieHilfe.js'

const OK = -15 // Oberkante Bodenplatte (Höhe 0 = Unterkante Schwelle)
const GEL = -265
const istWand = (m) => /^W\d+$/.test(m || '')
const m1 = (v) => (Math.round(v / 10) / 100).toLocaleString('de-DE', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) // mm → m

/** Untere Schwellenstücke aller Wände: { modul, art, x0, x1, y0, y1, laengsX } */
export function schwellen(exp) {
  const art = new Map(exp.module.map((m) => [m.id, m.art]))
  return exp.bauteile.filter((b) => istWand(b.modul) && b.rolle === 'BP' && b.lage).map((b) => ({ b, ...box(b) })).filter((q) => q.lo[2] < 5)
    .map((q) => ({ modul: q.b.modul, art: art.get(q.b.modul), x0: q.lo[0], x1: q.hi[0], y0: q.lo[1], y1: q.hi[1], laengsX: q.hi[0] - q.lo[0] > q.hi[1] - q.lo[1] }))
}
/** Wand, an der ein Punkt liegt */
export function wandBei(sw, [x, y]) {
  let best = null, d0 = 1e9
  for (const s of sw) { const d = Math.hypot(Math.max(s.x0 - x, 0, x - s.x1), Math.max(s.y0 - y, 0, y - s.y1)); if (d < d0) { d0 = d; best = s } }
  return best
}
const folge = (l, t0, dauer, takt, von) => l.map((b, i) => ({ b, start: t0 + i * takt, dauer, von }))
/** Bauteile im Uhrzeigersinn ums Haus ab dem ersten Teil: so läuft man, so werden sie gesetzt. Rückgabe ohne das erste Teil */
export const rundum = (l, h, p, erst) => {
  const mx = (h.x0 + h.x1) / 2, my = (h.y0 + h.y1) / 2, w = (q) => Math.atan2(p(q)[0] - mx, p(q)[1] - my), a = w(erst), ab = (q) => (w(q) - a + 4 * Math.PI) % (2 * Math.PI)
  return l.filter((q) => q !== erst).sort((q, r) => ab(q) - ab(r))
}

function anreissen(step, teile, h, alle, exp) {
  const auk = teile.filter((b) => b.rolle === 'AUK')
  if (!auk.length) return null
  const sw = schwellen(exp), aw = sw.filter((s) => s.art === 'AW'), iw = sw.filter((s) => s.art !== 'AW'), t = 160
  const weit = { pos: [h.x0 - 3600, h.y0 - 6200, 6800], ziel: [(h.x0 + h.x1) / 2 - 500, (h.y0 + h.y1) / 2 - 300, 0] }
  const oben = { pos: [(h.x0 + h.x1) / 2, h.y0 - 4300, 10200], ziel: [(h.x0 + h.x1) / 2, (h.y0 + h.y1) / 2 - 350, 0] }
  const z = OK + 2, diag = Math.hypot(h.x1 - h.x0, h.y1 - h.y0)
  const linien = [[[h.x0, h.y0 + t], [h.x1, h.y0 + t]], [[h.x1 - t, h.y0], [h.x1 - t, h.y1]], [[h.x1, h.y1 - t], [h.x0, h.y1 - t]], [[h.x0 + t, h.y1], [h.x0 + t, h.y0]]]
  const innen = iw.flatMap((s) => (s.laengsX ? [[[s.x0, s.y0], [s.x1, s.y0]], [[s.x0, s.y1], [s.x1, s.y1]]] : [[[s.x0, s.y0], [s.x0, s.y1]], [[s.x1, s.y0], [s.x1, s.y1]]]))
  // größte Innenwand quer durchs Haus: an ihr wird das Messen gezeigt
  const ix = [...iw].filter((s) => s.laengsX).sort((a, b) => b.x1 - b.x0 - a.x1 + a.x0)[0]
  const tuer = (() => { // Lücke in einer Außenwand am Boden = Türöffnung
    const s = aw.filter((q) => q.laengsX && q.y0 < h.y0 + 50).sort((a, b) => a.x0 - b.x0)
    let best = null
    for (let i = 1; i < s.length; i++) { const g = s[i].x0 - s[i - 1].x1; if (g > 500 && (!best || g < best[1] - best[0])) best = [s[i - 1].x1, s[i].x0] }
    return best
  })()
  const e = auk[0], k0 = quaderMitte(e.teile.quader[0]), rest = rundum(auk, h, (b) => quaderMitte(b.teile.quader[0]), e)
  const n = auk.reduce((a, b) => a + b.teile.quader.length, 0)
  const nah = { pos: [k0[0] - 620, k0[1] - 520, 330], ziel: [k0[0] + 60, k0[1] + 90, OK] }
  const mann = (nr, x, y, bx, by) => ({ nr, pos: [x, y, OK], blick: [bx, by, OK] })
  return { kapitel: [
    { titel: 'Überblick', dauer: 5, kamera: weit, text: 'Die Bodenplatte ist fertig und sauber gefegt. Jetzt zeichnet ihr an, wo jede Wand steht. Was hier schief ist, bleibt im ganzen Haus schief.',
      personen: [mann(1, h.x0 + 900, h.y0 + 900, h.x0, h.y0), mann(2, h.x0 + 2600, h.y0 + 1500, h.x0, h.y0)] },
    { titel: 'Rechter Winkel der Platte', dauer: 7, kamera: oben, text: `Zuerst beide Diagonalen der Platte messen. Sie müssen gleich lang sein: ${m1(diag)} m. Bis 1 cm Unterschied gleicht ihr beim Anreißen aus. Ist es mehr, ruft den Fachbetrieb.`,
      masse: [{ a: [h.x0, h.y0, z], b: [h.x1, h.y1, z], text: `1. ${m1(diag)} m`, dx: -90, ab: 0.8 }, { a: [h.x1, h.y0, z], b: [h.x0, h.y1, z], text: `2. ${m1(diag)} m`, dx: 90, ab: 3 }] },
    { titel: 'Außenwände anreißen', dauer: 8, kamera: oben, text: `Die Außenseite des Rahmens steht an der Plattenkante. Messt an jeder Ecke ${cm(t)} cm nach innen und spannt dazwischen die Schlagschnur. Diese Linie ist die Innenkante der Schwelle.`,
      schnur: linien.map(([a, b], i) => ({ a: [...a, z], b: [...b, z], breit: 22, ab: 0.8 + i * 1.4, nur: false })),
      masse: [{ a: [h.x0 + 2200, h.y0, z], b: [h.x0 + 2200, h.y0 + t, z], text: `${cm(t)} cm`, dx: 60, dy: 20, ab: 1.4 }] },
    { titel: 'Innenwände anreißen', dauer: 9, kamera: oben, text: 'Für jede Innenwand beide Kanten anreißen. Immer von derselben Plattenkante aus messen, nie von Wand zu Wand, sonst addieren sich Fehler. Alle Maße stehen im Anrissplan.',
      schnur: innen.map(([a, b], i) => ({ a: [...a, z], b: [...b, z], breit: 22, ab: 0.6 + i * (6 / innen.length), nur: false })),
      masse: ix ? [{ a: [ix.x0 + 900, h.y0, z], b: [ix.x0 + 900, ix.y0, z], text: `${cm(ix.y0 - h.y0)} cm`, dx: 56, ab: 1.4 }] : [] },
    ...(tuer ? [{ titel: 'Türen markieren', dauer: 5.5, kamera: { pos: [(tuer[0] + tuer[1]) / 2 - 300, h.y0 - 1500, 2900], ziel: [(tuer[0] + tuer[1]) / 2, h.y0 + 250, 0] }, text: 'Türöffnungen mit einem Kreuz markieren. Dort kommen keine Schwelle, kein Klotz und keine Sperrbahn hin.',
      schnur: [[[tuer[0], h.y0 + 5], [tuer[1], h.y0 + t - 5]], [[tuer[0], h.y0 + t - 5], [tuer[1], h.y0 + 5]]].map(([a, b], i) => ({ a: [...a, z], b: [...b, z], breit: 12, ab: 0.8 + i * 0.6 })),
      masse: [{ a: [tuer[0], h.y0 - 40, z], b: [tuer[1], h.y0 - 40, z], text: `${cm(tuer[1] - tuer[0])} cm frei`, dy: 34, ab: 2 }] }] : []),
    { titel: 'Höhen messen', dauer: 7, kamera: weit, text: 'Rotationslaser in die Mitte stellen. Eine Person hält die Messlatte alle 1 m auf die Risslinien, die andere schreibt die Werte auf den Beton. Der höchste Punkt gibt die Höhe für alle Wände vor.',
      personen: [mann(1, h.x0 + 350, h.y0 + 900, h.x0 + 80, h.y0 + 80), mann(2, h.x0 + 3000, h.y0 + 2100, h.x0 + 700, h.y0 + 500)],
      fahnen: [{ an: [h.x0 + 80, h.y0 + 80, OK], text: 'hier messen, dann alle 1 m', dx: 110, dy: 10, ab: 1 }] },
    { titel: 'Erster Klotz am höchsten Punkt', dauer: 7, kamera: nah, text: `Dort kommt ein Stapel mit genau 12 mm (${e.buchstabe}) hin, mittig unter die spätere Schwelle. An allen anderen Stellen so viele Plättchen stapeln, bis die Oberkante gleich hoch liegt.`,
      bewegungen: [{ b: e, teil: 0, start: 0.6, dauer: 1, von: [0, 0, 220] }],
      masse: [{ a: [h.x0, k0[1] - 80, OK + 2], b: [k0[0] - 35, k0[1] - 80, OK + 2], text: `${cm(k0[0] - 35 - h.x0)} cm`, dy: 40, ab: 2 }, { a: [k0[0] - 45, k0[1] - 45, OK], b: [k0[0] - 45, k0[1] - 45, OK + 12], text: '12 mm', dx: -56, ab: 2.6 }],
      fahnen: [{ an: [k0[0], k0[1], OK + 12], text: 'Klotz 7 × 7 cm', chip: e.buchstabe, dx: 90, dy: -70, ab: 1.6 }] },
    { titel: `Alle ${n} Stapel legen`, dauer: 10, kamera: oben, text: 'Unter jeden Ständer kommt ein Stapel, denn dort steht die Last. Stehen zwei enger als 20 cm, teilen sie sich einen. Die Stellen gibt der Klotzplan vor. Danach mit dem Laser nachmessen: höchstens 1 mm Unterschied.',
      bewegungen: [...e.teile.quader.slice(1).map((_, i) => ({ b: e, teil: i + 1, start: 0.3 + i * 0.15, dauer: 0.5, von: [0, 0, 300] })), ...folge(rest, 1.1, 0.5, 7.8 / rest.length, [0, 0, 300])] },
    { titel: 'Kontrolle', dauer: 5, kamera: weit, text: 'Beide Diagonalen gleich? Alle Linien da, jede Tür markiert? Alle Stapel auf einer Höhe? Fotografiert die Platte, bevor die Sperrbahn die Linien verdeckt.', bewegungen: [] },
  ] }
}

function sperrbahn(step, teile, h, alle, exp) {
  const spb = teile.filter((b) => b.rolle === 'SPB').map((b) => { const q = b.teile.quader[0], o = quaderMitte(q); return { b, q, m: o, laengsX: Math.abs(q[3]) > 0.5 } })
  if (!spb.length || !exp.bauteile.some((b) => b.rolle === 'AUK')) return null
  const sw = schwellen(exp), breit = Math.max(...spb.map((s) => s.b.h)), aw = spb.filter((s) => s.b.h > breit - 1), iw = spb.filter((s) => s.b.h <= breit - 1)
  const e = [...aw].filter((s) => !s.laengsX && s.m[0] < (h.x0 + h.x1) / 2).sort((a, b) => b.b.laenge - a.b.laenge)[0] || aw[0]
  const rest = rundum(aw, h, (s) => s.m, e), L = e.b.laenge, y0 = e.m[1] - L / 2, y1 = e.m[1] + L / 2
  const weit = { pos: [h.x0 - 3600, h.y0 - 6200, 6800], ziel: [(h.x0 + h.x1) / 2 - 500, (h.y0 + h.y1) / 2 - 300, 0] }
  const oben = { pos: [(h.x0 + h.x1) / 2, h.y0 - 4300, 10200], ziel: [(h.x0 + h.x1) / 2, (h.y0 + h.y1) / 2 - 350, 0] }
  const s0 = sw.find((s) => s.art === 'AW' && !s.laengsX && Math.abs(s.x0 - h.x0) < 20), tief = s0 ? s0.x1 - s0.x0 : 160
  const i1 = iw.slice().sort((a, b) => b.b.laenge - a.b.laenge)[0], si = i1 && wandBei(sw, i1.m), ue = si && (i1.b.h - (si.laengsX ? si.y1 - si.y0 : si.x1 - si.x0)) / 2
  const nachbar = iw.slice().sort((a, b) => a.m[0] - b.m[0])
  return { kapitel: [
    { titel: 'Überblick', dauer: 5, kamera: weit, text: `Die Sperrbahn trennt Holz und Beton. Ohne sie zieht die Schwelle Feuchte und fault. Breite ${cm(breit)} cm (${e.b.buchstabe}) für Außenwände, ${i1 ? `${cm(i1.b.h)} cm (${i1.b.buchstabe}) für Innenwände` : ''}.`,
      personen: [{ nr: 1, pos: [h.x0 + 900, y0 + 500, OK], blick: [h.x0, y0 + 500, OK] }, { nr: 2, pos: [h.x0 + 900, y1 - 700, OK], blick: [h.x0, y1 - 700, OK] }] },
    { titel: 'Erste Bahn ausrollen', dauer: 7, kamera: { pos: [h.x0 - 3300, y0 - 1500, 2900], ziel: [h.x0 + 500, y0 + L * 0.42, 0] }, text: `Zu zweit ausrollen und auf ${m1(L)} m schneiden. Sie liegt auf den Klötzen, in einem Stück ohne Stoß.`,
      bewegungen: [{ b: e.b, start: 0.6, dauer: 1.6, von: [0, 0, 350] }],
      masse: [{ a: [h.x0 - 60, y0, 0], b: [h.x0 - 60, y1, 0], text: `${cm(L)} cm`, dx: -60, ab: 2.6 }],
      personen: [{ nr: 1, pos: [h.x0 + 800, y0 + 300, OK], blick: [h.x0, y0 + 300, OK] }, { nr: 2, pos: [h.x0 + 800, y1 - 500, OK], blick: [h.x0, y1 - 500, OK] }] },
    { titel: 'Außen bündig, innen 3 cm Überstand', dauer: 7, kamera: { pos: [h.x0 + 700, y0 + 250, 420], ziel: [h.x0 + 90, y0 + 900, 0] }, text: `Außen schließt die Bahn mit der Plattenkante ab. Innen steht sie ${cm(breit - tief)} cm über die Schwelle hinaus: Daran wird später die Luftdichtung angeschlossen. Nicht abschneiden.`,
      schnur: [{ a: [h.x0 + tief, y0 + 100, 2], b: [h.x0 + tief, y0 + 2600, 2], breit: 5, ab: 0.8 }],
      masse: [{ a: [h.x0, y0 + 900, 2], b: [h.x0 + tief, y0 + 900, 2], text: `${cm(tief)} cm Schwelle`, dy: 46, ab: 1.4 }, { a: [h.x0 + tief, y0 + 780, 2], b: [h.x0 + breit, y0 + 780, 2], text: `${cm(breit - tief)} cm`, dx: 40, dy: 34, ab: 2.4 }] },
    { titel: 'Rest der Außenwände', dauer: 7, kamera: oben, text: `Weitere ${rest.length} Stücke rundum, genauso bündig. An jeder Türmarkierung ist Schluss, dort bleibt der Beton frei.`,
      bewegungen: folge(rest.map((s) => s.b), 0.5, 0.8, 5 / rest.length, [0, 0, 350]) },
    { titel: 'Innenwände', dauer: 9, kamera: oben, text: `${iw.length} schmale Stücke nach Zuschnittliste, mittig auf die Risslinien. Der Überstand ist auf beiden Seiten gleich${ue ? `: ${cm(ue)} cm` : ''}.`,
      bewegungen: folge(nachbar.map((s) => s.b), 0.4, 0.7, 7 / nachbar.length, [0, 0, 350]) },
    { titel: 'Kontrolle', dauer: 5, kamera: weit, text: 'Liegt unter jeder Wand eine Bahn? Sind alle Türen frei? Keine Falten und keine Risse? Dann könnt ihr mit der ersten Wand anfangen.', bewegungen: [] },
  ] }
}

function zuganker(step, teile, h, alle, exp) {
  const z = teile.filter((b) => b.rolle === 'ZAN' && b.teile.quader.length > 1).map((b) => { const m = quaderMitte(b.teile.quader[0]), f = b.teile.zyl.reduce((a, q) => (q[6] > a[6] ? q : a)); return { b, m, f } })
  if (!z.length) return null
  const mx = (h.x0 + h.x1) / 2, my = (h.y0 + h.y1) / 2
  // Beispiel: mitten an der Westwand am Elementstoß, dort sitzen zwei nebeneinander
  const west = z.filter((q) => q.m[0] < h.x0 + 400 && q.m[1] > h.y0 + 700 && q.m[1] < h.y1 - 700)
  const e = west[0] || z[0], v = e.f.slice(0, 2).map((c, i) => c - e.m[i]), l = Math.hypot(...v), n = v.map((c) => c / l), q = [-n[1], n[0]]
  const P = (a, s, zz) => [e.m[0] + n[0] * a + q[0] * s, e.m[1] + n[1] * a + q[1] * s, zz] // a = ins Haus, s = seitlich
  const bsNr = e.b.teile.zyl.indexOf(e.f), nag = e.b.teile.zyl.map((_, i) => i).filter((i) => i !== bsNr).sort((a, b) => e.b.teile.zyl[b][2] - e.b.teile.zyl[a][2])
  const rest = rundum(z, h, (k) => k.m, e).map((k) => k.b), nah = { pos: P(900, 520, 620), ziel: P(20, 0, 170) }
  const rand = Math.min(e.f[0] - h.x0, h.x1 - e.f[0], e.f[1] - h.y0, h.y1 - e.f[1]), top = Math.max(...e.b.teile.quader.map((k) => k[2] + (Math.abs(k[11]) > 0.5 ? k[14] : 0)))
  const weit = { pos: [mx - 1500, h.y0 - 7600, 7600], ziel: [mx, my - 200, 500] }
  const folgeZ = [e, ...rundum(z, h, (k) => k.m, e)], paar = (k) => folgeZ.findIndex((q) => q !== k && Math.hypot(q.m[0] - k.m[0], q.m[1] - k.m[1]) < 300)
  // zwei Anker nebeneinander am Elementstoß: ein Schild mit beiden Nummern, sonst verdeckt eins das andere
  const nummern = folgeZ.map((k, i) => ({ an: [k.m[0], k.m[1], 200], text: paar(k) < 0 ? String(i + 1) : `${Math.min(i, paar(k)) + 1} + ${Math.max(i, paar(k)) + 1}`, dx: 0, dy: 0, ab: 0.6 + i * 0.12, weg: paar(k) >= 0 && paar(k) < i })).filter((f) => !f.weg)
  return { kapitel: [
    { titel: 'Überblick', dauer: 5.5, kamera: weit, text: `Alle Wände stehen. Stützen und Diagonalen sind noch dran, hier aber ausgeblendet. Bei Sturm will der Wind das Haus anheben. Dagegen kommen innen ${z.length} Zuganker (${e.b.buchstabe}) an die Enden der Außenwand-Stücke.`,
      fahnen: nummern },
    { titel: 'Winkel anstellen', dauer: 6, kamera: nah, text: 'Der lange Schenkel liegt flach am Endständer, der kurze steht auf dem Beton. Zwischen Blech und Holz darf kein Spalt sein.',
      bewegungen: [{ b: e.b, teil: 'blech', start: 0.6, dauer: 1.2, von: [n[0] * 260, n[1] * 260, 60] }],
      masse: [{ a: P(4, 70, OK), b: P(4, 70, top), text: `${cm(top - OK)} cm`, dx: 46, ab: 2.2 }],
      fahnen: [{ an: P(2, 0, 300), text: 'am Endständer', chip: e.b.buchstabe, dx: -110, dy: -40, ab: 2 }] },
    { titel: 'Betonschraube setzen', dauer: 6.5, kamera: { pos: P(620, 420, 330), ziel: P(50, 0, 0) }, text: `Durch das Loch im Fuß bohren, 11 cm tief plus 1 cm Reserve. Bohrmehl ausblasen, sonst hält die Schraube nicht. Dann die Betonschraube W-BS 14 eindrehen, bis der Kopf aufliegt.`,
      bewegungen: [{ b: e.b, teil: bsNr, start: 1.4, dauer: 1.6 }],
      masse: [{ a: [...P(0, 0, 0).slice(0, 2).map((c, i) => (Math.abs(n[i]) > 0.5 ? (n[i] > 0 ? [h.x0, h.y0][i] : [h.x1, h.y1][i]) : e.f[i])), OK + 6], b: [e.f[0], e.f[1], OK + 6], text: `${cm(rand)} cm zum Plattenrand`, dx: 0, dy: 60, ab: 3.4 }] },
    { titel: `${nag.length} Ankernägel einschlagen`, dauer: 6.5, kamera: nah, text: `${nag.length} Ankernägel 4 × 60 von oben nach unten in den Ständer. Nur diese Nägel nehmen, glatte Nägel ziehen sich heraus.`,
      bewegungen: nag.map((i, k) => ({ b: e.b, teil: i, start: 0.5 + k * 0.6, dauer: 0.45 })) },
    { titel: `Die übrigen ${rest.length} genauso`, dauer: 8, kamera: weit, text: 'Rundum an jedes Wandende. In den vier Hausecken sitzt nur ein Anker, er hält beide Wände. An den schmalen Stücken neben Türen fehlt er mit Absicht.',
      fahnen: nummern.map((f, i) => ({ ...f, ab: 0.4 + i * (6.6 / nummern.length) })),
      bewegungen: folge(rest, 0.4, 0.6, 6.6 / rest.length, [0, 0, 400]) },
    { titel: 'Kontrolle', dauer: 5, kamera: nah, text: `An jedem Anker: Blech liegt an, ${nag.length} Nägel sitzen, die Betonschraube ist fest. Dreht eine Schraube durch, ein neues Loch mindestens 10 cm daneben bohren.`, bewegungen: [] },
  ] }
}

function windrispe(step, teile, h, alle, exp) {
  const sw = schwellen(exp), bd = teile.filter((b) => b.rolle === 'WRW').map((b) => { const m = quaderMitte(b.teile.quader[0]); return { b, m, w: wandBei(sw, m).modul } })
  if (!bd.length) return null
  const west = bd.filter((q) => q.m[0] < h.x0 + 50).sort((a, b) => a.m[1] - b.m[1]), e = west[0] || bd[0], f = bd.find((q) => q !== e && q.w === e.w)
  if (!f) return null
  const zy = e.b.teile.zyl, unten = zy.map((_, i) => i).filter((i) => zy[i][2] < 260), ob = zy.map((_, i) => i).filter((i) => zy[i][2] > 2560), mit = zy.map((_, i) => i).filter((i) => !unten.includes(i) && !ob.includes(i))
  const mittel = (l) => [0, 1, 2].map((k) => l.reduce((a, i) => a + zy[i][k], 0) / l.length), U = mittel(unten), O = mittel(ob)
  const n = [Math.sign(zy[0][0] - zy[0][3]) * (Math.abs(zy[0][0] - zy[0][3]) > 1 ? 1 : 0), Math.sign(zy[0][1] - zy[0][4]) * (Math.abs(zy[0][1] - zy[0][4]) > 1 ? 1 : 0)] // nach außen
  const vor = (p, a, s = 0, dz = 0) => [p[0] + n[0] * a - n[1] * s, p[1] + n[1] * a + n[0] * s, p[2] + dz]
  const wand = { pos: vor(e.m, 4700, 1500, 500), ziel: [e.m[0], e.m[1], 1250] }, rest = rundum(bd.filter((q) => q !== f), h, (q) => q.m, e).map((q) => q.b)
  const ohne = [...new Set(sw.filter((s) => s.art === 'AW').map((s) => s.modul))].filter((m) => !bd.some((q) => q.w === m))
  const mx = (h.x0 + h.x1) / 2, my = (h.y0 + h.y1) / 2, weit = { pos: [h.x0 - 5200, h.y0 - 7200, 5200], ziel: [mx - 700, my, 900] }
  const quer = Math.hypot(O[0] - U[0], O[1] - U[1])
  return { kapitel: [
    { titel: 'Überblick', dauer: 5, kamera: weit, text: `Die Rahmen können sich noch zum schiefen Viereck verschieben. Bis innen die OSB-Platten sitzen, hält sie außen ein Kreuz aus Stahlband (${e.b.buchstabe}).` },
    { titel: 'Unten annageln', dauer: 7, kamera: { pos: vor(U, 1100, 420, 380), ziel: vor(U, 0, 0, 120) }, text: `Band flach auf die Schwelle und den Fuß des Ständers legen, mit ${unten.length} Kammnägeln 4 × 40 festnageln.`,
      bewegungen: [{ b: e.b, teil: 'blech', start: 0.4, dauer: 1.2, von: [n[0] * 300, n[1] * 300, 0] }, ...unten.map((i, k) => ({ b: e.b, teil: i, start: 2 + k * 0.5, dauer: 0.4 }))],
      fahnen: [{ an: vor(U, 3), text: `${unten.length} Kammnägel`, dx: 110, dy: -50, ab: 4.8 }] },
    { titel: 'Straff ziehen, oben annageln', dauer: 7, kamera: wand, text: `Band schräg zum Rähm führen und mit dem Bandspanner straff ziehen. Es darf nicht durchhängen, die Wand aber auch nicht aus dem Lot ziehen. Oben ${ob.length} Kammnägel.`,
      bewegungen: ob.map((i, k) => ({ b: e.b, teil: i, start: 2.4 + k * 0.5, dauer: 0.4 })),
      masse: [{ a: vor([U[0], U[1], 0], 20, 0, -30), b: vor([O[0], O[1], 0], 20, 0, -30), text: `${cm(quer)} cm`, dy: 40, ab: 1 }],
      personen: [{ nr: 1, pos: [...vor(O, 500, 500).slice(0, 2), GEL + 900], blick: O }], leitern: [{ a: [...vor(O, 620, 500).slice(0, 2), GEL], b: [...vor(O, 60, 500).slice(0, 2), 2300], quer: [-n[1], n[0], 0] }] },
    { titel: 'An jedem Ständer 2 Nägel', dauer: 5, kamera: wand, text: `Wo das Band einen Ständer kreuzt, 2 Kammnägel nebeneinander. Hier sind es ${mit.length / 2} Ständer.`,
      bewegungen: mit.map((i, k) => ({ b: e.b, teil: i, start: 0.5 + k * (3.4 / Math.max(1, mit.length)), dauer: 0.4 })) },
    { titel: 'Zweites Band gegenläufig', dauer: 5, kamera: wand, text: 'Das zweite Band kommt genauso in die andere Richtung. Ein Band wirkt nur auf Zug, darum braucht ihr immer beide.',
      bewegungen: [{ b: f.b, start: 0.8, dauer: 1.4, von: [n[0] * 350, n[1] * 350, 0] }] },
    { titel: 'Alle anderen Außenwände', dauer: 8, kamera: weit, text: `Noch ${rest.length} Bänder rundum.${ohne.length ? ` ${ohne.join(', ')} haben wegen der Fenster und Türen kein freies Feld. Dort halten Montagediagonale und Nachbarwände.` : ''}`,
      bewegungen: folge(rest, 0.4, 0.8, 6.4 / rest.length, [0, 0, 500]) },
    { titel: 'Kontrolle', dauer: 5, kamera: wand, text: 'Jedes Band ist straff, jeder Kreuzungspunkt hat 2 Nägel. Prüft danach das Lot der Wand noch einmal mit der 2-m-Wasserwaage.', bewegungen: [] },
  ] }
}

function lochblech(step, teile, h, alle, exp) {
  const lb = teile.filter((b) => b.rolle === 'LBS').map((b) => ({ b, m: quaderMitte(b.teile.quader[0]) }))
  if (!lb.length) return null
  const sw = schwellen(exp), e = lb.filter((q) => q.m[0] < h.x0 + 400).sort((a, b) => a.m[1] - b.m[1])[0] || lb[0], zy = e.b.teile.zyl
  const n = [zy[0][0] - zy[0][3], zy[0][1] - zy[0][4]].map((v) => (Math.abs(v) > 1 ? Math.sign(v) : 0)), q = [-n[1], n[0]]
  const P = (a, s, dz) => [e.m[0] + n[0] * a + q[0] * s, e.m[1] + n[1] * a + q[1] * s, e.m[2] + dz]
  const seit = (i) => (zy[i][0] - e.m[0]) * q[0] + (zy[i][1] - e.m[1]) * q[1], nr = zy.map((_, i) => i).sort((a, b) => Math.abs(seit(a)) - Math.abs(seit(b)))
  const li = nr.filter((i) => seit(i) < 0), re = nr.filter((i) => seit(i) >= 0), nah = { pos: P(760, 260, 160), ziel: P(0, 0, -20) }
  const folgeL = [e, ...rundum(lb, h, (k) => k.m, e)], rest = folgeL.slice(1).map((k) => k.b), nummern = folgeL.map((k, i) => ({ an: k.m, text: String(i + 1), dx: 0, dy: 0, ab: 0.6 + i * 0.2 })), mx = (h.x0 + h.x1) / 2, my = (h.y0 + h.y1) / 2
  const weit = { pos: [mx - 1500, h.y0 - 7000, 6600], ziel: [mx, my, 1700] }, w1 = wandBei(sw, P(-60, -250, 0)), w2 = wandBei(sw, P(-60, 250, 0))
  return { kapitel: [
    { titel: 'Überblick', dauer: 5, kamera: weit, text: `Jede Hausseite besteht aus mehreren Elementen. ${lb.length} Lochbleche (${e.b.buchstabe}) verbinden oben ihre Rähme, damit die ganze Seite als ein langer Balken wirkt.`,
      fahnen: nummern },
    { titel: 'Blech über den Stoß', dauer: 6, kamera: nah, text: `Von innen an die Rähme halten, die Mitte genau auf den Stoß${w1 && w2 && w1.modul !== w2.modul ? ` von ${w1.modul} und ${w2.modul}` : ''}, 1 cm unter der Oberkante.`,
      bewegungen: [{ b: e.b, teil: 'blech', start: 0.6, dauer: 1.2, von: [n[0] * 260, n[1] * 260, 0] }],
      masse: [{ a: P(3, 0, -45), b: P(3, 200, -45), text: '20 cm', dy: 36, ab: 2.2 }, { a: P(3, -200, -45), b: P(3, 0, -45), text: '20 cm', dy: 36, ab: 2.2 }] },
    { titel: `Je Seite ${li.length} Kammnägel`, dauer: 8, kamera: nah, text: `Erst eine Seite fertig nageln, dann die andere: je ${li.length} Kammnägel 4 × 40 in zwei Reihen. Der erste sitzt 4 cm neben dem Stoß, sonst reißt das Holz am Ende aus.`,
      bewegungen: [...li, ...re].map((i, k) => ({ b: e.b, teil: i, start: 0.4 + k * 0.42, dauer: 0.35 })) },
    { titel: `Die übrigen ${rest.length} Stöße`, dauer: 6, kamera: weit, text: 'An jedem Elementstoß der Außenwände genauso. An den Hausecken braucht ihr keins, dort sind die Wände schon verschraubt.',
      fahnen: nummern.slice(1).map((f, i) => ({ ...f, ab: 0.7 + i * (4.6 / rest.length) })),
      bewegungen: folge(rest, 0.4, 0.7, 4.6 / rest.length, [0, 0, 400]) },
    { titel: 'Kontrolle', dauer: 5.5, kamera: weit, text: 'Geht einmal rundum: Jede Wand im Lot, jede Montagediagonale fest, jede Stütze noch da? Erst danach kommt der Mörtel unter die Schwellen.', bewegungen: [] },
  ] }
}

function quellmoertel(step, teile, h, alle, exp) {
  const qm = teile.filter((b) => b.rolle === 'QMB')
  if (!qm.length) return null
  const sw = schwellen(exp), mit = qm.map((b) => ({ b, m: quaderMitte(b.teile.quader[0]) })), e = mit.filter((q) => q.m[0] < h.x0 + 200).sort((a, b) => a.m[1] - b.m[1])[1] || mit[0]
  const gross = e.b.teile.quader.map((q, i) => [Math.max(q[12], q[13]) * Math.min(q[12], q[13]), i]).filter((q) => q[0] > 40000).map((q) => q[1]).slice(0, 2)
  const m0 = quaderMitte(e.b.teile.quader[gross[0] ?? 0]), s0 = wandBei(sw, m0), tief = s0.x1 - s0.x0, restNr = e.b.teile.quader.map((_, i) => i).filter((i) => !gross.includes(i))
  const rest = rundum(mit, h, (q) => q.m, e).map((q) => q.b), aussen = { pos: [h.x0 - 1050, m0[1] - 560, 330], ziel: [h.x0 + 40, m0[1] + 60, 10] }, spalt = { pos: [h.x0 - 430, m0[1] - 260, 60], ziel: [h.x0, m0[1] - 80, 0] }
  const mx = (h.x0 + h.x1) / 2, my = (h.y0 + h.y1) / 2, weit = { pos: [h.x0 - 5200, h.y0 - 7200, 5200], ziel: [mx - 700, my, 700] }
  return { kapitel: [
    { titel: 'Überblick', dauer: 5, kamera: weit, text: 'Alle Wände stehen im Lot und sind verschraubt. Noch ruhen sie nur auf den kleinen Klötzen. Bevor Decke und Dach Last bringen, füllt ihr den Spalt darunter.' },
    { titel: 'Der Spalt', dauer: 5.5, kamera: spalt, text: `Zwischen Beton und Sperrbahn sind 12 mm Luft. Fegt den Spalt aus und macht den Beton nass. Pfützen vorher auswischen. So zieht er dem Mörtel nicht das Wasser weg.`,
      masse: [{ a: [h.x0 - 4, m0[1] - 120, OK], b: [h.x0 - 4, m0[1] - 120, OK + 12], text: '12 mm', dx: -60, ab: 1 }],
      fahnen: [{ an: [h.x0, m0[1] - 60, 30], text: 'untere Schwelle', dx: 100, dy: -90, ab: 1 }] },
    { titel: 'Mörtel einstopfen', dauer: 8, kamera: { pos: [h.x0 - 700, m0[1] - 420, 150], ziel: [h.x0, m0[1], 0] }, text: `Quellmörtel (${e.b.buchstabe}) erdfeucht anmischen. Innen hält eine Person ein Brett davor, außen stopft die andere mit einer 12-mm-Leiste, bis der ganze Spalt ${cm(tief)} cm tief voll ist.`,
      bewegungen: [...gross.map((i, k) => ({ b: e.b, teil: i, start: 1 + k * 2.4, dauer: 2, von: [-320, 0, 0] })), ...restNr.map((i, k) => ({ b: e.b, teil: i, start: 5.8 + k * (1.2 / Math.max(1, restNr.length)), dauer: 0.5, von: [-200, 0, 0] }))],
      personen: [{ nr: 2, pos: [h.x0 + 700, m0[1] + 500, OK], blick: [h.x0, m0[1] + 500, OK] }] },
    { titel: 'Rundum und innen', dauer: 9, kamera: weit, text: 'Ein Wandstück nach dem anderen, ohne lange Pause. Innenwände stopft ihr von beiden Seiten zur Mitte. Die Klötze bleiben drin.',
      bewegungen: folge(rest, 0.4, 0.7, 7.4 / rest.length, [0, 0, 260]) },
    { titel: 'Abziehen und warten', dauer: 5.5, kamera: aussen, text: 'Überstand mit der Kelle bündig abziehen. 24 Stunden nicht belasten: keine Deckenbalken, kein Rütteln an den Wänden. Danach die Richtstützen abbauen, damit das Gerüst Platz hat. Die Montagediagonalen bleiben bis zur OSB.', bewegungen: [] },
  ] }
}

export const DREHBUCH_BODEN = { 'BO.02': anreissen, 'BO.03': sperrbahn, 'WR.01': zuganker, 'WR.02': windrispe, 'WR.03': lochblech, 'WR.04': quellmoertel }
