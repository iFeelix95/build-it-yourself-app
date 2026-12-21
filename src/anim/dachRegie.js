/**
 * Drehbuch der Haus-Schritte (Decke, Dach): was die Animation in welcher Reihenfolge zeigt.
 * Regeln in docs/darstellung.md: jeder Schritt läuft in festen Kapiteln
 *   Überblick → Vorbereiten → erstes Teil langsam mit Nahaufnahme → der Rest → Kontrolle,
 * die Kamera wechselt nur zwischen Kapiteln, jeder Verbinder wird einmal groß gezeigt, bevor er in Serie geht.
 *
 * Reine Daten ohne Three.js (Test: scripts/test-dach-regie.mjs). Alle Punkte in Revit-mm.
 * regie(step, teile, haus) → null (altes Verhalten) oder { kapitel: [...] }, Kapitel:
 *   titel, text, dauer (s), kamera {pos, ziel}, ohne (Gerüstseiten ausblenden), fahnen, masse, risse, schnur, seile, personen,
 *   bewegungen: [{ b, teil?, start, dauer, von?, lager?, hub? }]
 *     teil   'blech' | Nagelnummer | [Nagelnummern]: nur ein Stück des Bauteils (Nahaufnahme), sonst das ganze Bauteil
 *     von    Versatz, aus dem das Teil kommt; lager = Versatz, an dem es vorher sichtbar liegt; kran = {start, dauer, hoehe}
 */
import { cm } from './stepPlan.js'

/** Maß in cm mit zwei Stellen, wo es darauf ankommt (31,25 statt 31,3) */
const cm2 = (mm) => (Math.round(mm * 10) / 100).toLocaleString('de-DE', { maximumFractionDigits: 2 })

const box = (b) => {
  const { ursprung: o, x, y, z } = b.lage
  const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]
  for (const p of [0, b.laenge]) for (const q of [0, b.b]) for (const r of [0, b.h]) {
    for (let i = 0; i < 3; i++) {
      const v = o[i] + x[i] * p + y[i] * q + z[i] * r
      lo[i] = Math.min(lo[i], v); hi[i] = Math.max(hi[i], v)
    }
  }
  return { lo, hi, x: (lo[0] + hi[0]) / 2 }
}

/** Seite eines Gerüstteils aus seiner Lage */
export function geruestSeite(b, haus) {
  const pts = [...(b.teile.zyl || []).flatMap((z) => [z.slice(0, 3), z.slice(3, 6)])]
  const m = [0, 1].map((i) => (Math.min(...pts.map((p) => p[i])) + Math.max(...pts.map((p) => p[i]))) / 2)
  if (m[0] < haus.x0) return 'West'
  if (m[0] > haus.x1) return 'Ost'
  return m[1] < haus.y0 ? 'Süd' : 'Nord'
}

/** Standplätze auf dem Gerüst (Füße), aus den Belägen im Modell */
function belag(teile, seite, haus) {
  const q = teile.filter((b) => b.rolle === 'GRF' && geruestSeite(b, haus) === seite).flatMap((b) => b.teile.quader || [])
  const top = Math.min(...q.filter((k) => Math.abs(k[14] - 50) < 1 || Math.abs(k[13] - 50) < 1 || Math.abs(k[12] - 50) < 1).map((k) => k[2] + 50).filter((z) => z > 500))
  return Number.isFinite(top) ? top : 1750
}

function geruest(step, teile, h) {
  const seite = (s) => teile.filter((b) => geruestSeite(b, h) === s)
  const z = belag(teile, 'Süd', h), boden = -250, mx = (h.x0 + h.x1) / 2, my = (h.y0 + h.y1) / 2
  const weit = { pos: [h.x0 - 7200, h.y0 - 10500, 7000], ziel: [mx - 600, my, 1500] }
  const folge = (list, t0, takt) => list.map((b, i) => ({ b, start: t0 + i * takt, dauer: 0.8, von: [0, 0, 350] }))
  const feld = (s) => seite(s).filter((b) => b.rolle === 'GRF')
  const netz = teile.filter((b) => b.rolle === 'GRN'), leiter = teile.filter((b) => b.rolle === 'GRL')
  return { kapitel: [
    {
      titel: 'Überblick', dauer: 4, kamera: weit,
      text: 'Alle Wände stehen. Für Decke und Dach braucht ihr jetzt ringsum einen sicheren Arbeitsplatz.',
      fahnen: [
        { an: [mx, h.y0, h.z1], text: 'Traufe Süd', dx: 0, dy: 90 }, { an: [h.x0, my, h.z1], text: 'Giebel West', dx: -70, dy: -50 },
      ],
    },
    {
      titel: 'Aufbau durch den Gerüstbauer', dauer: 8, kamera: weit,
      text: 'Der Gerüstbauer stellt das Gerüst (DG) rund um das Haus. An den Giebeln kommt eine zweite Lage dazu.',
      bewegungen: [...folge(feld('Süd'), 0.2, 0.45), ...folge(feld('Ost'), 2.0, 0.45), ...folge(feld('Nord'), 3.8, 0.45), ...folge(feld('West'), 5.4, 0.45),
        ...leiter.map((b) => ({ b, start: 7, dauer: 0.7, von: [0, 0, 400] }))],
    },
    {
      titel: 'Dachfang an beiden Traufen', dauer: 6, kamera: weit,
      text: 'An Süd- und Nordseite kommt außen die 2 m hohe Schutzwand (DH) dazu. Sie fängt euch auf, falls ihr vom Dach rutscht.',
      bewegungen: folge(netz, 0.4, 1.6),
      fahnen: [{ an: [mx, -1470 + h.y0, z + 1900], text: 'Schutzwand', chip: 'DH', dx: -40, dy: -70, ab: 1.4 }],
    },
    {
      titel: 'Diese Maße prüfen', dauer: 8, ohne: ['West'],
      kamera: { pos: [h.x0 - 4300, h.y0 - 1150, 2500], ziel: [h.x0 + 1500, h.y0 - 560, 1150] },
      text: 'Nach dem Aufbau messt ihr nach: Arbeitsboden 1 m unter der Wandoberkante, höchstens 30 cm Spalt zur fertigen Fassade.',
      masse: [
        { a: [h.x0, h.y0 - 20, z], b: [h.x0, h.y0 - 20, h.z1], text: `${cm(h.z1 - z)} cm`, dx: 42 },
        { a: [h.x0 - 265, h.y0 - 760, boden], b: [h.x0 - 265, h.y0 - 760, z], text: `${cm(z - boden)} cm`, dx: 46 },
      ],
      fahnen: [
        { an: [h.x0 + 250, h.y0 - 270, z], text: 'Spalt zur fertigen Fassade: höchstens 30 cm', dx: 60, dy: 95 },
        { an: [h.x0 + 1000, h.y0 - 1470, z + 1300], text: 'Schutzwand 2 m hoch', chip: 'DH', dx: 110, dy: -80 },
      ],
    },
    {
      titel: 'Aufstieg', dauer: 6,
      kamera: { pos: [h.x0 - 8600, h.y0 + 200, 2900], ziel: [h.x0 - 700, h.y0 + 3500, 1900] },
      text: 'Nach oben geht es nur über die Leiter (DI). Vor dem ersten Betreten hängt hier das Prüfprotokoll des Gerüstbauers.',
      fahnen: [
        { an: [h.x0 - 850, h.y0 + 2700, 900], text: 'Leitergang mit Prüfprotokoll', chip: 'DI', dx: -120, dy: 30 },
        { an: [h.x0 - 1107, h.y0 + 4600, z + 1000], text: 'Geländer 1 m', dx: 120, dy: -30 },
        { an: [h.x0 - 1107, h.y0 + 4600, z + 80], text: 'Bordbrett', dx: 130, dy: 40 },
      ],
      personen: [{ nr: 1, pos: [h.x0 - 1900, h.y0 + 3300, boden], blick: [h.x0, h.y0 + 2900] }],
    },
    {
      titel: 'Eure Arbeitsplätze', dauer: 6, kamera: weit,
      text: 'Ab jetzt arbeitet ihr von hier: unten an den Traufen für Balken und Dachrand, oben an den Giebeln für Giebel und Ortgang.',
      personen: [{ nr: 1, pos: [h.x0 + 2600, h.y0 - 760, z], blick: [h.x0 + 2600, h.y0] }, { nr: 2, pos: [h.x0 - 760, my - 900, z + 2000], blick: [h.x0, my - 900] }],
      fahnen: [
        { an: [h.x0 + 2600, h.y0 - 760, z + 1850], text: 'Traufe: Balken, Sparrenfuß, Rinne', dx: 150, dy: -60 },
        { an: [h.x0 - 760, my - 900, z + 3850], text: 'Giebel, obere Lage: Giebelwand, Ortgang', dx: 60, dy: -60 },
      ],
    },
  ] }
}

function deckenbalken(step, teile, h, alle) {
  const db = teile.filter((b) => b.rolle === 'DB').map((b) => ({ b, ...box(b) })).sort((a, c) => a.x - c.x)
  const wv = teile.filter((b) => b.rolle === 'WV')
  const winkel = (i, sued) => wv.find((w) => Math.abs(w.familie.ursprung[0] - db[i].x) < 60 && (w.familie.ursprung[1] < (h.y0 + h.y1) / 2) === sued)
  if (db.length < 7 || !wv.every((w) => w.familie)) return null
  const ger = alle.filter((b) => b.rolle === 'GRF')
  const z = ger.length ? belag(ger, 'Süd', h) : null
  const n = db.length, je = Math.ceil(n / 3), ok = h.z1, a1 = db[0].x, xw = (i) => db[i].x - h.x0
  // Paket: Balken dicht an dicht, der letzte liegt schon fast auf seiner Achse → keiner muss über einen anderen
  const lager = db.map((d, i) => { const e = Math.min(n, (Math.floor(i / je) + 1) * je) - 1; return db[e].x - (e - i) * 85 - d.x })
  const wand = { pos: [h.x0 + 2100, h.y0 - 3300, ok + 2300], ziel: [h.x0 + 1500, h.y0 + 700, ok - 150] }
  const weit = { pos: [h.x0 - 2600, h.y0 - 7600, 8600], ziel: [h.x0 + 4700, h.y0 + 3000, 2300] }
  const w0 = winkel(0, true), wn = w0.familie, nah = { pos: [a1 + 620, h.y0 - 330, ok + 430], ziel: [a1 + 70, h.y0 + 90, ok + 45] }, naeher = { pos: [a1 + 400, h.y0 - 90, ok + 300], ziel: [a1 + 85, h.y0 + 85, ok + 38] }
  const naegel = w0.teile.zyl.map((q, i) => ({ i, wand: Math.abs(q[5] - q[2]) > Math.abs(q[3] - q[0]) }))
  const reihe = [...naegel.filter((q) => q.wand), ...naegel.filter((q) => !q.wand)]
  const L = n - 1, wl = winkel(L, true).familie
  const zwei = z == null ? undefined : (x) => [{ nr: 1, pos: [x + 480, h.y0 - 700, z], blick: [x, h.y0] }, { nr: 2, pos: [x + 480, h.y1 + 700, z], blick: [x, h.y1] }]
  const risse = db.map((d, i) => ({ x: d.x, ab: 0.4 + i * 0.22 }))
  const rest = []
  const takt = 0.95
  for (let i = 1; i < n; i++) {
    const s = 0.3 + (i - 1) * takt
    rest.push({ b: db[i].b, start: s, dauer: 0.75, lager: [lager[i], 0, 0], hub: 40 })
    for (const sued of [true, false]) rest.push({ b: winkel(i, sued), start: s + 0.7, dauer: 0.4, von: [0, 0, 160] })
  }
  const kran = (i) => ({ kapitel: 2, start: 0.3 + Math.floor(i / je) * 1.7, dauer: 1.6, hoehe: 3200 })
  for (const r of rest) if (r.lager) r.kran = kran(db.findIndex((d) => d.b === r.b))
  return { kapitel: [
    {
      titel: 'Überblick', dauer: 4, kamera: weit,
      text: `${n} Deckenbalken (AR) kommen quer übers Haus. Jeder liegt auf der Südwand und auf der Nordwand auf. Ihr beginnt am Giebel West.`,
      fahnen: [
        { an: [h.x0 + 5600, h.y0, ok], text: 'Südwand trägt', dx: 30, dy: 80 }, { an: [h.x0 + 5600, h.y1, ok], text: 'Nordwand trägt', dx: 40, dy: -60 },
        { an: [h.x0 + 80, h.y0 + 2600, ok + 280], text: 'Start: Giebel West', dx: -60, dy: -80 },
      ],
      personen: zwei && zwei(a1),
    },
    {
      titel: 'Achsen anreißen', dauer: 7, kamera: wand, ohne: ['Süd'],
      text: `Balkenmitten oben auf beiden Wänden anzeichnen: erst ${cm2(xw(0))} cm ab der Giebel-Außenkante, dann immer 62,5 cm weiter.`,
      risse, masse: [
        { a: [h.x0, h.y0 - 60, ok], b: [a1, h.y0 - 60, ok], text: `${cm2(xw(0))} cm`, dy: 20, ab: 0.8 },
        ...[1, 2, 3, 4].map((i) => ({ a: [db[i - 1].x, h.y0 - 60, ok], b: [db[i].x, h.y0 - 60, ok], text: `${cm(db[i].x - db[i - 1].x)} cm`, dy: 20, ab: 0.8 + i * 0.7 })),
      ],
      fahnen: [{ an: [h.x0, h.y0, ok], text: 'Hier anlegen: Außenkante Giebel', dx: -30, dy: -80 }],
    },
    {
      titel: 'Ladekran legt 3 Pakete auf', dauer: 6.5, kamera: weit, risse: 'alle',
      text: `Der Holzlieferant legt die Balken mit dem Ladekran auf die Wände: 3 Pakete zu ${je} Stück. Niemand steht unter der Last.`,
      seile: [0, 1, 2].map((p) => ({ x: db[Math.min(n, (p + 1) * je) - 1].x - ((je - 1) * 85) / 2, z: ok + 280, y: (h.y0 + h.y1) / 2, start: 0.3 + p * 1.7, dauer: 1.6, hoehe: 3200 })),
      fahnen: [0, 1, 2].map((p) => ({ an: [db[Math.min(n, (p + 1) * je) - 1].x - 200, h.y0 + 700, ok + 290], text: `Paket ${p + 1}: Balken ${p * je + 1}–${Math.min(n, (p + 1) * je)}`, dx: 20, dy: -90, ab: 1.9 + p * 1.7 })),
    },
    {
      titel: 'Ersten Balken auf die Achse schieben', dauer: 6, risse: 'alle', ohne: ['Süd'],
      kamera: { pos: [h.x0 + 3300, h.y0 - 2900, ok + 1900], ziel: [h.x0 + 1500, h.y0 + 900, ok] },
      text: 'Zu zweit, je eine Person pro Ende: Balken vom Paket auf den ersten Riss schieben, hochkant, Ende bündig mit der Wandaußenkante.',
      bewegungen: [{ b: db[0].b, start: 0.8, dauer: 3, lager: [lager[0], 0, 0], hub: 40, kran: kran(0) }],
      fahnen: [
        { an: [a1, h.y0, ok + 140], text: 'Ende bündig mit der Wand', chip: 'AR', dx: -90, dy: 90, ab: 3.8 },
        { an: [a1, h.y0 + 60, ok], text: 'Mitte auf dem Riss', dx: 120, dy: 90, ab: 3.8 },
      ],
      personen: zwei && [zwei(a1)[1]],
    },
    {
      titel: 'Winkel ansetzen', dauer: 6, kamera: nah, risse: 'alle', ohne: ['Süd'],
      text: 'Winkelverbinder (BG) in die Ecke zwischen Balken und Wand stellen, mittig auf der Wand. Er muss an beiden Seiten satt anliegen.',
      bewegungen: [{ b: w0, teil: 'blech', start: 0.5, dauer: 1.6, von: [190, 0, 130] }],
      masse: [{ a: [wn.ursprung[0] + 100, h.y0, ok + 2], b: [wn.ursprung[0] + 100, wn.ursprung[1] - 45, ok + 2], text: `${cm2(wn.ursprung[1] - 45 - h.y0)} cm`, dx: 34, dy: 14, ab: 2.3 }],
      fahnen: [
        { an: [wn.ursprung[0] + 3, wn.ursprung[1], ok + 78], text: 'Winkelverbinder 105 × 105 × 90', chip: 'BG', dx: 170, dy: -60, ab: 2.1 },
        { an: [a1 - 10, h.y0 + 20, ok + 190], text: 'Deckenbalken', chip: 'AR', dx: -110, dy: -40 },
        { an: [a1 + 230, h.y0 + 110, ok], text: 'Wandoberkante (Rähm)', dx: 110, dy: 70 },
      ],
    },
    {
      titel: 'In jedes kleine Loch ein Kammnagel', dauer: 10.5, kamera: naeher, risse: 'alle', ohne: ['Süd'],
      text: 'Kammnägel 4 × 40 einschlagen, bis der Kopf am Blech anliegt: zuerst 11 Stück nach unten in die Wand, dann 8 Stück seitlich in den Balken.',
      bewegungen: reihe.map((q, k) => ({ b: w0, teil: q.i, start: 0.5 + k * 0.45, dauer: 0.4 })),
      fahnen: [
        { an: [wn.ursprung[0] + 93, wn.ursprung[1] - 25, ok + 3], text: 'zuerst: 11 Nägel in die Wand', dx: 150, dy: 60, ab: 0.4 },
        { an: [wn.ursprung[0] + 3, wn.ursprung[1], ok + 67.5], text: 'dann: 8 Nägel in den Balken', dx: 150, dy: -90, ab: 5.4 },
        { an: [wn.ursprung[0] + 83, wn.ursprung[1], ok + 3], text: 'große Löcher bleiben frei', dx: 90, dy: 130, ab: 9.2 },
      ],
    },
    {
      titel: `Balken 2 bis ${n}`, dauer: 0.3 + (n - 1) * takt + 1.2, kamera: weit, risse: 'alle',
      text: `Am Nordende genauso. Dann Balken für Balken nach Osten: vom Paket schieben, ausrichten, an beiden Enden je ein Winkel (BG).`,
      bewegungen: [{ b: winkel(0, false), start: 0.1, dauer: 0.4, von: [0, 0, 160] }, ...rest],
      fahnen: [{ an: [a1, h.y0, ok + 280], text: '1', dx: 0, dy: -34 }, ...rest.filter((r) => r.lager).map((r) => { const i = db.findIndex((d) => d.b === r.b); return { an: [db[i].x, h.y0, ok + 280], text: String(i + 1), dx: 0, dy: -34, ab: r.start + 0.7 } })],
    },
    {
      titel: 'Achtung beim letzten Balken', dauer: 5, ohne: ['Süd', 'Ost'], risse: 'alle',
      kamera: { pos: [db[L].x - 800, h.y0 - 620, ok + 620], ziel: [db[L].x - 10, h.y0 + 110, ok + 90] },
      text: 'Neben dem Randbalken ist kein Platz zum Hämmern. Darum sitzt der Winkel (BG) am letzten Balken auf der Westseite.',
      fahnen: [
        { an: [wl.ursprung[0] - 4, wl.ursprung[1], ok + 70], text: 'Winkel hier: Westseite', chip: 'BG', dx: -130, dy: -70 },
        { an: [db[L].x + 95, h.y0, ok + 200], text: 'nur 11 cm Platz', dx: 60, dy: -110 },
      ],
    },
    {
      titel: 'Kontrolle', dauer: 6, kamera: { pos: [h.x0 + 1700, h.y0 - 3600, ok + 3000], ziel: [h.x0 + 1900, h.y0 + 900, ok] }, ohne: ['Süd'],
      text: `Nachmessen: Balkenmitte zu Balkenmitte überall 62,5 cm. ${n} Balken (AR) und ${wv.length} Winkel (BG) sind fest. Erst jetzt kommen die Platten darauf.`,
      masse: [1, 2, 3, 4, 5].map((i) => ({ a: [db[i - 1].x, h.y0, ok + 285], b: [db[i].x, h.y0, ok + 285], text: `${cm(db[i].x - db[i - 1].x)} cm`, dy: -18 })),
    },
  ] }
}

function deckenplatten(step, teile, h, alle) {
  const pl = teile.filter((b) => b.rolle === 'DBL').map((b) => {
    const ys = b.profil.punkte.map((p) => p[0]), zs = b.profil.punkte.map((p) => p[1])
    return { b, x0: b.profil.von, x1: b.profil.bis, y0: Math.min(...ys), y1: Math.min(...ys) + b.h, z: Math.max(...zs) }
  }).sort((a, c) => a.y0 - c.y0 || a.x0 - c.x0)
  const nagel = (p) => teile.find((b) => b.rolle === 'DBN' && b.teile.zyl.every((q) => q[0] > p.x0 && q[0] < p.x1 && q[1] > p.y0 && q[1] < p.y1))
  const reihen = []
  for (const p of pl) { const r = reihen[reihen.length - 1]; if (r && Math.abs(r[0].y0 - p.y0) < 5) r.push(p); else reihen.push([p]) }
  if (reihen.length < 3 || pl.some((p) => !nagel(p))) return null
  const ger = alle.filter((b) => b.rolle === 'GRF'), zg = ger.length ? belag(ger, 'Süd', h) : null
  const ok = pl[0].z, r1 = reihen[0], r2 = reihen[1], p1 = r1[0], p2 = r1[1], q1 = r2[0], n = pl.length, letzte = reihen[reihen.length - 1]
  const db = alle.filter((b) => b.rolle === 'DB').map((b) => box(b).x).sort((a, c) => a - c)
  const weit = { pos: [h.x0 - 2400, h.y0 - 7200, 9200], ziel: [h.x0 + 4900, h.y0 + 3000, 2500] }
  const reicht = [0, -900, 500] // vom Gerüst Süd angereicht
  const n1 = nagel(p1), b1 = n1.teile.zyl.map((q, i) => ({ i, x: q[0], y: q[1] })).sort((a, c) => a.x - c.x || a.y - c.y)
  const erste = b1.filter((q) => Math.abs(q.x - b1[0].x) < 5)
  const nah = { pos: [erste[1].x + 400, erste[0].y - 260, ok + 420], ziel: [erste[1].x + 10, erste[1].y + 60, ok - 25] }
  const uebrig = b1.filter((q) => !erste.includes(q)).map((q) => q.i)
  const nr = (p) => ({ an: [(p.x0 + p.x1) / 2, (p.y0 + p.y1) / 2, ok], text: String(pl.indexOf(p) + 1), dx: 0, dy: 0 })
  const rest1 = [], rest = [], takt = 0.42
  r1.slice(2).forEach((p, k) => rest1.push({ b: p.b, start: 0.3 + k * 1.1, dauer: 0.7, von: reicht }, { b: nagel(p), start: 1.05 + k * 1.1, dauer: 0.35 }))
  const folge = pl.filter((p) => !r1.includes(p) && p !== q1)
  folge.forEach((p, k) => rest.push({ b: p.b, start: 0.4 + k * takt, dauer: 0.5, von: [0, 420, 160] }, { b: nagel(p), start: 0.9 + k * takt, dauer: 0.3 }))
  const stoss = p1.x1
  return { kapitel: [
    {
      titel: 'Überblick', dauer: 5, kamera: weit,
      text: `${n} OSB-Platten (BC) in ${reihen.length} Reihen. Ihr beginnt in der Ecke Südwest und arbeitet euch Reihe für Reihe nach Norden.`,
      fahnen: [
        { an: [p1.x0, p1.y0, ok], text: 'Start: Ecke Südwest', dx: -40, dy: 110 }, { an: [h.x0 + 4700, h.y0 + 500, ok], text: 'Reihe 1', dx: 0, dy: 70 },
        { an: [h.x0 + 4700, letzte[0].y0 + 200, ok], text: `Reihe ${reihen.length} zum Schluss`, dx: 30, dy: -70 },
      ],
    },
    {
      titel: 'Startlinie schnüren', dauer: 6, kamera: { pos: [h.x0 + 2300, h.y0 - 2500, ok + 1900], ziel: [h.x0 + 1500, h.y0 + 500, ok - 100] }, ohne: ['Süd'],
      text: `Mit der Schlagschnur eine Linie über alle Balken ziehen, ${cm(p1.y0 - h.y0)} cm ab Außenkante Südwand. Der Streifen davor bleibt frei: Dort stehen später die Sparren.`,
      schnur: { a: [p1.x0 + 100, p1.y0, p1.z - 21], b: [r1[r1.length - 1].x1, p1.y0, p1.z - 21], ab: 0.8 },
      masse: [{ a: [db[1], h.y0, ok - 20], b: [db[1], p1.y0, ok - 20], text: `${cm(p1.y0 - h.y0)} cm`, dx: 44, ab: 1.4 }],
      fahnen: [{ an: [db[2] + 300, p1.y0, ok - 21], text: 'Startlinie Reihe 1', dx: 90, dy: -80, ab: 1.4 }],
    },
    {
      titel: 'Erste Platte anlegen', dauer: 6, kamera: { pos: [h.x0 + 3300, h.y0 - 2600, ok + 2100], ziel: [h.x0 + 1400, h.y0 + 500, ok - 100] }, ohne: ['Süd'],
      text: 'Platte quer über die Balken an die Startlinie legen. Die Feder zeigt nach Norden zur Hausmitte. Das kurze Ende liegt genau auf der Balkenmitte.',
      bewegungen: [{ b: p1.b, start: 0.6, dauer: 1.8, von: reicht }],
      fahnen: [
        { an: [p1.x0 + 1200, p1.y1, ok - 11], text: 'Feder zeigt zur Hausmitte', dx: 60, dy: -90, ab: 2.5 },
        { an: [stoss, p1.y0, ok - 11], text: 'Stoß auf Balkenmitte', dx: 60, dy: 80, ab: 2.5 },
        { an: [p1.x0 + 600, p1.y0 + 330, ok], text: `Platte 1: ${cm(p1.x1 - p1.x0)} cm lang`, chip: 'BC', dx: -20, dy: 0, ab: 2.5 },
      ],
    },
    {
      titel: 'Nageln: auf jedem Balken alle 15 cm', dauer: 8, kamera: nah, ohne: ['Süd'],
      schnur: { a: [erste[0].x, p1.y0, ok + 1], b: [erste[0].x, p1.y1, ok + 1], ab: 0.1 },
      text: `Balkenmitte mit der Schlagschnur auf die Platte übertragen. Darauf alle 15 cm ein Rillennagel 2,8 × 60 (AP), ${cm(erste[0].y - p1.y0)} cm vom Rand, bündig mit dem Druckluftnagler.`,
      bewegungen: [...erste.map((q, k) => ({ b: n1, teil: q.i, start: 0.5 + k * 0.8, dauer: 0.6 })), { b: n1, teil: uebrig, start: 5.4, dauer: 0.6 }],
      masse: [
        { a: [erste[0].x - 70, erste[1].y, ok + 3], b: [erste[0].x - 70, erste[2].y, ok + 3], text: `${cm(erste[2].y - erste[1].y)} cm`, dx: -40, ab: 3 },
        { a: [erste[0].x - 70, p1.y0, ok + 3], b: [erste[0].x - 70, erste[0].y, ok + 3], text: `${cm(erste[0].y - p1.y0)} cm`, dx: -36, dy: 10, ab: 1.2 },
      ],
      fahnen: [{ an: [erste[erste.length - 1].x, erste[erste.length - 1].y, ok + 2], text: 'Rillennagel 2,8 × 60', chip: 'AP', dx: -60, dy: -80, ab: 4.2 }],
    },
    {
      titel: 'Stoß auf der Balkenmitte', dauer: 6.5, kamera: { pos: [stoss + 330, p1.y0 - 430, ok + 380], ziel: [stoss + 5, p1.y0 + 150, ok - 40] }, ohne: ['Süd'],
      text: 'Die nächste Platte stumpf anlegen, beide Enden teilen sich den Balken. Links und rechts der Fuge je eine Nagelreihe, 2 cm vom Rand.',
      bewegungen: [{ b: p2.b, start: 0.5, dauer: 1.4, von: [500, 0, 220] }, { b: nagel(p2), start: 2.6, dauer: 0.8 }],
      masse: [{ a: [stoss, p1.y0 + 40, ok + 4], b: [stoss + 20, p1.y0 + 40, ok + 4], text: '2 cm', dx: 46, dy: 6, ab: 3.6 }],
      fahnen: [{ an: [stoss, p1.y0 + 420, ok], text: 'Fuge = Balkenmitte', dx: 60, dy: -110, ab: 2 }],
    },
    {
      titel: 'Reihe 1 fertig legen', dauer: 0.3 + (r1.length - 2) * 1.1 + 1.6, kamera: weit,
      text: 'Weiter nach Osten bis zum Giebel. Danach könnt ihr auf Reihe 1 stehen und seid nicht mehr auf das Gerüst angewiesen.',
      bewegungen: rest1, fahnen: r1.map((p, k) => ({ ...nr(p), ab: k < 2 ? 0 : 1 + (k - 2) * 1.1 })),
      personen: zg == null ? undefined : [{ nr: 1, pos: [r1[3].x0 + 900, h.y0 - 700, zg], blick: [r1[3].x0 + 900, h.y0] }],
    },
    {
      titel: 'Nut auf Feder treiben', dauer: 7, kamera: { pos: [q1.x0 - 200, q1.y0 - 55, ok + 75], ziel: [q1.x0 + 10, q1.y0 + 12, ok - 14] }, ohne: ['Süd', 'West'],
      text: 'Reihe 2: Die Nut der neuen Platte auf die Feder von Reihe 1 setzen. Schlagholz ansetzen und mit dem Hammer treiben, bis die Fuge oben geschlossen ist.',
      bewegungen: [{ b: q1.b, start: 0.6, dauer: 3.6, von: [0, 60, 0] }],
      fahnen: [
        { an: [q1.x0, q1.y0 + 5, ok - 11], text: 'Feder steckt in der Nut', dx: 120, dy: 90, ab: 4.3 },
        { an: [q1.x0, q1.y0, ok], text: 'oben keine Fuge', dx: -110, dy: -80, ab: 4.3 },
      ],
    },
    {
      titel: 'Stöße versetzen', dauer: 5.5, kamera: { pos: [h.x0 + 1700, h.y0 - 1700, ok + 3300], ziel: [h.x0 + 1700, h.y0 + 900, ok] }, ohne: ['Süd'],
      text: `Reihe 2 beginnt mit dem kurzen Stück (${cm(q1.x1 - q1.x0)} cm). So liegen die Stöße immer ${cm(p1.x1 - q1.x1)} cm versetzt und nie zwei Fugen nebeneinander.`,
      bewegungen: [{ b: nagel(q1), start: 0.4, dauer: 0.6 }],
      masse: [{ a: [q1.x1, q1.y0 + 20, ok + 4], b: [p1.x1, q1.y0 + 20, ok + 4], text: `${cm(p1.x1 - q1.x1)} cm Versatz`, dy: -22, ab: 1 }],
      fahnen: [{ ...nr(p1), ab: 0 }, { ...nr(q1), ab: 0 }],
    },
    {
      titel: `Reihe 2 bis ${reihen.length}`, dauer: 0.4 + folge.length * takt + 1.4, kamera: weit,
      text: 'Reihe für Reihe nach Norden, immer von den fertigen Platten aus. Ungerade Reihen wie Reihe 1, gerade wie Reihe 2.',
      bewegungen: rest,
      fahnen: reihen.map((r, k) => ({ an: [r[0].x0, r[0].y0 + 330, ok], text: `Reihe ${k + 1}`, dx: -48, dy: 0, ab: k < 2 ? 0 : 0.6 + folge.indexOf(r[0]) * takt })),
      personen: [{ nr: 2, pos: [h.x0 + 5600, h.y0 + 480, ok], blick: [h.x0 + 5600, h.y1] }],
    },
    {
      titel: 'Kontrolle', dauer: 5, kamera: weit,
      text: `${n} Platten liegen, ringsum bleiben ${cm(p1.y0 - h.y0)} cm frei. Ab jetzt habt ihr oben eine sichere Arbeitsfläche für Giebel und Sparren.`,
      masse: [{ a: [h.x0 + 1500, h.y0, ok], b: [h.x0 + 1500, p1.y0, ok], text: `${cm(p1.y0 - h.y0)} cm`, dx: 34, dy: 14 }],
      personen: [{ nr: 1, pos: [h.x0 + 3600, h.y0 + 2400, ok], blick: [h.x0 + 5600, h.y0 + 2600] }, { nr: 2, pos: [h.x0 + 5600, h.y0 + 2600, ok], blick: [h.x0 + 3600, h.y0 + 2400] }],
    },
  ] }
}

const DREHBUCH = { 'DE.01': geruest, 'DE.03': deckenbalken, 'DE.04': deckenplatten }

/** @returns {{kapitel: object[]}|null} */
export function regie(step, teile, haus, alle = teile) {
  const f = DREHBUCH[step.id]
  return f && teile.length ? f(step, teile, haus, alle) : null
}
