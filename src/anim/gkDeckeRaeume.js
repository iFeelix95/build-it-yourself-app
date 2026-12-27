/**
 * Gipskarton an der Decke in den übrigen Räumen (DK.05). Jeden Handgriff zeigt gkRaumRegie.js an Schlafzimmer 1; hier folgt je Raum
 * der Plan, das Zuschneiden der Platten mit Löchern oder Ausschnitten und das Anschrauben der Reihe nach.
 */
import { cm } from './stepPlan.js'
import { cm2 } from './regieHilfe.js'
import { ROH, S } from './deckeRegie.js'
import { blick } from './deckeRaeume.js'
import { ZAHL, reihung } from './gkRegie.js'
import { LIFT, haengtSchon, lift } from './gkRaumRegie.js'
import { kreis, strich } from './trinkwasserRegie.js'

const zahl = (n) => ZAHL[n] || String(n), gross = (t) => String(t).replace(/^./, (c) => c.toUpperCase())
const B = (q) => q.x[1] - q.x[0], L = (q) => q.y[1] - q.y[0]
const NEU = {
  S2: 'Schlafzimmer 2 geht wie Schlafzimmer 1.',
  FL: 'Der Flur ist schmal: eine Reihe, jedes Stück auf dieselbe Breite geschnitten. Das mittlere bekommt den Ausschnitt für die Bodenluke.',
  BA: 'Im Bad nur die grünen, feuchtfesten Platten nehmen. Sie sind etwas schwerer.',
  WO: 'Die größte Decke im Haus. Sechs Reihen von West nach Ost, am Technikraum springt die Wand vor.',
  WF: 'Im Windfang liegen zwei Stücke nebeneinander, beide ohne kurzen Stoß.',
  TE: 'Im Technikraum sind drei Dinge im Weg: das Lüftungsrohr und an der Ostwand zwei Kabelbündel. Darunter hängen später Zählerschrank und Netzwerkkasten.',
}
const AUSSCHNITT = { FL: 'für die Bodenluke', TE: 'für die Kabel an der Wand', WO: 'für die Wandecke' }

/** basis = Zahl der Kapitel davor: Die Platte liegt ab ihrem Sägekapitel auf dem Lift */
export function gkDeckeRaum(step, d, basis) {
  const { a, platten, unten, oben } = d, alt = haengtSchon(a), kap = [], schritt = (o) => kap.push({ schnitt: S, farbig: alt, ...o }), n = platten[0].b.buchstabe, tief = [0, 0, ROH + LIFT - unten], h = ROH + LIFT + 14
  const umriss = (q, ab) => { const e = [[q.x[0] + 6, q.y[0] + 6], [q.x[1] - 6, q.y[0] + 6], [q.x[1] - 6, q.y[1] - 6], [q.x[0] + 6, q.y[1] - 6]].map((v) => [...v, oben - 3]); return e.map((v, i) => strich(v, e[(i + 1) % 4], ab, 8)) }
  const takt0 = Math.min(0.6, 5 / platten.length), raum = blick(a), ganz = platten.length === 6 ? 3 : 4
  schritt({
    titel: `${a.name}: Überblick`, dauer: 4 + platten.length * takt0 + 2, kamera: raum, text: `${NEU[a.kurz] || ''} ${gross(zahl(platten.length))} Stücke (${n}), in dieser Reihenfolge. Zuerst wieder die Lattenmitten an die Wände zeichnen.`,
    schnur: platten.flatMap((q, i) => umriss(q, 0.8 + i * takt0)), fahnen: platten.map((q, i) => ({ an: [...q.m, oben], text: platten.length > 6 ? String(q.nr) : `${q.nr}: ${cm2(B(q))} × ${cm2(L(q))} cm`, dx: 0, dy: 0, ab: 1 + i * takt0 })),
  })
  const kapitelVon = new Map()
  const saegen = (q) => {
    kapitelVon.set(q, basis + kap.length)
    const T = Math.max(5, 1 + q.aus.length * 2.4 + q.loch.length * 1.8 + 1.4), t = [`Platte ${q.nr} auf ${cm2(B(q))} × ${cm2(L(q))} cm schneiden und mit der Sichtseite nach unten auf den Lift legen.`]
    if (q.aus.length) t.push(q.aus.length > 1 ? 'Dann die Ausschnitte mit der Stichsäge sägen.' : `Dann den Ausschnitt ${AUSSCHNITT[a.kurz] || ''} sägen, ${cm2(q.aus[0].u1 - q.aus[0].u0)} × ${cm2(q.aus[0].v1 - q.aus[0].v0)} cm.${a.kurz === 'FL' ? ' Rundum bleiben 5 mm Luft zum Lukenkasten.' : ''}${a.kurz === 'TE' ? ' Er bleibt zur Wand hin offen.' : ''}`)
    const klein = q.loch.filter((c) => c.d === 20)
    if (klein.length) t.push(klein.length > 1 ? `${gross(zahl(klein.length))} Löcher 20 mm bohren, für das Kabel der Leuchte und das Netzwerkkabel des WLAN-Senders.` : 'Loch 20 mm für das Kabel der Leuchte bohren.')
    for (const c of q.loch.filter((w) => w.d !== 20)) t.push( c.d === 68 ? 'Hier hängen mehrere Kabel an einer Leuchte: ein gemeinsames Loch mit der Lochsäge 68 mm, die Leuchte deckt es ab.' : `Loch ${c.d} mm für das Lüftungsrohr sägen.`)
    t.push('Messt vorher an der Decke nach.')
    schritt({
      titel: `Platte ${q.nr}: ${q.aus.length ? (a.kurz === 'FL' ? 'Ausschnitt für die Luke' : a.kurz === 'TE' ? 'Ausschnitt für die Kabel' : 'Ecke ausschneiden') : q.loch.some((c) => c.d > 68) ? 'Loch für das Lüftungsrohr' : q.loch.length > 1 ? 'Löcher für die Kabel' : 'Loch für die Leuchte'}`, dauer: T + 3,
      kamera: { pos: [q.m[0] + 700, q.y[0] - 1500, 2150], ziel: [q.m[0] + 40, q.m[1] - 60, h], hochkant: { pos: [q.m[0] + 500, q.y[0] - 1900, 2400], ziel: [q.m[0], q.m[1] - 60, h] } },
      text: t.join(' '), schnur: [...lift(q, unten), ...q.loch.flatMap((c, i) => kreis([c.x, c.y, h + 1], [1, 0, 0], [0, 1, 0], c.d / 2 + 25, 1 + q.aus.length * 2.4 + i * 1.8))], saegen: [{ b: q.b, start: T, schritt: step.id }],
      masse: [
        ...q.aus.flatMap((c, i) => { const t0 = 0.8 + i * 2.4, xm = c.u0 > 5 && c.u1 < B(q) - 5 ? c.x[0] : (c.x[0] + c.x[1]) / 2, ym = (c.y[0] + c.y[1]) / 2; return [
          ...(c.u0 > 5 ? [{ a: [q.x[0], ym, h], b: [c.x[0], ym, h], text: `${cm2(c.u0)} cm`, dy: 26, ab: t0 }] : []), { a: [c.x[0], c.y[0], h], b: [c.x[1], c.y[0], h], text: `${cm2(c.u1 - c.u0)} cm`, dy: c.u1 - c.u0 < 100 ? 58 : 28, ab: t0 + 0.4 },
          ...(c.v0 > 5 ? [{ a: [xm, c.y[1], h], b: [xm, q.y[1], h], text: `${cm2(c.v0)} cm`, dx: -50, ab: t0 + 0.9 }] : []), { a: [c.x[1], c.y[0], h], b: [c.x[1], c.y[1], h], text: `${cm2(c.v1 - c.v0)} cm`, dx: 56, ab: t0 + 1.4 }] }),
        ...q.loch.flatMap((c, i) => { const t0 = 1 + q.aus.length * 2.4 + i * 1.8; return [{ a: [q.x[0], c.y, h], b: [c.x, c.y, h], text: `${cm2(c.u)} cm`, dy: 24, ab: t0 }, { a: [c.x, c.y, h], b: [c.x, q.y[1], h], text: `${cm2(c.v)} cm`, dx: q.aus.length ? -46 : 54, ...(q.aus.length ? { dy: 34 } : {}), ab: t0 + 0.7 }] }),
      ],
      fahnen: q.loch.map((c) => ({ an: [c.x, c.y, h], text: `Loch ${c.d} mm`, dx: 90, dy: 70, ab: T })),
    })
  }
  // Anschrauben: höchstens so viele Platten je Kapitel, dass man jede sieht. Jede gesägte Platte kommt gleich nach dem Sägen dran, der Lift ist belegt.
  const gruppen = [], gesaegt = (q) => q.loch.length || q.aus.length
  for (const q of platten) { const g = gruppen[gruppen.length - 1]; if (g && g.length < ganz && !gesaegt(q)) g.push(q); else gruppen.push([q]) }
  const takt = 3.8, amSchrank = (q) => a.kurz === 'TE' && q.aus.length, amWasser = (q) => a.kurz === 'TE' && !q.aus.length && d.rand.nord.aussen && a.y[1] - q.y[1] < 100 // Kabel hängen dort bis 1,8 m herunter: daneben hoch, oben zur Wand schieben
  for (const g of gruppen) {
    if (gesaegt(g[0])) saegen(g[0])
    const mitKabel = g.filter((q) => q.loch.some((c) => c.d <= 68)), rohr = g.some((q) => q.loch.some((c) => c.d > 68)), schrank = g.filter(amSchrank), t = []
    t.push(g.length > 1 ? `Die Platten ${reihung(g.map((q) => String(q.nr)))} nacheinander hochkurbeln, ausrichten und in jede Latte schrauben.` : `Platte ${g[0].nr} hochkurbeln, ausrichten und in jede Latte schrauben.`)
    if (mitKabel.length) t.push(`Bei Platte ${reihung(mitKabel.map((q) => String(q.nr)))} kurz unter der Decke anhalten und die Kabel durch das Loch stecken.`)
    if (g.some(amWasser)) t.push(`Platte ${g.find(amWasser).nr} erst über der Montageplatte an die Außenwand schieben.`)
    if (rohr) t.push('Das Lüftungsrohr steckt danach in seinem Loch.')
    if (a.kurz === 'FL' && g.some((q) => q.aus.length)) t.push('Der Ausschnitt geht genau um den Lukenkasten.')
    if (schrank.length) t.push(`Die Platten ${reihung(schrank.map((q) => String(q.nr)))} ein Stück neben der Wand hochkurbeln und erst oben hinschieben. So rutschen die herunterhängenden Kabel von der Seite in den Ausschnitt.`)
    if (g[0].nr === 1) { const w = Object.values(d.rand), au = [...new Set(w.filter((q) => q.aussen).map((q) => cm(q.luft)))], inn = [...new Set(w.filter((q) => !q.aussen).map((q) => cm(q.luft)))]; t.push(`Rand: ${au.length ? `${reihung(au)} cm zur Außenwand${inn.length ? ', ' : ''}` : ''}${inn.length ? `${reihung(inn)} cm zu den Innenwänden` : ''}.`) }
    schritt({
      titel: `${a.name}: ${g.length > 1 ? `Platten ${g[0].nr} ${g.length > 2 ? 'bis' : 'und'} ${g[g.length - 1].nr}` : `Platte ${g[0].nr}`}`, dauer: 1 + g.length * takt + 1.5, kamera: raum, text: t.join(' '),
      bewegungen: g.flatMap((q, i) => {
        const s = 0.5 + i * takt, um = amSchrank(q) ? [-260, 0] : amWasser(q) ? [0, -120] : null, kran = kapitelVon.has(q) ? { kran: { kapitel: kapitelVon.get(q), start: 0.1, dauer: 0.4, hoehe: 0 } } : {}, weg = um ? { ...kran, von: [...um, tief[2]], dauer: 0.1, stationen: [{ start: s, dauer: 1.1, lage: [...um, -60] }, { start: s + 1.1, dauer: 0.6, lage: [0, 0, -60] }, { start: s + 1.7, dauer: 0.3, lage: [0, 0, 0] }] } : { ...kran, [kapitelVon.has(q) ? 'lager' : 'von']: tief, dauer: 1.8 }
        return [{ b: q.b, start: s, ...weg }, ...q.reihen.map((r, j) => ({ b: q.s, teil: r.map((k) => k.n), start: s + 2.1 + (j * 1.3) / q.reihen.length, dauer: Math.min(0.5, 1.3 / q.reihen.length), von: [0, 0, -70] }))]
      }),
      schnur: g.flatMap((q, i) => lift(q, unten, { ab: i * takt, fahrt: { start: 0.5 + i * takt, dauer: 1.8 } }).map((l) => ({ ...l, bis: Math.min(l.bis ?? 4 + i * takt, 4 + i * takt) }))),
      fahnen: platten.filter((q) => q.nr <= g[g.length - 1].nr).map((q) => ({ an: [...q.m, unten], text: String(q.nr), dx: 0, dy: 0, ab: g.includes(q) ? 2.3 + g.indexOf(q) * takt : 0 })),
    })
  }
  return kap
}
