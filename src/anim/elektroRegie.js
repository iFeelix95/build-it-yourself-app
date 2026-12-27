/**
 * Drehbuch Elektroleitungen in den Innenwänden (wand.leitungen): Kerben im Rähm, Kabelschellen, Kabel und die Dosen der schon
 * beplankten Wandseite. Die Dosen der offenen Seite folgen beim Schließen (gkRegie.js). Gilt für jede Innenwand: Kabelwege,
 * Schellen, Kerben und Dosen kommen aus dem Export, Zweck und Geräte aus den Handgriffen (hsb_elektro.py).
 */
import { cm } from './stepPlan.js'
import { bogen } from './bauBild.js'
import { RAHMEN, ZAHL, dosenKapitel, reihung, wandSeite } from './gkRegie.js'

const ROH = -15
const plus = (a, b, f = 1) => a.map((v, i) => v + b[i] * f)

/** Weg eines Kabels in Revit-mm: at(s) = Punkt nach s mm, l = Länge */
export function kabelWeg(b, exp) {
  const o = b.familie.orte[0], k = exp.familien[o[0]].koerper[0], ax = [4, 7, 10].map((i) => o.slice(i, i + 3))
  const p = bogen(k.rohr, k.radius).map((q) => [0, 1, 2].map((i) => o[1 + i] + ax[0][i] * q[0] + ax[1][i] * q[1] + ax[2][i] * q[2])), lauf = [0]
  for (let i = 1; i < p.length; i++) lauf.push(lauf[i - 1] + Math.hypot(...plus(p[i], p[i - 1], -1)))
  const l = lauf[lauf.length - 1]
  return { b, name: (o[0].match(/K\d+$/) || ['Kabel'])[0], art: /^CAT/.test(o[0]) ? 'Netzwerkkabel' : /^JY/.test(o[0]) ? '4 dünne Adern' : `${o[0].match(/^NYM-(\d)/)[1]} ${/^NYM-\dG/.test(o[0]) ? 'dicke ' : ''}Adern`, p, l, d: k.d,
    at(s) { const t = Math.min(l, Math.max(0, s)); let i = 1; while (i < p.length - 1 && lauf[i] < t) i++; return plus(p[i - 1], plus(p[i], p[i - 1], -1), (t - lauf[i - 1]) / (lauf[i] - lauf[i - 1] || 1)) } }
}

const lfdVon = (exp, id) => (exp.schritte.find((s) => s.id === id) || {}).lfd ?? 0
const nummer = (k) => +(k.name.match(/\d+/) || [0])[0]

/** Offene Wandseite: von dort werden die Leitungen verlegt, die andere Seite trägt schon ihre Platten */
export function offeneSeite(w, exp) {
  const gk = w.rolle('GKP'), erste = gk.sort((a, b) => lfdVon(exp, a.b.schritt) - lfdVon(exp, b.b.schritt))[0]
  return !erste || erste.s0 < w.tief / 2
}

/** Kerben, die in diesem Schritt ins Rähm kommen, in den Koordinaten der Wandseite S */
export function kerbenVon(w, step, S) {
  return w.rolle('TP').flatMap(({ b }) => (b.kerben || []).filter((k) => k.schritt === step.id).map((k) => {
    const P = (u, v, t) => S.T(plus(plus(plus(b.lage.ursprung, b.lage.x, u), b.lage.y, v), b.lage.z, t)), a = P(k.u0, k.v0, k.w0), c = P(k.u1, k.v1, k.w1)
    return { b, x0: Math.min(a[0], c[0]), x1: Math.max(a[0], c[0]), x: (a[0] + c[0]) / 2, z0: Math.min(a[2], c[2]), z1: Math.max(a[2], c[2]), t: Math.max(a[1], c[1]), tief: Math.abs(a[1] - c[1]) }
  })).sort((a, b) => a.x - b.x)
}

/**
 * Dosenplätze beider Wandseiten, von links nach rechts von der offenen Seite aus. Übereinander sitzende Dosen einer Seite sind
 * ein Platz; jede Dose kennt die Kabel, die in ihr enden. `was` = Geräte laut Handgriff (gleiche Zählung in hsb_elektro.platzliste).
 */
export function plaetzeVon(w, exp) {
  const S = wandSeite(w, offeneSeite(w, exp)), kabel = w.rolle('ELK').map((q) => kabelWeg(q.b, exp)).sort((a, b) => nummer(a) - nummer(b))
  const texte = exp.schritte.filter((s) => s.modul === w.modul && s.vorlage === 'wand.leitungen').flatMap((s) => (s.montage && s.montage.handgriffe) || []), liste = texte.find((t) => t.startsWith('Dosenplätze')) || ''
  const was = [...liste.matchAll(/Platz \d+ = ([^;(.]*)/g)].map((q) => q[1].trim())
  for (const k of kabel) k.zweck = ((texte.find((t) => t.startsWith(`${k.name} einlegen`)) || '').match(/\): (.*?)\. Jeden/) || [])[1] || ''
  const dosen = w.rolle('ELD').map((q) => ({ b: q.b, p: S.T(q.b.familie.orte[0].slice(1, 4)), kabel: [] })).sort((a, b) => a.p[0] - b.p[0]), plaetze = []
  for (const d of dosen) {
    const offen = d.p[1] > -w.tief / 2, g = plaetze.find((q) => q.offen === offen && d.p[0] - q.dosen[q.dosen.length - 1].p[0] < 120)
    if (g) g.dosen.push(d); else plaetze.push({ offen, dosen: [d], enden: [] })
  }
  const lose = []
  for (const k of kabel) [k.at(0), k.at(k.l)].forEach((p, i) => {
    const q = S.T(p), d = dosen.map((c) => ({ c, a: Math.hypot(c.p[0] - q[0], c.p[2] - q[2]) + ((c.p[1] > -w.tief / 2) === (q[1] > -w.tief / 2) ? 0 : 1e4) })).sort((a, b) => a.a - b.a)[0]
    const e = { k, p, q, start: !i }, g = d && d.a < 60 && plaetze.find((c) => c.dosen.includes(d.c))
    if (g) { g.enden.push(e); d.c.kabel.push(k.name); e.platz = g } else { lose.push(e); e.ecke = q[2] < 2600 ? (q[0] < w.lang / 2 ? 'links' : 'rechts') : null }
    k[i ? 'ende' : 'anfang'] = e
  })
  plaetze.forEach((g, i) => {
    const xs = g.dosen.map((d) => d.p[0])
    g.nr = i + 1; g.name = `Platz ${i + 1}`; g.was = was.length === plaetze.length ? was[i] : ''; g.x0 = Math.min(...xs); g.x1 = Math.max(...xs); g.x = (g.x0 + g.x1) / 2
    g.reihen = [...new Set(g.dosen.map((d) => Math.round(d.p[2])))].sort((a, b) => b - a).map((z) => ({ z, dosen: g.dosen.filter((d) => Math.abs(d.p[2] - z) < 2) })); g.z = g.reihen[0].z
  })
  return { S, plaetze, kabel, lose, geraete: was }
}

/** Alles für Drehbuch und Zeichnung eines Leitungsschritts, von der offenen Wandseite aus gesehen */
export function leitungenVon(w, step, exp) {
  const { S, plaetze, kabel, lose } = plaetzeVon(w, exp)
  // Jede Schelle gehört zu dem Kabel, dessen Achse durch sie läuft; Reihenfolge = Weg des Kabels
  const schellen = w.rolle('ELH').filter((q) => q.b.schritt === step.id).map(({ b }) => {
    const o = b.familie.orte[0], m = o.slice(1, 4); let best = null
    for (const k of kabel) for (let s = 0; s <= k.l; s += 5) { const d = Math.hypot(...plus(k.at(s), m, -1)); if (!best || d < best.d) best = { d, k, s } }
    const p = S.T(m)
    return { b, m, weg: o.slice(4, 7), k: best.k, s: best.s, oben: p[2] > 2670, hinten: p[1] < -w.tief, p }
  }).sort((a, b) => nummer(a.k) - nummer(b.k) || a.s - b.s)
  for (const k of kabel) {
    k.schellen = schellen.filter((q) => q.k === k); k.direkt = !k.schellen.some((q) => q.oben); k.nurOben = k.schellen.every((q) => q.oben)
    const t = Array.from({ length: 60 }, (_, i) => S.T(k.at((k.l * i) / 59))); k.hinten = t.filter((q) => q[1] < -w.tief).length / 60
  }
  return { ...S, S: S.S, hinten: wandSeite(w, !S.vorn), kabel, schellen, kerben: kerbenVon(w, step, S), plaetze, lose, staender: w.rolle('ES', 'AS', 'ST', 'KS').map(S.lage).sort((a, b) => a.x - b.x) }
}

/** Kerben am Rähm anzeichnen und ausstemmen; seite = wandSeite, von der aus gearbeitet wird */
export function kerbKapitel(w, step, seite, alt, nachsatz) {
  const kerben = kerbenVon(w, step, seite)
  if (!kerben.length) return []
  if (kerben.some((k) => Math.abs(k.t) > 1)) throw new Error(`${step.id}: Kerbe sitzt nicht auf der Wandseite, von der aus gesägt wird`)
  const { S } = seite, kb = [...kerben].sort((a, b) => Math.abs(a.x - w.lang / 2) - Math.abs(b.x - w.lang / 2))[0], n = kerben.length, W = kb.x1 - kb.x0
  const st = w.rolle('ES', 'AS', 'ST', 'KS').map(seite.lage).sort((a, b) => Math.abs(a.x - kb.x) - Math.abs(b.x - kb.x))[0], r = st.x < kb.x ? -1 : 1
  const kamera = { pos: S(kb.x - r * 190, 330, kb.z0 - 150), ziel: S(kb.x + r * 5, 0, kb.z0 + 6) }
  const rahmen = (k, ab) => [[k.x0, k.z0, k.x0, k.z1], [k.x0, k.z1, k.x1, k.z1], [k.x1, k.z1, k.x1, k.z0]].map(([a, b, c, d]) => ({ a: S(a, 1.5, b), b: S(c, 1.5, d), breit: 2, ab }))
  return [{
    titel: n === 1 ? 'Eine Kerbe am Rähm anzeichnen' : `${gross(ZAHL[n] || n)} Kerben am Rähm anzeichnen`, dauer: 7, kamera, farbig: alt,
    text: `Direkt neben dem Ständer, an der unteren Kante des Rähms: ${cm(W)} cm breit und ${cm(kb.z1 - kb.z0)} cm hoch. Durch die Kerbe kommen Kabel ins Feld. ${n > 1 ? 'Alle sind gleich groß, wo sie sitzen, steht unter „Maße“. ' : ''}${nachsatz || ''}`.trim(),
    schnur: rahmen(kb, 0.6),
    masse: [{ a: S(kb.x0, 3, kb.z1 + 14), b: S(kb.x1, 3, kb.z1 + 14), text: `${cm(W)} cm`, dy: -22, ab: 1.4 }, { a: S(r < 0 ? kb.x1 + 14 : kb.x0 - 14, 3, kb.z0), b: S(r < 0 ? kb.x1 + 14 : kb.x0 - 14, 3, kb.z1), text: `${cm(kb.z1 - kb.z0)} cm`, dx: -r * 50, ab: 2.4 }],
    fahnen: [{ an: S(kb.x + r * 60, 0, kb.z0 - 60), text: 'Ständer', dx: r * 60, dy: 60, ab: 0.4 }],
  }, {
    titel: `Nur ${cm(kb.tief)} cm tief ausstemmen`, dauer: 7.5, kamera, farbig: alt,
    text: `Links und rechts mit dem Multischneider einsägen, das Holz dazwischen mit dem Stechbeitel herausschlagen. Nicht tiefer als ${cm(kb.tief)} cm: Das Rähm hält die Wand oben zusammen. Kanten brechen, damit nichts am Kabel scheuert.`,
    schnur: rahmen(kb, 0),
    saegen: [...new Set(kerben.map((k) => k.b))].map((b) => ({ b, start: 2.4, schritt: step.id })),
    masse: [{ a: S(r < 0 ? kb.x1 : kb.x0, 0, kb.z0), b: S(r < 0 ? kb.x1 : kb.x0, -kb.tief, kb.z0), text: `${cm(kb.tief)} cm tief`, dx: -r * 80, dy: 34, ab: 3.2 }],
  }]
}

const gross = (t) => String(t).replace(/^./, (c) => c.toUpperCase())

export function leitungen(w, im, step, exp) {
  const g = leitungenVon(w, step, exp), { S, kabel, schellen, plaetze, lose } = g, { lang, tief } = w, H2 = g.hinten
  const alt = [...w.rolle(...RAHMEN, 'MDG', 'GKP').filter((q) => q.b.schritt !== step.id)].map((q) => q.b), chip = (b) => b.buchstabe
  const platten = w.rolle('GKP').filter((q) => lfdVon(exp, q.b.schritt) < step.lfd).map((q) => q.b)
  // Beide Räume: v = offene Seite, h = Nebenraum hinter den Platten der ersten Seite. x zählt immer von der offenen Seite aus
  const ort = (h) => (x, t, z) => (h ? H2.S(lang - x, t, z) : S(x, t, z)), raus = (h) => (h ? H2.raus : g.raus)
  const raum = (h) => { const O = ort(h); return { pos: O(lang * (h ? 0.58 : 0.42), 5000, 1850), ziel: O(lang * 0.5, 0, 1330) } }
  const mann = (nr, x, t, bx, h) => ({ nr, pos: ort(h)(x, t, ROH), blick: ort(h)(bx, 0, ROH) })
  // Stehleiter vor der Wand, eine Person steht darauf: das Rähm liegt auf 2,7 m
  const leiter = (x0, h) => {
    const O = ort(h), x = Math.min(lang - 250, Math.max(250, x0)), zweiter = x < lang / 2 ? x + Math.max(900, lang * 0.3) : x - Math.max(900, lang * 0.3)
    return { leitern: [[1150, 760], [370, 740]].map(([t, o]) => ({ a: O(x, t, ROH), b: O(x, o, ROH + 1250), quer: w.richt(1, 0, 0) })), personen: [mann(1, zweiter, 1000, zweiter + (x - zweiter) * 0.3, h), { nr: 2, pos: O(x, 830, ROH + 840), blick: O(x, 0, ROH) }] }
  }
  const vonHinten = (k) => k.hinten > 0.35 // Kabel läuft überwiegend auf der Plattenseite: von dort zeigen, Platten durchsichtig
  const sicht = (h) => ({ kamera: raum(h), farbig: alt, ...(h ? { glas: platten } : {}) })
  const strecke = (k) => { const h = vonHinten(k), q = k.p.map((p) => plus(p, raus(h)(6))); return q.slice(1).map((p, i) => ({ a: q[i], b: p })).filter((s) => Math.hypot(...plus(s.b, s.a, -1)) > 60) }
  /** Das graue Kabel ist aus der Entfernung kaum zu sehen: sobald es liegt, zieht eine Linie seinen Weg nach */
  const spur = (k, ab) => strecke(k).map((s) => ({ ...s, breit: 13, rund: true, ab }))
  /** Leiter neben der Arbeitsstelle, damit die Person sie nicht verdeckt */
  const seitlich = (x, h) => leiter(x + (x < lang / 2 ? 650 : -650), h)
  /** Kabel wird von vorn nach hinten eingelegt: was noch nicht liegt, hängt vor der Wand, auf der Seite, auf der es dort läuft */
  const legen = (k, start, dauer) => {
    const nurVorn = k.hinten === 0
    return { b: k.b, start, dauer: 0.5, von: nurVorn ? g.raus(260) : [0, 0, -1], kurve: {
      laenge: k.l,
      f: (s, rest) => {
        const v = Math.max(0, s - (k.l - rest)), ab = 330 * (1 - Math.exp(-((v / 260) ** 2))), p = k.at(s), t = nurVorn ? 1 : Math.max(-1, Math.min(1, (g.T(p)[1] + tief) / 45))
        return plus(plus(p, g.raus(ab * t)), [0, 0, -ab * 0.35 * Math.abs(t)])
      },
      stationen: [{ start: start + 0.6, dauer, von: k.l, bis: 0 }],
    } }
  }
  const buegel = (l, start, takt) => l.map((q, i) => ({ b: q.b, teil: 'deckel', start: start + i * takt, dauer: 0.45, von: q.weg.map((v) => v * 38) }))
  const oben = schellen.filter((q) => q.oben), vorne = schellen.filter((q) => !q.hinten), hinten = schellen.filter((q) => q.hinten)
  const mitte = (l, x) => l.slice().sort((a, b) => Math.abs(a.p[0] - x) - Math.abs(b.p[0] - x))[0]
  // Nahaufnahme nur dort, wo keine Querwand im Weg steht
  const quer = exp.bauteile.filter((b) => b.rolle === 'BP' && b.modul !== w.modul && b.lage).map((b) => { const { ursprung: o, x, z } = b.lage, e = [o, plus(plus(o, x, b.laenge), z, b.h)].map(g.T); return { x0: Math.min(e[0][0], e[1][0]), x1: Math.max(e[0][0], e[1][0]), t0: Math.min(e[0][1], e[1][1]), t1: Math.max(e[0][1], e[1][1]) } })
  const frei = (q) => !quer.some((c) => c.x0 < q.p[0] + 350 && c.x1 > q.p[0] - 350 && (q.hinten ? c.t0 < -tief && c.t1 > -tief - 400 : c.t1 > 0 && c.t0 < 400))
  const waehle = [oben.filter((q) => !q.hinten && frei(q)), oben.filter(frei), oben].find((l) => l.length), erste = mitte(waehle, lang / 2), eh = erste.hinten
  const nachbar = (l) => { const o = l.filter((q) => q.oben && q !== erste); for (const a of o) { const b = o.find((q) => q.k === a.k && Math.abs(q.s - a.s) > 120 && Math.abs(q.s - a.s) < 310 && Math.abs(q.p[2] - a.p[2]) < 2); if (b) return [a, b] } return null }
  const setzen = (l, h) => {
    const rest = l.filter((q) => q !== erste), takt = Math.min(0.24, 6.5 / rest.length), paar = nachbar(rest), senk = rest.filter((q) => !q.oben), s2 = senk.length > 1 && senk.find((q) => senk.some((c) => c !== q && c.k === q.k)), s3 = s2 && senk.find((c) => c !== s2 && c.k === s2.k)
    return {
      titel: h ? 'Schellen auf der Plattenseite' : `${hinten.length ? 'Schellen auf der offenen Seite' : `Alle ${schellen.length} Schellen`} setzen`, dauer: 1 + rest.length * takt + 2.2, kamera: raum(h), farbig: alt,
      text: h
        ? `Jetzt in den Nebenraum: ${l.length} Schellen sitzen dort oben am Rähm, im Streifen über den Platten. Die Leiter nicht an den Gipskarton lehnen.`
        : `Noch ohne Kabel, dann geht das Einlegen in einem Zug. Oben am Rähm höchstens ${cm(300)} cm Abstand${senk.length ? `, am Ständer höchstens ${cm(400)} cm` : ''}. Vor und nach jedem Bogen sitzt immer eine Schelle. Der genaue Plan steht unter „Maße“.`,
      bewegungen: rest.flatMap((q, i) => [{ b: q.b, teil: 'unten', start: 0.6 + i * takt, dauer: 0.6, von: plus(raus(h)(210), q.weg, 15) }, { b: q.b, teil: 'schraube', start: 1.3 + i * takt, dauer: 0.4, von: q.weg.map((v) => v * 60) }]),
      masse: [...(paar ? [{ a: plus(paar[0].m, raus(h)(8)), b: plus(paar[1].m, raus(h)(8)), text: `${cm(Math.abs(paar[1].p[0] - paar[0].p[0]))} cm`, dy: 26, ab: 1 + rest.length * takt * 0.7 }] : []), ...(s3 ? [{ a: s2.m, b: s3.m, text: `${cm(Math.abs(s2.p[2] - s3.p[2]))} cm`, dx: 56, ab: 1.6 + rest.length * takt * 0.7 }] : [])],
      ...leiter(lang * 0.68, h),
    }
  }
  const [k1, ...mehr] = kabel, viele = kabel.length > 4
  const wohin = (e) => (e.platz ? `an ${e.platz.name}` : e.ecke ? `in der Ecke ${e.ecke}` : 'oben am Rähm')
  const wegText = (k) => {
    if (k.anfang.platz && k.anfang.platz === k.ende.platz) return `Es bleibt an ${k.anfang.platz.name} und läuft direkt am Ständer entlang.`
    const { anfang: a, ende: z } = k, kommt = a.platz ? `Es beginnt an ${a.platz.name}` : a.ecke ? `Es kommt aus der Ecke ${a.ecke}` : 'Es kommt oben am Rähm an'
    const lauf = k.nurOben ? 'bleibt die ganze Strecke oben am Rähm' : k.direkt ? 'läuft direkt am Ständer entlang' : a.platz ? 'geht am Ständer hoch und durch die Kerbe ans Rähm' : 'läuft durch die Kerbe ins Feld und am Ständer hinunter'
    const ziel = z.platz ? ` bis ${z.platz.name}` : z.ecke ? ` und oben weiter bis in die Ecke ${z.ecke}` : k.nurOben ? '' : ' und dort weiter'
    const frei = [a, z].filter((e) => !e.platz)
    return `${kommt}, ${lauf}${a.platz && z.platz && !k.direkt ? ` und am anderen Ständer herunter${ziel}` : ziel}.${frei.length ? ` ${frei.length > 1 ? 'Beide Enden nicht abschneiden: Das Kabel läuft' : 'Am Rähm nicht abschneiden: Das Kabel läuft'} am Stück weiter.` : ''}`.replace('Am Rähm nicht', frei[0] && frei[0].ecke ? 'In der Ecke nicht' : 'Am Rähm nicht')
  }
  const kopf = (k) => `${k.name} (${chip(k.b)}, ${k.art}, hier ${cm(Math.round(k.l / 10) * 10)} cm)${k.zweck ? `: ${gross(k.zweck)}` : ''}.`
  const beginn = (k, h) => ({ an: k.at(0), text: `${k.name} ${k.anfang.platz ? 'beginnt hier' : 'kommt hier an'}`, chip: chip(k.b), dx: (k.anfang.q[0] < lang / 2) === !h ? 110 : -110, dy: k.anfang.q[2] > 2000 ? 90 : -70, ab: 0.4 })
  const legeKapitel = mehr.map((k) => {
    const h = vonHinten(k), n = k.schellen.length, dl = viele ? Math.min(3.6, 1.6 + k.l / 2400) : Math.min(6, 2.2 + k.l / 1600), tk = Math.min(0.2, (viele ? 1.6 : 2.6) / n), x = k.nurOben || k.direkt ? k.anfang.q[0] : (k.anfang.platz || !k.ende.platz ? k.ende : k.anfang).q[0]
    return {
      titel: k.anfang.platz && k.anfang.platz === k.ende.platz ? `Kabel ${k.name}: innerhalb von ${k.ende.platz.name}` : `Kabel ${k.name}: von ${wohin(k.anfang).replace(/^(an|in der) /, '')} bis ${k.ende.platz ? k.ende.platz.name : k.ende.ecke ? `in die Ecke ${k.ende.ecke}` : 'ans Rähm'}`.replace('von oben am Rähm', 'vom Rähm').replace('von Ecke', 'aus der Ecke').replace('vom Rähm bis ans Rähm', 'am Rähm entlang'),
      dauer: 1.1 + dl + 0.4 + n * tk + 0.8, ...sicht(h), text: `${kopf(k)} ${wegText(k)}`,
      // in kleinen Räumen würde die Person auf der Leiter das Kabel verdecken
      bewegungen: [legen(k, 0.4, dl), ...buegel(k.schellen, 1.4 + dl, tk)], fahnen: [beginn(k, h)], schnur: spur(k, 1 + dl), ...(lang > 3500 ? { leitern: seitlich(x, h).leitern, personen: seitlich(x, h).personen.slice(1) } : {}),
    }
  })
  // Nahaufnahme am ersten Kabel: Schelle neben einem Bogen
  const nah = k1.schellen.filter((q) => q.oben && q.hinten === (k1.hinten > 0.5)), ns = nah.length ? (k1.anfang.platz ? nah[0] : nah[nah.length - 1]) : k1.schellen[0], nh = ns.hinten, folge = k1.schellen.slice().sort((a, b) => Math.hypot(...plus(a.m, ns.m, -1)) - Math.hypot(...plus(b.m, ns.m, -1)))
  const nr = ns.p[0] < lang / 2 ? 1 : -1
  const kerben2 = w.rolle('TP').some((q) => (q.b.kerben || []).some((k) => k.schritt !== step.id))
  const offen = plaetze.filter((q) => q.offen && q.enden.length), zu = plaetze.filter((q) => !q.offen), a0 = [...offen].sort((p, q) => q.enden.length - p.enden.length)[0]
  const namen = (l) => reihung([...new Set(l.map((e) => e.k.name))].sort((a, b) => a.slice(1) - b.slice(1))), vor = a0 ? Math.round(a0.enden[0].q[1]) : 0, ar = a0 && a0.x < lang / 2 ? 1 : -1
  const marken = (h) => [...plaetze.map((q, i) => ({ an: S(q.x, q.offen ? 0 : -tief, q.z), text: `${q.name}${q.enden.length ? `: ${namen(q.enden)}` : ''}`, dx: q.x < lang / 2 ? 60 : -60, dy: 40 + (i % 3) * 48 })), ...lose.filter((e, i) => lose.findIndex((c) => Math.abs(c.q[0] - e.q[0]) < 150) === i).sort((a, b) => a.q[0] - b.q[0]).map((e, i) => { const l = lose.filter((c) => Math.abs(c.q[0] - e.q[0]) < 150); return { an: e.p, text: `${namen(l)} ${l.length > 1 ? 'laufen' : 'läuft'} weiter`, dx: e.q[0] < lang / 2 ? 50 : -50, dy: 26 + 34 * (i % 2) } })].map((f) => (h ? { ...f, dx: -f.dx } : f))
  const ansicht = kabel.every(vonHinten) // W21: alles läuft auf der Plattenseite
  const einKabel = kabel.length === 1
  return { kapitel: [{
    titel: 'Überblick', dauer: Math.max(7, 2 + kabel.length * 0.7 + 1.5), ...sicht(ansicht),
    text: plaetze.length
      ? `${einKabel ? 'Ein Kabel läuft' : `${gross(ZAHL[kabel.length] || kabel.length)} Kabel laufen`} oben am Rähm entlang und an den Ständern herunter zu ${plaetze.length > 1 ? `${ZAHL[plaetze.length]} Plätzen` : 'einem Platz'} mit Dosen.${zu.length ? ` ${reihung(zu.map((q) => q.name))} ${zu.length > 1 ? 'zeigen' : 'zeigt'} in den Nebenraum, dort hängt der Gipskarton schon.` : ''} Kein Ständer wird durchbohrt.`
      : 'Diese Wand bekommt keine Dose. Ein Kabel läuft nur oben am Rähm an ihr vorbei zur nächsten Wand. Es liegt später über der Decke und ist nicht mehr zu sehen.',
    schnur: kabel.flatMap((k, i) => strecke(k).map((s) => ({ ...s, breit: 13, rund: true, ab: 1 + i * Math.min(0.9, 6 / kabel.length) }))),
    fahnen: plaetze.map((q, i) => ({ an: S(q.x, q.offen ? 0 : -tief, q.reihen[q.reihen.length - 1].z), text: `${q.name}: ${q.was}${q.offen ? '' : ' (Nebenraum)'}`, dx: q.x < lang / 2 ? 60 : -60, dy: 40 + (i % 3) * 48, ab: 0.4 })),
  }, {
    titel: 'Erst fragen, dann verlegen', dauer: 6.5, kamera: raum(false), farbig: alt,
    text: 'Kabel verlegt ihr nur, wenn euer Elektrobetrieb das vorher zugesagt hat. Er schließt an, prüft und meldet an. Sagt er Nein, macht er diesen Schritt selbst. Kein Kabel darf schon irgendwo angeschlossen sein.',
    personen: [mann(1, lang * 0.3, 1500, lang * 0.3), mann(2, lang * 0.3 + Math.max(1000, lang * 0.25), 1400, lang * 0.5)],
  }, ...kerbKapitel(w, step, g, alt, kerben2 ? 'Die Kerben der anderen Seite habt ihr schon vor dem Gipskarton gesägt.' : ''), {
    titel: 'So sitzt eine Kabelschelle', dauer: 7.5, kamera: { pos: plus(erste.m, raus(eh)(115, -45)).map((v, i) => v + (S(1, 0, 0)[i] - S(0, 0, 0)[i]) * 50), ziel: erste.m }, farbig: alt,
    text: `Erst nur das Unterteil (${chip(erste.b)}): anhalten und mit einer Schraube 3,5 × 25 festziehen. Der Bügel bleibt noch ab. Die Schelle muss frei von Halogen sein und Kabel von 8 bis 12 mm fassen.`,
    bewegungen: [{ b: erste.b, teil: 'unten', start: 0.6, dauer: 1.3, von: erste.weg.map((v) => v * 130) }, { b: erste.b, teil: 'schraube', start: 2.8, dauer: 1.6, von: erste.weg.map((v) => v * 75) }],
    fahnen: [{ an: plus(plus(erste.m, erste.weg, -7), erste.b.familie.orte[0].slice(10, 13), -9), text: 'Unterteil', chip: chip(erste.b), dx: -90, dy: -80, ab: 1.9 }, { an: plus(erste.m, erste.weg, -4), text: 'Schraube 3,5 × 25', dx: 90, dy: 80, ab: 4.4 }],
  }, ...(vorne.some((q) => q !== erste) ? [setzen(vorne, false)] : []), ...(hinten.some((q) => q !== erste) ? [setzen(hinten, true)] : []), {
    titel: `Kabel ${k1.name} einlegen`, dauer: 6.5, ...sicht(vonHinten(k1)),
    text: `${kopf(k1)} ${wegText(k1)} Eine Person hält das Kabel hoch, die andere legt es in die Schellen.`,
    bewegungen: [legen(k1, 0.4, 4.2)], fahnen: [beginn(k1, vonHinten(k1))], schnur: spur(k1, 5), ...seitlich(k1.anfang.q[0], vonHinten(k1)),
  }, {
    titel: 'Weiter Bogen, Bügel zu', dauer: 7, kamera: { pos: ort(nh)(ns.p[0] + nr * 330, 760, ns.p[2] - 280), ziel: ort(nh)(ns.p[0], 0, ns.p[2] - 60) }, farbig: alt,
    text: `Das Kabel nie knicken: Der Bogen ist mindestens so rund wie der Rand einer Kaffeetasse (Radius ${cm(k1.d * 4)} cm). Dann jeden Bügel zudrücken, bis er hörbar einrastet. Es darf nirgends auf einer Holzkante aufliegen.`,
    bewegungen: folge.map((q, i) => ({ b: q.b, teil: 'deckel', start: 0.8 + Math.min(i, 2) * 1.3 + Math.max(0, i - 2) * Math.min(0.35, 2.4 / folge.length), dauer: 0.7, von: q.weg.map((v) => v * 45) })),
    fahnen: [{ an: ns.m, text: 'Bügel rastet ein', chip: chip(erste.b), dx: 100, dy: 90, ab: 1.6 }],
  }, ...legeKapitel, ...(a0 ? [{
    titel: 'Enden kürzen und beschriften', dauer: 7, kamera: { pos: S(a0.x + ar * 420, 1050 + (a0.x1 - a0.x0), a0.z + 330), ziel: S(a0.x, 40, a0.z) }, farbig: alt,
    text: `Jedes Kabel steht ${cm(vor)} cm vor dem Holz und wird dort abgeschnitten. Mit Klebeband beschriften: ${offen.map((q) => `${namen(q.enden)} an ${q.name}`).join(', ')}. Kommt die Platte, findet ihr sonst nichts wieder.`,
    masse: [{ a: S(a0.enden[0].q[0], 0, a0.enden[0].q[2] - 45), b: S(a0.enden[0].q[0], vor, a0.enden[0].q[2] - 45), text: `${cm(vor)} cm`, dy: 30, ab: 1 }],
    fahnen: a0.enden.map((e, i) => ({ an: e.p, text: e.k.name, chip: chip(e.k.b), dx: i % 2 ? 90 : -90, dy: i % 2 ? 60 : -90, ab: 2 + i * 0.6 })),
  }] : []), ...dosenKapitel(zu, H2, w, step, exp, alt), {
    titel: 'Foto, dann schaut der Betrieb', dauer: 6.5, ...sicht(ansicht),
    text: `${plaetze.length ? 'Jedes Feld' : 'Den Kabelweg'} mit angelegtem Zollstock fotografieren: So wisst ihr in zehn Jahren noch, wo ihr nicht bohren dürft. Der Elektrobetrieb schaut sich alles an, erst danach kommen Dämmung und Platten.`,
    fahnen: marken(ansicht),
  }] }
}
