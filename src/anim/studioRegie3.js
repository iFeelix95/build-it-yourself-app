/**
 * Drehbücher Gartenstudio: Vorderwand (W2) und Seitenwände (W3, W4). Gleicher Ablauf wie die Rückwand in studioRegie.js,
 * dazu Türen, Fenster, schräges Rähm und das Einsetzen der Seitenwände zwischen die langen Wände.
 */
import { cm } from './stepPlan.js'
import { cm2 } from './regieHilfe.js'

const mann = (w, nr, u, s, z, bu, bs) => ({ nr, pos: w.P(u, s, z), blick: w.P(bu, bs, z) })
export const RAHMEN = ['BP', 'TP', 'ES', 'AS', 'ST', 'KS', 'TR', 'HD', 'SL', 'CT', 'CB', 'SU', 'SO', 'SRI']
export const NAME = { W1: 'Rückwand', W2: 'Vorderwand', W3: 'linke Seitenwand', W4: 'rechte Seitenwand' }

/** Montagelatte liegend aufnageln: gemeinsam für Rückwand und Vorderwand */
export function latteKapitel(w, mdg, rest = {}) {
  const { L, H, lang, richt } = w, kippId = `kipp-${w.modul}`, n = mdg.b.teile.zyl.map((q, i) => ({ i, p: w.Q(q) }))
  const unten = n.filter((q) => q.p[2] < 60), oben = n.filter((q) => q.p[2] > H - 60), feld = n.filter((q) => !unten.includes(q) && !oben.includes(q)), m = (l) => l.reduce((a, q) => a + q.p[0], 0) / l.length
  return {
    titel: 'Schräge Latte aufnageln', dauer: 8, kamera: { pos: w.P(lang * 0.5, 5600, 5200), ziel: w.P(lang * 0.5, 1700, 0) },
    text: `Stimmt der Winkel, sofort die Montagelatte (${mdg.b.buchstabe}) schräg darüber nageln: je Ende ${unten.length} Nägel 3,1 × 90, auf jedem Ständer dazwischen einer. Sie hält den Rahmen beim Aufrichten in Form und sitzt später außen, wo sie nicht stört.`,
    bewegungen: [{ b: mdg.b, teil: 'blech', start: 0.5, dauer: 1.4, von: richt(0, -400, 0), kippId }, ...[...unten, ...oben].map((q, i) => ({ b: mdg.b, teil: q.i, start: 2.4 + i * 0.3, dauer: 0.4, kippId })), { b: mdg.b, teil: feld.map((q) => q.i), start: 5.4, dauer: 0.6, kippId }],
    fahnen: [{ an: L(m(unten), -30, 30), text: `${unten.length} Nägel in die Schwelle`, dx: 90, dy: -60, ab: 3.6 }, { an: L(m(oben), -30, H - 30), text: `${oben.length} Nägel ins Rähm`, dx: -70, dy: 60, ab: 4.8 }], ...rest,
  }
}

/* ── 01 Rahmen liegend ── */
export function rahmenMitOeffnung(w, im) {
  const { P, L, H, lang, tief, richt } = w, kippId = `kipp-${w.modul}`, auf = richt(0, -420, 0), vorn = w.modul === 'W2'
  const bp = im('BP'), tp = im('TP')[0], st = im('ES', 'AS', 'ST', 'KS'), tr = im('TR'), hd = im('HD'), ct = im('CT'), sl = im('SL'), cb = im('CB'), sri = im('SRI'), mdg = im('MDG'), d = bp[0].z1, achsen = st.map((q) => q.u)
  const lang_ = (q) => st.some((e) => Math.abs(e.u - q.u) < 5), sk = [...im('SU'), ...im('SO')], skS = sk.filter(lang_), skR = sk.filter((q) => !lang_(q)), teller = sri.filter((q) => /TK/.test(q.b.material)), schraeg = sri.filter((q) => /HB/.test(q.b.material))
  const amRiegel = sri.filter((q) => sl.length && !teller.includes(q) && !schraeg.includes(q) && (q.z0 + q.z1) / 2 < 1200), amSturz = sri.filter((q) => !teller.includes(q) && !schraeg.includes(q) && !amRiegel.includes(q))
  const leg = (q, start, dauer = 0.7) => ({ b: q.b, start, dauer, von: auf, kippId }), dreh = (l, start, takt, dauer = 0.6) => l.map((q, i) => ({ b: q.b, start: start + i * takt, dauer, kippId }))
  const oben = { pos: P(lang * 0.46, 6900, 5000), ziel: P(lang * 0.5, 1750, 0) }, wer = NAME[w.modul], h = (u) => { const e = st.reduce((a, q) => (Math.abs(q.u - u) < Math.abs(a.u - u) ? q : a)); return e.z1 + d }
  const kap = [{
    titel: 'Überblick', dauer: 5.5, kamera: { pos: P(-2400, 7400, 4600), ziel: P(lang * 0.52, 1600, -300) },
    text: vorn ? 'Die Vorderwand hat zwei Türöffnungen. Deshalb besteht die Schwelle aus drei Stücken. Gebaut wird wieder liegend, das Rähm zeigt zur Rückwand.'
      : `Die ${wer} ist ${cm(lang)} cm lang und passt genau zwischen Vorder- und Rückwand. Vorn ist sie höher als hinten, das gibt dem Dach sein Gefälle.${sl.length ? ' Sie bekommt das Fenster.' : ''}`,
    schnur: [[P(0, 0, 2), P(lang, 0, 2)], [P(0, tief, 2), P(lang, tief, 2)], [P(0, 0, 2), P(0, tief, 2)], [P(lang, 0, 2), P(lang, tief, 2)]].map(([p, q]) => ({ a: p, b: q, breit: 30 })),
    fahnen: [{ an: P(lang * 0.6, tief / 2, 0), text: `Hier steht die ${wer} später`, dx: 60, dy: -110 }, { an: L(lang * 0.45, tief, 1500), text: 'Hier liegt der Rahmen beim Bauen', dx: -40, dy: 90 }],
  }, {
    titel: 'Schwelle und Rähm auslegen, Mitten anzeichnen', dauer: 3 + achsen.length * 0.4 + 1.4, kamera: oben,
    text: vorn ? `Die drei Schwellenstücke (${bp[0].b.buchstabe}) ans Rähm halten, außen bündig, und die Ständermitten in einem Strich über beide Hölzer ziehen. Dann die Schwellenstücke an ihren Platz legen.`
      : `Schwelle (${bp[0].b.buchstabe}) und Rähm nebeneinanderlegen und alle Mitten zusammen anzeichnen. Das Rähm liegt danach schräg: vorn ${cm(Math.max(h(0), h(lang)))} cm von der Schwelle, hinten ${cm(Math.min(h(0), h(lang)))} cm, außen gemessen.`,
    bewegungen: [...bp.map((q, i) => leg(q, 0.3 + i * 0.4)), leg(tp, 1.5)],
    masse: achsen.map((u, i) => ({ a: L(i ? achsen[i - 1] : 0, -2, H), b: L(u, -2, h(u)), text: cm2(u - (i ? achsen[i - 1] : 0)), dy: i % 2 ? 46 : 22, ab: 2.8 + i * 0.4 })),
    fahnen: [{ an: L(lang * 0.32, 0, h(lang * 0.32) - 30), text: 'Rähm', chip: tp.b.buchstabe, dx: -30, dy: -70, ab: 2 }, { an: L(Math.min(lang * 0.2, 800), 0, d / 2), text: 'Schwelle', chip: bp[0].b.buchstabe, dx: -30, dy: -70, ab: 1 }],
  }, {
    titel: 'Lange Ständer einlegen', dauer: 1 + st.length * 0.55 + 1.6, kamera: oben,
    text: vorn ? `Die ${st.length} langen Ständer (${st[0].b.buchstabe}) sind alle ${cm(st[0].z1 - st[0].z0)} cm lang. Jeder liegt mittig auf seinem Strich.` : `Jeder der ${st.length} Ständer hat eine andere Länge, von ${cm(Math.max(...st.map((q) => q.z1 - q.z0)))} bis ${cm(Math.min(...st.map((q) => q.z1 - q.z0)))} cm. Die Nummer auf dem Holz muss zur Nummer im Plan passen. Die schräge Kante liegt oben am Rähm.`,
    bewegungen: st.map((q, i) => leg(q, 0.5 + i * 0.55)),
    fahnen: st.map((q, i) => ({ an: L(q.u, 0, i % 2 ? 1750 : 1250), text: String(i + 1), dx: 0, dy: -4, ab: 1.1 + i * 0.55 })),
  }, {
    titel: 'Ständer verschrauben', dauer: 0.6 + skS.length * 0.13 + 1.8, kamera: { pos: P(-1700, 6000, 4000), ziel: P(lang * 0.52, 1200, 0) },
    text: `Wie bei der Rückwand: unten und oben je 2 Schrauben 6 × 140 (${skS[0].b.buchstabe}), je 4 cm von der Kante. Zusammen ${skS.length} Stück.`,
    bewegungen: dreh(skS, 0.4, 0.13, 0.5),
  }]
  if (tr.length) kap.push({
    titel: 'Laibungsständer danebenstellen', dauer: 1 + tr.length * 0.9 + 4, kamera: { pos: P(tr[0].u - 500, 4300, 3200), ziel: P((tr[0].u + tr[tr.length - 1].u) / 2, 1100, 0) },
    text: `Die ${tr.length} dicken Ständer (${tr[0].b.buchstabe}, 8 × 16 cm) tragen ${vorn ? 'die Stürze' : 'den Sturz'}. Dicht an den langen Ständer legen und von der Öffnung aus je 3 Tellerkopfschrauben 6 × 120 (${teller[0].b.buchstabe}) hindurch.`,
    bewegungen: [...tr.map((q, i) => leg(q, 0.5 + i * 0.9)), ...dreh(teller, 1.2 + tr.length * 0.9, 0.15), ...dreh(skR.filter((q) => tr.some((e) => Math.abs(e.u - q.u) < 45) && q.z0 < 200), 1.6 + tr.length * 0.9, 0.15)],
    masse: tr.length > 1 ? [{ a: L(tr[0].u1, 0, 1000), b: L(tr[1].u0, 0, 1000), text: `${cm(tr[1].u0 - tr[0].u1)} cm Öffnung`, dy: 24, ab: 2.6 }] : [],
  })
  if (hd.length) kap.push({
    titel: `${hd.length > 1 ? 'Stürze' : 'Sturz'} und Füllständer darüber`, dauer: 8.5, kamera: { pos: P(hd[0].u - 300, 5400, 2400), ziel: P((hd[0].u + hd[hd.length - 1].u) / 2, 2150, 0) },
    text: `${hd.length > 1 ? 'Je Tür ein Sturz' : 'Der Sturz'} (${hd[0].b.buchstabe}), 6 × 16 cm, liegt flach auf den Laibungsständern. Je Ende 2 Schrauben von oben. Der kurze Füllständer (${ct[0].b.buchstabe}) stützt darüber das Rähm, mit 2 Schrauben von unten und 2 von oben.`,
    bewegungen: [...hd.map((q, i) => leg(q, 0.5 + i * 0.7)), ...dreh(amSturz.filter((q) => !ct.some((e) => Math.abs(e.u - q.u) < 5)), 2.2, 0.2), ...ct.map((q, i) => leg(q, 3.9 + i * 0.5)), ...dreh([...amSturz.filter((q) => ct.some((e) => Math.abs(e.u - q.u) < 5)), ...skR.filter((q) => q.z0 > 2000 && ct.some((e) => Math.abs(e.u - q.u) < 5))], 5.4, 0.15)],
    masse: [{ a: L(hd[0].u0 + 40, 0, d), b: L(hd[0].u0 + 40, 0, hd[0].z0), text: `${cm(hd[0].z0 - d)} cm`, dx: -50, ab: 1.6 }],
  })
  if (sl.length) kap.push({
    titel: 'Brüstungsriegel und Füllständer', dauer: 7.5, kamera: { pos: P(sl[0].u - 300, 4000, 2300), ziel: P(sl[0].u, 900, 0) },
    text: `Den Riegel (${sl[0].b.buchstabe}) zwischen die Laibungsständer setzen, Unterkante ${cm(sl[0].z0)} cm ab Schwelle unten. Links und rechts je 2 Schrauben 5 × 80 schräg von oben. Darunter den kurzen Füllständer. Die Öffnung ist jetzt 103 × 103 cm.`,
    bewegungen: [leg(sl[0], 0.5), ...dreh(schraeg, 1.6, 0.25), leg(cb[0], 3.2), ...dreh([...amRiegel, ...skR.filter((q) => q.z0 < 200 && Math.abs(q.u - cb[0].u) < 5)], 4.4, 0.2)],
    masse: [{ a: L(sl[0].u1 - 60, 0, sl[0].z1), b: L(sl[0].u1 - 60, 0, hd[0].z0), text: `${cm(hd[0].z0 - sl[0].z1)} cm`, dx: 56, ab: 2.4 }],
  })
  const dia = cm(Math.round(Math.hypot(lang, H))), lat = mdg.find((q) => q.z1 - q.z0 < 300), diag = mdg.find((q) => q !== lat)
  if (lat) kap.push({
    titel: 'Latte über die Türen nageln', dauer: 6.5, kamera: { pos: P(lang * 0.5, 4300, 3600), ziel: P(lang * 0.5, 700, 0) },
    text: `Eine gerade Latte (${lat.b.buchstabe}) ${cm(lat.z0)} cm über der Schwelle quer über beide Öffnungen nageln. Ohne sie klappen die drei Schwellenstücke beim Aufrichten auseinander.`,
    bewegungen: [{ b: lat.b, teil: 'blech', start: 0.5, dauer: 1.2, von: auf, kippId }, ...lat.b.teile.zyl.map((_, i) => ({ b: lat.b, teil: i, start: 2.2 + i * 0.4, dauer: 0.4, kippId }))],
  })
  if (vorn) kap.push({
    titel: 'Rechter Winkel: beide Diagonalen gleich', dauer: 7, kamera: { pos: P(lang * 0.5, 5200, 6000), ziel: P(lang * 0.5, 1800, 0) },
    text: `Von Ecke zu Ecke ${dia} cm, höchstens 3 mm Unterschied. Zwischen den langen Ständern links und rechts jeder Tür sind jetzt 119 cm frei, auch das oben und unten nachmessen.`,
    schnur: [{ a: L(0, -2, 0), b: L(lang, -2, H), ab: 0.6 }, { a: L(lang, -2, 0), b: L(0, -2, H), ab: 2.4 }],
    masse: [{ a: L(0, -2, 0), b: L(lang, -2, H), text: `1.  ${dia} cm`, dx: 150, dy: 70, ab: 0.8 }, { a: L(lang, -2, 0), b: L(0, -2, H), text: `2.  ${dia} cm`, dx: -150, dy: 70, ab: 2.6 }],
  }, latteKapitel(w, diag))
  kap.push({
    titel: 'Kontrolle', dauer: 6, kamera: oben,
    text: vorn ? 'Alle Ständer auf dem Strich, beide Diagonalen gleich. Die dicken Ständer und die Stürze für die Türen bleiben noch liegen: Ohne sie ist die Wand rund 60 kg leichter.' : 'Beide Außenmaße nachmessen. Stimmen sie, liegt das Rähm richtig schräg, und die Wand ist von selbst im Winkel. Diagonalen messt ihr hier nicht, sie sind ungleich lang.',
    masse: vorn ? [{ a: L(0, 0, H + 40), b: L(lang, 0, H + 40), text: `${cm(lang)} cm`, dy: 22 }, { a: L(-60, 0, 0), b: L(-60, 0, H), text: `${cm(H)} cm`, dx: -44 }] : [{ a: L(-60, 0, 0), b: L(-60, 0, h(0)), text: `${cm(h(0))} cm`, dx: -44, ab: 0.4 }, { a: L(lang + 60, 0, 0), b: L(lang + 60, 0, h(lang)), text: `${cm(h(lang))} cm`, dx: 44, ab: 1 }, { a: L(0, 0, -50), b: L(lang, 0, -50), text: `${cm(lang)} cm`, dy: -24, ab: 1.6 }],
  })
  return { kapitel: kap }
}

/* ── 03 Türstürze in die stehende Vorderwand ── */
export function tuerstuerze(w, im) {
  const { P, L, H, lang, tief, richt } = w, tr = im('TR'), hd = im('HD'), ct = im('CT'), vm = [...im('SRI'), ...im('SO')], um = (q) => (q.u0 + q.u1) / 2, d = w.rolle('BP')[0].z1
  const teller = vm.filter((q) => /TK/.test(q.b.material)), rest = vm.filter((q) => !teller.includes(q)), beiCt = rest.filter((q) => ct.some((e) => Math.abs(um(e) - um(q)) < 8)), sturz = rest.filter((q) => !beiCt.includes(q))
  const da = w.rolle(...RAHMEN).filter((q) => q.b.schritt === 'W2.01').map((q) => q.b), id = (i) => `tuer-${i}`, zu = (l, h) => l.filter((q) => um(q) > h.u0 - 5 && um(q) < h.u1 + 5), auf = richt(0, -420, 0), b0 = [...tr, ...hd].map((q) => q.b)
  const liegt = (q, i, start, von = auf) => ({ b: q.b, start, dauer: 0.7, kippId: id(i), ...(von ? { von } : {}) }), innen = { pos: P(-900, 7300, 3900), ziel: P(lang * 0.5, 1100, 300) }, t0 = zu(tr, hd[0]), oeff = [t0[0].u1, t0[1].u0], nah = { pos: P(oeff[0] + 900, 2300, 1500), ziel: P(oeff[0] - 30, 60, 950) }
  return { kapitel: [{
    titel: 'Überblick', dauer: 6, kamera: innen, farbig: da,
    text: `Jede Tür bekommt einen Rahmen aus zwei dicken Ständern (${tr[0].b.buchstabe}) und einem Sturz (${hd[0].b.buchstabe}). Er trägt das Dach über der Öffnung. Stützen und Montagelatten bleiben dran.`,
    fahnen: hd.map((h, i) => ({ an: P(um(h), 0, 1100), text: '119 cm frei', dx: i ? 70 : -70, dy: i ? 30 : -40, ab: 0.8 })),
  }, {
    titel: 'Zwei Rahmen auf dem Boden bauen', dauer: 9.5, kamera: { pos: P(lang * 0.5, 6300, 4300), ziel: P(lang * 0.5, 1500, 0) }, farbig: da,
    text: 'Je Tür zwei dicke Ständer parallel hinlegen, den Sturz quer auf die oberen Enden setzen, außen bündig. Je Ende 2 Schrauben 6 × 140 durch den Sturz in den Ständer. Im Liegen kommt ihr gut heran.',
    bewegungen: hd.flatMap((h, i) => [...zu(tr, h).map((q, j) => liegt(q, i, 0.5 + i * 3.6 + j * 0.6)), liegt(h, i, 1.9 + i * 3.6), ...zu(sturz, h).map((q, j) => liegt(q, i, 2.8 + i * 3.6 + j * 0.2, null))]),
    masse: [{ a: L(hd[0].u0, 0, hd[0].z1 + 30), b: L(hd[0].u1, 0, hd[0].z1 + 30), text: `${cm(hd[0].u1 - hd[0].u0)} cm`, dy: 24, ab: 3.4 }],
  }, {
    titel: 'Aufstellen und hineinschieben', dauer: 11, kamera: innen, farbig: [...da, ...b0],
    text: 'Zu zweit aufstellen, rund 28 kg, auf die Schwelle heben und zwischen die langen Ständer schieben. Er muss stramm sitzen. Klemmt er, mit Hammer und einem Stück Holz dazwischen nachhelfen, unten und oben abwechselnd.',
    kippen: hd.map((h, i) => ({ id: id(i), start: 0.8 + i * 4.8, dauer: 3.8, p: P(0, tief, 0), achse: w.achse, rein: w.rein, neigung: w.neigung })),
    personen: [mann(w, 1, hd[0].u0 - 350, tief + 900, 0, um(hd[0]), 0), mann(w, 2, hd[1].u1 + 350, tief + 900, 0, um(hd[1]), 0)],
  }, {
    titel: 'Seitlich festschrauben', dauer: 8.5, kamera: nah, farbig: [...da, ...b0],
    text: `Von der Öffnung aus durch den dicken in den langen Ständer: je Seite 4 Tellerkopfschrauben 6 × 120 (${teller[0].b.buchstabe}). Vorher prüfen, dass beide Hölzer außen bündig sind.`,
    bewegungen: teller.map((q, i) => ({ b: q.b, start: 0.8 + i * 0.35, dauer: 0.7 })),
    masse: [{ a: P(oeff[0] + 2, 80, 0), b: P(oeff[0] + 2, 80, 150), text: '15 cm', dx: 60, ab: 4.4 }, { a: P(oeff[0] + 2, 80, 150), b: P(oeff[0] + 2, 80, 750), text: '60 cm', dx: 60, ab: 4.8 }, { a: P(oeff[0] + 2, 80, 750), b: P(oeff[0] + 2, 80, 1350), text: '60 cm', dx: 60, ab: 5.2 }, { a: P(oeff[0] + 2, 80, 1350), b: P(oeff[0] + 2, 80, 1900), text: '55 cm', dx: 60, ab: 5.6 }],
  }, {
    titel: 'Kurzer Ständer über dem Sturz', dauer: 8, kamera: { pos: P(um(ct[0]) + 1100, 2500, 2050), ziel: P(um(ct[0]), 80, 2230) }, farbig: [...da, ...b0],
    text: `Den Füllständer (${ct[0].b.buchstabe}) mittig über die Tür stellen, genau ${cm2(ct[0].z1 - ct[0].z0)} cm lang. Von unten 2 Schrauben durch den Sturz, von der Leiter aus 2 von oben durch das Rähm.`,
    bewegungen: [...ct.map((q, i) => ({ b: q.b, start: 0.5 + i * 0.8, dauer: 0.9, von: richt(0, 400, 0) })), ...beiCt.map((q, i) => ({ b: q.b, start: 2.8 + i * 0.4, dauer: 0.8 }))],
  }, {
    titel: 'Kontrolle', dauer: 6.5, kamera: innen, farbig: [...da, ...b0, ...ct.map((q) => q.b)],
    text: 'Jede Öffnung ist 103 cm breit und 202,5 cm hoch, ab Studioboden gemessen. Oben, in der Mitte und unten nachmessen, sonst klemmt später die Tür.',
    masse: [{ a: P(oeff[0], tief, 1000), b: P(oeff[1], tief, 1000), text: `${cm(oeff[1] - oeff[0])} cm`, dy: -24, ab: 0.8 }, { a: P(um(hd[1]), tief, 0), b: P(um(hd[1]), tief, hd[1].z0), text: `${cm(hd[1].z0)} cm`, dx: 56, ab: 1.6 }],
  }] }
}

/* ── 02 Seitenwand einsetzen ── */
export function seiteEinsetzen(w, im, step) {
  const { P, L, H, lang, tief, richt } = w, kippId = `kipp-${w.modul}`, sf = im('SF'), sek = im('SEK'), anb = im('ANB')[0], bp = w.rolle('BP')[0], d = bp.z1, wer = NAME[w.modul], letzte = w.modul === 'W4'
  const alt = w.rolle(...RAHMEN).map((q) => q.b), kg = Math.round((step.montage.gewicht_kg || 0) / 10) * 10, innen = { pos: P(lang * 0.5, 5200, 2700), ziel: P(lang * 0.5, 300, 850) }, vorneAmEnde = w.modul === 'W3' ? 0 : lang, e = vorneAmEnde ? lang : 0, ri = e ? 1 : -1
  const ecke = sek.filter((q) => Math.abs(q.u - e) < 120), s1 = sf[0], ks = (s1.s0 + s1.s1) / 2, r = H, hinten = e ? 0 : lang, us = anb.b.teile.quader.map((q) => w.Q([q[0] + Math.max(q[3] * q[12], q[6] * q[13]) / 2, q[1] + (Math.abs(q[4]) * q[12] + Math.abs(q[7]) * q[13]) / 2, 0])[0]).sort((a, b) => a - b)
  const griff = [lang * 0.25, lang * 0.75], bei = (nr, i) => mann(w, nr, griff[i], tief + r + 330, 0, griff[i], 0)
  return { kapitel: [{
    titel: 'Überblick', dauer: 5.5, kamera: { pos: P(lang * 0.5, 6400, 4300), ziel: P(lang * 0.5, 900, 300) }, farbig: alt,
    text: `Die ${wer} wiegt rund ${kg} kg und kommt genau zwischen Vorder- und Rückwand. Links und rechts ist kaum Luft. Deshalb lehnt die Vorderwand oben noch 1 cm nach außen.`,
  }, {
    titel: 'Anschlagbretter außen anschrauben', dauer: 6, kamera: { pos: P(us[0] - 700, -1700, 620), ziel: P(us[0] + 250, 40, -40) }, farbig: alt,
    text: `Die zwei Anschlagbretter (${anb.b.buchstabe}) von der Vorderwand wiederverwenden. Sie stehen 15 cm über den Boden und stoppen die Schwelle.`,
    bewegungen: anb.b.teile.quader.flatMap((_, i) => [{ b: anb.b, teil: `q${i}`, start: 0.4 + i * 1.6, dauer: 0.8, von: richt(0, -250, 0) }, { b: anb.b, teil: [0, 1, 2, 3].map((j) => i * 4 + j), start: 1.3 + i * 1.6, dauer: 0.6 }]),
  }, {
    titel: 'Aufrichten', dauer: 9.5, kamera: { pos: P(lang * 0.5 + 1200, 7400, 3600), ziel: P(lang * 0.5, 1000, 700) }, farbig: alt,
    text: 'Zu zweit am Rähm anheben und langsam hochdrücken, bis die Schwelle an den Brettern steht. Klemmt ein Ende, nicht mit dem Hammer zwingen: die Stützen der Vorderwand eine Umdrehung nachlassen.',
    kippen: [{ id: kippId, start: 1, dauer: 6.5, p: P(0, tief, 0), achse: w.achse, rein: w.rein, neigung: w.neigung }],
    personen: [0, 1].map((i) => ({ ...bei(i + 1, i), mitKippen: { id: kippId, r } })),
  }, {
    titel: 'Ecke zusammenziehen', dauer: 7, kamera: { pos: P(e - ri * 1500, 2300, 1900), ziel: P(e, 120, 1250) }, farbig: alt, glas: [],
    text: 'Die Vorderwand an den Stützen zurück ins Lot drehen, bis die Ecke dicht ist. Außen müssen beide Wände in einer Flucht liegen. Mit zwei Schraubzwingen festhalten.',
    fahnen: [{ an: P(e, tief, 1900), text: 'Schraubzwinge oben', dx: -90, dy: -40, ab: 1 }, { an: P(e, tief, 500), text: 'Schraubzwinge unten', dx: -90, dy: 50, ab: 1.6 }, { an: P(e, 0, 2200), text: 'außen bündig', dx: 110, dy: -60, ab: 2.6 }],
  }, {
    titel: 'Ecke verschrauben', dauer: 8, kamera: { pos: P(e - ri * 1100, 1500, 1500), ziel: P(e, 60, 1100) }, farbig: alt,
    text: `Aus dem Feld heraus 4 Schrauben 8 × 160 (${ecke[0].b.buchstabe}) durch den Randständer in die ${e === vorneAmEnde ? 'Vorderwand' : 'Rückwand'}, 3 cm von der Außenkante, gleichmäßig verteilt. Sie gehen 10 cm in den Nachbarständer.`,
    bewegungen: ecke.map((q, i) => ({ b: q.b, start: 0.8 + i * 1.2, dauer: 1.1 })),
    masse: ecke.slice(0, 2).length > 1 ? [{ a: P(e - ri * 62, 30, ecke[0].z0), b: P(e - ri * 62, 30, ecke[1].z0), text: '60 cm', dx: 56, ab: 4 }] : [],
  }, {
    titel: 'Hintere Ecke genauso', dauer: 6, kamera: { pos: P(hinten + ri * 1100, 1500, 1500), ziel: P(hinten, 60, 1100) }, farbig: alt,
    text: 'Zusammenziehen, Flucht prüfen, 4 Schrauben.',
    bewegungen: sek.filter((q) => !ecke.includes(q)).map((q, i) => ({ b: q.b, start: 0.6 + i * 0.8, dauer: 0.8 })),
  }, {
    titel: 'Schwelle in den Bodenbalken schrauben', dauer: 1 + sf.length * 0.6 + 1.6, kamera: innen, farbig: alt,
    text: `${sf.length} Schrauben 8 × 160 (${s1.b.buchstabe}) senkrecht durch die Schwelle, genau ${cm(ks)} cm von der Außenkante. Darunter liegt der äußere Bodenbalken.`,
    bewegungen: sf.map((q, i) => ({ b: q.b, start: 0.5 + i * 0.6, dauer: 0.6 })), fahnen: sf.map((q, i) => ({ an: P(q.u, ks, d), text: String(i + 1), dx: 0, dy: -46, ab: 0.5 + i * 0.6 })),
  }, {
    titel: letzte ? 'Alle vier Wände stehen' : 'Die Seitenwand sitzt', dauer: 6.5, kamera: { pos: P(lang * 0.5 - 2600, 7600, 4300), ziel: P(lang * 0.5, 1300, 600) }, farbig: alt, alleWaende: letzte,
    text: letzte ? 'Alle vier Ecken noch einmal auf Lot und Flucht prüfen. Stützen und Montagelatten bleiben dran, bis im nächsten Abschnitt die Platten innen sitzen. Bei Sturmwarnung nicht so stehen lassen.' : 'Anschlagbretter abschrauben, ihr braucht sie gleich auf der anderen Seite. Die Stützen bleiben stehen.',
    weg: [{ b: anb.b, start: 1 }],
  }] }
}
