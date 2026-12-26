/**
 * Drehbuch Fußbodenaufbau (Modul FB, Pilot Bad), Kapitelfelder wie in dachRegie.js.
 * Duschrahmen mit Ablauf, zwei Lagen Dämmung, Randstreifen, Noppenplatten, Heizkreis 3. Alle Punkte in Revit-mm aus den Bauteilen.
 */
import { box } from './regieHilfe.js'
import { cm } from './stepPlan.js'
import { strich } from './trinkwasserRegie.js'

/** Rohrweg mit ausgerundeten Ecken: [{ p, s }], s = Länge ab Rohranfang */
export function rohrweg(ecken, radius) {
  const v = (a, b) => b.map((c, i) => c - a[i]), l = (a) => Math.hypot(...a), pkt = [ecken[0]]
  for (let i = 1; i < ecken.length - 1; i++) {
    const p = ecken[i], a = v(p, ecken[i - 1]), b = v(p, ecken[i + 1]), ea = a.map((c) => c / l(a)), eb = b.map((c) => c / l(b))
    const m = p.map((c, k) => c + (ea[k] + eb[k]) * radius) // alle Knicke haben 90°
    for (let k = 0; k <= 8; k++) { const w = (k / 8) * Math.PI / 2; pkt.push(m.map((c, j) => c - eb[j] * radius * Math.cos(w) - ea[j] * radius * Math.sin(w))) }
  }
  pkt.push(ecken[ecken.length - 1])
  let s = 0
  return pkt.map((p, i) => ({ p, s: (s += i ? l(v(pkt[i - 1], p)) : 0) }))
}

/** Alles, was Drehbuch und Zeichnung brauchen; a = abwasser(exp) (Rohplatte, Fußboden). null ohne FB-Teile im Export */
export function fussboden(exp, a) {
  const teile = exp.bauteile.filter((b) => b.modul === 'FB' && b.familie && b.familie.orte)
  if (!a || !teile.length) return null
  const o = (b) => b.familie.orte[0].slice(1, 4), typ = (b) => b.familie.orte[0][0], rolle = (r) => teile.filter((b) => b.rolle === r).sort((p, q) => (typ(p) < typ(q) ? -1 : typ(p) > typ(q) ? 1 : 0))
  const umriss = (b) => { const k = exp.familien[typ(b)].koerper[0], q = o(b); return k.kontur.map(([x, y]) => [q[0] + x, q[1] + y, q[2]]) }
  const [rahmen] = rolle('FBQ'), [ablauf] = rolle('FBU'), [rohr] = rolle('FBH'), k = exp.familien[typ(rohr)].koerper[0], q = o(rohr)
  const ecken = k.rohr.map((p) => p.map((c, i) => q[i] + c)), weg = rohrweg(ecken, k.radius), L = weg[weg.length - 1].s
  const daemmung = rolle('FBE'), lage = (n) => daemmung.filter((b) => typ(b).startsWith(`FB-BAD-E${n}`)), r = o(rahmen), F = exp.familien[typ(rahmen)].koerper
  const breite = Math.max(...F.flatMap((c) => (c.kontur || []).map((p) => p[0] + c.o[0]))), tiefe = Math.max(...F.flatMap((c) => (c.kontur || []).map((p) => p[1] + c.o[1])))
  const schwelle = exp.bauteile.find((b) => b.modul === 'W18' && b.lage && /^Schwelle/.test(b.bauteilart) && (({ lo, hi }) => lo[2] < ecken[1][2] && hi[2] > ecken[1][2] && lo[1] < ecken[0][1] && hi[1] > ecken[ecken.length - 1][1])(box(b)))
  // Länge am Punkt nächst der Ecke i
  const an = (i) => weg.reduce((m, w) => (Math.hypot(...w.p.map((c, j) => c - ecken[i][j])) < m[0] ? [Math.hypot(...w.p.map((c, j) => c - ecken[i][j])), w.s] : m), [1e9, 0])[1]
  const P = (s) => { let lo = 0, hi = weg.length - 1; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (weg[m].s <= s) lo = m; else hi = m } const f = Math.min(1, Math.max(0, (s - weg[lo].s) / (weg[hi].s - weg[lo].s || 1))); return weg[lo].p.map((c, i) => c + (weg[hi].p[i] - c) * f) }
  const du = exp.bauteile.filter((b) => b.modul === 'DU' && b.familie), noppen = rolle('FBN')
  return { ...a, teile, o, typ, rolle, umriss, rahmen, ablauf, rohr, ecken, weg, L, an, P, k, lage1: lage(1), lage2: lage(2), noppen, streifen: rolle('FBR').sort((p, s) => p.reihenfolge - s.reihenfolge),
    fuesse: rolle('FBF'), schalung: rolle('FBV'), schutz: rolle('FBS').sort((p, s) => o(p)[1] - o(s)[1]), schuettung: rolle('FBG')[0], schwelle,
    dusche: { x0: r[0], y0: r[1], x1: r[0] + breite, y1: r[1] + tiefe }, okRahmen: r[2] + 34, okDaemmung: o(noppen[0])[2], okPlatte: o(noppen[0])[2] + 30, zR: ecken[1][2],
    stopfen: du.find((b) => /-ST$/.test(b.familie.orte[0][0])), duschrohr: du.find((b) => b.rolle === 'DUL'), du }
}

/** Mitte der Platte, etwas über der Oberfläche */
const mitte = (a, b, z) => { const u = a.umriss(b), g = (i, f) => f(...u.map((p) => p[i])); return [(g(0, Math.min) + g(0, Math.max)) / 2, (g(1, Math.min) + g(1, Math.max)) / 2, z] }

/** Dünne Linie um jede Platte, sonst sieht man die Fugen nicht */
const fugen = (a, l, z, ab, schritt) => l.flatMap((b, i) => { const u = a.umriss(b); return u.map((p, k) => { const q = u[(k + 1) % u.length]; return strich([p[0], p[1], z], [q[0], q[1], z], ab + i * schritt, 3) }) })

/* ── FB.01 ── */
function daemmen(a) {
  const { dusche: d, o, boden: b0, ff, rahmen, ablauf, fuesse, schalung, stopfen, lage1, lage2, schuettung, okRahmen, okDaemmung } = a, nr = (b) => b.buchstabe, ueber = (z) => cm(z - b0)
  const M = [21150, 5850, 40], raum = { pos: [18900, 7700, 3700], ziel: M }, oben = { pos: [20700, 5500, 5200], ziel: [21150, 5850, 0] }, dm = [(d.x0 + d.x1) / 2, (d.y0 + d.y1) / 2]
  const ecke = { pos: [22350, 7250, 1750], ziel: [dm[0] + 60, dm[1] + 60, 60] }
  const V = [1000, 1150, 420], abZ = o(ablauf), muffe = [abZ[0] + 60, abZ[1], abZ[2]], nah = { pos: [21250, 5950, 900], ziel: [abZ[0] + 60, abZ[1], 60] }
  const wandern = (kap) => [{ start: 0.6, dauer: 1, lage: V }, { kapitel: kap, start: 0.6, dauer: 2.2, lage: [0, 0, 0] }]
  const legen = (l, schritt) => l.map((b, i) => ({ b, start: 0.5 + i * schritt, dauer: Math.min(1, schritt * 1.4), von: [0, 0, 420] }))
  const nummern = (l, schritt, z) => l.map((b, i) => ({ an: mitte(a, b, z), text: String(+a.typ(b).slice(-2)), dx: 0, dy: -2, ab: 1.2 + i * schritt }))
  const h1 = Math.ceil(lage1.length / 2), h2 = Math.ceil(lage2.length / 2), aufbau = [['Dämmung, zwei Lagen', b0 + 1, okDaemmung], ['Noppenplatte', okDaemmung, a.okPlatte], ['Estrich', a.okPlatte, a.okPlatte + 64], ['Belag', a.okPlatte + 64, ff]]
  const xk = 22230
  return [
    {
      titel: 'Hier arbeitet ihr', dauer: 8, schnitt: [], kamera: raum,
      text: 'Das Bad bekommt seinen Boden. Die Abdichtungsbahn klebt schon auf der Rohplatte, hier im Bild ist sie noch nicht gezeichnet. Hinten in der Ecke kommt die Dusche hin, ihr Abflussrohr liegt bereit.',
      fahnen: [{ an: [dm[0], dm[1], 0], text: 'hier kommt die Dusche hin', dx: -70, dy: -110, ab: 0.6 }, { an: [21700, abZ[1], 60], text: 'Abflussrohr der Dusche', dx: 100, dy: -70, ab: 1.6 }],
    },
    {
      titel: 'So ist der Boden aufgebaut', dauer: 10, schnitt: [], kamera: { pos: [20350, 6700, 900], ziel: [22200, 6050, 110] },
      text: `Vom Beton bis zum fertigen Boden sind es ${ueber(ff)} cm. Heute legt ihr die zwei Lagen Dämmung und stellt den Rahmen für die Dusche. Danach kommen die Noppenplatten mit dem Heizrohr. Den Estrich pumpt ein Betrieb ein.`,
      schnur: aufbau.map(([, , z], i) => strich([xk, 5450, z], [xk, 6650, z], 1 + i * 1.5, 3)),
      masse: aufbau.map(([t, u, z], i) => ({ a: [xk, 5650 + i * 230, u], b: [xk, 5650 + i * 230, z], text: `${t} ${cm(Math.round((z - u) / 5) * 5)} cm`, dx: 0, dy: -(34 + 26 * i), ab: 1 + i * 1.5 })),
    },
    {
      titel: 'Erste Lage Dämmung, hinten beginnen', dauer: 12, schnitt: [], kamera: oben,
      text: `Die Platten (${nr(lage1[0])}) sind 4 cm dick und fertig zugeschnitten. Legt sie nach Nummern, hinten in der Dusche beginnen. Neben dem Abflussrohr bleibt ein Schlitz frei, am Ende der Leitung ein großes Loch.`,
      bewegungen: legen(lage1.slice(0, h1), 9.5 / h1), fahnen: nummern(lage1.slice(0, h1), 9.5 / h1, b0 + 45),
      schnur: fugen(a, lage1.slice(0, h1), b0 + 42, 1.4, 9.5 / h1),
    },
    {
      titel: 'Erste Lage bis zur Tür', dauer: 11, schnitt: [], kamera: oben,
      text: 'Arbeitet euch zur Tür vor, dann müsst ihr nicht über lose Platten laufen. Stoßt die Platten dicht aneinander. Wackelt eine Platte, liegt Schmutz darunter.',
      bewegungen: legen(lage1.slice(h1), 8.5 / (lage1.length - h1)), fahnen: nummern(lage1.slice(h1), 8.5 / (lage1.length - h1), b0 + 45),
      schnur: fugen(a, lage1.slice(h1), b0 + 42, 1.4, 8.5 / (lage1.length - h1)),
    },
    {
      titel: 'Zweite Lage, Fugen versetzt', dauer: 12, schnitt: [], kamera: oben,
      text: `Die zweite Lage liegt quer zur ersten. Keine Fuge läuft über einer Fuge der ersten Lage, nur der Schlitz am Rohr geht durch. Die Löcher liegen genau übereinander.`,
      bewegungen: legen(lage2.slice(0, h2), 9.5 / h2), fahnen: nummern(lage2.slice(0, h2), 9.5 / h2, okDaemmung + 5),
      schnur: fugen(a, lage2.slice(0, h2), okDaemmung + 2, 1.4, 9.5 / h2),
    },
    {
      titel: 'Zweite Lage fertig legen', dauer: 11, schnitt: [], kamera: oben,
      text: `Wieder zur Tür hin arbeiten. Fertig liegt die Dämmung ${ueber(okDaemmung)} cm über der Rohplatte. Prüft das mit der langen Wasserwaage an mehreren Stellen.`,
      bewegungen: legen(lage2.slice(h2), 8.5 / (lage2.length - h2)), fahnen: nummern(lage2.slice(h2), 8.5 / (lage2.length - h2), okDaemmung + 5),
      schnur: fugen(a, lage2.slice(h2), okDaemmung + 2, 1.4, 8.5 / (lage2.length - h2)),
    },
    {
      titel: 'Löcher für Füße und Ablauf prüfen', dauer: 8, schnitt: [], kamera: { pos: [20900, 5900, 1500], ziel: [dm[0] - 60, dm[1] - 150, 20] },
      text: 'Im Bereich der Dusche seht ihr sieben Löcher für die Füße und ein großes für den Ablauf. Durch jedes Loch müsst ihr bis auf die Abdichtungsbahn schauen können. Holt Krümel heraus, sonst wackelt später der Rahmen.',
      fahnen: [{ an: [o(fuesse[1])[0], o(fuesse[1])[1], 30], text: 'Loch 8 cm für einen Fuß', dx: 70, dy: -80 }, { an: [abZ[0], abZ[1], 30], text: 'Loch 22 cm für den Ablauf', dx: -80, dy: 70, ab: 1.2 }],
    },
    {
      titel: 'Füße in den Duschrahmen drehen', dauer: 9, schnitt: [], kamera: { pos: [19800, 7700, 1500], ziel: [dm[0] + V[0], dm[1] + V[1], 480] },
      text: `Der Rahmen (${nr(rahmen)}) trägt später die Duschfläche. Dreht die sieben langen Füße (${nr(fuesse[0])}) von unten ein, das Gummi zeigt nach unten. Vier sitzen in den Ecken, zwei an den langen Seiten, einer in der Mitte.`,
      bewegungen: [{ b: rahmen, start: 0.4, dauer: 1, von: [V[0], V[1], V[2] + 200], stationen: wandern(8) }, ...fuesse.map((b, i) => ({ b, start: 1.8 + i * 0.75, dauer: 0.9, von: [V[0], V[1], V[2] - 230], stationen: [{ start: 1.8 + i * 0.75, dauer: 0.9, lage: V }, wandern(8)[1]] }))],
      fahnen: [{ an: [d.x1 + V[0], d.y1 + V[1], o(rahmen)[2] + V[2] + 34], text: 'Duschrahmen 90 × 120', chip: nr(rahmen), dx: 60, dy: -80, ab: 1.2 }, { an: [o(fuesse[0])[0] + V[0], o(fuesse[0])[1] + V[1], V[2]], text: 'langer Fuß', chip: nr(fuesse[0]), dx: -70, dy: 60, ab: 3.4 }],
    },
    {
      titel: 'Rahmen in die Ecke stellen', dauer: 8, schnitt: [], kamera: raum,
      text: 'Tragt den Rahmen zu zweit in die Ecke. Er steht dicht an beiden Wänden, die lange Seite an der Türwand. Jeder Fuß geht durch sein Loch und steht auf der Rohplatte, nicht auf der Dämmung.',
      bewegungen: [], masse: [{ a: [d.x0, d.y1 + 60, okRahmen], b: [d.x1, d.y1 + 60, okRahmen], text: '90 cm', dy: 24, ab: 3.4 }, { a: [d.x1 + 60, d.y0, okRahmen], b: [d.x1 + 60, d.y1, okRahmen], text: '120 cm', dx: 48, ab: 3.8 }],
    },
    {
      titel: 'Höhe einstellen', dauer: 8, schnitt: [], kamera: { pos: [21950, 6450, 620], ziel: [d.x1 - 120, d.y1 - 60, 70] },
      text: `Die Füße lassen sich von oben verstellen. Dreht, bis der Rahmen überall ${ueber(okRahmen)} cm über der Rohplatte liegt, das sind ${cm(okRahmen - okDaemmung)} cm über der Dämmung. Prüft mit der Wasserwaage in beide Richtungen. Darauf kommt später die ${cm(ff - okRahmen)} cm dicke Duschfläche. So wird sie bündig mit dem fertigen Boden. Das Gefälle ist in der Duschfläche schon drin.`,
      masse: [{ a: [d.x1 + 25, d.y1 - 130, okDaemmung], b: [d.x1 + 25, d.y1 - 130, okRahmen], text: `${cm(okRahmen - okDaemmung)} cm`, dx: 52, ab: 0.8 }],
      fahnen: [{ an: [o(fuesse[5])[0], o(fuesse[5])[1], 60], text: 'von oben drehen', chip: nr(fuesse[0]), dx: -90, dy: 70, ab: 2 }],
    },
    {
      titel: 'Schalungsplatten anstecken', dauer: 7, schnitt: [], kamera: ecke,
      text: `Zwei Schalungsplatten (${nr(schalung[0])}) kommen an die beiden offenen Seiten. Sie halten später den flüssigen Estrich aus der Dusche heraus. An den Wänden braucht ihr keine.`,
      bewegungen: schalung.map((b, i) => ({ b, start: 0.8 + i * 1.8, dauer: 1.3, von: /120$/.test(a.typ(b)) ? [420, 0, 60] : [0, 420, 60] })),
      fahnen: [{ an: [d.x1, dm[1], 110], text: 'Schalungsplatte', chip: nr(schalung[0]), dx: 60, dy: -90, ab: 2.2 }],
    },
    {
      titel: 'Stopfen aus dem Duschrohr ziehen', dauer: 6, schnitt: [], kamera: nah,
      text: 'Der Stopfen hat das Rohr bisher sauber gehalten. Zieht ihn heraus und wischt die Muffe innen aus. Der Gummiring bleibt drin.',
      ...(stopfen ? { bewegungen: [{ b: stopfen, start: 0, dauer: 0.05, von: [0, 0, 0], stationen: [{ start: 1.2, dauer: 1.2, lage: [-160, 0, 5] }, { start: 2.5, dauer: 1, lage: [-160, 120, 420] }] }], weg: [{ b: stopfen, start: 3.7 }] } : {}),
      fahnen: [{ an: muffe, text: 'offene Muffe DN 50', dx: 60, dy: -90, ab: 3.8 }],
    },
    {
      titel: 'Ablauf einsetzen', dauer: 9, schnitt: [], kamera: nah,
      text: `Den Ablauf (${nr(ablauf)}) von oben zwischen die zwei Halter setzen. Etwas Gleitmittel auf den Abgang, dann bis zum Anschlag in die Muffe schieben und am Halter festschrauben. Die Öffnung liegt genau in der Höhe des Rahmens.`,
      bewegungen: [{ b: ablauf, start: 0.6, dauer: 1.4, von: [-75, 0, 420], stationen: [{ start: 0.6, dauer: 1.6, lage: [-75, 0, 0] }, { start: 2.8, dauer: 1.4, lage: [0, 0, 0] }] }],
      fahnen: [{ an: [abZ[0], abZ[1], okRahmen], text: 'Duschablauf', chip: nr(ablauf), dx: -80, dy: -90, ab: 2 }, { an: muffe, text: 'bis zum Anschlag', dx: 70, dy: 70, ab: 4.4 }],
    },
    {
      titel: 'Dicht? Erst prüfen, dann weiter', dauer: 7, schnitt: [], kamera: ecke,
      text: 'Gießt einen Eimer Wasser in den Ablauf und schaut mit der Taschenlampe in das Loch. An der Muffe darf nichts tropfen. Der Fachbetrieb bestätigt die Dichtheit. Später kommt ihr an diese Stelle nicht mehr heran.',
      fahnen: [{ an: [abZ[0], abZ[1], okRahmen], text: 'Wasser hinein', dx: -60, dy: -90 }, { an: muffe, text: 'hier trocken', dx: 80, dy: 60, ab: 1.4 }],
    },
    {
      titel: 'Schlitz am Abflussrohr füllen', dauer: 8, schnitt: [], kamera: { pos: [21100, 6000, 1250], ziel: [21600, abZ[1], 60] },
      text: `Den Schlitz neben dem Rohr mit trockener Dämmschüttung (${nr(schuettung)}) füllen und mit einer Latte bündig abziehen. Nahe der Dusche schaut das Rohr wenige Millimeter heraus. Das ist richtig, dafür bekommt die Noppenplatte später eine Rille.`,
      bewegungen: [{ b: schuettung, start: 1, dauer: 2.8, von: [0, 0, -95] }],
      fahnen: [{ an: [21700, abZ[1], okDaemmung], text: 'Dämmschüttung', chip: nr(schuettung), dx: 80, dy: -80, ab: 3.2 }],
    },
    {
      titel: 'Kontrolle', dauer: 8, schnitt: [], kamera: raum,
      text: `Dämmung überall ${ueber(okDaemmung)} cm hoch und ohne offene Fugen. Rahmen ${ueber(okRahmen)} cm hoch und waagerecht. Ablauf dicht und mit einem Deckel verschlossen. Ab jetzt nur noch auf Brettern laufen, sonst drückt ihr Dellen in die Platten.`,
      fahnen: [{ an: [d.x1 + 400, d.y1 + 500, okDaemmung], text: `Dämmung ${ueber(okDaemmung)} cm`, dx: -70, dy: -80, ab: 0.8 }, { an: [d.x1, dm[1], okRahmen], text: `Rahmen ${ueber(okRahmen)} cm`, dx: -90, dy: 60, ab: 1.6 }],
    },
  ]
}

/* ── FB.02 ── */
function heizkreis(a) {
  const { o, boden: b0, ff, streifen, noppen, schutz, rohr, ecken, weg, L, an, P, zR, dusche: d, okDaemmung, okPlatte, y0 } = a, nr = (b) => b.buchstabe, ueber = (z) => cm(z - b0)
  const n = ecken.length, yv = ecken[0][1], yr = ecken[n - 1][1], xt = 22563, xv = 22242, oben = { pos: [20800, 5600, 4700], ziel: [21180, 5850, 0] }, raum = { pos: [18900, 7700, 3700], ziel: [21150, 5850, 40] }
  // Rohrstücke je Kapitel: durch die Wand und außen herum, hinein bis zur Mitte, zurück bis vor die Wand, Ende hochbinden
  const q = [an(7), an(12), an(n - 3), L], gang = [[8, 13], [9, 8], [10, 13], [11, 4]], vonL = [0, q[0], q[1], q[2]]
  const zug = { b: rohr, start: 0.4, dauer: 0.4, von: [0, 0, 0], kurve: { laenge: L, f: (s, w) => P(Math.min(s, L * (1 - w))), stationen: gang.map(([kapitel, dauer], i) => ({ kapitel, start: 0.8, dauer: dauer - 2.6, von: 1 - vonL[i] / L, bis: i === 3 ? 0 : 1 - q[i] / L })) } }
  const pfeil = (i, text, ab, dx = 0, dy = -70) => ({ an: P(i), text, ab, dx, dy })
  const mitteK = [(ecken[12][0] + ecken[13][0]) / 2, ecken[12][1], okPlatte + 22], rille = { x0: d.x1 + 10, x1: d.x1 + 330, y: a.duschrohr ? a.o(a.duschrohr)[1] : d.y0 + 250 }
  return [
    {
      titel: 'Hier geht es weiter', dauer: 8, schnitt: [], kamera: raum,
      text: 'Auf die Dämmung kommen Noppenplatten. Zwischen ihre Noppen drückt ihr das Heizrohr. Das Bad ist Heizkreis 3. Das Rohr kommt aus dem Technikraum durch die Wand, läuft durch das Bad und geht als ein Stück wieder zurück.',
      fahnen: [{ an: [xv, (yv + yr) / 2, zR], text: 'hier kommt das Heizrohr durch die Wand', dx: -40, dy: -130, ab: 1 }],
    },
    {
      titel: 'Zwei Löcher im Technikraum bohren', dauer: 11, schnitt: ['W18'], kamera: { pos: [23900, 6750, 800], ziel: [xt, (yv + yr) / 2, 150] }, bohren: [4, 6],
      text: `Im Technikraum messt ihr von der fertigen Querwand ${cm(yv - y0)} und ${cm(yr - y0)} cm nach rechts, ${ueber(zR)} cm über der Rohplatte. Dort liegt das obere der zwei Hölzer am Boden. Mit 28 mm waagerecht durch die ganze Wand bohren. Nicht in das untere Holz, nicht in einen Ständer.`,
      schnur: [strich([xt + 2, yv - 260, zR], [xt + 2, yr + 260, zR], 0.6, 3), strich([xt + 2, yv, zR - 60], [xt + 2, yv, zR + 60], 1.4, 3), strich([xt + 2, yr, zR - 60], [xt + 2, yr, zR + 60], 2, 3)],
      masse: [{ a: [xt + 4, yr + 200, b0], b: [xt + 4, yr + 200, zR], text: `${ueber(zR)} cm`, dx: 50, ab: 0.8 }, { a: [xt + 4, yv, zR + 110], b: [xt + 4, yr, zR + 110], text: `${cm(yr - yv)} cm`, dy: -24, ab: 2.4 }],
    },
    {
      titel: 'Vorwand unten ausschneiden', dauer: 7, schnitt: [], kamera: { pos: [21250, 6500, 700], ziel: [xv, (yv + yr) / 2, 140] },
      text: 'Im Bad endet der Gipskarton der Vorwand knapp über der Dämmung. Schneidet dort, wo die zwei Rohre kommen, unten ein Stück von 10 × 5 cm heraus.',
      schnur: [strich([xv - 14, yv - 25, 137], [xv - 14, yr + 25, 137], 1, 4), strich([xv - 14, yv - 25, 87], [xv - 14, yv - 25, 137], 1, 4), strich([xv - 14, yr + 25, 87], [xv - 14, yr + 25, 137], 1, 4)],
      fahnen: [{ an: [xv - 14, yr + 25, 130], text: 'hier ausschneiden', dx: -70, dy: -90, ab: 1.4 }],
    },
    {
      titel: 'Rille für das Duschrohr', dauer: 7, schnitt: [], kamera: { pos: [21450, 5900, 900], ziel: [rille.x0 + 150, rille.y, 70] },
      text: 'Direkt neben der Dusche schaut das Abflussrohr bis zu 6 mm aus der Dämmung. Schneidet in die Unterseite von Platte 1 eine Rille, 6 cm breit und 30 cm lang. Legt die Platte zur Probe auf: Sie darf nicht kippeln.',
      masse: [{ a: [rille.x0, rille.y + 45, okDaemmung + 4], b: [rille.x0 + 300, rille.y + 45, okDaemmung + 4], text: '30 cm', dy: 24, ab: 1 }],
      schnur: [-30, 30].map((v) => strich([rille.x0, rille.y + v, okDaemmung + 3], [rille.x0 + 300, rille.y + v, okDaemmung + 3], 0.8, 4)),
    },
    {
      titel: 'Randstreifen stellen', dauer: 11, schnitt: [], kamera: raum,
      text: `Der weiche Streifen (${nr(streifen[0])}) steht auf der Dämmung, an allen Wänden und außen um die Dusche. Der Estrich dehnt sich beim Heizen aus und braucht diesen Platz. Die Folie zeigt in den Raum. An der Tür bleibt offen, für die zwei Rohre sind Löcher drin.`,
      bewegungen: streifen.map((b, i) => ({ b, start: 0.6 + i * 1.2, dauer: 1, von: [0, 0, 260] })),
      fahnen: [{ an: [xv - 16, 6500, okDaemmung + 150], text: 'Randstreifen 15 cm hoch', chip: nr(streifen[0]), dx: 60, dy: -80, ab: 4.4 }],
    },
    {
      titel: 'Noppenplatten legen', dauer: 13, schnitt: [], kamera: oben,
      text: `Sieben Stücke (${nr(noppen[0])}), fertig zugeschnitten und nummeriert. Beginnt neben der Dusche und arbeitet zur Tür. Drückt die Ränder ineinander, bis die Noppenreihen ohne Sprung durchlaufen. Sonst passt das Rohr nicht hinein.`,
      bewegungen: noppen.map((b, i) => ({ b, start: 0.6 + i * 1.5, dauer: 1.3, von: [0, 0, 420] })),
      fahnen: noppen.map((b, i) => ({ an: mitte(a, b, okPlatte + 22), text: `Platte ${i + 1}`, dx: 0, dy: -4, ab: 1.6 + i * 1.5 })),
      schnur: fugen(a, noppen, okPlatte + 24, 1.8, 1.5),
    },
    {
      titel: 'Folie über den Rand legen', dauer: 6, schnitt: [], kamera: { pos: [21100, 5900, 950], ziel: [22000, 4900, 110] },
      text: 'Klappt die Folie am Randstreifen auf die Noppenplatten und klebt sie fest, auch in den Ecken. Läuft flüssiger Estrich dahinter, wird er zur Schallbrücke und der Boden kann reißen.',
      fahnen: [{ an: [xv - 16, 5100, okDaemmung + 150], text: 'Folie nach innen klappen', dx: -40, dy: -110, ab: 0.6 }],
    },
    {
      titel: 'Schutzrohre durch die Wand schieben', dauer: 8, schnitt: ['W18'], kamera: { pos: [24000, 6900, 850], ziel: [xt - 60, (yv + yr) / 2, 120] },
      text: `Zwei Schutzrohre (${nr(schutz[0])}), je 30 cm lang, in die Löcher schieben. Sie stehen auf beiden Seiten etwas heraus. So scheuert das Heizrohr nicht am Holz.`,
      bewegungen: schutz.map((b, i) => ({ b, start: 0.8 + i * 1.8, dauer: 1.5, von: [420, 0, 0] })),
      fahnen: [{ an: [xt, yr, zR], text: 'Schutzrohr', chip: nr(schutz[0]), dx: 70, dy: -80, ab: 4 }],
    },
    {
      titel: 'Rohr außen herum verlegen', dauer: gang[0][1], schnitt: [], kamera: oben,
      text: `Einer rollt im Technikraum ab und führt das Rohr (${nr(rohr)}) durch das linke Schutzrohr. Im Technikraum bleibt so viel stehen, dass das Ende ${cm(Math.round((ecken[0][2] - b0) / 100) * 100)} cm hoch reicht. Der andere drückt es mit dem Fuß zwischen die Noppen. Erst an der Vorwand entlang, dann vor der Dusche vorbei bis zur Türwand.`,
      bewegungen: [zug],
      fahnen: [{ an: [...ecken[2].slice(0, 2), okPlatte + 10], text: 'Bogen: Radius mindestens 8 cm', dx: 60, dy: 70, ab: 5 }],
    },
    {
      titel: 'Nach innen bis zur Mitte', dauer: gang[1][1], schnitt: [], kamera: oben,
      text: 'Jetzt mit 20 cm Abstand zur ersten Bahn nach innen. Die freie Gasse dazwischen braucht ihr gleich für den Rückweg. In der Mitte steht eine Noppe im Weg: mit dem Cuttermesser abschneiden.',
      fahnen: [{ an: mitteK, text: 'hier wenden', dx: -70, dy: -90, ab: 4.4 }],
    },
    {
      titel: 'Zwischen den Bahnen zurück', dauer: gang[2][1], schnitt: [], kamera: oben,
      text: 'Vom Wendepunkt läuft das Rohr in der freien Gasse zurück. So liegen immer ein warmes und ein kühleres Stück nebeneinander, und der Boden wird gleichmäßig warm. Am Ende geht es durch das zweite Schutzrohr.',
      fahnen: [{ an: [...ecken[n - 5].slice(0, 2), okPlatte + 10], text: 'nirgends kreuzen', dx: 60, dy: 80, ab: 7 }],
    },
    {
      titel: 'Rohrenden hochbinden', dauer: 9, schnitt: ['W18'], kamera: { pos: [24500, 7300, 1300], ziel: [22680, (yv + yr) / 2, 450] },
      text: 'Beide Enden im Technikraum hochbiegen, zukleben und anbinden. Schreibt sofort darauf: Kreis 3 Bad, Vorlauf und Rücklauf. Angeschlossen werden sie, wenn der Verteiler an der Wand hängt.',
      fahnen: [{ an: [ecken[0][0], yv, 700], text: 'Vorlauf 3', dx: -80, dy: -60, ab: 1 }, { an: [ecken[n - 1][0], yr, 820], text: 'Rücklauf 3', dx: 80, dy: -60, ab: 4 }],
    },
    {
      titel: 'Kontrolle', dauer: 9, schnitt: [], kamera: oben,
      text: `${Math.round(L / 1000)} m Rohr in einem Stück, kein Knick, keine Kreuzung, 10 cm Abstand zwischen den Bahnen. Fotografiert alles mit Maßband, bevor der Estrich kommt. Oben am Fenster bleibt Platz: Dort laufen später die Rohre für die zwei Schlafzimmer durch.`,
      fahnen: [{ an: [21100, 6900, okPlatte + 20], text: 'frei für Kreis 1 und 2', dx: 0, dy: -20, ab: 1 }],
    },
  ]
}

const DREHBUCH = { 'FB.01': daemmen, 'FB.02': heizkreis }

/** Rohrlöcher in der Wand gibt es auch für spätere Schritte, sobald FB im Export ist */
export function fussbodenRegie(step, exp, a0) {
  const f = DREHBUCH[step.id], a = f && fussboden(exp, a0)
  if (!a) return null
  const kapitel = f(a), frueher = exp.bauteile.filter((b) => /^(TW|AB|VO|DU|TE)$/.test(b.modul) || (b.modul === 'FB' && b.schritt < step.id))
  for (const q of kapitel) q.farbig = frueher
  const k = kapitel.find((q) => q.bohren), y = [a.ecken[0][1], a.ecken[a.ecken.length - 1][1]]
  return { kapitel, loecher: k ? y.flatMap((v, i) => [{ stab: a.schwelle }, { wand: 'W18' }].filter((q) => q.wand || q.stab).map((q) => ({ ...q, p: [22500, v, a.zR], d: 28, kapitel: k, ab: k.bohren[i] }))) : [] }
}
