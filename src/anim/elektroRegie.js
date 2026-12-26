/**
 * Drehbuch Elektroleitungen in den Innenwänden (wand.leitungen): Kerben im Rähm, Kabelschellen, Kabel. Dosenlöcher und Dosen
 * folgen beim Schließen der Wand (gkRegie.js). Kabelwege, Schellen und Kerben kommen aus dem Export (hsb_elektro.py).
 */
import { cm } from './stepPlan.js'
import { bogen } from './bauBild.js'
import { RAHMEN, reihung, wandSeite } from './gkRegie.js'

const ROH = -15
const plus = (a, b, f = 1) => a.map((v, i) => v + b[i] * f)

/** Weg eines Kabels in Revit-mm: at(s) = Punkt nach s mm, l = Länge */
export function kabelWeg(b, exp) {
  const o = b.familie.orte[0], k = exp.familien[o[0]].koerper[0], ax = [4, 7, 10].map((i) => o.slice(i, i + 3))
  const p = bogen(k.rohr, k.radius).map((q) => [0, 1, 2].map((i) => o[1 + i] + ax[0][i] * q[0] + ax[1][i] * q[1] + ax[2][i] * q[2])), lauf = [0]
  for (let i = 1; i < p.length; i++) lauf.push(lauf[i - 1] + Math.hypot(...plus(p[i], p[i - 1], -1)))
  const l = lauf[lauf.length - 1]
  return { b, name: (o[0].match(/K\d+$/) || ['Kabel'])[0], adern: (o[0].match(/^NYM-(\d)/) || [])[1], p, l, d: k.d,
    at(s) { const t = Math.min(l, Math.max(0, s)); let i = 1; while (i < p.length - 1 && lauf[i] < t) i++; return plus(p[i - 1], plus(p[i], p[i - 1], -1), (t - lauf[i - 1]) / (lauf[i] - lauf[i - 1] || 1)) } }
}

/** Alles für Drehbuch und Zeichnung eines Leitungsschritts, von der offenen Wandseite aus gesehen */
export function leitungenVon(w, step, exp) {
  const erste = w.rolle('GKP').find((q) => (exp.schritte.find((s) => s.id === q.b.schritt).lfd ?? 0) < step.lfd), S = wandSeite(w, !erste || erste.s0 < w.tief / 2)
  const im = (r) => w.rolle(r).filter((q) => q.b.schritt === step.id).map((q) => q.b)
  const kabel = im('ELK').map((b) => kabelWeg(b, exp)).sort((a, b) => a.name.localeCompare(b.name))
  // Jede Schelle gehört zu dem Kabel, dessen Achse durch sie läuft; Reihenfolge = Weg des Kabels
  const schellen = im('ELH').map((b) => {
    const o = b.familie.orte[0], m = o.slice(1, 4); let best = null
    for (const k of kabel) for (let s = 0; s <= k.l; s += 5) { const d = Math.hypot(...plus(k.at(s), m, -1)); if (!best || d < best.d) best = { d, k, s } }
    return { b, m, weg: o.slice(4, 7), k: best.k, s: best.s, oben: Math.abs(o[4 + 2]) < 0.5 && Math.abs(o[7 + 2]) < 0.5, p: S.T(m) }
  }).sort((a, b) => a.k.name.localeCompare(b.k.name) || a.s - b.s)
  for (const k of kabel) k.schellen = schellen.filter((q) => q.k === k)
  const kerben = w.rolle('TP').flatMap(({ b }) => (b.kerben || []).filter((k) => k.schritt === step.id).map((k) => {
    const P = (u, v, t) => S.T(plus(plus(plus(b.lage.ursprung, b.lage.x, u), b.lage.y, v), b.lage.z, t)), a = P(k.u0, k.v0, k.w0), c = P(k.u1, k.v1, k.w1)
    return { b, x0: Math.min(a[0], c[0]), x1: Math.max(a[0], c[0]), x: (a[0] + c[0]) / 2, z0: Math.min(a[2], c[2]), z1: Math.max(a[2], c[2]), tief: Math.abs(a[1] - c[1]) }
  })).sort((a, b) => a.x - b.x)
  // Dosenplätze aus dem späteren Schritt: Mitte der Dosengruppe und die Dose, in der die Kabel ankommen
  const dosen = w.rolle('ELD').map((q) => S.T(q.b.familie.orte[0].slice(1, 4))).sort((a, b) => a[0] - b[0]), plaetze = []
  for (const d of dosen) { const g = plaetze[plaetze.length - 1]; if (g && d[0] - g.xs[g.xs.length - 1] < 120) g.xs.push(d[0]); else plaetze.push({ xs: [d[0]], z: d[2] }) }
  const staender = w.rolle('ES', 'AS', 'ST', 'KS').map(S.lage).sort((a, b) => a.x - b.x)
  plaetze.forEach((g, i) => {
    g.x = (g.xs[0] + g.xs[g.xs.length - 1]) / 2; g.name = plaetze.length === 2 ? ['linker Platz', 'rechter Platz'][i] : `Platz ${i + 1}`
    g.enden = kabel.flatMap((k) => [k.at(0), k.at(k.l)].map((p) => ({ k, p, q: S.T(p) }))).filter((e) => Math.abs(e.q[0] - g.x) < 200 && Math.abs(e.q[2] - g.z) < 200)
  })
  return { ...S, S: S.S, kabel, schellen, kerben, plaetze, staender }
}

export function leitungen(w, im, step, exp) {
  const g = leitungenVon(w, step, exp), { S, raus, kabel, schellen, kerben, plaetze } = g, { lang, H } = w
  const alt = [...w.rolle(...RAHMEN, 'MDG', 'GKP').filter((q) => q.b.schritt !== step.id)].map((q) => q.b)
  const raum = { pos: S(lang * 0.42, 5000, 1850), ziel: S(lang * 0.5, 0, 1330) }, mann = (nr, x, t, bx) => ({ nr, pos: S(x, t, ROH), blick: S(bx, 0, ROH) })
  // Stehleiter vor der Wand, eine Person steht darauf: das Rähm liegt auf 2,7 m
  const leiter = (x) => ({ leitern: [[1150, 760], [370, 740]].map(([t, o]) => ({ a: S(x, t, ROH), b: S(x, o, ROH + 1250), quer: w.richt(1, 0, 0) })), auf: { nr: 2, pos: S(x, 830, ROH + 840), blick: S(x, 0, ROH) } })
  const chip = (b) => b.buchstabe, kb = kerben[0], links = plaetze[0], zuOst = kb.x < links.x ? -1 : 1 // Seite des Ständers neben der Kerbe
  const kamKerbe = { pos: S(kb.x - zuOst * 190, 330, kb.z0 - 150), ziel: S(kb.x + zuOst * 5, 0, kb.z0 + 6) }
  const ende = (e) => ({ an: e.p, text: e.k.name, chip: chip(e.k.b) })
  const strecke = (k) => { const q = k.p.map((p) => plus(p, raus(6))); return q.slice(1).map((p, i) => ({ a: q[i], b: p })).filter((s) => Math.hypot(...plus(s.b, s.a, -1)) > 60) }
  /** Kabel wird von vorn nach hinten eingelegt: was noch nicht liegt, hängt vor der Wand */
  const legen = (k, start, dauer) => ({ b: k.b, start, dauer: 0.5, von: raus(260), kurve: {
    laenge: k.l,
    f: (s, rest) => { const v = Math.max(0, s - (k.l - rest)), ab = 330 * (1 - Math.exp(-((v / 260) ** 2))); return plus(plus(k.at(s), raus(ab)), [0, 0, -ab * 0.35]) },
    stationen: [{ start: start + 0.6, dauer, von: k.l, bis: 0 }],
  } })
  const buegel = (k, start, takt) => k.schellen.map((q, i) => ({ b: q.b, teil: 'deckel', start: start + i * takt, dauer: 0.45, von: q.weg.map((v) => v * 38) }))
  const erste = schellen.filter((q) => q.oben).sort((a, b) => Math.abs(a.p[0] - kb.x) - Math.abs(b.p[0] - kb.x) || a.s - b.s)[0]
  const rest = schellen.filter((q) => q !== erste), takt = Math.min(0.24, 6.5 / rest.length)
  const waag = kabel.slice().sort((a, b) => b.schellen.filter((q) => q.oben).length - a.schellen.filter((q) => q.oben).length)[0].schellen.filter((q) => q.oben), senk = kabel[0].schellen.filter((q) => !q.oben)
  const [k1, ...mehr] = kabel, m = Math.floor(waag.length / 2), naheKerbe = (k) => k.schellen.slice().sort((a, b) => Math.hypot(a.p[0] - kb.x, a.p[2] - kb.z0) - Math.hypot(b.p[0] - kb.x, b.p[2] - kb.z0))
  const vor = links.enden.length ? Math.round(links.enden[0].q[1]) : 0
  const loses = kabel.map((k) => [k.at(0), k.at(k.l)].map((p) => ({ k, p })).filter((e) => !plaetze.some((q) => q.enden.some((f) => f.p[0] === e.p[0] && f.p[2] === e.p[2])))).flat()
  const legeKapitel = mehr.map((k, i) => {
    const dl = Math.min(6, 2.2 + k.l / 1600), tk = Math.min(0.2, 2.6 / k.schellen.length), von = plaetze.find((q) => q.enden.some((e) => e.k === k && e.p[0] === k.at(0)[0] && e.p[2] === k.at(0)[2])), zu = plaetze.find((q) => q !== von && q.enden.some((e) => e.k === k))
    return {
      titel: `Kabel ${k.name}: ${zu ? `vom ${von.name.replace('er ', 'en ')} zum ${zu.name.replace('er ', 'en ')}` : 'bis zur nächsten Wand'}`, dauer: 1.1 + dl + 0.4 + k.schellen.length * tk + 0.8, kamera: raum, farbig: alt,
      text: zu
        ? `${k.name} (${chip(k.b)}, ${k.adern} Adern, ${cm(k.l)} cm) beginnt am ${von.name.replace('er ', 'en ')}, geht am Ständer hoch, durch die Kerbe, oben am Rähm entlang und am anderen Ständer wieder herunter. Wieder jeden Bügel schließen.`
        : `${k.name} (${chip(k.b)}, ${k.adern} Adern, ${cm(k.l)} cm) geht vom ${von.name.replace('er ', 'en ')} nach oben und weiter bis in die Ecke. Dort hängt das Ende ${cm(300)} cm herunter und wartet auf die Nachbarwand.`,
      bewegungen: [legen(k, 0.4, dl), ...buegel(k, 1.4 + dl, tk)],
      fahnen: [{ an: k.at(0), text: `${k.name} beginnt hier`, chip: chip(k.b), dx: von === links ? 120 : -130, dy: 60, ab: 0.4 }],
      leitern: leiter(i ? lang * 0.93 : lang * 0.5).leitern,
      personen: [mann(1, i ? lang * 0.62 : lang * 0.1, 1000, i ? lang * 0.8 : lang * 0.2), leiter(i ? lang * 0.93 : lang * 0.5).auf],
    }
  })
  const W = kb.x1 - kb.x0
  const rahmenKerbe = (k, ab) => [[k.x0, k.z0, k.x0, k.z1], [k.x0, k.z1, k.x1, k.z1], [k.x1, k.z1, k.x1, k.z0]].map(([a, b, c, d]) => ({ a: S(a, 1.5, b), b: S(c, 1.5, d), breit: 2, ab }))
  return { kapitel: [{
    titel: 'Überblick', dauer: 7, kamera: raum, farbig: alt,
    text: `In diese Wand kommen ${plaetze.length} Plätze mit je einem Schalter und zwei Steckdosen. ${kabel.length} Kabel laufen oben am Rähm entlang und an zwei Ständern herunter. Kein Ständer wird durchbohrt.`,
    schnur: kabel.flatMap((k, i) => strecke(k).map((s) => ({ ...s, breit: 13, rund: true, ab: 1 + i * 0.9 }))),
    fahnen: plaetze.map((q, i) => ({ an: S(q.x, 0, q.z), text: q.name, dx: i ? 90 : -90, dy: 70, ab: 0.4 })),
  }, {
    titel: 'Erst fragen, dann verlegen', dauer: 6.5, kamera: raum, farbig: alt,
    text: 'Kabel verlegt ihr nur, wenn euer Elektrobetrieb das vorher zugesagt hat. Er schließt an, prüft und meldet an. Sagt er Nein, macht er diesen Schritt selbst. Kein Kabel darf schon irgendwo angeschlossen sein.',
    personen: [mann(1, lang * 0.3, 1500, lang * 0.3), mann(2, lang * 0.55, 1400, lang * 0.5)],
  }, {
    titel: 'Zwei Kerben am Rähm anzeichnen', dauer: 7, kamera: kamKerbe, farbig: alt,
    text: `Direkt neben dem Ständer, an der unteren Kante des Rähms: ${cm(W)} cm breit und ${cm(kb.z1 - kb.z0)} cm hoch. Durch diese Kerbe kommen die Kabel ins Feld. Die zweite sitzt genauso am Ständer beim ${plaetze[plaetze.length - 1].name.replace('er ', 'en ')}.`,
    schnur: rahmenKerbe(kb, 0.6),
    masse: [{ a: S(kb.x0, 3, kb.z1 + 14), b: S(kb.x1, 3, kb.z1 + 14), text: `${cm(W)} cm`, dy: -22, ab: 1.4 }, { a: S(zuOst < 0 ? kb.x1 + 14 : kb.x0 - 14, 3, kb.z0), b: S(zuOst < 0 ? kb.x1 + 14 : kb.x0 - 14, 3, kb.z1), text: `${cm(kb.z1 - kb.z0)} cm`, dx: -zuOst * 50, ab: 2.4 }],
    fahnen: [{ an: S(kb.x + zuOst * 60, 0, kb.z0 - 60), text: 'Ständer', dx: zuOst * 60, dy: 60, ab: 0.4 }],
  }, {
    titel: `Nur ${cm(kb.tief)} cm tief ausstemmen`, dauer: 7.5, kamera: kamKerbe, farbig: alt,
    text: `Links und rechts mit dem Multischneider einsägen, das Holz dazwischen mit dem Stechbeitel herausschlagen. Nicht tiefer als ${cm(kb.tief)} cm: Das Rähm trägt die Decke mit. Kanten brechen, damit nichts am Kabel scheuert.`,
    schnur: rahmenKerbe(kb, 0),
    saegen: [...new Set(kerben.map((k) => k.b))].map((b) => ({ b, start: 2.4 })),
    masse: [{ a: S(zuOst < 0 ? kb.x1 : kb.x0, 0, kb.z0), b: S(zuOst < 0 ? kb.x1 : kb.x0, -kb.tief, kb.z0), text: `${cm(kb.tief)} cm tief`, dx: -zuOst * 80, dy: 34, ab: 3.2 }],
  }, {
    titel: 'So sitzt eine Kabelschelle', dauer: 7.5, kamera: { pos: plus(erste.m, raus(115, -45)).map((v, i) => v + (S(1, 0, 0)[i] - S(0, 0, 0)[i]) * -zuOst * 50), ziel: erste.m }, farbig: alt,
    text: `Erst nur das Unterteil (${chip(erste.b)}): anhalten und mit einer Schraube 3,5 × 25 festziehen. Der Bügel bleibt noch ab. Die Schelle muss frei von Halogen sein und Kabel von 8 bis 12 mm fassen.`,
    bewegungen: [{ b: erste.b, teil: 'unten', start: 0.6, dauer: 1.3, von: erste.weg.map((v) => v * 130) }, { b: erste.b, teil: 'schraube', start: 2.8, dauer: 1.6, von: erste.weg.map((v) => v * 75) }],
    fahnen: [{ an: plus(plus(erste.m, erste.weg, -7), erste.b.familie.orte[0].slice(10, 13), -9), text: 'Unterteil', chip: chip(erste.b), dx: -90, dy: -80, ab: 1.9 }, { an: plus(erste.m, erste.weg, -4), text: 'Schraube 3,5 × 25', dx: 90, dy: 80, ab: 4.4 }],
  }, {
    titel: `Alle ${schellen.length} Schellen setzen`, dauer: 1 + rest.length * takt + 2, kamera: raum, farbig: alt,
    text: `Noch ohne Kabel, dann geht das Einlegen in einem Zug. Oben am Rähm höchstens ${cm(300)} cm Abstand, am Ständer höchstens ${cm(400)} cm. Vor und nach jedem Bogen sitzt immer eine Schelle. Der genaue Plan steht unter „Maße“.`,
    bewegungen: rest.flatMap((q, i) => [{ b: q.b, teil: 'unten', start: 0.6 + i * takt, dauer: 0.6, von: plus(raus(210), q.weg, 15) }, { b: q.b, teil: 'schraube', start: 1.3 + i * takt, dauer: 0.4, von: q.weg.map((v) => v * 60) }]),
    masse: [{ a: plus(waag[m].m, raus(8)), b: plus(waag[m + 1].m, raus(8)), text: `${cm(Math.abs(waag[m + 1].p[0] - waag[m].p[0]))} cm`, dy: 26, ab: 5 }, ...(senk.length > 2 ? [{ a: senk[1].m, b: senk[2].m, text: `${cm(Math.abs(senk[1].p[2] - senk[2].p[2]))} cm`, dx: 56, ab: 6 }] : [])],
    leitern: leiter(lang * 0.68).leitern,
    personen: [mann(1, lang * 0.32, 900, lang * 0.22), leiter(lang * 0.68).auf],
  }, {
    titel: `Kabel ${k1.name} einlegen`, dauer: 6.5, kamera: raum, farbig: alt,
    text: `${k1.name} (${chip(k1.b)}, ${k1.adern} Adern) kommt aus der Ecke, vom Schalter neben der Tür. Von dort in die Schellen legen, durch die Kerbe ins Feld und am Ständer hinunter bis zum ${links.name.replace('er ', 'en ')}. Eine Person hält das Kabel hoch, die andere legt es ein.`,
    bewegungen: [legen(k1, 0.4, 4.2)],
    fahnen: [{ an: k1.at(0), text: `${k1.name} kommt aus der Ecke`, chip: chip(k1.b), dx: 40, dy: 110, ab: 0.4 }],
    leitern: leiter(lang * 0.08).leitern,
    personen: [mann(1, lang * 0.4, 1000, lang * 0.2), leiter(lang * 0.08).auf],
  }, {
    titel: 'Weiter Bogen, Bügel zu', dauer: 7, kamera: { pos: S(kb.x - zuOst * 330, 760, kb.z0 - 230), ziel: S(kb.x, 0, kb.z0 - 45) }, farbig: alt,
    text: `Das Kabel nie knicken: Der Bogen ist mindestens so rund wie der Rand einer Kaffeetasse (Radius ${cm(k1.d * 4)} cm). Dann jeden Bügel zudrücken, bis er hörbar einrastet. Es darf nirgends auf einer Holzkante aufliegen.`,
    bewegungen: (() => { const n = naheKerbe(k1); return n.map((q, i) => ({ b: q.b, teil: 'deckel', start: 0.8 + Math.min(i, 2) * 1.3 + Math.max(0, i - 2) * 0.35, dauer: 0.7, von: q.weg.map((v) => v * 45) })) })(),
    fahnen: [{ an: naheKerbe(k1)[0].m, text: 'Bügel rastet ein', chip: chip(erste.b), dx: -zuOst * 100, dy: 90, ab: 1.6 }],
  }, ...legeKapitel, {
    titel: 'Enden kürzen und beschriften', dauer: 7, kamera: { pos: S(links.x - zuOst * 520, 1050, links.z + 380), ziel: S(kb.x - zuOst * 90, 40, links.z + 10) }, farbig: alt,
    text: `Jedes Kabel steht ${cm(vor)} cm vor dem Holz und wird dort abgeschnitten. Mit Klebeband beschriften: ${reihung(links.enden.map((e) => e.k.name))} am ${links.name.replace('er ', 'en ')}${plaetze.slice(1).map((q) => `, ${reihung(q.enden.map((e) => e.k.name))} am ${q.name.replace('er ', 'en ')}`).join('')}. Kommt die Platte, findet ihr sonst nichts wieder.`,
    masse: [{ a: S(links.enden[0].q[0], 0, links.enden[0].q[2] - 45), b: S(links.enden[0].q[0], vor, links.enden[0].q[2] - 45), text: `${cm(vor)} cm`, dy: 30, ab: 1 }],
    fahnen: links.enden.map((e, i) => ({ ...ende(e), dx: i ? 90 : -90, dy: i ? 60 : -90, ab: 2 + i * 0.8 })),
  }, {
    titel: 'Foto, dann schaut der Betrieb', dauer: 6.5, kamera: raum, farbig: alt,
    text: 'Jedes Feld mit angelegtem Zollstock fotografieren: So wisst ihr in zehn Jahren noch, wo ihr nicht bohren dürft. Der Elektrobetrieb schaut sich alles an, erst danach kommen Dämmung und Platten.',
    fahnen: [...plaetze.flatMap((q) => q.enden.map((e, i) => ({ ...ende(e), dx: i ? 80 : -80, dy: i ? 60 : 20 }))), ...loses.map((e) => ({ ...ende(e), text: `${e.k.name}, geht weiter`, dx: g.T(e.p)[0] < lang / 2 ? 60 : -60, dy: 90 }))],
  }] }
}
