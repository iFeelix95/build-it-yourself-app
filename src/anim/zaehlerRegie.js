/**
 * Drehbuch Zählerplatz im Technikraum: ZP.01 Querhölzer (vor dem Gipskarton), ZP.02 Zählerschrank (Elektrobetrieb),
 * ZP.03 Kanäle, Netzwerkkasten, Patchfeld. Blick von Westen auf die Wand, Süden (Wand zum Wohnraum) liegt rechts. Revit-mm.
 */
import { cm } from './stepPlan.js'
import { raender } from './regieHilfe.js'
import { strich } from './trinkwasserRegie.js'

const ROH = -15, S = ['W18', 'W16'], gross = (h) => [0, 1, 2].map((i) => [Math.min(...h.map((c) => c[i][0])), Math.max(...h.map((c) => c[i][1]))])

/** Alles, was Drehbuch und Zeichnung brauchen; null ohne Zählerplatz im Export */
export function zaehlerplatz(exp) {
  const art = (r) => exp.bauteile.filter((b) => b.rolle === r).sort((p, q) => p.reihenfolge - q.reihenfolge), mitBox = (r) => art(r).map((b) => ({ b, h: gross(raender(b)) }))
  const holz = mitBox('ZPQ'), schrank = mitBox('ZPG')[0], kanal = mitBox('ZPU'), kasten = mitBox('ZPN')[0]
  if (holz.length !== 4 || !schrank || kanal.length !== 2 || !kasten) return null
  const xH = holz[0].h[0][0], xW = schrank.h[0][1] // Vorderkante Hölzer, fertige Wandfläche
  const sued = Math.max(...exp.bauteile.filter((b) => b.modul === 'W16' && b.rolle === 'GKP').map((b) => gross(raender(b))[1][1])) // fertige Wand zum Wohnraum
  const rohSued = Math.max(...exp.bauteile.filter((b) => b.modul === 'W16' && b.lage && b.bauteilart === 'Ständer').flatMap((b) => { const { ursprung: o, y, z } = b.lage; return [o[1], o[1] + y[1] * b.b, o[1] + z[1] * b.h] }))
  const ff = 175 // Oberkante fertiger Fußboden (190 mm Aufbau auf der Rohplatte)
  const breit = (l) => l.sort((p, q) => (q.h[1][1] - q.h[1][0]) - (p.h[1][1] - p.h[1][0]))
  return { art, holz, schrank, kanal: breit(kanal), deckel: breit(mitBox('ZPO')), kasten, xH, xW, sued, rohSued, ff, ueber: (z) => cm(z - ff), roh: (z) => cm(z - ROH),
    felder: [holz.filter((q) => q.h[1][0] < holz[2].h[1][0] - 5), holz.filter((q) => q.h[1][0] > holz[0].h[1][1])], schrauben: art('ZPS'), halt: art('ZPB')[0], innen: art('ZPI'), tuer: art('ZPT')[0], ws: art('ZPW')[0], duebel: art('ZPD'), patch: art('ZPP')[0], glas: art('ZPA')[0],
    teile: exp.bauteile.filter((b) => /^ZP/.test(b.rolle) && b.modul === 'ZP') }
}
const zc = (q) => (q.h[2][0] + q.h[2][1]) / 2, yc = (q) => (q.h[1][0] + q.h[1][1]) / 2
/** Zuschnitt: lieber einen halben Millimeter kürzer als zu lang */
export const schnittmass = (mm) => cm(Math.floor(mm))
/** Lage an der fertigen Wand auf ganze cm */
export const ganz = (mm) => String(Math.round(mm / 10))
const raus = (o, d = 150) => [o[4] * d, o[5] * d, o[6] * d]

/* ── ZP.01 ── */
function hoelzer(a) {
  const { xH, holz, felder: [r, l], schrauben, roh } = a, v = xH - 4, nr = holz[0].b.buchstabe, ns = schrauben[0].buchstabe, mitte = (r[0].h[1][1] + l[0].h[1][0]) / 2, hoehen = [zc(r[0]), zc(r[1])], z0 = (hoehen[0] + hoehen[1]) / 2, y0 = r[0].h[1][0] - 120, y1 = l[0].h[1][1] + 120
  const weit = { pos: [xH - 3000, mitte + 350, 1700], ziel: [xH, mitte + 100, 1350] }, nah = { pos: [xH - 1750, mitte - 300, 1650], ziel: [xH, mitte, z0] }, len = (q) => q.h[1][1] - q.h[1][0]
  const risse = (ab, takt = 0) => hoehen.map((z, i) => strich([v, y0, z], [v, y1, z], ab + i * takt, 4)), von = (q) => schrauben.find((b) => { const o = b.familie.orte; return o.every((p) => p[2] > q.h[1][0] - 5 && p[2] < q.h[1][1] + 5 && Math.abs(p[3] - zc(q)) < 60) })
  const ein = (q, start) => ({ b: q.b, start, dauer: 1.5, von: [-650, 0, 0] }), dreh = (q, start, takt) => von(q).familie.orte.map((o, i) => ({ b: von(q), teil: i, start: start + i * takt, dauer: takt * 0.8, von: raus(o) }))
  const e = von(r[0]).familie.orte[0]
  return [
    {
      titel: 'Halt für den Zählerschrank', dauer: 8.5, schnitt: S, kamera: weit,
      text: 'Ihr steht im Technikraum vor der Wand zum Windfang. Die Kabel sind drin, die Platten fehlen noch. Hier hängt später der Zählerschrank. Gipskarton allein trägt ihn nicht, deshalb kommen jetzt vier Hölzer zwischen die Ständer. Danach ist es zu spät.',
      fahnen: [{ an: [xH, mitte, 1900], text: 'hier hängt später der Schrank', dx: -60, dy: -90, ab: 1 }, { an: [xH - 30, r[0].h[1][0] - 60, 900], text: 'Wand zum Wohnraum', dx: 60, dy: 80, ab: 2.4 }],
    },
    {
      titel: 'Zwei Höhen anzeichnen', dauer: 10, schnitt: S, kamera: nah,
      text: `Es geht um die zwei Felder rechts und links vom breiten Ständer. Ab der Bodenplatte messen: ${roh(hoehen[0])} cm und ${roh(hoehen[1])} cm, an allen drei Ständern. Der Strich ist immer die Mitte der Hölzer.`,
      schnur: risse(0.8, 2), masse: hoehen.map((z, i) => ({ a: [v, i ? y1 - 20 : y0 + 60, ROH], b: [v, i ? y1 - 20 : y0 + 60, z], text: `${roh(z)} cm`, dx: i ? -50 : 50, ab: 1.2 + i * 2 })),
      fahnen: [{ an: [xH, mitte, z0], text: 'breiter Ständer', dx: 90, dy: 40, ab: 5.4 }],
    },
    {
      titel: 'Hölzer schneiden und einsetzen', dauer: 11, schnitt: S, kamera: nah,
      text: `Vier Hölzer 6 × 10 cm (${nr}): zwei mit ${schnittmass(len(r[0]))} cm für rechts, zwei mit ${schnittmass(len(l[0]))} cm für links. Vorher nachmessen, sie sollen gerade so klemmen. Hochkant einsetzen, vorn bündig mit den Ständern.`,
      schnur: risse(0), bewegungen: [...r, ...l].map((q, i) => ein(q, 0.6 + i * 1.6)),
      masse: [[r[1], 5], [l[1], 7]].map(([q, ab]) => ({ a: [v, q.h[1][0], q.h[2][1] + 60], b: [v, q.h[1][1], q.h[2][1] + 60], text: `${schnittmass(len(q))} cm`, dy: -20, ab })),
      fahnen: [{ an: [xH, yc(r[0]), zc(r[0])], text: '6 × 10 cm, hochkant', chip: nr, dx: 70, dy: 100, ab: 2.6 }],
    },
    {
      titel: 'Schräg in den Ständer schrauben', dauer: 10.5, schnitt: S, glas: [r[0].b], kamera: { pos: [xH - 520, r[0].h[1][0] + 330, zc(r[0]) + 260], ziel: [xH + 10, r[0].h[1][0] + 40, zc(r[0])] },
      text: `Das Holz ist hier durchsichtig. Je Ende zwei Schrauben 6 × 100 (${ns}): ${cm(Math.abs(e[2] - r[0].h[1][0]))} cm neben dem Ende ansetzen und unter 45 Grad in den Ständer drehen, bis der Kopf im Holz sitzt. Eine Person hält das Holz dabei fest.`,
      bewegungen: dreh(r[0], 1, 1.5), masse: [{ a: [v, r[0].h[1][0], r[0].h[2][0] - 12], b: [v, e[2], r[0].h[2][0] - 12], text: `${cm(Math.abs(e[2] - r[0].h[1][0]))} cm`, dy: 28, ab: 4 }],
      fahnen: [{ an: e.slice(1, 4), text: '45 Grad', chip: ns, dx: -90, dy: 80, ab: 2.4 }],
    },
    {
      titel: 'Die anderen drei genauso', dauer: 9.5, schnitt: S, kamera: nah, text: 'Zusammen sind es 16 Schrauben. Danach kräftig an jedem Holz ziehen: Nichts darf sich bewegen.',
      bewegungen: [r[1], ...l].flatMap((q, i) => dreh(q, 0.6 + i * 2.4, 0.55)),
    },
    {
      titel: 'Foto mit Zollstock', dauer: 8, schnitt: S, kamera: nah,
      text: 'Foto mit angelegtem Zollstock machen und beide Höhen aufschreiben. Der Elektrobetrieb muss die Hölzer später durch die Platte treffen. Hinter den Hölzern bleiben 4 cm frei, dort passt noch Dämmung hinein.',
      masse: hoehen.map((z, i) => ({ a: [v, i ? y1 - 20 : y0 + 60, ROH], b: [v, i ? y1 - 20 : y0 + 60, z], text: `${roh(z)} cm`, dx: i ? -50 : 50, ab: 0.8 + i })),
    },
  ]
}

/* ── ZP.02 ── */
function schrank(a) {
  const { xW, sued, schrank: { b, h }, halt, innen, tuer, ueber, ff, kanal } = a, v = xW - 4, y = (h[1][0] + h[1][1]) / 2, orte = halt.familie.orte, nr = b.buchstabe, ns = halt.buchstabe, hz = [...new Set(orte.map((o) => Math.round(o[3])))].sort((p, q) => p - q)
  const weit = { pos: [xW - 2800, y + 450, 1750], ziel: [xW, y + 330, 1500] }, nah = { pos: [xW - 1500, y - 350, 1750], ziel: [xW - 60, y, 1480] }, umriss = [[h[1][0], h[2][0]], [h[1][1], h[2][0]], [h[1][1], h[2][1]], [h[1][0], h[2][1]]], band = [h[1][1], xW - (h[0][1] - h[0][0])]
  return [
    {
      titel: 'Hier arbeitet der Elektrobetrieb', dauer: 9, schnitt: S, kamera: weit,
      text: 'Ab hier nicht selbst machen: Zählerschrank setzen, anschließen, prüfen und beim Netzbetreiber anmelden darf nur ein eingetragener Elektrobetrieb. Klärt die Schrankgröße mit ihm, bevor jemand bestellt. Eure Aufgabe: Die Wand ist fertig gespachtelt und gestrichen, die Kabel sind beschriftet, und ihr helft beim Halten.',
      fahnen: [{ an: [xW - 40, y, 2050], text: 'Stromkabel aus der Decke', dx: -100, dy: -60, ab: 1 }, { an: [xW - 40, (a.kasten.h[1][0] + a.kasten.h[1][1]) / 2, 1900], text: 'Netzwerkkabel', dx: -60, dy: 90, ab: 2.4 }],
    },
    {
      titel: 'Lage anzeichnen', dauer: 10, schnitt: S, kamera: weit,
      text: `Rechte Kante ${ganz(h[1][0] - sued)} cm von der Wand zum Wohnraum, Unterkante ${ueber(h[2][0])} cm über dem fertigen Fußboden. Der Schrank ist ${cm(h[1][1] - h[1][0])} cm breit und ${cm(h[2][1] - h[2][0])} cm hoch. Davor müssen mindestens 120 cm frei bleiben, dort darf nie ein Regal stehen.`,
      schnur: umriss.map((p, i) => { const q = umriss[(i + 1) % 4]; return strich([v, ...p], [v, ...q], 0.8 + i * 0.4, 5) }),
      masse: [{ a: [v, sued, h[2][0] + 250], b: [v, h[1][0], h[2][0] + 250], text: `${ganz(h[1][0] - sued)} cm`, dy: -20, ab: 2.6 }, { a: [v, h[1][1] - 60, ff], b: [v, h[1][1] - 60, h[2][0]], text: `${ueber(h[2][0])} cm`, dx: -50, ab: 3.8 }, { a: [v, h[1][0], h[2][1] + 40], b: [v, h[1][1], h[2][1] + 40], text: `${cm(h[1][1] - h[1][0])} cm`, dy: -20, ab: 5 }],
    },
    {
      titel: 'Schrank in die Hölzer schrauben', dauer: 12, schnitt: S, glas: [b], kamera: nah,
      text: `Tür und Abdeckungen sind ab, das Gehäuse (${nr}) ist hier durchsichtig. Zu zweit halten, die Kabel laufen oben hinten hinein. Vier Schrauben 5 × 80 (${ns}) gehen durch Rückwand und Gipskarton in die Querhölzer dahinter, ${hz.map(ueber).join(' und ')} cm über dem fertigen Fußboden.`,
      bewegungen: [{ b, start: 0.6, dauer: 2, von: [-700, 0, 0] }, ...orte.map((o, i) => ({ b: halt, teil: i, start: 3.4 + i * 1.3, dauer: 1, von: raus(o, 170) }))],
      masse: hz.map((z, i) => ({ a: [v, i ? h[1][1] + 70 : h[1][0] - 70, ff], b: [v, i ? h[1][1] + 70 : h[1][0] - 70, z], text: `${ueber(z)} cm`, dx: i ? -50 : 50, ab: 8.6 + i * 0.8 })), fahnen: [{ an: orte[0].slice(1, 4), text: 'ins Querholz', chip: ns, dx: -110, dy: 60, ab: 4.4, bis: 8.4 }],
    },
    {
      titel: 'Anschließen und beschriften', dauer: 9, schnitt: S, kamera: nah,
      text: 'Der Elektrobetrieb schließt die 18 Stromkabel an, setzt Zählerplatz, Schutzschalter und Überspannungsschutz ein und beschriftet jeden Stromkreis. Er prüft alles und gibt euch das Protokoll. Die Einbauten sind hier vereinfacht gezeichnet.',
      bewegungen: innen.map((q, i) => ({ b: q, start: 1 + i * 2, dauer: 1.4, von: [-420, 0, 0] })),
      fahnen: [{ an: [xW - 95, y + 130, 1500], text: 'Platz für den Zähler', dx: -110, dy: 60, ab: 2.8 }, { an: [xW - 95, y - 130, 1500], text: 'Schutzschalter', dx: 110, dy: -60, ab: 4.6 }],
    },
    {
      titel: 'Tür einhängen', dauer: 8, schnitt: S, kamera: weit,
      text: 'Tür einhängen und schließen. Den Stromkreisplan innen an die Tür kleben, das Prüfprotokoll zu euren Hausunterlagen legen. Der offene Kanal über dem Schrank kommt im nächsten Schritt.',
      bewegungen: [{ b: tuer, start: 0.6, dauer: 0.1, von: [-450, 250, 0], winkel0: -1.7, angel: [band[1], band[0], 0], stationen: [{ start: 0.7, dauer: 1.8, lage: [0, 0, 0], winkel: -1.7 }, { start: 3.2, dauer: 1.8, lage: [0, 0, 0], winkel: 0 }] }],
      fahnen: [{ an: [xW - 30, kanal[0].h[1][0] + 60, h[2][1] + 300], text: 'Kanal kommt noch', dx: 80, dy: -50, ab: 5.4 }],
    },
  ]
}

/* ── ZP.03 ── */
function kanaele(a) {
  const { xW, kanal: [gr, kl], deckel, kasten, ws, duebel, patch, glas, ueber, ff, schrank: s, sued } = a, v = xW - 4, nr = (b) => b.buchstabe, yk = (kasten.h[1][0] + kasten.h[1][1]) / 2, hoch = (q) => q.h[2][1] - q.h[2][0], von = (q) => duebel.find((b) => { const o = b.familie.orte; return o.every((p) => p[2] > q.h[1][0] - 2 && p[2] < q.h[1][1] + 2 && p[3] > q.h[2][0] - 2 && p[3] < q.h[2][1] + 2) })
  const weit = { pos: [xW - 2900, 5350, 1900], ziel: [xW, 5600, 1950] }, oben = { pos: [xW - 1200, yc(gr) + 500, 2000], ziel: [xW - 30, yc(gr), 2280] }, nah = { pos: [xW - 1150, yk - 520, 1950], ziel: [xW - 120, yk, 1740] }, schmal = { pos: [xW - 1200, yk - 480, 2050], ziel: [xW - 40, yk, 2250] }
  const dreh = (b, start, takt) => b.familie.orte.map((o, i) => ({ b, teil: i, start: start + i * takt, dauer: takt * 0.8, von: raus(o, 110) })), an = (b, start, d = 600) => ({ b, start, dauer: 1.6, von: [-d, 0, 0] })
  const dg = von(gr), dk = von(kl), dn = von(kasten), band = [glas && gross(raender(glas))[1][1], gross(raender(glas))[0][1]]
  return [
    {
      titel: 'Kanäle zuschneiden', dauer: 9, schnitt: S, kamera: weit,
      text: `Alle Kabel kommen offen aus der Decke. Jetzt bekommen sie einen Kanal. Den breiten, 6 × 23 cm (${nr(gr.b)}), auf ${schnittmass(hoch(gr))} cm sägen, den schmalen, 6 × 6 cm (${nr(kl.b)}), auf ${schnittmass(hoch(kl))} cm. Unterteil und Deckel zusammen sägen, Kanten entgraten. Vorher am Bau nachmessen: Unten steht der Kanal auf dem Schrank, oben endet er an der Decke.`,
      fahnen: [{ an: [xW - 60, yc(gr), 2300], text: `breit, ${schnittmass(hoch(gr))} cm`, chip: nr(gr.b), dx: 70, dy: -70, ab: 1.6 }, { an: [xW - 60, yk, 2250], text: `schmal, ${schnittmass(hoch(kl))} cm`, chip: nr(kl.b), dx: -80, dy: 70, ab: 3 }],
    },
    {
      titel: 'Breiten Kanal anschrauben', dauer: 12, schnitt: S, kamera: oben,
      text: `Nur anfangen, wenn der Elektrobetrieb zugesagt hat, dass der Schrank stromlos ist. Unterteil hinter die Kabel schieben und auf den Schrank stellen. Links sitzt dahinter ein Ständer: drei Schrauben 5 × 40 (${nr(ws)}). Rechts hält nur die Platte: drei Hohlraumdübel (${nr(dg)}), Loch 8 mm bohren, Dübel mit der Zange spreizen.`,
      bewegungen: [an(gr.b, 0.6), ...dreh(dg, 3, 1), ...dreh(ws, 6.4, 1)],
      fahnen: [{ an: dg.familie.orte[1].slice(1, 4), text: 'Hohlraumdübel', chip: nr(dg), dx: 100, dy: 60, ab: 4 }, { an: ws.familie.orte[1].slice(1, 4), text: 'Schraube in den Ständer', chip: nr(ws), dx: -70, dy: -80, ab: 7.4 }],
    },
    {
      titel: 'Netzwerkkasten aufhängen', dauer: 12, schnitt: S, kamera: nah,
      text: `Der Kasten (${nr(kasten.b)}) hängt über den vier Steckdosen für den Router, Unterkante ${ueber(kasten.h[2][0])} cm über dem fertigen Fußboden, rechte Kante ${ganz(kasten.h[1][0] - sued)} cm von der Wand zum Wohnraum. Glastür abnehmen, oben hinten die Aussparung ausbrechen. Mit vier Hohlraumdübeln (${nr(dn)}) befestigen. Er trägt nur leichte Geräte.`,
      bewegungen: [an(kasten.b, 0.6, 700), ...dreh(dn, 3.2, 1.1)],
      masse: [{ a: [v, kasten.h[1][1] + 60, ff], b: [v, kasten.h[1][1] + 60, kasten.h[2][0]], text: `${ueber(kasten.h[2][0])} cm`, dx: -50, ab: 8 }], fahnen: [{ an: dn.familie.orte[2].slice(1, 4), text: '4 Hohlraumdübel', chip: nr(dn), dx: 110, dy: -40, ab: 5 }],
    },
    {
      titel: 'Schmalen Kanal darüber', dauer: 8.5, schnitt: S, kamera: schmal,
      text: `Unterteil hinter die sieben Netzwerkkabel schieben, unten auf den Kasten stellen und mit drei Hohlraumdübeln (${nr(dk)}) festschrauben. Strom und Netzwerk laufen in getrennten Kanälen, legt nie beides zusammen.`,
      bewegungen: [an(kl.b, 0.6), ...dreh(dk, 3, 1.1)],
    },
    {
      titel: 'Sieben Netzwerkkabel auflegen', dauer: 10.5, schnitt: S, kamera: nah,
      text: `Die Kabel am Patchfeld (${nr(patch)}) auflegen: Jede Buchse hat Farben, die zu den Adern passen, mit dem Auflegewerkzeug eindrücken. Alle nach demselben Farbschema (T568A) wie an den Dosen. Beschriften, dann das Patchfeld in den Kasten schrauben. Fünf Buchsen bleiben frei. Jede Leitung mit einem einfachen Netzwerktester prüfen.`,
      bewegungen: [an(patch, 1, 420)], fahnen: [{ an: [xW - 230, yk, gross(raender(patch))[2][0] + 22], text: 'Patchfeld, 12 Buchsen', chip: nr(patch), dx: -90, dy: 80, ab: 3 }],
    },
    {
      titel: 'Deckel und Glastür', dauer: 10, schnitt: S, kamera: weit,
      text: 'Router in den Kasten stellen, der Strom kommt aus den Steckdosen darunter. Beide Kanaldeckel aufdrücken, bis sie einrasten, Glastür einhängen. Noch offen: Wie die Internetleitung vom Hausanschluss zum Kasten kommt, klärt ihr mit Elektrobetrieb und Anbieter, bevor die Wände zugehen.',
      bewegungen: [...deckel.map((q, i) => an(q.b, 0.8 + i * 1.8, 450)), { b: glas, start: 4.6, dauer: 0.1, von: [-350, 200, 0], winkel0: -1.7, angel: [band[1], band[0], 0], stationen: [{ start: 4.7, dauer: 1.4, lage: [0, 0, 0], winkel: -1.7 }, { start: 6.4, dauer: 1.4, lage: [0, 0, 0], winkel: 0 }] }],
      fahnen: [{ an: [xW - 210, yc(s), s.h[2][1] - 200], text: 'Zählerschrank', dx: 90, dy: 60, ab: 1 }, { an: [xW - 300, yk, 1700], text: 'Router und Netzwerk', dx: -70, dy: 100, ab: 8 }],
    },
  ]
}

export function zaehlerRegie(step, exp) {
  const a = zaehlerplatz(exp), f = { 'ZP.01': hoelzer, 'ZP.02': schrank, 'ZP.03': kanaele }[step.id]
  if (!a || !f) return null
  const kapitel = f(a)
  for (const k of kapitel) k.farbig = a.teile // was schon hängt, behält seine Farbe, sonst ist alles gleich grau
  return { kapitel }
}
