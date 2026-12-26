/**
 * Drehbuch Wasseranschluss der Küchenspüle (Modul KW), Kapitelfelder wie in dachRegie.js.
 * Montageblech, zwei Wandwinkel und zwei Rohrringe an der offenen Außenwand. Alle Punkte in Revit-mm aus den Bauteilen.
 */
import { box } from './regieHilfe.js'
import { cm } from './stepPlan.js'
import { kreis, strich } from './trinkwasserRegie.js'

/** Alles, was Drehbuch und Zeichnung brauchen; a = abwasser(exp) (Rohplatte, Fußboden). null ohne KW-Teile im Export */
export function kueche(exp, a) {
  const teile = exp.bauteile.filter((b) => b.modul === 'KW' && b.familie && b.familie.orte)
  if (!a || !teile.length) return null
  const o = (b) => b.familie.orte[0].slice(1, 4), typ = (b) => b.familie.orte[0][0], art = (re) => teile.filter((b) => re.test(typ(b)))
  const blech = art(/^MBL/)[0], m = o(blech), L = blech.laenge, y0 = m[1] - L / 2, y1 = m[1] + L / 2 // rechts = Süden, weil man nach Osten schaut
  const strang = (y) => {
    const auf = (b) => Math.abs(o(b)[1] - y) < 5, winkel = art(/^FF-16-WW/).find(auf), rohr = art(/^ML-16-RING/).find(auf)
    const q = rohr.familie.orte[0], koerper = exp.familien[typ(rohr)].koerper, punkt = (p) => [0, 1, 2].map((i) => q[1 + i] + q[4 + i] * p[0] + q[7 + i] * p[1] + q[10 + i] * p[2])
    const lauf = koerper.flatMap((k) => k.rohr.map(punkt)), ende = lauf[lauf.length - 1], xs = lauf.map((p) => p[0]), ys = lauf.map((p) => p[1])
    return { y, winkel, rohr, iso: art(/^ISO-16/).find(auf), schrauben: art(/^SCH-BS/).filter(auf), stopfen: art(/^BST/).find(auf), kappe: art(/^FF-16-KAP/).find((b) => Math.hypot(...o(b).map((c, i) => c - ende[i])) < 5), ende,
      ring: [(Math.min(...xs) + Math.max(...koerper[1].rohr.map((p) => punkt(p)[0]))) / 2, (Math.min(...ys) + Math.max(...ys)) / 2, lauf[lauf.length - 1][2]] }
  }
  const [yk, yw] = art(/^FF-16-WW/).map((b) => o(b)[1]).sort((p, q) => p - q)
  const staender = exp.bauteile.filter((b) => b.modul === 'W4' && b.lage && /Ständer|ständer/.test(`${b.bauteilart} ${b.name}`)).map((b) => ({ b, ...box(b) }))
  const schrauben = art(/^SCH-WK/).sort((p, q) => o(p)[1] - o(q)[1] || o(q)[2] - o(p)[2])
  const hinter = (y) => staender.find((s) => s.lo[1] < y && s.hi[1] > y && s.lo[2] < m[2] && s.hi[2] > m[2])
  // Plattenstoß der OSB: gemeinsame Kante zweier Platten hinter dem Blech
  const kanten = exp.bauteile.filter((b) => b.modul === 'W4' && b.rolle === 'PI' && b.lage).flatMap((b) => { const q = box(b); return [q.lo[1], q.hi[1]] })
  const stoss = kanten.find((y, i) => y > y0 && y < y1 && kanten.some((k, j) => j !== i && Math.abs(k - y) < 1)), stutzen = exp.bauteile.find((b) => b.rolle === 'GLR' && b.familie)
  const abfluss = stutzen && stutzen.familie.orte.map((q) => q.slice(1, 4)).filter((p) => p[2] > a.boden + 50)[0]
  return { ...a, teile, o, typ, blech, schrauben, m, x: m[0], z: m[2], y0, y1, stoss, abfluss, kalt: strang(yk), warm: strang(yw), staender: [hinter(o(schrauben[0])[1]), hinter(o(schrauben[3])[1])], stich: yw - yk, schraubeAb: o(schrauben[0])[1] - y0 }
}

/* ── KW.01 ── */
function anschluss(a) {
  const { kalt: k, warm: w, o, x, z, m, y0, y1, boden, blech, schrauben, staender: st, stoss } = a, nr = (b) => b.buchstabe, S = ['W4', 'W2', 'W3'], xo = x - 3, ym = m[1]
  const wand = { pos: [x - 1900, ym - 250, 1450], ziel: [x, ym - 60, 640] }, nah = { pos: [x - 950, ym - 420, 1150], ziel: [x, ym - 40, z] }
  const hoehe = strich([xo, y0 - 250, z], [xo, y1 + 60, z]), linien = (ab) => st.flatMap((s, i) => [s.lo[1], s.hi[1]].map((y) => strich([xo, y, z - 260], [xo, y, z + 240], ab + i * 1.4, 3)))
  const dx = -520 // so weit vor der Wand werden Rohr und Wandwinkel zusammengesteckt
  const rohrTeile = (l) => [l.rohr, l.iso], F = [['kalt', 'blauen', 'rechts'], ['warm', 'roten', 'links']]
  const xr = o(k.winkel)[0], platteUnten = 87
  const weg = [[k, 0], [w, 1]].flatMap(([l, i]) => { const xT = 23220 + i * 140, yT = 7200, zb = boden + 20; return [strich([xr, l.y, z], [xr, l.y, zb], 0.8 + i * 0.4, 9), strich([xr, l.y, zb], [xT, l.y, zb], 1.4 + i * 0.4, 9), strich([xT, l.y, zb], [xT, yT, zb], 2.2 + i * 0.4, 9)] })
  return [
    {
      titel: 'Hier arbeitet ihr', dauer: 6.5, schnitt: S, kamera: { pos: [x - 3300, ym - 900, 2150], ziel: [x, ym - 250, 850] },
      text: 'Unter dem Küchenfenster kommt später die Spüle hin. Der Abfluss steht schon in der Bodenplatte. Jetzt kommen kaltes und warmes Wasser dazu, solange die Außenwand innen noch offen ist.',
      fahnen: [{ an: [x, ym - 330, z], text: 'hier kommt das Wasser an die Wand', dx: -90, dy: -120 }, ...(a.abfluss ? [{ an: a.abfluss, text: 'Abfluss für die Spüle', dx: -110, dy: 60, ab: 1.4 }] : [])],
    },
    {
      titel: 'Woher das Wasser kommt', dauer: 8.5, schnitt: S, kamera: { pos: [21600, 700, 8200], ziel: [24600, 4900, 0] },
      text: `Jedes Rohr ist ein Stück und reicht von der Spüle bis in den Technikraum. So gibt es im Fußboden keine Verbindung, die undicht werden kann. Verlegt wird es erst mit dem Fußboden, unter der Dämmung. Heute macht ihr nur das Ende an der Wand.`,
      schnur: weg,
      fahnen: [{ an: [x, ym - 150, 300], text: 'Spüle', dx: 70, dy: -70, ab: 0.4 }, { an: [23290, 7100, 60], text: 'Technikraum', dx: 40, dy: -100, ab: 2.8 }],
    },
    {
      titel: 'Zwei Ständer finden, Höhe anzeichnen', dauer: 10, schnitt: S, kamera: wand,
      text: `Unter dem Fenster läuft ein abgeklebter Plattenstoß senkrecht nach unten. Dahinter steht der erste Ständer. Der zweite steht ${cm((st[1].lo[1] + st[1].hi[1]) / 2 - stoss)} cm weiter links, dort seht ihr die nächste Nagelreihe. Dann ${a.ueber(z)} cm über der Rohplatte waagerecht anzeichnen.`,
      schnur: [...linien(0.8), { ...hoehe, ab: 4 }],
      masse: [{ a: [xo, y0 - 180, boden], b: [xo, y0 - 180, z], text: `${a.ueber(z)} cm`, dx: 50, ab: 4.4 }, { a: [xo, stoss, z + 290], b: [xo, (st[1].lo[1] + st[1].hi[1]) / 2, z + 290], text: `${cm((st[1].lo[1] + st[1].hi[1]) / 2 - stoss)} cm`, dy: -22, ab: 2.6 }],
      fahnen: [{ an: [xo, stoss, z - 330], text: 'abgeklebter Plattenstoß', dx: 110, dy: 60, ab: 0.8 }],
    },
    {
      titel: 'Montageblech in beide Ständer schrauben', dauer: 11, schnitt: S, kamera: nah,
      text: `Das Blech (${nr(blech)}) mittig auf den Strich halten. Die zwei rechten Löcher sitzen ${cm(o(schrauben[0])[1] - stoss)} cm links vom Plattenstoß. Vier Schrauben 5 × 50 (${nr(schrauben[0])}) durch die OSB in das Holz drehen. Nie nur in die OSB schrauben: Sie hält das Haus luftdicht.`,
      schnur: [...linien(0), hoehe],
      bewegungen: [{ b: blech, start: 0.6, dauer: 1.6, von: [-360, 0, 0] }, ...schrauben.map((b, i) => ({ b, start: 3.4 + i * 1.3, dauer: 1.1, von: [-110, 0, 0] }))],
      masse: [{ a: [xo - 4, stoss, z + 95], b: [xo - 4, o(schrauben[0])[1], z + 95], text: `${cm(o(schrauben[0])[1] - stoss)} cm`, dx: 50, dy: -22, ab: 2.4 }],
      fahnen: [{ an: [x - 3, ym + 60, z + 50], text: `Blech ${cm(blech.laenge)} × 12 cm`, chip: nr(blech), dx: -10, dy: -90, ab: 2 }],
    },
    {
      titel: 'Kalt und warm anzeichnen', dauer: 7, schnitt: S, kamera: nah,
      text: `Vom rechten Rand des Blechs messen: kalt bei ${cm(k.y - y0)} cm, warm bei ${cm(w.y - y0)} cm. Kalt sitzt rechts, warm links. Der Abstand von ${cm(a.stich)} cm ist üblich, so passen später die Eckventile nebeneinander.`,
      schnur: [k, w].map((l, i) => strich([xo - 3, l.y, z - 58], [xo - 3, l.y, z + 58], 0.6 + i * 1.8, 3)),
      masse: [{ a: [xo - 4, y0, z + 85], b: [xo - 4, k.y, z + 85], text: `kalt ${cm(k.y - y0)} cm`, dy: -22, ab: 1 }, { a: [xo - 4, y0, z - 85], b: [xo - 4, w.y, z - 85], text: `warm ${cm(w.y - y0)} cm`, dy: 24, ab: 2.8 }],
    },
    ...[k, w].flatMap((l, i) => {
      const kap = 5 + i * 2, [art, farbe, seite] = F[i]
      return [
        {
          titel: `Rohr und Wandwinkel zusammenstecken, ${art}`, dauer: 7.5, schnitt: S, kamera: { pos: [x - 2000, l.y - 750, 1500], ziel: [x - 640, l.y - 20, 330] },
          text: `Vom Rohr d 16 (${nr(l.rohr)}) ${Math.round(l.rohr.laenge / 1000)} m abschneiden und das Ende entgraten. Es steckt im ${farbe} Dämmschlauch (${nr(l.iso)}). Den Wandwinkel (${nr(l.winkel)}) bis zum Anschlag aufstecken. Den Rest als flachen Ring auf dem Boden lassen.`,
          bewegungen: [...rohrTeile(l).map((b) => ({ b, start: 0.5, dauer: 1.2, von: [dx - 200, 0, 0], stationen: [{ start: 0.5, dauer: 1.1, lage: [dx, 0, 0] }, { kapitel: kap + 1, start: 0.6, dauer: 1.8, lage: [0, 0, 0] }] })),
            { b: l.winkel, start: 2.6, dauer: 1.4, von: [dx, 0, 170], stationen: [{ start: 2.6, dauer: 1.4, lage: [dx, 0, 0] }, { kapitel: kap + 1, start: 0.6, dauer: 1.8, lage: [0, 0, 0] }] }],
          fahnen: [{ an: [xr + dx, l.y, z], text: `Wandwinkel ${art}`, chip: nr(l.winkel), dx: 80, dy: -80, ab: 4 }, { an: [l.ring[0] + dx, l.ring[1], l.ring[2]], text: `Ring, zusammen ${Math.round(l.rohr.laenge / 1000)} m Rohr`, chip: nr(l.rohr), dx: -60, dy: 90, ab: 1.8 }],
        },
        {
          titel: `Wandwinkel auf das Blech schrauben, ${art}`, dauer: 8, schnitt: S, kamera: { pos: [x - 760, l.y - 420, 1080], ziel: [x - 20, l.y, z - 50] },
          text: `Wandwinkel mit seiner Schalldämmunterlage ${seite} auf den Strich setzen, das Gewinde zeigt genau waagerecht in den Raum. Zwei Bohrschrauben 4,8 × 16 (${nr(l.schrauben[0])}) drehen sich selbst in das Blech.${i ? ` Beide Winkel sitzen gleich hoch.` : ' Sie sind kurz, damit sie hinten nicht aus der OSB kommen.'}`,
          bewegungen: l.schrauben.map((b, j) => ({ b, start: 3.2 + j * 1.5, dauer: 1.2, von: [-90, 0, 0] })),
          masse: i ? [{ a: [xr - 40, k.y, z + 60], b: [xr - 40, w.y, z + 60], text: `${cm(a.stich)} cm`, dy: -22, ab: 3 }] : [],
          fahnen: [{ an: [xr - 34, l.y, z], text: art, chip: nr(l.winkel), dx: i ? -90 : 80, dy: 40, ab: 2.6 }],
        },
      ]
    }),
    {
      titel: 'Das Rohr biegt unten in den Raum', dauer: 7, schnitt: S, kamera: { pos: [x - 1150, ym - 1050, 780], ziel: [x - 160, (k.y + w.y) / 2, 190] },
      text: 'Die Rohre laufen senkrecht nach unten und biegen über der Rohplatte in den Raum. Biegt sie von Hand in einem weiten Bogen, Radius mindestens 10 cm. Knickt ein Rohr, muss es komplett neu.',
      masse: [{ a: [xo, y1 + 40, boden], b: [xo, y1 + 40, z], text: `${a.ueber(z)} cm`, dx: -48, ab: 1 }],
      fahnen: [{ an: [xr - 45, w.y, boden + 45], text: 'weiter Bogen, kein Knick', dx: -40, dy: -110, ab: 1.4 }],
    },
    {
      titel: 'Baustopfen und Kappen', dauer: 9.5, schnitt: S, kamera: { pos: [x - 1700, ym - 700, 1350], ziel: [x - 380, ym - 100, 330] },
      text: `In jeden Wandwinkel einen Baustopfen (${nr(k.stopfen)}) drehen, auf jedes freie Rohrende eine Kappe (${nr(k.kappe)}) stecken. So kommt kein Schmutz hinein und die Leitung lässt sich prüfen. Die Stopfen ragen später durch den Gipskarton und zeigen, wo die Anschlüsse sind.`,
      bewegungen: [k, w].flatMap((l, i) => [{ b: l.stopfen, start: 0.6 + i * 1.4, dauer: 1.2, von: [-130, 0, 0] }, { b: l.kappe, start: 4 + i * 1.6, dauer: 1.2, von: [0, 0, 150] }]),
      fahnen: [{ an: [xr - 70, w.y, z], text: 'Baustopfen', chip: nr(k.stopfen), dx: -100, dy: -60, ab: 1.6 }, { an: k.ende, text: 'Kappe', chip: nr(k.kappe), dx: 40, dy: 90, ab: 5 }],
    },
    {
      titel: 'Jetzt kommt der Fachbetrieb', dauer: 7, schnitt: S, kamera: nah,
      text: 'Bis hier ist alles nur gesteckt. Pressen und auf Dichtheit prüfen darf an der Trinkwasserleitung nur ein eingetragener Betrieb. Bestellt ihn einmal für Dusche und Küche zusammen. Danach mit angelegtem Maßband fotografieren.',
      fahnen: [{ an: [xr, k.y, z - 45], text: 'hier wird gepresst', dx: 90, dy: 80 }],
    },
    {
      titel: 'Rohrringe sichern', dauer: 8, schnitt: S, kamera: { pos: [x - 1900, ym - 260, 2300], ziel: [x - 560, ym - 110, 20] },
      text: 'Jeden Ring zusammenbinden, mit „k“ und „w“ beschriften und mit einem Stück Karton abdecken. Nicht darauftreten und nichts kürzen: Die Länge braucht ihr bis in den Technikraum. Beim Gipskarton nur zur Seite schieben.',
      fahnen: [{ an: k.ring, text: 'k = kalt', dx: 90, dy: 50 }, { an: w.ring, text: 'w = warm', dx: -90, dy: 50, ab: 0.8 }],
    },
    {
      titel: 'Kontrolle vor dem Schließen', dauer: 8, schnitt: S, kamera: wand,
      text: `Beide Gewinde ${a.ueber(z)} cm über der Rohplatte und genau ${cm(a.stich)} cm auseinander, kalt rechts. Prüfprotokoll da, Fotos gemacht. Der Gipskarton bekommt später zwei Löcher mit 35 mm für die Stopfen. Er endet ${cm(platteUnten - boden)} cm über der Rohplatte, darunter kommen die Rohre heraus.`,
      schnur: [k, w].flatMap((l) => kreis([xr - 36, l.y, z], [0, 1, 0], [0, 0, 1], 35, 1.4)),
      masse: [{ a: [xo - 40, y0 - 150, boden], b: [xo - 40, y0 - 150, platteUnten], text: `${cm(platteUnten - boden)} cm`, dx: 50, ab: 4 }],
      fahnen: [{ an: [xr - 70, k.y, z], text: 'kalt', dx: 70, dy: -70 }, { an: [xr - 70, w.y, z], text: 'warm', dx: -70, dy: -70 }],
    },
  ]
}

export function kuecheRegie(step, exp, a0) {
  const a = step.id === 'KW.01' && kueche(exp, a0)
  if (!a) return null
  const kapitel = anschluss(a), frueher = exp.bauteile.filter((b) => /^(TW|AB)$/.test(b.modul))
  for (const q of kapitel) q.farbig = frueher
  return { kapitel, loecher: [] }
}
