/**
 * Drehbuch Gipskarton an Innenwänden: erste Seite, Mineralwolle im Hohlraum, zweite Seite (wandRegie.js, docs/darstellung.md).
 * Gilt für jede Wand, deren Platten (GKP) und Schrauben (GKS) als Bauteile im Export stehen. Alle Maße aus dem Export.
 */
import { cm } from './stepPlan.js'
import { cm2 } from './regieHilfe.js'

export const GK_SCHRITT = /^wand\.(gk_seite1|daemmung_hohlraum|schliessen)$/
const ROH = -15 // Oberkante Bodenplatte
const RAHMEN = ['BP', 'TP', 'ES', 'AS', 'ST', 'KS', 'TR', 'HD', 'SL', 'CT', 'CB', 'QR', 'FUT', 'ALL']
const ZAHL = ['', 'eine', 'zwei', 'drei', 'vier', 'fünf', 'sechs', 'sieben', 'acht']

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

/** Platten eines Schritts in Montagereihenfolge, mit ihren Schrauben und den Ständern darunter */
export function plattenVon(w, step) {
  const im = (r) => w.rolle(r).filter((q) => q.b.schritt === step.id)
  const gk = im('GKP'), vorn = gk[0].s0 > w.tief / 2, S = wandSeite(w, vorn)
  const folge = gk.sort((a, b) => a.b.reihenfolge - b.b.reihenfolge).map((q, i) => {
    const s = im('GKS').find((e) => e.u > q.u0 && e.u < q.u1), koepfe = s.b.familie.orte.map((o, n) => ({ n, p: S.T(o.slice(1, 4)) }))
    const reihen = [...new Set(koepfe.map((k) => Math.round(k.p[0])))].sort((a, b) => a - b).map((x) => koepfe.filter((k) => Math.abs(k.p[0] - x) < 2).sort((a, b) => a.p[2] - b.p[2]))
    return { ...S.lage(q), nr: i + 1, s, reihen }
  })
  const staender = w.rolle('ES', 'AS', 'ST', 'KS').map(S.lage).sort((a, b) => a.x - b.x)
  return { ...S, folge, staender, dicke: folge[0].s1 - folge[0].s0, seite2: step.vorlage === 'wand.schliessen', stoesse: folge.map((q) => q.x1).filter((x) => x < w.lang - 5).sort((a, b) => a - b) }
}

export function gipskartonSeite(w, im, step) {
  const g = plattenVon(w, step), { S, raus, folge, staender, dicke, seite2 } = g, { lang, H } = w
  const e = folge[0], uk = e.z0, ok = e.z1, chip = e.b.buchstabe, sch = e.s.b.buchstabe, bad = /GKBI/.test(e.b.material)
  const mdg = w.rolle('MDG')[0], ab = mdg && mdg.s1 > w.tief + 5 === g.vorn ? mdg : null
  const alt = [...w.rolle(...RAHMEN), ...w.rolle('MDG', 'DGF', 'GKP').filter((q) => q.b.schritt !== step.id)].map((q) => q.b)
  const raum = { pos: S(lang * 0.42, 5000, 1850), ziel: S(lang * 0.5, 0, 1230) }
  const mann = (nr, x, t, bx) => ({ nr, pos: S(x, t, ROH), blick: S(bx, 0, ROH) })
  const zahlen = folge.map((q) => ({ an: S(q.x, dicke, 1500), text: String(q.nr), dx: 0, dy: 0 }))
  const anzahl = folge.reduce((a, q) => a + q.s.b.familie.orte.length, 0), name = bad ? 'grüne, imprägnierte Gipskartonplatten' : 'Gipskartonplatten'
  const kap = [{
    titel: 'Überblick', dauer: 5.5, kamera: raum, farbig: alt,
    text: `${ZAHL[folge.length].replace(/^./, (c) => c.toUpperCase())} ${name} (${chip}), alle stehend, jede geht vom Boden bis unter die Decke. Eine ganze Platte wiegt rund ${bad ? 32 : 28} kg, tragt sie hochkant zu zweit. ${seite2 ? 'Ihr steht jetzt auf der anderen Seite der Wand. Leitungen und Dämmung sind drin und geprüft.' : 'Die andere Seite bleibt offen, bis Leitungen und Dämmung drin sind.'}`,
    fahnen: folge.map((q) => ({ an: S(q.x, 0, 1500), text: `${q.nr}: ${cm2(q.br)} cm`, dx: 0, dy: 0 })),
  }]
  if (ab) kap.push({
    titel: 'Montagediagonale abnehmen', dauer: 5.5, kamera: raum, farbig: alt,
    text: 'Die schräge Latte sitzt auf dieser Seite im Weg. Sie darf jetzt ab: Die Wand ist mit den Nachbarwänden verschraubt und steht von allein.',
    fahnen: [{ an: S(lang * 0.45, 30, 1500), text: 'Latte ab, Nägel ziehen', chip: ab.b.buchstabe, dx: -120, dy: -60 }],
    weg: [{ b: ab.b, start: 3.4 }],
  })
  kap.push({
    titel: 'Ständermitten anzeichnen', dauer: 7, kamera: raum, farbig: alt,
    text: `Die Mitte jedes Ständers unten auf dem Beton und oben am Rähm markieren. Sind die Platten dran, seht ihr die Ständer nicht mehr. ${seite2 ? 'Die Stöße liegen auf anderen Ständern als auf der ersten Seite, das macht die Wand steifer und leiser.' : 'Zwei Platten treffen sich immer auf einer Ständermitte.'}`,
    schnur: staender.map((q, i) => ({ a: S(q.x, 2, ROH), b: S(q.x, 2, H), ab: 0.8 + i * 0.35 })),
    fahnen: g.stoesse.map((x, i) => ({ an: S(x, 2, 1900), text: 'Hier stoßen zwei Platten zusammen', dx: i ? 70 : -70, dy: i ? -90 : -40, ab: 3.4 })),
  })
  const schmal = [...folge].filter((q) => q.br < 1245)
  const kz = kap.length
  kap.push({
    titel: 'Erste Platte zuschneiden', dauer: 6.5, kamera: { pos: S(e.x + 700, 4300, 1700), ziel: S(e.x + 150, 300, 1300) }, farbig: alt,
    text: `Platte 1 wird ${cm2(e.br)} cm breit. Karton an der Schiene mit dem Cutter anritzen, Platte über die Kante brechen, hinten durchschneiden, Kante glatt hobeln. ${schmal.length > 1 ? `Auch Platte ${schmal.slice(1).map((q) => q.nr).join(' und ')} wird schmaler.` : ''}`.trim(),
        masse: [{ a: S(e.x0, 580, 1750), b: S(e.x1, 580, 1750), text: `${cm2(e.br)} cm`, dy: -18, ab: 1 }, { a: S(e.x1 + 40, 580, uk), b: S(e.x1 + 40, 580, ok), text: `${cm(ok - uk)} cm, nicht kürzen`, dx: 90, ab: 1 }],
  }, {
    titel: 'Auf Klötze stellen, Schnittkante in die Ecke', dauer: 6.5, kamera: { pos: S(e.x0 < 5 ? 1250 : e.x0 - 900, 1500, 620), ziel: S(e.x0 < 5 ? e.x1 - 60 : e.x0 + 60, dicke, 160) }, farbig: alt,
    text: `Zwei Klötze unterlegen, ${cm(uk - ROH)} cm hoch: ein Rest Kantholz (8 cm) und darauf ein Rest der 22er OSB. So passt die ganze Platte ohne Kürzen, und der Fußboden verdeckt später den unteren Rand. Die geschnittene Kante kommt in die Raumecke, die abgeflachte Werkskante auf die Ständermitte.`,
    bewegungen: [{ b: e.b, start: 0.4, dauer: 1.6, lager: raus(560), kran: { kapitel: kz, start: 0.3, dauer: 0.5, hoehe: 0 } }], // steht seit dem Zuschnitt davor
    masse: [{ a: S(e.x0 < 5 ? e.x1 - 130 : e.x0 + 130, dicke + 2, ROH), b: S(e.x0 < 5 ? e.x1 - 130 : e.x0 + 130, dicke + 2, uk), text: `${cm(uk - ROH)} cm`, dx: -56, ab: 2.2 }],
    fahnen: [{ an: S(e.x0 < 5 ? e.x1 : e.x0, dicke, 330), text: 'Kante genau auf der Ständermitte', dx: e.x0 < 5 ? 110 : -110, dy: -70, ab: 2.8 }],
  })
  // Nahaufnahme: fünf Schrauben an der Stoßkante in Brusthöhe
  const kante = e.x0 < 5 ? e.reihen[e.reihen.length - 1] : e.reihen[0], nah = kante.filter((k) => k.p[2] > 900).slice(0, 4), xk = nah[0].p[0], xr = e.x0 < 5 ? e.x1 : e.x0, r = e.x0 < 5 ? 1 : -1
  const reinRichtung = raus(60), uebrig = e.s.b.familie.orte.map((_, n) => n).filter((n) => !nah.some((k) => k.n === n))
  kap.push({
    titel: 'Schrauben: Kopf knapp unter den Karton', dauer: 8, kamera: { pos: S(xk + r * 210, 520, nah[1].p[2] + 60), ziel: S(xk - r * 10, 0, nah[1].p[2] - 140) }, farbig: alt,
    text: `Schnellbauschrauben 3,9 × 35 (${sch}). Der Kopf sitzt eine Spur tiefer als der Karton, reißt ihn aber nicht auf. Dafür gibt es den Tiefenanschlag am Akkuschrauber (Bit PH2). Steht ein Kopf vor, seht ihr ihn später durch die Farbe.`,
    bewegungen: [...nah.map((k, i) => ({ b: e.s.b, teil: k.n, start: 0.6 + i * 1.2, dauer: 1, von: reinRichtung })), { b: e.s.b, teil: uebrig, start: 6.4, dauer: 0.8, von: reinRichtung }],
    masse: [0].map((i) => ({ a: S(xk, dicke + 2, nah[i].p[2]), b: S(xk, dicke + 2, nah[i + 1].p[2]), text: `${cm(nah[i + 1].p[2] - nah[i].p[2])} cm`, dx: -r * 56, ab: 3 + i * 1.2 }))
      .concat({ a: S(xk, dicke + 2, nah[1].p[2] + 25), b: S(xr, dicke + 2, nah[1].p[2] + 25), text: `${cm(Math.abs(xr - xk))} cm zum Rand`, dy: -20, ab: 2 }),
  }, {
    titel: 'Die nächsten Platten dicht anstoßen', dauer: 1 + (folge.length - 1) * 3.4 + 0.6, kamera: raum, farbig: alt,
    text: `Eine Person drückt die Platte an und hält sie mit dem Fußheber oben, die andere schraubt: je Ständer ${e.reihen[0].length} Schrauben, von der Mitte nach außen. Zwischen den Platten bleibt keine Lücke. Nicht ins Rähm schrauben: Die Decke biegt sich später ein wenig durch.`,
    bewegungen: folge.slice(1).flatMap((q, i) => [{ b: q.b, start: 0.6 + i * 3.4, dauer: 1.5, von: raus(650) }, ...q.reihen.map((l, j) => ({ b: q.s.b, teil: l.map((k) => k.n), start: 2.2 + i * 3.4 + j * (1.2 / q.reihen.length), dauer: 0.5, von: raus(120) }))]),
    fahnen: zahlen.map((q, i) => ({ ...q, ab: i ? 1.9 + (i - 1) * 3.4 : 0 })),
    personen: [mann(1, lang * 0.2, 1100, lang * 0.45), mann(2, lang * 0.92, 1250, lang * 0.7)],
  }, {
    titel: 'Kontrolle', dauer: 6, kamera: raum, farbig: alt,
    text: `Mit der Hand über die Fläche streichen: Kein Schraubenkopf steht vor, kein Stoß klafft. ${anzahl} Schrauben sind drin, die Klötze wieder raus. ${seite2 ? 'Gespachtelt wird erst, wenn der Estrich trocken ist, sonst reißen die Fugen.' : 'Die offene Seite nicht zustellen, dort geht es mit den Leitungen weiter.'}`,
  })
  return { kapitel: kap }
}

export function hohlraum(w, im, step, exp) {
  const erste = w.rolle('GKP').find((q) => (exp.schritte.find((s) => s.id === q.b.schritt).lfd ?? 0) < step.lfd), { S, raus, lage } = wandSeite(w, !erste || erste.s0 < w.tief / 2)
  const f = im('DGF').map((q) => ({ ...lage(q), ho: q.z1 - q.z0 })).sort((a, b) => a.x - b.x), a = [...f].sort((p, q) => q.br * q.ho - p.br * p.ho)[0], rest = f.filter((q) => q !== a), { lang, tief } = w
  const alt = [...w.rolle(...RAHMEN), ...w.rolle('MDG'), ...w.rolle('GKP').filter((q) => erste && q.b.schritt === erste.b.schritt)].map((q) => q.b)
  const raum = { pos: S(lang * 0.42, 5000, 1850), ziel: S(lang * 0.5, 0, 1230) }, zu = (q) => `${cm(q.br + 10)} × ${cm(q.ho + 10)}`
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
    titel: 'Von oben nach unten einklemmen', dauer: 1.6 + rest.length * 1.3, kamera: raum, farbig: alt,
    text: 'Oben ansetzen und nach unten eindrücken, bis die Wolle überall an der Gipskartonplatte dahinter anliegt. Nicht zusammenstauchen.',
    bewegungen: rest.map((q, i) => ({ b: q.b, start: 0.5 + i * 1.3, dauer: 1.1, von: raus(520) })),
    fahnen: rest.map((q, i) => ({ an: S(q.x, 0, q.z0 + q.ho * 0.55), text: zu(q), dx: 0, dy: (i % 2) * 46 - 23, ab: 1.6 + i * 1.3 })),
    personen: [{ nr: 1, pos: S(lang * 0.97, 1500, ROH), blick: S(lang * 0.6, 0, ROH) }],
  }, {
    titel: 'Kontrolle', dauer: 5, kamera: raum, farbig: alt,
    text: 'Kein Spalt an Ständern, Schwelle und Rähm. Nichts steht über die Ständer heraus, sonst liegt die nächste Platte nicht an.',
  }] }
}
