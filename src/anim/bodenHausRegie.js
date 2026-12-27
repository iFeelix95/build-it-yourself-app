/**
 * Drehbuch Boden im ganzen Haus: Abdichtungsbahn (AD.01) und FB.03 bis FB.11. Kapitelfelder wie in dachRegie.js,
 * alle Punkte in Revit-mm aus den Bauteilen. Räume kommen aus den Estrichfeldern, Türen aus den Dehnfugenelementen.
 */
import { rohrweg } from './rohrweg.js'
import { cm } from './stepPlan.js'
import { strich } from './trinkwasserRegie.js'

export const RAUM = { S1: 'Schlafzimmer 1', S2: 'Schlafzimmer 2', FL: 'Flur', BD: 'Bad', TE: 'Technikraum', WO: 'Wohnraum mit Küche', WF: 'Windfang' }
const TUER = { I1: 'Schlafzimmer 1', I2: 'Schlafzimmer 2', I3: 'Bad', I4: 'Technikraum', I5: 'Windfang', I6: 'Flur' }
export const FOLGE = ['S1', 'S2', 'FL', 'TE', 'WO', 'WF']
export const KREIS_FARBE = { 1: '#1d5fa8', 2: '#2e8b57', 3: '#a92f22', 4: '#7a3e9d', 5: '#c4632a', 6: '#0d8296', 7: '#8a6a00' }
const innen = (p, ring) => ring.reduce((d, a, i) => { const b = ring[(i + 1) % ring.length]; return (a[1] > p[1]) !== (b[1] > p[1]) && p[0] < ((b[0] - a[0]) * (p[1] - a[1])) / (b[1] - a[1]) + a[0] ? !d : d }, false)
const abstand = (p, ring) => (innen(p, ring) ? 0 : Math.min(...ring.map((a, i) => { const b = ring[(i + 1) % ring.length], v = [b[0] - a[0], b[1] - a[1]], t = Math.max(0, Math.min(1, ((p[0] - a[0]) * v[0] + (p[1] - a[1]) * v[1]) / (v[0] ** 2 + v[1] ** 2 || 1))); return Math.hypot(p[0] - a[0] - v[0] * t, p[1] - a[1] - v[1] * t) })))

/** Alles, was Drehbuch und Zeichnung brauchen; a = abwasser(exp). null, solange der Boden nur im Bad liegt */
export function bodenHaus(exp, a) {
  const alle = exp.bauteile.filter((b) => /^(AD|FB)$/.test(b.modul) && b.familie && b.familie.orte), felder = alle.filter((b) => b.rolle === 'FBZ')
  if (!a || !felder.length) return null
  const o = (b) => b.familie.orte[0].slice(1, 4), typ = (b) => b.familie.orte[0][0]
  const rolle = (r, schritt) => alle.filter((b) => b.rolle === r && (!schritt || b.schritt === schritt)).sort((p, q) => p.reihenfolge - q.reihenfolge)
  const umriss = (b) => { const k = exp.familien[typ(b)].koerper[0], q = o(b); return k.kontur.map(([x, y]) => [q[0] + x, q[1] + y, q[2]]) }
  const kasten = (b) => { const q = b.teile.quader.map((k) => [0, 1].map((i) => [k[i] + Math.min(0, k[3 + i] * k[12]) + Math.min(0, k[6 + i] * k[13]) + Math.min(0, k[9 + i] * k[14]), k[i] + Math.max(0, k[3 + i] * k[12]) + Math.max(0, k[6 + i] * k[13]) + Math.max(0, k[9 + i] * k[14])])); return { x0: Math.min(...q.map((k) => k[0][0])), x1: Math.max(...q.map((k) => k[0][1])), y0: Math.min(...q.map((k) => k[1][0])), y1: Math.max(...q.map((k) => k[1][1])) } }
  const M = (b) => { const k = kasten(b); return [(k.x0 + k.x1) / 2, (k.y0 + k.y1) / 2] }
  /** Punkt im Inneren für Nummer und Raum: bei ausgeklinkten Teilen nicht die Mitte des Rechtecks, sondern die breiteste Stelle */
  const mitten = new Map(), mitte = (b) => {
    if (!mitten.has(b)) {
      const u = umriss(b), k = kasten(b); let best = [-1, M(b)]
      if (u.length > 4) for (let i = 1; i < 16; i++) for (let j = 1; j < 16; j++) { const p = [k.x0 + ((k.x1 - k.x0) * i) / 16, k.y0 + ((k.y1 - k.y0) * j) / 16]; if (abstand(p, u) > 0) continue; const d = Math.min(...u.map((q, n) => { const r = u[(n + 1) % u.length], l = [r[0] - q[0], r[1] - q[1]], t = Math.max(0, Math.min(1, ((p[0] - q[0]) * l[0] + (p[1] - q[1]) * l[1]) / (l[0] ** 2 + l[1] ** 2))); return Math.hypot(p[0] - q[0] - l[0] * t, p[1] - q[1] - l[1] * t) })); if (d > best[0] + 1) best = [d, p] }
      mitten.set(b, best[1])
    }
    return mitten.get(b)
  }
  const raeume = Object.fromEntries(felder.map((b) => { const id = typ(b).slice(7), ring = umriss(b), k = kasten(b); return [id, { id, name: RAUM[id], ring, ...k, m: [(k.x0 + k.x1) / 2, (k.y0 + k.y1) / 2] }] }))
  const tueren = Object.fromEntries(rolle('FBT').map((b) => { const k = kasten(b), p = rolle('FBP').find((q) => { const m = M(q); return m[0] > k.x0 && m[0] < k.x1 && m[1] > k.y0 && m[1] < k.y1 }), id = typ(p).slice(7); return [id, { id, name: TUER[id], b, p, ...k, m: M(b) }] }))
  const tuerVon = (b) => { const m = M(b); return Object.values(tueren).find((t) => m[0] > t.x0 + 5 && m[0] < t.x1 - 5 && m[1] > t.y0 + 5 && m[1] < t.y1 - 5) }
  const ort = new Map(), raumVon = (b) => { if (!ort.has(b)) { const t = /^FB[ET]$/.test(b.rolle) && tuerVon(b), m = mitte(b); ort.set(b, t ? t.id : Object.values(raeume).map((r) => [abstand(m, r.ring), r.id]).sort((p, q) => p[0] - q[0])[0][1]) } return ort.get(b) }
  const inRaum = (l, id) => l.filter((b) => raumVon(b) === id)
  const n0 = rolle('FBN')[0], okDaemmung = o(n0)[2], okPlatte = okDaemmung + 30, estrich = exp.familien[typ(felder[0])].koerper[0].dicke
  const kreise = Object.fromEntries(rolle('FBH').map((b) => {
    const nr = +typ(b).match(/K(\d)$/)[1], f = exp.familien[typ(b)], k = f.koerper[0], q = o(b), e = k.rohr.map((p) => p.map((c, i) => q[i] + c)), weg = rohrweg(e, k.radius), L = weg[weg.length - 1].s
    const P = (s) => { let lo = 0, hi = weg.length - 1; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (weg[m].s <= s) lo = m; else hi = m } const t = Math.min(1, Math.max(0, (s - weg[lo].s) / (weg[hi].s - weg[lo].s || 1))); return weg[lo].p.map((c, i) => c + (weg[hi].p[i] - c) * t) }
    // Wende in der Mitte der Schnecke: hinein dreht das Rohr immer in dieselbe Richtung, hinaus zurück. Dort, wo am meisten gedreht ist, liegt die Kehre
    const nah = (p) => { let best = [1e9, 0]; for (let j = 1; j < weg.length; j++) { const q = weg[j - 1], r = weg[j], l = r.p.map((c, n) => c - q.p[n]), t = Math.max(0, Math.min(1, l.reduce((m, c, n) => m + c * (p[n] - q.p[n]), 0) / (l.reduce((m, c) => m + c * c, 0) || 1))), d = Math.hypot(...p.map((c, n) => c - q.p[n] - l[n] * t)); if (d < best[0]) best = [d, q.s + (r.s - q.s) * t] } return best[1] }
    const v = (i) => e[i + 1].map((c, j) => c - e[i][j]), dreh = []
    for (let i = 4, g = 0; i < e.length - 5; i++) { const p = v(i - 1), r = v(i); g += Math.sign(p[0] * r[1] - p[1] * r[0]); dreh.push([Math.abs(g), i]) }
    const max = Math.max(...dreh.map((d) => d[0])), i = dreh.find((d) => d[0] === max)[1], w = e[i].map((c, j) => (c + e[i + 1][j]) / 2)
    return [nr, { nr, b, e, weg, L, P, wende: w, sWende: nah(w), raum: f.name.replace(/^.*Heizkreis \d /, '').replace(/, Rohr.*/, '') }]
  }))
  return { ...a, exp, alle, o, typ, rolle, umriss, kasten, M, mitte, raeume, tueren, raumVon, inRaum, okDaemmung, okPlatte, okEstrich: okPlatte + estrich, estrich, kreise, verteiler: rolle('FBX')[0], ueber: (z) => cm(z - a.boden) }
}

/** Blick von oben auf ein Feld, Norden ist oben. Große Felder steil, sonst verdecken die Wände den Boden dahinter */
const oben = (k, luft = 1) => { const h = Math.max(k.y1 - k.y0, (k.x1 - k.x0) / 1.62) * 1.62 * luft + 500, m = [(k.x0 + k.x1) / 2, (k.y0 + k.y1) / 2]; return { pos: [m[0], m[1] - h * (h > 7300 ? 0.09 : 0.3), h], ziel: [m[0], m[1], 0] } }
const um = (...l) => ({ x0: Math.min(...l.map((q) => q.x0)), x1: Math.max(...l.map((q) => q.x1)), y0: Math.min(...l.map((q) => q.y0)), y1: Math.max(...l.map((q) => q.y1)) })
const nr = (b) => b.buchstabe
/** Im Technikraum hängen die Abwasserrohre 40 cm über dem Boden an der Badwand: Platten dort flach von der Raummitte darunterschieben */
const unterRohr = (b) => { const q = b.familie.orte[0]; return /^FB[EN]$/.test(b.rolle) && Math.abs(q[1] - 22570) < 30 && q[2] > 4400 && q[2] < 5300 }
const legen = (l, dauer, von = [0, 0, 420]) => { const s = (dauer - 2.2) / l.length; return l.map((b, i) => ({ b, start: 0.5 + i * s, dauer: Math.min(1, Math.max(0.5, s * 1.4)), von: unterRohr(b) ? [Math.min(650, 24270 - b.familie.orte[0][1] - Math.max(b.laenge, b.h)), 0, 110] : von })) }
const nummern = (h, l, dauer, z, ab = 0) => { const s = (dauer - 2.2) / l.length; return l.map((b, i) => ({ an: [...h.M(b), z], text: String(i + 1 + ab), dx: 0, dy: -2, ab: 1 + i * s })) }
const fugen = (h, l, dauer, z) => { const s = (dauer - 2.2) / l.length; return l.flatMap((b, i) => { const u = h.umriss(b); return u.map((p, k) => { const q = u[(k + 1) % u.length]; return strich([p[0], p[1], z], [q[0], q[1], z], 1 + i * s, 4) }) }) }
const quadrat = (x, y, l, z, ab) => [[0, 0], [l, 0], [l, l], [0, l]].map((p, i, a) => { const q = a[(i + 1) % 4]; return strich([x + p[0], y + p[1], z], [x + q[0], y + q[1], z], ab, 6) })

/* ── AD.01 ── */
function abdichten(h) {
  const bahn = h.rolle('FBB'), rand = h.rolle('FBL'), { raeume: R, boden: b0 } = h, z = b0 + 3, ganz = um(...Object.values(R)), teil = (l, ids) => ids.flatMap((id) => h.inRaum(l, id))
  const west = ['S1', 'S2'], mitteR = ['FL', 'BD', 'TE'], ost = ['WO', 'WF'], ab = (ids) => oben(um(...ids.map((id) => R[id])))
  const stutzen = [23105, 7100, b0], nah = { pos: [23900, 6200, 1250], ziel: [23180, 7050, 20] }
  const rollen = (titel, ids, text, dauer = 11) => { const l = teil(bahn, ids); return { titel, dauer, schnitt: [], kamera: ab(ids), text, bewegungen: legen(l, dauer, [0, 0, 260]), schnur: fugen(h, l, dauer, z), fahnen: ids.flatMap((id) => { const r = h.inRaum(bahn, id); return r.map((b, i) => ({ an: [...h.M(b), z], text: h.kasten(b).x1 - h.kasten(b).x0 < 200 || h.kasten(b).y1 - h.kasten(b).y0 < 200 ? 'Tür' : `${/^(WO|S1|S2)$/.test(id) ? 'Bahn ' : ''}${i + 1}`, dx: 0, dy: -2, ab: 1 + l.indexOf(b) * (dauer - 2.2) / l.length })) }) } }
  return [
    {
      titel: 'Hier arbeitet ihr', dauer: 8, schnitt: [], kamera: oben(ganz, 1.05),
      text: 'Der Beton gibt noch lange Feuchte ab. Eine selbstklebende Bahn hält sie vom Holz und vom Fußboden fern. Sie muss liegen, bevor Rohre und Vorwand im Bad auf dem Boden stehen. Deshalb kommt sie jetzt ins ganze Haus.',
      fahnen: Object.values(R).map((r, i) => ({ an: [...r.m, b0], text: r.name, dx: 0, dy: -2, ab: 0.4 + i * 0.4 })),
    },
    {
      titel: 'Fegen und Grate abstoßen', dauer: 7, schnitt: [], kamera: oben(R.S1, 1.1),
      text: 'Die Rohplatte muss trocken, sauber und glatt sein. Stoßt Mörtelreste mit dem Spachtel ab und fegt zweimal. Jedes Steinchen drückt später ein Loch in die Bahn. Unter 5 Grad klebt sie nicht.',
      fahnen: [{ an: [...R.S1.m, b0], text: 'besenrein', dx: 60, dy: -70, ab: 0.8 }],
    },
    rollen('Bahnen in den Schlafzimmern kleben', west, `Rollt die Bahn (${nr(bahn[0])}) trocken aus und schneidet sie zu. Dann zieht einer die Schutzfolie nach hinten weg, der andere drückt mit dem Besen von der Mitte nach außen an.`),
    {
      titel: 'Nähte 10 cm überlappen', dauer: 8, schnitt: [], kamera: { pos: [h.kasten(bahn[0]).x0 + 1500, h.kasten(bahn[0]).y1 - 1000, 1100], ziel: [h.kasten(bahn[0]).x0 + 1000, h.kasten(bahn[0]).y1, 0] },
      text: 'Jede Bahn liegt 10 cm auf der vorigen. Rollt die Naht mit der Andrückrolle fest an. Ist es kühler als 15 Grad, erwärmt sie vorher leicht mit dem Heißluftföhn.',
      schnur: [0, 100].map((v) => strich([h.kasten(bahn[0]).x0, h.kasten(bahn[0]).y1 + v, z], [h.kasten(bahn[0]).x1, h.kasten(bahn[0]).y1 + v, z], 0.8, 6)),
      masse: [{ a: [h.kasten(bahn[0]).x0 + 900, h.kasten(bahn[0]).y1, z], b: [h.kasten(bahn[0]).x0 + 900, h.kasten(bahn[0]).y1 + 100, z], text: '10 cm', dx: 60, ab: 1.4 }],
    },
    rollen('Flur, Bad und Technikraum', mitteR, 'Im Flur, im Bad und im Technikraum genauso. Wo Rohre aus dem Boden kommen, erst trocken anhalten und die Stelle anzeichnen.'),
    {
      titel: 'Um Rohre herum dicht kleben', dauer: 9, schnitt: [], kamera: nah,
      text: 'Schneidet die Bahn über jedem Rohr kreuzweise ein und stülpt sie darüber. Klebt dann Streifen rund um das Rohr, halb auf die Bahn, halb an das Rohr. Hier ist die Stelle, an der am ehesten Feuchte durchkommt.',
      fahnen: [{ an: stutzen, text: 'jedes Rohr einzeln', dx: -80, dy: -100, ab: 1 }],
    },
    rollen('Wohnraum und Windfang', ost, 'Im Wohnraum die langen Bahnen zu zweit tragen. Die Rohrringe der Küche hochbinden und danach wieder ablegen. Stöße in der Länge überlappen auch 10 cm.', 12),
    {
      titel: 'Streifen an die Wände, Westseite', dauer: 11, schnitt: [], kamera: ab(['S1', 'S2', 'FL']),
      text: `Der Anschlussstreifen (${nr(rand[0])}) ist 20 cm breit. Klebt ihn halb auf die Bahn und halb an die Wand, auch in den Türöffnungen. So entsteht eine flache Wanne.`,
      bewegungen: legen(teil(rand, ['S1', 'S2', 'FL']), 11, [0, 0, 260]),
      fahnen: [{ an: [R.S1.x0, R.S1.m[1], b0 + 100], text: '10 cm an der Wand', dx: 70, dy: -60, ab: 3 }],
    },
    {
      titel: 'Streifen an die Wände, Ostseite', dauer: 11, schnitt: [], kamera: ab(['BD', 'TE', 'WO', 'WF']),
      text: 'Ecken immer mit zwei Streifen, die sich überlappen. Den Streifen erst andrücken, dann mit der Rolle anreiben.',
      bewegungen: legen(teil(rand, ['BD', 'TE', 'WO', 'WF']), 11, [0, 0, 260]),
    },
    {
      titel: 'Kontrolle', dauer: 8, schnitt: [], kamera: oben(ganz, 1.05),
      text: 'Geht jede Naht und jede Ecke mit der Taschenlampe ab. Über jedes Loch klebt ihr ein Stück Bahn, das überall 10 cm größer ist. Ab jetzt nur noch mit sauberen Schuhen laufen und keine Leiter ohne Brett aufstellen.',
      fahnen: [{ an: [...R.WO.m, z], text: 'keine offene Naht, kein Loch', dx: 0, dy: -2, ab: 0.8 }],
    },
  ]
}

/** Rohr, das sich über Kapitel hinweg verlegt; halte = [[kapitel, dauer, bis Länge s]] */
function zug(b, weg, L, P, halte, start = 0) {
  let von = start
  return { b, start: 0.4, dauer: 0.4, von: [0, 0, 0], kurve: { laenge: L, stellen: weg.map((q) => q.s), f: (s, w) => P(Math.min(s, L * (1 - w))), stationen: halte.map(([kapitel, dauer, s]) => { const q = { kapitel, start: 0.8, dauer: dauer - 2.4, von: 1 - von / L, bis: s >= L ? 0 : 1 - s / L }; von = s; return q }) } }
}

/* ── FB.03 ── */
function kuechenrohre(h) {
  const { o, typ, exp, boden: b0, raeume: R } = h, nah = (l, p) => l.map((b) => [Math.hypot(...o(b).map((c, i) => c - p[i])), b]).sort((p1, q) => p1[0] - q[0])[0][1]
  const kw = exp.bauteile.filter((b) => b.modul === 'KW' && b.familie && b.familie.orte), te = exp.bauteile.filter((b) => b.modul === 'TE' && b.familie && b.familie.orte && /^FF-16-KAP/.test(typ(b)))
  const [schelle] = h.rolle('FBJ'), kuppl = h.rolle('FBC')
  const L = ['KALT', 'WARM'].map((art) => {
    const rohr = h.rolle('FBW').find((b) => typ(b).endsWith(art)), iso = h.rolle('FBI').find((b) => typ(b).endsWith(art)), bahn = (b) => { const k = exp.familien[typ(b)].koerper[0], e = k.rohr.map((p) => p.map((c, i) => o(b)[i] + c)), weg = rohrweg(e, k.radius), l = weg[weg.length - 1].s; const P = (s) => { let i = weg.findIndex((q) => q.s >= s); if (i < 1) i = i < 0 ? weg.length - 1 : 1; const u = weg[i - 1], v = weg[i], f = Math.min(1, Math.max(0, (s - u.s) / (v.s - u.s || 1))); return u.p.map((c, j) => c + (v.p[j] - c) * f) }; return { b, e, weg, L: l, P } }
    const y = o(rohr)[1], auf = (re) => kw.filter((b) => re.test(typ(b))).sort((p, q) => Math.abs(o(p)[1] - y) - Math.abs(o(q)[1] - y))[0], r = bahn(rohr), k = nah(kuppl, r.e[r.e.length - 1])
    const weg = [auf(/^ML-16-RING/), auf(/^ISO-16.*RING/), auf(/^FF-16-KAP/)]
    return { ...r, iso: bahn(iso), ring: weg, kuppl: k, kappe: nah(te, o(k)) }
  })
  const [k, w] = L, xk = k.e[2][0], xw = w.e[2][0], z = b0 + 2, kuecheM = [k.e[0][0], (k.e[0][1] + w.e[0][1]) / 2, 300]
  const strecke = oben(um(R.TE, { x0: 23000, x1: 26000, y0: 2600, y1: 4400 })), tech = { pos: [23900, 4500, 1750], ziel: [xk + 60, 7180, 1020] }
  const linie = (e, ab) => [strich([e[1][0], e[1][1], z], [e[2][0], e[2][1], z], ab, 8), strich([e[2][0], e[2][1], z], [e[3][0], e[3][1], z], ab + 0.6, 8)]
  const roll = (q, i, dauer) => [zug(q.b, q.weg, q.L, q.P, [[i, dauer, q.L]], 700), zug(q.iso.b, q.iso.weg, q.iso.L, q.iso.P, [[i, dauer, q.iso.L]], 640)]
  const ringe = (l) => l.flatMap((q) => q.ring.map((b) => ({ b, start: 0, dauer: 0.05, von: [0, 0, 0], stationen: [{ start: 0, dauer: 0.05, lage: [0, 0, 0] }] })))
  return [
    {
      titel: 'Hier geht es weiter', dauer: 8, schnitt: [], kamera: { pos: [24300, 1500, 1900], ziel: [25700, 3300, 150] },
      text: 'Unter dem Küchenfenster hängen seit dem Küchenanschluss zwei Rohrringe. Jetzt werden sie ausgerollt und mit dem Technikraum verbunden. Sie liegen direkt auf der Abdichtungsbahn, unter der Dämmung.',
      bewegungen: ringe(L),
      fahnen: L.map((q, i) => ({ an: [...h.M(q.ring[1]), b0 + 30], text: i ? 'Ring für warmes Wasser' : 'Ring für kaltes Wasser', dx: i ? -40 : 60, dy: i ? -120 : -70, ab: 0.8 + i })),
    },
    {
      titel: 'Weg auf dem Boden anzeichnen', dauer: 11, schnitt: [], kamera: strecke,
      text: `Schlagschnur von der Küchenwand gerade nach Westen, dann durch die Tür in den Technikraum. Kalt liegt ${cm(k.e[1][1] - h.raeume.WO.y0 + 10)} cm von der Südwand, warm ${cm(w.e[1][1] - k.e[1][1])} cm weiter nördlich. Die Maße für den Technikraum stehen im Reiter Maße.`,
      schnur: [...linie(k.e, 0.8), ...linie(w.e, 2.4)],
      masse: [{ a: [24700, k.e[1][1], z], b: [24700, w.e[1][1], z], text: `${cm(w.e[1][1] - k.e[1][1])} cm`, dx: 60, ab: 4 }, { a: [xk, 4900, z], b: [xw, 4900, z], text: `${cm(xw - xk)} cm`, dy: 30, ab: 4.6 }],
      fahnen: [{ an: [xk, 4375, z], text: 'mitten durch die Tür', dx: -110, dy: -30, ab: 5.2 }],
    },
    {
      titel: 'Blaues Rohr ausrollen', dauer: 11, schnitt: [], kamera: strecke,
      text: `Der Ring (${nr(k.b)}) bleibt ein Stück und behält seinen blauen Dämmschlauch. Einer hält das Ende an der Wand, der andere rollt ab. Im Eck einen weiten Bogen legen, mindestens 10 cm Radius. Alle 80 cm mit Klebeband auf der Bahn festhalten.`,
      bewegungen: roll(k, 2, 11), weg: k.ring.map((b) => ({ b, start: 0.4 })),
      fahnen: [{ an: [k.e[2][0], k.e[2][1], b0 + 30], text: 'weiter Bogen, kein Knick', dx: -90, dy: 60, ab: 6 }],
    },
    {
      titel: 'Rotes Rohr daneben', dauer: 11, schnitt: [], kamera: strecke,
      text: `Das warme Rohr (${nr(w.b)}) genauso. Lasst zwischen beiden den angezeichneten Abstand. Der Dämmschlauch muss ohne Lücke bis in den Technikraum reichen, sonst wird das kalte Wasser warm.`,
      bewegungen: roll(w, 3, 11), weg: w.ring.map((b) => ({ b, start: 0.4 })),
      fahnen: [{ an: [w.e[2][0], w.e[2][1], b0 + 30], text: 'Rohre kreuzen nicht', dx: 90, dy: 70, ab: 6 }],
    },
    {
      titel: 'Rohrschelle an der Montageplatte', dauer: 7, schnitt: [], kamera: { pos: [23900, 6500, 1350], ziel: [xw, 7230, 960] },
      text: `Das rote Rohr reicht weit hinauf. Eine Rohrschelle (${nr(schelle)}) hält es ${h.ueber(o(schelle)[2])} cm über der Rohplatte an der Montageplatte. Das blaue Rohr ist kurz und braucht keine.`,
      bewegungen: [{ b: schelle, start: 0.8, dauer: 1.6, von: [0, -260, 0] }],
      masse: [{ a: [xw + 90, 7230, b0], b: [xw + 90, 7230, o(schelle)[2]], text: `${h.ueber(o(schelle)[2])} cm`, dx: 56, ab: 2.8 }],
    },
    {
      titel: 'Fachbetrieb: Kappen ab, Kupplungen pressen', dauer: 10, schnitt: [], kamera: tech,
      text: `Ab hier arbeitet der eingetragene Fachbetrieb. Er schneidet die Kappen ab, steckt je eine Kupplung (${nr(kuppl[0])}) auf und presst sie mit der Maschine. Ihr dürft das nicht selbst machen.`,
      bewegungen: [...L.map((q, i) => ({ b: q.kappe, start: 0, dauer: 0.05, von: [0, 0, 0], stationen: [{ start: 0.6 + i * 0.7, dauer: 0.9, lage: [0, -260, -40] }] })), ...L.map((q, i) => ({ b: q.kuppl, start: 3 + i * 1.6, dauer: 1.3, von: [0, -320, 0] }))],
      weg: L.map((q, i) => ({ b: q.kappe, start: 1.7 + i * 0.7 })),
      fahnen: L.map((q, i) => ({ an: o(q.kuppl), text: i ? 'Kupplung warm' : 'Kupplung kalt', chip: nr(q.kuppl), dx: i ? 90 : -90, dy: -50, ab: 4.4 + i * 1.6 })),
    },
    {
      titel: 'Druck prüfen, dann erst dämmen', dauer: 8, schnitt: [], kamera: strecke,
      text: 'Der Betrieb setzt die Leitung unter Druck und schreibt ein Protokoll. Hebt es auf. Fotografiert beide Rohre mit Maßband, denn gleich verschwinden sie unter der Dämmung. Im Boden selbst gibt es keine einzige Verbindung.',
      fahnen: [{ an: [24600, k.e[1][1], b0 + 30], text: 'Foto mit Maßband', dx: 60, dy: 70, ab: 1 }, { an: kuecheM, text: 'Küche', dx: 40, dy: -80, ab: 1.6 }],
    },
  ]
}

/* ── FB.04 ── */
function daemmenHaus(h) {
  const { okDaemmung: ok, boden: b0, raeume: R, tueren: T } = h, alle = h.rolle('FBE', 'FB.04'), lage = (n) => alle.filter((b) => (h.o(b)[2] < b0 + 20) === (n === 1)), ganz = um(...Object.values(R)), fuell = h.rolle('FBG', 'FB.04')
  const TIPP = {
    S1: ['Beginnt an der Fensterwand und arbeitet zur Tür. So lauft ihr nie über lose Platten.', 'Die zweite Lage liegt quer. Keine Fuge liegt über einer Fuge der ersten Lage.'],
    S2: ['Genauso im zweiten Schlafzimmer. Stoßt die Platten dicht aneinander.', 'Wieder quer. Wackelt eine Platte, liegt Schmutz darunter.'],
    FL: ['Im Flur sind viele schmale Stücke dabei. Legt sie genau nach Nummer.', 'Die zweite Lage bis zur Tür des Wohnraums.'],
    TE: ['Hier kommen Rohre aus dem Boden. Die Platten haben dafür schon Ausschnitte. Neben den zwei Küchenrohren bleibt ein Schlitz frei.', 'Die zweite Lage deckt die Küchenrohre zu. Nur wo Rohre nach oben gehen, bleibt eine Öffnung.'],
    WO: ['Der Wohnraum bekommt die meisten Platten. Beginnt an der Südwand, der Schlitz für die Küchenrohre bleibt frei.', 'Jetzt quer darüber, von Westen nach Osten.'],
    WF: ['Zuletzt der Windfang, dann seid ihr an der Haustür.', 'Und die zweite Lage.'],
  }
  const kap = []
  const platten = (id, n) => {
    const l = h.inRaum(lage(n), id), z = n === 1 ? b0 + 43 : ok + 2, haelften = l.length > 40 ? [l.slice(0, Math.ceil(l.length / 2)), l.slice(Math.ceil(l.length / 2))] : [l]
    haelften.forEach((q, i) => {
      const dauer = Math.min(15, 6 + q.length * 0.26)
      kap.push({
        titel: `${RAUM[id]}, ${n === 1 ? 'erste' : 'zweite'} Lage${haelften.length > 1 ? (i ? ', Rest' : ', Anfang') : ''}`, dauer, schnitt: [], kamera: oben(R[id]),
        text: i ? `Weiter mit Nummer ${haelften[0].length + 1} bis ${l.length}. Legt euch ein breites Brett auf die fertigen Platten, wenn ihr darauf kniet.` : `${l.length} Stücke, Teil ${nr(l[0])}, 4 cm dick. ${TIPP[id][n - 1]}`,
        bewegungen: legen(q, dauer), fahnen: nummern(h, q, dauer, z, i ? haelften[0].length : 0), schnur: fugen(h, q, dauer, z),
      })
    })
  }
  kap.push({
    titel: 'So findet ihr die richtige Platte', dauer: 9, schnitt: [], kamera: oben(ganz, 1.05),
    text: `Alle Räume bekommen denselben Aufbau wie das Bad: zwei Lagen zu 4 cm. Jede Platte ist zugeschnitten und trägt Raum, Lage und Nummer. Sortiert zuerst die Stapel in die Räume.`,
    fahnen: FOLGE.map((id, i) => ({ an: [...R[id].m, b0], text: `${i + 1}. ${RAUM[id]}`, dx: 0, dy: -2, ab: 0.4 + i * 0.6 })),
  })
  for (const id of ['S1', 'S2', 'FL']) platten(id, 1), platten(id, 2)
  platten('TE', 1); platten('WO', 1)
  const kr = fuell.filter((b) => /KALT|WARM/.test(h.typ(b))), rest = fuell.filter((b) => !kr.includes(b))
  kap.push({
    titel: 'Schlitze neben den Küchenrohren füllen', dauer: 8, schnitt: [], kamera: oben({ x0: 22600, x1: 26000, y0: 2400, y1: 5000 }),
    text: `Füllt trockene Dämmschüttung (${nr(kr[0])}) in die Schlitze und zieht sie mit einer Latte bündig ab. Die Rohre sind danach nicht mehr zu sehen, die Fläche ist eben.`,
    bewegungen: kr.map((b, i) => ({ b, start: 0.8 + i * 2, dauer: 2, von: [0, 0, -50] })),
    fahnen: [{ an: [24600, h.kasten(kr[0]).y0 + 30, b0 + 45], text: 'Dämmschüttung', chip: nr(kr[0]), dx: 70, dy: 80, ab: 3 }],
  })
  platten('TE', 2); platten('WO', 2); platten('WF', 1); platten('WF', 2)
  const tuer = alle.filter((b) => T[h.raumVon(b)]).sort((p, q) => h.o(p)[2] - h.o(q)[2])
  kap.push({
    titel: 'Stücke in die Türöffnungen', dauer: 10, schnitt: [], kamera: oben(ganz, 1.05),
    text: 'In jede der sechs Türöffnungen kommen zwei Lagen übereinander, in der Tür zum Technikraum wieder mit Platz für die Rohre. Danach liegt die Dämmung im ganzen Haus ohne Lücke.',
    bewegungen: legen(tuer, 10), fahnen: Object.values(T).map((t, i) => ({ an: [...t.m, ok], text: `Tür ${t.name}`, dx: 0, dy: -34, ab: 1.5 + i })),
  })
  kap.push({
    titel: 'Lücken an den Rohren füllen', dauer: 8, schnitt: [], kamera: { pos: [24000, 5000, 2300], ziel: [23000, 6100, 60] },
    text: 'Um Abwasserrohr, Hauseinführung und Küchenabfluss bleiben kleine Lücken. Füllt sie ebenfalls mit Schüttung. Wo die Lücke neben einer Wand liegt, ruhig bis zur Höhe des späteren Estrichs, dort kommt kein Estrich hin.',
    bewegungen: rest.map((b, i) => ({ b, start: 0.8 + i * 1.5, dauer: 1.4, von: [0, 0, -170] })),
  })
  kap.push({
    titel: 'Kontrolle', dauer: 8, schnitt: [], kamera: oben(ganz, 1.05),
    text: `Überall ${h.ueber(ok)} cm über der Rohplatte, höchstens 3 mm Abweichung auf 2 m. Keine offenen Fugen, keine Platte wackelt. Ab jetzt nur noch auf Brettern laufen.`,
    fahnen: [{ an: [...R.WO.m, ok], text: `überall ${h.ueber(ok)} cm`, dx: 0, dy: -2, ab: 0.8 }],
  })
  return kap
}

/* ── FB.05 ── */
function noppenHaus(h) {
  const { okDaemmung: od, okPlatte: op, raeume: R, tueren: T } = h, streifen = h.rolle('FBR', 'FB.05'), ring = streifen.filter((b) => /RING/.test(h.typ(b))), wand = streifen.filter((b) => !ring.includes(b)), noppen = h.rolle('FBN', 'FB.05'), tuer = h.rolle('FBT'), ganz = um(...Object.values(R))
  const stellen = (titel, ids, text) => { const l = ids.flatMap((id) => h.inRaum(wand, id)); return { titel, dauer: 10, schnitt: [], kamera: oben(um(...ids.map((id) => R[id]))), text, bewegungen: legen(l, 10, [0, 0, 260]) } }
  const TEXT = {
    S1: 'Beginnt an der Fensterwand und arbeitet zur Tür. Drückt die Ränder ineinander, bis die Noppenreihen ohne Sprung durchlaufen.',
    S2: 'Genauso im zweiten Schlafzimmer.',
    FL: 'Im Flur liegen die Platten längs. Hier laufen später die Rohre für beide Schlafzimmer.',
    TE: 'Die Ausschnitte für die Rohre sind schon drin. Vor der Wand zum Bad kommen gleich alle vierzehn Rohrenden hoch.',
    WO: 'Von der Südwand nach Norden. Prüft nach jeder Reihe mit einer langen Latte, ob die Noppen fluchten. Sonst passt das Rohr später nicht hinein.',
    WF: 'Zum Schluss der Windfang bis zur Haustür.',
  }
  return [
    {
      titel: 'Hier geht es weiter', dauer: 8, schnitt: [], kamera: oben(ganz, 1.05),
      text: 'Jetzt bekommen alle Räume Randstreifen und Noppenplatten, genau wie das Bad. In den Türen liegt ein glattes Stück, damit jeder Raum später sein eigenes Estrichfeld hat.',
      fahnen: Object.values(T).map((t, i) => ({ an: [...t.m, od], text: 'Tür', dx: 0, dy: -30, ab: 1 + i * 0.4 })),
    },
    stellen('Randstreifen in Schlafzimmern und Flur', ['S1', 'S2', 'FL'], `Der weiche Streifen (${nr(wand[0])}) steht auf der Dämmung, an jeder Wand und in den Türleibungen. Die Folie zeigt in den Raum. Lücken darf er nicht haben, sonst drückt der warme Estrich gegen die Wand.`),
    stellen('Randstreifen in den übrigen Räumen', ['TE', 'WO', 'WF'], 'An den Stößen stumpf aneinander, mit Klebeband sichern. In den Ecken nicht rund ziehen, sondern falten.'),
    {
      titel: 'Rohre einwickeln', dauer: 8, schnitt: [], kamera: { pos: [24100, 6000, 1300], ziel: [23250, 7080, 120] },
      text: 'Jedes Rohr, das aus dem Boden kommt, bekommt einmal Randstreifen herum. Der Estrich darf kein Rohr berühren, sonst hört ihr jedes Rauschen im ganzen Haus.',
      bewegungen: legen(ring, 7, [0, 0, 300]), fahnen: [{ an: [...h.M(ring[ring.length - 1]), od + 150], text: 'Randstreifen um jedes Rohr', chip: nr(ring[0]), dx: 60, dy: -90, ab: 5 }],
    },
    {
      titel: 'Glatte Stücke in die Türen', dauer: 9, schnitt: [], kamera: oben(ganz, 1.05),
      text: `In jede Tür kommt ein glattes Stück (${nr(tuer[0])}), knapp 15 cm breit. Es schaut auf beiden Seiten einen Zentimeter in den Raum. Darauf steht später das Profil, das den Estrich trennt.`,
      bewegungen: legen(tuer, 9), fahnen: Object.values(T).map((t) => ({ an: [...t.m, op], text: t.name, dx: 0, dy: -30, ab: 1.4 + tuer.indexOf(t.b) * 1.1 })),
    },
    ...FOLGE.map((id) => { const l = h.inRaum(noppen, id), dauer = Math.min(15, 6 + l.length * 0.4); return { titel: `Noppenplatten: ${RAUM[id]}`, dauer, schnitt: [], kamera: oben(R[id]), text: `${l.length} Stücke (${nr(l[0])}), nach Nummern. ${TEXT[id]}`, bewegungen: legen(l, dauer), fahnen: nummern(h, l, dauer, op + 24), schnur: fugen(h, l, dauer, op + 24) } }),
    {
      titel: 'Folie festkleben und prüfen', dauer: 8, schnitt: [], kamera: { pos: [R.S1.x0 + 1500, R.S1.y0 + 1300, 1100], ziel: [R.S1.x0 + 100, R.S1.y0 + 200, 110] },
      text: 'Klappt die Folie der Randstreifen auf die Noppenplatten und klebt sie fest. Klebt auch die Fugen zu den glatten Türstücken ab. Der Estrich ist flüssig wie Pfannkuchenteig und findet jede Lücke.',
      fahnen: [{ an: [R.S1.x0 - 5, R.S1.y0 + 900, od + 150], text: 'Folie nach innen klappen', dx: 80, dy: -70, ab: 0.8 }],
    },
  ]
}

/* ── FB.06 ── */
const verteilerBild = (h) => { const v = h.o(h.verteiler); return { v, x: v[0], zr: v[2], zv: v[2] + 200, y0: v[1] - 80, y1: v[1] + 380, folge: [3, 2, 1, 4, 5, 6, 7], y: (i) => v[1] + i * 50 } }
function verteiler(h) {
  const { v, x, zr, zv, y0, y1, folge, y } = verteilerBild(h), b = h.verteiler, m = [x, (y0 + y1) / 2, 960], nah = { pos: [x + 1500, m[1] - 420, 1330], ziel: m }, front = { pos: [x + 1900, m[1], 1150], ziel: [x, m[1], 820] }
  const vorne = [560, 0, 0]
  return [
    {
      titel: 'Hier arbeitet ihr', dauer: 7, schnitt: [], kamera: { pos: [24250, 5000, 1950], ziel: [x, m[1], 750] },
      text: `Der Verteiler (${nr(b)}) schickt das warme Wasser in die sieben Heizkreise und sammelt es wieder ein. Er hängt im Technikraum an der Wand zum Bad, genau über den Schutzrohren.`,
      fahnen: [{ an: m, text: 'hier hängt der Verteiler', dx: 80, dy: -90, ab: 0.8 }],
    },
    {
      titel: 'Zwei Höhen anzeichnen', dauer: 9, schnitt: [], kamera: front,
      text: `Zieht zwei waagerechte Striche: ${h.ueber(zr)} cm und ${h.ueber(zv)} cm über der Rohplatte. Der untere Balken ist der Rücklauf, der obere der Vorlauf. Der erste Abgang sitzt ${cm(v[1] - h.y0)} cm rechts von der fertigen Querwand.`,
      schnur: [strich([x + 3, y0 - 120, zr], [x + 3, y1 + 120, zr], 0.8), strich([x + 3, y0 - 120, zv], [x + 3, y1 + 120, zv], 2.2), strich([x + 3, v[1], zr - 120], [x + 3, v[1], zv + 60], 3.8, 3)],
      masse: [{ a: [x + 4, y1 + 200, h.boden], b: [x + 4, y1 + 200, zr], text: `${h.ueber(zr)} cm`, dx: 50, ab: 1.2 }, { a: [x + 4, y0 - 160, h.boden], b: [x + 4, y0 - 160, zv], text: `${h.ueber(zv)} cm`, dx: -54, ab: 2.6 }],
      fahnen: [{ an: [x + 4, v[1], zr - 110], text: 'erster Abgang', dx: -80, dy: 70, ab: 4 }],
    },
    {
      titel: 'Zwei Halter anschrauben', dauer: 8, schnitt: [], kamera: nah,
      text: 'Haltet beide Halter senkrecht an die Striche und zeichnet die Löcher an. Trifft ein Halter einen Ständer, nehmt lange Holzschrauben, sonst Hohlraumdübel aus Metall. Der gefüllte Verteiler wiegt rund 15 kg.',
      bewegungen: [{ b, teil: 'unten', start: 0.8, dauer: 1.6, von: vorne }],
      fahnen: [{ an: [x + 10, y0 + 50, zv + 40], text: 'Halter', chip: nr(b), dx: -60, dy: -70, ab: 2.6 }],
    },
    {
      titel: 'Vorlauf oben einhängen', dauer: 7, schnitt: [], kamera: nah,
      text: 'Der Balken mit den roten Kappen kommt nach oben, näher an die Wand. In die Halterschellen legen und festschrauben. Der Kugelhahn mit rotem Griff zeigt nach links.',
      bewegungen: [{ b, teil: 'vorlauf', start: 0.8, dauer: 1.8, von: vorne }], fahnen: [{ an: [x + 80, y1, zv], text: 'Vorlauf', dx: 70, dy: -70, ab: 2.8 }],
    },
    {
      titel: 'Rücklauf unten einhängen', dauer: 7, schnitt: [], kamera: nah,
      text: 'Der Balken mit den weißen Kappen kommt nach unten. Er steht etwas weiter vor, damit die Rohre des oberen Balkens dahinter vorbeipassen.',
      bewegungen: [{ b, teil: 'ruecklauf', start: 0.8, dauer: 1.8, von: vorne }], fahnen: [{ an: [x + 150, y1, zr], text: 'Rücklauf', dx: 70, dy: 60, ab: 2.8 }],
    },
    {
      titel: 'Kreise beschriften', dauer: 9, schnitt: [], kamera: { pos: [x + 1050, m[1], 1080], ziel: [x, m[1], 960] },
      text: 'Klebt sofort Schilder an, von links nach rechts: 3, 2, 1, 4, 5, 6, 7. Die Reihenfolge ist Absicht: So kreuzt sich unten kein Rohr.',
      fahnen: folge.map((n, i) => ({ an: [x + 80, y(i), zv + 60], text: String(n), dx: 0, dy: -34, ab: 0.6 + i * 0.7 })),
    },
  ]
}

/** Abschnitte eines Kreises: Kamera je Raum, Halt an der Wende */
function kreisKapitel(h, n, kap, cam, camVor, texte) {
  const k = h.kreise[n], i0 = kap.length, d = camVor ? [9, 12, 12] : [12, 12], halt = camVor ? [k.sRaum, k.sWende, k.L] : [k.sWende, k.L]
  const z = zug(k.b, k.weg, k.L, k.P, halt.map((s, i) => [i0 + i, d[i], s]))
  const titel = camVor ? ['auf dem Weg', 'nach innen', 'zurück'] : ['nach innen', 'zurück']
  d.forEach((dauer, i) => kap.push({
    titel: `Kreis ${n}: ${titel[i]}`, dauer, schnitt: [], kamera: camVor && !i ? camVor : cam, text: texte[i], ...(i ? {} : { bewegungen: [z] }),
    fahnen: i === d.length - 2 ? [{ an: [k.wende[0], k.wende[1], h.okPlatte + 22], text: 'hier wenden', dx: -70, dy: -80, ab: dauer - 3 }] : [],
  }))
}
const huelsen = (l) => l.map((b, i) => { const q = b.familie.orte[0]; return { b, start: 0.8 + i * (6 / l.length), dauer: 1.1, von: q.slice(4, 7).map((c) => c * 520) } })

/* ── FB.07 ── */
function kreise12(h) {
  const { raeume: R, kreise: K, okPlatte: op } = h, rohr = h.rolle('FBH', 'FB.07')[0], schutz = h.rolle('FBS', 'FB.07'), kap = [], weg = oben(um(R.BD, R.FL, { x0: 18700, x1: 23200, y0: 4400, y1: 7300 })), ganz = oben(um(R.S1, R.S2, R.BD), 1.02), { x, folge, y } = verteilerBild(h)
  for (const [n, id] of [[1, 'S1'], [2, 'S2']]) { const r = R[id]; K[n].sRaum = K[n].weg.find((q) => q.p[0] < r.x1 - 60 && q.p[1] > r.y0 && q.p[1] < r.y1).s }
  const m = (n) => Math.round(K[n].L / 1000)
  kap.push({
    titel: 'Hier geht es weiter', dauer: 9, schnitt: [], kamera: ganz,
    text: `Beide Schlafzimmer bekommen je einen Heizkreis. Das Rohr (${nr(rohr)}) kommt aus dem Technikraum durch das Bad und den Flur. Kreis 1 braucht ${m(1)} m, Kreis 2 ${m(2)} m, jeder ein einziges Stück ohne Verbindung. Kauft dafür Rollen, die lang genug sind.`,
    fahnen: [{ an: [...R.S1.m, op], text: `Kreis 1, ${m(1)} m`, dx: 0, dy: -2, ab: 1 }, { an: [...R.S2.m, op], text: `Kreis 2, ${m(2)} m`, dx: 0, dy: -2, ab: 2 }],
  })
  kreisKapitel(h, 1, kap, oben(R.S1), weg, [
    'Einer rollt im Technikraum ab. Führt das Rohr durch das fünfte Schutzrohr von links, oben am Bad entlang und durch den Flur. Fädelt vor jeder Tür eine kurze Hülse auf das Rohr.',
    'Im Zimmer außen herum und dann mit 30 cm Abstand nach innen. Genau dazwischen bleibt Platz für den Rückweg. Steht in einer Kehre eine Noppe im Weg, schneidet sie mit dem Cuttermesser ab.',
    'Von der Mitte in den Zwischenräumen zurück bis zur Tür, dann durch Flur und Bad zum Verteiler. Nirgends kreuzen. Bögen nie enger als 8 cm Radius, sonst knickt das Rohr.',
  ])
  kreisKapitel(h, 2, kap, oben(R.S2), oben(um(R.BD, R.FL, { x0: 18700, x1: 23200, y0: 2300, y1: 7300 })), [
    'Kreis 2 geht durch das dritte Schutzrohr von links, quer durch das Bad und im Flur nach Süden.',
    'Im Zimmer genau wie bei Kreis 1: außen herum, dann nach innen. Einer legt vor, der andere tritt das Rohr mit dem Fuß zwischen die Noppen.',
    'Zurück in den Zwischenräumen, durch den Flur und das Bad. Zählt zum Schluss: In jeder Tür liegen genau zwei Rohre je Kreis.',
  ])
  kap.push({
    titel: 'Hülsen mittig in die Türen schieben', dauer: 9, schnitt: [], kamera: oben({ x0: 18300, x1: 20500, y0: 2400, y1: 6900 }),
    text: `Schiebt je Rohr eine Hülse (${nr(schutz[0])}, 30 cm) genau in die Mitte der Türöffnung. Dort kommt später die Fuge im Estrich hin, und das Rohr darf sich bewegen.`,
    bewegungen: huelsen(schutz), fahnen: ['I1', 'I2', 'I3'].map((id, i) => ({ an: [...h.tueren[id].m, op + 30], text: `Tür ${h.tueren[id].name}`, dx: 0, dy: -60, ab: 1 + i })),
  }, {
    titel: 'Vier Enden hochbinden', dauer: 8, schnitt: [], kamera: { pos: [x + 1300, y(0) - 900, 1000], ziel: [x + 60, y(1), 520] },
    text: 'Biegt die Enden im Technikraum bis zum Verteiler hoch, klebt sie zu und bindet sie an. Schreibt Nummer, Vorlauf und Rücklauf darauf. Angeschlossen wird später.',
    fahnen: [1, 2].map((n) => ({ an: [x + 80, y(folge.indexOf(n)), 700], text: `Kreis ${n}`, dx: n === 1 ? 90 : -90, dy: -50, ab: 1 + n })),
  })
  return kap
}

/* ── FB.08 ── */
function kreise47(h) {
  const { raeume: R, kreise: K, okPlatte: op, tueren: T } = h, schutz = h.rolle('FBS', 'FB.08'), profil = h.rolle('FBP'), kap = [], ganz = oben(um(R.WO, R.WF, R.TE), 1.02), { x, folge, y } = verteilerBild(h), kasten = (n) => { const p = K[n].e; return { x0: Math.min(...p.map((q) => q[0])) - 100, x1: Math.max(...p.map((q) => q[0])) + 100, y0: Math.min(...p.map((q) => q[1])) - 100, y1: Math.max(...p.map((q) => q[1])) + 100 } }
  const m = (n) => Math.round(K[n].L / 1000)
  kap.push({
    titel: 'Hier geht es weiter', dauer: 9, schnitt: [], kamera: ganz,
    text: 'Der Wohnraum ist zu groß für ein Rohr und bekommt drei Kreise, der Windfang einen eigenen. Alle vier gehen durch die Tür des Technikraums. Unter der Küchenzeile an der Ostwand liegt kein Rohr, dort würde es nur den Kühlschrank wärmen.',
    fahnen: [4, 5, 6, 7].map((n, i) => ({ an: [K[n].wende[0], K[n].wende[1], op], text: `Kreis ${n}, ${m(n)} m`, dx: 0, dy: -2, ab: 0.8 + i * 0.8 })),
  })
  const T4 = {
    4: ['Zuerst Kreis 4, er liegt am weitesten im Westen. Durch die Tür, an der Wand entlang, dann außen herum und mit 20 cm Abstand nach innen bis zur Mitte. Hier liegen die Rohre enger als in den Schlafzimmern, weil der Raum mehr Wärme braucht.', 'In den Zwischenräumen zurück, wieder durch die Tür zum Verteiler.'],
    5: ['Kreis 5 liegt rechts daneben. Haltet zum Nachbarkreis 10 cm Abstand, die Rohre berühren sich nicht.', 'Zurück zur Tür. Dort liegen die Rohre dicht nebeneinander, jedes in seiner Reihe.'],
    6: ['Kreis 6 liegt vor der Küche. Der Streifen unter den Küchenschränken bleibt frei.', 'Zurück und durch die Tür. Noch einmal prüfen, dass nichts kreuzt.'],
    7: ['Der letzte Kreis ist kurz. Er läuft vom Technikraum durch den Wohnraum in den Windfang.', 'Und wieder zurück. Damit liegen alle sieben Kreise.'],
  }
  for (const n of [4, 5, 6, 7]) kreisKapitel(h, n, kap, oben(kasten(n)), null, T4[n])
  kap.push({
    titel: 'Hülsen in die zwei Türen schieben', dauer: 9, schnitt: [], kamera: { pos: [23450, 2300, 2300], ziel: [23700, 4420, 60] },
    text: `Je Rohr eine Hülse (${nr(schutz[0])}), acht in der Tür des Technikraums und zwei in der Tür des Windfangs. Sie sitzen mittig in der Türöffnung.`,
    bewegungen: huelsen(schutz), fahnen: [{ an: [...T.I4.m, op + 30], text: 'acht Hülsen', chip: nr(schutz[0]), dx: -100, dy: -60, ab: 5.4 }],
  }, {
    titel: 'Alle Enden hochbinden', dauer: 8, schnitt: [], kamera: { pos: [x + 1500, y(3) - 700, 1050], ziel: [x + 60, y(3), 560] },
    text: 'Vierzehn Enden stehen jetzt unter dem Verteiler, jedes unter seinem Abgang. Prüft jedes Schild: Kreis, Vorlauf oder Rücklauf.',
    fahnen: folge.map((n, i) => ({ an: [x + 80, y(i), 640], text: String(n), dx: 0, dy: -20, ab: 0.6 + i * 0.5 })),
  }, {
    titel: 'Profil in die Tür kleben', dauer: 9, schnitt: [], kamera: { pos: [23450, 3100, 900], ziel: [23450, 4380, 110] },
    text: `Das Dehnfugenprofil (${nr(profil[0])}) steht mitten in der Türöffnung auf dem glatten Stück. Die Ausschnitte gehen genau über die Hülsen. Es trennt die Estrichfelder, damit nichts reißt.`,
    bewegungen: [{ b: T.I4.p, start: 0.8, dauer: 1.8, von: [0, 0, 380] }], fahnen: [{ an: [T.I4.m[0] - 300, T.I4.m[1], op + 60], text: 'Dehnfugenprofil', chip: nr(profil[0]), dx: -80, dy: -80, ab: 3 }],
  }, {
    titel: 'Die übrigen fünf Türen', dauer: 9, schnitt: [], kamera: oben(um(...Object.values(R)), 1.05),
    text: 'In den anderen fünf Türen genauso. Dichtet unten mit Klebeband ab, damit kein Estrich darunter durchläuft.',
    bewegungen: legen(profil.filter((b) => b !== T.I4.p), 9), fahnen: Object.values(T).filter((t) => t.id !== 'I4').map((t, i) => ({ an: [...t.m, op + 64], text: t.name, dx: 0, dy: -30, ab: 1.6 + i })),
  }, {
    titel: 'Jetzt alles fotografieren', dauer: 8, schnitt: [], kamera: oben(um(...Object.values(R)), 1.05),
    text: 'Fotografiert jeden Raum von oben, mit Maßband an zwei Wänden. Wer in zehn Jahren einen Türstopper anschraubt, will wissen, wo die Rohre liegen. Danach darf niemand mehr mit schweren Schuhen in die Räume.',
    fahnen: Object.values(K).map((k, i) => ({ an: [k.wende[0], k.wende[1], op], text: `Kreis ${k.nr}`, dx: 0, dy: -2, ab: 0.4 + i * 0.4 })),
  })
  return kap
}

/* ── FB.09 ── */
function anschliessen(h) {
  const kl = h.rolle('FBY'), { x, zr, zv, y0, y1, folge, y } = verteilerBild(h), m = (y0 + y1) / 2, reihe = (ober) => kl.filter((b) => (h.o(b)[2] > zr) === ober).sort((p, q) => h.o(p)[1] - h.o(q)[1])
  const nah = { pos: [x + 1000, m - 380, 1000], ziel: [x + 60, m, 900] }, ganz = um(...Object.values(h.raeume))
  const auf = (l) => l.map((b, i) => ({ b, start: 0.8 + i * 0.7, dauer: 1, von: [0, 0, -190] }))
  return [
    {
      titel: 'Diese Arbeit macht der Heizungsbetrieb', dauer: 7, schnitt: [], kamera: { pos: [24300, 5200, 1700], ziel: [x, m, 700] },
      text: 'Ihr habt alles vorbereitet. Den Anschluss und die Druckprobe übernimmt der Heizungsbetrieb. Er haftet dafür, dass alles dicht ist, bevor der Estrich die Rohre für immer zudeckt.',
      fahnen: [{ an: [x + 80, m, 960], text: 'Verteiler', chip: nr(h.verteiler), dx: 80, dy: -80, ab: 0.8 }],
    },
    {
      titel: 'Oben anschließen: Vorlauf', dauer: 8, schnitt: [], kamera: nah,
      text: `Jedes Ende gerade abschneiden und entgraten. Klemmverschraubung (${nr(kl[0])}) auf das Rohr schieben und am oberen Balken festziehen, Kreis für Kreis von links.`,
      bewegungen: auf(reihe(true)), fahnen: folge.map((n, i) => ({ an: [x + 80, y(i), zv + 60], text: String(n), dx: 0, dy: -34, ab: 1.6 + i * 0.7 })),
    },
    {
      titel: 'Unten anschließen: Rücklauf', dauer: 8, schnitt: [], kamera: nah,
      text: 'Dieselbe Reihenfolge am unteren Balken. Vorlauf und Rücklauf eines Kreises sitzen immer genau übereinander.',
      bewegungen: auf(reihe(false)), fahnen: folge.map((n, i) => ({ an: [x + 150, y(i), zr - 60], text: String(n), dx: 0, dy: 34, ab: 1.6 + i * 0.7 })),
    },
    {
      titel: 'Kreis für Kreis spülen', dauer: 8, schnitt: [], kamera: { pos: [x + 1300, m + 700, 1200], ziel: [x + 60, m + 60, 930] },
      text: 'An den Füllventilen rechts kommt der Schlauch an. Immer nur einen Kreis öffnen und spülen, bis das Wasser ohne Blasen zurückkommt. Luft im Rohr heißt: Der Raum bleibt kalt.',
      fahnen: [{ an: [x + 80, y1 + 40, zv], text: 'Wasser hinein', dx: 80, dy: -70, ab: 1 }, { an: [x + 150, y1 + 40, zr], text: 'Wasser und Luft heraus', dx: 80, dy: 60, ab: 2.4 }],
    },
    {
      titel: 'Druck aufbringen und suchen', dauer: 9, schnitt: [], kamera: oben(ganz, 1.05),
      text: 'Der Betrieb setzt alle Kreise nach Herstellervorgabe unter Druck. Geht mit durch das Haus und schaut jedes Rohr an. Kein Tropfen, kein Knick, keine Schramme. Das Protokoll braucht der Estrichleger.',
      fahnen: Object.values(h.kreise).map((k, i) => ({ an: [k.wende[0], k.wende[1], h.okPlatte], text: `Kreis ${k.nr} dicht`, dx: 0, dy: -2, ab: 0.8 + i * 0.8 })),
    },
    {
      titel: 'Druck bleibt drauf', dauer: 7, schnitt: [], kamera: { pos: [x + 1300, m + 700, 1200], ziel: [x + 60, m + 60, 930] },
      text: 'Lasst den Druck stehen, bis der Estrich fest ist. Fällt die Anzeige beim Einpumpen, hat jemand ein Rohr getroffen, und ihr merkt es sofort. Bei Frost muss das Haus warm bleiben.',
      fahnen: [{ an: [x + 80, y0 - 50, zv], text: 'Anzeige fotografieren', dx: -60, dy: -90, ab: 1 }],
    },
  ]
}

/* ── FB.10 ── */
function giessen(h) {
  const { raeume: R, okPlatte: op, okEstrich: oe, boden: b0, ff } = h, feld = h.rolle('FBZ'), von = (id) => feld.find((b) => h.typ(b).endsWith(id)), ganz = oben(um(...Object.values(R)), 1.05), rand = [R.S1.x0 + 5, R.S1.y0 + 900]
  const fuellen = (titel, ids, text) => ({ titel, dauer: 9, schnitt: [], kamera: oben(um(...ids.map((id) => R[id]))), text, bewegungen: ids.map((id, i) => ({ b: von(id), start: 0.8 + i * 2.4, dauer: 3.4, von: [0, 0, -h.estrich - 26] })), fahnen: ids.map((id, i) => ({ an: [...R[id].m, oe], text: RAUM[id], dx: 0, dy: -2, ab: 3.4 + i * 2.4 })) })
  return [
    {
      titel: 'Vorher: euer letzter Rundgang', dauer: 9, schnitt: [], kamera: ganz,
      text: 'Den Estrich pumpt ein Betrieb in wenigen Stunden ein. Vorher prüft ihr: Folie überall dicht, keine Lücke im Randstreifen, Duschablauf zugedeckt, Druck auf den Rohren. Was jetzt undicht ist, bleibt es für immer.',
      fahnen: [{ an: [20520, 5040, op], text: 'Dusche bleibt frei', dx: -40, dy: -70, ab: 1.6 }],
    },
    {
      titel: 'So hoch wird der Estrich', dauer: 9, schnitt: [], kamera: { pos: [rand[0] + 1050, rand[1] - 500, 620], ziel: [rand[0] + 80, rand[1] + 60, 130] },
      text: `Der Betrieb stellt Höhenpunkte auf: Oberkante Estrich ${h.ueber(oe)} cm über der Rohplatte. Das sind ${cm(oe - op)} cm über der Noppenplatte. Darauf fehlen noch ${cm(ff - oe)} cm für den Bodenbelag. Zeigt dem Betrieb euren Meterriss.`,
      schnur: [strich([rand[0] + 8, rand[1] - 500, oe], [rand[0] + 8, rand[1] + 700, oe], 0.8)],
      masse: [{ a: [rand[0] + 12, rand[1] + 250, op], b: [rand[0] + 12, rand[1] + 250, oe], text: `${cm(oe - op)} cm`, dx: 60, ab: 1.4 }],
    },
    fuellen('Betrieb pumpt: Schlafzimmer', ['S1', 'S2'], `Der Fließestrich (${nr(feld[0])}) läuft aus dem Schlauch und verteilt sich fast von selbst. Der Betrieb schlägt ihn mit einer Stange durch, damit die Luft herauskommt. Betretet die Räume nicht.`),
    fuellen('Bad und Flur', ['BD', 'FL'], 'Im Bad hält die Schalung den Estrich aus der Dusche heraus. Die Profile in den Türen trennen jedes Feld.'),
    fuellen('Wohnraum, Technikraum, Windfang', ['WO', 'TE', 'WF'], 'Zuletzt die großen Flächen, der Weg nach draußen kommt am Schluss.'),
    {
      titel: 'Zwei Tage zu, nichts anfassen', dauer: 8, schnitt: [], kamera: ganz,
      text: 'Haltet Fenster und Türen zwei Tage geschlossen. Zugluft oder Sonne auf dem Boden macht Risse. Danach gibt der Betrieb den Boden zum Laufen frei. Schwere Paletten oder Leitern erst, wenn er es ausdrücklich erlaubt.',
      fahnen: [{ an: [...R.WO.m, oe], text: 'nicht betreten', dx: 0, dy: -2, ab: 0.8 }],
    },
  ]
}

/* ── FB.11 ── */
function trocknen(h) {
  const { raeume: R, okEstrich: oe } = h, m = R.WO.m, ganz = oben(um(...Object.values(R)), 1.05), { x, y } = verteilerBild(h), fx = m[0] + 700, fy = m[1] - 500, vert = { pos: [x + 1300, y(3) - 700, 1250], ziel: [x + 60, y(3), 930] }
  return [
    {
      titel: 'Warum der Boden Zeit braucht', dauer: 8, schnitt: [], kamera: ganz,
      text: 'Im Estrich steckt noch viel Wasser. Legt ihr den Belag zu früh, löst er sich oder schimmelt. Zuerst also lüften, dann heizen, dann messen. Es gilt immer der Plan eures Estrichherstellers, die Tage hier sind ein übliches Beispiel.',
      fahnen: [{ an: [...m, oe], text: 'mehrere Wochen einplanen', dx: 0, dy: -2, ab: 1 }],
    },
    {
      titel: 'Ab Tag 3 kräftig lüften', dauer: 7, schnitt: [], kamera: { pos: [m[0] - 2600, m[1] + 1500, 2300], ziel: [m[0] + 600, 300, 900] },
      text: 'Öffnet mehrmals am Tag alle Fenster für zehn Minuten ganz. Gekippte Fenster helfen kaum. Wischt Wasser an den Scheiben ab.',
    },
    {
      titel: 'Ab Tag 7: drei Tage mit 25 Grad', dauer: 8, schnitt: [], kamera: vert,
      text: 'Stellt die Temperatur im Vorlauf auf 25 Grad und lasst sie drei Tage so. Alle sieben Kreise sind offen. Läuft die Wärmepumpe noch nicht, mietet ihr eine Estrichheizung, die am Verteiler angeschlossen wird.',
      fahnen: [{ an: [x + 80, y(0) - 90, 1060], text: '25 Grad', dx: -70, dy: -70, ab: 1 }],
    },
    {
      titel: 'Dann drei Tage heiß', dauer: 8, schnitt: [], kamera: vert,
      text: 'Jetzt auf die höchste Temperatur, die der Heizungsbetrieb freigibt, nie über 55 Grad. Drei Tage halten, dann abstellen und abkühlen lassen. Schreibt jeden Tag die Temperatur auf, das Protokoll gehört zum Haus.',
      fahnen: [{ an: [x + 80, y(0) - 90, 1060], text: 'höchstens 55 Grad', dx: -70, dy: -70, ab: 1 }],
    },
    {
      titel: 'Folienprobe', dauer: 9, schnitt: [], kamera: { pos: [fx + 250, fy - 1500, 1500], ziel: [fx + 250, fy + 250, oe] },
      text: 'Klebt ein Stück Folie, 50 × 50 cm, rundum dicht auf den Boden und heizt weiter. Ist es darunter nach 24 Stunden feucht, heizt ihr noch einmal. Bleibt alles trocken, ruft ihr den Betrieb zum Messen.',
      schnur: quadrat(fx, fy, 500, oe + 2, 0.8), masse: [{ a: [fx, fy - 40, oe + 3], b: [fx + 500, fy - 40, oe + 3], text: '50 cm', dy: 28, ab: 1.6 }],
    },
    {
      titel: 'Betrieb misst die Restfeuchte', dauer: 8, schnitt: [], kamera: { pos: [fx + 250, fy - 1500, 1500], ziel: [fx + 250, fy + 250, oe] },
      text: 'Der Betrieb nimmt eine Probe aus dem Estrich und misst sie mit dem CM-Gerät. Höchstens 0,5 Prozent, dann darf der Belag kommen. Vorher zeigt ihr ihm auf euren Fotos, wo kein Rohr liegt.',
      fahnen: [{ an: [fx + 250, fy + 250, oe], text: 'höchstens 0,5 Prozent', dx: 0, dy: -70, ab: 1 }],
    },
    {
      titel: 'Randstreifen noch stehen lassen', dauer: 8, schnitt: [], kamera: { pos: [R.S1.x0 + 1300, R.S1.y0 + 400, 760], ziel: [R.S1.x0 + 60, R.S1.y0 + 1100, 170] },
      text: 'Der blaue Streifen schaut noch heraus. Schneidet ihn erst ab, wenn der Belag liegt und verfugt ist. Sonst läuft Kleber in die Fuge, und der Boden hat keinen Platz mehr. Damit ist der Boden bereit für den Belag.',
      fahnen: [{ an: [R.S1.x0, R.S1.y0 + 1100, h.okDaemmung + 150], text: 'bleibt stehen', dx: 80, dy: -70, ab: 1 }],
    },
  ]
}

const DREHBUCH = { 'AD.01': abdichten, 'FB.03': kuechenrohre, 'FB.04': daemmenHaus, 'FB.05': noppenHaus, 'FB.06': verteiler, 'FB.07': kreise12, 'FB.08': kreise47, 'FB.09': anschliessen, 'FB.10': giessen, 'FB.11': trocknen }

export function bodenHausRegie(step, exp, a0) {
  const f = DREHBUCH[step.id], h = f && bodenHaus(exp, a0)
  if (!h) return null
  const kapitel = f(h), frueher = exp.bauteile.filter((b) => /^(TW|AB|VO|DU|TE|KW|AD)$/.test(b.modul) || (b.modul === 'FB' && b.schritt < step.id))
  for (const q of kapitel) q.farbig = frueher
  return { kapitel, loecher: [] }
}
