/**
 * Drehbuch Installationsebene der Außenwände (wand.installationsebene): Latten auf den Ständern, Kabel dazwischen. Gilt für jede
 * Außenwand, deren Latten (ILA) im Export stehen. Ein Wandelement kann vor mehreren Räumen stehen, Kabel laufen auch um die
 * Hausecke. Lage, Schrauben, Kabelwege und Schellen kommen aus dem Export, Dosenplätze und Zweck aus den Handgriffen
 * (hsb_installationsebene.py).
 */
import { cm } from './stepPlan.js'
import { box, cm2, raender } from './regieHilfe.js'
import { kabelWeg } from './elektroRegie.js'
import { ZAHL, reihung } from './gkRegie.js'

const ROH = -15, OBEN = 2690, LANG = 2000 // oberhalb OBEN: Streifen über den Latten; kürzer als LANG: Stück an einer Öffnung
const plus = (a, b, f = 1) => a.map((v, i) => v + b[i] * f)
const gross = (t) => String(t).replace(/^./, (c) => c.toUpperCase())
const zahl = (n) => ZAHL[n] || String(n)
const nummer = (k) => +(k.name.match(/\d+/) || [0])[0]
const weit = (a, b) => Math.hypot(...plus(a, b, -1))
const einmal = (l) => [...new Set(l)]

/** Dosenplätze aus den Handgriffen aller Wandelemente: Name -> { name, geraete, n, z, modul } */
function plaetzeVon(exp) {
  const out = new Map()
  for (const s of exp.schritte) for (const t of s.vorlage === 'wand.installationsebene' && s.montage ? s.montage.handgriffe : []) {
    const m = t.match(/^Platz „(.+?)“ anzeichnen: (.*?), Dosenmitte ([\d,]+) cm/)
    if (m) out.set(m[1], { name: m[1], geraete: m[2], n: [...m[2].matchAll(/\d+/g)].reduce((a, q) => a + +q[0], 0), z: +m[3].replace(',', '.') * 10 + ROH, modul: s.modul })
  }
  return out
}

/** Alles für Drehbuch und Zeichnung, in Wandkoordinaten u (von innen gesehen von links), t = Abstand vor der OSB, z */
export function ebeneVon(w, step, exp) {
  const im = (...r) => w.rolle(...r).filter((q) => q.b.schritt === step.id)
  const latte = (q, i) => ({ ...q, u: (q.u0 + q.u1) / 2, l: q.z1 - q.z0, nr: i + 1 })
  const latten = im('ILA').map(latte), osb = Math.min(...latten.map((q) => q.s0)), vorn = Math.max(...latten.map((q) => q.s1))
  const T = (p) => { const [u, s, z] = w.Q(p); return [u, s - osb, z] }, P = (u, t, z) => w.P(u, osb + t, z)
  const schrauben = im('ILS'), band = im('ILB'), hoelzer = exp.bauteile.filter((b) => b.lage && /^W\d+$/.test(b.modul) && /^(ES|AS|ST|KS|TR|CB|CT|HD|SL)$/.test(b.rolle)).map(w.ort).filter((q) => q.s0 < 20 && q.s1 > w.tief - 20)
  for (const q of latten) {
    q.s = schrauben.find((c) => Math.abs((c.u0 + c.u1) / 2 - q.u) < 5 && c.z0 > q.z0 - 5 && c.z1 < q.z1 + 5)
    q.koepfe = q.s.b.familie.orte.map((o, n) => ({ n, p: o.slice(1, 4), z: o[3] })).sort((a, b) => a.z - b.z)
    q.band = band.find((c) => Math.abs(c.u0 + c.u1 - 2 * q.u) < 10)
    q.holz = hoelzer.some((h) => h.u0 < q.u && h.u1 > q.u && h.z0 < q.z0 + 500 && h.z1 > q.z0 + 100)
  }
  const ganz = latten.filter((q) => q.l > LANG), kurz = latten.filter((q) => q.l <= LANG), lo = Math.min(...latten.map((q) => q.u)), hi = Math.max(...latten.map((q) => q.u))
  // Latten aller Außenwände mit ihrer Nummer im eigenen Wandelement
  const alle = einmal(exp.bauteile.filter((b) => b.rolle === 'ILA').map((b) => b.modul)).flatMap((id) => (id === w.modul ? latten.map((q) => ({ ...q, modul: id })) : nummeriert(exp, id).map((b, i) => ({ ...latte(w.ort(b), i), modul: id }))))
  const amHaus = (p) => alle.filter((q) => q.l > LANG).map((q) => { const e = raender(q.b)[0], d = [0, 1].map((i) => Math.max(e[i][0] - p[i], p[i] - e[i][1], 0)); return { q, d: Math.hypot(...d) } }).sort((a, b) => a.d - b.d)[0].q
  const reihe = alle.filter((q) => Math.abs(q.s0 - osb) < 3 && Math.abs(q.s1 - vorn) < 3).sort((a, b) => a.u - b.u)
  // Raumecken: Querwände, die an diese Wandseite stoßen; an einer Außenwand zählt deren OSB (15 mm)
  const ecken = exp.module.filter((m) => /^W\d/.test(m.id) && m.id !== w.modul).flatMap((m) => {
    const q = exp.bauteile.filter((b) => b.modul === m.id && b.lage && b.rolle === 'BP').map((b) => { const { lo: a, hi: c } = box(b), p = [w.Q(a), w.Q(c)]; return [0, 1].map((i) => [Math.min(p[0][i], p[1][i]), Math.max(p[0][i], p[1][i])]) })
    if (!q.length) return []
    const u = [Math.min(...q.map((e) => e[0][0])), Math.max(...q.map((e) => e[0][1]))], s = [Math.min(...q.map((e) => e[1][0])), Math.max(...q.map((e) => e[1][1]))]
    if (u[1] - u[0] > 400 || s[1] < w.tief + 500 || s[0] > w.tief + 60) return []
    const aussen = m.art === 'AW' ? 15 : 0
    return [{ u: u[1] + aussen, r: 1, m }, { u: u[0] - aussen, r: -1, m }]
  })
  const raeume = []
  for (const q of latten) {
    const a = ecken.filter((e) => e.r > 0 && e.u < q.u).sort((c, d) => d.u - c.u)[0], b = ecken.filter((e) => e.r < 0 && e.u > q.u).sort((c, d) => c.u - d.u)[0]
    let r = raeume.find((c) => c.a === a && c.b === b)
    if (!r) raeume.push((r = { a, b, latten: [] }))
    r.latten.push(q); q.raum = r
  }
  for (const r of raeume) {
    const l = Math.min(...r.latten.map((q) => q.u)), h = Math.max(...r.latten.map((q) => q.u))
    r.lo = l; r.hi = h; r.ab = !r.b || (r.a && l - r.a.u <= r.b.u - h) ? r.a : r.b
    r.von = (u) => Math.abs(u - r.ab.u); r.eckText = r.ab.m.art === 'AW' ? 'der Raumecke' : `der Innenwand ${r.ab.m.id}`
    r.x0 = r.a ? r.a.u : l - 600; r.x1 = r.b ? r.b.u : h + 600
  }
  const texte = (step.montage && step.montage.handgriffe) || [], kabel = im('ELK').map((q) => kabelWeg(q.b, exp)).sort((a, b) => nummer(a) - nummer(b))
  const bekannt = plaetzeVon(exp), plaetze = []
  for (const k of kabel) {
    const t = texte.find((c) => c.startsWith(`${k.name} einlegen`)) || '', orte = [...((t.match(/\. Es (.*?)\. Jeden/) || [])[1] || '').matchAll(/„(.+?)“(?: \(Dose (\d+))?/g)].map((q) => ({ platz: bekannt.get(q[1]) || { name: q[1], n: 0, loch: true }, dose: +(q[2] || 1) }))
    k.zweck = (t.match(/\): (.*?)\. Es/) || [])[1] || ''
    const alt = k.at, e = [0, k.l].map((s) => alt(s)), unten = e.map((p) => p[2] < OBEN - 90)
    k.enden = [0, 1].filter((i) => unten[i]).map((i, n) => ({ ...orte[n], p: e[i], q: T(e[i]) }))
    if (!unten[0]) { k.at = (s) => alt(k.l - s); k.p = k.p.slice().reverse() }              // verlegt wird immer von der Dose aus
    k.um = k.p.some((p) => T(p)[1] > 400)
    k.typ = k.enden.length > 1 ? (Math.max(...k.p.map((p) => p[2])) < OBEN - 90 ? 'direkt' : 'verbindung') : T(k.at(k.l))[1] > 60 ? 'decke' : 'ecke'
    for (const c of k.enden) if (!c.platz.loch && c.q[1] < 400 && !plaetze.some((q) => q.name === c.platz.name)) plaetze.push({ ...c.platz, hier: c.platz.modul === w.modul, dosen: Array.from({ length: c.platz.n }, (_, i) => c.q[0] + (i + 1 - c.dose) * 71) })
  }
  plaetze.sort((a, b) => a.dosen[0] - b.dosen[0])
  for (const p of plaetze) {
    p.u = (p.dosen[0] + p.dosen[p.n - 1]) / 2
    p.raum = raeume.find((r) => r.x0 < p.u && r.x1 > p.u) || raeume[0]
    // nur Latten, die beim Anzeichnen schon hängen: das Element selbst und frühere
    p.neben = reihe.filter((q) => q.z0 < p.z && q.z1 > p.z && +q.modul.slice(1) <= +p.modul.slice(1)).map((q) => { const li = q.u < p.u; return { q, li, a: li ? q.u1 : q.u0, b: li ? p.dosen[0] : p.dosen[p.n - 1] } }).sort((a, b) => Math.abs(a.a - a.b) - Math.abs(b.a - b.b))[0]
    p.kabel = kabel.filter((k) => k.enden.some((c) => c.platz.name === p.name))
  }
  const schellen = im('ELH').map(({ b }) => {
    const o = b.familie.orte[0], m = o.slice(1, 4), k = kabel.find((c) => (b.hinweise || []).concat(b.zuschnitt || []).some((t) => t === `für ${c.name}`)) || naechstes(kabel, m), p = T(m)
    let s = 0, d = 1e9; for (let v = 0; v <= k.l; v += 5) { const e = weit(k.at(v), m); if (e < d) { d = e; s = v } }
    return { b, m, p, k, s, weg: o.slice(4, 7), quer: o.slice(10, 13), oben: p[2] > OBEN, hier: p[1] < 100 }
  }).sort((a, b) => nummer(a.k) - nummer(b.k) || a.s - b.s)
  for (const k of kabel) {
    k.schellen = schellen.filter((q) => q.k === k); k.steig = []; k.loch = !!k.enden[0].platz.loch // kommt schon von draußen durch die OSB
    for (const q of k.schellen.filter((c) => !c.oben)) { // Stücke an den Latten, in Verlegerichtung
      const l = amHaus(q.m), g = k.steig.find((c) => c.latte.b === l.b)
      if (g) g.schellen.push(q); else k.steig.push({ k, latte: l, name: `Latte ${l.nr}${l.modul === w.modul ? '' : ` von ${l.modul}`}`, hier: q.hier, links: q.p[0] < l.u, schellen: [q] })
    }
  }
  for (const k of kabel) if (k.loch) k.enden[0].platz.modul = k.steig[0].latte.modul
  return { P, T, osb, dick: vorn - osb, latten, ganz, kurz, band, schrauben, lo, hi, raeume, plaetze, kabel, schellen, breit: latten[0].u1 - latten[0].u0, staender: hoelzer, reihe }
}
const nummeriert = (exp, id) => { const w = exp.bauteile.filter((b) => b.modul === id && b.rolle === 'ILA'), m = exp.module.find((q) => q.id === id), d = [m.aussen[1], -m.aussen[0]] // Blick nach außen, rechts = d
  return w.map((b) => { const e = raender(b)[0]; return { b, u: ((e[0][0] + e[0][1]) * d[0] + (e[1][0] + e[1][1]) * d[1]) / 2, z: e[2][0] } }).sort((a, b) => Math.round(a.u - b.u) || a.z - b.z).map((q) => q.b) }
const naechstes = (kabel, m) => kabel.map((k) => { let d = 1e9; for (let s = 0; s <= k.l; s += 5) d = Math.min(d, weit(k.at(s), m)); return { k, d } }).sort((a, b) => a.d - b.d)[0].k

/** Stücke an einer Öffnung zusammenfassen: „2 Stücke 98,8 cm unten“ */
export function stuecke(kurz) {
  const g = []
  for (const q of kurz.slice().sort((a, b) => a.z0 - b.z0)) { const e = g.find((c) => Math.abs(c.q.l - q.l) < 1 && Math.abs(c.q.z0 - q.z0) < 1); if (e) e.n++; else g.push({ q, n: 1 }) }
  return g.map(({ q, n }) => ({ q, n, wo: q.z0 < 1400 ? 'unten' : 'oben' }))
}

export function installationsebene(w, im, step, exp) {
  const g = ebeneVon(w, step, exp), { P, latten, ganz, kurz, kabel, plaetze, raeume, dick, breit } = g, raus = (t, z = 0) => w.richt(0, t, z), n = latten.length
  const alt = w.teile.filter((b) => b.schritt !== step.id && b.rolle !== 'STW'), chip = (b) => b.buchstabe, L = latten[0].b.buchstabe, F = latten[0].s.b.buchstabe
  const x0 = Math.min(g.lo, ...raeume.map((r) => r.ab.u).filter((u) => u > g.lo - 1500)), x1 = Math.max(g.hi, ...raeume.map((r) => r.ab.u).filter((u) => u < g.hi + 1500)), m = (x0 + x1) / 2, r = raeume[0].ab.r
  const raum = { pos: P(m - r * 300, Math.max(4700, (x1 - x0) * 1.75), 1700), ziel: P(m + (raeume.length > 1 ? 0 : r * 250), 0, 1330) }
  /** freie Stelle in der Raummitte neben u, nicht hinter einer Querwand */
  const frei = (c, u, d = 750) => (c.ab.r > 0 ? [1, -1] : [-1, 1]).map((s) => u + s * d).find((x) => x > c.x0 + 350 && x < c.x1 - 350) ?? (c.x0 + c.x1) / 2
  const klotz = (q, ab = 0) => [[ROH, 65], [65, q.z0]].map(([a, b]) => ({ a: P(q.u, 31, a), b: P(q.u, 31, b - 1), breit: 60, holz: 60, ab }))
  const mann = (nr, u, t, bu) => ({ nr, pos: P(u, t, ROH), blick: P(bu, 0, ROH) })
  const riss = (q, a = 0) => [[q.u0, q.z0, q.u0, q.z1], [q.u1, q.z0, q.u1, q.z1], [q.u0, q.z1, q.u1, q.z1], [q.u0, q.z0, q.u1, q.z0]].map(([a0, z0, b0, z1]) => ({ a: P(a0, 3, z0), b: P(b0, 3, z1), breit: 7, ab: a }))
  const linie = (k, a = 0, br = 13) => k.p.slice(1).map((p, i) => ({ a: plus(k.p[i], raus(5)), b: plus(p, raus(5)), breit: br, rund: true, ab: a })).filter((s) => weit(s.b, s.a) > 60)
  const querw = einmal(raeume.flatMap((c) => [c.a, c.b]).filter((e) => e && e.m.art !== 'AW' && e.u > g.lo - 700 && e.u < g.hi + 700).map((e) => e.m.id))
  const kap = [{
    titel: 'Überblick', dauer: 7.5, kamera: raum, farbig: alt,
    text: `${gross(zahl(n))} Latten 40 × 60 (${L}) kommen senkrecht vor die OSB. An ihnen hängt später der Gipskarton. Dahinter bleiben ${cm(dick)} cm Platz für ${kabel.length ? (kabel.length > 1 ? `${zahl(kabel.length)} Kabel` : 'ein Kabel') : 'Kabel'}. So muss niemand die luftdichte OSB für eine Leitung aufschneiden.${querw.length > 1 ? ` Die Innenwände ${reihung(querw)} teilen diese Wand auf: Jeder Raum wird für sich gemessen.` : querw.length ? ` An der Innenwand ${querw[0]} fehlt später noch eine Plattenseite, dort bleibt Platz.` : ''}`,
    schnur: [...latten.flatMap((q, i) => riss(q, 0.8 + i * 0.3)), ...kabel.flatMap((k, i) => linie(k, 3.4 + i * 0.4))],
    fahnen: latten.map((q, i) => ({ an: P(q.u, 0, q.l > LANG ? 1750 : (q.z0 + q.z1) / 2), text: String(i + 1), dx: 0, dy: 0, ab: 0.9 + i * 0.3 })),
  }, ...raeume.map((c, j) => {
    const us = einmal(c.latten.map((q) => Math.round(q.u))).sort((a, b) => c.von(a) - c.von(b)), h = (u, i) => (c.latten.some((q) => q.l > LANG && Math.abs(q.u - u) < 1) ? 500 + i * 330 : 500 + i * 330)
    return {
      titel: raeume.length > 1 ? `Lattenmitten anzeichnen, Raum ${j + 1} von ${raeume.length}` : 'Lattenmitten anzeichnen', dauer: 4 + us.length * 1.1, farbig: alt,
      kamera: raeume.length > 1 ? { pos: P((Math.min(c.lo, c.ab.u) + Math.max(c.hi, c.ab.u)) / 2, Math.max(3600, (Math.max(c.hi, c.ab.u) - Math.min(c.lo, c.ab.u)) * 1.6), 1700), ziel: P((Math.min(c.lo, c.ab.u) + Math.max(c.hi, c.ab.u)) / 2, 0, 1330) } : raum,
      text: `Gemessen ab ${c.eckText}: ${reihung(us.map((u) => cm2(Math.round(c.von(u)))))} cm.${j ? ' Wieder unten und oben anzeichnen und die Schlagschnur spannen.' : ' Unten und oben anzeichnen und mit der Schlagschnur verbinden. Zur Kontrolle: Die Nagelreihen in der OSB zeigen, wo die Ständer stehen.'}`,
      schnur: us.flatMap((u, i) => c.latten.filter((q) => Math.abs(q.u - u) < 1).map((q) => ({ a: P(q.u, 2, q.z0), b: P(q.u, 2, q.z1), ab: 1 + i * 0.9 }))),
      masse: us.map((u, i) => ({ a: P(c.ab.u, 6, h(u, i)), b: P(u, 6, h(u, i)), text: `${cm2(Math.round(c.von(u)))} cm`, dy: -18, ab: 1.2 + i * 0.9 })),
    }
  })]
  const baender = latten.filter((q) => q.band), nr = (q) => q.nr
  if (baender.length) {
    const bl = baender[0], c = [bl.raum.a, bl.raum.b].filter(Boolean).sort((a, b) => Math.abs(a.u - bl.u) - Math.abs(b.u - bl.u))[0], rand = Math.abs(bl.u - c.u) - breit / 2
    kap.push({
      titel: baender.length > 1 ? `Erst Klebeband: Latten ${reihung(baender.map(nr))}` : 'Ohne Ständer dahinter: erst Klebeband', dauer: 6 + baender.length * 1.4, farbig: alt,
      kamera: baender.length > 1 ? raum : { pos: P(bl.u + c.r * 950, 1500, 1750), ziel: P(bl.u, 0, 1250) },
      text: `${c.m.art === 'AW' ? 'In der Raumecke' : `${cm(rand)} cm neben der Innenwand bleiben frei, dort kommt später deren Gipskarton hin. Hier`} steht hinter der OSB kein Ständer. Klebt zuerst einen Streifen Klebeband (${chip(bl.band.b)}) auf ${baender.length > 1 ? 'jede dieser Linien' : 'die Linie'}: Es dichtet die Schrauben ab, die gleich durch die OSB gehen.`,
      bewegungen: baender.map((q, i) => ({ b: q.band.b, start: 2.2 + i * 1.4, dauer: 1.4, von: raus(200) })),
      masse: [{ a: P(c.u, 8, 1500), b: P(c.u + c.r * rand, 8, 1500), text: `${cm(rand)} cm frei`, dy: -20, ab: 0.6 }],
      fahnen: baender.map((q, i) => ({ an: P(q.u, 3, 1050), text: i ? String(nr(q)) : 'Klebeband 60 mm', ...(i ? {} : { chip: chip(q.band.b) }), dx: i ? 0 : c.r * 120, dy: i ? 0 : 60, ab: 3.6 + i * 1.4 })),
    })
  }
  // gezeigt wird eine Latte, vor der keine Hauseinführung die Sicht versperrt
  const kaesten = exp.bauteile.filter((b) => /^(HEF|SRR)$/.test(b.rolle)).flatMap(raender).filter((q) => q[2][1] > 60).map((q) => [0, 1].map((i) => g.T([q[0][i], q[1][i], 0]))).filter((q) => q.some((c) => c[1] > 0 && c[1] < 1600)).map((q) => [Math.min(q[0][0], q[1][0]), Math.max(q[0][0], q[1][0])])
  const offen = (q) => !kaesten.some(([a, b]) => q.u > a - 700 && q.u < b + 700), mitte = ganz.filter((q) => !q.band && q.u0 > 40 && q.u1 < w.lang - 40)
  const e = mitte.find(offen) || mitte[0] || ganz[0], er = frei(e.raum, e.u) > e.u ? 1 : -1, uk = e.z0, k0 = e.koepfe
  kap.push({
    titel: 'Latte auf Klötze stellen', dauer: 7, kamera: { pos: P(e.u + er * 620, 1250, 520), ziel: P(e.u, 0, 190) }, farbig: alt,
    text: `Die breite Seite liegt an der OSB, die Mitte auf eurer Linie. Unten zwei Klötze, zusammen ${cm(uk - ROH)} cm hoch: ein Rest Kantholz (8 cm) und ein Rest der 22er OSB. Die Latte ist ${cm(e.l)} cm lang, genau wie später die Gipskartonplatte.`,
    bewegungen: [{ b: e.b, start: 0.5, dauer: 1.7, von: raus(500) }],
    schnur: [{ a: P(e.u, 2, uk), b: P(e.u, 2, 900) }, ...klotz(e)],
    masse: [{ a: P(e.u + er * 60, 20, ROH), b: P(e.u + er * 60, 20, uk), text: `${cm(uk - ROH)} cm`, dx: er * 66, ab: 2.6 }],
    fahnen: [{ an: P(e.u, dick, 420), text: `Latte ${nr(e)}, 40 × 60`, chip: L, dx: -er * 120, dy: -40, ab: 2.4 }],
  }, {
    titel: `${gross(zahl(k0.length))} Schrauben, die äußeren vorbohren`, dauer: 8, kamera: { pos: P(e.u + er * 420, 700, k0[0].z + 420), ziel: P(e.u, 0, k0[0].z + 220) }, farbig: alt,
    text: `Holzbauschrauben 6 × 100 (${F}, Bit TX 30) durch Latte und OSB in den Ständer. Die erste und die letzte sitzen ${cm(k0[0].z - uk)} cm vom Ende, dort mit 4 mm vorbohren, sonst reißt die Latte. Dazwischen höchstens ${cm(k0[1].z - k0[0].z)} cm. Bündig, nicht tiefer.`,
    bewegungen: k0.map((q, i) => ({ b: e.s.b, teil: q.n, start: 0.8 + i * 1.1, dauer: 0.9, von: raus(110) })),
    masse: [{ a: P(e.u + er * 32, dick, uk), b: P(e.u + er * 32, dick, k0[0].z), text: `${cm(k0[0].z - uk)} cm`, dx: er * 50, ab: 1.6 }, { a: P(e.u - er * 32, dick, k0[0].z), b: P(e.u - er * 32, dick, k0[1].z), text: `${cm(k0[1].z - k0[0].z)} cm`, dx: -er * 58, ab: 2.8 }],
  })
  const setze = (l, start, takt) => l.flatMap((q, i) => [{ b: q.b, start: start + i * takt, dauer: 0.9, von: raus(600) }, { b: q.s.b, start: start + i * takt + 1.1, dauer: 0.5, von: raus(90) }])
  const rest = ganz.filter((q) => q !== e), stoss = rest.find((q) => q.u1 > w.lang + 5 || q.u0 < -5)
  if (rest.length) {
    const c = rest[rest.length - 1].raum, f = frei(c, rest[rest.length - 1].u, 900)
    kap.push({
      titel: rest.length > 1 ? 'Die anderen langen Latten genauso' : 'Die andere lange Latte genauso', dauer: 1 + rest.length * 1.8 + 1.4, kamera: raum, farbig: alt,
      text: `${rest.length > 1 ? 'Jede' : 'Sie ist'} ${cm(rest[0].l)} cm lang, ${rest.length > 1 ? 'jede ' : ''}mit ${zahl(rest[0].koepfe.length)} Schrauben.${baender.length ? ` ${baender.length > 1 ? `Die Latten ${reihung(baender.map(nr))} sitzen` : `Latte ${nr(baender[0])} sitzt`} auf dem Klebeband: Unten greift eine Schraube in die Schwelle, die übrigen halten in der OSB, das genügt für diesen Streifen.` : ''}${stoss ? ` Latte ${nr(stoss)} steht genau dort, wo zwei Wandelemente zusammenstoßen.` : ''} Eine Person hält, die andere schraubt.`,
      bewegungen: setze(rest, 0.6, 1.8), fahnen: rest.map((q, i) => ({ an: P(q.u, dick, 1750), text: String(nr(q)), dx: 0, dy: 0, ab: 1.6 + i * 1.8 })),
      schnur: ganz.flatMap((q) => klotz(q)), personen: [mann(1, f, 750, rest[0].u), ...(c.x1 - c.x0 > 2200 ? [mann(2, frei(c, f, 750), 1150, rest[0].u)] : [])],
    })
  }
  if (kurz.length) {
    const us = kurz.reduce((a, q) => a + q.u, 0) / kurz.length, st = stuecke(kurz), unten = kurz.some((q) => q.z0 < 1000), was = unten ? 'Fenster' : 'Tür', wo = unten ? 'Unter und über' : 'Über'
    const zwei = st.filter((q) => q.wo === 'unten' && Math.abs(q.q.u - st[0].q.u) < 1), takt = kurz.length > 4 ? 1.2 : 1.8
    kap.push({
      titel: `${wo} ${unten ? 'dem Fenster' : 'der Tür'}`, dauer: 2.6 + kurz.length * takt, kamera: { pos: P(us + 500, 4500, 1700), ziel: P(us, 0, unten ? 1400 : 1900) }, farbig: alt,
      text: `Hier kommen kurze Stücke hin: ${reihung(st.map((q) => `${q.n > 1 ? `${zahl(q.n)} zu ` : ''}${cm(q.q.l)} cm${unten ? ` ${q.wo}` : ''}`))}. Je Stück ${zahl(Math.min(...kurz.map((q) => q.koepfe.length)))}${Math.max(...kurz.map((q) => q.koepfe.length)) > Math.min(...kurz.map((q) => q.koepfe.length)) ? ` oder ${zahl(Math.max(...kurz.map((q) => q.koepfe.length)))}` : ''} Schrauben. Sie enden bündig mit der ${was === 'Tür' ? 'Türöffnung' : 'Fensteröffnung'}.${zwei.length > 1 ? ` Zwischen den zwei unteren Stücken bleiben ${cm(zwei[1].q.z0 - zwei[0].q.z1)} cm frei, dort sitzt bald das Montageblech für den Wasserhahn.` : ''} Bei kurzen Stücken alle Löcher vorbohren.`,
      bewegungen: setze(kurz, 0.6, takt), masse: st.map((q) => ({ a: P(q.q.u + 45, dick, q.q.z0), b: P(q.q.u + 45, dick, q.q.z1), text: `${cm(q.q.l)} cm`, dx: 62, ab: 1.6 + kurz.indexOf(q.q) * takt })),
    })
  }
  if (kabel.length) kap.push(...leitungsKapitel(w, g, exp, { raum, alt, raus, frei, linie, chip }))
  const br = raeume.map((c) => c.latten.filter((q) => q.z0 < 1200 && q.z1 > 1000)).sort((a, b) => b.length - a.length)[0].map((q) => [q.u0, q.u1]).flat(), b0 = Math.min(...br) - 40, b1 = Math.max(...br) + 40, bz = kurz.length && kurz.some((q) => q.z0 < 1000) ? 900 : 1300
  kap.push({
    titel: kabel.length ? 'Kontrolle, Foto, dann schaut der Betrieb' : 'Kontrolle', dauer: 7, kamera: raum, farbig: alt,
    text: `Ein gerades Brett quer über die Latten halten: Es liegt überall an, sonst bekommt die Wand Wellen. Klötze herausziehen.${kabel.length ? ' Kein Kabel liegt vor einer Latte, dort würde es später angeschraubt. Alles mit Zollstock fotografieren, bevor der Gipskarton kommt.' : ' Die OSB hat keine weiteren Löcher bekommen.'}`,
    schnur: { a: P(b0, dick + 11, bz), b: P(b1, dick + 11, bz), breit: 20, holz: 100, ab: 0.8 },
    fahnen: [{ an: P((b0 + b1) / 2, dick, bz), text: 'Brett liegt überall an', dx: 60, dy: -80, ab: 1.4 }],
  })
  return { kapitel: kap }
}

/** Kabel in der Ebene: Plätze anzeichnen, Schellen, ein Kapitel je Kabel, Enden */
function leitungsKapitel(w, g, exp, { raum, alt, raus, frei, linie, chip }) {
  const { P, T, kabel, schellen, plaetze, raeume, dick } = g
  const kreis = (u, z, ab) => Array.from({ length: 20 }, (_, i) => [i, i + 1].map((v) => P(u + 34 * Math.cos((v * Math.PI) / 10), 3, z + 34 * Math.sin((v * Math.PI) / 10)))).map(([a, b]) => ({ a, b, breit: 3, ab }))
  const zurRechten = w.richt(1, 0, 0)
  const legen = (k, start, dauer) => ({ b: k.b, start, dauer: 0.5, von: raus(260), kurve: {
    laenge: k.l,
    f: (s, rest) => { // noch nicht befestigtes Kabel hängt in den Raum; am Stück vor der Nachbarwand in deren Richtung
      const v = Math.max(0, s - (k.l - rest)), t = 330 * (1 - Math.exp(-((v / 260) ** 2))), p = k.at(s), q = T(p)
      const r = q[1] > 120 && k.um ? plus(zurRechten.map((c) => c * t * (raeume.find((c) => c.x0 < q[0] + 300 && c.x1 > q[0] - 300) || raeume[0]).ab.r), [0, 0, -t * 0.35]) : raus(t, -t * 0.35)
      return plus(p, r)
    },
    stationen: [{ start: start + 0.6, dauer, von: k.l, bis: 0 }],
  } })
  const buegel = (l, start, takt) => l.map((q, i) => ({ b: q.b, teil: 'deckel', start: start + i * takt, dauer: 0.45, von: q.weg.map((v) => v * 38) }))
  const leiter = (c, x) => { // Bockleiter mit einer Person, neben der Arbeitsstelle
    const u = frei(c, x)
    return { leitern: [[1250, 860], [470, 840]].map(([t, o]) => ({ a: P(u, t, ROH), b: P(u, o, ROH + 1250), quer: w.richt(1, 0, 0) })), personen: [{ nr: 1, pos: P(u, 930, ROH + 840), blick: P(x, 0, ROH + 840) }] }
  }
  const hier = schellen.filter((q) => q.hier), langes = kabel.flatMap((k) => k.steig).filter((q) => q.hier).sort((a, b) => b.schellen.length - a.schellen.length)[0], reihe = langes.schellen.slice().sort((a, b) => b.p[2] - a.p[2])
  const erste = reihe.slice().sort((a, b) => Math.abs(a.p[2] - 1500) - Math.abs(b.p[2] - 1500))[0], rest = schellen.filter((q) => q !== erste), takt = Math.min(0.3, 6 / rest.length)
  const ow = hier.filter((q) => q.oben).sort((a, b) => a.p[0] - b.p[0]), seite = Math.sign(T(plus(erste.m, erste.weg, 10))[0] - erste.p[0]) || 1
  const gr = Math.max(...reihe.slice(1).map((q, i) => reihe[i].p[2] - q.p[2])), langK = langes.k
  /** Kamera so, dass das Kabel samt beiden Enden im Bild ist */
  const blick = (k) => {
    if (k.loch && k.typ !== 'direkt') { // vom Raum auf die Wand mit dem Loch, das andere Ende liegt um die Ecke
      const h = k.at(0), a = exp.module.find((c) => c.id === k.enden[0].platz.modul).aussen, q = [-a[1], a[0]], s = Math.sign((k.at(k.l)[0] - h[0]) * q[0] + (k.at(k.l)[1] - h[1]) * q[1]) || 1
      const von = (rein, seite, z) => [h[0] - a[0] * rein + q[0] * s * seite, h[1] - a[1] * rein + q[1] * s * seite, z]
      return { pos: von(3500, 250, 2000), ziel: von(300, 1150, 1850), hochkant: { pos: von(3700, 200, 1950), ziel: von(300, 950, 1700) } }
    }
    const q = k.p.map(T).filter((p) => p[1] < 400), a = Math.min(...q.map((p) => p[0])), b = Math.max(...q.map((p) => p[0]))
    if (k.um) { const s = Math.abs(a - k.enden.find((c) => c.q[1] < 400).q[0]) > Math.abs(b - k.enden.find((c) => c.q[1] < 400).q[0]) ? 1 : -1, e = s > 0 ? a : b; return { pos: P(e + s * 3000, 3300, 1900), ziel: P(e + s * 250, 350, 1500) } }
    const c = (a + b) / 2, d = Math.max(3700, (b - a) * 1.7 + 1500); return { pos: P(c + 400, d, 1650), ziel: P(c, 0, 1400) }
  }
  /** Weg in den Raum an der Wand, an der die Schelle sitzt (um die Hausecke ist das eine andere) */
  const vorWand = (q) => { if (q.hier) return raus(210); const l = q.k.steig.find((c) => c.schellen.includes(q)), a = l ? exp.module.find((c) => c.id === l.latte.modul).aussen : null; return a ? [-a[0] * 210, -a[1] * 210, 0] : q.weg.map((v) => v * 210) }
  const kap = [], hoch = (z) => `${cm(z - ROH)} cm`, markiert = plaetze.filter((p) => p.hier)
  markiert.forEach((p, i) => {
    const d = 1350 + p.z * 0.6, u = p.neben, l = p.dosen[p.n - 1]
    kap.push({
      titel: `Platz „${p.name}“ anzeichnen`, dauer: 6 + p.n * 0.5, kamera: { pos: P(p.u + 380, d, p.z * 0.75 + 480), ziel: P(p.u + 20, 0, p.z * 0.6 + 140) }, farbig: alt,
      text: `${i ? '' : 'Kabel verlegt ihr nur, wenn euer Elektrobetrieb das vorher zugesagt hat. '}${p.n > 1 ? `${gross(zahl(p.n))} Kreise` : 'Einen Kreis'} auf die OSB zeichnen: ${p.geraete}. Mitte ${hoch(p.z)} über der Rohplatte${p.n > 1 ? `, der ${u.li ? 'linke' : 'rechte'} Kreis` : ' und'} ${cm(Math.abs(u.b - u.a))} cm ${u.li ? 'rechts' : 'links'} von ${u.q.modul === w.modul ? `Latte ${u.q.nr}` : `Latte ${u.q.nr} in ${u.q.modul}`}.${i ? '' : ' Nur zeichnen, nicht bohren: Die Dosen kommen erst mit dem Gipskarton.'}`,
      schnur: p.dosen.flatMap((v, j) => kreis(v, p.z, 0.8 + j * 0.4)),
      masse: [{ a: P(l + 70, 5, ROH), b: P(l + 70, 5, p.z), text: hoch(p.z), dx: 62, ab: 2 }, { a: P(u.a, 5, p.z + 70), b: P(u.b, 5, p.z + 70), text: `${cm(Math.abs(u.b - u.a))} cm`, dy: -18, ab: 2.8 }, ...(p.n > 1 ? [{ a: P(p.dosen[0], 5, p.z - 70), b: P(p.dosen[1], 5, p.z - 70), text: `${cm(71)} cm`, dy: 22, ab: 3.6 }] : [])],
    })
  })
  const mr = [...reihe.keys()].slice(1).map((i) => [reihe[i - 1], reihe[i]]).sort((a, b) => b[0].p[2] - b[1].p[2] - (a[0].p[2] - a[1].p[2]))[0] || [reihe[0], reihe[0]]
  kap.push({
    titel: 'So sitzt eine Kabelschelle', dauer: 7.5, kamera: { pos: P(erste.p[0] + seite * 210, 300, erste.p[2] + 70), ziel: erste.m }, farbig: alt,
    text: `Erst nur das Unterteil (${chip(erste.b)}) seitlich an die Latte: anhalten und mit einer Schraube 3,5 × 25 festziehen (Bit TX 15). Der Bügel bleibt noch ab. Die Schelle muss frei von Halogen sein und Kabel von 8 bis 12 mm fassen.`,
    bewegungen: [{ b: erste.b, teil: 'unten', start: 0.6, dauer: 1.3, von: erste.weg.map((v) => v * 130) }, { b: erste.b, teil: 'schraube', start: 2.8, dauer: 1.6, von: erste.weg.map((v) => v * 75) }],
    fahnen: [{ an: erste.m, text: 'Unterteil', chip: chip(erste.b), dx: -110, dy: -80, ab: 1.9 }, { an: plus(erste.m, erste.weg, -4), text: 'Schraube 3,5 × 25', dx: 110, dy: 80, ab: 4.4 }],
  }, {
    titel: `Alle ${schellen.length} Schellen setzen`, dauer: 1 + rest.length * takt + 2.4, kamera: raum, farbig: alt,
    text: `An den Latten höchstens ${cm(Math.ceil(gr / 50) * 50)} cm Abstand.${ow.length ? ' Ganz oben sitzen sie an der OSB, im Streifen über den Latten: Nur dort ist das Rähm dahinter.' : ''}${kabel.some((k) => k.um) ? ' Oben geht es um die Hausecke weiter.' : ''} An keiner anderen Stelle in die OSB schrauben, sonst wird sie undicht. Alle Höhen stehen unter „Maße“, ein Zentimeter mehr oder weniger macht nichts.`,
    bewegungen: rest.flatMap((q, i) => [{ b: q.b, teil: 'unten', start: 0.6 + i * takt, dauer: 0.6, von: plus(vorWand(q), q.weg, 15) }, { b: q.b, teil: 'schraube', start: 1.3 + i * takt, dauer: 0.4, von: q.weg.map((v) => v * 60) }]),
    masse: [{ a: mr[0].m, b: mr[1].m, text: `${cm(mr[0].p[2] - mr[1].p[2])} cm`, dx: 60, ab: 4 }],
    fahnen: ow.length ? [{ an: ow[0].m, text: 'an der OSB, Rähm dahinter', chip: chip(ow[0].b), dx: 60, dy: 90, ab: 5 }] : [],
  })
  const dose = (c) => `„${c.platz.name}“${c.platz.n > 1 ? `, Dose ${c.dose} von links` : ''}`, an = (k, i) => (k.steig[i] || k.steig[0]).name
  const weg = (k) => ({
    decke: () => `Am Platz ${dose(k.enden[0])} beginnen, neben ${an(k, 0)} nach oben und dort in den Raum. Der Rest hängt auf der Rolle, bis die Decke dran ist.`,
    ecke: () => `Am Platz ${dose(k.enden[0])} beginnen, neben ${an(k, 0)} nach oben und über den Latten zur Ecke. Nicht abschneiden: Die Rolle bleibt dort hängen, bis die Innenwand dran ist.`,
    verbindung: () => `Am Platz ${dose(k.enden[0])} beginnen, neben ${an(k, 0)} nach oben, über den Latten ${k.um ? 'um die Hausecke' : 'hinweg'} und neben ${an(k, 1)} hinunter zum Platz ${dose(k.enden[1])}.`,
    direkt: () => `Vom Platz ${dose(k.enden[0])} an ${an(k, 0)} entlang zum Platz ${dose(k.enden[1])}.`,
    loch: () => `Es kommt schon von draußen und hängt aufgerollt am Loch in ${k.enden[0].platz.modul}. Von dort neben ${an(k, 0)} nach oben, über die Haustür${k.um ? ' und um die Hausecke' : ''}, dann neben ${an(k, 1)} hinunter zum Platz ${dose(k.enden[1])}. Den Rest erst dort abschneiden.`,
    lochDirekt: () => `Es kommt schon von draußen und hängt aufgerollt am Loch. Von dort neben ${an(k, 0)} nach ${k.at(k.l)[2] < k.at(0)[2] ? 'unten' : 'oben'} bis zum Platz ${dose(k.enden[1])}. Den Rest erst dort abschneiden.`,
  })[k.loch ? (k.typ === 'direkt' ? 'lochDirekt' : 'loch') : k.typ]()
  const mitBogen = kabel.find((k) => k.typ !== 'direkt' && k.schellen.some((q) => q.hier && !q.oben))
  kabel.forEach((k, i) => {
    const c = plaetze.find((p) => p.name === k.enden[0].platz.name) || plaetze.find((p) => p.kabel.includes(k)), erst = k === mitBogen, x = (k.steig.find((q) => q.hier) || langes).schellen[0].p[0]
    kap.push({
      titel: `Kabel ${k.name} einlegen`, dauer: erst ? 8 : 8.6, kamera: blick(k), farbig: alt,
      text: `${k.name} (${chip(k.b)}, ${k.art}): ${k.zweck}. ${weg(k)}${i === 1 ? ' Immer senkrecht oder waagerecht, nie schräg: So weiß später jeder, wo Kabel liegen.' : ''}`,
      bewegungen: [legen(k, 0.4, erst ? 4.6 : 3.8), ...(erst ? [] : buegel(k.schellen, 5.2, Math.min(0.2, 2.6 / k.schellen.length)))], schnur: linie(k, erst ? 5.6 : 4.8),
      fahnen: [{ an: k.at(0), text: k.loch ? `${k.name} kommt hier von draußen` : `${k.name} beginnt hier`, chip: chip(k.b), dx: 110, dy: -70, ab: 0.4 }, { an: k.at(k.l), text: k.enden.length > 1 ? 'und endet hier' : 'Rolle hier aufhängen', dx: k.enden.length > 1 ? -90 : 40, dy: k.enden.length > 1 ? -90 : 110, ab: 5 }, ...(k.um && !k.loch ? [{ an: k.at(Array.from({ length: 200 }, (_, j) => (j / 199) * k.l).sort((p, q) => Math.abs(T(k.at(p))[1] - 900) - Math.abs(T(k.at(q))[1] - 900))[0]), text: `hier weiter zu Wand ${(k.enden.find((c) => c.q[1] > 400) || { platz: {} }).platz.modul || ''}`.trim(), dx: 0, dy: 90, ab: 2.5 }] : [])],
      ...(k.typ === 'direkt' || k.um ? {} : leiter(c.raum, x)),
    })
    if (!erst) return
    const s = k.steig.find((q) => q.hier), ns = s.schellen.slice().sort((a, b) => b.p[2] - a.p[2])[0], re = s.links ? -1 : 1
    kap.push({
      titel: k.typ === 'decke' ? 'Oben über der Latte in den Raum, Bügel zu' : 'Oben über die Latte, Bügel zu', dauer: 7.5, kamera: { pos: P(ns.p[0] + re * 330, 780, ns.p[2] - 180), ziel: P(ns.p[0] - re * 60, 0, ns.p[2] + 20) }, farbig: alt,
      text: `${k.typ === 'decke' ? 'Das Kabel biegt erst über dem Lattenende ab' : 'Das Kabel läuft über dem Lattenende vorbei'}, nie vor der Latte. Der Bogen ist mindestens so rund wie der Rand einer Kaffeetasse (Radius ${cm(k.d * 4)} cm). Dann jeden Bügel zudrücken, bis er hörbar einrastet.`,
      bewegungen: k.schellen.slice().sort((a, b) => weit(a.m, ns.m) - weit(b.m, ns.m)).map((q, j) => ({ b: q.b, teil: 'deckel', start: 0.8 + Math.min(j, 2) * 1.3 + Math.max(0, j - 2) * Math.min(0.35, 2.5 / k.schellen.length), dauer: 0.7, von: q.weg.map((v) => v * 45) })),
      fahnen: [{ an: ns.m, text: 'Bügel rastet ein', chip: chip(ns.b), dx: re * 100, dy: 90, ab: 1.6 }],
    })
  })
  const p = markiert[0] || plaetze[0], ende = p.kabel.map((k) => ({ k, c: k.enden.find((c) => c.platz.name === p.name) })).sort((a, b) => a.c.q[0] - b.c.q[0]), lang = Math.round(ende[0].c.q[1] - dick), l1 = p.dosen[p.n - 1]
  kap.push({
    titel: 'Enden kürzen und beschriften', dauer: 7, kamera: { pos: P(p.u + 560, 1050, p.z + 420), ziel: P(p.u + 20, 60, p.z + 20) }, farbig: alt,
    text: `Jedes Kabel steht ${cm(lang)} cm vor den Latten und wird dort abgeschnitten${plaetze.length > 1 ? ', an jedem Platz gleich' : ''}. Mit Klebeband beschriften, hier zum Beispiel ${reihung(ende.map((q) => `${w.modul} ${q.k.name}`))}. Kommt die Platte davor, findet ihr sonst nichts wieder.`,
    masse: [{ a: P(l1 + 50, dick, p.z), b: P(l1 + 50, dick + lang, p.z), text: `${cm(lang)} cm`, dy: 30, ab: 1 }],
    fahnen: ende.map(({ k, c }, i, l) => ({ an: c.p, text: k.name, chip: chip(k.b), dx: (i - (l.length - 1) / 2) * 130, dy: i % 2 ? -150 : -90, ab: 2 + i * 0.6 })),
  })
  return kap
}
