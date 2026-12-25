/**
 * Drehbuch Trinkwasser im Bad (Modul TW), Kapitelfelder wie in dachRegie.js.
 * TW.01 = Leitungen in der offenen Duschwand W16, TW.02 = Leitungen vor der fertigen Wand W18. Alle Punkte in Revit-mm aus den Bauteilen.
 */
import { box } from './regieHilfe.js'
import { cm } from './stepPlan.js'

export const LOCH_TW = 35 // mm, Durchgang für Rohr d 20 mit Dämmschlauch d 28
export const NAH = (p, von) => ({ pos: [0, 1, 2].map((i) => p[i] + von[i]), ziel: p })

/** Alles, was Drehbuch und Zeichnung brauchen; a = abwasser(exp) (Wandflächen, Rohplatte). null ohne Trinkwasser im Export */
export function trinkwasser(exp, a) {
  const teile = exp.bauteile.filter((b) => b.modul === 'TW' && b.familie && b.familie.orte)
  if (!a || !teile.length) return null
  const o = (b) => b.familie.orte[0].slice(1, 4), typ = (b) => b.familie.orte[0][0]
  const von = (schritt, f) => teile.filter((b) => b.schritt === schritt && f(b))
  const ende = (b) => { const q = b.familie.orte[0]; return [0, 1, 2].map((i) => q[1 + i] + q[7 + i] * 1000) }
  // Stränge auseinanderhalten: kalt liegt höher als warm
  const [zW, zK] = [...new Set(von('TW.02', (b) => b.rolle === 'TWS').map((b) => o(b)[2]))].sort((p, q) => p - q)
  const wandwinkel = von('TW.01', (b) => typ(b) === 'FF-20-WW').sort((p, q) => o(q)[0] - o(p)[0]) // warm links = weiter östlich
  const strang = (z, winkel) => {
    const auf = (b) => Math.abs(o(b)[2] - z) < 1, x = o(winkel)[0]
    const d = von('TW.01', (b) => auf(b) || (Math.abs(o(b)[0] - x) < 25 && o(b)[2] > z)), tee = von('TW.02', (b) => auf(b) && /-T$/.test(typ(b))).map((b) => o(b)[1]), v = von('TW.02', (b) => auf(b) || (/16/.test(typ(b)) && tee.some((y) => Math.abs(y - o(b)[1]) < 1)))
    const rohr1 = d.filter((b) => b.rolle === 'TWR').sort((p, q) => q.laenge - p.laenge)[0], iso1 = d.filter((b) => b.rolle === 'TWI').sort((p, q) => q.laenge - p.laenge)[0]
    const steigt = d.filter((b) => b !== rohr1 && b !== iso1 && b.rolle !== 'TWB' && Math.abs(o(b)[0] - x) < 5)
    const bogen = v.find((b) => typ(b) === 'FF-20-B90'), ts = v.filter((b) => typ(b) === 'FF-20-16-20-T').sort((p, q) => o(q)[1] - o(p)[1]), letztes = ts[ts.length - 1]
    const lang = v.filter((b) => auf(b) && /^(TWR|TWI)$/.test(b.rolle) && Math.abs(b.familie.orte[0][8]) > 0.01)
    const schluss = lang.filter((b) => o(b)[1] < o(letztes)[1]), d16 = v.filter((b) => typ(b).startsWith('ML-16'))
    const kappe16 = d16.map((r) => { const p = /WB/.test(typ(r)) ? null : ende(r); return v.find((b) => typ(b) === 'FF-16-KAP' && Math.abs(o(b)[1] - o(r)[1]) < 1 && (!p || Math.abs(o(b)[0] - p[0]) < 1)) })
    return {
      z, wand: { rohr: rohr1, iso: iso1, ecke: d.filter((b) => !steigt.includes(b) && b !== rohr1 && b !== iso1 && b.rolle !== 'TWB'), steigt, winkel, schrauben: d.filter((b) => typ(b) === 'SCH-WK-5x40'), y: o(rohr1)[1] },
      schellen: v.filter((b) => b.rolle === 'TWS').sort((p, q) => o(p)[1] - o(q)[1]), bogen, ts, letztes, schluss, kupplung: v.find((b) => typ(b) === 'FF-20-K'), kappe20: v.find((b) => typ(b) === 'FF-20-KAP' && auf(b)),
      gebinde: v.filter((b) => (b === bogen || ts.includes(b) || (/^(TWR|TWI)$/.test(b.rolle) && !typ(b).startsWith('ML-16') && !schluss.includes(b)))), d16, kappe16, loch: [a.xB, o(bogen)[1], z],
    }
  }
  const w16 = exp.bauteile.filter((b) => b.modul === 'W16' && b.lage && b.bauteilart === 'Ständer').map((b) => ({ b, ...box(b) }))
  // Zusatzständer für die Fliesen: steht erst seit diesem Schritt, gebohrt wird er mit den anderen
  const zusatz = teile.find((b) => b.rolle === 'TWZ'), zx = o(zusatz)[0], extra = { b: zusatz, neu: true, lo: [zx - 30, w16[0].lo[1], o(zusatz)[2]], hi: [zx + 30, w16[0].hi[1], ende(zusatz)[2]] }
  const kalt = strang(zK, wandwinkel[1]), warm = strang(zW, wandwinkel[0]), holz = teile.find((b) => b.rolle === 'TWH')
  const [x0, x1] = [o(kalt.wand.rohr)[0], ende(kalt.wand.rohr)[0]].sort((p, q) => p - q)
  return {
    ...a, teile, o, typ, ende, kalt, warm, holz, zusatz, ...Object.fromEntries([['holzSchrauben', (z) => Math.abs(z - o(holz)[2]) < 100], ['zusatzSchrauben', (z) => Math.abs(z - o(holz)[2]) >= 100]].map(([n, f]) => [n, von('TW.01', (b) => typ(b) === 'SCH-HB-6x100' && f(o(b)[2])).sort((p, q) => o(p)[0] - o(q)[0])])), hoehe: o(wandwinkel[0])[2], stich: o(wandwinkel[0])[0] - o(wandwinkel[1])[0],
    w16: { staender: w16, vorn: w16[0].hi[1], hinten: w16[0].lo[1], bohr: [...w16, extra].map((q) => ({ ...q, x: (q.lo[0] + q.hi[0]) / 2 })).filter((q) => q.lo[0] > x0 && q.hi[0] < x1).sort((p, q) => p.lo[0] - q.lo[0]) },
  }
}

export const kreis = (p, u, v, d, ab, n = 24) => Array.from({ length: n }, (_, i) => {
  const q = (j) => p.map((c, k) => c + (u[k] * Math.cos(j / n * 2 * Math.PI) + v[k] * Math.sin(j / n * 2 * Math.PI)) * d / 2)
  return { a: q(i), b: q(i + 1), breit: 4, rund: true, ab }
})
export const strich = (a, b, ab = 0, breit = 4) => ({ a, b, breit, rund: true, ab })

/**
 * Langes Rohr durch die Bohrungen fädeln: rest = so weit fehlt es noch. Vor der ersten Bohrung (xE) biegt es sich zum Raum.
 * f(s, rest) = Punkt der Rohrachse, s = Abstand vom vorderen Rohrende.
 */
const faedeln = (xVorn, xE, y, z, r = 900) => (s, rest) => {
  const x = xVorn - rest - s
  if (x >= xE) return [x, y, z]
  const w = Math.min((xE - x) / r, 1.15), rand = (xE - x) - w * r
  return [xE - r * Math.sin(w) - Math.cos(w) * rand, y + r * (1 - Math.cos(w)) + Math.sin(w) * rand, z]
}
/** Letztes Rohr: seitlich vorgebogen (hub), damit es in beide Formteile passt; geht flach an die Wand zurück */
const bogenRohr = (x, y0, l, z) => (s, hub) => {
  const f = Math.sin(Math.min(1, Math.max(0, s / l)) * Math.PI)
  return [x - hub * f, y0 - s + (s / l) * (hub * hub * 2.47 / l), z]
}

/* ── TW.01 Duschwand ── */
function duschwand(a) {
  const { kalt: k, warm: w, w16, holz, o, boden, hoehe } = a, nr = (b) => b.buchstabe, S = ['W16', 'W18', 'W15']
  const yv = w16.vorn, xL = o(k.wand.steigt.find((b) => a.typ(b) === 'FF-20-B90'))[0], xR = o(k.wand.ecke.find((b) => a.typ(b) === 'FF-20-B90'))[0], xm = (xL + xR) / 2, hq = box2(holz)
  const front = { pos: [xm + 500, yv + 3300, 1900], ziel: [xm, yv - 60, 900] }, dusche = { pos: [xL + 1050, yv + 1500, 1550], ziel: [xL + 130, yv - 50, 960] }
  const ecke = { pos: [xR - 1000, yv + 1150, 1250], ziel: [xR - 60, yv - 20, 690] }
  const st = w16.bohr, marke = (q, l, ab) => strich([q.lo[0], yv + 3, l.z], [q.hi[0], yv + 3, l.z], ab), alle = st.flatMap((q) => [marke(q, k, 0), marke(q, w, 0)])
  const loecherAn = (q, ab) => [k, w].flatMap((l) => kreis([q.lo[0] - 3, l.wand.y, l.z], [0, 1, 0], [0, 0, 1], LOCH_TW, ab))
  const xE = st[0].lo[0] - 10, lang = (l, kap) => {
    const vorn = Math.max(o(l.wand.rohr)[0], a.ende(l.wand.rohr)[0]), vi = Math.max(o(l.wand.iso)[0], a.ende(l.wand.iso)[0]), f = faedeln(vorn, xE, l.wand.y, l.z)
    return [[l.wand.rohr, 0], [l.wand.iso, vorn - vi]].map(([b, ab]) => ({ b, start: 0.8, dauer: 5.6, kurve: { f: (s, r) => f(s + ab, r), stationen: [{ start: 0.8, dauer: 5, von: vorn - xE - 130, bis: 45 }, { kapitel: kap + 1, start: 2.6, dauer: 1, von: 45, bis: 0 }] } }))
  }
  const eckStueck = (l) => l.wand.ecke.map((b) => ({ b, start: 0.6, dauer: 1.5, von: [0, 330, 0] }))
  const steig = (l) => [...l.wand.steigt.map((b) => ({ b, start: 0.6, dauer: 2, von: [-20, 480, 0], stationen: [{ start: 0.6, dauer: 1.8, lage: [-20, 0, 0] }, { start: 2.7, dauer: 0.7, lage: [0, 0, 0] }] })), ...l.wand.schrauben.map((b, i) => ({ b, start: 4.2 + i * 1.1, dauer: 0.9, von: [0, 90, 0] }))]
  const F = { k: 'kalt', w: 'warm' }
  return [
    {
      titel: 'Hier arbeitet ihr', dauer: 6, kamera: { pos: [xm + 900, yv + 5600, 5200], ziel: [xm, yv + 300, 700] }, schnitt: ['W16'],
      text: 'Im Bad ist die Wand zur Dusche noch offen, nur ihre Rückseite ist beplankt. In dieser Wand laufen Kalt- und Warmwasser zur Dusche. Das muss fertig und geprüft sein, bevor die Badseite Gipskarton bekommt.',
      fahnen: [{ an: [xm, yv, 2600], text: 'diese Wand, zum Bad offen', dx: 0, dy: -70 }, { an: [xL + 75, yv + 450, 30], text: 'hier wird die Dusche', dx: 60, dy: 90, ab: 1.4 }],
    },
    {
      titel: 'Was ihr vorhabt', dauer: 7, kamera: front, schnitt: S,
      text: 'Links in der Ecke kommen zwei Rohre aus der Wand, dort schließt ihr später die Leitung aus der Technik an. Sie laufen durch vier Ständer bis zur Dusche und dort nach oben zum Thermostat.',
      schnur: [k, w].flatMap((l, i) => [strich([xR, yv + 4, l.z], [o(l.wand.winkel)[0], yv + 4, l.z], 0.8 + i, 7), strich([o(l.wand.winkel)[0], yv + 4, l.z], [o(l.wand.winkel)[0], yv + 4, hoehe], 1.4 + i, 7)]),
      fahnen: [{ an: [xR, yv, k.z], text: 'aus der Technik', dx: -20, dy: 110, ab: 0.6 }, { an: [xL + 75, yv, hoehe], text: 'Thermostat der Dusche', dx: 60, dy: -90, ab: 1.6 }],
    },
    {
      titel: 'Zuerst ein zusätzlicher Ständer', dauer: 9, kamera: { pos: [xL + 900, yv + 3000, 1900], ziel: [st[0].x, yv - 60, 1250] }, schnitt: S,
      text: `Hinter der Dusche kommen Fliesen. Dort dürfen die Ständer höchstens 50 cm auseinanderstehen. Darum diesen Ständer (${nr(a.zusatz)}, ${cm(a.zusatz.laenge)} cm) dazustellen, ${cm(st[1].x - st[0].x)} cm neben den nächsten, Mitte zu Mitte. Oben und unten je zwei Schrauben (${nr(a.zusatzSchrauben[0])}) schräg.`,
      bewegungen: [{ b: a.zusatz, start: 0.6, dauer: 1.8, von: [0, 520, 0] }, ...a.zusatzSchrauben.map((b, i) => { const q = b.familie.orte[0]; return { b, start: 3.6 + i * 0.9, dauer: 0.9, von: [4, 5, 6].map((n) => q[n] * 110) } })],
      masse: [{ a: [st[0].x, yv, 1500], b: [st[1].x, yv, 1500], text: `${cm(st[1].x - st[0].x)} cm`, dy: -24, ab: 2.4 }],
      fahnen: [{ an: [st[0].x, yv, 1900], text: 'zusätzlicher Ständer 6 × 10 cm', chip: nr(a.zusatz), dx: 70, dy: -70, ab: 2 }],
    },
    {
      titel: 'Zwei Höhen an vier Ständern anzeichnen', dauer: 8, kamera: front, schnitt: S,
      text: `Mit dem Laser oder der Wasserwaage zwei Striche: kalt ${a.ueber(k.z)} cm und warm ${a.ueber(w.z)} cm über der Rohplatte. Kalt liegt oben. Es sind die vier Ständer zwischen Ecke und Dusche, der neue gehört dazu.`,
      schnur: st.flatMap((q, i) => [marke(q, k, 0.8 + i * 0.6), marke(q, w, 3 + i * 0.6)]),
      masse: [{ a: [st[1].x + 140, yv, boden], b: [st[1].x + 140, yv, k.z], text: `kalt ${a.ueber(k.z)} cm`, dx: -78, ab: 1.4 }, { a: [st[1].x - 140, yv, boden], b: [st[1].x - 140, yv, w.z], text: `warm ${a.ueber(w.z)} cm`, dx: 82, ab: 3.6 }],
    },
    {
      titel: 'Acht Löcher bohren', dauer: 11, kamera: { pos: [st[1].lo[0] - 620, yv + 700, 1080], ziel: [st[1].x, yv - 45, 685] }, schnitt: S, bohren: [5, 7],
      text: `Jeder Ständer bekommt zwei Löcher mit ${LOCH_TW} mm. Von der offenen Seite gemessen sitzt kalt ${cm(yv - k.wand.y)} cm und warm ${cm(yv - w.wand.y)} cm tief. Der Versatz ist wichtig: Sonst trifft das warme Rohr später auf das kalte.`,
      schnur: [...alle, ...loecherAn(st[1], 0.6)],
      masse: [{ a: [st[1].lo[0], yv, k.z + 60], b: [st[1].lo[0], k.wand.y, k.z + 60], text: `kalt ${cm(yv - k.wand.y)} cm`, dy: -34, ab: 1.4 }, { a: [st[1].lo[0], yv, w.z - 60], b: [st[1].lo[0], w.wand.y, w.z - 60], text: `warm ${cm(yv - w.wand.y)} cm`, dy: 34, ab: 2.6 }],
    },
    {
      titel: 'Querholz zwischen die Ständer', dauer: 9, kamera: { pos: [xL + 700, yv + 1150, 1600], ziel: [xL + 230, yv - 50, 1190] }, schnitt: S,
      text: `Das Querholz (${nr(holz)}, ${cm(holz.laenge)} cm) hält später die Armatur. Es sitzt ganz hinten am Gipskarton, Mitte ${a.ueber(hoehe)} cm über der Rohplatte. Je Ende eine Schraube (${nr(a.holzSchrauben[0])}) schräg von oben und eine schräg von unten.`,
      bewegungen: [{ b: holz, start: 0.6, dauer: 1.6, von: [0, 420, 0] }, ...a.holzSchrauben.map((b, i) => { const q = b.familie.orte[0]; return { b, start: 3 + i * 1.1, dauer: 1, von: [4, 5, 6].map((n) => q[n] * 110) } })],
      masse: [{ a: [hq.lo[0] + 60, yv, boden], b: [hq.lo[0] + 60, yv, hoehe], text: `${a.ueber(hoehe)} cm`, dx: 46, ab: 2.4 }],
      fahnen: [{ an: [hq.hi[0] - 120, hq.hi[1], hoehe], text: 'Querholz 6 × 10 cm', chip: nr(holz), dx: -60, dy: -110, ab: 2.2 }, { an: o(a.holzSchrauben[3]), text: 'schräg in den Ständer', chip: nr(a.holzSchrauben[3]), dx: 60, dy: 120, ab: 6.4 }],
    },
    ...[[k, 'k'], [w, 'w']].flatMap(([l, art], i) => {
      const kap = 6 + i * 3, iso = nr(l.wand.iso), r = l.wand.rohr
      return [
        {
          titel: `Rohr ${F[art]} durch die vier Ständer fädeln`, dauer: 7.5, kamera: { pos: [xm + 500, yv + 2900, 2250], ziel: [xm - 60, yv + 200, 700] }, schnitt: S,
          text: `Das Rohr (${nr(r)}, ${cm(r.laenge)} cm) steckt schon im ${art === 'k' ? 'blauen' : 'roten'} Dämmschlauch (${iso}). Von der Dusche aus durch die Löcher schieben und dabei leicht zum Raum hin biegen. Ein paar Zentimeter vor dem Ende anhalten.`,
          bewegungen: lang(l, kap),
          fahnen: [{ an: [st[0].lo[0], l.wand.y, l.z], text: 'hier hinein', dx: 30, dy: 110, ab: 0.4 }],
          personen: [{ nr: 1, pos: [xL - 60, yv + 620, boden], blick: [st[0].x, yv] }],
        },
        {
          titel: `Bogen in der Ecke, ${F[art]}`, dauer: 6, kamera: ecke, schnitt: S,
          text: `Bogen (${nr(l.wand.ecke.find((b) => b.rolle === 'TWF'))}) mit dem kurzen Rohrstück in die Ecke halten und das lange Rohr bis zum Anschlag hineinschieben. Das Stück zeigt ins Bad und steht später ${cm(Math.max(...l.wand.ecke.filter((b) => b.rolle === 'TWR').map((b) => o(b)[1])) - a.y0)} cm aus dem Gipskarton.`,
          bewegungen: eckStueck(l),
          fahnen: [{ an: [xR, l.wand.y, l.z], text: 'Bogen 90°', chip: nr(l.wand.ecke.find((b) => b.rolle === 'TWF')), dx: -70, dy: -100, ab: 2.2 }],
        },
        {
          titel: `Steigrohr und Wandwinkel, ${F[art]}`, dauer: 8, kamera: dusche, schnitt: S,
          text: `Bogen, Steigrohr (${cm(l.wand.steigt.find((b) => b.rolle === 'TWR').laenge)} cm) und Wandwinkel (${nr(l.wand.winkel)}) vorher zusammenstecken, von vorn einsetzen und auf das Rohr schieben. Den Wandwinkel mit zwei Schrauben (${nr(l.wand.schrauben[0])}) auf das Querholz setzen${i ? `, ${cm(a.stich)} cm neben den ersten` : ''}.`,
          bewegungen: steig(l),
          masse: i ? [{ a: [o(w.wand.winkel)[0], yv + 12, hoehe + 70], b: [o(k.wand.winkel)[0], yv + 12, hoehe + 70], text: `${cm(a.stich)} cm`, dy: -24, ab: 4 }] : [],
          fahnen: [{ an: [o(l.wand.winkel)[0], yv + 10, hoehe], text: i ? 'warm, links' : 'kalt, rechts', chip: nr(l.wand.winkel), dx: i ? -110 : 100, dy: i ? 40 : -60, ab: 3.6 }],
        },
      ]
    }),
    {
      titel: 'Jetzt kommt der Fachbetrieb', dauer: 7, kamera: front, schnitt: S,
      text: 'Bis hier ist alles nur gesteckt. Pressen, verschließen und auf Dichtheit prüfen darf an der Trinkwasserleitung nur ein eingetragener Betrieb. Danach mit angelegtem Maßband fotografieren.',
      fahnen: [{ an: [xR, w.wand.y + 120, w.z], text: 'wird verschlossen', dx: -10, dy: 110 }, { an: [xL + 75, yv, hoehe], text: 'Baustopfen, bis die Armatur kommt', dx: 30, dy: -100 }],
    },
    {
      titel: 'Kontrolle vor dem Schließen', dauer: 7, kamera: front, schnitt: S,
      text: `Beide Wandwinkel gleich hoch, ${cm(a.stich)} cm auseinander. Dämmschläuche ohne Lücke. Die Rohrhöhen auf dem Boden notieren: Zwischen ${a.ueber(w.z - 40)} und ${a.ueber(k.z + 40)} cm darf auf den vier Ständern keine Gipskartonschraube sitzen.`,
      schnur: st.flatMap((q) => [w.z - 40, k.z + 40].map((z) => strich([q.lo[0], yv + 3, z], [q.hi[0], yv + 3, z], 1.5, 6))),
      fahnen: [{ an: [st[1].x, yv, (k.z + w.z) / 2], text: 'hier keine Schrauben', dx: 0, dy: 110, ab: 1.5 }],
    },
  ]
}
const box2 = (b) => { const q = b.familie.orte[0], o = q.slice(1, 4), l = q.slice(7, 10).map((c) => c * 1000); return { lo: [Math.min(o[0], o[0] + l[0]), o[1] - 30, o[2] - 50], hi: [Math.max(o[0], o[0] + l[0]), o[1] + 30, o[2] + 50] } }

/* ── TW.02 vor der Wand im Bad ── */
function vorWand(a) {
  const { kalt: k, warm: w, o, typ, boden, ff, xB, xT, y0, y1, hoehe } = a, S = ['W18', 'W16', 'W13'], nr = (b) => b.buchstabe, L = [k, w], ym = (y0 + y1) / 2, m = ff + 1000, xb = xB - 3
  const bad = { pos: [xB - 3100, ym + 350, 1900], ziel: [xB, ym - 150, 720] }, x = o(k.bogen)[0]
  const loch = (l, ab, seite = xb) => kreis([seite, l.loch[1], l.z], [0, 1, 0], [0, 0, 1], LOCH_TW, ab)
  const meter = strich([xb, y0, m], [xb, y1, m]), striche = a.staender.map((q) => (q.lo[1] + q.hi[1]) / 2).filter((y) => y > y0 + 40 && y < y1 - 80).map((y) => strich([xb, y, 480], [xb, y, 900], 0, 3))
  const ruht = (l) => (l === k ? -900 : -650), tief = (l) => boden + 25 - l.z, nah = (y, dy = 520, r = 900, z = (k.z + w.z) / 2) => ({ pos: [xB - r, y + dy, z + 480], ziel: [x, y, z] })
  // auf dem Boden liegt die Leitung flach vor der Wand; gehoben wird sie ein Kapitel später, das Rohrstück geht waagerecht in das Loch
  const gebinde = (l, kap) => {
    const r = l.gebinde.slice().sort((p, q) => mitteY(q) - mitteY(p)), dx = ruht(l)
    return r.map((b, i) => { const s = 0.5 + Math.min(i * 0.75, 5); return { b, start: s, dauer: 1, von: [dx, i ? -260 : 0, tief(l) + (i ? 0 : 200)], stationen: [{ start: s, dauer: 0.9, lage: [dx, 0, tief(l)] }, { kapitel: kap + 1, start: 0.6, dauer: 1.8, lage: [-420, 0, 0] }, { kapitel: kap + 1, start: 2.8, dauer: 2, lage: [0, 0, 0] }] } })
  }
  const mitteY = (b) => { const q = b.familie.orte[0]; return q[2] + (b.rolle === 'TWF' ? 0 : q[8] * 500) }
  const schluss = (l, t0) => {
    const r = l.schluss.find((b) => b.rolle === 'TWR'), a0 = o(r)[1], f = bogenRohr(x, a0, r.laenge, l.z)
    return [{ b: l.kupplung, start: t0, dauer: 1, von: [0, 170, 0], stationen: [{ start: t0, dauer: 1, lage: [0, 0, 0] }] }, ...l.schluss.map((b) => ({ b, start: t0 + 1.4, dauer: 2.6, kurve: { f: (s, hub) => f(s + a0 - o(b)[1], hub), stationen: [{ start: t0 + 1.6, dauer: 2.2, von: Math.min(170, r.laenge * 0.17), bis: 0 }] } }))]
  }
  const d16 = [k, w].flatMap((l) => l.d16.map((b, i) => ({ b, l, kappe: l.kappe16[i] }))), wt = d16.filter((q) => /WB/.test(typ(q.b))), wc = d16.find((q) => !/WB/.test(typ(q.b)))
  return [
    {
      titel: 'Hier geht es weiter', dauer: 6, kamera: bad, schnitt: S,
      text: 'Jetzt sind alle Wände zu. In der Ecke stehen die zwei Rohrstücke aus der Duschwand heraus. Von dort legt ihr Kalt und Warm an der Wand entlang bis zu zwei Löchern in die Technik. Das kommt vor dem Abwasser, sonst sitzt später ein Bogen im Weg.',
      fahnen: [{ an: [x, y0 + 90, k.z], text: 'Rohrstücke aus der Duschwand', dx: -30, dy: -120 }, { an: [xb, a.wc[1], a.wc[2]], text: 'Löcher für das Abwasser, schon gebohrt', dx: -60, dy: 90, ab: 2.4 }, { an: [xb, k.loch[1], k.z], text: 'hier hindurch in die Technik', dx: 60, dy: -110, ab: 1.4 }],
      schnur: L.map((l, i) => strich([xb, y0 + 110, l.z], [xb, l.loch[1], l.z], 1 + i * 0.4, 7)),
    },
    {
      titel: 'Zwei Löcher durch die Wand', dauer: 10, kamera: { pos: [xB - 1650, k.loch[1] - 650, 1350], ziel: [xB, k.loch[1] - 330, 780] }, schnitt: S, bohren: [6, 7.6],
      text: `Vom Meterriss nach unten messen: kalt ${cm(m - k.z)} cm, warm ${cm(m - w.z)} cm. Kalt sitzt ${a.ab(k.loch[1])} cm, warm ${a.ab(w.loch[1])} cm von der fertigen Querwand. Beide Löcher mit ${LOCH_TW} mm genau waagerecht durch beide Platten bohren.`,
      schnur: [meter, ...loch(k, 1), ...loch(w, 2.4)],
      masse: [{ a: [xb, k.loch[1], m], b: [xb, k.loch[1], k.z], text: `${cm(m - k.z)} cm`, dx: 48, ab: 1.2 }, { a: [xb, w.loch[1], m], b: [xb, w.loch[1], w.z], text: `${cm(m - w.z)} cm`, dx: -48, ab: 2.6 }],
      fahnen: [{ an: [xb, k.loch[1] - 620, m], text: 'Meterriss', dx: 0, dy: -60 }, { an: [xb, k.loch[1] - 18, k.z], text: `kalt, ${a.ab(k.loch[1])} cm von der Querwand`, dx: 110, dy: 60, ab: 1.4 }, { an: [xb, w.loch[1], w.z - 18], text: `warm, ${a.ab(w.loch[1])} cm`, dx: -60, dy: 100, ab: 2.8 }],
    },
    {
      titel: 'Sechs Rohrschellen, noch offen', dauer: 10, kamera: bad, schnitt: S,
      text: `An drei Ständern je eine Schelle (${nr(k.schellen[0])}) für kalt und eine für warm in die Wand schrauben. Die zwei sitzen ${cm(o(w.schellen[0])[1] - o(k.schellen[0])[1])} cm versetzt, sonst stoßen sie zusammen. Die Deckel bleiben noch ab. So liegt das Rohr überall 2,5 cm vor der Wand.`,
      schnur: [meter, ...striche],
      bewegungen: k.schellen.flatMap((b, i) => [b, w.schellen[i]]).map((b, i) => ({ b, teil: 'unten', start: 0.6 + i * 1.1, dauer: 1, von: [-220, 0, 0] })),
      masse: k.schellen.map((b, i) => ({ a: [xb, y0, k.z + 90 + i * 130], b: [xb, (o(b)[1] + o(w.schellen[i])[1]) / 2, k.z + 90 + i * 130], text: `${a.ab((o(b)[1] + o(w.schellen[i])[1]) / 2)} cm`, dy: -16, ab: 1.6 + i * 2.2 })),
    },
    ...L.flatMap((l, i) => {
      const kap = 3 + i * 2, name = i ? 'Warme' : 'Kalte', n = l.ts.length
      return [
        {
          titel: `${name} Leitung auf dem Boden zusammenstecken`, dauer: 7.5, schnitt: S, kamera: { pos: [xB - 2500, (l.loch[1] + o(l.letztes)[1]) / 2 - 150, 1900], ziel: [xB + ruht(l) * 0.7, (l.loch[1] + o(l.letztes)[1]) / 2 - 150, 120] },
          text: `Der Reihe nach: kurzes Rohrstück für die Wand, Bogen (${nr(l.bogen)}), Rohr (${nr(l.gebinde.find((b) => b.rolle === 'TWR'))}) und ${n > 1 ? `${n} T-Stücke` : 'ein T-Stück'} (${nr(l.ts[0])}). Der ${i ? 'rote' : 'blaue'} Dämmschlauch (${nr(l.gebinde.find((b) => b.rolle === 'TWI'))}) kommt vor jedem Formteil auf das Rohr.`,
          bewegungen: gebinde(l, kap),
          fahnen: [{ an: [x + ruht(l) + 270, l.loch[1], boden + 25], text: 'geht durch die Wand', dx: 60, dy: -80, ab: 2 }, { an: [x + ruht(l), o(l.ts[0])[1], boden + 25], text: 'T-Stück zum Waschtisch', chip: nr(l.ts[0]), dx: 20, dy: -110, ab: 4.4 }, ...(n > 1 ? [{ an: [x + ruht(l), o(l.ts[1])[1], boden + 25], text: 'T-Stück zum WC', chip: nr(l.ts[1]), dx: -20, dy: -90, ab: 6 }] : [])],
        },
        {
          titel: `${name} Leitung einsetzen`, dauer: 7.5, schnitt: S, kamera: bad,
          text: `${i ? 'Die' : 'Zu zweit die'} Leitung anheben, das Rohrstück waagerecht in das Loch führen und das Rohr in die offenen Schellen drücken. ${n > 1 ? 'Der Abgang für den Waschtisch zeigt zu euch, der für das WC nach oben.' : 'Der Abgang für den Waschtisch zeigt zu euch.'}`,
          schnur: loch(l, 0),
          personen: i ? [] : [{ nr: 1, pos: [xB - 750, y1 - 250, boden], blick: [xB, y1 - 250] }, { nr: 2, pos: [xB - 750, o(l.letztes)[1] - 480, boden], blick: [xB, o(l.letztes)[1] - 480] }],
        },
      ]
    }),
    {
      titel: 'Das letzte Rohr bis zur Duschwand', dauer: 11, schnitt: S, kamera: { pos: [xB - 1500, y0 + 1500, 1450], ziel: [x, y0 + 480, 690] },
      text: `Kupplung (${nr(k.kupplung)}) auf das Rohrstück aus der Duschwand stecken. Das letzte Rohr zur Raummitte hin leicht vorbiegen, erst in das T-Stück, dann in die Kupplung stecken und gerade an die Wand drücken.`,
      bewegungen: [...schluss(k, 0.5), ...schluss(w, 5)],
      fahnen: [{ an: [x, o(k.kupplung)[1], k.z], text: 'Kupplung', chip: nr(k.kupplung), dx: -40, dy: -110, ab: 1.6 }],
    },
    {
      titel: 'Deckel auf alle sechs Schellen', dauer: 9, schnitt: S, kamera: { pos: [xB - 2300, ym + 200, 1600], ziel: [xB, ym - 200, 690] },
      text: 'Deckel aufsetzen und beide Schrauben anziehen. Das Rohr soll fest sitzen, der Gummi aber nicht herausquellen.',
      bewegungen: L.flatMap((l, j) => l.schellen.map((b, i) => ({ b, teil: 'deckel', start: 0.6 + (i * 2 + j) * 1.1, dauer: 1, von: [-180, 0, 0] }))),
    },
    {
      titel: 'Zwei Rohre für den Waschtisch', dauer: 8.5, schnitt: S, kamera: { pos: [xB - 780, o(wt[0].b)[1] - 620, 1130], ziel: [x - 40, (o(wt[0].b)[1] + o(wt[1].b)[1]) / 2, 710] },
      text: `Zwei Rohre d 16 (${nr(wt[0].b)}) von Hand nach oben biegen, der Bogen darf nicht enger als 6 cm werden. In die T-Stücke stecken, warm links, kalt rechts. Auf jedes Ende eine Kappe (${nr(wt[0].kappe)}).`,
      bewegungen: wt.flatMap((q, i) => [{ b: q.b, start: 0.6 + i * 3, dauer: 1.3, von: [-160, 0, 0] }, { b: q.kappe, start: 2.2 + i * 3, dauer: 0.9, von: [0, 0, 130] }]),
      fahnen: wt.map((q, i) => ({ an: [o(q.kappe)[0], o(q.kappe)[1], o(q.kappe)[2]], text: q.l === k ? 'kalt' : 'warm', chip: nr(q.b), dx: q.l === k ? 80 : -80, dy: -70, ab: 2 + i * 3 })),
    },
    {
      titel: 'Ein Rohr für das WC', dauer: 6.5, schnitt: S, kamera: { pos: [xB - 1500, o(wc.b)[1] + 550, 1500], ziel: [x, o(wc.b)[1], 900] },
      text: `Das WC braucht nur Kaltwasser: ein gerades Rohr d 16 (${nr(wc.b)}, ${cm(wc.b.laenge)} cm) senkrecht in das T-Stück, oben eine Kappe (${nr(wc.kappe)}). Es endet ${a.ueber(o(wc.kappe)[2])} cm über der Rohplatte hinter dem Spülkasten.`,
      bewegungen: [{ b: wc.b, start: 0.6, dauer: 1.3, von: [0, 0, 190] }, { b: wc.kappe, start: 2.4, dauer: 0.9, von: [0, 0, 130] }],
      fahnen: [{ an: [x, o(wc.b)[1], o(wc.kappe)[2]], text: 'WC, nur kalt', chip: nr(wc.b), dx: 90, dy: -40, ab: 2 }],
    },
    {
      titel: 'Zwei Kappen in der Technik', dauer: 6, schnitt: S, kamera: { pos: [xT + 1150, k.loch[1] - 60, 1150], ziel: [xT + 60, k.loch[1] + 40, 680] },
      text: `Auf der anderen Seite schauen beide Rohre ${cm(o(k.kappe20)[0] - xT)} cm aus der Wand. Auch hier Kappen (${nr(k.kappe20)}) aufstecken. Angeschlossen wird, wenn die Technik an der Reihe ist.`,
      bewegungen: L.map((l, i) => ({ b: l.kappe20, start: 0.8 + i * 1.4, dauer: 1, von: [160, 0, 0] })),
      fahnen: [{ an: [xT + 60, k.loch[1], k.z], text: 'kalt', dx: -60, dy: -90 }, { an: [xT + 60, w.loch[1], w.z], text: 'warm', dx: 70, dy: 80 }],
    },
    {
      titel: 'Pressen und prüfen lassen', dauer: 7, schnitt: S, kamera: bad,
      text: 'Der Fachbetrieb presst alle Verbindungen und prüft auf Dichtheit, mit der Leitung in der Duschwand zusammen. Erst wenn das schriftlich bestätigt ist, geht es mit dem Abwasser weiter.',
      fahnen: [{ an: [x, y0 + 900, k.z], text: 'erst jetzt sind die Rohre wirklich fest verbunden', dx: 0, dy: -130 }],
    },
    {
      titel: 'Kontrolle', dauer: 6, schnitt: S, kamera: bad,
      text: 'Alle sechs Schellen zu, fünf Kappen drauf, Dämmschläuche ohne Lücke. Kalt liegt oben, Warm unten. Fotos mit Maßband machen, denn die Rohre verschwinden hinter der Vorwand.',
      fahnen: [{ an: [x, y0 + 400, k.z], text: 'kalt', dx: -20, dy: -80 }, { an: [x, y0 + 400, w.z], text: 'warm', dx: -20, dy: 90 }],
    },
  ]
}

/** Drehbuch und Bohrungen zu einem TW-Schritt */
export function trinkwasserRegie(step, exp, a0) {
  const a = trinkwasser(exp, a0), f = { 'TW.01': duschwand, 'TW.02': vorWand }[step.id]
  if (!a || !f) return null
  const kapitel = f(a), frueher = exp.bauteile.filter((b) => /^(TW|AB)$/.test(b.modul) && b.schritt !== step.id)
  for (const q of kapitel) q.farbig = frueher
  const kap = kapitel.find((q) => q.bohren), L = [a.kalt, a.warm]
  const loecher = step.id === 'TW.01'
    ? [...a.w16.bohr.filter((q) => !q.neu).flatMap((q) => L.map((l, i) => ({ stab: q.b, p: [q.lo[0], l.wand.y, l.z], d: LOCH_TW, kapitel: kap, ab: kap.bohren[i] }))), ...L.map((l) => ({ wand: 'W16', p: [a.o(a.kalt.bogen)[0], a.y0, l.z], d: LOCH_TW, vorn: true }))]
    : L.map((l, i) => ({ wand: 'W18', p: l.loch, d: LOCH_TW, kapitel: kap, ab: kap.bohren[i] }))
  return { kapitel, loecher }
}
