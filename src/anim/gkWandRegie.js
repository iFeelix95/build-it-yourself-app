/**
 * Drehbuch Gipskarton an den Außenwänden, Raum für Raum (GA.xx, hsb_gipskarton_raum.py): Platten mit Fenster-, Tür- und Dosenlöchern,
 * Laibungen, flache Dosen. Alles aus den Bauteilen, Revit-mm; das Drehbuch entsteht aus Reihenfolge und Form der Platten.
 */
import { cm } from './stepPlan.js'
import { cm2, raender } from './regieHilfe.js'
import { ROH } from './deckeRegie.js'
import { formVon } from './gkRaumRegie.js'
import { ZAHL, reihung } from './gkRegie.js'
import { strich } from './trinkwasserRegie.js'

const mitteVon = (q) => (q[0] + q[1]) / 2, gross = (t) => String(t).replace(/^./, (c) => c.toUpperCase()), zahl = (n) => ZAHL[n] || String(n)
const plus = (a, b, f = 1) => a.map((v, i) => v + b[i] * f), skalar = (a, b) => a.reduce((s, v, i) => s + v * b[i], 0)
const huelle = (b) => { const h = raender(b); return [0, 1, 2].map((i) => [Math.min(...h.map((c) => c[i][0])), Math.max(...h.map((c) => c[i][1]))]) }

const VOR = 560 // Platte steht beim Zuschneiden auf dem Boden vor der Wand
export const RAUM = { 'GA.01': 'Schlafzimmer 1', 'GA.02': 'Schlafzimmer 2', 'GA.03': 'Flur', 'GA.04': 'Bad', 'GA.05': 'Wohnen und Küche', 'GA.06': 'Windfang', 'GA.07': 'Technikraum' }
const IN = { Flur: 'im Flur', Bad: 'im Bad', 'Wohnen und Küche': 'in Wohnraum und Küche', Windfang: 'im Windfang', Technikraum: 'im Technikraum' }
const HIMMEL = (n) => (n[0] > 0.5 ? 'West' : n[0] < -0.5 ? 'Ost' : n[1] > 0.5 ? 'Süd' : 'Nord')
const FERTIG = 175 // Oberkante fertiger Boden

/** Wandseiten eines Raums in der Reihenfolge der Arbeit; u von innen gesehen nach rechts ab der linken Plattenkante, t vor den Latten, z = Höhe */
export function raumWaende(step, exp) {
  const im = (r) => exp.bauteile.filter((b) => b.rolle === r && b.schritt === step.id).sort((a, b) => a.reihenfolge - b.reihenfolge), gap = im('GAP'), gas = im('GAS')
  if (!gap.length || !RAUM[step.id]) return null
  const seiten = [], latten = exp.bauteile.filter((b) => b.rolle === 'ILA').concat(im('GAH')).map((b) => ({ b, h: huelle(b) }))
  gap.forEach((b, i) => {
    const o = b.familie.orte[0], n = o.slice(10, 13); let s = seiten.find((q) => skalar(q.n, n) > 0.9)
    if (!s) seiten.push((s = { n, d: o.slice(4, 7), name: HIMMEL(n), platten: [] }))
    s.platten.push({ b, nr: i + 1, o: o.slice(1, 4), s: gas[i] })
  })
  for (const s of seiten) {
    const { d, n } = s, o = s.platten.map((q) => q.o).sort((p, q) => skalar(p, d) - skalar(q, d))[0]
    s.P = (u, t, z) => [0, 1].map((i) => o[i] + d[i] * u + n[i] * t).concat(z)
    s.T = (p) => { const v = [p[0] - o[0], p[1] - o[1], 0]; return [skalar(v, d), skalar(v, n), p[2]] }
    s.raus = (t, z = 0, quer = 0) => [n[0] * t + d[0] * quer, n[1] * t + d[1] * quer, z]
    s.lage = (b) => { const h = huelle(b), p = [0, 1].map((i) => s.T(h.map((q) => q[i]))); return { u0: Math.min(p[0][0], p[1][0]), u1: Math.max(p[0][0], p[1][0]), t0: Math.min(p[0][1], p[1][1]), t1: Math.max(p[0][1], p[1][1]), z0: h[2][0], z1: h[2][1] } }
    for (const q of s.platten) {
      const [u] = s.T(q.o), form = formVon(q.b, exp), z0 = q.o[2], koepfe = q.s.familie.orte.map((p, i) => ({ n: i, p: s.T(p.slice(1, 4)) }))
      Object.assign(q, { u0: u, u1: u + q.b.h, br: q.b.h, u: u + q.b.h / 2, z0, z1: z0 + q.b.laenge, ...form, reihen: [...new Set(koepfe.map((k) => Math.round(k.p[0])))].sort((a, b) => a - b).map((v) => koepfe.filter((k) => Math.abs(k.p[0] - v) < 2).sort((a, b) => a.p[2] - b.p[2])) })
      q.aus = form.schnitte.map(([x0, y0, x1, y1]) => ({ u0: u + x0, u1: u + x1, z0: z0 + y0, z1: z0 + y1, links: x0 < 3, rechts: x1 > q.br - 3 }))
      q.fenster = form.schnitte.find(([x0, y0, x1, y1]) => x0 > 3 && x1 < q.br - 3 && y0 > 3 && y1 < q.b.laenge - 3) || null
      // Löcher nach Plätzen: gleiche Höhe, 71 mm Abstand
      q.gruppen = []
      for (const [x, y, dm] of form.loecher.slice().sort((a, b) => a[0] - b[0])) { const g = q.gruppen.find((c) => c.dm === dm && Math.abs(c.z - z0 - y) < 3 && u + x - c.us[c.us.length - 1] < 200); if (g) g.us.push(u + x); else q.gruppen.push({ us: [u + x], z: z0 + y, dm }) }
      q.gruppen.sort((a, b) => b.dm - a.dm || a.z - b.z)
      q.stueck = q.b.laenge < 2590
    }
    s.lang = Math.max(...s.platten.map((q) => q.u1)); s.z0 = Math.min(...s.platten.map((q) => q.z0)); s.z1 = Math.max(...s.platten.map((q) => q.z1))
    s.latten = latten.map((q) => ({ b: q.b, ...s.lage(q.b) })).filter((q) => Math.abs(q.t1) < 3 && q.u1 > 5 && q.u0 < s.lang - 5).map((q) => ({ ...q, u: mitteVon([q.u0, q.u1]), seite: q.z0 > 200 && q.z1 - q.z0 > 1000 })).sort((a, b) => a.u - b.u)
    s.hoelzer = s.latten.filter((q) => q.b.rolle === 'GAH').map((q) => ({ ...q, steht: q.z1 - q.z0 > q.u1 - q.u0, s: im('GAV').find((e) => { const h = huelle(e), v = s.T(h.map((c) => mitteVon(c))); return v[0] > q.u0 && v[0] < q.u1 && v[2] > q.z0 && v[2] < q.z1 && Math.abs(v[1]) < 120 }) }))
    s.dosen = im('GAD').map((b) => ({ b, m: s.T(b.familie.orte[0].slice(1, 4)) })).filter((q) => Math.abs(q.m[1] - 12.5) < 3)
    // Öffnungen mit Laibung: der obere Streifen liegt unter dem Sturz, die seitlichen stehen auf der Brüstung oder über den Klötzen
    const gal = im('GAL').map((b, i) => ({ b, ...s.lage(b), n: b.familie.orte[0].slice(10, 13), s: im('GAT')[i] })).filter((q) => Math.abs(q.t1 - 12.5) < 3)
    s.laibung = gal.filter((q) => q.n[2] < -0.5).map((o) => {
      const sn = gal.filter((q) => Math.abs(q.n[2]) < 0.5 && q.u0 > o.u0 - 5 && q.u1 < o.u1 + 5).sort((a, b) => a.u0 - b.u0), z0 = sn[0].z0 - 5, tuer = z0 < 150
      const f = { u0: o.u0 - 2, u1: o.u1 + 2, z0: tuer ? s.z0 : z0, z1: o.z1, tuer, flach: o.t1 - o.t0 < 60 }
      return { f: { ...f, name: f.flach ? 'Schiebetür' : tuer ? 'Haustür' : 'Fenster', am: f.flach ? 'an der Schiebetür' : tuer ? 'an der Haustür' : 'am Fenster' }, oben: { ...o, oben: true }, seiten: sn, teile: [{ ...o, oben: true }, ...sn] }
    }).sort((a, b) => a.f.u0 - b.f.u0)
    s.fenster = s.laibung.map((l) => l.f)
    for (const q of s.platten) for (const c of q.aus) c.f = s.fenster.find((f) => c.u0 > f.u0 - 5 && c.u1 < f.u1 + 5 && c.z1 < f.z1 + 5) || null
    // Platz für die Nummer: nicht im Ausschnitt
    for (const q of s.platten) { const f = q.aus.find((c) => c.f), z = q.stueck ? mitteVon([q.z0, q.z1]) : q.fenster ? 700 : 1500; q.punkt = [f && !q.fenster && f.z0 < 1500 && f.z1 > 1500 ? (f.links ? mitteVon([f.u1, q.u1]) : mitteVon([q.u0, f.u0])) : q.u, z] }
  }
  const wand = [...new Set(seiten.flatMap((s) => s.latten.filter((q) => q.b.modul !== 'GA').map((q) => q.b.modul)))]
  return { name: RAUM[step.id], in: IN[RAUM[step.id]] || `in ${RAUM[step.id]}`, wand: step.id === 'GA.01' ? ['W9', 'W10', 'W11', 'W12'] : wand, seiten, D: 12.5, platten: seiten.flatMap((s) => s.platten.map((q) => ({ ...q, s2: s }))) }
}

/** Kamera auf ein Stück Wand; am Handy hochkant weiter weg, damit dieselbe Breite ins Bild passt */
export function sicht(s, u0, u1, z0 = ROH, z1 = 2700, { quer = 0, rand = 650 } = {}) {
  const w = u1 - u0, h = z1 - z0, u = (u0 + u1) / 2, z = (z0 + z1) / 2, an = (d) => ({ pos: s.P(Math.min(Math.max(u + quer * d * 0.13, Math.min(u, 350)), Math.max(u, s.lang - 350)), d, z + d * 0.1), ziel: s.P(u, 0, z - 30) })
  const nah = Math.max(h * 1.2, w * 0.74) + rand, hoch = Math.max(h * 1.2, w * 1.75) + rand
  return { ...an(nah), ...(hoch > nah * 1.05 ? { hochkant: an(hoch) } : {}) }
}

export function gkRaum(step, exp) {
  const g = raumWaende(step, exp)
  if (!g) return null
  const [A, B] = g.seiten, D = g.D, W = g.wand, n = A.platten[0].b.buchstabe, ns = A.platten[0].s.buchstabe, uk = A.z0, gruen = /^GKBI/.test(A.platten[0].b.material)
  const alt = exp.bauteile.filter((b) => /^(DKP|ILA|ILB|ELK|ELH|GKP)$/.test(b.rolle)), kap = []
  const eckeR = B && Math.abs(skalar(B.P(0, 0, 0), A.d) - skalar(A.P(A.lang, 0, 0), A.d)) < 200 // liegt die Hausecke an Wand A rechts?
  const ecke = eckeR ? A.lang : 0, r = eckeR ? -1 : 1 // r = Richtung von der Ecke in den Raum
  const m = A.P(ecke, 0, 0), eck = (d, t, z, zz) => ({ pos: plus(plus(m, A.n, d), B.n, d).slice(0, 2).concat(z), ziel: plus(plus(m, A.n, t), B.n, t).slice(0, 2).concat(zz) })
  // Großer Raum: Kamera bleibt drinnen, sonst stehen Innenwände davor
  const innen = B && Math.max(A.lang, B.lang) > 5500, an = (a, b, z) => plus(plus(m, A.n, a), B.n, b).slice(0, 2).concat(z)
  const raum = innen ? { pos: an(B.lang - 700, A.lang - 900, 2250), ziel: an(B.lang * 0.3, 300, 1150), hochkant: { pos: an(B.lang - 2100, A.lang - 500, 2350), ziel: an(B.lang * 0.3, 300, 1150) } } : B ? { ...eck(4300, 900, 2050, 1150), hochkant: eck(5600, 950, 2150, 1200) } : sicht(A, 0, A.lang, ROH, 2700, { quer: 1 })
  const mann = (s, nr, u, t, bu) => ({ nr, pos: s.P(u, t, ROH), blick: s.P(bu, 0, ROH) }), rein = (s) => s.raus(65)
  const rest = (q, ohne = []) => q.reihen.map((l) => l.map((k) => k.n).filter((i) => !ohne.includes(i))).filter((l) => l.length)
  const schrauben = (s, q, start, dauer) => rest(q).map((l, i, a) => ({ b: q.s, teil: l, start: start + (i * dauer) / a.length, dauer: Math.min(0.5, dauer / a.length), von: rein(s) }))
  const kloetze = (s, q) => [q.u0 + Math.min(220, q.br / 4), q.u1 - Math.min(220, q.br / 4)].map((u) => ({ a: s.P(u, -30, (uk + ROH) / 2), b: s.P(u, 60, (uk + ROH) / 2), breit: 90, holz: uk - ROH }))
  const schritt = (o) => kap.push({ schnitt: W, farbig: alt, ...o })
  const kg = Math.round(1.25 * 2.6 * (gruen ? 9.8 : 8.5)), anzahl = g.platten.reduce((t, q) => t + q.s.familie.orte.length, 0) + g.seiten.flatMap((s) => s.laibung.flatMap((l) => l.teile)).reduce((t, q) => t + q.s.familie.orte.length, 0)
  const maxi = Math.max(...g.platten.flatMap((q) => q.reihen.flatMap((l) => l.slice(1).map((k, i) => k.p[2] - l[i].p[2]).filter((v) => v < 300))))
  const alleF = g.seiten.flatMap((s) => s.fenster), kabel = g.platten.some((q) => q.gruppen.some((c) => c.dm > 60))
  const zahlen = g.seiten.flatMap((s) => s.platten.filter((q) => q.br > 60).map((q) => ({ an: s.P(q.punkt[0], D, q.punkt[1]), text: String(q.nr), dx: 0, dy: 0, q })))
  const wandwort = g.seiten.length === 1 ? 'Eine Außenwand' : 'Zwei Außenwände', streifen = alleF.length ? `, dazu je drei Streifen ${reihung([...new Set(alleF.map((f) => f.am))])}` : ''
  schritt({
    titel: 'Überblick', dauer: 8, kamera: raum,
    text: `${wandwort} ${g.in}: ${zahl(g.platten.length)} ${g.platten.length === 1 ? 'Platte' : g.platten.some((q) => q.stueck) ? 'Platten und Stücke' : 'Platten'} (${n}), ${g.platten.length === 1 ? '' : 'alle '}stehend${alleF.length === 1 ? `, dazu drei Streifen ${alleF[0].am}` : streifen}. ${gruen ? 'Hier nur die grünen, feuchtfesten Platten nehmen. ' : ''}Decke und Innenwände sind schon zu. Fangt erst an, wenn die Kabel freigegeben und fotografiert sind. Eine ganze Platte wiegt ${kg} kg, tragt sie hochkant zu zweit.`,
    fahnen: zahlen.filter(({ q }) => !q.stueck).map(({ q, ...z }, i) => ({ ...z, an: plus(z.an, [0, 0, q.fenster || g.platten.length > 8 ? 0 : i % 2 ? 350 : -250]), text: g.platten.length > 8 ? String(q.nr) : `${q.nr}: ${cm2(q.br)}`, ab: 0.8 + i * 0.3 })),
  })
  schritt({
    titel: 'Lattenmitten oben und unten anzeichnen', dauer: 8, kamera: raum,
    text: 'Die Mitte jeder Latte unten auf dem Beton und oben an der Decke markieren. Neben den Latten laufen Kabel: Eine Schraube daneben hält nicht und kann ein Kabel treffen.',
    schnur: g.seiten.flatMap((s) => { const l = s.latten.filter((q) => q.z1 - q.z0 > 2000 && q.b.rolle === 'ILA'), takt = Math.min(0.3, 4 / l.length); return l.flatMap((q, i) => [strich(s.P(q.u, 4, ROH + 2), s.P(q.u, 130, ROH + 2), 0.8 + i * takt, 16), strich(s.P(q.u, 4, s.z1 - 4), s.P(q.u, 130, s.z1 - 4), 0.8 + i * takt, 16), strich(s.P(q.u, 2, ROH + 100), s.P(q.u, 2, s.z1), 0.8 + i * takt, 9)]) }),
  })
  for (const s of g.seiten) hoelzer(s)

  /** Latten, die erst jetzt Platz haben (Raumecke) oder nur der Laibung dienen (Querstücke) */
  function hoelzer(s) {
    const steht = s.hoelzer.find((q) => q.steht), quer = s.hoelzer.filter((q) => !q.steht), rein100 = s.raus(130)
    if (steht) {
      const f = s.fenster.reduce((a, c) => (Math.abs(c.u0 - steht.u) < Math.abs(a.u0 - steht.u) ? c : a)), z = mitteVon([f.z0, f.z1])
      schritt({
        titel: 'Schmale Latte in die Ecke am Fenster', dauer: 9, kamera: { pos: s.P(steht.u + 900, 1300, z + 250), ziel: s.P(steht.u + 60, 0, z) },
        text: `Zwischen Fenster und Innenwand sind nur gut 3 cm Platz. Eine Latte der Länge nach auf ${cm2(steht.u1 - steht.u0)} cm sägen (${steht.b.buchstabe}), ${cm(steht.z1 - steht.z0)} cm lang, bündig mit der Fensteröffnung an die OSB stellen. ${gross(zahl(steht.s.familie.orte.length))} Schrauben 6 × 100 (${steht.s.buchstabe}) durch die OSB in den Ständer, vorher vorbohren.`,
        bewegungen: [{ b: steht.b, start: 0.6, dauer: 1.6, von: s.raus(420) }, { b: steht.s, start: 3.2, dauer: 1.6, von: rein100 }],
        masse: [{ a: s.P(steht.u0, 3, z - 150), b: s.P(steht.u1, 3, z - 150), text: `${cm2(steht.u1 - steht.u0)} cm`, dy: 30, ab: 2.4 }], fahnen: [{ an: s.P(steht.u1, 0, z + 150), text: 'bündig mit der Öffnung', dx: 90, dy: -60, ab: 2.6 }],
      })
    }
    if (quer.length) {
      const f = s.fenster.find((c) => c.flach) || s.fenster[0]
      schritt({
        titel: 'Kurze Latten über der Schiebetür', dauer: 9.5, kamera: sicht(s, f.u0, f.u1, f.z1 - 500, f.z1 + 300, { rand: 900 }),
        text: `Der Rahmen der Schiebetür reicht weit in den Raum. Der obere Laibungsstreifen findet dahinter kein Holz. Deshalb ${zahl(quer.length)} kurze Latten (${quer[0].b.buchstabe}) quer zwischen die senkrechten setzen, Unterkante bündig mit der Öffnung. Je ${zahl(quer[0].s.familie.orte.length)} Schrauben 6 × 100 in den Sturz.`,
        bewegungen: quer.flatMap((q, i) => [{ b: q.b, start: 0.6 + i * 1.5, dauer: 0.7, von: s.raus(350) }, { b: q.s, start: 1.4 + i * 1.5, dauer: 0.5, von: rein100 }]),
        masse: quer.slice(0, 2).map((q, i) => ({ a: s.P(q.u0, 3, q.z0 - 40), b: s.P(q.u1, 3, q.z0 - 40), text: `${cm(q.u1 - q.u0)} cm`, dy: 30, ab: 1.4 + i * 1.5 })),
      })
    }
  }

  /** Maße eines Ausschnitts auf der stehenden Platte */
  const schnittMasse = (s, q, c, v, dz, bis) => {
    const z = c.z1 - c.z0 > 900 ? c.z1 - 420 : mitteVon([c.z0, c.z1]), M = (a, b, z1, text, mehr) => ({ a: s.P(a, v, z1 + dz), b: s.P(b, v, z1 + dz), text: `${cm2(text)} cm`, ...mehr, ...(bis ? { bis } : {}) }), H = (u, a, b, mehr) => ({ a: s.P(u, v, a + dz), b: s.P(u, v, b + dz), text: `${cm2(b - a)} cm`, ...mehr, ...(bis ? { bis } : {}) })
    const uh = c.links ? c.u0 + (c.u1 - c.u0) * 0.35 : c.u1 - (c.u1 - c.u0) * 0.35, o = []
    if (c.u0 - q.u0 > 5) o.push(M(q.u0, c.u0, z + 260, c.u0 - q.u0, { dy: 30, ab: 0.8 }))
    o.push(M(c.u0, c.u1, z, c.u1 - c.u0, { dy: -18, ab: 1.3 }))
    if (q.u1 - c.u1 > 5) o.push(M(c.u1, q.u1, z + 260, q.u1 - c.u1, { dy: 30, ab: 1.8 }))
    if (c.z0 - q.z0 > 5) o.push(H(uh, q.z0, c.z0, { dx: 54, ab: 2.3 }))
    o.push(H(uh, c.z0, c.z1, { dx: 58, ab: 2.8 }))
    return o
  }
  const wo = (q, c) => (c.f ? (q.fenster ? `Fensterausschnitt` : c.links && c.rechts ? `Ausschnitt für ${c.f.tuer ? 'die' : 'das'} ${c.f.name}` : `${c.links ? 'links' : 'rechts'} der halbe Ausschnitt für ${c.f.tuer ? 'die' : 'das'} ${c.f.name}`) : `${c.links ? 'links' : 'rechts'} der Ausschnitt für die Montageplatte`)

  /** Zuschneiden: Ausschnitte und Löcher anzeichnen und sägen, die Platte steht vor der Wand */
  function saegen(s, q, erste) {
    const v = VOR + D, dz = 0, cuts = q.aus, gs = q.gruppen, t1 = cuts.length ? 4.6 : 0, je = 2.4, T = t1 + gs.length * je + 2.6, ganz = q.br > 1249
    const text = []
    if (erste) text.push(`${B ? 'Angefangen wird in der Hausecke. ' : ''}Platte ${q.nr} wird ${cm2(q.br)} cm breit und bleibt ${cm(q.z1 - q.z0)} cm hoch.`)
    else text.push(ganz ? `Platte ${q.nr} ist eine ganze Platte.` : `Platte ${q.nr} wird ${cm2(q.br)} cm breit.`)
    for (const c of cuts) text.push(c === cuts[0] && q.fenster ? `Messt euer Fenster nach, dann anzeichnen und mit der Stichsäge sägen: ${cm2(c.u1 - c.u0)} × ${cm2(c.z1 - c.z0)} cm.` : `${gross(wo(q, c))}: ${cm2(c.u1 - c.u0)} × ${cm2(c.z1 - c.z0)} cm.${c.f ? ' Messt vorher an der Wand nach.' : ' Das Holz hängt schon, die Platte wird darum herumgeführt.'}`)
    const dosen = gs.filter((c) => c.dm > 60), rohre = gs.filter((c) => c.dm <= 60)
    if (dosen.length) text.push(`${dosen.length === 1 && dosen[0].us.length === 1 ? 'Ein Loch 68 mm für die Dose' : `${gross(zahl(dosen.reduce((t, c) => t + c.us.length, 0)))} Löcher 68 mm für Dosen`}${dosen.some((c) => c.us.length > 1) ? ', nebeneinander je 7,1 cm' : ''}. Messt nach, wo eure Kabel wirklich aus der Wand kommen.`)
    if (rohre.length) text.push(rohre[0].dm < 38 ? `Für die Wasseranschlüsse der Spüle ${zahl(rohre.reduce((t, c) => t + c.us.length, 0))} Löcher ${rohre[0].dm} mm.` : `Für den Außenhahn ein Loch ${rohre[0].dm} mm.`)
    if (cuts.some((c) => c.f) && q.fenster) text.push(`Hebt das Stück auf, daraus werden die Streifen für die Laibung. Neben dem Fenster bleiben nur ${cm(Math.min(cuts[0].u0 - q.u0, q.u1 - cuts[0].u1))} cm: Tragt die Platte stehend und zu zweit.`)
    else if (cuts.some((c) => c.f)) text.push('Das Stück aufheben, daraus werden die Streifen für die Laibung.')
    const c0 = gs.length === 1 && !cuts.length && !erste ? gs[0] : null, um = c0 && mitteVon([c0.us[0], c0.us[c0.us.length - 1]])
    const kamera = c0 ? { pos: s.P(um - 500, 2350, c0.z + 480), ziel: s.P(um - 180, VOR, c0.z - 60) } : (() => { const k = sicht(s, q.u0, q.u1, q.z0, q.z1, { quer: r, rand: 750 }); return k })()
    schritt({
      titel: q.fenster ? 'Fensterausschnitt sägen' : cuts.length ? `Platte ${q.nr}: ${gross(cuts.length > 1 ? 'Ausschnitte' : 'Ausschnitt')} sägen` : dosen.length === 1 && !rohre.length ? `Platte ${q.nr}: ${dosen[0].us.length > 1 ? `${zahl(dosen[0].us.length)} Dosenlöcher` : 'Dosenloch'} sägen` : `Platte ${q.nr}: Löcher sägen`, dauer: Math.max(8.5, T + 1.6), kamera, text: text.join(' '), bewegungen: [],
      saegen: [{ b: q.b, start: T, schritt: step.id }],
      masse: [...cuts.flatMap((c) => schnittMasse(s, q, c, v, dz, gs.length ? t1 : 0)), ...gs.flatMap((c, i) => {
        const ab = t1 + 0.6 + i * je, bis = i < gs.length - 1 ? { bis: t1 + 0.6 + (i + 1) * je } : {}, [a, b] = [c.us[0], c.us[c.us.length - 1]], links = a - q.u0 <= q.u1 - b
        return [{ a: links ? s.P(q.u0, v, c.z + 110) : s.P(b, v, c.z + 110), b: links ? s.P(a, v, c.z + 110) : s.P(q.u1, v, c.z + 110), text: `${cm2(links ? a - q.u0 : q.u1 - b)} cm`, dy: -20, ab, ...bis }, { a: s.P(links ? a - 110 : b + 110, v, q.z0), b: s.P(links ? a - 110 : b + 110, v, c.z), text: `${cm2(c.z - q.z0)} cm`, dx: links ? -58 : 58, ab: ab + 0.5, ...bis }, ...(c.us.length > 1 && c0 ? [{ a: s.P(a, v, c.z - 75), b: s.P(c.us[1], v, c.z - 75), text: `${cm(c.us[1] - a)} cm`, dy: 24, ab: ab + 1, ...bis }] : [])]
      })],
      fahnen: gs.map((c, i) => ({ an: s.P(c.us[c.us.length - 1], v, c.z), text: `Loch ${c.dm} mm`, dx: 80, dy: 80, ab: t1 + 1.2 + i * je, ...(i < gs.length - 1 ? { bis: t1 + 0.6 + (i + 1) * je } : {}) })),
    })
    return kap.length - 1
  }

  const steht = (k, s) => ({ lager: s.raus(VOR), kran: { kapitel: k, start: 0.2, dauer: 0.5, hoehe: 0 } })
  const anEcke = (s, q) => B && s === B && (eckeR ? q.u0 < 5 : q.u1 > s.lang - 5)
  /** erste Platte: in der Hausecke (oder zwischen zwei Innenwänden), Klötze und Schrauben im Detail */
  function erste(s, q) {
    let k
    if (q.aus.length || q.gruppen.length) k = saegen(s, q, true)
    else {
      k = kap.length
      schritt({
        titel: B ? 'Mit der Hausecke anfangen' : 'Platte zuschneiden', dauer: 8.5, kamera: { ...sicht(s, q.u0, q.u1, q.z0, q.z1, { quer: r, rand: 600 }) },
        text: `Platte 1 wird ${cm2(q.br)} cm breit und bleibt ${cm(q.z1 - q.z0)} cm hoch. Karton ritzen, brechen, hinten durchschneiden, Kante hobeln. ${B ? `Diese Platte muss zuerst hängen: Sie rutscht hinter die erste Latte der ${B.name}wand.` : 'So bleibt an jeder Innenwand ein halber Zentimeter Luft, sonst klemmt sie beim Hineindrücken.'}`,
        masse: [{ a: s.P(q.u0 + r * 60, VOR + D, 1750), b: s.P(q.u1 + r * 60, VOR + D, 1750), text: `${cm2(q.br)} cm`, dy: -18, ab: 1 }, { a: s.P(eckeR ? q.u0 : q.u1, VOR + D, uk), b: s.P(eckeR ? q.u0 : q.u1, VOR + D, q.z1), text: `${cm(q.z1 - q.z0)} cm, nicht kürzen`, dx: -70, ab: 1.6 }],
      })
    }
    const seitlich = B ? { von: s.raus(VOR, 0, r * 60), stationen: [{ start: 0.5, dauer: 2.2, lage: s.raus(1, 0, r * 60) }, { start: 3.2, dauer: 1.4, lage: [0, 0, 0] }], dauer: 0.1 } : { lager: s.raus(VOR), dauer: 2.4 }
    schritt({
      titel: B ? 'Auf Klötze stellen und in die Ecke schieben' : 'Auf Klötze stellen und andrücken', dauer: 9, kamera: { pos: s.P(ecke + r * 900, 1250, 900), ziel: s.P(ecke + r * 170, 40, 330) },
      text: `Zwei Klötze ${cm(uk - ROH)} cm hoch unterlegen: ein Rest Kantholz (8 cm) und ein Rest der 22er OSB.${q.gruppen.some((c) => c.dm > 60) ? ' Jedes Kabel durch sein Loch ziehen.' : ''} ${B ? `Die Platte ein Stück neben der Ecke andrücken, dann seitlich hinter die Latte der ${B.name}wand schieben. Hinge ihre Nachbarin schon, käme sie nicht mehr hinein.` : 'Die Platte daraufstellen und gerade an die Latten drücken. Zur Innenwand bleibt ein halber Zentimeter Luft.'}${q.aus.some((c) => !c.f) ? ' Rings um die Montageplatte bleiben 3 mm Luft.' : ''}`,
      bewegungen: [{ b: q.b, start: 0.5, ...seitlich, kran: { kapitel: k, start: 0.2, dauer: 0.5, hoehe: 0 } }], schnur: kloetze(s, q),
      masse: [{ a: s.P(q.u - 60, D + 2, ROH), b: s.P(q.u - 60, D + 2, uk), text: `${cm(uk - ROH)} cm`, dx: -56, ab: 5 }], fahnen: B ? [{ an: B.P(eckeR ? 80 : B.lang - 80, 0, 700), text: `erste Latte der ${B.name}wand`, dx: 60, dy: -90, ab: 1.6 }] : [],
    })
    // Nahaufnahme Schrauben an der Stoßkante
    const allein = s.platten.length === 1, kante = eckeR ? q.reihen[0] : q.reihen[q.reihen.length - 1], xr = eckeR ? q.u0 : q.u1, tief = s.fenster[0] && s.fenster[0].z0 > 1000 ? s.fenster[0].z0 - 850 : 800, ab = kante.filter((c) => c.p[2] > tief), nah = (ab.length >= 4 ? ab : kante).slice(0, 4), u0 = nah[0].p[0], fertig = nah.map((c) => c.n)
    schritt({
      titel: 'Mitten in die Latte schrauben', dauer: 9, kamera: { pos: s.P(u0 + r * 420, 1000, nah[1].p[2] + 330), ziel: s.P(u0 + r * 60, 0, nah[1].p[2] + 90) },
      text: `Schnellbauschrauben 3,9 × 35 (${ns}), höchstens ${cm(Math.ceil(maxi))} cm auseinander. ${allein ? 'Neben der Latte darf keine Schraube sitzen, dort laufen Kabel.' : `Am Stoß sitzen sie ${cm(Math.abs(u0 - xr))} cm vom Rand, die andere Hälfte der Latte bleibt für die Nachbarplatte.`} Der Kopf liegt eine Spur tiefer als der Karton.`,
      bewegungen: [...nah.map((c, i) => ({ b: q.s, teil: c.n, start: 0.6 + i * 1.3, dauer: 1, von: rein(s) })), ...rest(q, fertig).map((l, i, a) => ({ b: q.s, teil: l, start: 6.2 + (i * 1.6) / a.length, dauer: 0.5, von: rein(s) }))],
      schnur: allein ? [] : [-30, 30].map((v) => strich(s.P(xr + v, D + 1, nah[0].p[2] - 200), s.P(xr + v, D + 1, nah[3].p[2] + 100), 0.2, 2.5)),
      masse: [{ a: s.P(u0, D + 2, nah[0].p[2]), b: s.P(u0, D + 2, nah[1].p[2]), text: `${cm(nah[1].p[2] - nah[0].p[2])} cm`, dx: r * 60, ab: 3 }, ...(allein ? [] : [{ a: s.P(xr, D + 2, nah[2].p[2] + 40), b: s.P(u0, D + 2, nah[2].p[2] + 40), text: `${cm(Math.abs(u0 - xr))} cm`, dy: -24, ab: 4 }])],
    })
  }

  /** Platte mit Ausschnitt oder Löchern anbringen */
  function setzen(s, q, k, vorige) {
    const f = q.aus.find((c) => c.f), dosen = q.gruppen.some((c) => c.dm > 60), rohr = q.gruppen.some((c) => c.dm <= 60), rand = q.u0 < 5 ? 'l' : q.u1 > s.lang - 5 ? 'r' : ''
    const t = [`Auf die Klötze stellen${vorige ? `, dicht an Platte ${vorige.nr} schieben` : ''} und andrücken.`]
    if (dosen) t.unshift('Dicht vor die Wand stellen und jedes Kabel durch sein Loch ziehen.')
    if (rohr) t.unshift(q.gruppen.some((c) => c.dm < 38) ? 'Die beiden Wasseranschlüsse durch ihre Löcher führen.' : 'Die Platte über das Rohr des Außenhahns schieben.')
    if (f) t.push(q.fenster ? 'Der Ausschnitt schließt ringsum bündig mit der Fensteröffnung ab. Die schmalen Streifen links und rechts sitzen auf den Latten direkt neben dem Fenster, dort zuerst schrauben.' : `Der Ausschnitt schließt bündig mit der Öffnung ab. Der Stoß liegt mitten ${f.f.tuer ? 'über der Tür' : 'über und unter dem Fenster'} auf der kurzen Latte.`)
    if (q.aus.some((c) => !c.f)) t.push('Rings um die Montageplatte bleiben 3 mm Luft.')
    if (anEcke(s, q)) t.push(`In der Hausecke stößt sie vorn gegen die Platte der ${A.name}wand.`)
    else if (rand) t.push('Zur Innenwand hin bleibt ein halber Zentimeter Luft.')
    if (dosen) t.push('Prüfen, dass kein Kabel zwischen Latte und Platte klemmt.')
    schritt({
      titel: q.fenster ? `Platte ${q.nr} am Fenster` : dosen ? `Kabel durchziehen, Platte ${q.nr} andrücken` : `Platte ${q.nr} andrücken`, dauer: 8.5, kamera: sicht(s, q.u0, q.u1, ROH, q.z1, { quer: r, rand: 500 }), text: t.join(' '),
      bewegungen: [{ b: q.b, start: 0.5, dauer: 2.2, ...steht(k, s) }, ...schrauben(s, q, 3.4, 3.2)], schnur: kloetze(s, q), personen: [mann(s, 1, q.u + (q.u > s.lang / 2 ? -1 : 1) * (q.br / 2 + 380), 450, q.u)],
      fahnen: s.latten.filter((c) => c.seite && c.u > q.u0 && c.u < q.u1).map((c, i) => ({ an: s.P(c.u, D, 1900 - i * 300), text: 'Latte am Fenster', dx: i ? 90 : -90, dy: -40, ab: 2.8 })),
    })
  }

  /** Stücke über, unter und neben einer Öffnung: Die Platte zerfällt dort */
  function stuecke(s, l) {
    const u0 = Math.min(...l.map((q) => q.u0)), u1 = Math.max(...l.map((q) => q.u1)), z0 = Math.min(...l.map((q) => q.z0)), z1 = Math.max(...l.map((q) => q.z1)), takt = 3, f = s.fenster.find((c) => c.u0 < u1 && c.u1 > u0), einzeln = l.length === 1
    const name = (q) => (q.br < 60 ? 'Streifen' : q.z0 > z0 + 500 || einzeln ? 'oben' : 'unten')
    schritt({
      titel: einzeln ? `Platte ${l[0].nr}: Stück über der Tür` : `Platten ${l[0].nr} bis ${l[l.length - 1].nr}: Stücke am Fenster`, dauer: 2.5 + l.length * takt + 1.5, kamera: sicht(s, u0, u1, z0 - (einzeln ? 500 : 100), z1, { quer: r, rand: 700 }),
      text: einzeln ? `Über der Tür fehlt nur noch ein Stück, ${cm2(l[0].br)} × ${cm2(l[0].z1 - l[0].z0)} cm. Beide Enden liegen mitten auf einer Latte. Haltet es zu zweit oder stützt es ab, bis die ersten Schrauben sitzen.` : `Hier reicht das Fenster fast bis an die Innenwand. Statt einer Platte mit Ausschnitt nehmt ihr ${zahl(l.length)} Stücke: ${reihung(l.map((q) => `${name(q) === 'Streifen' ? 'ein Streifen' : name(q)} ${cm2(q.br)} × ${cm2(q.z1 - q.z0)} cm`))}. Der schmale Streifen würde an der Platte abbrechen.`,
      bewegungen: l.flatMap((q, i) => [{ b: q.b, start: 0.6 + i * takt, dauer: 1.2, von: s.raus(q.br < 60 ? 300 : 650) }, ...schrauben(s, q, 2 + i * takt, 1.2)]), schnur: z0 < uk + 5 ? kloetze(s, l.find((q) => q.z0 === z0)) : [],
      masse: l.flatMap((q, i) => [{ a: s.P(q.u0, D + 2, q.br < 60 ? mitteVon([q.z0, q.z1]) - 250 : q.z1 - 60), b: s.P(q.u1, D + 2, q.br < 60 ? mitteVon([q.z0, q.z1]) - 250 : q.z1 - 60), text: `${cm2(q.br)} cm`, dy: 28, ab: 1.9 + i * takt }, { a: s.P(q.br < 60 ? q.u1 + 60 : q.u1 - 160, D + 2, q.z0), b: s.P(q.br < 60 ? q.u1 + 60 : q.u1 - 160, D + 2, q.z1), text: `${cm2(q.z1 - q.z0)} cm`, dx: 58, ab: 2.2 + i * takt }]),
      personen: [mann(s, 1, einzeln || l.some((q) => q.br < 60 && q.u0 > mitteVon([u0, u1])) ? u0 - 380 : u1 + 380, 500, mitteVon([u0, u1]))],
    })
    return f
  }

  /** ganze oder nur schmaler geschnittene Platten hintereinander */
  function glatt(s, l) {
    const takt = 3.4, u0 = Math.min(...l.map((q) => q.u0)), u1 = Math.max(...l.map((q) => q.u1)), e = l.find((q) => anEcke(s, q))
    schritt({
      titel: l.length > 1 ? `Platten ${reihung(l.map((q) => String(q.nr)))}` : `Platte ${l[0].nr}`, dauer: 1.6 + l.length * takt + 1, kamera: sicht(s, u0, u1, ROH, 2700, { quer: r, rand: 600 }),
      text: `${l.length > 1 ? `Der Reihe nach ${reihung(l.map((q) => `${cm2(q.br)} cm`))} breit.` : `Sie ist ${cm2(l[0].br)} cm breit und hat kein Loch.`} Jeder Stoß liegt mitten auf einer Latte und ohne Lücke.${e ? ` In der Hausecke stößt Platte ${e.nr} vorn gegen die Platte der ${A.name}wand.` : ''}${l.some((q) => !anEcke(s, q) && (q.u0 < 5 || q.u1 > s.lang - 5)) ? ' Die gesägte Kante kommt an die Innenwand, dort bleibt ein halber Zentimeter Luft.' : ''}`,
      bewegungen: l.flatMap((q, i) => [{ b: q.b, start: 0.5 + i * takt, dauer: 1.3, von: s.raus(650) }, ...schrauben(s, q, 2 + i * takt, 1.5)]), schnur: l.flatMap((q, i) => kloetze(s, q).map((c) => ({ ...c, ab: i * takt }))),
      fahnen: l.map((q, i) => ({ an: s.P(q.u, D, 1500), text: String(q.nr), dx: 0, dy: 0, ab: 1.8 + i * takt })), personen: [mann(s, 1, u0 > 700 ? u0 - 330 : u1 + 330, 600, mitteVon([u0, u1]))],
    })
  }

  for (const s of g.seiten) {
    const offen = s.platten.slice()
    let vorige = null
    if (s === A) { vorige = offen.shift(); erste(s, vorige) }
    if (B && s === B && offen.length && anEcke(s, offen[0]) && !offen[0].aus.length && !offen[0].gruppen.length) {
      const q = offen.shift(), ub = eckeR ? 0 : B.lang
      schritt({
        titel: `${B.name}wand: stumpf davorstellen`, dauer: 8, kamera: { pos: plus(plus(m, A.n, 1000), B.n, 1150).slice(0, 2).concat(1750), ziel: plus(plus(m, A.n, 40), B.n, 20).slice(0, 2).concat(1450) },
        text: `Jetzt die ${B.name}wand. Platte ${q.nr} (${cm2(q.br)} cm) stößt mit der gesägten Kante vorn gegen Platte 1. Die Ecke ist damit geschlossen, die Fuge wird später gespachtelt.`,
        bewegungen: [{ b: q.b, start: 0.6, dauer: 2, von: B.raus(600) }, ...schrauben(B, q, 3.4, 2.4)], schnur: [strich(B.P(ub, D + 1, 1100), B.P(ub, D + 1, 1900), 2.8, 5)], fahnen: [{ an: B.P(ub, D, 1600), text: 'stößt gegen Platte 1', dx: 70, dy: -90, ab: 2.8 }],
      })
      vorige = q
    }
    while (offen.length) {
      const q = offen[0]
      if (q.stueck) { const l = []; while (offen.length && offen[0].stueck) l.push(offen.shift()); stuecke(s, l); vorige = null } // die nächste Platte steht frei
      else if (q.aus.length || q.gruppen.length) { offen.shift(); const nb = vorige && (Math.abs(vorige.u1 - q.u0) < 5 || Math.abs(vorige.u0 - q.u1) < 5) ? vorige : null; setzen(s, q, saegen(s, q), nb); vorige = q }
      else { const l = []; while (offen.length && !offen[0].stueck && !offen[0].aus.length && !offen[0].gruppen.length && l.length < 3) l.push(offen.shift()); glatt(s, l); vorige = l[l.length - 1] }
    }
  }

  /* Dosen: am ersten Platz im Detail, dann die übrigen je Wand */
  const plaetze = g.seiten.flatMap((s) => { const o = []; for (const q of s.dosen.slice().sort((a, b) => a.m[0] - b.m[0])) { const p = o.find((c) => Math.abs(c.z - q.m[2]) < 3 && q.m[0] - c.d[c.d.length - 1].m[0] < 80); if (p) p.d.push(q); else o.push({ s, z: q.m[2], d: [q] }) } return o })
  if (plaetze.length) {
    const p = plaetze.slice().sort((a, b) => (a.s === A ? 0 : 1) - (b.s === A ? 0 : 1) || b.d.length - a.d.length)[0], { s, d: ds, z } = p, um = mitteVon([ds[0].m[0], ds[ds.length - 1].m[0]]), cd = ds[0].b.buchstabe, kamera = { pos: s.P(um + r * 430, 900, z + 330), ziel: s.P(um, 0, z) }, X = s.platten.find((q) => q.u0 < um && q.u1 > um && q.z0 < z && q.z1 > z)
    schritt({
      titel: ds.length > 1 ? 'Flache Dosen einsetzen' : 'Flache Dose einsetzen', dauer: 9, kamera,
      text: `Hinter der Platte sind nur 4 cm Platz bis zur OSB. Deshalb passen hier nur flache Dosen (${cd}), 47 mm tief. ${ds.length > 1 ? 'An jeder Dose' : 'An der Dose'} hinten eine Öffnung ausbrechen, das beschriftete Kabel hindurchziehen und die Dose bündig eindrücken.`,
      bewegungen: ds.map((q, i) => ({ b: q.b, start: 0.8 + i * (6 / ds.length), dauer: 1.1, von: s.raus(200) })), masse: ds.length > 1 ? [{ a: s.P(ds[0].m[0], D + 3, z - 62), b: s.P(ds[1].m[0], D + 3, z - 62), text: `${cm(ds[1].m[0] - ds[0].m[0])} cm`, dy: 24, ab: 7 }] : [], fahnen: [{ an: s.P(ds[0].m[0], D, z + 30), text: 'flache Dose, 47 mm', chip: cd, dx: -70, dy: -90, ab: 2 }],
    })
    schritt({
      titel: 'Krallen festziehen', dauer: 6.5, kamera, glas: [X.b],
      text: 'Die Platte ist hier durchsichtig. Zwei Schrauben je Dose ziehen hinten eine Kralle an die Platte. Nur handfest, sonst bricht der Gips. Steckdosen, Schalter und Netzwerkdosen setzt der Elektrobetrieb ein.',
      fahnen: [{ an: s.P(ds[ds.length - 1].m[0], D - 6, z + 28), text: 'Krallenschraube', dx: 80, dy: 80, ab: 0.8 }],
    })
    for (const w of g.seiten) {
      const l = plaetze.filter((q) => q !== p && q.s === w)
      if (!l.length) continue
      const takt = Math.min(1.6, 8 / l.length), us = l.flatMap((q) => q.d.map((c) => c.m[0])), zs = l.map((q) => q.z), hoch = [...new Set(l.map((q) => Math.round((q.z - FERTIG) / 10)))].sort((a, b) => a - b)
      schritt({
        titel: `Die übrigen Dosen der ${w.name}wand`, dauer: 2.5 + l.length * takt + 1.5, kamera: sicht(w, Math.min(...us) - 350, Math.max(...us) + 350, Math.min(...zs) - 450, Math.max(...zs) + 450, { quer: r }),
        text: `${gross(zahl(l.reduce((t, q) => t + q.d.length, 0)))} ${l.reduce((t, q) => t + q.d.length, 0) > 1 ? 'Dosen' : 'Dose'} an ${l.length > 1 ? `${zahl(l.length)} Stellen` : 'einer Stelle'}, genauso einsetzen. ${l.length > 1 ? `Sie liegen ${reihung(hoch.map(String))} cm` : `Sie liegen ${hoch[0]} cm`} über dem fertigen Boden. Auf dem Beton gemessen sind es ${cm(FERTIG - ROH)} cm mehr.`,
        bewegungen: l.flatMap((q, i) => q.d.map((c) => ({ b: c.b, start: 0.8 + i * takt, dauer: 0.9, von: w.raus(200) }))), fahnen: l.map((q, i) => ({ an: w.P(mitteVon([q.d[0].m[0], q.d[q.d.length - 1].m[0]]), D, q.z + 34), text: `${Math.round((q.z - FERTIG) / 10)} cm`, dx: 0, dy: -44, ab: 1.6 + i * takt })),
      })
    }
  }

  /* Laibungen: die erste im Detail, gleiche danach kürzer */
  let gezeigt = false
  for (const s of g.seiten) for (const l of s.laibung) {
    const o = l.oben, sn = l.seiten, f = l.f, um = mitteVon([f.u0, f.u1]), t1 = D, tiefe = o.t1 - o.t0, zs = f.z1, weit = Math.max(1, (f.u1 - f.u0) / 1100), dem = f.tuer ? 'der Tür' : 'dem Fenster', rahmen = f.tuer ? 'Türrahmen' : 'Fensterrahmen'
    const eckig = (q, ab) => { const w = (q.oben ? [[q.u0, q.t0, zs - 2], [q.u1, q.t0, zs - 2], [q.u1, t1, zs - 2], [q.u0, t1, zs - 2]] : [[q.t0, q.z0], [t1, q.z0], [t1, q.z1], [q.t0, q.z1]].map(([t, z]) => [q.u0 < um ? q.u0 + 2 : q.u1 - 2, t, z])).map((c) => s.P(...c)); return w.map((c, i) => strich(c, w[(i + 1) % 4], ab, 5)) }
    const kopf = (q) => q.s.familie.orte.map((c, i) => ({ n: i, p: s.T(c.slice(1, 4)) })), kO = kopf(o), hinten = kO.filter((k) => k.p[1] < mitteVon([o.t0, o.t1])).map((k) => k.n), vorn = kO.map((k) => k.n).filter((i) => !hinten.includes(i))
    schritt({
      titel: gezeigt ? `Drei Streifen ${f.tuer ? `für die ${f.name}` : 'für das nächste Fenster'}` : 'Drei Streifen für die Laibung', dauer: 8.5, kamera: { pos: s.P(um + r * 900 * weit, 2100 * weit, 1350), ziel: s.P(um, -40, f.tuer ? 1350 : 1780) },
      text: `${gezeigt ? '' : `Laibung heißt die Fläche rings um ${f.tuer ? 'die Tür' : 'das Fenster'} in der Wand. `}${f.flach ? 'Der Rahmen reicht hier weit nach vorn, die Laibung ist nur ein schmaler Streifen. ' : ''}${gezeigt ? 'Wieder drei' : `Aus ${gruen ? 'grünen Resten' : 'dem Ausschnitt'} drei`} Streifen schneiden, alle ${cm2(tiefe)} cm breit: einen mit ${cm(o.u1 - o.u0)} cm für oben, zwei mit ${cm2(sn[0].z1 - sn[0].z0)} cm für die Seiten. ${f.tuer ? 'Unten enden sie auf Höhe der Wandplatten.' : 'Unten bleibt frei, dort kommt später die Fensterbank hin.'}`,
      schnur: [...eckig(o, 0.8), ...sn.flatMap((q, i) => eckig(q, 2 + i * 0.8))],
      masse: [{ a: s.P(o.u0, t1 + 3, zs - 60), b: s.P(o.u1, t1 + 3, zs - 60), text: `${cm(o.u1 - o.u0)} cm`, dy: 30, ab: 1 }, { a: s.P(sn[0].u0 + 60, t1 + 3, sn[0].z0), b: s.P(sn[0].u0 + 60, t1 + 3, sn[0].z1), text: `${cm2(sn[0].z1 - sn[0].z0)} cm`, dx: 70, ab: 2.4 }],
    })
    const obenRein = (t) => ({ b: o.b, start: t, dauer: 0.1, von: s.raus(420, -60), stationen: [{ start: t, dauer: 1.6, lage: s.raus(30, -60) }, { start: t + 1.6, dauer: 0.6, lage: s.raus(30, 0) }, { start: t + 2.2, dauer: 0.6, lage: [0, 0, 0] }] })
    const obenFest = (t) => [hinten, vorn].filter((c) => c.length).map((c, i) => ({ b: o.s, teil: c, start: t + i * 1.2, dauer: 1, von: [0, 0, -60] }))
    const seiteRein = (t, takt) => sn.flatMap((q, i) => { const ks = kopf(q), tm = mitteVon([q.t0, q.t1]), quer = q.u0 < um ? 40 : -40; return [{ b: q.b, start: t + i * takt, dauer: 0.1, von: s.raus(420, 0, quer), stationen: [{ start: t + i * takt, dauer: 1.2, lage: s.raus(0, 0, quer) }, { start: t + 1.3 + i * takt, dauer: 0.5, lage: [0, 0, 0] }] }, ...[ks.filter((k) => k.p[1] < tm), ks.filter((k) => k.p[1] >= tm)].filter((c) => c.length).map((c, j) => ({ b: q.s, teil: c.map((k) => k.n), start: t + 2 + i * takt + j * 0.7, dauer: 0.6, von: s.raus(0, 0, q.u0 < um ? 60 : -60) }))] })
    const halt = f.flach ? 'in die kurzen Latten' : f.tuer ? 'in das dicke Holz über der Tür' : 'in den Fenstersturz, das dicke Holz über dem Fenster', seiteText = f.flach ? `Je ${zahl(sn[0].s.familie.orte.length)} Schrauben in die Latte neben der Tür. Der Streifen ist schmal: vorbohren und nicht zu fest anziehen, sonst bricht er.` : `Je ${zahl(sn[0].s.familie.orte.length)} Schrauben: eine Reihe hinten in den Ständer, eine vorn in die Latte neben ${dem}.`
    if (gezeigt && !f.flach) schritt({
      titel: `Laibung anschrauben, ${f.am}`, dauer: 12, kamera: sicht(s, f.u0, f.u1, f.z0, f.z1, { quer: r, rand: 500 }),
      text: `Wie eben: zuerst der obere Streifen, hinten dicht an den ${rahmen}, vorn bündig mit der Wandplatte, ${zahl(kO.length)} Schrauben ${halt}. Dann die Seiten darunter. ${seiteText}`,
      bewegungen: [obenRein(0.5), ...obenFest(3.4), ...seiteRein(5.6, 2.8)],
    })
    else {
      schritt({
        titel: 'Oben anfangen', dauer: 9, kamera: { pos: s.P(um + r * 330 * weit, 520 * weit, zs - 900), ziel: s.P(um + r * 60, -60, zs - 60) },
        text: `Streifen nach oben andrücken und hinten dicht an den ${rahmen} schieben, vorn schließt er bündig mit der Wandplatte ab. ${gross(zahl(kO.length))} Schrauben senkrecht nach oben, alle ${halt}.${f.flach ? ' Vorher vorbohren.' : ''}`,
        bewegungen: [obenRein(0.6), ...obenFest(3.8)], fahnen: [{ an: s.P(o.u1 - 150, t1, zs - 8), text: 'vorn bündig', dx: 70, dy: 80, ab: 3 }, { an: s.P(o.u0 + 180, o.t0, zs - 16), text: `dicht am ${rahmen}`, dx: -60, dy: 110, ab: 3.4 }],
      })
      schritt({
        titel: 'Seiten darunterstellen', dauer: 9.5, kamera: f.tuer ? sicht(s, f.u0, f.u1, ROH, f.z1, { quer: r, rand: 400 }) : { pos: s.P(um + r * 1050, 1500, 1500), ziel: s.P(um - r * 100, -60, 1700) },
        text: `${f.tuer ? 'Die Seitenteile stehen wie die Wandplatten auf Klötzen' : 'Die Seitenteile stehen auf dem Brüstungsholz'} und stützen den oberen Streifen. ${seiteText} Die Kante zur Wandplatte bekommt beim Spachteln ein Eckprofil.`,
        bewegungen: seiteRein(0.6, 3.6), schnur: f.tuer ? sn.map((q) => ({ a: s.P(mitteVon([q.u0, q.u1]), q.t0 + 5, (uk + ROH) / 2), b: s.P(mitteVon([q.u0, q.u1]), t1, (uk + ROH) / 2), breit: 40, holz: uk - ROH })) : [],
      })
    }
    if (!f.flach) gezeigt = true
  }
  schritt({
    titel: 'Kontrolle', dauer: 8, kamera: raum,
    text: `${anzahl} Schrauben sind drin, kein Kopf steht vor. Klötze herausziehen: Der Spalt am Boden bleibt, ihn verdeckt später der Fußboden.${kabel ? ' Alle Kabel sind in ihren Dosen.' : ''} Gespachtelt wird erst, wenn der Estrich trocken ist, sonst reißen die Fugen.`,
    fahnen: zahlen.map(({ q, ...z }) => ({ ...z, text: String(q.nr) })),
  })
  return { kapitel: kap }
}
