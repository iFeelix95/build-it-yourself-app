/**
 * Drehbuch Gipskarton an Innenwänden: erste Seite, Mineralwolle im Hohlraum, zweite Seite (wandRegie.js, docs/darstellung.md).
 * Gilt für jede Wand, deren Platten (GKP) und Schrauben (GKS) als Bauteile im Export stehen. Alle Maße aus dem Export.
 */
import { cm } from './stepPlan.js'
import { cm2 } from './regieHilfe.js'
import { kerbKapitel, plaetzeVon } from './elektroRegie.js'

export const GK_SCHRITT = /^wand\.(gk_seite1|leitungen|daemmung_hohlraum|schliessen)$/
const ROH = -15 // Oberkante Bodenplatte
export const RAHMEN = ['BP', 'TP', 'ES', 'AS', 'ST', 'KS', 'TR', 'HD', 'SL', 'CT', 'CB', 'QR', 'FUT', 'ALL', 'GKL', 'GKZ', 'ELH', 'ELK', 'ELD']
const DAVOR = /^(GKL|GKZ|GKV)$/ // Zusatzhölzer und ihre Schrauben, sitzen vor der ersten Platte
export const reihung = (l) => (l.length < 2 ? l.join('') : `${l.slice(0, -1).join(', ')} und ${l[l.length - 1]}`)
export const ZAHL = ['', 'eine', 'zwei', 'drei', 'vier', 'fünf', 'sechs', 'sieben', 'acht', 'neun', 'zehn', 'elf', 'zwölf']

/** Eine Wandseite, wie man davorsteht: x von links nach rechts, t = Abstand vor dem Rahmen, z = Höhe über Unterkante Schwelle */
export function wandSeite(w, vorn) {
  const v = vorn ? 1 : -1, X = (u) => (vorn ? u : w.lang - u)
  return {
    vorn, X, S: (x, t, z) => w.P(X(x), vorn ? w.tief + t : -t, z), raus: (t, z = 0) => w.richt(0, v * t, z),
    /** Lage eines Bauteils in Ansichtskoordinaten */
    lage: (q) => { const a = X(q.u0), b = X(q.u1); return { ...q, x0: Math.min(a, b), x1: Math.max(a, b), x: (a + b) / 2, br: q.u1 - q.u0 } },
    T: (p) => { const [u, s, z] = w.Q(p); return [X(u), vorn ? s - w.tief : -s, z] },
  }
}

/** Türausschnitt einer Platte aus ihrer Revit-Familie, von vorn gesehen ab der linken unteren Ecke; null = ganze Fläche */
function ausschnitt(b, exp) {
  const k = exp.familien[b.familie.typ].koerper, voll = k[k.length - 1]
  if ((voll.loecher || []).length) { // Platte mit Dosenlöchern: die Tür steckt im Umriss der Tafel
    const p = k[0].kontur, B = Math.max(...p.map((q) => q[0])), fuss = p.map((q, i) => [q, p[(i + 1) % p.length]]).filter(([a, b]) => !a[1] && !b[1] && a[0] !== b[0]).map(([a, b]) => [Math.min(a[0], b[0]), Math.max(a[0], b[0])]).sort((a, b) => a[0] - b[0])
    if (p.length < 5) return null
    const l = fuss.find((q) => q[0] < 0.5), r = fuss.find((q) => q[1] > B - 0.5 && q !== l)
    return { x0: l ? l[1] : 0, x1: r ? r[0] : B, h: Math.min(...p.map((q) => q[1]).filter((v) => v > 0)) }
  }
  if (k.length < 2 && !voll.o[1]) return null
  const x = (q) => [Math.min(...q.kontur.map((p) => p[1])), Math.max(...q.kontur.map((p) => p[1]))].map((v) => v + q.o[0])
  const [, br] = x(voll), unten = k.filter((q) => !q.o[1]).map(x), links = unten.find((q) => q[0] < 0.5), rechts = unten.find((q) => q[1] > br - 0.5 && q !== links)
  return { x0: links ? links[1] : 0, x1: rechts ? rechts[0] : br, h: voll.o[1] }
}

/** Platten eines Schritts in Montagereihenfolge, mit ihren Schrauben und den Ständern darunter */
export function plattenVon(w, step, exp) {
  const im = (r) => w.rolle(r).filter((q) => q.b.schritt === step.id), seite2 = step.vorlage === 'wand.schliessen'
  const gk = im('GKP'), vorn = gk[0].s0 > w.tief / 2, S = wandSeite(w, vorn)
  const folge = gk.sort((a, b) => a.b.reihenfolge - b.b.reihenfolge).map((q, i) => {
    const s = im('GKS').find((e) => e.u > q.u0 && e.u < q.u1), koepfe = s.b.familie.orte.map((o, n) => ({ n, p: S.T(o.slice(1, 4)) }))
    const reihen = [...new Set(koepfe.map((k) => Math.round(k.p[0])))].sort((a, b) => a - b).map((x) => koepfe.filter((k) => Math.abs(k.p[0] - x) < 2).sort((a, b) => a.p[2] - b.p[2]))
    const l = S.lage(q), t = ausschnitt(q.b, exp)
    const dosen = w.rolle('ELD').map((d) => ({ b: d.b, m: S.T(d.b.familie.orte[0].slice(1, 4)) })).filter((d) => d.m[1] > 0 && d.m[0] > l.x0 && d.m[0] < l.x1).sort((c, d) => c.m[0] - d.m[0])
    return { ...l, dosen, nr: i + 1, s, reihen, voll: reihen.filter((k) => k.length > 6), tuer: t && { x0: l.x0 + t.x0, x1: l.x0 + t.x1, h: t.h } }
  })
  const staender = w.rolle('ES', 'AS', 'ST', 'KS').map(S.lage).sort((a, b) => a.x - b.x)
  // Hölzer, an denen auf dieser Seite sonst noch geschraubt wird: Zusatzständer, Latten auf dieser Seite, Füllhölzer über Türen
  const fremd = seite2 ? exp.bauteile.filter((b) => b.rolle === 'TWZ').map(w.ort).filter((q) => q.s0 > -5 && q.s1 < w.tief + 5 && q.u0 > 0 && q.u1 < w.lang) : [] // Zusatzständer der Duschwand kommt mit den Leitungen
  const zusatz = [...w.rolle('GKZ', 'GKL'), ...fremd].filter((q) => (vorn ? q.s1 > w.tief - 5 : q.s0 < 5) && folge.some((f) => f.reihen.some((k) => k[0].p[0] > S.lage(q).x0 && k[0].p[0] < S.lage(q).x1))).map(S.lage)
  const kurz = w.rolle('CT').map(S.lage)
  // Stöße: rechte Kante einer Platte = linke Kante einer anderen
  const paare = folge.flatMap((l) => folge.filter((q) => Math.abs(q.x0 - l.x1) < 2).map((q) => ({ x: l.x1, l, r: q, kurz: !staender.concat(zusatz).some((h) => h.x0 < l.x1 - 5 && h.x1 > l.x1 + 5) }))).sort((a, b) => a.x - b.x)
  return { ...S, folge, wolle: w.rolle('DGF').map((q) => q.b), staender, zusatz, fremd, kurz, paare, davor: w.rolle('GKL', 'GKZ').filter((q) => q.b.schritt === step.id).map(S.lage).sort((a, b) => a.x - b.x),
    dicke: folge[0].s1 - folge[0].s0, seite2, stoesse: paare.map((q) => q.x) }
}

const gross = (t) => String(t).replace(/^./, (c) => c.toUpperCase())
const reihenVon = (dosen, z) => [...new Set(dosen.map((d) => Math.round(z(d))))].sort((a, b) => b - a).map((h) => ({ z: h, dosen: dosen.filter((d) => Math.abs(z(d) - h) < 2) }))

/** Von welcher Plattenkante die Dosenlöcher gemessen werden (die nähere), und die Löcher je Höhe von dort aus */
export function lochMasse(q) {
  const xs = q.dosen.map((d) => d.m[0]), links = Math.min(...xs) - q.x0 <= q.x1 - Math.max(...xs), kante = links ? q.x0 : q.x1
  return { links, kante, reihen: reihenVon(q.dosen, (d) => d.m[2]).map((r) => ({ z: r.z, xs: r.dosen.map((d) => d.m[0]).sort((a, b) => Math.abs(a - kante) - Math.abs(b - kante)) })) }
}

/** Dosenlöcher an der Platte sägen, bevor sie an die Wand kommt */
function dosenLoecher(g, platten, alt) {
  const { S } = g, q = platten[0], n = platten.reduce((a, p) => a + p.dosen.length, 0), { links, kante, reihen } = lochMasse(q), r = links ? 1 : -1
  const xs = q.dosen.map((d) => d.m[0]), x = (Math.min(...xs) + Math.max(...xs)) / 2, zu = reihen[reihen.length - 1].z, zo = reihen[0].z, z = (zo + zu) / 2, weit = 1940 + Math.max(0, zo - zu - 200) * 1.5
  const ab = (v) => cm2(Math.round(Math.abs(v - kante)))
  return {
    titel: `${gross(ZAHL[n] || n)} ${n > 1 ? 'Dosenlöcher' : 'Dosenloch'} sägen`.replace('Eine D', 'Ein D'), dauer: 9, kamera: { pos: S(x + r * 420, 560 + weit, z + 320), ziel: S(x + r * 130, 560, z - 290 * (zo === zu)) }, farbig: alt,
    text: `Jetzt sägen, solange ihr gut an die Platte kommt: Lochsäge 68 mm, von der Sichtseite her, in Platte ${reihung(platten.map((p) => p.nr))}. Platte ${q.nr}, gemessen von der ${links ? 'linken' : 'rechten'} Kante bis Lochmitte: ${reihen.map((k) => `${reihung(k.xs.map(ab))} cm auf ${cm(k.z - q.z0)} cm Höhe`).join('; ')}. ${platten.length > 1 ? `${platten.length > 2 ? 'Die anderen Platten stehen' : 'Die andere Platte steht'} unter „Maße“.` : ''}`.trim(),
    saegen: platten.map((p) => ({ b: p.b, start: 4.6, schritt: p.b.schritt })),
    masse: reihen.flatMap((k, i) => [{ a: S(k.xs[0] - r * i * 28, 580, q.z0), b: S(k.xs[0] - r * i * 28, 580, k.z), text: `${cm(k.z - q.z0)} cm`, dx: -r * 62, dy: reihen.length > 1 ? (i ? 30 : -70) : 0, ab: 0.8 + i * 0.5 }, { a: S(kante, 580, k.z + 90), b: S(k.xs[0], 580, k.z + 90), text: `${ab(k.xs[0])} cm`, dy: -20, ab: 1.8 + i * 0.8 }, ...(k.xs.length > 1 ? [{ a: S(k.xs[0], 580, k.z - 70), b: S(k.xs[1], 580, k.z - 70), text: `${cm(Math.abs(k.xs[1] - k.xs[0]))} cm`, dy: 24, ab: 2.4 + i * 0.8 }] : [])]),
    fahnen: [{ an: S(reihen[0].xs[reihen[0].xs.length - 1], 575, zo), text: 'Lochsäge 68 mm', dx: r * 150, dy: 60, ab: 4.8 }],
  }
}

/** Dosen einsetzen, sobald die Platten hängen: der erste Platz groß in zwei Kapiteln, jeder weitere in einem. seite = Raumseite der Dosen */
export function dosenKapitel(plaetze, seite, w, step, exp, alt) {
  const { S, raus, T } = seite, wolle = w.rolle('DGF').filter((q) => (exp.schritte.find((s) => s.id === q.b.schritt).lfd ?? 0) < step.lfd).map((q) => q.b)
  const alle = [...plaetze].sort((a, b) => b.dosen.length - a.dosen.length || a.nr - b.nr)
  return alle.flatMap((pl, nr) => {
    const dosen = pl.dosen.map((d) => ({ ...d, m: T(d.b.familie.orte[0].slice(1, 4)) })).sort((a, b) => b.m[2] - a.m[2] || a.m[0] - b.m[0]), xs = dosen.map((d) => d.m[0]), zs = dosen.map((d) => d.m[2]), n = dosen.length
    const x0 = Math.min(...xs), x1 = Math.max(...xs), x = (x0 + x1) / 2, z0 = Math.min(...zs), z1 = Math.max(...zs), z = (z0 + z1) / 2, r = x < w.lang / 2 ? 1 : -1, hoch = z1 - z0, weit = 760 + Math.max(0, x1 - x0 - 150) * 1.6 + hoch * 1.35
    const kamera = { pos: S(x + r * weit * 0.43, weit, z + weit * 0.33), ziel: S(x + r * 15, 0, z + 5) }, chip = dosen[0].b.buchstabe, mit = dosen.filter((d) => d.kabel.length), ohne = n - mit.length, stutzen = dosen.filter((d) => /-V$/.test(d.b.familie.typ))
    const reihe = reihenVon(dosen, (d) => d.m[2]).find((q) => q.dosen.length > 1), takt = Math.min(1.6, 4 / n), platte = w.rolle('GKP').filter((q) => { const l = seite.lage(q); return l.x0 < x && l.x1 > x && T(w.P(l.u0, (l.s0 + l.s1) / 2, 0))[1] > 0 }).map((q) => q.b)
    const fahnen = mit.map((d, i) => ({ an: S(d.m[0], 16, d.m[2] + 34), text: reihung(d.kabel), chip, dx: (d.m[0] < x || mit.length === 1 ? -1 : 1) * (70 + (i % 2) * 20), dy: -70 - (i % 2) * 25, ab: 1.4 + i * 0.6 }))
    const rein = dosen.map((d, i) => ({ b: d.b, teil: 'unten', start: 0.6 + i * takt, dauer: Math.min(1.3, takt * 0.85), von: raus(210) })), steck = (ab, t) => stutzen.map((d, i) => ({ b: d.b, teil: 'bolzen', start: ab + i * t, dauer: Math.min(1, t * 0.85), von: raus(110) }))
    if (nr) return [{
      titel: `${pl.name}: ${n > 1 ? 'Dosen' : 'Dose'} genauso einsetzen`, dauer: 2 + n * takt + 0.6 + stutzen.length * 0.6 + 1.2, kamera, farbig: alt,
      text: `${pl.was ? `Hier kommen später hin: ${pl.was}. ` : ''}Kabel ${reihung([...new Set(dosen.flatMap((d) => d.kabel))].sort((a, b) => a.slice(1) - b.slice(1)))} einführen, ${n > 1 ? 'alle Dosen' : 'die Dose'} bündig eindrücken, Krallen handfest anziehen${stutzen.length ? ', Stutzen einsetzen' : ''}.`,
      bewegungen: [...rein, ...steck(1.2 + n * takt, 0.6)], fahnen,
    }]
    return [{
      titel: `${pl.name}: Kabel einfädeln, Dose eindrücken`, dauer: 7.5, kamera, farbig: alt,
      text: `${wolle.length ? 'Vorher durch die Löcher so viel Wolle herausschneiden, dass die Dosen Platz haben. ' : `Im Nebenraum stehen die Kabel aus den Löchern. Mit Klebeband beschriften und ${cm(130)} cm vor der Platte abschneiden. `}Hinten an der Dose (${chip}) für jedes Kabel eine Öffnung ausbrechen, das Kabel hindurchziehen und die Dose eindrücken, bis ihr Rand auf dem Karton liegt.${ohne ? ` ${ohne > 1 ? `${gross(ZAHL[ohne])} Dosen bekommen` : 'Eine Dose bekommt'} kein Kabel.` : ''}`,
      saegen: wolle.map((b) => ({ b, start: 0.2, schritt: step.id })),
      bewegungen: rein, masse: reihe ? [{ a: S(reihe.dosen[0].m[0], 16, reihe.z - 60), b: S(reihe.dosen[1].m[0], 16, reihe.z - 60), text: `${cm(Math.abs(reihe.dosen[1].m[0] - reihe.dosen[0].m[0]))} cm`, dy: 24, ab: 5.4 }] : [], fahnen,
    }, {
      titel: 'Zwei Schrauben ziehen die Krallen fest', dauer: 7, kamera, farbig: alt, glas: platte,
      text: `Die Platte ist hier durchsichtig gezeigt. Je Dose links und rechts eine Schraube: Beim Anziehen klappt hinten eine Kralle aus und klemmt die Dose an die Platte. Nur handfest, sonst bricht der Gips.${stutzen.length ? ' Kurze Stutzen verbinden die Dosen, dort laufen später die Adern durch.' : ''} Schalter und Steckdosen setzt der Elektrobetrieb ein.`,
      bewegungen: steck(2.6, 0.9),
      fahnen: [{ an: S(dosen[n - 1].m[0] + r * 28.5, 14, dosen[n - 1].m[2]), text: 'Krallenschraube', dx: r * 90, dy: 70, ab: 0.5 }, ...(stutzen.length ? [{ an: S(stutzen[0].m[0], 0, stutzen[0].m[2] + 40), text: 'Verbindungsstutzen', dx: r * 60, dy: -110, ab: 4.4 }] : [])],
    }]
  })
}

export function gipskartonSeite(w, im, step, exp) {
  const g = plattenVon(w, step, exp), { S, raus, folge, staender, zusatz, davor, dicke, seite2 } = g, { lang, H, tief } = w
  const e = folge[0], uk = e.z0, ok = e.z1, sch = e.s.b.buchstabe, gruen = folge.filter((q) => /GKBI/.test(q.b.material)), weiss = folge.filter((q) => !gruen.includes(q))
  // Stoß der ersten Platte; steht sie allein zwischen zwei Querwänden, zeigt die Nahaufnahme ihr rechtes Ende
  const stoss = g.paare.find((q) => q.l === e || q.r === e), rechts = stoss ? stoss.l === e : true, xr = rechts ? e.x1 : e.x0, r = rechts ? 1 : -1
  const mdg = w.rolle('MDG')[0], ab = mdg && mdg.s1 > w.tief + 5 === g.vorn ? mdg : null
  const alt = [...w.rolle(...RAHMEN).filter((q) => q.b.schritt !== step.id), ...w.rolle('MDG', 'DGF', 'GKP', ...(seite2 ? [] : ['STW'])).filter((q) => q.b.schritt !== step.id)].map((q) => q.b)
  const raum = { pos: S(lang * 0.42, 5000, 1850), ziel: S(lang * 0.5, 0, 1230) }
  const mann = (nr, x, t, bx) => ({ nr, pos: S(x, t, ROH), blick: S(bx, 0, ROH) })
  const zahlen = folge.map((q) => ({ an: S(q.x, dicke, 1500), text: String(q.nr), dx: 0, dy: 0 }))
  const anzahl = folge.reduce((a, q) => a + q.s.b.familie.orte.length, 0), art = [weiss.length && `Gipskartonplatten (${weiss[0].b.buchstabe})`, gruen.length && `grüne, imprägnierte Gipskartonplatten (${gruen[0].b.buchstabe})`].filter(Boolean)
  const tueren = folge.filter((q) => q.tuer)
  const kap = [{
    titel: 'Überblick', dauer: 5.5, kamera: raum, farbig: alt,
    text: `${art.length > 1 ? `${ZAHL[weiss.length]} ${art[0]} und ${ZAHL[gruen.length]} ${art[1]} fürs Bad`.replace(/^./, (c) => c.toUpperCase()) : `${ZAHL[folge.length].replace(/^./, (c) => c.toUpperCase())} ${art[0]}`}, alle stehend, jede geht vom Boden bis unter die Decke. Eine ganze Platte wiegt rund ${gruen.length ? 32 : 28} kg, tragt sie hochkant zu zweit. ${seite2 ? 'Ihr steht jetzt auf der anderen Seite der Wand. Leitungen und Dämmung sind drin und geprüft.' : 'Die andere Seite bleibt offen, bis Leitungen und Dämmung drin sind.'}`,
    fahnen: folge.map((q) => ({ an: S(q.x, 0, 1500), text: `${q.nr}: ${cm2(q.br)} cm`, dx: 0, dy: 0 })),
  }]
  // Stützen, die nach dem Verschrauben stehen geblieben sind, weil dort noch keine Wand angeschlossen war (wandRegie.js, befestigen)
  const sv = w.rolle('SV'), stw = seite2 ? [] : w.rolle('STW').filter((q) => !sv.some((v) => Math.abs(v.u - (q.u < lang / 2 ? 0 : lang)) < 300))
  if (stw.length) kap.push({
    titel: stw.length > 1 ? 'Stützen abbauen' : 'Letzte Stütze abbauen', dauer: 5, kamera: raum, farbig: alt,
    text: `Inzwischen stehen alle Wände und sind miteinander verschraubt. Die ${stw.length > 1 ? 'Richtstützen dürfen' : 'letzte Richtstütze darf'} weg, sonst steht sie den Platten im Weg.`.replace('sonst steht sie', stw.length > 1 ? 'sonst stehen sie' : 'sonst steht sie'),
    weg: stw.map((q) => ({ b: q.b, start: 2.6 })),
  })
  if (ab) kap.push({
    titel: 'Montagediagonale abnehmen', dauer: 5.5, kamera: raum, farbig: alt,
    text: 'Die schräge Latte sitzt auf dieser Seite im Weg. Sie darf jetzt ab: Die Wand ist mit den Nachbarwänden verschraubt und steht von allein.',
    fahnen: [{ an: S(lang * 0.45, 30, 1500), text: 'Latte ab, Nägel ziehen', chip: ab.b.buchstabe, dx: -120, dy: -60 }],
    weg: [{ b: ab.b, start: 3.4 }],
  })
  if (!seite2) kap.push(...kerbKapitel(w, step, g, alt, 'Jetzt geht es noch leicht, später sitzen hier Platten davor.'))
  const wolle = im('DGF').map(g.lage)
  if (wolle.length) kap.push({
    titel: 'Schmales Feld jetzt schon dämmen', dauer: 5.5, kamera: { pos: S(wolle[0].x + (wolle[0].x < lang / 2 ? 700 : -700), 1700, 1700), ziel: S(wolle[0].x, 0, 1300) }, farbig: alt,
    text: `Dieses Feld ist nur ${cm(wolle[0].br)} cm breit. Einen Streifen Mineralwolle (${wolle[0].b.buchstabe}) hineinstopfen, bevor die Platte davor kommt: Auf der anderen Seite steht die Querwand davor, dort kommt ihr nicht mehr heran.`,
    bewegungen: wolle.map((q) => ({ b: q.b, start: 0.8, dauer: 1.4, von: raus(420) })),
    fahnen: [{ an: S(wolle[0].x, 0, 1450), text: 'schmales Feld', chip: wolle[0].b.buchstabe, dx: wolle[0].x < lang / 2 ? 110 : -110, dy: -60, ab: 2 }],
  })
  if (davor.length) {
    const schr = w.rolle('GKV').filter((q) => q.b.schritt === step.id), latten = davor.filter((q) => q.b.rolle === 'GKL'), st = davor.filter((q) => q.b.rolle === 'GKZ'), anVorn = (q) => (g.vorn ? q.s1 > tief - 5 : q.s0 < 5), a = latten.find(anVorn) || latten[0] || st[0], hinten = anVorn(a) ? 1 : -1, vor = (t) => (hinten > 0 ? t : -tief - t)
    kap.push({
      titel: latten.length ? 'Latten für die Plattenenden anschrauben' : 'Zusatzständer einbauen', dauer: 2.5 + davor.length * 1.5 + 1.5, kamera: raum, farbig: alt,
      text: `${latten.length ? `Wo eine Querwand anstößt, verdeckt sie den Ständer dahinter. Damit die Platte daneben Halt hat, kommt je Ecke eine Dachlatte (${latten[0].b.buchstabe}) flach an diesen Ständer: bündig mit der Rahmenkante auf der Seite, auf der die Querwand steht.` : ''}${st.length ? ` ${st.length > 1 ? 'Zwei Zusatzständer' : 'Ein Zusatzständer'} (${st[0].b.buchstabe}) ${st.length > 1 ? 'teilen' : 'teilt'} zu breite Felder.` : ''}`.trim(),
      bewegungen: davor.flatMap((q, i) => { const v = schr.find((c) => g.lage(c).x > q.x0 - 60 && g.lage(c).x < q.x1 + 60 && Math.abs((c.s0 + c.s1) / 2 - (q.s0 + q.s1) / 2) < 25); return [{ b: q.b, start: 0.8 + i * 1.5, dauer: 0.9, von: raus(600) }, ...(v ? [{ b: v.b, start: 1.9 + i * 1.5, dauer: 0.5, von: raus(90) }] : [])] }),
      fahnen: davor.map((q, i) => ({ an: S(q.x, 0, 1500 + (i % 2) * 350), text: q.b.rolle === 'GKZ' ? 'Zusatzständer' : anVorn(q) ? 'Latte vorn' : 'Latte hinten', chip: q.b.buchstabe, dx: i % 2 ? 60 : -60, dy: i % 2 ? -70 : -20, ab: 1.7 + i * 1.5 })),
    })
    const v = schr.find((c) => g.lage(c).x > a.x0 - 60 && g.lage(c).x < a.x1 + 60), hs = [...new Set(v.b.familie.orte.map((o) => Math.round(g.T(o.slice(1, 4))[2])))].sort((p, q) => p - q)
    const frei = staender.some((q) => Math.abs(q.x1 - a.x0) < 3) ? 1 : -1 // Seite ohne Ständer
    if (latten.length && hs.length > 2) kap.push({
      titel: 'So sitzt die Latte', dauer: 6, kamera: { pos: S(a.x + frei * 420, vor(900), hs[2] + 420), ziel: S(a.x, vor(-20), hs[2] - 120) }, farbig: alt,
      text: `${hinten < 0 ? 'Diese Latte sitzt auf der anderen Seite der Wand, von dort gesehen: ' : ''}Breite Seite zum Raum, schmale Seite am Ständer. ${hs.length} Schrauben 6 × 100 (${v.b.buchstabe}) quer durch die Latte in den Ständer, von oben bis unten verteilt. Vorher mit 4 mm vorbohren, sonst reißt die Latte.`,
      masse: [{ a: S(a.x0, vor(4), hs[2] + 60), b: S(a.x1, vor(4), hs[2] + 60), text: `${cm(a.br)} cm`, dy: -20, ab: 0.8 }, { a: S(a.x, vor(4), hs[1]), b: S(a.x, vor(4), hs[2]), text: `${cm(hs[2] - hs[1])} cm`, dx: 60, ab: 1.6 }],
    })
  }
  const mitten = staender.concat(zusatz).sort((p, q) => p.x - q.x), jedeS = Math.min(0.35, 3.6 / mitten.length)
  kap.push({
    titel: 'Ständermitten anzeichnen', dauer: 7, kamera: raum, farbig: alt,
    text: `Die Mitte jedes Ständers unten auf dem Beton und oben am Rähm markieren. Sind die Platten dran, seht ihr die Ständer nicht mehr. ${g.paare.some((q) => q.kurz) ? 'Zwei Platten treffen sich immer auf einer Holzmitte, über Türen auf dem kurzen Füllholz.' : 'Zwei Platten treffen sich immer auf einer Ständermitte.'}`,
    schnur: [...mitten.map((q, i) => ({ a: S(q.x, 2, ROH), b: S(q.x, 2, H), ab: 0.8 + i * jedeS })), ...g.paare.filter((q) => q.kurz).map((q) => ({ a: S(q.x, 2, g.kurz[0].z0), b: S(q.x, 2, H), ab: 3 }))],
    fahnen: g.stoesse.map((x, i) => ({ an: S(x, 2, g.paare[i].kurz ? 2450 : i % 2 ? 1500 : 2000), text: g.stoesse.length < 3 ? 'Hier stoßen zwei Platten zusammen' : 'Stoß', dx: i ? 70 : -70, dy: i ? -90 : -40, ab: 3.4 })),
  })
  const klotz = !e.tuer || Math.abs(e.tuer.x1 - xr) > 200 && Math.abs(e.tuer.x0 - xr) > 200 ? xr - r * 130 : (e.tuer.x0 - e.x0 > 200 ? e.tuer.x0 : e.x1) - 130
  const schmal = [...folge].filter((q) => q.br < 1245)
  const kz = kap.length
  kap.push({
    titel: 'Erste Platte zuschneiden', dauer: 6.5, kamera: { pos: S(e.x + 700, 4300, 1700), ziel: S(e.x + 150, 300, 1300) }, farbig: alt,
    text: `Platte 1 wird ${cm2(e.br)} cm breit. Karton an der Schiene mit dem Cutter anritzen, Platte über die Kante brechen, hinten durchschneiden, Kante glatt hobeln. ${schmal.filter((q) => q !== e).length ? `Alle Breiten stehen im Verlegeplan unter „Maße“.` : ''}${e.tuer ? ' Der Türausschnitt kommt gleich danach.' : ''}`.trim(),
        masse: [{ a: S(e.x0, 580, 1750), b: S(e.x1, 580, 1750), text: `${cm2(e.br)} cm`, dy: -18, ab: 1 }, { a: S(e.x1 + 40, 580, uk), b: S(e.x1 + 40, 580, ok), text: `${cm(ok - uk)} cm, nicht kürzen`, dx: 90, ab: 1 }],
  })
  const tuerKapitel = () => {
    if (!tueren.length) return null
    const t = tueren[0], v = t.tuer, xs = [v.x0 - t.x0 > 5 && [t.x0, v.x0], [v.x0, v.x1], t.x1 - v.x1 > 5 && [v.x1, t.x1]].filter(Boolean)
    kap.push({
      titel: 'Türausschnitt sägen', dauer: 7.5, kamera: { pos: S(t.x + 500, 4300, 1750), ziel: S(t.x + 100, 300, 1350) }, farbig: alt,
      text: `${tueren.length > 1 ? `Die Platten ${reihung(tueren.map((q) => q.nr))} laufen` : `Platte ${t.nr} läuft`} über die Tür. Ausschnitt an der liegenden Platte anzeichnen und mit dem Fuchsschwanz sägen, alle Maße stehen unter „Maße“. Der Stoß liegt über der Türmitte und nie an der Türkante, dort würde die Fuge reißen.`,
      masse: [...xs.map(([p, q], i) => ({ a: S(p, 580, v.x0 === p && v.x1 === q ? uk + v.h - 260 : uk + 320), b: S(q, 580, v.x0 === p && v.x1 === q ? uk + v.h - 260 : uk + 320), text: `${cm2(q - p)} cm`, dy: -18, ab: 1 + i * 0.6 })), { a: S((v.x0 + v.x1) / 2, 580, uk), b: S((v.x0 + v.x1) / 2, 580, uk + v.h), text: `${cm(v.h)} cm`, dx: 60, ab: 2.2 }],
    })
    return t === e ? null : { b: t.b, kapitel: kap.length - 1 }
  }
  if (e.tuer) tuerKapitel()
  const dosenPlatten = folge.filter((q) => q.dosen.length), wartend = new Map() // gesägte Platten stehen schon vor der Wand
  if (e.dosen.length) kap.push(dosenLoecher(g, [e], alt))
  kap.push({
    titel: 'Auf Klötze stellen, Schnittkante in die Ecke', dauer: 6.5, kamera: { pos: S(xr + r * 750, 1500, 620), ziel: S(xr - r * 60, dicke, 160) }, farbig: alt,
    text: `Zwei Klötze unterlegen, ${cm(uk - ROH)} cm hoch: ein Rest Kantholz (8 cm) und darauf ein Rest der 22er OSB. So passt die ganze Platte ohne Kürzen, und der Fußboden verdeckt später den unteren Rand. ${e.x0 < -20 || e.x1 > lang + 20 ? 'An der freien Ecke läuft die Platte über das Ende der Nachbarwand hinweg, bis sie bündig mit deren Platte ist, ' : 'Die geschnittene Kante kommt in die Raumecke, '}${stoss ? `die abgeflachte Werkskante auf die ${stoss.kurz ? 'Holzmitte über der Tür' : 'Ständermitte'}` : 'das andere Ende auf die Latte an der Querwand'}.`,
    bewegungen: [{ b: e.b, start: 0.4, dauer: 1.6, lager: raus(560), kran: { kapitel: kz, start: 0.3, dauer: 0.5, hoehe: 0 } }], // steht seit dem Zuschnitt davor
    masse: [{ a: S(klotz, dicke + 2, ROH), b: S(klotz, dicke + 2, uk), text: `${cm(uk - ROH)} cm`, dx: -56, ab: 2.2 }],
    fahnen: stoss && !stoss.kurz ? [{ an: S(xr, dicke, 330), text: 'Kante genau auf der Ständermitte', dx: r * 110, dy: -70, ab: 2.8 }] : [],
  })
  const takt = folge.length > 4 ? 2.6 : 3.4
  // Nahaufnahme: fünf Schrauben an der Stoßkante in Brusthöhe
  const kante = rechts ? e.voll[e.voll.length - 1] : e.voll[0], nah = kante.filter((k) => k.p[2] > 900).slice(0, 4), xk = nah[0].p[0], amRand = Math.abs(xr - xk) < 60
  const reinRichtung = raus(60), uebrig = e.s.b.familie.orte.map((_, n) => n).filter((n) => !nah.some((k) => k.n === n))
  kap.push({
    titel: 'Schrauben: Kopf knapp unter den Karton', dauer: 8, kamera: { pos: S(xk + r * 210, 520, nah[1].p[2] + 60), ziel: S(xk - r * 10, 0, nah[1].p[2] - 140) }, farbig: alt,
    text: `Schnellbauschrauben 3,9 × 35 (${sch}). Der Kopf sitzt eine Spur tiefer als der Karton, reißt ihn aber nicht auf. Dafür gibt es den Tiefenanschlag am Akkuschrauber (Bit PH2). Steht ein Kopf vor, seht ihr ihn später durch die Farbe.`,
    bewegungen: [...nah.map((k, i) => ({ b: e.s.b, teil: k.n, start: 0.6 + i * 1.2, dauer: 1, von: reinRichtung })), { b: e.s.b, teil: uebrig, start: 6.4, dauer: 0.8, von: reinRichtung }],
    masse: [0].map((i) => ({ a: S(xk, dicke + 2, nah[i].p[2]), b: S(xk, dicke + 2, nah[i + 1].p[2]), text: `${cm(nah[i + 1].p[2] - nah[i].p[2])} cm`, dx: -r * 56, ab: 3 + i * 1.2 }))
      .concat(!amRand ? [] : { a: S(xk, dicke + 2, nah[1].p[2] + 25), b: S(xr, dicke + 2, nah[1].p[2] + 25), text: `${cm(Math.abs(xr - xk))} cm zum Rand`, dy: -20, ab: 2 }),
  })
  const tuerWartet = e.tuer ? null : tuerKapitel()
  if (tuerWartet) wartend.set(tuerWartet.b, tuerWartet.kapitel)
  const spaeter = dosenPlatten.filter((q) => q !== e)
  if (spaeter.length) { for (const q of spaeter) if (!wartend.has(q.b)) wartend.set(q.b, kap.length); kap.push(dosenLoecher(g, spaeter, alt)) }
  // Am Wandende stehen die Latten der Nachbarwand im Weg: Platte ein Stück versetzt heranführen, erst an der Wand in die Ecke schieben
  const schraeg = (q) => { const v = (q.x0 < 60 ? 60 : 0) - (q.x1 > lang - 60 ? 60 : 0), [a, b] = [S(0, 0, 0), S(v, 0, 0)]; return raus(650).map((c, i) => c + b[i] - a[i]) }
  kap.push({
    titel: 'Die nächsten Platten dicht anstoßen', dauer: 1 + (folge.length - 1) * takt + 0.6, kamera: raum, farbig: alt,
    text: `Eine Person drückt die Platte an und hält sie mit dem Fußheber oben, die andere schraubt: je Ständer ${e.voll[0].length} Schrauben. ${seite2 ? 'In der Raumecke stößt die Platte stumpf an die der Nachbarwand. ' : ''}${seite2 && dosenPlatten.length ? `Bei Platte ${reihung(dosenPlatten.map((q) => q.nr))} erst die Kabel durch ihre Löcher stecken, dann andrücken. ` : ''}Zwischen den Platten bleibt keine Lücke. Nicht ins Rähm schrauben: Die Decke biegt sich später ein wenig durch.`,
    bewegungen: folge.slice(1).flatMap((q, i) => [{ b: q.b, start: 0.6 + i * takt, dauer: 1.2, ...(wartend.has(q.b) ? { lager: raus(560), kran: { kapitel: wartend.get(q.b), start: 0.3, dauer: 0.5, hoehe: 0 } } : { von: schraeg(q) }) }, ...q.reihen.map((l, j) => ({ b: q.s.b, teil: l.map((k) => k.n), start: 1.9 + i * takt + j * (0.9 / q.reihen.length), dauer: 0.4, von: raus(120) }))]),
    fahnen: zahlen.map((q, i) => ({ ...q, ab: i ? 1.8 + (i - 1) * takt : 0 })),
    personen: [mann(1, lang * 0.2, 1100, lang * 0.45), mann(2, lang * 0.92, 1250, lang * 0.7)],
  }, ...(seite2 ? dosenKapitel(plaetzeVon(w, exp).plaetze.filter((q) => q.offen), g, w, step, exp, alt) : []), {
    titel: 'Kontrolle', dauer: 6, kamera: raum, farbig: alt,
    text: `Mit der Hand über die Fläche streichen: Kein Schraubenkopf steht vor, kein Stoß klafft. ${anzahl} Schrauben sind drin, die Klötze wieder raus. ${!dosenPlatten.length ? '' : seite2 ? 'Alle Dosen sitzen bündig und wackeln nicht. ' : 'Die Dosenlöcher bleiben noch leer, die Dosen kommen zusammen mit den Kabeln. '}${seite2 ? 'Gespachtelt wird erst, wenn der Estrich trocken ist, sonst reißen die Fugen.' : 'Die offene Seite nicht zustellen, dort geht es mit den Leitungen weiter.'}`,
  })
  return { kapitel: kap }
}

export function hohlraum(w, im, step, exp) {
  const erste = w.rolle('GKP').find((q) => (exp.schritte.find((s) => s.id === q.b.schritt).lfd ?? 0) < step.lfd), { S, raus, lage } = wandSeite(w, !erste || erste.s0 < w.tief / 2)
  const f = im('DGF').map((q) => ({ ...lage(q), ho: q.z1 - q.z0 })).sort((a, b) => a.x - b.x), a = [...f].sort((p, q) => q.br * q.ho - p.br * p.ho)[0], rest = f.filter((q) => q !== a), { lang, tief } = w
  const alt = [...w.rolle(...RAHMEN).filter((q) => q.b.schritt !== step.id), ...w.rolle('MDG'), ...w.rolle('GKP').filter((q) => erste && q.b.schritt === erste.b.schritt)].map((q) => q.b)
  const takt = Math.min(1.3, 11 / rest.length), raum = { pos: S(lang * 0.42, 5000, 1850), ziel: S(lang * 0.5, 0, 1230) }, zu = (q) => `${cm(q.br + 10)} × ${cm(q.ho + 10)}`
  return { kapitel: [{
    titel: 'Überblick', dauer: 5.5, kamera: raum, farbig: alt,
    text: `Ihr steht vor der offenen Seite und füllt ${ZAHL[f.length] || f.length} Felder mit Mineralwolle (${a.b.buchstabe}), ${cm(tief)} cm dick. Sie schluckt den Schall zwischen den Räumen. Vorher alle Leitungen fotografieren und abnehmen lassen.`,
    fahnen: f.map((q, i) => ({ an: S(q.x, 0, q.z0 + q.ho * 0.55), text: String(i + 1), dx: 0, dy: 0 })),
  }, {
    titel: 'Zuschneiden: 1 cm größer als das Feld', dauer: 7, kamera: { pos: S(a.x - 800, 3500, 1500), ziel: S(a.x + 80, 200, 1250) }, farbig: alt,
    text: `Dieses Feld ist ${cm(a.br)} cm breit und ${cm(a.ho)} cm hoch, ihr schneidet ${zu(a)} cm. Der Zentimeter mehr klemmt die Wolle fest, sie braucht keine Schrauben. Handschuhe und Staubmaske tragen.`,
    bewegungen: [{ b: a.b, start: 4.6, dauer: 1.8, lager: raus(520), kran: { kapitel: 1, start: 1.4, dauer: 0.5, hoehe: 0 } }],
    masse: [{ a: S(a.x0, 2, a.z0 + 400), b: S(a.x1, 2, a.z0 + 400), text: `${cm(a.br)} cm`, dy: -18, ab: 0.4 }],
    fahnen: [{ an: S(a.x, 540, 1600), text: `Zuschnitt ${zu(a)} cm`, chip: a.b.buchstabe, dx: -150, dy: -60, ab: 2 }],
  }, {
    titel: 'Von oben nach unten einklemmen', dauer: 1.8 + rest.length * takt, kamera: raum, farbig: alt,
    text: `Oben ansetzen und nach unten eindrücken, bis die Wolle überall an der Gipskartonplatte dahinter anliegt. Nicht zusammenstauchen.${w.rolle('ELK').length ? ' Wo ein Kabel am Ständer läuft, die Wolle dort zwei Finger tief einschneiden und über das Kabel legen.' : ''}${w.rolle('ELD').some((q) => q.b.schritt !== step.id && exp.schritte.find((s) => s.id === q.b.schritt).lfd < step.lfd) ? ' Hinter den Dosen der anderen Seite eine passende Mulde ausschneiden.' : ''}`,
    bewegungen: rest.map((q, i) => ({ b: q.b, start: 0.5 + i * takt, dauer: 1.1, von: raus(520) })),
    fahnen: rest.map((q, i) => ({ an: S(q.x, 0, q.z0 + q.ho * 0.55), text: zu(q), dx: 0, dy: (i % 2) * 46 - 23, ab: 1.6 + i * takt })),
    personen: [{ nr: 1, pos: S(lang * 0.97, 1500, ROH), blick: S(lang * 0.6, 0, ROH) }],
  }, {
    titel: 'Kontrolle', dauer: 5, kamera: raum, farbig: alt,
    text: 'Kein Spalt an Ständern, Schwelle und Rähm. Nichts steht über die Ständer heraus, sonst liegt die nächste Platte nicht an.',
  }] }
}
