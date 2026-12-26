/**
 * Drehbuch Installationsebene der Außenwände (wand.installationsebene): Latten auf den Ständern, Kabel dazwischen. Gilt für jede
 * Außenwand, deren Latten (ILA) im Export stehen. Lage, Schrauben, Kabelwege und Schellen kommen aus dem Export, Zweck und Geräte
 * aus den Handgriffen (hsb_installationsebene.py).
 */
import { cm } from './stepPlan.js'
import { box, cm2 } from './regieHilfe.js'
import { kabelWeg } from './elektroRegie.js'
import { ZAHL, reihung } from './gkRegie.js'

const ROH = -15
const plus = (a, b, f = 1) => a.map((v, i) => v + b[i] * f)
const gross = (t) => String(t).replace(/^./, (c) => c.toUpperCase())
const nummer = (k) => +(k.name.match(/\d+/) || [0])[0]

/** Alles für Drehbuch und Zeichnung, in Wandkoordinaten u (von innen gesehen von links), t = Abstand vor der OSB, z */
export function ebeneVon(w, step, exp) {
  const im = (...r) => w.rolle(...r).filter((q) => q.b.schritt === step.id)
  const latten = im('ILA').map((q, i) => ({ ...q, u: (q.u0 + q.u1) / 2, l: q.z1 - q.z0, i })), osb = Math.min(...latten.map((q) => q.s0)), vorn = Math.max(...latten.map((q) => q.s1))
  const T = (p) => { const [u, s, z] = w.Q(p); return [u, s - osb, z] }, P = (u, t, z) => w.P(u, osb + t, z)
  const schrauben = im('ILS'), band = im('ILB'), hoelzer = exp.bauteile.filter((b) => b.lage && /^W\d+$/.test(b.modul) && /^(ES|AS|ST|KS|TR|CB|CT|HD|SL)$/.test(b.rolle)).map(w.ort).filter((q) => q.s0 < 20 && q.s1 > w.tief - 20)
  for (const q of latten) {
    q.s = schrauben.find((c) => Math.abs((c.u0 + c.u1) / 2 - q.u) < 5 && c.z0 > q.z0 - 5 && c.z1 < q.z1 + 5)
    q.koepfe = q.s.b.familie.orte.map((o, n) => ({ n, p: o.slice(1, 4), z: o[3] })).sort((a, b) => a.z - b.z)
    q.band = band.find((c) => Math.abs(c.u0 + c.u1 - 2 * q.u) < 10)
    q.holz = hoelzer.some((h) => h.u0 < q.u && h.u1 > q.u && h.z0 < q.z0 + 500 && h.z1 > q.z0 + 100)
  }
  const ganz = latten.filter((q) => q.l > 2000), kurz = latten.filter((q) => q.l <= 2000), lo = Math.min(...latten.map((q) => q.u)), hi = Math.max(...latten.map((q) => q.u))
  // Raumecken: Querwände, die an diese Wandseite stoßen; an einer Außenwand zählt deren OSB (15 mm)
  const ecken = exp.module.filter((m) => /^W\d/.test(m.id) && m.id !== w.modul).flatMap((m) => {
    const q = exp.bauteile.filter((b) => b.modul === m.id && b.lage && b.rolle === 'BP').map((b) => { const { lo: a, hi: c } = box(b), p = [w.Q(a), w.Q(c)]; return [0, 1].map((i) => [Math.min(p[0][i], p[1][i]), Math.max(p[0][i], p[1][i])]) })
    if (!q.length) return []
    const u = [Math.min(...q.map((e) => e[0][0])), Math.max(...q.map((e) => e[0][1]))], s = [Math.min(...q.map((e) => e[1][0])), Math.max(...q.map((e) => e[1][1]))]
    if (u[1] - u[0] > 400 || s[1] < w.tief + 500 || s[0] > w.tief + 60) return []
    const aussen = m.art === 'AW' ? 15 : 0
    return [{ u: u[1] + aussen, r: 1, m }, { u: u[0] - aussen, r: -1, m }]
  })
  const links = ecken.filter((q) => q.r > 0 && q.u < lo).sort((a, b) => b.u - a.u)[0], rechts = ecken.filter((q) => q.r < 0 && q.u > hi).sort((a, b) => a.u - b.u)[0]
  const ab = !rechts || (links && lo - links.u <= rechts.u - hi) ? links : rechts
  const texte = (step.montage && step.montage.handgriffe) || [], kabel = im('ELK').map((q) => kabelWeg(q.b, exp)).sort((a, b) => nummer(a) - nummer(b))
  const schellen = im('ELH').map(({ b }) => {
    const o = b.familie.orte[0], m = o.slice(1, 4), k = kabel.find((c) => (b.hinweise || []).concat(b.zuschnitt || []).some((t) => t === `für ${c.name}`)) || naechstes(kabel, m), p = T(m)
    let s = 0, d = 1e9; for (let v = 0; v <= k.l; v += 5) { const e = Math.hypot(...plus(k.at(v), m, -1)); if (e < d) { d = e; s = v } }
    return { b, m, p, k, s, weg: o.slice(4, 7), quer: o.slice(10, 13), oben: p[2] > ganz[0].z1 }
  }).sort((a, b) => nummer(a.k) - nummer(b.k) || a.s - b.s)
  for (const k of kabel) { k.schellen = schellen.filter((q) => q.k === k); k.zweck = ((texte.find((t) => t.startsWith(`${k.name} einlegen`)) || '').match(/\): (.*?)\. Jeden/) || [])[1] || ''; k.dose = T(k.at(0)); k.ende = T(k.at(k.l)) }
  // Ein Platz = alle Dosen; je Kabel ist seine bekannt, die übrigen liegen im Raster 71 mm bis zum Kabel ganz außen
  const us = kabel.map((k) => k.dose[0]).sort((a, b) => a - b), geraete = ((texte.find((t) => t.startsWith('Dosenplatz')) || '').match(/: (.*?), Dosenmitte/) || [])[1] || ''
  const dosen = us.length ? Array.from({ length: Math.round((us[us.length - 1] - us[0]) / 71) + 1 }, (_, i) => us[0] + i * 71) : []
  return { P, T, osb, dick: vorn - osb, latten, ganz, kurz, band, schrauben, lo, hi, ab, kabel, schellen, dosen, zd: kabel.length ? kabel[0].dose[2] : 0, geraete, breit: latten[0].u1 - latten[0].u0,
    von: (u) => Math.abs(u - ab.u), eckText: ab.m.art === 'AW' ? 'der Raumecke' : `der Innenwand ${ab.m.id}`, staender: hoelzer }
}
const naechstes = (kabel, m) => kabel.map((k) => { let d = 1e9; for (let s = 0; s <= k.l; s += 5) d = Math.min(d, Math.hypot(...plus(k.at(s), m, -1))); return { k, d } }).sort((a, b) => a.d - b.d)[0].k

export function installationsebene(w, im, step, exp) {
  const g = ebeneVon(w, step, exp), { P, latten, ganz, kurz, kabel, schellen, dosen, ab, dick, breit } = g, raus = (t, z = 0) => w.richt(0, t, z), n = latten.length
  const alt = w.teile.filter((b) => b.schritt !== step.id && b.rolle !== 'STW'), chip = (b) => b.buchstabe, L = latten[0].b.buchstabe, F = latten[0].s.b.buchstabe
  const x0 = Math.min(g.lo, ab.u), x1 = Math.max(g.hi, ab.u), m = (x0 + x1) / 2, r = ab.r
  const raum = { pos: P(m - r * 300, 4700, 1700), ziel: P(m + r * 250, 0, 1330) }, frei = (r > 0 ? x1 : x0) + r * 520 // neben der Arbeit stehen, nicht davor
  const klotz = (q, ab = 0) => [[ROH, 65], [65, q.z0]].map(([a, b]) => ({ a: P(q.u, 31, a), b: P(q.u, 31, b - 1), breit: 60, holz: 60, ab }))
  const mann = (nr, u, t, bu) => ({ nr, pos: P(u, t, ROH), blick: P(bu, 0, ROH) })
  const riss = (q, a = 0) => [[q.u0, q.z0, q.u0, q.z1], [q.u1, q.z0, q.u1, q.z1], [q.u0, q.z1, q.u1, q.z1], [q.u0, q.z0, q.u1, q.z0]].map(([a0, z0, b0, z1]) => ({ a: P(a0, 3, z0), b: P(b0, 3, z1), breit: 7, ab: a }))
  const linie = (k, a = 0, br = 13) => k.p.slice(1).map((p, i) => ({ a: plus(k.p[i], raus(5)), b: plus(p, raus(5)), breit: br, rund: true, ab: a })).filter((s) => Math.hypot(...plus(s.b, s.a, -1)) > 60)
  const kap = [{
    titel: 'Überblick', dauer: 7.5, kamera: raum, farbig: alt,
    text: `${gross(ZAHL[n] || n)} Latten 40 × 60 (${L}) kommen senkrecht vor die OSB. An ihnen hängt später der Gipskarton. Dahinter bleiben ${cm(dick)} cm Platz für ${kabel.length ? `${ZAHL[kabel.length]} Kabel` : 'Kabel'}. So muss niemand die luftdichte OSB für eine Leitung aufschneiden.${ab.m.art !== 'AW' ? ` Die andere Seite der Innenwand ${ab.m.id} ist noch in Arbeit.` : ''}`,
    schnur: [...latten.flatMap((q, i) => riss(q, 0.8 + i * 0.4)), ...kabel.flatMap((k, i) => linie(k, 3.4 + i * 0.7))],
    fahnen: [...latten.map((q, i) => ({ an: P(q.u, 0, q.l > 2000 ? 1750 : (q.z0 + q.z1) / 2), text: String(i + 1), dx: 0, dy: 0, ab: 0.9 + i * 0.4 })), ...(dosen.length ? [{ an: P((dosen[0] + dosen[dosen.length - 1]) / 2, 0, g.zd), text: g.geraete, dx: 90, dy: 70, ab: 5.6 }] : [])],
  }, {
    titel: 'Lattenmitten anzeichnen', dauer: 8, kamera: raum, farbig: alt,
    text: `Gemessen ab ${g.eckText}: ${reihung([...new Set(latten.map((q) => Math.round(g.von(q.u))))].sort((a, b) => a - b).map(cm2))} cm. Unten und oben anzeichnen und mit der Schlagschnur verbinden. Zur Kontrolle: Die Nagelreihen in der OSB zeigen, wo die Ständer stehen.`,
    schnur: ganz.map((q, i) => ({ a: P(q.u, 2, q.z0), b: P(q.u, 2, q.z1), ab: 1 + i * 0.9 })),
    masse: ganz.map((q, i) => ({ a: P(ab.u, 6, 700 + i * 380), b: P(q.u, 6, 700 + i * 380), text: `${cm2(Math.round(g.von(q.u)))} cm`, dy: -18, ab: 1.2 + i * 0.9 })),
    personen: [mann(1, frei, 700, m)],
  }]
  const bl = latten.find((q) => q.band)
  if (bl) kap.push({
    titel: 'Neben der Innenwand: erst Klebeband', dauer: 8, kamera: { pos: P(bl.u + r * 950, 1500, 1750), ziel: P(bl.u, 0, 1250) }, farbig: alt,
    text: `10 cm neben der Innenwand bleiben frei, dort kommt später deren Gipskarton hin. Hier steht hinter der OSB kein Ständer. Klebt zuerst einen Streifen Klebeband (${chip(bl.band.b)}) auf die Linie: Es dichtet die Schrauben ab, die gleich durch die OSB gehen.`,
    bewegungen: [{ b: bl.band.b, start: 2.2, dauer: 1.6, von: raus(200) }],
    masse: [{ a: P(ab.u, 8, 1500), b: P(ab.u + r * (Math.abs(bl.u - ab.u) - breit / 2), 8, 1500), text: `${cm(Math.abs(bl.u - ab.u) - breit / 2)} cm frei`, dy: -20, ab: 0.6 }],
    fahnen: [{ an: P(bl.u, 3, 1050), text: 'Klebeband 60 mm', chip: chip(bl.band.b), dx: r * 120, dy: 60, ab: 3.8 }],
  })
  const e = ganz.find((q) => !q.band && q.u0 > 40 && q.u1 < w.lang - 40) || ganz[0], er = e.u - ab.u > 0 === r > 0 ? r : 1, uk = e.z0, k0 = e.koepfe
  kap.push({
    titel: 'Latte auf Klötze stellen', dauer: 7, kamera: { pos: P(e.u + er * 620, 1250, 520), ziel: P(e.u, 0, 190) }, farbig: alt,
    text: `Die breite Seite liegt an der OSB, die Mitte auf eurer Linie. Unten zwei Klötze, zusammen ${cm(uk - ROH)} cm hoch: ein Rest Kantholz (8 cm) und ein Rest der 22er OSB. Die Latte ist ${cm(e.l)} cm lang, genau wie später die Gipskartonplatte.`,
    bewegungen: [{ b: e.b, start: 0.5, dauer: 1.7, von: raus(500) }],
    schnur: [{ a: P(e.u, 2, uk), b: P(e.u, 2, 900) }, ...klotz(e)],
    masse: [{ a: P(e.u + er * 60, 20, ROH), b: P(e.u + er * 60, 20, uk), text: `${cm(uk - ROH)} cm`, dx: er * 66, ab: 2.6 }],
    fahnen: [{ an: P(e.u, dick, 420), text: `Latte 40 × 60`, chip: L, dx: -er * 120, dy: -40, ab: 2.4 }],
  }, {
    titel: `${gross(ZAHL[k0.length])} Schrauben, die äußeren vorbohren`, dauer: 8, kamera: { pos: P(e.u + er * 420, 700, k0[0].z + 420), ziel: P(e.u, 0, k0[0].z + 220) }, farbig: alt,
    text: `Holzbauschrauben 6 × 100 (${F}, Bit TX 30) durch Latte und OSB in den Ständer. Die erste und die letzte sitzen ${cm(k0[0].z - uk)} cm vom Ende, dort mit 4 mm vorbohren, sonst reißt die Latte. Dazwischen höchstens ${cm(k0[1].z - k0[0].z)} cm. Bündig, nicht tiefer.`,
    bewegungen: k0.map((q, i) => ({ b: e.s.b, teil: q.n, start: 0.8 + i * 1.1, dauer: 0.9, von: raus(110) })),
    masse: [{ a: P(e.u + er * 32, dick, uk), b: P(e.u + er * 32, dick, k0[0].z), text: `${cm(k0[0].z - uk)} cm`, dx: er * 50, ab: 1.6 }, { a: P(e.u - er * 32, dick, k0[0].z), b: P(e.u - er * 32, dick, k0[1].z), text: `${cm(k0[1].z - k0[0].z)} cm`, dx: -er * 58, ab: 2.8 }],
  })
  const setze = (l, start, takt) => l.flatMap((q, i) => [{ b: q.b, start: start + i * takt, dauer: 0.9, von: raus(600) }, { b: q.s.b, start: start + i * takt + 1.1, dauer: 0.5, von: raus(90) }])
  const rest = ganz.filter((q) => q !== e), nr = (q) => latten.indexOf(q) + 1
  const stoss = rest.find((q) => q.u1 > w.lang + 5 || q.u0 < -5)
  if (rest.length) kap.push({
    titel: 'Die anderen langen Latten genauso', dauer: 1 + rest.length * 1.8 + 1.4, kamera: raum, farbig: alt,
    text: `Jede ${cm(rest[0].l)} cm lang, jede mit ${ZAHL[rest[0].koepfe.length]} Schrauben.${bl ? ` Latte ${nr(bl)} sitzt auf dem Klebeband: Unten greift eine Schraube in die Schwelle, die übrigen halten in der OSB, das genügt für diesen Streifen.` : ''}${stoss ? ` Latte ${nr(stoss)} steht genau dort, wo zwei Wandelemente zusammenstoßen.` : ''} Eine Person hält, die andere schraubt.`,
    bewegungen: setze(rest, 0.6, 1.8), fahnen: rest.map((q, i) => ({ an: P(q.u, dick, 1750), text: String(nr(q)), dx: 0, dy: 0, ab: 1.6 + i * 1.8 })),
    schnur: ganz.flatMap((q) => klotz(q)), personen: [mann(1, frei, 650, m), mann(2, frei + r * 750, 900, m)],
  })
  if (kurz.length) {
    const us = kurz.reduce((a, q) => a + q.u, 0) / kurz.length, u = kurz.filter((q) => q.z0 < 1000)[0], o = kurz.filter((q) => q.z0 >= 1000)[0], wo = u && o ? 'Unter und über' : u ? 'Unter' : 'Über'
    kap.push({
      titel: `${wo} dem Fenster`, dauer: 2.6 + kurz.length * 1.8, kamera: { pos: P(us + 500, 4500, 1700), ziel: P(us, 0, 1400) }, farbig: alt,
      text: `${wo} dem Fenster kommen kurze Stücke hin: ${reihung(kurz.map((q) => `${cm(q.l)} cm ${q.z0 < 1000 ? 'unten' : 'oben'} mit ${ZAHL[q.koepfe.length]} Schrauben`))}. Sie enden bündig mit der Fensteröffnung.${o ? ' Bei kurzen Stücken alle Löcher vorbohren.' : ''}`,
      bewegungen: setze(kurz, 0.6, 1.8), masse: kurz.map((q, i) => ({ a: P(q.u + 45, dick, q.z0), b: P(q.u + 45, dick, q.z1), text: `${cm(q.l)} cm`, dx: 62, ab: 1.6 + i * 1.8 })),
    })
  }
  if (kabel.length) kap.push(...leitungsKapitel(w, g, { r, raum, alt, raus, mann, linie, chip }))
  const quer = ganz.length > 1 ? [ganz[0], ganz[ganz.length - 1]] : [ganz[0], ganz[0]]
  kap.push({
    titel: kabel.length ? 'Kontrolle, Foto, dann schaut der Betrieb' : 'Kontrolle', dauer: 7, kamera: raum, farbig: alt,
    text: `Ein gerades Brett quer über die Latten halten: Es liegt überall an, sonst bekommt die Wand Wellen. Klötze herausziehen.${kabel.length ? ' Kein Kabel liegt vor einer Latte, dort würde es später angeschraubt. Alles mit Zollstock fotografieren, bevor der Gipskarton kommt.' : ' Die OSB hat keine weiteren Löcher bekommen.'}`,
    schnur: { a: P(quer[0].u0 - 40, dick + 11, 1300), b: P(quer[1].u1 + 40, dick + 11, 1300), breit: 20, holz: 100, ab: 0.8 },
    fahnen: [{ an: P((quer[0].u + quer[1].u) / 2, dick, 1300), text: 'Brett liegt überall an', dx: 60, dy: -80, ab: 1.4 }],
  })
  return { kapitel: kap }
}

/** Kabel in der Ebene: Platz anzeichnen, Schellen, ein Kapitel je Kabel, Enden */
function leitungsKapitel(w, g, { r, raus, alt, linie, chip }) {
  const { P, kabel, schellen, dosen, zd, dick } = g, d0 = dosen[0], d1 = dosen[dosen.length - 1], dm = (d0 + d1) / 2, nD = dosen.length
  const kreis = (u, ab) => Array.from({ length: 20 }, (_, i) => [i, i + 1].map((v) => P(u + 34 * Math.cos((v * Math.PI) / 10), 3, zd + 34 * Math.sin((v * Math.PI) / 10)))).map(([a, b]) => ({ a, b, breit: 3, ab }))
  const feld = { pos: P(dm - r * 700, 4300, 1650), ziel: P(dm + r * 150, 0, 1400) }
  const links = g.latten.filter((q) => q.u < d0 && q.l > 2000).sort((a, b) => b.u - a.u)[0]
  const legen = (k, start, dauer) => ({ b: k.b, start, dauer: 0.5, von: raus(260), kurve: {
    laenge: k.l,
    f: (s, rest) => { const v = Math.max(0, s - (k.l - rest)), t = 330 * (1 - Math.exp(-((v / 260) ** 2))); return plus(k.at(s), raus(t, -t * 0.35)) },
    stationen: [{ start: start + 0.6, dauer, von: k.l, bis: 0 }],
  } })
  const buegel = (l, start, takt) => l.map((q, i) => ({ b: q.b, teil: 'deckel', start: start + i * takt, dauer: 0.45, von: q.weg.map((v) => v * 38) }))
  const leiter = (x) => { // Bockleiter mit einer Person, neben der Arbeitsstelle
    const u = x + r * 750
    return { leitern: [[1250, 860], [470, 840]].map(([t, o]) => ({ a: P(u, t, ROH), b: P(u, o, ROH + 1250), quer: w.richt(1, 0, 0) })), personen: [{ nr: 1, pos: P(u, 930, ROH + 840), blick: P(x, 0, ROH + 840) }] }
  }
  const senk = schellen.filter((q) => !q.oben), oben = schellen.filter((q) => q.oben), erste = senk.filter((q) => q.k === kabel[0]).sort((a, b) => Math.abs(a.p[2] - 1500) - Math.abs(b.p[2] - 1500))[0], rest = schellen.filter((q) => q !== erste), takt = Math.min(0.3, 6 / rest.length)
  const reihe = senk.filter((q) => q.k === kabel[0]).sort((a, b) => b.p[2] - a.p[2]), ow = oben.sort((a, b) => a.p[0] - b.p[0]), seite = Math.sign(g.T(plus(erste.m, erste.weg, 10))[0] - erste.p[0]) || 1
  const gr = Math.max(...reihe.slice(1).map((q, i) => reihe[i].p[2] - q.p[2]))
  const bogen = (k) => k.schellen.filter((q) => q.p[2] < 2700).sort((a, b) => b.p[2] - a.p[2])[0]
  const ns = bogen(kabel[0]), aus = kabel.filter((k) => k !== kabel[0])
  const wo = (k) => { const l = k.schellen.filter((q) => !q.oben)[0]; return g.latten.indexOf(g.latten.filter((q) => q.l > 2000).sort((a, b) => Math.abs(a.u - l.p[0]) - Math.abs(b.u - l.p[0]))[0]) + 1 }
  return [{
    titel: 'Dosenplatz anzeichnen', dauer: 8, kamera: { pos: P(dm + 420, 1350, 850), ziel: P(dm + 20, 0, 420) }, farbig: alt,
    text: `Kabel verlegt ihr nur, wenn euer Elektrobetrieb das vorher zugesagt hat. ${gross(ZAHL[nD] || nD)} Kreise auf die OSB zeichnen, nur zeichnen, nicht bohren: ${g.geraete}. Die Mitte liegt ${cm(zd - ROH)} cm über der Rohplatte, die Dosen kommen erst mit dem Gipskarton.`,
    schnur: dosen.flatMap((u, i) => kreis(u, 0.8 + i * 0.4)),
    masse: [{ a: P(d1 + 70, 5, ROH), b: P(d1 + 70, 5, zd), text: `${cm(zd - ROH)} cm`, dx: 62, ab: 2.6 }, { a: P(links.u1, 5, zd + 70), b: P(d0, 5, zd + 70), text: `${cm(d0 - links.u1)} cm`, dy: -18, ab: 3.4 }, { a: P(dosen[nD - 2], 5, zd + 70), b: P(d1, 5, zd + 70), text: `${cm(d1 - dosen[nD - 2])} cm`, dy: -18, ab: 4.2 }],
  }, {
    titel: 'So sitzt eine Kabelschelle', dauer: 7.5, kamera: { pos: P(erste.p[0] + seite * 210, 300, erste.p[2] + 70), ziel: erste.m }, farbig: alt,
    text: `Erst nur das Unterteil (${chip(erste.b)}) seitlich an die Latte: anhalten und mit einer Schraube 3,5 × 25 festziehen (Bit TX 15). Der Bügel bleibt noch ab. Die Schelle muss frei von Halogen sein und Kabel von 8 bis 12 mm fassen.`,
    bewegungen: [{ b: erste.b, teil: 'unten', start: 0.6, dauer: 1.3, von: erste.weg.map((v) => v * 130) }, { b: erste.b, teil: 'schraube', start: 2.8, dauer: 1.6, von: erste.weg.map((v) => v * 75) }],
    fahnen: [{ an: erste.m, text: 'Unterteil', chip: chip(erste.b), dx: -110, dy: -80, ab: 1.9 }, { an: plus(erste.m, erste.weg, -4), text: 'Schraube 3,5 × 25', dx: 110, dy: 80, ab: 4.4 }],
  }, {
    titel: `Alle ${schellen.length} Schellen setzen`, dauer: 1 + rest.length * takt + 2.4, kamera: feld, farbig: alt,
    text: `An den Latten höchstens ${cm(Math.ceil(gr / 50) * 50)} cm Abstand.${ow.length ? ' Ganz oben sitzen sie an der OSB, im Streifen über den Latten: Nur dort ist das Rähm dahinter.' : ''} An keiner anderen Stelle in die OSB schrauben, sonst wird sie undicht. Alle Höhen stehen unter „Maße“, ein Zentimeter mehr oder weniger macht nichts.`,
    bewegungen: rest.flatMap((q, i) => [{ b: q.b, teil: 'unten', start: 0.6 + i * takt, dauer: 0.6, von: plus(raus(210), q.weg, 15) }, { b: q.b, teil: 'schraube', start: 1.3 + i * takt, dauer: 0.4, von: q.weg.map((v) => v * 60) }]),
    masse: [{ a: reihe[2].m, b: reihe[3].m, text: `${cm(reihe[2].p[2] - reihe[3].p[2])} cm`, dx: 60, ab: 4 }],
    fahnen: ow.length ? [{ an: ow[0].m, text: 'an der OSB, Rähm dahinter', chip: chip(ow[0].b), dx: 60, dy: 90, ab: 5 }] : [],
    ...leiter(links.u),
  }, {
    titel: `Kabel ${kabel[0].name} einlegen`, dauer: 8, kamera: feld, farbig: alt,
    text: `${kabel[0].name} (${chip(kabel[0].b)}, ${kabel[0].art}): ${kabel[0].zweck}. Unten beginnen, neben Latte ${wo(kabel[0])} nach oben und über den Latten zur Ecke. Nicht abschneiden: Die Rolle bleibt dort hängen, bis die Innenwand dran ist.`,
    bewegungen: [legen(kabel[0], 0.4, 4.6)], schnur: linie(kabel[0], 5.6),
    fahnen: [{ an: kabel[0].at(0), text: `${kabel[0].name} beginnt hier`, chip: chip(kabel[0].b), dx: 110, dy: -70, ab: 0.4 }, { an: kabel[0].at(kabel[0].l), text: 'Rolle hier aufhängen', dx: 40, dy: 110, ab: 5.8 }], ...leiter(links.u),
  }, {
    titel: 'Oben über die Latte, Bügel zu', dauer: 7.5, kamera: { pos: P(ns.p[0] + 330, 780, ns.p[2] - 180), ziel: P(ns.p[0] - 60, 0, ns.p[2] + 20) }, farbig: alt,
    text: `Das Kabel läuft über dem Lattenende vorbei, nie vor der Latte. Der Bogen ist mindestens so rund wie der Rand einer Kaffeetasse (Radius ${cm(kabel[0].d * 4)} cm). Dann jeden Bügel zudrücken, bis er hörbar einrastet.`,
    bewegungen: kabel[0].schellen.slice().sort((a, b) => Math.hypot(...plus(a.m, ns.m, -1)) - Math.hypot(...plus(b.m, ns.m, -1))).map((q, i) => ({ b: q.b, teil: 'deckel', start: 0.8 + Math.min(i, 2) * 1.3 + Math.max(0, i - 2) * 0.35, dauer: 0.7, von: q.weg.map((v) => v * 45) })),
    fahnen: [{ an: ns.m, text: 'Bügel rastet ein', chip: chip(ns.b), dx: 100, dy: 90, ab: 1.6 }],
  }, ...aus.map((k) => ({
    titel: `Kabel ${k.name}: von der Decke zur Dose`, dauer: 8, kamera: feld, farbig: alt,
    text: `${k.name} (${chip(k.b)}, ${k.art}): ${k.zweck}. Neben Latte ${wo(k)} senkrecht und auf Dosenhöhe waagerecht, nie schräg: So weiß später jeder, wo Kabel liegen. Oben hängt der Rest auf der Rolle, bis die Kabel unter der Decke dran sind.`,
    bewegungen: [legen(k, 0.4, 3.8), ...buegel(k.schellen, 5.2, 0.2)], schnur: linie(k, 4.8),
    fahnen: [{ an: k.at(0), text: `${k.name} beginnt hier`, chip: chip(k.b), dx: -110, dy: -70, ab: 0.4 }], ...leiter(k.schellen.filter((q) => !q.oben)[0].p[0]),
  })), {
    titel: 'Enden kürzen und beschriften', dauer: 7, kamera: { pos: P(dm + 560, 1050, zd + 420), ziel: P(dm + 20, 60, zd + 20) }, farbig: alt,
    text: `Jedes Kabel steht ${cm(Math.round(kabel[0].dose[1] - dick))} cm vor den Latten und wird dort abgeschnitten. Mit Klebeband beschriften: ${reihung(kabel.map((k) => `${w.modul} ${k.name}`))}. Kommt die Platte davor, findet ihr sonst nichts wieder.`,
    masse: [{ a: P(d1 + 50, dick, zd), b: P(d1 + 50, kabel[0].dose[1], zd), text: `${cm(Math.round(kabel[0].dose[1] - dick))} cm`, dy: 30, ab: 1 }],
    fahnen: kabel.slice().sort((a, b) => a.dose[0] - b.dose[0]).map((k, i, l) => ({ an: k.at(0), text: k.name, chip: chip(k.b), dx: (i - (l.length - 1) / 2) * 130, dy: i % 2 ? -150 : -90, ab: 2 + i * 0.6 })),
  }]
}
