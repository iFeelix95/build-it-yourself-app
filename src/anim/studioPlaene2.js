/**
 * Zeichnungen Gartenstudio nach der Rückwand (Reiter „Maße“): Fundamente, Balkenrost, Platten, Dach, Hülle, Fassade, Fertigstellung.
 * Jedes Blatt: nummerierter Plan, bemaßtes Detail, Paketliste. Alle Bilder schneidet bauBild.js aus den Bauteilen des Exports.
 * x = rechts, y = hinten, z = 0 auf dem OSB-Boden. Die Nummern stimmen mit den Drehbüchern in studioRegie2.js überein.
 */
import { cm } from './stepPlan.js'
import { AKZENT, M, blatt, cm2, poly, text, titel } from './zeichnen.js'
import { C } from './roofPlan.js'
import { ANSICHT, bild, koerper, liste, stapel, tabelle } from './bauBild.js'

export const LATTE = ['#caa36a', C.jetztRand], STAHL = ['#8d9ba7', '#36424d'], OSB = ['#e3bf85', C.jetztRand], ERDE = ['#c9b08c', '#8d7350'], BETON = ['#c9ccce', '#6f767b'], WOLLE = ['#ecdf8e', '#a8973c'], HFU = ['#a9764a', '#5b3a1f'], HOLZ = ['#ecd0a0', C.jetztRand], BAHN = ['#4a86c5', '#1d3f63'], PIR = ['#f0e3b4', '#9c8a4a'], FOLIE = ['#4a4f54', '#15181a'], LAERCHE = ['#d39a62', '#7a4a1f'], GUMMI = ['#2f3437', '#000'], GLAS = ['#cfe3ee', '#5d8299'], WEISS = ['#ffffff', '#6d6d6d'], BELAG = ['#c9a27a', '#6b4a2b'], KIES = ['#d8d2c8', '#8b8072']
const FARBE = { FUN: BETON, SCB: LATTE, AUL: GUMMI, RB: HOLZ, DB: HOLZ, BSH: STAHL, FWI: STAHL, NGI: STAHL, UDB: BAHN, DGF: WOLLE, DBL: OSB, PI: OSB, SP: HOLZ, FUH: ['#d9b36a', C.jetztRand], DSP: BAHN, DRH: HOLZ, PIR, AFL: LATTE, DFO: FOLIE, RBL: STAHL, RIN: STAHL, RHT: STAHL, FAR: STAHL, ZLA: STAHL, PA: HFU, FLA: LATTE, FLP: STAHL, FPR: LAERCHE, FEC: ['#c98850', '#7a4a1f'], FLI: ['#e0b07e', '#7a4a1f'], FBA: STAHL, FEN: WEISS, FFL: ['#e9ecee', '#6d6d6d'], FGL: GLAS, FMB: GUMMI, KLF: BAHN, BOB: BELAG, KIE: KIES, TRS: BETON, FPS: STAHL, LRO: ['#e08a3c', '#7a4310'], WBA: ['#f2d23c', '#8a7410'], EKA: ['#8f999f', '#3f474c'], ESK: WEISS, EKN: WEISS, EUV: WEISS, EST: WEISS, ESL: WEISS, ELL: ['#f4f6f7', '#6d6d6d'], EHZ: WEISS }
const WANDHOLZ = ['BP', 'TP', 'ES', 'AS', 'ST', 'KS', 'TR', 'HD', 'SL', 'CT', 'CB'], L = 5000, B = 3750, T = 160
/** Was im Paket liegt, in einfachen Worten. Fehlt ein Buchstabe, steht der Name aus dem Export da. */
const NAMEN = { UB: 'Eingangstür mit Schloss', SK: 'Holzpflock 4 × 4', SW: 'Bretterrahmen 30 × 30', SL: 'Betonfundament (Zement und Kies)', SB: 'Balken', ST: 'Elastomerstreifen', SN: 'Balkenschuh, Lappen innen', SM: 'Balkenschuh 60 × 130', SP: 'Winkel mit Schrauben', SO: 'Kammnagel 4 × 40', SQ: 'Nagergitter', BA: 'winddichte Bahn', SR: 'Dämmplatte, 20 cm dick', BC: 'OSB-Platte 22 mm, Nut und Feder', SS: 'Schraube 5 × 60', SA: 'Schwelle und Rähm', AQ: 'Ständer', B: 'dicker Ständer', SE: 'Sturz, Riegel, Füllholz', AO: 'Schraube 6 × 140', BI: 'Tellerkopfschraube 6 × 120', BK: 'Schraube 5 × 80', V: 'Schraube 8 × 160', DM: 'Montagelatte', DN: 'Anschlagbrett', DL: 'Richtstütze (Miete)', DU: 'Erdnagel, 80 cm', D: 'OSB-Platte 15 mm', AP: 'Rillennagel 2,8 × 60', SF: 'Schraube 8 × 220', SD: 'Sparren', SG: 'Dampfsperre, selbstklebend', SH: 'Randholz', SI: 'Dämmplatte PIR, 12 cm dick', SX: 'Dachrandblech', SY: 'Traufblech', SZ: 'Dachrinne', AZ: 'Dachlatte', TA: 'Rinnenhalter', SJ: 'Dachfolie, mit Überstand', TB: 'Fallrohr', DF: 'Zuglasche mit 16 Nägeln', G: 'Dämmplatte, 16 cm dick', K: 'Holzfaserplatte, 6 cm dick', CP: 'Fugendichtband', TF: 'Glastür', CS: 'Rahmenschraube 7,5 × 132', TG: 'Türflügel', TH: 'Glas im Türflügel', TC: 'Fenster', TD: 'Fensterflügel', TE: 'Glas im Flügel', DA: 'Schraube 6 × 140', CZ: 'Lüftungsprofil', SU: 'Lärchenbrett mit Nut und Feder', SV: 'Lärchenbrett, glatt', TI: 'Fensterbank, Schwellenblech', DQ: 'Luftdicht-Klebeband', TJ: 'Laminatdiele', TK: 'Kies auf Vlies', TL: 'Stufe aus 6 Gehwegplatten', TM: 'Edelstahlschraube 4,5 × 50', TN: 'Edelstahlschraube 4,5 × 70', TO: 'Leerrohr DN 50', TP: 'Warnband', TQ: 'Erdkabel NYY-J 3 × 2,5', TR: 'Kabel NYM-J 3 × 2,5', FX: 'Kabel NYM-J 3 × 1,5', TT: 'Sockelkanal 2 × 5,5', TU: 'Kabelkanal 6 × 6', TV: 'Kabelkanal 1,5 × 3', TW: 'Kleinverteiler', TX: 'Steckdose, zweifach', TY: 'Lichtschalter', TZ: 'LED-Leuchte, 120 cm', UA: 'Wandheizgerät 1.500 W' }
/** Statt Stückzahl: lose Ware in Liefermengen */
const MENGE = { FUN: [['Zement, Sack 25 kg', '15'], ['Kies 0/16, lose', 'gut 2 t']], TRS: [['Gehwegplatte 50 × 50 × 5', '12']], KIE: [['Kies 16/32, lose', 'rund 1,5 t'], ['Gartenvlies, 50 cm breit', '20 m']], LRO: [['Leerrohr DN 50 mit Zugband', 'nach Strecke'], ['Sand, 20 cm hoch im Graben', 'nach Strecke']], WBA: [['Warnband', 'nach Strecke']] }
const METER = { TT: '15 m', TU: '1,5 m', TV: '5 m', TR: '15 m', FX: '8 m', TQ: 'nach Graben' }
const ROLLE = { TRS: 'Stufe', FLI: 'Laibungsbrett' }

/** Umhüllung eines Bauteils in mm, aus den echten Körpern */
export const huelle = (b, exp) => {
  const p = koerper(b, exp).flatMap((k) => (k.a ? [k.a, k.b] : [...k.basis, ...k.basis.map((q) => q.map((v, i) => v + k.dir[i]))])), g = (i, f) => f(...p.map((q) => q[i]))
  const r = { b, x0: g(0, Math.min), x1: g(0, Math.max), y0: g(1, Math.min), y1: g(1, Math.max), z0: g(2, Math.min), z1: g(2, Math.max) }
  return { ...r, x: (r.x0 + r.x1) / 2, y: (r.y0 + r.y1) / 2, z: (r.z0 + r.z1) / 2 }
}
const stueck = (b) => (b.bauteilart === 'Verbindungsmittel' ? (b.teile && b.teile.zyl && b.teile.zyl.length) || b.menge || 1 : b.menge || 1)
const FLACH = /^(NGI|UDB|DGF|DBL|PI|PIR|PA|DFO|DSP|BOB)$/, OHNE_MASS = /^(FUN|SCB|PFL|AUL|BSH|FWI|STW|ERN|ANB|RIN|RHT|FAR|RBL|ZLA|FEN|FFL|FGL|FMB|KIE|TRS|KLF|LRO|WBA|EUV|EST|ESL|ELL|EHZ)$/

/** Paketliste des Schritts: links Hölzer und Platten mit Länge, rechts Schrauben, Nägel und Zubehör */
export function paketListe(exp, step, { alt = [] } = {}) {
  const teile = exp.bauteile.filter((b) => b.schritt === step.id && !/^F(FL|GL)$/.test(b.rolle)), links = [], rechts = []
  const dazu = (l, key, z) => { const g = l.find((q) => q.key === key); if (g) { g.n += z.n; g.l.push(...z.l) } else l.push({ key, ...z }) }
  for (const b of teile) {
    const name = (b.rolle === 'FLI' && b.buchstabe === 'SV' && 'Brett zwischen den Sparren') || (ROLLE[b.rolle] && b.buchstabe !== 'SU' && ROLLE[b.rolle]) || NAMEN[b.buchstabe] || b.rolle_name || b.name, quer = [b.b, b.h].map((v) => cm(v)).sort((p, q) => parseFloat(p.replace(',', '.')) - parseFloat(q.replace(',', '.')))
    if (b.bauteilart === 'Verbindungsmittel' || METER[b.buchstabe] || (OHNE_MASS.test(b.rolle) && b.rolle !== 'KLF')) dazu(rechts, b.buchstabe, { chip: b.buchstabe, name, n: b.rolle === 'STW' ? 1 : stueck(b), l: [], alt: alt.includes(b.rolle), menge: MENGE[b.rolle] || (METER[b.buchstabe] && [[name, METER[b.buchstabe]]]) })
    else dazu(links, `${b.buchstabe}|${name}`, { chip: b.buchstabe, name, n: stueck(b), l: [b], quer })
  }
  const zeilen = links.flatMap((g) => {
    const mass_ = (b) => (b.bauteilart === 'Dichtband' ? [`${cm(b.b)} cm breit`, 'von der Rolle'] : b.rolle === 'DFO' ? ['460 × 560', ''] : FLACH.test(b.rolle) ? [`${cm(Math.round(b.b))} × ${cm(Math.round(b.laenge))}`, ''] : [g.quer.join(' × '), `${cm(Math.round(b.laenge))} cm`]), v = new Map()
    for (const b of g.l) { const k = mass_(b).join('|'); v.set(k, (v.get(k) || 0) + stueck(b)) }
    const sort = [...v].sort((p, q) => q[1] - p[1])
    if (sort.length > 6) { const ls = g.l.map((b) => b.laenge); return [[g.chip, g.name, FLACH.test(g.l[0].rolle) ? 'siehe Plan' : g.quer.join(' × '), FLACH.test(g.l[0].rolle) ? '' : `${cm(Math.round(Math.min(...ls)))} bis ${cm(Math.round(Math.max(...ls)))} cm`, String(g.n)]] }
    return sort.map(([k, n]) => [g.chip, g.name, ...k.split('|'), g.l[0].bauteilart === 'Dichtband' ? '' : String(n)])
  })
  return { zeilen, zubehoer: rechts.flatMap((g) => (g.menge ? g.menge.map(([was, n]) => [g.chip, was, n]) : [[g.chip, g.name + (g.alt ? ' (habt ihr schon)' : ''), String(g.n)]])) }
}
/** Hilfsmittel, die aus dem Paket der ersten Wand noch da sind */
export const altTeile = (modul) => (/^W[234]$/.test(modul) ? ['ANB', ...(modul === 'W2' ? ['ERN'] : [])] : [])

export function paket(o, exp, step, y, nr, { alt = [], merk = null } = {}) {
  const { zeilen, zubehoer: rechts } = paketListe(exp, step, { alt })
  titel(o, String(nr), M, y + 40, 'Das liegt im Paket', 'Alles ist fertig gesägt und mit dem Buchstaben beschriftet. Vor dem Anfangen einmal durchzählen.')
  let e = y + 120
  if (zeilen.length) e = tabelle(o, 90, y + 120, 'Hölzer, Platten, Bahnen', [['Teil', 60], ['Bauteil', 330], ['Maß in cm', 170, 'end'], ['Länge', 180, 'end'], ['Stück', 90, 'end']], zeilen, { g: 19, zh: 32 })
  const x = zeilen.length ? 1000 : 90
  if (rechts.length) e = Math.max(e, tabelle(o, x, y + 120, 'Schrauben und Zubehör', [['Teil', 60], ['Was', 370], ['Stück', 80, 'end']], rechts, { g: 19, zh: 32 }))
  if (merk) e = liste(o, rechts.length || !zeilen.length ? 90 : 1000, rechts.length || !zeilen.length ? e + 40 : y + 120, merk[0], merk[1])
  return Math.max(e, y + 260) + 10
}

const geplant = (b) => ({ ...b, svg: b.svg.replace('aus dem Revit-Modell', 'aus der Planung, noch nicht aus Revit') })
/** Gemeinsamer Rahmen: f bekommt Auswahl und Zeichenhelfer und liefert die Bilder des Blatts */
const blattAus = (f) => (plan, exp) => {
  const o = [], step = exp.schritte.find((s) => s.id === (plan.stepId || plan.step.id)), lfd = new Map(exp.schritte.map((s) => [s.id, s.lfd ?? 0]))
  const H = new Map(), h = (b) => { if (!H.has(b)) H.set(b, huelle(b, exp)); return H.get(b) }
  const da = exp.bauteile.filter((b) => lfd.get(b.schritt) <= step.lfd && (b.lage || b.teile || b.profil))
  const ordnen = (l) => l.map(h).sort((p, q) => p.y - q.y || p.x - q.x)
  const im = (...r) => ordnen(da.filter((b) => b.schritt === step.id && r.includes(b.rolle))), bis = (...r) => ordnen(da.filter((b) => r.includes(b.rolle)))
  const wand = (id, ...r) => da.filter((b) => b.modul === id && r.includes(b.rolle)).map(h)
  /** Bauteile in ihrer Materialfarbe zeichnen */
  const male = (k, l, opt = {}) => { for (const r of [...new Set(l.map((q) => q.b.rolle))]) k.zeichne(l.filter((q) => q.b.rolle === r).map((q) => q.b), { farbe: FARBE[r] || HOLZ, vm: false, ...opt }); return k }
  const S = { o, exp, step, im, bis, wand, male, h, gel: exp.projekt.gelaende,
    /** Zweites Bild zur selben Nummer: ohne Nummernkreis */
    bild: (opt) => { const n = o.length, k = bild(o, exp, opt); if (opt.nr === '') o.splice(n, 2); return k },
    erde: (k, a, b, tief, achse = 'x', fest = 0) => poly(o, [[a, 0], [b, 0], [b, tief], [a, tief]].map(([u, t]) => k.p(achse === 'x' ? [u, fest, S.gel - t] : [fest, u, S.gel - t])), ...ERDE, 1.4),
    umriss: (k, fill = '#f6f1e8') => poly(o, [[0, 0], [L, 0], [L, B], [0, B]].map((q) => k.p([...q, 0])), fill, C.wand, 1.4),
    liste: (k, kopf, z, opt = {}) => liste(o, k.x1 + (opt.ab ?? 80), k.y0 + (opt.dy ?? 30), kopf, z, { haken: opt.haken }),
    paket: (opt) => ['Paket', (y, nr) => paket(o, exp, step, y, nr, opt)] }
  const Z = stapel(o, f(S))
  return geplant(blatt(o, Z.h, step, Z.tabs))
}
const ketteX = (k, xs, y, z, opt = {}) => { xs.slice(1).forEach((x, i) => k.mass([xs[i], y, z], [x, y, z], cm2(Math.round(x - xs[i])), { ab: -34, seite: -1, g: 17, ...opt })); return k }
const SEITEN = [['hinten', 'W1', ANSICHT.sued, ANSICHT.nord, 'Rückwand'], ['vorn', 'W2', ANSICHT.nord, ANSICHT.sued, 'Vorderwand'], ['links', 'W3', ANSICHT.ost, ANSICHT.west, 'linke Seite'], ['rechts', 'W4', ANSICHT.west, ANSICHT.ost, 'rechte Seite']]
/** Zu welcher Seite gehört ein Teil? Dünne Richtung entscheidet, sonst die Lage */
const seiteVon = (q) => { const dx = q.x1 - q.x0, dy = q.y1 - q.y0; if (Math.abs(dx - dy) > 60) return dx > dy ? (q.y > B / 2 ? 'hinten' : 'vorn') : q.x < L / 2 ? 'links' : 'rechts'; const a = { vorn: q.y, hinten: B - q.y, links: q.x, rechts: L - q.x }; return Object.keys(a).reduce((p, c) => (a[c] < a[p] ? c : p)) }
/** Ausschnitt einer Ansicht über ganze Seite */
const feld = (ans, rand, z0, z1) => { const e = [[0, 0, 0], [L, B, 0]].map(ans.p).map((q) => q[0]); return [Math.min(...e) - rand, z0, Math.max(...e) + rand, z1] }
const FERTIG = 'Fertig, wenn alles stimmt'

/* ── GB.02 ── */
const fundamente = blattAus(({ bild: b_, erde, im, bis, male, gel, liste: ls, umriss, paket: pk, o }) => {
  const fu = im('FUN'), f0 = fu[0], scb = im('SCB')[0], k0 = f0.z1, x = f0.x, y0 = f0.y, sch = k0 + 30
  return [
    ['Schnitt', (y, nr) => {
      const k = b_({ nr, t: 'Ein Fundament im Boden', sub: 'Schnitt durch die vordere linke Ecke. Alle acht sind gleich tief und gleich hoch.', y, ansicht: ANSICHT.sued, f: [x - 520, f0.z0 - 90, x + 520, sch + 90], w: 820, h: 860, x: 190, oben: 20 })
      erde(k, x - 520, x + 520, f0.z0 - 90 > 0 ? 0 : gel - f0.z0 + 90); male(k, [f0], { schnitt: -y0 }); male(k, [scb], { schnitt: -y0 })
      k.schnur([x - 520, 0, sch], [x + 520, 0, sch], { strich: '', w: 3 })
      k.mass([x - 200, 0, f0.z0], [x + 200, 0, f0.z0], '40', { ab: -30, seite: -1 }).mass([x - 150, 0, k0], [x + 150, 0, k0], '30', { ab: 22 })
      k.mass([x - 200, 0, f0.z0], [x - 200, 0, gel], `${cm(Math.round(gel - f0.z0))}  tief`, { ab: 60 }).mass([x + 174, 0, gel], [x + 174, 0, k0], cm(Math.round(k0 - gel)), { ab: -50 }).mass([x + 300, 0, k0], [x + 300, 0, sch], cm(sch - k0), { ab: -60 })
      k.hin([x - 360, 0, sch], -10, -34, 'Richtschnur').hin([x + 400, 0, gel], 50, -40, 'Gelände').hin([x - 162, 0, k0 - 120], -130, -20, 'Bretterrahmen', { chip: scb.b.buchstabe }).label([x, 0, (f0.z0 + gel) / 2], 'Beton', { g: 24, fett: true })
      ls(k, 'So wird es richtig', [['Loch mit geraden Wänden, unten eben', 'und festgestampft'], ['Rahmen steckt 5 cm in der Erde'], ['Oberkante mit dem Laser einstellen,', 'höchstens 3 mm Unterschied'], ['Der Beton muss bis zum Rahmen', 'in einem Guss hinauf'], ['Bei Frost nicht betonieren']])
      return k.y1 + 50
    }],
    ['Mischen', (y, nr) => {
      titel(o, String(nr), M, y + 40, 'Beton mischen', 'Immer ein ganzer Sack Zement je Mischung. Dafür braucht ihr zwei gleiche 10-Liter-Eimer, einen davon nur für Wasser.')
      const e = tabelle(o, 90, y + 120, 'Mengen', [['Zutat', 300], ['1 Mischung', 260, 'end'], ['je Loch', 190, 'end'], ['alle 8 Löcher', 200, 'end']], [['Zement, Sack 25 kg', '1 Sack', 'knapp 2 Säcke', '15 Säcke'], ['Kies 0/16', '8 volle Eimer', '15 Eimer', 'gut 2 Tonnen'], ['Wasser', '9 bis 12 Liter', 'rund 20 Liter', 'rund 170 Liter']], { g: 20, zh: 36 })
      const a = liste(o, 90, e + 40, 'So geht eine Mischung', [['9 Liter Wasser in den Mischer, dazu 4 Eimer Kies und den ganzen Sack Zement'], ['Die anderen 4 Eimer Kies dazu, 3 Minuten laufen lassen'], ['Ist er noch krümelig: in kleinen Schlucken nachgießen, nie über 12 Liter. Nasser Kies braucht weniger'], ['Richtig ist er, wenn er wie dicker Brei langsam von der Schaufel rutscht'], ['Innerhalb einer Stunde einfüllen, danach keinesfalls mit Wasser strecken']])
      const c = liste(o, 1120, y + 120, 'Kies holen', [['Lose vom Kieswerk, gut 2 Tonnen'], ['Mit einem 750-kg-Anhänger sind', 'das etwa 4 Fahrten. Nie überladen'], ['Kein Anhänger? Liefern lassen und', 'die Fracht vorher erfragen']])
      liste(o, 1120, c + 30, 'Schützt euch', [['Zement verätzt die Haut:', 'Handschuhe und Gummistiefel'], ['Brille auf, beim Einfüllen', 'des Zements auch Maske'], ['Spritzer sofort abwaschen']])
      return Math.max(a, c + 260) + 10
    }],
    ['Reihenfolge', (y, nr) => {
      const k = b_({ nr, t: 'Reihenfolge und Prüfliste', sub: 'Rot zuerst: die vier Ecken 1, 4, 5 und 8. Gleiche Nummern wie im Absteckplan.', y, ansicht: ANSICHT.oben, f: [-260, -260, L + 260, B + 260], w: 760, h: 560, x: 130, oben: 30 })
      umriss(k); male(k, fu)
      fu.forEach((q, i) => k.nr([q.x, q.y, 0], i + 1, { r: 18, fill: [0, 3, 4, 7].includes(i) ? C.vm : undefined }))
      ketteX(k, fu.slice(0, 4).map((q) => q.x), fu[0].y, 0, { ab: -56 }); k.mass([fu[0].x, fu[0].y, 0], [fu[4].x, fu[4].y, 0], cm(Math.round(fu[4].y - fu[0].y)), { ab: 54 }).label([L / 2, 300, 0], 'Türseite', { farbe: '#6b5a48' })
      ls(k, FERTIG, [['Acht Köpfe, alle gleich hoch'], ['Oben eben und glatt'], ['Nach 2 Tagen Rahmen abgenommen'], ['Nach 7 Tagen kommen die Balken'], ['Pflöcke und Schnüre weg']], { haken: true })
      return k.y1 + 90
    }], pk(),
  ]
})

/* ── GB.03 ── */
const balken = blattAus(({ bild: b_, erde, im, bis, male, gel, liste: ls, paket: pk }) => {
  const rb = im('RB'), db = im('DB').sort((a, b) => a.x - b.x), fu = bis('FUN'), bsh = im('BSH'), fwi = im('FWI'), aul = im('AUL'), fw = fwi.find((q) => q.y < 500 && q.x > 800), fx = fu.find((q) => Math.abs(q.x - fw.x) < 300 && q.y < 500), s1 = bsh.filter((q) => Math.abs(q.x - db[1].x) < 60 && q.y < 500)
  return [
    ['Plan', (y, nr) => {
      const k = b_({ nr, t: 'Balkenrost von oben', sub: 'Unten ist die Türseite. Grau sind die Betonköpfe unter den Balken.', y, ansicht: ANSICHT.oben, f: [-120, -120, L + 120, B + 120], w: 1180, h: 900, x: 190, oben: 40 })
      male(k, fu); male(k, [...rb, ...db]); male(k, bsh)
      db.forEach((q, i) => k.nr([q.x, 1500, 0], i + 1)); ketteX(k, [0, ...db.slice(1, -1).map((q) => q.x), L], 0, 0, { ab: -60 })
      k.mass([0, 0, 0], [L, 0, 0], `${cm(L)}  außen`, { ab: -112, seite: -1 }).mass([0, 0, 0], [0, B, 0], cm(B), { ab: 50 }).schnur([0, 0, 0], [L, B, 0], { farbe: AKZENT, strich: '10 8' }).label([3300, 2475, 0], `Diagonale ${cm(Math.round(Math.hypot(L, B)))} cm`, { farbe: AKZENT, fett: true, dy: -16 })
      k.hin([L - 20, 30, 0], 70, -60, 'Randbalken', { chip: rb[0].b.buchstabe }).hin([db[8].x, 2600, 0], 90, 0, 'Bodenbalken', { chip: db[0].b.buchstabe })
      return k.y1 + 140
    }],
    ['Auflager', (y, nr) => {
      const k = b_({ nr, t: 'Balken auf dem Fundament', sub: 'Schnitt durch die vordere Reihe. Links ist außen.', y, ansicht: ANSICHT.quer, f: [-240, gel - 120, 420, 40], w: 860, h: 640, x: 170, oben: 30 })
      erde(k, -240, 420, 120, 'y', fw.x); male(k, [fx], { schnitt: fw.x }); male(k, aul.filter((q) => Math.abs(q.x - fx.x) < 200 && q.y < 500), { schnitt: fx.x }); male(k, [rb[0]], { schnitt: fw.x }); male(k, [fw], { vm: true })
      k.mass([fw.x, 0, rb[0].z0], [fw.x, 0, rb[0].z1], '20', { ab: 40 }).mass([fw.x, 0, rb[0].z1], [fw.x, 60, rb[0].z1], '6', { ab: 28 }).mass([fw.x, 380, gel], [fw.x, 380, fx.z1], cm(Math.round(fx.z1 - gel)), { ab: -20 })
      k.hin([fw.x, 30, rb[0].z0 - 3], -140, 30, ['Streifen', '5 mm'], { chip: aul[0].b.buchstabe }).hin([fw.x, 62, rb[0].z0 + 60], 130, -40, ['4 Schrauben in den Balken,', '1 Betonschraube nach unten'], { chip: fw.b.buchstabe }).label([fw.x, 30, -120], 'Rand', { g: 17 })
      ls(k, 'Darauf achten', [['Balken außen genau auf Maß,', 'der Beton darf vorstehen'], ['Der Streifen trennt Holz und Beton,', 'nirgends direkt auflegen'], ['Spalt über 2 mm: zweiter Streifen'], ['Loch im Beton ausblasen, bevor', 'die Schraube hineinkommt']], { ab: 200 })
      return k.y1 + 30
    }],
    ['Balkenschuh', (y, nr) => {
      const d = db[1], k = b_({ nr, t: 'Ein Balkenschuh', sub: 'Von innen auf den Randbalken gesehen, Bodenbalken 2 ist durchgeschnitten.', y, ansicht: ANSICHT.nord, f: [-d.x - 260, -260, -d.x + 260, 40], w: 860, h: 520, x: 170, oben: 40 })
      male(k, [rb[0]]); male(k, s1, { vm: true }); male(k, [d], { schnitt: 2000 }); k.zeichne(im('BSN').filter((q) => Math.abs(q.x - d.x) < 90 && q.y < 200).map((q) => q.b), { art: 'jetzt' })
      const q = s1[0]
      k.mass([d.x0, 62, 0], [d.x1, 62, 0], '6', { ab: 26 }).mass([d.x0, 62, d.z0], [d.x0, 62, d.z1], '20', { ab: 190 }).mass([d.x1 + 20, 62, q.z0], [d.x1 + 20, 62, q.z1], cm(Math.round(q.z1 - q.z0)), { ab: 100 })
      ls(k, 'Nägel je Schuh', [['10 Kammnägel in den Randbalken:', '5 links, 5 rechts'], ['5 Kammnägel in den Bodenbalken:', '3 auf einer Seite, 2 auf der anderen'], ['Auflage des Schuhs bündig mit der', 'Unterkante des Randbalkens'], ['In den vier Ecken: Schuhe mit', `Lappen nach innen (${bsh.find((e) => /I60/.test(e.b.material)).b.buchstabe})`]])
      return k.y1 + 30
    }], pk(),
  ]
})

/* ── GB.04 ── */
const leerrohr = blattAus((S) => {
  const lr = S.im('LRO')[0], wb = S.im('WBA')[0], zy = lr.b.teile.zyl, x = zy[0][0], yo = zy[zy.length - 1][4], zo = zy[zy.length - 1][5], tief = zy[0][2], g = S.gel
  return [
    ['Schnitt', (y, nr) => {
      const k = S.bild({ nr, t: 'Schnitt durch den Graben', sub: 'Von der Seite, links ist draußen. Das Rohr läuft unter dem vorderen Randbalken hindurch.', y, ansicht: ANSICHT.quer, f: [-1100, g - 720, 620, 120], w: 1000, h: 700, x: 190, oben: 40 })
      S.erde(k, -1100, 620, 720, 'y', x); poly(S.o, [[-1100, 100], [yo + 120, 100], [yo + 120, -130], [-1100, -130]].map(([a, t]) => k.p([x, a, tief + t])), '#eadfb8', '#a8973c', 1.2)
      S.male(k, [...S.bis('RB'), ...S.bis('DB').filter((q) => q.x > x && q.x < x + 400)], { schnitt: x }); S.male(k, [lr], { vm: true }); S.male(k, [wb])
      k.mass([x, -1000, tief], [x, -1000, g], `${cm(Math.round(g - tief))}  tief`, { ab: -30 }).mass([x, -520, wb.z1], [x, -520, g], cm(Math.round(g - wb.z0)), { ab: -30 }).mass([x, 0, zo], [x, yo, zo], cm2(yo), { ab: 30 }).mass([x, yo + 25, -22], [x, yo + 25, zo], cm(zo + 22), { ab: -60 })
      k.hin([x, -300, wb.z1], 60, -70, 'Warnband', { chip: wb.b.buchstabe }).hin([x, -700, tief], -20, 90, 'Sand, je 10 cm unter und über dem Rohr').hin([x, yo + 20, -330], 110, 30, 'Leerrohr', { chip: lr.b.buchstabe }).hin([x, 30, -120], -130, -40, 'Randbalken')
      return k.y1 + 70
    }],
    ['Lage', (y, nr) => {
      const k = S.bild({ nr, t: 'Wo das Rohr hochkommt', sub: 'Von oben auf die Balken. Siebtes Feld von links, zwischen zwei Fundamenten.', y, ansicht: ANSICHT.oben, f: [-60, -700, L + 60, 1300], w: 940, h: 400, x: 150, oben: 30 })
      S.male(k, [...S.bis('FUN'), ...S.bis('RB'), ...S.bis('DB')]); S.male(k, [lr], { vm: true }); k.mass([0, 0, 0], [x, 0, 0], cm2(x), { ab: -60, seite: -1 }).nr([x, yo, 0], 'R', { r: 15, fill: C.vm }).label([x, -600, 0], 'zum Haus', { dx: -70 })
      S.liste(k, FERTIG, [['Rohr im weiten Bogen, nirgends geknickt'], ['Zugband schaut an beiden Enden heraus'], ['Ende verschlossen und festgebunden'], ['Foto mit Maßband gemacht'], ['Warnband 30 cm unter dem Gelände']], { haken: true })
      return k.y1 + 90
    }],
    S.paket({ merk: ['Vorher mit der Elektrofachkraft klären', [['Kabel: meist NYY-J 3 × 2,5, bei langen', 'Wegen dicker'], ['Absicherung im Haus'], ['Welche Arbeiten ihr selbst macht'], ['Ob ein Netzwerkkabel mit soll']]] }),
  ]
})

/* ── GB.05 ── */
const bodenDaemmung = blattAus(({ bild: b_, erde, im, bis, male, gel, liste: ls, paket: pk }) => [
  ['Schnitt', (y, nr) => {
    const db = bis('DB').sort((a, b) => a.x - b.x), c = -1500, k = b_({ nr, t: 'Ein Feld im Schnitt', sub: 'Von vorn gesehen, zwischen Bodenbalken 2 und 3. Alles kommt von oben hinein.', y, ansicht: ANSICHT.sued, f: [db[1].x0 - 60, gel - 60, db[2].x1 + 60, 60], w: 1000, h: 560, x: 170, oben: 40 })
    erde(k, db[1].x0 - 60, db[2].x1 + 60, 60); male(k, [db[1], db[2]], { schnitt: c }); male(k, im('DGF'), { schnitt: c }); male(k, im('UDB'), { schnitt: c }); male(k, im('NGI'), { schnitt: c })
    k.mass([db[1].x1, 0, -22], [db[2].x0, 0, -22], `${cm2(db[2].x0 - db[1].x1)}  Feld`, { ab: 34 }).mass([db[2].x1, 0, gel], [db[2].x1, 0, db[2].z0], `${cm(Math.round(db[2].z0 - gel))} Luft`, { ab: -40 }).label([(db[1].x + db[2].x) / 2, 0, -120], 'Dämmung, 20 cm', { fett: true })
    k.hin([db[1].x1 + 120, 0, db[1].z0 + 3], -60, 70, 'Bahn', { chip: 'BA' }).hin([db[1].x1 + 260, 0, db[1].z0 - 1], 60, 80, 'Gitter, ganz unten', { chip: 'SQ' })
    return k.y1 + 40
  }],
  ['Felder', (y, nr) => {
    const k = b_({ nr, t: 'Acht Felder, drei Platten je Feld', sub: 'Von oben. In jedem Feld: 1 Gitter, 1 Bahn, 3 Dämmplatten.', y, ansicht: ANSICHT.oben, f: [-60, -60, L + 60, B + 60], w: 800, h: 620, x: 130, oben: 20 }), dg = im('DGF')
    male(k, dg); male(k, [...bis('RB'), ...bis('DB')]); [...new Set(dg.map((q) => Math.round(q.x)))].sort((a, b) => a - b).forEach((x, i) => k.nr([x, B / 2, 0], i + 1))
    ls(k, FERTIG, [['Gitter liegt überall flach, nirgends', 'ein Loch für Mäuse'], ['Bahn an allen vier Rändern', 'hochgezogen und getackert'], ['Dämmung ohne Lücken, nicht gestopft'], ['Nichts steht über die Balken'], ['Plane liegt bereit, falls es regnet']], { haken: true })
    return k.y1 + 30
  }], pk(),
])

/* ── Verlegeplan von oben, für Boden, Dachplatten, Dachdämmung ── */
const verlege = (S, { t, sub, l, vor = [], rand = 0, von = -60, bis: bis_ = B + 60, z = 0, unter, reihen = [] }) => ['Verlegeplan', (y, nr) => {
  const k = S.bild({ nr, t, sub, y, ansicht: ANSICHT.oben, f: [-rand - 60, von, L + rand + 60, bis_], w: 1180, h: 960, x: 190, oben: 40 })
  S.male(k, vor); S.male(k, l)
  l.forEach((q, i) => { k.nr([q.x, q.y, z], i + 1); k.label([q.x, q.y, z], `${cm2(Math.round(q.x1 - q.x0))} × ${cm2(Math.round(q.y1 - q.y0))}`, { dy: 30, g: q.x1 - q.x0 < 700 ? 13 : 16 }) })
  if (reihen.length) reihen.slice(1).forEach((r, i) => k.mass([-rand, reihen[i], z], [-rand, r, z], cm2(Math.round(r - reihen[i])), { ab: 36, g: 16 }))
  k.mass([-rand, von + 60, z], [L + rand, von + 60, z], cm(L + 2 * rand), { ab: -34, seite: -1 }); k.label([L / 2, von + 60, z], 'Türseite', { dy: 78, farbe: '#6b5a48' })
  if (unter) text(S.o, 190, k.y1 + 116, unter, { g: 19 })
  return k.y1 + 130
}]
const reihenVon = (l) => [...new Set(l.flatMap((q) => [Math.round(q.y0), Math.round(q.y1)]))].sort((a, b) => a - b).filter((v, i, a) => !i || v - a[i - 1] > 40)

const osbBoden = blattAus((S) => {
  const pl = S.im('DBL'), db = S.bis('DB').sort((a, b) => a.x - b.x)
  return [
    verlege(S, { t: '15 Platten in sechs Reihen', sub: 'Nummern = Reihenfolge. Jeder kurze Stoß liegt auf einem Bodenbalken.', l: pl, reihen: reihenVon(pl), unter: 'Maße in cm, sichtbare Fläche. Die Platten der letzten Reihe sind schmaler.' }),
    ['Schrauben', (y, nr) => {
      const a = pl[0], k = S.bild({ nr, t: 'Schrauben und Leim', sub: 'Platte 1 von oben. Gestrichelt sind die Balken darunter.', y, ansicht: ANSICHT.oben, f: [-60, -60, a.x1 + 60, a.y1 + 120], w: 1000, h: 420, x: 150, oben: 60 })
      S.male(k, [a]); for (const d of db.filter((d) => d.x < a.x1 + 40)) for (const x of [d.x0, d.x1]) k.schnur([x, 0, 0], [x, a.y1, 0], { strich: '8 7', w: 1.4, farbe: '#8a5a1c' })
      k.zeichne(S.im('OBS').filter((q) => q.y < a.y1 && q.x < a.x1).map((q) => q.b), { art: 'jetzt' }).schnur([0, a.y1, 0], [a.x1, a.y1, 0], { strich: '', w: 6 })
      const ys = S.im('OBS').filter((q) => Math.abs(q.x - 625) < 60 && q.y < a.y1 || q.x < 1300)[0]?.b.teile.zyl.map((z) => z[1]).sort((p, q) => p - q) || [], u = [...new Set(ys.map(Math.round))]
      if (u.length > 1) k.mass([625, u[0], 0], [625, u[1], 0], cm(u[1] - u[0]), { ab: -24 })
      ketteX(k, [0, 625, 1250, 1875, 2500].filter((x) => x <= a.x1 + 5), 0, 0); k.hin([a.x1 - 500, a.y1, 0], -60, -50, 'Leim in die ganze Nut')
      S.liste(k, FERTIG, [['Jede Fuge geleimt und dicht'], ['Auf jedem Balken alle 12,5 cm', 'eine Schraube'], ['Außen bündig mit den Balken'], ['Plane drüber, bis das Dach drauf ist']], { haken: true })
      return k.y1 + 80
    }], S.paket(),
  ]
})

/* ── GI.01 ── */
const plattenInnen = blattAus((S) => {
  const P = S.im('PI'), N = S.im('OSN'); let n = 0
  const je = SEITEN.map(([s, id, ans, , name]) => { const l = P.filter((q) => q.b.modul === 'GI' && seiteVon(q) === s).sort((a, b) => a.x - b.x || a.y - b.y); return { s, id, ans, name, l, nrn: l.map(() => ++n) } })
  return [...[[je[0], je[1]], [je[2], je[3]]].map((paar, pi) => [pi ? 'Seiten' : 'Vorn und hinten', (y0, nr) => {
    let e = y0
    for (const [i, w] of paar.entries()) {
      const k = S.bild({ nr: i ? '' : nr, t: `${w.name[0].toUpperCase()}${w.name.slice(1)}, von innen`, sub: 'Nummer = Aufkleber auf der Platte. Gestrichelt: die Ständer dahinter.', y: e, ansicht: w.ans, f: feld(w.ans, 40, -40, 2560), w: 1040, h: 520, x: 190, oben: 20 })
      S.male(k, w.l)
      for (const q of S.wand(w.id, 'ES', 'AS', 'ST', 'KS', 'TR')) k.schnur([q.x, q.y, 60], [q.x, q.y, q.z1], { strich: '6 8', w: 1.2, farbe: '#8a5a1c' })
      w.l.forEach((q, j) => { const m = [q.x, q.y, 1250], breit = Math.max(q.x1 - q.x0, q.y1 - q.y0); k.nr(m, w.nrn[j]); k.label(m, `${cm2(Math.round(breit))} breit`, { dy: 32, g: 16 }) })
      const q = w.l.reduce((a, b) => (Math.min(w.ans.p([b.x0, b.y0, 0])[0], w.ans.p([b.x1, b.y1, 0])[0]) < Math.min(w.ans.p([a.x0, a.y0, 0])[0], w.ans.p([a.x1, a.y1, 0])[0]) ? b : a)), li = w.ans.p([q.x0, q.y0, 0])[0] < w.ans.p([q.x1, q.y1, 0])[0], e0 = li ? [q.x0, q.y0] : [q.x1, q.y1]; k.mass([...e0, q.z0], [...e0, q.z1], cm(Math.round(q.z1 - q.z0)), { ab: 56 })
      e = k.y1 + 20
    }
    return e
  }]), ['Nageln', (y, nr) => {
    const w = je[0], a = w.l[0], k = S.bild({ nr, t: 'Nägel in Platte 1', sub: 'Am Rand alle 10 cm, auf den Ständern dazwischen alle 20 cm.', y, ansicht: w.ans, f: [a.x0 - 60, a.z0 - 60, a.x1 + 60, a.z1 + 60], w: 560, h: 860, x: 170, oben: 60 })
    S.male(k, [a]); k.zeichne(N.filter((q) => seiteVon({ ...q, x0: 0, x1: 0, y0: 0, y1: 0 }) === 'hinten' && q.x < a.x1).map((q) => q.b), { art: 'jetzt' })
    k.mass([a.x0, a.y0, a.z1], [a.x1, a.y0, a.z1], cm(Math.round(a.x1 - a.x0)), { ab: 30 }).mass([a.x0, a.y0, 0], [a.x0, a.y0, a.z0], '1', { ab: 40 })
    S.liste(k, FERTIG, [['Unten 1 cm Fuge, dort kommt', 'später das Klebeband hin'], ['Jeder Stoß liegt mittig auf', 'einem Ständer'], ['Nägel mindestens 1 cm vom', 'Plattenrand entfernt'], ['Nagelköpfe bündig, keiner', 'durchgeschlagen'], ['Erst jetzt die Stützen abbauen']], { haken: true, ab: 120 })
    return k.y1 + 30
  }], S.paket({ merk: ['Gut zu wissen', [['Die Löcher für Türen und Fenster', 'sind schon gesägt'], ['Die schöne Seite zeigt in den Raum,', 'der Stempel nach außen']] ] })]
})

/* ── Dach ── */
const sparren = blattAus((S) => {
  const sp = S.im('SP').sort((a, b) => a.x - b.x), fh = S.im('FUH'), m = sp[3], tp = (id) => S.wand(id, 'TP'), c = m.x
  const knoten = (k, vorn) => { S.male(k, [...S.wand(vorn ? 'W2' : 'W1', 'TP', 'ST', 'KS', 'ES', 'AS')], { schnitt: c }); S.male(k, [m], { schnitt: c }); k.zeichne(S.im('SPS').filter((q) => Math.abs(q.x - c) < 20).map((q) => q.b), { art: 'jetzt' }) }
  return [
    ['Plan', (y, nr) => {
      const k = S.bild({ nr, t: '11 Sparren von oben', sub: 'Unten ist die Türseite. Zwischen den Sparren stehen Füllhölzer über Vorder- und Rückwand.', y, ansicht: ANSICHT.oben, f: [-120, sp[0].y0 - 60, L + 120, sp[0].y1 + 60], w: 1180, h: 980, x: 190, oben: 40 })
      S.umriss(k); S.male(k, [...fh, ...sp]); sp.forEach((q, i) => k.nr([q.x, 1700 + (i % 2) * 220, 0], i + 1))
      ketteX(k, [0, ...sp.map((q) => Math.round(q.x)), L], sp[0].y0, 0, { g: 15 })
      k.mass([0, sp[0].y0, 0], [0, 0, 0], cm(Math.round(-sp[0].y0)), { ab: 40 }).mass([0, 0, 0], [0, B, 0], cm(B), { ab: 40 }).mass([0, B, 0], [0, sp[0].y1, 0], cm(Math.round(sp[0].y1 - B)), { ab: 40 })
      k.hin([sp[10].x, 2600, 0], 80, -40, 'Sparren', { chip: sp[0].b.buchstabe }).hin([fh[fh.length - 1].x, fh[fh.length - 1].y, 0], 150, -70, 'Füllholz', { chip: fh[0].b.buchstabe })
      return k.y1 + 80
    }],
    ['Vorn', (y, nr) => {
      const k = S.bild({ nr, t: 'Sparren auf der Vorderwand', sub: 'Schnitt durch Sparren 4. Links ist draußen.', y, ansicht: ANSICHT.quer, f: [sp[0].y0 - 60, 2280, 420, 2740], w: 980, h: 520, x: 170, oben: 40 })
      knoten(k, true); k.mass([c, sp[0].y0, 2500], [c, 0, 2500], `${cm(Math.round(-sp[0].y0))}  Überstand`, { ab: -50, seite: -1 }).mass([c, 0, 2300], [c, T, 2300], '16', { ab: -10, seite: -1 }).hin([c, 80, 2640], 120, -50, 'Schraube 8 × 220', { chip: S.im('SPS')[0].b.buchstabe }).label([c, 300, 2590], 'Sparren')
      S.liste(k, 'Je Auflager', [['1 Schraube 8 × 220 senkrecht', 'durch den Sparren ins Rähm'], ['Sparren 1 und 11 dazu', '3 Schrauben in die Seitenwand'], ['Ein Sparren wiegt 19 kg:', 'zu zweit hinauflegen']])
      return k.y1 + 50
    }],
    ['Hinten', (y, nr) => {
      const k = S.bild({ nr, t: 'Sparren auf der Rückwand', sub: 'Schnitt durch Sparren 4. Rechts ist draußen.', y, ansicht: ANSICHT.quer, f: [B - 420, 2200, sp[0].y1 + 60, 2660], w: 980, h: 520, x: 170, oben: 40 })
      knoten(k, false); k.mass([c, B, 2380], [c, sp[0].y1, 2380], `${cm(Math.round(sp[0].y1 - B))}  Überstand`, { ab: -30, seite: -1 }).label([c, B - 330, 2500], 'Sparren')
      S.liste(k, FERTIG, [['Alle Sparren auf ihrem Strich'], ['Köpfe vorn in einer Linie,', 'Schnur spannen'], ['Füllhölzer dicht, oben eben', 'mit den Sparren'], ['Kleiner Spalt unter den hinteren', 'Füllhölzern ist gewollt']], { haken: true })
      return k.y1 + 40
    }], S.paket(),
  ]
})
const dachplatten = blattAus((S) => {
  const pl = S.im('DBL').sort((a, b) => Math.round((a.y - b.y) / 100) || a.x - b.x), q0 = pl[0], ue = Math.round(-Math.min(...pl.map((q) => q.x0)))
  return [
    verlege(S, { t: '21 Platten auf dem Dach', sub: 'Von oben, Nummern = Reihenfolge. Vorn anfangen und nach hinten arbeiten.', l: pl, rand: ue, von: q0.y0 - 60, bis: Math.max(...pl.map((q) => q.y1)) + 60, reihen: reihenVon(pl) }),
    ['Rand', (y, nr) => {
      const c = -1500, sp = S.bis('SP').sort((a, b) => a.x - b.x), k = S.bild({ nr, t: 'Überstand an der Seite', sub: 'Von vorn gesehen, linke Dachkante.', y, ansicht: ANSICHT.sued, f: [-ue - 60, 2420, 760, 2720], w: 980, h: 420, x: 170, oben: 40 })
      S.male(k, sp, { schnitt: c }); S.male(k, pl, { schnitt: c }); const z = pl.find((q) => q.y0 < 1500 && q.y1 > 1500)
      k.mass([-ue, 0, z.z], [0, 0, z.z], cm(ue), { ab: 50 }).hin([-ue / 2, 0, z.z], -10, 100, 'nie betreten').hin([sp[2].x, 0, z.z0 - 60], 90, 60, 'Sparren')
      S.liste(k, FERTIG, [['Jeder Stoß auf einer Sparrenmitte'], ['Auf jedem Sparren alle 12,5 cm', 'eine Schraube 5 × 60'], ['Schöne Seite nach unten'], ['Von innen schaut keine', 'Schraube heraus'], ['Bis zur Folie abgedeckt']], { haken: true })
      return k.y1 + 40
    }],
    ['Sicherung', (y, nr) => {
      const v = -414, h = 3964, m = (v + h) / 2, a = [2500, v, 0], r = 3200, k = S.bild({ nr, t: 'So weit reicht das Halteseil', sub: 'Von oben. Schlinge vorn: Ihr arbeitet nur auf der grünen Fläche hinter der Mittellinie.', y, ansicht: ANSICHT.oben, f: [-ue - 60, v - 60, L + ue + 60, h + 60], w: 1000, h: 820, x: 170, oben: 40 })
      const w0 = Math.acos((m - v) / r), bogen = [...Array(25)].map((_, i) => { const w = -w0 + 2 * w0 * i / 24; return [a[0] + r * Math.sin(w), v + r * Math.cos(w), 0] })
      poly(S.o, [[-ue, v, 0], [L + ue, v, 0], [L + ue, h, 0], [-ue, h, 0]].map(k.p), '#f6f1e8', C.wand, 2); poly(S.o, [[-ue, v, 0], [L + ue, v, 0], [L + ue, m, 0], [-ue, m, 0]].map(k.p), '#f3d9d0', 'none', 0); poly(S.o, bogen.map(k.p), '#cfe3c4', '#4c7a3a', 2)
      k.schnur([-ue, m, 0], [L + ue, m, 0], { strich: '12 8', w: 3 }).schnur(a, [2500, v + r, 0], { strich: '', w: 5 }); k.nr(a, 1)
      const q = bogen[24]; k.mass([2500, v + r, 0], [2500, h, 0], cm(Math.round(h - v - r)), { ab: 0 }).mass(q, [L + ue, m, 0], cm(Math.round(L + ue - q[0])), { ab: 0 })
      k.label([2500, m, 0], 'Mittellinie', { dy: -12, g: 18 }).label([900, 700, 0], 'hier nicht arbeiten', { g: 19, farbe: '#9a3b22' }).label([3350, 2250, 0], 'hier arbeiten', { g: 19, farbe: '#2f5a22' }).label([800, 3500, 0], 'Ecken: von der Leiter', { g: 18 }).label([1900, 200, 0], 'Seil 3,2 m', { g: 18 })
      S.liste(k, 'Jedes Mal, bevor ihr hochgeht', [['Schlinge um den mittleren Sparren (1)'], ['Seil auf 3,2 m, Versteller gesperrt'], ['Auf der Leiter einhaken, dann erst', 'übersteigen'], ['Trocken, kein Wind, nie allein'], ['Für die vordere Hälfte: absteigen,', 'Schlinge hinten anlegen'], ['Jede Person hat ihr eigenes Seil']], { haken: true })
      return k.y1 + 60
    }], S.paket(),
  ]
})
const dachDaemmung = blattAus((S) => {
  const pi = S.im('PIR').sort((a, b) => a.x - b.x || a.y - b.y), rh = S.im('DRH'), ue = Math.round(-Math.min(...rh.map((q) => q.x0))), y0 = Math.min(...rh.map((q) => q.y0)), y1 = Math.max(...rh.map((q) => q.y1))
  return [
    ['Plan', (y, nr) => {
      const k = S.bild({ nr, t: 'Randhölzer und Dämmplatten', sub: 'Von oben. Erst das Kantholz rundum, dann die Platten Streifen für Streifen von links.', y, ansicht: ANSICHT.oben, f: [-ue - 60, y0 - 60, L + ue + 60, y1 + 60], w: 1180, h: 980, x: 190, oben: 40 })
      S.male(k, [...rh, ...pi]); pi.forEach((q, i) => k.nr([q.x, q.y, 0], i + 1, { r: 13 }))
      k.mass([-ue, y0, 0], [L + ue, y0, 0], cm(L + 2 * ue), { ab: -36, seite: -1 }).mass([-ue, y0, 0], [-ue, y1, 0], cm(Math.round(y1 - y0)), { ab: 40 }).hin([L + ue - 30, 900, 0], 60, -40, 'Randholz', { chip: rh[0].b.buchstabe })
      return k.y1 + 70
    }],
    ['Schichten', (y, nr) => {
      const c = 1250, k = S.bild({ nr, t: 'Dachrand vorn im Schnitt', sub: 'Schnitt durch einen Sparren, links ist draußen.', y, ansicht: ANSICHT.quer, f: [y0 - 60, 2480, y0 + 620, 2880], w: 980, h: 560, x: 170, oben: 40 })
      for (const r of [['SP'], ['DBL'], ['DRH'], ['PIR']]) S.male(k, S.bis(...r).filter((q) => q.b.modul === 'GD'), { schnitt: c + 5 }); S.male(k, S.im('DSP'), { schnitt: c + 5 })
      k.zeichne(S.im('DRS').filter((q) => q.y < 0).map((q) => q.b), { art: 'jetzt', schnitt: c })
      const d = pi.find((q) => q.y0 < 0), r = rh.find((q) => q.y < 0)
      k.mass([c, r.y0, r.z1], [c, r.y1, r.z1], '6', { ab: 30 }).hin([c, d.y0 + 300, d.z], 220, -30, 'Dämmung 12 cm', { chip: pi[0].b.buchstabe }).hin([c, d.y0 + 380, d.z0], 190, 60, 'Dampfsperre auf der Platte', { chip: 'SG' })
      return k.y1 + 40
    }], ['Prüfen', (y, nr) => { titel(S.o, String(nr), M, y + 40, 'Prüfliste', 'Bevor die Folie draufkommt.'); return liste(S.o, 90, y + 110, FERTIG, [['Dampfsperre ohne Falten, Stöße 10 cm überlappt und angerieben'], ['Randhölzer bündig mit den Plattenkanten, vorn und hinten in jeden Sparren geschraubt'], ['Dämmplatten dicht gestoßen, Querfugen versetzt'], ['Fugen über 2 mm ausgeschäumt und eben abgeschnitten'], ['Oberfläche trocken, sauber und ohne Kanten']], { haken: true }) }], S.paket(),
  ]
})
const dachfolie = blattAus((S) => {
  const c = 1250, da = S.bis('SP', 'DBL', 'DRH', 'PIR', 'AFL', 'DFO', 'RBL', 'RHT', 'RIN').filter((q) => q.b.modul === 'GD'), ri = S.im('RIN')[0], ha = S.im('RHT').sort((a, b) => a.x - b.x), fo = S.im('DFO')[0]
  const schichten = (k, x) => { for (const r of ['SP', 'DBL', 'DRH', 'PIR', 'AFL', 'DFO', 'RBL']) S.male(k, da.filter((q) => q.b.rolle === r), { schnitt: x }) }
  return [
    ['Traufe', (y, nr) => {
      const y1 = ri.y1, k = S.bild({ nr, t: 'Hinten: Rinne unter dem Traufblech', sub: 'Schnitt durch einen Sparren, rechts ist draußen. Das Wasser läuft über das Blech in die Rinne.', y, ansicht: ANSICHT.quer, f: [y1 - 620, 2380, y1 + 60, 2780], w: 980, h: 560, x: 170, oben: 40 })
      schichten(k, c + 5); S.male(k, [ri], { schnitt: c + 5 }); S.male(k, [ha.reduce((p, q) => (Math.abs(q.x - c) < Math.abs(p.x - c) ? q : p))])
      k.hin([c, ri.y, ri.z0 + 4], 40, 70, 'Rinne', { chip: ri.b.buchstabe }).hin([c, fo.y1 - 200, fo.z0 + 7], -60, -60, 'Dachfolie', { chip: fo.b.buchstabe })
      S.liste(k, 'Reihenfolge', [['Traufblech auf das Randholz'], ['Halter, erster und letzter zuerst'], ['Folie über das Blech kleben'], ['Rinne in die Halter drehen']], { ab: 60 })
      return k.y1 + 60
    }],
    ['Dachrand', (y, nr) => {
      const k = S.bild({ nr, t: 'Vorn: Latte als kleine Stufe', sub: 'Schnitt durch einen Sparren, links ist draußen. Links und rechts am Dach genauso.', y, ansicht: ANSICHT.quer, f: [fo.y0 - 120, 2480, fo.y0 + 560, 2900], w: 980, h: 600, x: 170, oben: 40 }), a = S.im('AFL').find((q) => q.y < 0)
      schichten(k, c + 5); k.hin([c, a.y, a.z], 160, -60, ['Latte 3 × 5, beim Kleben die', 'Folie mit hochziehen'], { chip: a.b.buchstabe }); const r = S.im('RBL').find((q) => q.y < 0 && q.x1 - q.x0 > 3000); k.hin([c, r.y0, r.z], -10, 130, 'Randblech', { chip: r.b.buchstabe })
      S.liste(k, FERTIG, [['Folie ohne Falten und Blasen'], ['Blech alle 30 cm mit Dichtschraube', 'befestigt'], ['Ecken überlappt und abgedichtet'], ['Wassertest mit dem Schlauch:', 'innen bleibt alles trocken']], { haken: true })
      return k.y1 + 40
    }],
    ['Halter', (y, nr) => {
      const k = S.bild({ nr, t: `${ha.length} Rinnenhalter`, sub: 'Von hinten gesehen, das Fallrohr sitzt rechts am Studio, also hier links.', y, ansicht: ANSICHT.nord, f: [-L - 320, 2380, 320, 2760], w: 1300, h: 200, x: 130, oben: 60 })
      S.male(k, [ri]); S.male(k, ha); ha.forEach((q, i) => k.nr([q.x, q.y1, q.z], i + 1, { r: 13 })); ketteX(k, ha.map((q) => Math.round(q.x)).sort((a, b) => a - b), ri.y1, 2400, { g: 15 })
      text(S.o, 130, k.y1 + 70, 'Von Halter 1 bis zum letzten fällt die Rinne 1,5 cm zum Fallrohr hin. Eine gespannte Schnur gibt die Höhe der mittleren vor.', { g: 19 })
      return k.y1 + 84
    }], S.paket(),
  ]
})

/* ── Ansichten von außen, zwei je Bild ── */
const aussen = (S, { t, sub, teile, vor = () => [], nr: nummern = true, mehr = () => {}, z0 = -300, z1 = 2800, rand = 220 }) => {
  let n = 0
  const je = SEITEN.map(([s, id, , ans, name]) => { const l = teile.filter((q) => seiteVon(q) === s).sort((a, b) => Math.round(a.z / 200) - Math.round(b.z / 200) || ans.p([a.x, a.y, 0])[0] - ans.p([b.x, b.y, 0])[0]); return { s, id, ans, name, l, erste: n, ende: (n += l.length) } })
  return [[je[0], je[2]], [je[1], je[3]]].map((paar, pi) => [pi ? 'Vorn und rechts' : 'Hinten und links', (y0, nr) => {
    let e = y0
    for (const [i, w] of paar.entries()) {
      const k = S.bild({ nr: i ? '' : nr, t: `${w.name[0].toUpperCase()}${w.name.slice(1)}: ${t}`, sub, y: e, ansicht: w.ans, f: feld(w.ans, rand, z0, z1), w: 1180, h: 640, x: 190, oben: 20 })
      S.male(k, vor(w)); S.male(k, w.l)
      if (nummern) w.l.forEach((q, j) => { const schmal = Math.min(Math.max(q.x1 - q.x0, q.y1 - q.y0), q.z1 - q.z0) * k.s < 24; k.nr([q.x, q.y, q.z], w.erste + j + 1, { r: schmal ? 9 : 14 }) })
      mehr(k, w); e = k.y1 + 30
    }
    return e
  }])
}
const wandDaemmung = blattAus((S) => {
  const z = S.im('ZLA').find((q) => seiteVon({ ...q, x0: 0, x1: 0, y0: 0, y1: 0 }) === 'vorn' && q.x < 500) || S.im('ZLA')[0]
  return [
    ['Zuglasche', (y, nr) => {
      const k = S.bild({ nr, t: 'Zuglasche an der Ecke', sub: 'Von vorn auf die linke Ecke gesehen. Die Lasche hält Wand und Boden bei Sturm zusammen.', y, ansicht: ANSICHT.sued, f: [-60, -260, 420, 340], w: 620, h: 760, x: 190, oben: 30 })
      S.male(k, [...S.bis('RB').slice(0, 1), ...S.bis('DBL').filter((q) => q.b.modul === 'GB' && q.y < 400), ...S.wand('W2', 'BP', 'ES', 'AS')]); S.male(k, [z]); k.zeichne([z.b], { art: 'jetzt', farbe: STAHL, vm: true })
      k.mass([z.x0, 0, z.z0], [z.x0, 0, z.z1], cm(Math.round(z.z1 - z.z0)), { ab: 50 }).mass([z.x0, 0, z.z1], [z.x1, 0, z.z1], '6', { ab: 26 }).hin([300, 0, -11], 130, 30, 'Kante der OSB-Platte: kein Nagel').hin([300, 0, -120], 130, 40, 'Randbalken').hin([300, 0, 30], 130, -40, 'Schwelle')
      S.liste(k, 'Je Lasche', [['8 Kammnägel in den Balken'], ['8 Kammnägel in den Ständer'], ['Acht Laschen: an jeder Ecke zwei']], { ab: 420, dy: 40 })
      return k.y1 + 30
    }],
    ...aussen(S, { t: 'Dämmplatten', sub: 'Von außen gesehen. Nummer = Aufkleber auf der Platte.', teile: S.im('DGF'), vor: (w) => S.wand(w.id, ...WANDHOLZ), z0: -40, z1: 2560, rand: 60 }), S.paket(),
  ]
})
const holzfaser = blattAus((S) => [
  ...aussen(S, { t: 'Holzfaserplatten', sub: 'Von außen gesehen, unten anfangen. Nummer = Aufkleber auf der Platte.', teile: S.im('PA'), vor: (w) => S.wand(w.id, ...WANDHOLZ), rand: 120 }),
  ['Schnitt', (y, nr) => {
    const c = 1250, k = S.bild({ nr, t: 'Wandfuß im Schnitt', sub: 'Schnitt durch einen Ständer der Rückwand, rechts ist draußen.', y, ansicht: ANSICHT.quer, f: [B - 300, -260, B + 160, 420], w: 620, h: 800, x: 190, oben: 30 }), p = S.im('PA').filter((q) => seiteVon(q) === 'hinten')
    S.male(k, [...S.bis('RB'), ...S.bis('DBL').filter((q) => q.b.modul === 'GB'), ...S.wand('W1', 'BP', 'ST'), ...S.bis('PI')], { schnitt: c - 10 }); S.male(k, p, { schnitt: c - 10 }); k.zeichne(S.im('HFK').map((q) => q.b), { art: 'jetzt', schnitt: c, tol: 20 })
    const u = Math.min(...p.map((q) => q.z0)); k.mass([c, B, 420], [c, B + 60, 420], '6', { ab: -40 }).hin([c, B + 30, u], 90, 20, 'bündig mit dem Randbalken').hin([c, B + 58, 200], 100, -40, 'Schraube 6 × 120', { chip: 'BI' })
    S.liste(k, FERTIG, [['Feder zeigt nach oben'], ['Stöße mindestens 30 cm versetzt'], ['Je Platte und Ständer 2 Schrauben'], ['Köpfe bündig, nicht eingedrückt'], ['Füllstücke zwischen den Sparren', 'rundum mit Dichtband']], { haken: true, ab: 330 })
    return k.y1 + 30
  }], S.paket(),
])

const oeffnungen = blattAus((S) => {
  const fr = S.im('FEN').sort((a, b) => a.x - b.x), teil = (q, r) => S.im(r).filter((e) => e.x > q.x0 - 80 && e.x < q.x1 + 80 && e.y > q.y0 - 80 && e.y < q.y1 + 80), t = fr[0], f = fr[2], alles = (k, q, opt) => { for (const r of ['FMB', 'FEN', 'FFL', 'FGL']) S.male(k, teil(q, r), opt) }
  return [
    ['Öffnungen', (y, nr) => {
      const k = S.bild({ nr, t: 'Glastür in der Vorderwand', sub: 'Von außen. Die Öffnung ist rundum 1,5 cm größer als der Rahmen.', y, ansicht: ANSICHT.sued, f: [t.x0 - 260, -60, t.x1 + 260, 2240], w: 560, h: 820, x: 190, oben: 20 })
      S.male(k, S.wand('W2', ...WANDHOLZ)); alles(k, t); k.mass([t.x0 - 15, 0, t.z1 + 15], [t.x1 + 15, 0, t.z1 + 15], `${cm(Math.round(t.x1 - t.x0 + 30))}  Öffnung`, { ab: 40 }).mass([t.x0, 0, t.z0], [t.x1, 0, t.z0], `${cm(Math.round(t.x1 - t.x0))}  Rahmen`, { ab: -40, seite: -1 }).mass([t.x0, 0, t.z0], [t.x0, 0, t.z1], cm(Math.round(t.z1 - t.z0)), { ab: 90 })
      const g = S.bild({ nr: '', t: '', sub: '', y, ansicht: ANSICHT.ost, f: [f.y0 - 260, 800, f.y1 + 260, 2240], w: 480, h: 620, x: 960, oben: 20 }); S.male(g, S.wand('W4', ...WANDHOLZ)); alles(g, f)
      g.mass([0, f.y0, f.z1], [0, f.y1, f.z1], cm(Math.round(f.y1 - f.y0)), { ab: 60 }).mass([0, f.y0, 0 + f.z0], [0, f.y0, f.z1], cm(Math.round(f.z1 - f.z0)), { ab: 90 }).label([0, f.y, f.z0], `Fenster, Unterkante ${cm(Math.round(f.z0))} cm über dem Boden`, { dy: 90 })
      return k.y1 + 90
    }],
    ['Schnitt', (y, nr) => {
      const z = -1000, k = S.bild({ nr, t: 'Türrahmen von oben', sub: 'Waagerechter Schnitt durch die linke Seite, oben ist innen.', y, ansicht: ANSICHT.oben, f: [t.x0 - 260, -110, t.x0 + 260, 200], w: 980, h: 600, x: 170, oben: 30 }), hh = 1000
      S.male(k, [...S.wand('W2', 'KS', 'TR'), ...S.bis('PI').filter((q) => q.y < 400), ...S.bis('PA').filter((q) => q.y < 100)], { schnitt: hh }); alles(k, t, { schnitt: hh }); k.zeichne(teil(t, 'FSR').map((q) => q.b), { art: 'jetzt' })
      k.mass([t.x0 - 15, 160, hh], [t.x0, 160, hh], '1,5', { ab: 24 }).hin([t.x0 - 6, 60, hh], 60, -130, 'Fugendichtband', { chip: 'CP' }).hin([t.x0 - 50, -30, hh], -20, 90, 'Holzfaser')
      S.liste(k, FERTIG, [['Rahmen außen bündig', 'mit den Ständern'], ['Lot und Waage an allen Seiten'], ['3 Schrauben je Seite'], ['Flügel bleibt halb offen stehen'], ['Innen ringsum abgeklebt']], { haken: true })
      return k.y1 + 30
    }], S.paket({ merk: ['Gut zu wissen', [['Flügel und Glas kommen fertig im Rahmen.', 'Zum Einbau den Flügel aushängen']] ] }),
  ]
})

/* ── Fassade ── */
const fassadenlatten = blattAus((S) => [
  ...aussen(S, { t: 'Latten', sub: 'Von außen. Jede Latte sitzt vor einem Ständer. Maße: Mitte zu Mitte.', teile: S.im('FLA'), vor: () => [], nr: false, mehr: (k, w) => {
    const lang = w.l.filter((q) => q.z1 - q.z0 > 2000), pos = (q) => w.ans.p([q.x, q.y, 0])[0], s = lang.sort((a, b) => pos(a) - pos(b))
    S.male(k, S.im('FLP').filter((q) => seiteVon(q) === w.s)); s.slice(1).forEach((q, i) => { const a = s[i]; if (pos(q) - pos(a) > 20) k.mass([a.x, a.y, a.z0], [q.x, q.y, a.z0], cm2(Math.round(pos(q) - pos(a))), { ab: -30 - (i % 2 && pos(q) - pos(a) < 260 ? 22 : 0), seite: -1, g: 15 }) })
  }, z0: -420 }),
  ['Schnitt', (y, nr) => {
    const la = S.im('FLA').filter((q) => seiteVon(q) === 'hinten' && q.z1 - q.z0 > 2000).sort((a, b) => a.x - b.x)[3], c = la.x, k = S.bild({ nr, t: 'Fuß der Fassade', sub: 'Schnitt durch eine Latte der Rückwand, rechts ist draußen.', y, ansicht: ANSICHT.quer, f: [B - 240, -280, B + 220, 420], w: 620, h: 820, x: 190, oben: 30 })
    S.male(k, [...S.bis('RB'), ...S.bis('DBL').filter((q) => q.b.modul === 'GB'), ...S.wand('W1', 'BP', 'ST'), ...S.bis('PI')], { schnitt: c }); S.male(k, [...S.bis('PA'), ...S.im('FLP').filter((q) => q.y > B), la], { schnitt: c }); k.zeichne(S.im('FLV').map((q) => q.b), { art: 'jetzt', schnitt: c, tol: 20 })
    k.mass([c, B + 60, 420], [c, B + 90, 420], '3', { ab: -40 }).hin([c, B + 75, -218], 90, 30, ['Lüftungsprofil,', 'schließt den Spalt unten'], { chip: 'CZ' }).hin([c, B + 88, 190], 100, -60, 'Schraube 6 × 140', { chip: 'DA' })
    S.liste(k, FERTIG, [['Alle 50 cm eine Schraube, sie', 'trifft den Ständer'], ['Alle Latten in einer Ebene'], ['Profil ringsum, keine Lücke', 'größer als 5 mm'], ['Oben bleibt Luft']], { haken: true, ab: 330 })
    return k.y1 + 30
  }], S.paket(),
])
const bretter = blattAus((S) => [
  ...aussen(S, { t: 'Lärchenbretter', sub: 'Von außen. Unten anfangen, die Fugen laufen ums ganze Studio auf gleicher Höhe.', teile: S.im('FPR'), vor: () => [], nr: false, z0: -320, z1: 2800, mehr: (k, w) => { const r = [...new Set(w.l.map((q) => Math.round(q.z0 / 10)))].length, u = w.l.reduce((p, q) => (q.z0 < p.z0 ? q : p)); k.label([w.l[0].x, w.l[0].y, u.z0], `${r} Reihen, ${w.l.length} Bretter`, { dy: 28, fett: true }) } }),
  ['Schnitt', (y, nr) => {
    const c = 1000, hi = S.im('FPR').filter((q) => seiteVon(q) === 'hinten').sort((a, b) => a.z - b.z), k = S.bild({ nr, t: 'Die ersten zwei Bretter', sub: 'Schnitt durch die Rückwand, rechts ist draußen.', y, ansicht: ANSICHT.quer, f: [B - 120, -280, B + 220, 140], w: 760, h: 840, x: 190, oben: 30 }), a = hi[0], z2 = hi.find((q) => q.z0 > a.z0 + 50)
    S.male(k, [...S.bis('RB'), ...S.bis('DBL').filter((q) => q.b.modul === 'GB'), ...S.wand('W1', 'BP')], { schnitt: c }); S.male(k, [...S.bis('PA'), ...S.bis('FLP').filter((q) => q.y > B)], { schnitt: c }); S.male(k, S.bis('FLA').filter((q) => q.y > B)); S.male(k, hi, { schnitt: c }); S.male(k, S.im('FPS').filter((q) => q.y > B && Math.abs(q.x - 2500) < 340).slice(0, 12), { vm: true })
    k.mass([c, a.y1, a.z0], [c, a.y1, z2.z0], cm2(Math.round(z2.z0 - a.z0)), { ab: -60 }).mass([c, a.y1, a.z0], [c, a.y1, -222], '2', { ab: -130 }).hin([c, a.y1, z2.z0 - 1], 130, 50, '2 mm Luft, Feder oben').hin([c, a.y1, z2.z0 + 30], 130, -40, ['Schraube 4,5 × 50 aus Edelstahl,', '3 cm über der Unterkante'])
    S.liste(k, FERTIG, [['Erstes Brett genau waagerecht'], ['Eine Schraube je Latte'], ['Stöße nur auf Latten, versetzt'], ['Oben 5 mm Luft'], ['Nur Schrauben aus Edelstahl']], { haken: true, ab: 400, dy: 300 })
    return k.y1 + 30
  }], S.paket(),
])
const ecken = blattAus((S) => {
  const wandteile = [...S.wand('W2', 'ES', 'AS', 'KS', 'TR'), ...S.wand('W3', 'ES', 'ST'), ...S.bis('PI'), ...S.bis('PA'), ...S.bis('FLA'), ...S.bis('FPR')], t = S.bis('FEN').sort((a, b) => a.x - b.x)[0], hh = 1010
  return [
    ['Ecke', (y, nr) => {
      const k = S.bild({ nr, t: 'Außenecke von oben', sub: 'Waagerechter Schnitt durch die vordere linke Ecke. Unten ist vorn.', y, ansicht: ANSICHT.oben, f: [-170, -170, 330, 230], w: 900, h: 720, x: 170, oben: 30 })
      S.male(k, wandteile, { schnitt: hh }); S.male(k, S.im('FEC'), { schnitt: hh })
      const e = S.im('FEC').filter((q) => q.x < 200 && q.y < 200), v = e.find((q) => q.x1 - q.x0 > 100), s = e.find((q) => q !== v)
      k.hin([v.x, v.y, hh], 30, 70, 'zuerst das vordere Brett', { chip: v.b.buchstabe }).hin([s.x, s.y1 - 20, hh], -20, -90, 'dann seitlich')
      S.liste(k, 'Eckbretter', [['Alle 50 cm zwei Edelstahlschrauben', '4,5 × 70'], ['In die Latte schrauben, nicht nur', 'in die Holzfaser'], ['An allen vier Ecken gleich']])
      return k.y1 + 80
    }],
    ['Laibung', (y, nr) => {
      const k = S.bild({ nr, t: 'Laibung neben der Tür', sub: 'Waagerechter Schnitt durch die linke Türseite. Unten ist draußen.', y, ansicht: ANSICHT.oben, f: [t.x0 - 260, -170, t.x0 + 200, 200], w: 900, h: 720, x: 170, oben: 30 })
      S.male(k, wandteile, { schnitt: hh }); for (const r of ['FMB', 'FEN', 'FFL', 'FGL']) S.male(k, S.bis(r).filter((q) => q.y < 400), { schnitt: hh }); S.male(k, S.im('FLI'), { schnitt: hh })
      const l = S.im('FLI').find((q) => q.z0 < 900 && q.z1 > 1100 && q.y < 0 && Math.abs(q.x - t.x0) < 200)
      if (l) k.hin([l.x, l.y, hh], 130, 40, 'Laibungsbrett', { chip: l.b.buchstabe }).mass([l.x, l.y0, hh], [l.x, l.y1, hh], cm(Math.round(l.y1 - l.y0)), { ab: -140 })
      S.liste(k, FERTIG, [['Bleche fallen nach außen'], ['Fugen zum Rahmen mit Dichtband'], ['Spalt unter den Sparren bleibt offen'], ['Alles endet mindestens 10 cm', 'über dem Gelände']], { haken: true })
      return k.y1 + 30
    }], S.paket(),
  ]
})

/* ── Fertig machen ── */
const abkleben = blattAus((S) => {
  const kb = S.im('KLF'), flach = kb.filter((q) => q.z < 60)
  return [
    ['Plan', (y, nr) => {
      const k = S.bild({ nr, t: 'Wo das Band hinkommt', sub: 'Von oben in den Raum gesehen. Blau = Band zwischen Wand und Boden, Punkte = senkrechte Fugen.', y, ansicht: ANSICHT.oben, f: [-60, -60, L + 60, B + 60], w: 940, h: 720, x: 150, oben: 20 })
      S.male(k, S.bis('BP').filter((q) => /^W/.test(q.b.modul))); S.male(k, S.bis('PI'), { schnitt: 1250 }); for (const q of flach) { const d = q.x1 - q.x0 > q.y1 - q.y0; k.schnur(d ? [q.x0, q.y, 0] : [q.x, q.y0, 0], d ? [q.x1, q.y, 0] : [q.x, q.y1, 0], { strich: '', w: 7, farbe: '#4a86c5' }) }
      kb.filter((q) => !flach.includes(q)).forEach((q) => k.nr([q.x, q.y, 0], '', { r: 8, fill: '#1d3f63' })); k.label([L / 2, B / 2, 0], 'Raum', { g: 22 }).label([1875, 300, 0], 'Tür', { g: 16 }).label([3125, 300, 0], 'Tür', { g: 16 })
      S.liste(k, FERTIG, [['Alle Kanten am Boden'], ['Alle Fugen zwischen Platten'], ['Alle Raumecken'], ['Alle 16 Felder zwischen den', 'Sparren, rundum'], ['Überall fest angerieben']], { haken: true })
      return k.y1 + 20
    }],
    ['Sparrenfeld', (y, nr) => {
      const c = -60, sp = S.bis('SP').sort((a, b) => a.x - b.x), k = S.bild({ nr, t: 'Ein Feld zwischen zwei Sparren', sub: 'Von innen zur Vorderwand geschaut. Viermal kleben: unten, links, rechts, oben.', y, ansicht: ANSICHT.nord, f: [-sp[4].x1 - 60, 2380, -sp[3].x0 + 60, 2720], w: 980, h: 480, x: 170, oben: 30 })
      S.male(k, [...S.wand('W2', 'TP'), ...S.bis('FUH').filter((q) => q.y < 400)]); S.male(k, sp, { schnitt: 400 }); S.male(k, S.bis('DBL').filter((q) => q.b.modul === 'GD'), { schnitt: 400 })
      const a = sp[3].x1, b = sp[4].x0, u = 2500, o_ = S.bis('FUH').find((q) => q.y < 400 && q.x > a && q.x < b).z1 - 4
      ;[[[a, u], [b, u]], [[b, u], [b, o_]], [[a, u], [a, o_]], [[a, o_], [b, o_]]].forEach(([p, q], i) => { k.schnur([p[0], T, p[1]], [q[0], T, q[1]], { strich: '', w: 10, farbe: '#4a86c5' }); k.nr([(p[0] + q[0]) / 2, T, (p[1] + q[1]) / 2], i + 1) })
      k.label([(a + b) / 2, T, 2590], 'Füllholz', { g: 20 })
      return k.y1 + 30
    }], S.paket({ merk: ['So viel Band', [['Rund 100 m: 54 m an Boden und Fugen,', 'rund 23 m an den 16 Sparrenfeldern,', 'der Rest ist Reserve']] ] }),
  ]
})
const belag = blattAus((S) => {
  const bd = S.im('BOB'), x0 = Math.min(...bd.map((q) => q.x0)), y0 = Math.min(...bd.map((q) => q.y0)), y1 = Math.max(...bd.map((q) => q.y1)), r = reihenVon(bd)
  return [
    ['Plan', (y, nr) => {
      const k = S.bild({ nr, t: 'Laminat von oben', sub: 'Unten ist die Türseite. Dort anfangen und nach hinten verlegen.', y, ansicht: ANSICHT.oben, f: [60, 60, L - 60, B - 60], w: 940, h: 700, x: 170, oben: 40 })
      S.male(k, bd); S.male(k, S.bis('PI'), { schnitt: 1250 }); const e = bd.slice(0, 5).filter((q) => Math.abs(q.y - bd[0].y) < 20); e.forEach((q, i) => k.nr([q.x, q.y, 0], i + 1, { r: 11 }))
      k.hin([(T + 15 + x0) / 2, 700, 0], -40, 60, '1 cm')
      S.liste(k, FERTIG, [['Ringsum 1 cm Abstand'], ['Stöße mindestens 40 cm versetzt'], ['Nichts knarrt oder federt'], ['Noch keine Leiste angebracht']], { haken: true })
      return k.y1 + 50
    }], S.paket({ merk: ['Gut zu wissen', [[`${r.length - 1} Reihen, die Nummer steht auf der Diele`], ['Die letzte Reihe messt und sägt ihr', 'im Raum, dafür braucht ihr eine Säge'], ['Die Holzfaser-Unterlage kommt als', 'Platten mit und liegt lose darunter']] ] }),
  ]
})
const strom = blattAus((S) => {
  const sk = S.im('ESK'), kn = S.im('EKN'), uv = S.im('EUV')[0], ls = S.im('ESL')[0], sd = S.im('EST'), le = S.im('ELL').sort((a, b) => a.x - b.x), hz = S.im('EHZ')[0], x1 = L - T - 15
  return [
    ['Plan', (y, nr) => {
      const k = S.bild({ nr, t: 'Wo alles hinkommt', sub: 'Von oben in den Raum gesehen, unten ist die Türseite. Gestrichelt = Leuchten unter den Sparren.', y, ansicht: ANSICHT.oben, f: [-60, -60, L + 60, B + 60], w: 940, h: 720, x: 150, oben: 20 })
      S.male(k, S.bis('BP').filter((q) => /^W/.test(q.b.modul))); S.male(k, S.bis('PI'), { schnitt: 300 }); S.male(k, sk, { farbe: ['#4a86c5', '#1d3f63'] }); S.male(k, [...sd, hz, ls, uv])
      le.forEach((q, i) => { k.schnur([q.x0, q.y, 0], [q.x1, q.y, 0], { w: 8, farbe: '#d9a21b' }); k.label([q.x, q.y, 0], `Leuchte ${i + 1}`, { dy: -18, g: 17 }) })
      sd.forEach((q, i) => k.nr([q.x + (q.x < 400 ? 170 : q.x > L - 400 ? -170 : 0), q.y + (q.y > B - 400 ? -170 : 0), 0], i + 1, { r: 15 }))
      k.label([uv.x + 60, 420, 0], 'Verteiler', { g: 17 }).label([ls.x - 170, 300, 0], 'Schalter', { g: 17 }).label([hz.x - 330, hz.y - 300, 0], 'Heizgerät', { g: 17 }).label([1875, 300, 0], 'Tür', { g: 16 }).label([3125, 300, 0], 'Tür', { g: 16 })
      S.liste(k, 'Kabel', [['Blau: Sockelkanal rundum, darin ein', 'Kabel 3 × 2,5 für alle fünf Dosen'], ['Verteiler, Schalter, Leuchte 2, Leuchte 1:', 'ein Kabel 3 × 1,5'], ['Erdkabel vom Haus kommt von unten', 'in den Verteiler'], ['Überall 20 cm Überlänge lassen']])
      return k.y1 + 20
    }],
    ['Türwand', (y, nr) => {
      const k = S.bild({ nr, t: 'Rechts neben der Tür', sub: 'Von innen zur Türseite geschaut. Höhen ab fertigem Boden.', y, ansicht: ANSICHT.nord, f: [-x1 - 20, 0, -3560, 2640], w: 620, h: 900, x: 230, oben: 30 }), z0 = 15, xr = x1, a = (q) => [q.x, 200, 0]
      S.male(k, S.bis('PI').filter((q) => q.y < 200)); S.male(k, [...sk, ...kn].filter((q) => q.y < 260)); S.male(k, [uv, ls])
      k.mass([uv.x - 145, 200, z0], [uv.x - 145, 200, uv.z0], cm(Math.round(uv.z0)), { ab: 0 }).mass([ls.x, 200, z0], [ls.x, 200, ls.z0], cm(Math.round(ls.z0)), { ab: 0 }).mass([3640, 200, 2250], [ls.x, 200, 2250], cm(ls.x - 3640), { ab: 0 }).mass([ls.x, 200, 2250], [uv.x, 200, 2250], cm2(uv.x - ls.x), { ab: 0 })
      k.hin([uv.x - 60, 260, uv.z1 - 40], -230, -60, 'Verteiler', { chip: uv.b.buchstabe }).hin([ls.x, 230, ls.z1 - 30], 130, 60, 'Schalter', { chip: ls.b.buchstabe })
      const e = S.liste(k, 'Schritte in dieser Reihenfolge', [['Unterteile der Kanäle anschrauben'], ['Verteiler, Dosen, Schalter, Leuchten'], ['Kabel einlegen, nichts anklemmen'], ['Elektrofachkraft schließt an, prüft,', 'schreibt das Protokoll'], ['Erst dann die Deckel aufdrücken']], { ab: 200 })
      liste(S.o, k.x1 + 200, e + 40, FERTIG, [['Keine Schraube länger als 20 mm'], ['Kanal nirgends am Boden befestigt'], ['Leerrohr oben abgedichtet'], ['Prüfprotokoll liegt bei den Unterlagen']], { haken: true })
      return k.y1 + 40
    }], S.paket({ merk: ['Was nicht im Paket liegt', [['Inhalt des Verteilers, Klemmen und', 'Anschluss: bringt die Elektrofachkraft'], ['Sockelkanal und Kabel kommen in ganzen', 'Längen, ihr sägt sie im Raum auf Maß'], ['Erdkabel: Länge nach eurem Graben']]] }),
  ]
})
const aussenanlage = blattAus((S) => {
  const tr = S.im('TRS'), ki = S.im('KIE'), t0 = tr[0]
  return [
    ['Plan', (y, nr) => {
      const k = S.bild({ nr, t: 'Kies und Stufen von oben', sub: 'Unten ist die Türseite.', y, ansicht: ANSICHT.oben, f: [-520, -760, L + 520, B + 520], w: 1100, h: 880, x: 170, oben: 30 })
      S.male(k, ki); S.umriss(k); S.male(k, tr); k.label([L / 2, B / 2, 0], 'Gartenstudio', { g: 24 }); k.mass([t0.x0, t0.y0, 0], [t0.x1, t0.y0, 0], cm(Math.round(t0.x1 - t0.x0)), { ab: -24, seite: -1 }).mass([t0.x0, t0.y0, 0], [t0.x0, t0.y1, 0], cm(Math.round(t0.y1 - t0.y0)), { ab: 30 })
      const li = ki.find((q) => q.x < 0 && q.y1 - q.y0 > 1000); k.mass([li.x0, 2000, 0], [-114, 2000, 0], `${cm(Math.round(-114 - li.x0))}  sichtbar`, { ab: 24 })
      return k.y1 + 60
    }],
    ['Schnitt', (y, nr) => {
      const c = t0.x + 60, k = S.bild({ nr, t: 'Stufe vor der Tür', sub: 'Schnitt durch die linke Tür, links ist draußen.', y, ansicht: ANSICHT.quer, f: [t0.y0 - 200, S.gel - 160, 420, 160], w: 1000, h: 560, x: 170, oben: 30 })
      S.erde(k, t0.y0 - 200, 420, 160, 'y', c); S.male(k, ki.filter((q) => q.y < 200), { schnitt: c }); S.male(k, [...S.bis('RB'), ...S.bis('DBL').filter((q) => q.b.modul === 'GB'), ...S.bis('DGF').filter((q) => q.b.modul === 'GB'), ...S.bis('PA'), ...S.bis('FPR'), ...S.bis('FEN'), ...S.bis('FBA'), ...S.bis('BOB')], { schnitt: c }); S.male(k, tr, { schnitt: c })
      k.mass([c, t0.y0, S.gel], [c, t0.y0, t0.z1], cm(Math.round(t0.z1 - S.gel)), { ab: 40 }).mass([c, t0.y0 - 100, t0.z1], [c, t0.y0 - 100, 0], cm(Math.round(-t0.z1)), { ab: 40 })
      S.liste(k, FERTIG, [['Stufe liegt satt und wackelt nicht'], ['Leichtes Gefälle vom Studio weg'], ['Unter dem Boden zieht Luft durch'], ['Kein Kies an den Holzbrettern']], { haken: true })
      return k.y1 + 30
    }], S.paket(),
  ]
})

export const BLATT_STUDIO2 = {
  'GB.02': fundamente, 'GB.03': balken, 'GB.04': leerrohr, 'GB.05': bodenDaemmung, 'GB.06': osbBoden, 'GI.01': plattenInnen,
  'GD.01': sparren, 'GD.02': dachplatten, 'GD.03': dachDaemmung, 'GD.04': dachfolie, 'GH.01': wandDaemmung, 'GH.02': holzfaser, 'GH.03': oeffnungen,
  'GF.01': fassadenlatten, 'GF.02': bretter, 'GF.03': ecken, 'GA.01': abkleben, 'GA.02': belag, 'GA.03': strom, 'GA.04': aussenanlage,
}
