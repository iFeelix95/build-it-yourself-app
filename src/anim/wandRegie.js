/**
 * Drehbuch der Rohbauwände (22.12.2026), gleicher Standard wie Decke und Dach (docs/darstellung.md, dachRegie.js).
 * Der Rahmen wird liegend gebaut, im nächsten Schritt um die Innenkante der unteren Schwelle aufgerichtet, verschraubt,
 * außen und innen beplankt. Alle Maße und Stückzahlen kommen aus dem Export, nichts ist auf eine bestimmte Wand
 * geschrieben. Reine Daten ohne Three.js (Test: scripts/test-dach-regie.mjs).
 */
import { cm } from './stepPlan.js'
import { cm2, raender, wandLokal } from './regieHilfe.js'
import { GK_SCHRITT, gipskartonSeite, hohlraum } from './gkRegie.js'
import { leitungen } from './elektroRegie.js'
import { studioAufrichten, studioRahmen } from './studioRegie.js'
import { tuerstuerze } from './studioRegie3.js'

/** Wände mit Drehbuch: alle (Abnahme 23.12.2026). Voraussetzung ist ein Export mit Unterleghölzern (ULH), siehe hatWandRegie */
export const WAND_REGIE = /^W\d+$/

/** Schraube mit Lage (Revit-Familie) → Stab [Kopf, Spitze, d] wie bei den Dach-Verbindern; Köpfe zeigen nach außen */
export function alsStab(b) {
  if (b.bauteilart !== 'Verbindungsmittel' || !b.lage) return b
  const o = b.lage.ursprung, x = /^S[FB]$/.test(b.rolle) ? [0, 0, -1] : b.lage.x
  return { ...b, teile: { zyl: [[...o, ...o.map((v, i) => v + x[i] * b.laenge), b.b]] }, lage: undefined }
}

/** Gipskarton-Schritte nur dort, wo die Platten schon als Bauteile im Modell stehen */
const geplant = (exp, s) => !!BUCH[s.vorlage] && (!GK_SCHRITT.test(s.vorlage) || exp.bauteile.some((b) => b.modul === s.modul && b.rolle === 'GKP')) && (s.vorlage !== 'wand.leitungen' || exp.bauteile.some((b) => b.schritt === s.id && b.rolle === 'ELK'))
export const wandSchritte = (exp, modul) => exp.schritte.filter((s) => s.modul === modul && geplant(exp, s)).sort((a, b) => (a.lfd ?? 0) - (b.lfd ?? 0))
export const hatWandRegie = (exp, s) => WAND_REGIE.test(s.modul) && geplant(exp, s) && (/^studio\./.test(s.vorlage) || exp.bauteile.some((b) => b.modul === s.modul && b.rolle === 'ULH'))

export function wandRegie(step, exp, modul, stab = alsStab) {
  const f = BUCH[step.vorlage], w0 = f && wandLokal(exp, modul)
  if (!w0) return null
  const teile = w0.teile.map(stab)
  const w = { ...w0, teile, rolle: (...r) => teile.filter((b) => r.includes(b.rolle)).map(w0.ort).sort((a, b) => a.u0 - b.u0 || a.z0 - b.z0) }
  const im = teile.filter((b) => b.schritt === step.id)
  return ohneSichtsperre(ueberStutzen(f(w, (...r) => w.rolle(...r).filter((q) => im.includes(q.b)), step, exp), exp), w, step, exp)
}

/** Rohrstutzen ragen aus der Bodenplatte: Schwellen werden darüber gehoben, alles andere dahinter angesetzt */
function ueberStutzen(buch, exp) {
  const st = exp.bauteile.filter((b) => b.modul === 'BO' && /^(GLR|SRR|HEF)$/.test(b.rolle)).flatMap(raender).filter((q) => q[2][1] > 20 && q[2][0] < 0)
  if (!buch || !st.length) return buch
  for (const k of buch.kapitel) for (const w of k.bewegungen || []) {
    if (!w.von || w.stationen || w.kipp || w.kippId || !(w.b.lage || w.b.teile) || w.b.bauteilart === 'Verbindungsmittel' || Math.hypot(w.von[0], w.von[1]) < 50) continue
    const trifft = (v) => raender(w.b).some((q) => st.some((s) => [0, 1, 2].every((i) => q[i][0] + v[i] < s[i][1] + 5 && q[i][1] + v[i] > s[i][0] - 5)))
    if (![0, 0.2, 0.4, 0.6, 0.8, 0.9].some((f) => trifft(w.von.map((c) => c * (1 - f))))) continue
    if (!/^SW$|Schwelle/.test(w.b.rolle + w.b.bauteilart)) { // Platten und Dämmung passen unter der Decke nicht darüber: zwischen Stutzen und Wand ansetzen
      let f = 1; while (f > 0.02 && [1, 0.75, 0.5, 0.25].some((g) => trifft(w.von.map((c) => c * f * g)))) f -= 0.02
      w.von = w.von.map((c) => c * f)
      continue
    }
    const hoch = Math.max(...st.map((q) => q[2][1])) + 30, nah = w.von.map((c) => (c * 20) / Math.hypot(w.von[0], w.von[1]))
    w.stationen = [{ start: w.start, dauer: w.dauer * 0.6, lage: [nah[0], nah[1], hoch] }, { start: w.start + w.dauer * 0.6, dauer: w.dauer * 0.4, lage: [0, 0, 0] }]
    w.von = [w.von[0], w.von[1], Math.max(w.von[2], hoch)]
  }
  return buch
}

/** Stehende Wände, die zwischen Kamera und Geschehen liegen, im jeweiligen Kapitel ausblenden (Innenräume sind sonst zugestellt) */
function ohneSichtsperre(buch, w, step, exp) {
  const waende = exp.module.filter((m) => /^W\d/.test(m.id)).map((m) => m.id)
  const stehen = waende.filter((id) => id !== w.modul && exp.schritte.some((s) => s.modul === id && /^(wand|studio)\.aufrichten$/.test(s.vorlage) && s.lfd < step.lfd)).map((id) => {
    const o = exp.bauteile.filter((b) => b.modul === id && b.lage && /^(BP|TP)$/.test(b.rolle)).map(w.ort)
    return { id, a: [Math.min(...o.map((q) => q.u0)), Math.min(...o.map((q) => q.s0))], b: [Math.max(...o.map((q) => q.u1)), Math.max(...o.map((q) => q.s1))] }
  })
  const liegt = /^(wand\.vormontage|wand\.aufrichten|studio\..*)$/.test(step.vorlage)
  const sperrt = (q, von, zu) => { // Strahl trifft den Quader der Wand, bevor er am Ziel ist
    let t0 = 0, t1 = 1
    for (let i = 0; i < 3; i++) {
      const lo = i < 2 ? q.a[i] : 0, hi = i < 2 ? q.b[i] : w.H, d = zu[i] - von[i]
      if (Math.abs(d) < 1e-6) { if (von[i] < lo || von[i] > hi) return false; continue }
      const a = (lo - von[i]) / d, b = (hi - von[i]) / d
      t0 = Math.max(t0, Math.min(a, b)); t1 = Math.min(t1, Math.max(a, b))
    }
    return t0 < t1 && (1 - t0) * Math.hypot(...zu.map((v, i) => v - von[i])) > 260
  }
  if (w.lang > 5400) for (const c of new Set(buch.kapitel.map((k) => k.kamera))) { // lange Wand: Kamera zurück, sonst fehlen die Enden
    const z = w.Q(c.ziel), d = c.pos.map((v, i) => v - c.ziel[i])
    if (!c.fest && Math.abs(z[0] - w.lang / 2) < w.lang * 0.08 && Math.hypot(...d) > 3000) c.pos = c.ziel.map((v, i) => v + d[i] * w.lang / 4900)
  }
  let gesagt = false
  for (const k of buch.kapitel) {
    if (k.alleWaende) continue
    const von = w.Q(k.kamera.pos), ziel = w.Q(k.kamera.ziel), weit = Math.hypot(...von.map((v, i) => v - ziel[i])) > 3000
    const punkte = [k.kamera.ziel, ...(k.fahnen || []).map((q) => q.an), ...(k.masse || []).flatMap((q) => [q.a, q.b]), ...(k.personen || []).map((p) => [p.pos[0], p.pos[1], p.pos[2] + 1000])].map(w.Q)
    if (weit) for (const u of [0, w.lang / 2, w.lang]) punkte.push(...(liegt ? [[u, w.tief, 100], [u, w.tief + 1300, 100], [u, w.tief + 2600, 100]] : [[u, w.tief, 100], [u, w.tief, 1300], [u, w.tief, 2600]]))
    const weg = stehen.filter((q) => punkte.some((p) => sperrt(q, von, p))).map((q) => q.id)
    if (!weg.length) continue
    k.waende = (k.waende || waende).filter((id) => !weg.includes(id))
    if (!gesagt) { k.text += ' (Wände im Vordergrund sind ausgeblendet.)'; gesagt = true }
  }
  return buch
}

/** Achse des Holzes einer Latte in Wandrichtung (die Nägel stehen über und verschieben sonst die Mitte) */
const mitteU = (w, b) => { const [x, y, z, ...q] = b.teile.quader[0], e = [0, 1, 2].map((i) => [x, y, z][i] + (q[i] * q[9] + q[3 + i] * q[10] + q[6 + i] * q[11]) / 2); return w.Q(e)[0] }
const summe = (l) => l.reduce((a, q) => a + (q.b.menge || 1), 0)
const zyl = (q) => q.b.teile.zyl.map((_, i) => i)
/** Personen mit Blick auf einen Punkt der Wand */
const mann = (w, nr, u, s, z, bu, bs) => ({ nr, pos: w.P(u, s, z), blick: w.P(bu, bs, z) })
const OK = -15, GEL = -265 // Oberkante Bodenplatte, Gelände

/** Alle Teile des Rahmens, die beim Aufrichten mitgehen */
const RAHMEN = ['ES', 'AS', 'ST', 'KS', 'TR', 'HD', 'SL', 'CT', 'CB', 'QR', 'FUT', 'TP', 'SU', 'SO', 'SOE', 'SLA', 'ALL', 'TRL']
const rahmen = (w) => w.rolle(...RAHMEN).concat(w.rolle('BP').filter((q) => q.z0 > 40))

/* ── 01 Rahmen liegend vormontieren ── */
function vormontage(w, im) {
  const { P, L, H, lang, tief, richt } = w, k = `kipp-${w.modul}`
  const auf = richt(0, -420, 0), leg = (q, start, dauer = 0.7, mehr = {}) => ({ b: q.b, start, dauer, von: auf, kippId: k, ...mehr })
  const bp = im('BP'), tp = im('TP')[0], ulh = im('ULH')[0], bok = im('BOK')[0], all = im('ALL'), steht = (q) => Math.abs(q.b.teile.zyl[0][5] - q.b.teile.zyl[0][2]) > 60, soe = im('SOE').filter((q) => !steht(q)), slb = im('SOE', 'SLA').filter(steht), sla = im('SLA').filter((q) => !steht(q)), trl = im('TRL')
  const stehend = im('ES', 'ST', 'AS', 'KS')
  // je Öffnung: Laibungen, die Ständer, in die der Sturz geschraubt wird (am Wandende der Randständer), Riegel, Füllhölzer
  const oeffnungen = im('HD').map((h) => {
    const nah = (q, r = 30) => q.u1 > h.u0 - r && q.u0 < h.u1 + r, tr = im('TR').filter((q) => nah(q, 0)), st = stehend.filter((q) => nah(q) && (q.u1 < h.u0 + 5 || q.u0 > h.u1 - 5))
    return { hd: h, tr, st, fut: im('FUT'), sl: im('SL').find((q) => nah(q, 0)), cb: im('CB').filter((q) => nah(q, 0)), ct: im('CT').filter((q) => nah(q, 0)), soe: soe.find((q) => nah(q, 0)), sla: sla.filter((q) => nah(q, 0)), slb: slb.filter((q) => nah(q, 0)) }
  }), hatTuer = oeffnungen.length > 0, vorab = oeffnungen.flatMap((o) => o.st.map((q) => q.b))
  // Ständer mit Auflagerlatten (dahinter kommt eine Innenwand); er kann zugleich Öffnungsständer sein und liegt dann schon
  const as = stehend.map((q) => ({ q, latten: all.filter((a) => Math.abs(mitteU(w, a.b) - q.u) < (q.u1 - q.u0) / 2 + 20) })).filter((x) => x.latten.length)
  const rest = stehend.filter((q) => !vorab.includes(q.b) && !as.some((a) => a.q.b === q.b)), erst = rest[0] || stehend[0]
  const su = im('SU'), so = im('SO')
  const achsen = stehend.map((q) => q.u)
  const ruhe = 2510 // so weit liegt das Rähm beim Anreißen näher an der Schwelle
  const oben = { pos: P(lang * 0.42, 6400, 4300), ziel: P(lang * 0.5, 1550, 0) }
  const weit = { pos: P(-2600, 8200, 5200), ziel: P(lang * 0.55, 1300, 0) }
  const eck = su.filter((q) => Math.abs(q.u - erst.u) < 5)
  const li = eck[0], uS = erst.u, kante = Math.min(...eck.map((q) => (q.s0 + q.s1) / 2))
  const gemischt = su.some((q) => q.b.b < 8) && su.some((q) => q.b.b >= 8)
  const dia = Math.hypot(lang, H - 80)
  const zahl = (n, wort, mehr = 'n') => `${n} ${wort}${n === 1 ? '' : mehr}`
  const kap = [
    {
      titel: 'Überblick', dauer: 5, kamera: weit,
      text: `Ihr baut den Rahmen von ${w.modul} liegend auf der Bodenplatte, direkt neben seinem Platz. ${w.aw ? 'Das Rähm zeigt zur Hausmitte.' : bok ? 'Der Raum ist hier schmaler als die Wand hoch, darum liegt er schräg auf zwei Böcken.' : 'Er liegt auf der Seite, auf der noch keine Wand im Weg steht.'} So müsst ihr ihn später nur hochkippen.`,
      schnur: [[P(0, 0, OK + 2), P(lang, 0, OK + 2)], [P(0, tief, OK + 2), P(lang, tief, OK + 2)], [P(0, 0, OK + 2), P(0, tief, OK + 2)], [P(lang, 0, OK + 2), P(lang, tief, OK + 2)]].map(([a, b]) => ({ a, b, breit: 30 })),
      fahnen: [{ an: P(lang * 0.5, tief / 2, OK), text: `Hier steht ${w.modul} später`, dx: 60, dy: -110 }, { an: L(lang * 0.5, tief, 1600), text: 'Hier liegt der Rahmen beim Bauen', dx: -40, dy: 100 }],
      personen: [mann(w, 1, -500, 1200, OK, lang, 1200), mann(w, 2, lang * 0.7, 3600, OK, lang * 0.6, 0)],
    },
    bok ? {
      titel: 'Unterleghölzer und Böcke aufstellen', dauer: 6, kamera: { pos: P(-1500, 4600, 2900), ziel: P(lang * 0.5, 900, 300) },
      text: `${ulh.b.menge} Holzklötze (${ulh.b.buchstabe}) an die Schwellenseite. Dazu zwei Klappböcke (${bok.b.buchstabe}), auf ${cm(bok.z1 - OK)} cm eingestellt, ${Math.round(((bok.s0 + bok.s1) / 2 - tief) / 10)} cm vor der Wand. Beide müssen gleich hoch sein, sonst verzieht sich der Rahmen.`,
      bewegungen: [...ulh.b.teile.quader.map((_, i) => ({ b: ulh.b, teil: i, start: 0.4 + i * 0.45, dauer: 0.5, von: [0, 0, 250] })), { b: bok.b, start: 2.2, dauer: 0.9, von: [0, 0, 400] }],
      masse: [{ a: P(-60, tief, OK + 5), b: P(-60, (bok.s0 + bok.s1) / 2, OK + 5), text: `${Math.round(((bok.s0 + bok.s1) / 2 - tief) / 10)} cm`, dx: -46, ab: 3.4 }, { a: P(bok.u0 - 60, (bok.s0 + bok.s1) / 2, OK), b: P(bok.u0 - 60, (bok.s0 + bok.s1) / 2, bok.z1), text: `${cm(bok.z1 - OK)} cm`, dx: -46, ab: 3.8 }],
    } : {
      titel: 'Unterleghölzer auslegen', dauer: 5, kamera: oben,
      text: `${ulh.b.menge} kurze Holzklötze (${ulh.b.buchstabe}), 8 cm hoch, in zwei Reihen legen: eine für die Schwelle, eine für das Rähm. So bekommt ihr die Finger unter den Rahmen.`,
      bewegungen: ulh.b.teile.quader.map((_, i) => ({ b: ulh.b, teil: i, start: 0.4 + i * 0.45, dauer: 0.5, von: [0, 0, 250] })),
      masse: [{ a: P(260, tief, OK + 5), b: P(260, ulh.s1, OK + 5), text: `${cm(ulh.s1 - tief)} cm`, dx: -46, ab: 3.2 }],
      fahnen: [{ an: P(lang / 2 + 120, tief + 200, 60), text: 'Reihe für die Schwelle', dx: 90, dy: 70, ab: 3.2 }, { an: P(lang / 2 + 120, ulh.s1 - 80, 60), text: 'Reihe für das Rähm', dx: 90, dy: 70, ab: 3.2 }],
    },
    {
      titel: 'Schwelle und Rähm zusammen anreißen', dauer: 10,
      kamera: { pos: P(lang * 0.5, 230 + 2470 * Math.max(1, lang / 3300), 200 + 2100 * Math.max(1, lang / 3300)), ziel: P(lang * 0.5, 230, 200), fest: true },
      text: 'Obere Schwelle und Rähm dicht nebeneinander legen, linke Enden bündig. Die Ständermitten in einem Strich über beide Hölzer anzeichnen. Dann passen oben und unten genau zusammen.',
      bewegungen: bp.map((q, i) => leg(q, 0.3 + i * 0.4)),
      schnur: achsen.map((u, i) => ({ a: L(u, -1, 80), b: L(u, -1, 240), ab: 3 + i * 0.5 })),
      masse: achsen.map((u, i) => ({ a: L(i ? achsen[i - 1] : 0, -2, 236), b: L(u, -2, 236), text: cm2(u - (i ? achsen[i - 1] : 0)), dy: 22, ab: 3 + i * 0.5 })),
      fahnen: [
        { an: L(lang * 0.32, 0, 200), text: 'Rähm', chip: tp.b.buchstabe, dx: 0, dy: 120, ab: 1.4 }, { an: L(lang * 0.32, 0, 110), text: 'Obere Schwelle', chip: bp[0].b.buchstabe, dx: -30, dy: -90, ab: 0.8 },
        ...(bp.length > 1 ? [{ an: L((bp[0].u1 + bp[1].u0) / 2, tief / 2, 110), text: `Türöffnung ${cm(bp[1].u0 - bp[0].u1)} cm frei lassen`, dx: 40, dy: -130, ab: 1.4 }] : []),
      ],
    },
  ]
  const liegt = { kapitel: 2, start: 1.0, dauer: 0.7, hoehe: 300 } // Rähm erscheint beim Anreißen
  const raehm = { b: tp.b, start: 0.3, dauer: 1.5, lager: richt(0, 0, -ruhe), kran: liegt, kippId: k }
  for (const [nr, o] of oeffnungen.entries()) {
    const { hd, sl } = o, u1 = o.tr[0].u1, u2 = o.tr[o.tr.length - 1].u0, rand = o.st.some((q) => q.b.rolle === 'ES'), zs = (hd.z0 + hd.z1) / 2, erste = nr === 0
    const folge = [...o.st, ...o.tr, hd, ...(sl ? [sl] : []), ...o.cb], n = folge.length + (o.fut.length ? 1 : 0), t0 = erste ? 2 : 0.4, breit = u2 - u1
    const naheO = { pos: P(hd.u - 300, 5300 + Math.max(0, breit - 1100) * 0.8, 2600), ziel: P(hd.u, 1500, 100) }
    const wann = (q) => t0 + folge.indexOf(q) * 0.75
    const s1 = o.soe, ende = s1 ? s1.b.teile.zyl.map((q, i) => ({ i, p: w.Q(q), li: w.Q(q)[0] < hd.u })) : [], links = ende.filter((q) => q.li)
    const legen = [...(erste ? [raehm] : []), ...folge.map((q) => leg(q, wann(q))), ...o.fut.flatMap((q) => [0, 1].map((i) => ({ b: q.b, teil: `q${i}`, start: t0 + folge.length * 0.75, dauer: 0.7, von: auf, kippId: k }))), ...o.ct.map((q) => leg(q, t0 + n * 0.75))]
    const schrauben = (start) => [...ende.map((q, i) => ({ b: s1.b, teil: q.i, start: start + i * 0.3, dauer: 0.4, kippId: k })), ...[...o.sla, ...o.slb].flatMap((t, j) => zyl(t).map((i) => ({ b: t.b, teil: i, start: start + 1.2 + j * 0.5 + i * 0.12, dauer: 0.3, kippId: k })))]
    if (!erste) {
      kap.push({
        titel: `${nr + 1}. Öffnung genauso`, dauer: t0 + n * 0.75 + 5, kamera: naheO,
        text: 'Gleiche Reihenfolge: Öffnungsständer, Laibungsständer, Sturz auflegen. Sturz an jedem Ende mit 2 Schrauben fest, dann die Laibungsständer anschrauben.',
        bewegungen: [...legen, ...schrauben(t0 + n * 0.75 + 0.8)],
        masse: [{ a: L(u1, 0, 420), b: L(u2, 0, 420), text: `${cm(breit)} cm`, dy: -18, ab: t0 + 3.4 }],
      })
      continue
    }
    kap.push({
      titel: 'Zuerst die Öffnung', dauer: t0 + (n + 1) * 0.75 + 1.6, kamera: naheO,
      text: `Rähm auf Wandhöhe zurückschieben. Dann die Öffnung legen: außen die langen Ständer${rand ? ' (hier ist es der Randständer)' : ''}, innen die Laibungsständer, auf ihnen der Sturz.${sl ? ` Zuletzt der Brüstungsriegel${o.cb.length ? ` auf ${o.cb.length === 1 ? 'sein kurzes Füllholz' : 'seine kurzen Füllhölzer'}` : ''}: Er wird die Unterkante des Fensters.` : ''}`,
      bewegungen: legen,
      fahnen: [
        ...o.st.slice(0, 1).map((q) => ({ an: L(q.u, 0, 1100), text: q.b.rolle === 'ES' ? 'Randständer' : 'Öffnungsständer', chip: q.b.buchstabe, dx: -120, dy: 20, ab: wann(q) + 0.8 })),
        { an: L(o.tr[0].u, 0, 700), text: 'Laibungsständer', chip: o.tr[0].b.buchstabe, dx: 150, dy: 10, ab: wann(o.tr[0]) + 0.8 },
        { an: L(hd.u, 0, zs), text: 'Sturz', chip: hd.b.buchstabe, dx: 170, dy: 40, ab: wann(hd) + 0.8 },
        ...(sl ? [{ an: L(sl.u + 80, 0, (sl.z0 + sl.z1) / 2), text: 'Brüstungsriegel', chip: sl.b.buchstabe, dx: 190, dy: -70, ab: wann(sl) + 0.8 }] : []),
        ...(o.fut.length ? [{ an: L(o.fut[0].u0 + 6, 0, 1500), text: 'Streifen OSB 12 mm in den Spalt', chip: o.fut[0].b.buchstabe, dx: -130, dy: 90, ab: t0 + folge.length * 0.75 + 0.8 }] : []),
      ],
      masse: [{ a: L(u1, 0, 420), b: L(u2, 0, 420), text: `${cm(breit)} cm`, dy: -18, ab: wann(hd) + 0.9 },
        ...(sl ? [{ a: L(u1 + breit * 0.25, 0, sl.z1), b: L(u1 + breit * 0.25, 0, hd.z0), text: `${cm(hd.z0 - sl.z1)} cm`, dx: 48, ab: wann(sl) + 0.9 }] : [])],
    })
    if (s1) kap.push({
      titel: 'Sturz festschrauben', dauer: 6.5, kamera: { pos: P(links[0].p[0] - 420, zs + tief + 330, 640), ziel: P(links[0].p[0] + 90, zs + tief - 80, 165) },
      text: `An jedem Ende 2 Schrauben 8 × 160 (${s1.b.buchstabe}) von außen durch den ${rand ? 'Ständer' : 'Öffnungsständer'} in den Sturz. Jetzt kommt ihr noch heran, der Nachbarständer fehlt noch.`,
      bewegungen: ende.map((q, i) => ({ b: s1.b, teil: q.i, start: 0.8 + (q.li ? 0 : 2.6) + (i % 2) * 1.1, dauer: 0.9, kippId: k })),
      glas: [hd.b, ...o.st.map((q) => q.b), ...o.fut.map((q) => q.b)],
      masse: [{ a: L(links[0].p[0] - 2, links[0].p[1], zs), b: L(links[0].p[0] - 2, links[1].p[1], zs), text: `${cm(Math.abs(links[0].p[1] - links[1].p[1]))} cm`, dx: -44, ab: 2.8 }],
      fahnen: [{ an: L(links[0].p[0] + 120, links[1].p[1], zs), text: `steckt ${cm(160 - (hd.u0 - links[0].p[0]))} cm im Sturz`, dx: 130, dy: -70, ab: 2.8 }],
    })
    if (o.sla.length) {
      const q = o.sla[0], z = q.b.teile.zyl.map((p) => w.Q(p)).sort((a, b) => a[2] - b[2]), schraeg = Math.abs(q.b.teile.zyl[0][5] - q.b.teile.zyl[0][2]) > 20
      kap.push({
        titel: 'Laibungsständer anschrauben', dauer: 6.6, kamera: { pos: P(z[0][0] + 1250, 2500, 1500), ziel: P(z[0][0], 1250, 150) },
        text: `Von der Öffnung aus alle ${cm(z[1][2] - z[0][2])} cm eine Schraube 6 × 120 (${q.b.buchstabe}) in den Ständer dahinter. ${schraeg ? 'Leicht schräg eindrehen, sonst kommt die Spitze auf der anderen Seite heraus. ' : ''}Kopf bündig, sonst stört er später den ${sl ? 'Fensterrahmen' : 'Türrahmen'}.`,
        bewegungen: o.sla.flatMap((t, j) => zyl(t).map((i) => ({ b: t.b, teil: i, start: 0.5 + j * 2.6 + i * 0.45, dauer: 0.45, kippId: k }))),
        masse: [1, 2].map((i) => ({ a: L(z[0][0] + 2, tief / 2, z[i - 1][2]), b: L(z[0][0] + 2, tief / 2, z[i][2]), text: `${cm(z[i][2] - z[i - 1][2])} cm`, dx: 44, ab: 1.4 + i * 0.3 })),
      })
    }
    if (o.slb.length) {
      const q = o.slb[0], p = q.b.teile.zyl.map((v) => w.Q(v)), a = p[0], zwei = p.filter((v) => Math.abs(v[0] - a[0]) < 5), mass = `${q.b.teile.zyl[0][6]} × ${Math.round(q.b.laenge)}`
      kap.push({
        titel: 'Brüstungsriegel auf die Füllhölzer', dauer: 5.5, kamera: { pos: P(a[0] + 620, a[2] + 1250, 760), ziel: P(a[0] + 20, a[2] - 40, 150) },
        text: `Von der Fensterseite aus je Füllholz 2 Schrauben ${mass} (${q.b.buchstabe}) durch den Riegel. Köpfe bündig. Der Riegel muss genau waagerecht liegen, auf ihm steht später das Fenster.`,
        bewegungen: zyl(q).map((i) => ({ b: q.b, teil: i, start: 0.6 + i * 0.8, dauer: 0.7, kippId: k })), glas: [sl.b],
        masse: [{ a: L(a[0], zwei[0][1], a[2] + 3), b: L(a[0], zwei[1][1], a[2] + 3), text: `${cm(Math.abs(zwei[0][1] - zwei[1][1]))} cm`, dx: 44, ab: 2.6 }],
      })
    }
  }
  for (const [nr, { q: a, latten: t }] of as.entries()) {
    const da = vorab.includes(a.b), l = t[0], links = mitteU(w, l.b) < a.u, nahe = nr === 0
    kap.push({
      titel: nahe ? 'Auflagerlatten für die Innenwand' : `${nr + 1}. Innenwand: noch ein Lattenpaar`, dauer: nahe ? 6 : 5.4, kamera: { pos: P(a.u + (links ? -700 : 700), 2250, 1150), ziel: P(a.u + (links ? 20 : -20), 1350, 110) },
      text: nahe ? `An den ${da ? 'Öffnungsständer' : 'Anschlussständer'} (${a.b.buchstabe}) ${t.length > 1 ? 'links und rechts je' : links ? 'links' : 'rechts'} eine Dachlatte (${l.b.buchstabe}) nageln, unten bündig. Hier stößt später eine Innenwand an, die Latte trägt dann die Kante der OSB.${t.length > 1 ? '' : ' Auf der anderen Seite trägt sie der Laibungsständer.'}`
        : `Auch hier stößt später eine Innenwand an: Ständer (${a.b.buchstabe}) einlegen, Latten genauso annageln.`,
      bewegungen: [...(da ? [] : [leg(a, 0.3)]), ...t.flatMap((q, i) => [{ b: q.b, teil: 'blech', start: 1.4 + i * 0.6, dauer: 0.6, von: richt(mitteU(w, q.b) > a.u ? 160 : -160, 0, 0), kippId: k },
        ...zyl(q).map((n) => ({ b: q.b, teil: n, start: 2.8 + n * 0.3, dauer: 0.4, kippId: k }))])],
      fahnen: [{ an: L(mitteU(w, l.b), tief - 50, 900), text: 'Latte bündig mit der Unterseite', chip: l.b.buchstabe, dx: links ? -120 : 120, dy: 70, ab: 2.6 }, { an: L(a.u, 0, 1100), text: `Ständer ${cm(a.u1 - a.u0)} cm breit`, chip: a.b.buchstabe, dx: links ? 140 : -140, dy: -60, ab: 1.2 }],
    })
  }
  if (rest.length) kap.push({
    titel: 'Übrige Ständer einlegen', dauer: 1.2 + rest.length * 0.7 + 1.2, kamera: oben,
    text: `${rest.length === 1 ? 'Den letzten' : `Die restlichen ${rest.length}`} Ständer (${rest[0] ? rest[0].b.buchstabe : ''}) zwischen Schwelle und Rähm legen, jeden genau auf seinen Strich schieben. Länge ${cm(rest[0].z1 - rest[0].z0)} cm.`,
    bewegungen: [...(hatTuer ? [] : [raehm]), ...rest.map((q, i) => leg(q, (hatTuer ? 0.4 : 1.6) + i * 0.7))],
    fahnen: stehend.map((q, i) => ({ an: L(q.u, 0, 1350), text: String(i + 1), dx: 0, dy: -4 })),
    personen: [mann(w, 1, -650, 1700, OK, lang, 1700), mann(w, 2, lang * 0.8, 3700, OK, lang * 0.6, 0)],
  })
  kap.push({
    titel: 'Erste Verbindung: zwei Schrauben je Ständer', dauer: 7.5, kamera: { pos: P(uS + 400, -260, 480), ziel: P(uS + 30, 230, 165) },
    text: `Durch die Schwelle in das Ende des Ständers: 2 Schrauben ${cm(li.b.b * 10)} × ${Math.round(li.b.laenge)} (${li.b.buchstabe}), je ${cm(kante)} cm von der Kante. Der Ständer muss dabei fest an der Schwelle anliegen.`,
    bewegungen: eck.map((q, i) => ({ b: q.b, start: 0.8 + i * 1.8, dauer: 1.6, kippId: k })),
    glas: [bp[0].b, erst.b],
    masse: [
      { a: L(uS, 0, 78), b: L(uS, eck[0].s0 < eck[1].s0 ? eck[0].s0 : eck[1].s0, 78), text: `${cm(kante)} cm`, dx: 40, ab: 3 },
      { a: L(uS, Math.max(eck[0].s0, eck[1].s0), 78), b: L(uS, tief, 78), text: `${cm(kante)} cm`, dx: 40, ab: 4.4 },
    ],
    fahnen: [{ an: L(uS, 40, 150), text: `geht ${cm(li.b.laenge - 80)} cm in den Ständer`, dx: 150, dy: -90, ab: 4.6 }],
  }, {
    titel: 'Alle Ständer verschrauben', dauer: 0.6 + (su.length + so.length) * 0.16 + 1.6, kamera: { pos: P(-1500, 5200, 3300), ziel: P(lang * 0.55, 1350, 80) },
    text: `Unten und oben an jedem Ständer 2 Schrauben.${gemischt ? ` Achtung: Die schmalen Laibungsständer bekommen unten die dünneren 6 × 140 (${su.find((q) => q.b.b < 8).b.buchstabe}), dickere würden sie spalten.` : ` Alle sind gleich: ${cm(li.b.b * 10)} × ${Math.round(li.b.laenge)} (${li.b.buchstabe}).`}`,
    bewegungen: [...su.filter((q) => !eck.includes(q)), ...so].map((q, i) => ({ b: q.b, start: 0.4 + i * 0.16, dauer: 0.5, kippId: k })),
    fahnen: [{ an: L(lang * 0.4, 0, 80), text: `Schwelle: ${su.length} Schrauben`, dx: 60, dy: -90, ab: 0.4 + su.length * 0.16 }, { an: L(lang * 0.4, 0, H), text: `Rähm: ${so.length} Schrauben`, dx: 40, dy: 90, ab: 0.4 + (su.length + so.length) * 0.16 }],
  }, {
    titel: 'Rechter Winkel: beide Diagonalen gleich', dauer: 7, kamera: { pos: P(lang * 0.5, 4300, 5200), ziel: P(lang * 0.5, 1500, 0) },
    text: `Von Ecke zu Ecke messen. Beide Diagonalen müssen ${cm(dia)} cm lang sein, höchstens 3 mm Unterschied. Sonst den Rahmen an der längeren Diagonale zusammenschieben.`,
    schnur: [{ a: L(0, -2, 80), b: L(lang, -2, H), ab: 0.6 }, { a: L(lang, -2, 80), b: L(0, -2, H), ab: 2.4 }],
    masse: [{ a: L(0, -2, 80), b: L(lang, -2, H), text: `1.  ${cm(dia)} cm`, dx: 150, dy: 80, ab: 0.8 }, { a: L(lang, -2, 80), b: L(0, -2, H), text: `2.  ${cm(dia)} cm`, dx: -150, dy: 80, ab: 2.6 }],
  })
  if (trl.length) kap.push({
    titel: 'Türöffnung unten sichern', dauer: 5, kamera: { pos: P(trl[0].u - 900, 1900, 1500), ziel: P(trl[0].u, 200, 200) },
    text: `Eine Dachlatte (${trl[0].b.buchstabe}) quer über die Türöffnung auf beide Schwellenstücke nageln, je Seite 2 Nägel. Sie hält beide Stücke in einer Flucht, bis die Wand am Boden verschraubt ist.`,
    bewegungen: trl.flatMap((q) => [leg({ b: q.b }, 0.5, 0.9, { teil: 'blech' }), ...zyl(q).map((i) => ({ b: q.b, teil: i, start: 1.8 + i * 0.4, dauer: 0.4, kippId: k }))]),
    fahnen: [{ an: L(trl[0].u, -30, 120), text: 'kommt später wieder ab', chip: trl[0].b.buchstabe, dx: 70, dy: -90, ab: 2.8 }],
  })
  kap.push({
    titel: 'Kontrolle', dauer: 5.5, kamera: oben,
    text: 'Sitzt jeder Ständer auf seinem Strich? Stimmen beide Diagonalen? Sind Schwelle und Rähm an den Enden bündig? Dann ist der Rahmen fertig zum Aufrichten.',
    masse: [{ a: L(0, 0, H + 40), b: L(lang, 0, H + 40), text: `${cm2(lang)} cm`, dy: 22 }, { a: L(-60, 0, 80), b: L(-60, 0, H), text: `${cm(H - 80)} cm`, dx: -44 }],
    fahnen: [{ an: L(lang * 0.3, 0, H - 40), text: `${zahl(stehend.length, 'lange Ständer', '')}`, dx: -30, dy: 90 }],
  })
  return { kapitel: kap }
}

/* ── 02 Aufrichten ── */
function aufrichten(w, im, step) {
  const { P, L, H, lang, tief, richt } = w, k = `kipp-${w.modul}`
  const bp = im('BP'), sb = im('SB'), anb = im('ANB')[0], stw = im('STW'), ern = im('ERN'), mdg = im('MDG')[0]
  const alt = rahmen(w).map((q) => q.b), ulh = w.rolle('ULH', 'BOK').map((q) => q.b)
  const kg = step.montage && step.montage.gewicht_kg
  const r = H - 80
  const innen = { pos: P(lang * 0.2 - 1500, 7300, 3000), ziel: P(lang * 0.5, 1300, 900) }
  const seite = { pos: P(-5200, 3900, 2200), ziel: P(lang * 0.4, 1300, 1000) }
  const b1 = sb[0], z1 = b1.b.teile.zyl[0], q1 = w.Q(z1), kapS = bp[0].u0 + 0
  const hinten = stw[0].s0 < -300, boden = w.aw ? GEL : OK, fuss = (q) => (hinten ? q.s0 + 100 : q.s1 - 80)
  // Sägeschnitt unten in der Schwelle (Export: aussparungen), nur an der Wand vor der Dusche
  const mitKerbe = bp.map((q) => q.b).find((b) => b.lage && b.aussparungen && b.aussparungen.length), ks = mitKerbe && mitKerbe.aussparungen[0]
  const kerbe = ks && { ...ks, an: mitKerbe.lage.ursprung.map((c, i) => c + mitKerbe.lage.x[i] * (ks.u0 + ks.u1) / 2 + mitKerbe.lage.y[i] * ks.v1 + mitKerbe.lage.z[i] * mitKerbe.h) }
  const a0 = anb.b.teile.quader.map((_, i) => i)
  const kap = [{
    titel: 'Überblick', dauer: 5, kamera: seite, farbig: alt,
    text: `Der Rahmen liegt fertig neben seinem Platz${kg ? ` und wiegt rund ${Math.round(kg / 10) * 10} kg` : ''}. Jetzt kommt die untere Schwelle auf den Boden, dann wird er auf ihr hochgekippt.`,
    fahnen: [{ an: P(Math.min(lang * 0.3, bp[0].u1 - 40), tief / 2, 0), text: 'Platz der unteren Schwelle', dx: -90, dy: 100 }, { an: L(lang * 0.5, 0, H), text: 'Hier wird angehoben', dx: 60, dy: -90 }],
  }, {
    titel: 'Untere Schwelle legen', dauer: 6, kamera: { pos: P(-1200, -1500, 950), ziel: P(420, 90, 20) }, farbig: alt,
    text: `Die untere Schwelle (${bp[0].b.buchstabe}) auf Sperrbahn und Ausgleichsklötze an die Risslinie legen. Sie liegt auf jedem Klotz satt auf.${kerbe ? ` Vorher die Aussparung für das Duschrohr sägen: ${cm(kerbe.u1 - kerbe.u0)} cm breit, ${cm(kerbe.v1)} cm hoch, ${cm(kerbe.u0)} cm vom Ende.` : ''}`,
    bewegungen: bp.map((q, i) => ({ b: q.b, start: 0.5 + i * 1.1, dauer: 1.1, von: richt(0, -500, 250) })),
    fahnen: [{ an: P(Math.min(420, bp[0].u1 - 20), tief + 15, -2), text: 'Sperrbahn', dx: 150, dy: -40, ab: 1.8 }, { an: P(40, 45, -9), text: 'Ausgleichsklotz unter jedem Ständer', dx: -70, dy: 100, ab: 1.8 }, ...(kerbe ? [{ an: kerbe.an, text: 'Aussparung für das Duschrohr', dx: -190, dy: 50, ab: 2.4 }] : [])],
  }, {
    titel: 'Betonschraube versenken', dauer: 8, kamera: { pos: P(q1[0] + 420, -520, 360), ziel: P(q1[0] + 20, tief / 2, 0) }, farbig: alt,
    text: `Mit dem 30er Forstnerbohrer 1,2 cm tief ansenken, durch die Schwelle in den Beton bohren, Loch ausblasen, Betonschraube (${b1.b.buchstabe}) eindrehen. Ihr Kopf darf nicht herausstehen, sonst liegt der Rahmen darauf.`,
    bewegungen: [{ b: b1.b, start: 1.2, dauer: 2.4 }], glas: bp.map((q) => q.b),
    masse: [{ a: P(q1[0] + 60, tief / 2, q1[2]), b: P(q1[0] + 60, tief / 2, 80), text: '1,2 cm', dx: 48, ab: 3.8 }, { a: P(q1[0] - 60, 0, 82), b: P(q1[0] - 60, tief / 2, 82), text: `${cm(tief / 2)} cm`, dx: -44, ab: 4.6 }],
    fahnen: [{ an: P(q1[0], tief / 2, -60), text: 'steckt fest im Beton', dx: 140, dy: 60, ab: 3.8 }],
  }, {
    titel: `Alle ${sb.length} Betonschrauben setzen`, dauer: Math.max(5, 1.2 + (sb.length - 1) * 0.7), kamera: { pos: P(lang * 0.4, -3300, 2100), ziel: P(lang * 0.5, 100, 0) }, farbig: alt,
    text: 'Die übrigen Schrauben genauso. Kein Abstand ist größer als 1 m, und auf jedem Schwellenstück sitzen mindestens zwei.',
    bewegungen: sb.slice(1).map((q, i) => ({ b: q.b, start: 0.4 + i * 0.7, dauer: 0.7 })),
    masse: sb.map((q, i) => ({ a: P(i ? sb[i - 1].u : kapS, tief / 2, 84), b: P(q.u, tief / 2, 84), text: cm(q.u - (i ? sb[i - 1].u : kapS)), dy: i % 2 ? 22 : -20, ab: i * 0.7 })).filter((m, i) => !(i && sb[i - 1].u < bp[0].u1 && sb[i].u > bp[0].u1)),
  }, {
    titel: `Anschlagbretter ${w.aw ? 'außen' : 'auf der Rückseite'} anschrauben`, dauer: 5.5, kamera: { pos: P(anb.u0 - 900, -1900, 900), ziel: P(anb.u0 + 350, 60, 120) }, farbig: alt,
    text: `${anb.b.menge} kurze Bretter (${anb.b.buchstabe}) ${w.aw ? 'außen' : 'auf der Seite, zu der der Rahmen hochkippt,'} an die untere Schwelle schrauben. Sie stehen 22 cm über und stoppen den Rahmen, sobald er senkrecht steht.`,
    bewegungen: a0.flatMap((i) => [{ b: anb.b, teil: `q${i}`, start: 0.4 + i * 1.3, dauer: 0.8, von: richt(0, -250, 0) }, { b: anb.b, teil: [0, 1, 2, 3].map((j) => i * 4 + j), start: 1.3 + i * 1.3, dauer: 0.6 }]),
    masse: [{ a: P(anb.u0 - 25, -26, 80), b: P(anb.u0 - 25, -26, 300), text: '22 cm', dx: -44, ab: 2 }],
  }]
  const hand = Math.round((kg || 0) / 20) * 5, griff = [lang * 0.3, lang * 0.7]
  kap.push({
    titel: 'Zu zweit am Rähm anfassen', dauer: 5.5, kamera: { pos: P(-2600, 6400, 2300), ziel: P(lang * 0.5, 2300, 300) }, farbig: alt,
    text: `Richtstützen${ern.length ? ', Erdnägel' : ''} und Schrauber griffbereit legen. Dann stellt ihr euch an das Rähm, jeder etwa ein Drittel vom Ende entfernt.${hand ? ` Zu Beginn hebt jeder rund ${hand} kg, danach wird es leichter.` : ''} Aus den Knien heben, nicht aus dem Rücken.`,
    masse: [{ a: L(0, 0, H + 40), b: L(griff[0], 0, H + 40), text: `${cm(griff[0])} cm`, dy: 22, ab: 0.8 }, { a: L(griff[1], 0, H + 40), b: L(lang, 0, H + 40), text: `${cm(lang - griff[1])} cm`, dy: 22, ab: 0.8 }],
    fahnen: griff.map((u, i) => ({ an: L(u, 0, H), text: `Person ${i + 1} fasst hier an`, dx: i ? 110 : -110, dy: -110, ab: 1.6 })),
    personen: griff.map((u, i) => mann(w, i + 1, u, tief + r + 330, OK, u, 0)),
  })
  kap.push({
    titel: 'Aufrichten', dauer: 10, kamera: seite, farbig: [...alt, ...bp.map((q) => q.b)],
    text: `Langsam hochkippen. Der Rahmen dreht sich über die ${w.aw ? 'Innenkante' : 'Vorderkante'} der unteren Schwelle. Beide gehen auf die Wand zu und drücken erst am Rähm, dann an den Ständern weiter hoch. Sonst ist niemand im Kippbereich.`,
    kippen: [{ id: k, start: 1, dauer: 7, p: P(0, tief, 80), achse: w.achse, rein: w.rein, neigung: w.neigung }],
    weg: ulh.map((b) => ({ b, start: 8.4 })),
    fahnen: [{ an: P(lang, tief, 80), text: 'dreht sich um diese Kante', dx: 90, dy: 90, ab: 0.6 }, { an: P(anb.u0 + 100, 0, 290), text: 'Anschlagbrett stoppt', dx: -100, dy: -70, ab: 6.6 }],
    personen: griff.map((u, i) => ({ ...mann(w, i + 1, u, tief + r + 330, OK, u, 0), mitKippen: { id: k, r } })),
  }, {
    titel: 'Ausrichten und abstützen', dauer: 8, kamera: hinten ? { pos: P(-3000, -4700, 2300), ziel: P(lang * 0.45, -500, 950) } : { pos: P(-3000, 5600, 2300), ziel: P(lang * 0.45, 700, 1000) }, farbig: alt, grau: [],
    text: `Rahmen seitlich auf das Ende der unteren Schwelle schieben. Eine Person hält, die andere schraubt ${stw.length} Richtstützen (${stw[0].b.buchstabe}) ${w.aw ? 'außen' : hinten ? 'auf der Rückseite' : 'vorn'} an. ${w.aw ? 'Innen wären sie dem nächsten Rahmen im Weg. ' : ''}So lange drehen, bis die 2-m-Wasserwaage an beiden Enden Lot zeigt.`,
    bewegungen: [...stw.map((q, i) => ({ b: q.b, start: 0.5 + i * 1.5, dauer: 1.1, von: richt(0, hinten ? -500 : 500, 200) })), ...ern.map((q, i) => ({ b: q.b, start: 3.6 + i * 0.5, dauer: 0.6 }))],
    masse: [{ a: P(stw[0].u, hinten ? 0 : tief, boden + 6), b: P(stw[0].u, fuss(stw[0]), boden + 6), text: `${cm(Math.abs(fuss(stw[0]) - (hinten ? 0 : tief)))} cm`, dx: -50, dy: 12, ab: 3.4 }, { a: P(stw[0].u - 90, hinten ? -4 : tief + 4, OK), b: P(stw[0].u - 90, hinten ? -4 : tief + 4, 1950), text: `${cm(1950)} cm`, dx: -50, ab: 3.8 }],
    fahnen: [{ an: P(lang - 40, hinten ? 0 : tief, 1500), text: 'Lot prüfen: an beiden Enden', dx: 90, dy: -40, ab: 4.6 }, ...(ern.length ? [] : [{ an: P(stw[0].u, fuss(stw[0]), 0), text: 'Fuß mit Betonschraube fest', dx: -110, dy: 50, ab: 3 }])],
    personen: [mann(w, 1, lang * 0.5, tief + 500, OK, lang * 0.5, 0)],
  })
  if (ern.length) kap.push({
    titel: 'Fuß mit Erdnägeln sichern', dauer: 6.5, kamera: { pos: P(stw[0].u - 800, fuss(stw[0]) - 900, boden + 700), ziel: P(stw[0].u, fuss(stw[0]) + 60, boden) }, farbig: [...alt, ...stw.map((q) => q.b)],
    text: `Je Fußplatte 2 Erdnägel (${ern[0].b.buchstabe}), 80 cm lang, bis auf 10 cm einschlagen. Der Boden muss gewachsen und fest sein. Neben der Platte ist er oft frisch verfüllt, dort hält kein Nagel. Wackelt er, die Stütze weiter weg stellen.`,
    fahnen: [{ an: P(ern[0].u, (ern[0].s0 + ern[0].s1) / 2, boden + 90), text: '2 Erdnägel', chip: ern[0].b.buchstabe, dx: 110, dy: -60, ab: 0.8 }],
  })
  if (mdg) {
    const n = mdg.b.teile.zyl.map((q, i) => ({ i, p: w.Q(q) })), unten = n.filter((q) => q.p[2] < 200), oben = n.filter((q) => q.p[2] > H - 100), mitte = n.filter((q) => !unten.includes(q) && !oben.includes(q))
    const fu = unten.reduce((a, q) => a + q.p[0], 0) / unten.length
    kap.push({
      titel: 'Montagediagonale anhalten', dauer: 5, kamera: { pos: P(mdg.u - 700, 5000, 1900), ziel: P(mdg.u + 250, 200, 1200) }, farbig: alt,
      text: `Eine lange Dachlatte (${mdg.b.buchstabe}) ${w.aw ? "innen" : "vorn"} schräg über die Ständer legen: oben am Rähm, unten auf beiden Schwellen. Sie verhindert, dass sich der Rahmen zum schiefen Viereck verschiebt.`,
      bewegungen: [{ b: mdg.b, teil: 'blech', start: 0.6, dauer: 1.4, von: richt(0, 350, 0) }],
      fahnen: [{ an: P(oben[0].p[0], tief + 30, H - 50), text: 'oben am Rähm', dx: -70, dy: -50, ab: 2 }, { an: P(fu, tief + 30, 90), text: 'unten auf beiden Schwellen', dx: 110, dy: 40, ab: 2 }],
    }, {
      titel: 'Je Ende 8 Nägel', dauer: 7.5, kamera: { pos: P(fu - 420, 1050, 560), ziel: P(fu, tief, 95) }, ohne: ['STW'], farbig: alt,
      text: 'Unten 4 Nägel 3,1 × 90 in die untere Schwelle und 4 in die obere. Oben 8 Nägel in das Rähm. Dazwischen auf jedem Ständer einer.',
      bewegungen: [...unten.sort((a, b) => a.p[2] - b.p[2]).map((q, i) => ({ b: mdg.b, teil: q.i, start: 0.5 + i * 0.45, dauer: 0.4 })), { b: mdg.b, teil: [...oben, ...mitte].map((q) => q.i), start: 5, dauer: 0.6 }],
      fahnen: [{ an: P(fu + 200, tief, 120), text: 'obere Schwelle', dx: 120, dy: -50 }, { an: P(fu + 200, tief, 40), text: 'untere Schwelle', dx: 120, dy: 40 }],
    })
  }
  kap.push({
    titel: 'Anschlagbretter weg', dauer: 6.5, kamera: innen, farbig: alt,
    text: 'Erst wenn beide Stützen und die Diagonale fest sind, die Anschlagbretter abschrauben und zur nächsten Wand mitnehmen. Die Stützen bleiben stehen.',
    weg: [{ b: anb.b, start: 1.2 }],
    masse: [{ a: P(-70, tief, 0), b: P(-70, tief, H), text: `${cm(H)} cm`, dx: -44, ab: 2 }],
    fahnen: [{ an: P(stw[0].u, hinten ? -60 : 900, hinten ? 1950 : 900), text: 'Stützen bleiben noch dran', dx: -60, dy: hinten ? -60 : 120, ab: 2 }],
  })
  return { kapitel: kap }
}

/* ── 03 Befestigen ── */
function befestigen(w, im) {
  const { P, H, lang, tief, richt } = w
  const sf = im('SF'), sfk = im('SFK'), sv = im('SV'), pi = im('PI'), osn = im('OSN'), klf = im('KLF'), trl = w.rolle('TRL')
  const alt = [...rahmen(w), ...w.rolle('BP', 'STW', 'ERN', 'MDG')].map((q) => q.b), bp = w.rolle('BP'), schwelle = bp.map((q) => q.b)
  const kap = [], weit = { pos: P(lang * 0.3 - 1300, 5600, 2700), ziel: P(lang * 0.48, 200, 1000) }
  const stue = { ohne: ['STW', 'ERN', 'MDG'] }
  const stw = w.rolle('STW'), fest = (q) => sv.some((v) => Math.abs(v.u - (q.u < lang / 2 ? 0 : lang)) < 300), ab = w.aw ? [] : stw.filter(fest)
  if (sf.length) {
    const a = sf[0]
    kap.push({
      titel: 'Rahmen mit der unteren Schwelle verschrauben', dauer: 7.5, kamera: { pos: P(a.u + 520, 900, 640), ziel: P(a.u + 10, tief / 2, 95) }, ...stue,
      text: `In jedem freien Feld eine Schraube 8 × 140 (${a.b.buchstabe}) senkrecht von oben, mittig in der Schwelle. Sie geht durch die obere und 6 cm tief in die untere.`,
      bewegungen: [{ b: a.b, start: 1, dauer: 2.6 }], glas: schwelle,
      masse: [{ a: P(a.u - 45, tief / 2, 80), b: P(a.u - 45, tief / 2, a.z0), text: `${cm(80 - a.z0)} cm`, dx: -46, ab: 3.8 }],
      fahnen: [{ an: P(a.u + 90, tief, 120), text: 'obere Schwelle', dx: 130, dy: -40 }, { an: P(a.u + 90, tief, 40), text: 'untere Schwelle', dx: 130, dy: 40 }],
    }, {
      titel: `Alle ${sf.length} Felder`, dauer: Math.max(5.5, 1.4 + (sf.length - 1) * 0.8), kamera: { pos: P(lang * 0.3, 3500, 2200), ziel: P(lang * 0.4, 100, 200) }, ...stue,
      text: 'So geht ihr Feld für Feld weiter. Nicht dort bohren, wo darunter eine Betonschraube sitzt: Haltet euch an den Plan.',
      bewegungen: sf.slice(1).map((q, i) => ({ b: q.b, start: 0.4 + i * 0.8, dauer: 0.8 })), glas: schwelle,
      fahnen: sf.map((q, i) => ({ an: P(q.u, tief / 2, 160), text: String(i + 1), dx: 0, dy: -46, ab: i ? 0.4 + i * 0.8 : 0 })),
    })
  }
  for (const q of sfk) {
    const z = q.b.teile.zyl.map(w.Q), u = z[0][0], st = bp.find((p) => p.z0 > 40 && p.u0 < u && p.u1 > u)
    kap.push({
      titel: 'Kurzes Schwellenstück: schräg schrauben', dauer: 6.5, kamera: { pos: P(u - 560, 860, 420), ziel: P(u + 60, tief / 2 + 30, 90) }, ...stue,
      text: `Das ${cm(st.u1 - st.u0)} cm lange Stück hat kein freies Feld, dort stehen nur Ständer. Darum hier ${z.length} Schrauben 8 × 140 (${q.b.buchstabe}) von innen, schräg nach unten im 45°-Winkel.`,
      bewegungen: zyl(q).map((i) => ({ b: q.b, teil: i, start: 1 + i * 1.6, dauer: 1.4 })), glas: schwelle,
      masse: [{ a: P(u - 30, tief + 3, 80), b: P(u - 30, tief + 3, z[0][2]), text: `${cm(z[0][2] - 80)} cm`, dx: -46, ab: 2.6 }],
      fahnen: [{ an: P(u, tief - 90, 40), text: 'endet in der unteren Schwelle', dx: -130, dy: 70, ab: 2.6 }],
    })
  }
  if (sv.length) {
    const u = sv[0].u, a = sv.filter((q) => Math.abs(q.u - u) < 250).sort((x, y) => x.z0 - y.z0)
    kap.push({
      titel: 'Mit der Nachbarwand verschrauben', dauer: 7, kamera: { pos: P(u + (u < lang / 2 ? 1500 : -1500), 2700, 1700), ziel: P(u, tief, 1300) }, ...stue, glas: alt,
      text: `Beide Endständer mit einer Zwinge zusammenziehen, dann ${a.length} Schrauben 8 × 200 (${sv[0].b.buchstabe}) über die Höhe verteilt.`,
      bewegungen: sv.map((q, i) => ({ b: q.b, start: 0.6 + i * 0.7, dauer: 0.8 })),
      fahnen: a.map((q) => ({ an: P(q.u, (q.s0 + q.s1) / 2, q.z0), text: `${cm(q.z0)} cm`, dx: 70, dy: 0, ab: 1 })),
    })
  }
  for (const q of pi) {
    const n = osn.find((o) => Math.abs(o.u - q.u) < 40), z = n.b.teile.zyl.map((p, i) => ({ i, z: p[2] }))
    kap.push({
      titel: 'OSB-Streifen, bevor die Innenwand kommt', dauer: 6.5, kamera: { pos: P(q.u - 1200, 3100, 1700), ziel: P(q.u, tief, 1250) }, ...stue, farbig: alt,
      text: `Einen ${cm(q.u1 - q.u0)} cm breiten OSB-Streifen (${q.b.buchstabe}) auf den Anschlussständer nageln, alle 7,5 cm ein Nagel. Steht die Innenwand erst davor, kommt ihr hier nie wieder heran.`,
      bewegungen: [{ b: q.b, start: 0.6, dauer: 1.2, von: richt(0, 350, 0) }, ...Array.from({ length: 8 }, (_, j) => ({ b: n.b, teil: z.filter((p) => Math.min(7, Math.floor(p.z / (H / 8))) === j).map((p) => p.i), start: 2 + j * 0.35, dauer: 0.35 })).filter((p) => p.teil.length)],
      fahnen: [{ an: P(q.u, tief + 15, 1700), text: 'Hier stößt später die Innenwand an', chip: q.b.buchstabe, dx: 150, dy: -60, ab: 2 }],
    }, {
      titel: 'Klebeband schon jetzt halb aufkleben', dauer: 6, kamera: { pos: P(q.u - 520, 1500, 1500), ziel: P(q.u, tief, 1300) }, ...stue, farbig: alt,
      text: 'Links und rechts je ein Klebeband, aber nur zur Hälfte auf den Streifen. Die andere Hälfte behält ihr Schutzpapier. Sie wird erst angedrückt, wenn die OSB der Außenwand daneben sitzt.',
      bewegungen: klf.flatMap((k) => k.b.teile.quader.map((v, i) => ({ v: w.Q(v)[0], b: k.b, teil: i })).filter((v) => Math.abs(v.v - q.u) < 150).map((v, i) => ({ b: v.b, teil: v.teil, start: 0.5 + i * 1.3, dauer: 1.1, von: richt(0, 200, 0) }))),
      fahnen: [{ an: P(q.u1 - 15, tief + 18, 1450), text: 'klebt auf dem Streifen', dx: 130, dy: -70, ab: 3.2 }, { an: P(q.u1 + 15, tief + 18, 1200), text: 'bleibt lose, mit Schutzpapier', dx: 140, dy: 40, ab: 3.2 }],
    }, {
      titel: 'Unten 1 cm Luft lassen', dauer: 5, kamera: { pos: P(q.u - 330, 760, 240), ziel: P(q.u + 10, tief, 40) }, ...stue, farbig: alt,
      text: 'Den Streifen beim Nageln auf einen 1-cm-Klotz stellen. Holzplatten dürfen nie direkt auf dem Beton stehen, sonst saugen sie Wasser.',
      masse: [{ a: P(q.u0 - 8, tief + 16, 0), b: P(q.u0 - 8, tief + 16, q.z0), text: '1 cm', dx: -46 }],
    })
  }
  kap.push({
    titel: 'Kontrolle', dauer: 5.5, kamera: weit, farbig: alt,
    text: `Lot an beiden Enden noch einmal prüfen.${trl.length ? ' Die Latte unten in der Türöffnung kann jetzt ab.' : ''} ${w.aw ? 'Stützen und Diagonale bleiben dran, bis alle Wände stehen und verbunden sind.' : `${ab.length === stw.length ? 'Beide Enden hängen jetzt an stehenden Wänden, die Stützen dürfen weg.' : ab.length ? 'Die Stütze am verschraubten Ende darf weg, die andere bleibt, bis auch dort eine Wand anschließt.' : 'Die Stützen bleiben, bis die nächste Wand anschließt.'} Die Diagonale bleibt.`}`,
    weg: [...trl, ...ab].map((q) => ({ b: q.b, start: 1.4 })),
    fahnen: [{ an: P(lang - 40, tief, 1600), text: 'Lot', dx: 70, dy: -30 }, { an: P(40, tief, 1600), text: 'Lot', dx: -70, dy: -30 }],
    personen: [mann(w, 1, lang - 250, 1500, OK, lang - 250, 0)],
  })
  return { kapitel: kap }
}

/* ── 04 Holzfaser außen ── */
function holzfaser(w, im) {
  const { P, H, lang, richt } = w, pa = im('PA'), hfw = im('HFW'), eck = im('DGF')
  const alt = [...rahmen(w), ...w.rolle('BP')].map((q) => q.b), zu = (q) => hfw.find((o) => o.u > q.u0 && o.u < q.u1)
  const n = pa.length, erst = pa[n - 1] // von außen gesehen links = von innen rechts: dort läuft die Wand über die Ecke
  const folge = [...pa].reverse(), aussen = { pos: P(lang * 0.5 + 1500, -5600, 1900), ziel: P(lang * 0.5, 0, 1150) }
  const n1 = zu(erst).b.teile.zyl.map((q, i) => ({ i, p: w.Q(q) })), st = n1.reduce((a, q) => (a == null || Math.abs(q.p[0] - erst.u) < Math.abs(a - erst.u) ? q.p[0] : a), null)
  const reihen = [...new Set(n1.map((q) => Math.round(q.p[0])))].map((u) => n1.filter((q) => Math.abs(q.p[0] - u) < 2).sort((a, b) => a.p[2] - b.p[2])).sort((a, b) => b.length - a.length)
  const r1 = reihen[0], restN = n1.filter((q) => !r1.includes(q)).map((q) => q.i), u1 = r1[0].p[0]
  const weit2 = { pos: P(u1 + 1300, -2900, 1500), ziel: P(u1 - 60, 0, 1250) }
  const nr = folge.map((q, i) => ({ an: P(q.u, -62, H - 210), text: String(i + 1), dx: 0, dy: 0 }))
  const ueber = erst.u1 - lang
  const wegAlles = w.rolle('STW', 'ERN').map((q) => ({ b: q.b, start: 0 }))
  const cut = pa.filter((q) => q.b.aussparungen)
  return { kapitel: [{
    titel: 'Überblick', dauer: 5, kamera: aussen, farbig: alt, weg: wegAlles,
    text: `Alle Wände stehen und sind verbunden. ${n} Holzfaserplatten (${erst.b.buchstabe}), 6 cm dick, kommen außen auf ${w.modul}. Ihr beginnt links an der Hausecke.`,
    fahnen: [{ an: P(lang - 40, 0, 1500), text: 'Start: Hausecke', dx: -120, dy: -90 }],
    personen: [mann(w, 1, lang - 400, -1300, GEL, lang - 400, 0), mann(w, 2, lang - 1500, -1300, GEL, lang - 1500, 0)],
  }, ...eck.map((q) => ({
    titel: 'Eckfeld zuerst dämmen', dauer: 6, kamera: { pos: P(q.u + 900, -2300, 1700), ziel: P(q.u - 60, 0, 1200) }, farbig: alt,
    text: `Dieses ${cm(q.u1 - q.u0)} cm breite Feld erreicht ihr von innen nicht mehr, dort steht ${w.nachbarnAW[0] || 'die Nachbarwand'} davor. Mineralwolle (${q.b.buchstabe}) ${cm(q.u1 - q.u0 + 10)} cm breit schneiden, von außen einklemmen. Danach gleich die Platte davor, damit nichts nass wird.`,
    bewegungen: [{ b: q.b, start: 0.8, dauer: 1.8, von: richt(0, -600, 0) }],
    masse: [{ a: P(q.u0, -4, 1500), b: P(q.u1, -4, 1500), text: `${cm(q.u1 - q.u0)} cm`, dy: -20, ab: 3 }],
  })), {
    titel: 'Erste Platte an die Ecke', dauer: 6, kamera: { pos: P(lang + 1500, -2700, 1500), ziel: P(lang - 350, 0, 950) }, farbig: alt,
    text: `Platte zu zweit unten auf Höhe der Schwelle ansetzen.${ueber > 20 ? ` An der Ecke steht sie ${cm(ueber)} cm über, genau eine Plattendicke. So deckt sie die Kante der Platte auf der Nachbarwand ab.` : ' Die Kante ist bündig mit dem Rahmen.'}`,
    bewegungen: [{ b: erst.b, start: 0.6, dauer: 1.6, von: richt(0, -700, 0) }],
    masse: ueber > 20 ? [{ a: P(lang, -64, 900), b: P(erst.u1, -64, 900), text: `${cm(ueber)} cm`, dy: -20, ab: 2.4 }] : [],
    fahnen: [{ an: P(lang - 300, -60, 0), text: 'Unterkante = Unterkante Schwelle', dx: 60, dy: 60, ab: 2.4 }],
    personen: [mann(w, 1, erst.u0 - 150, -650, GEL, erst.u0 + 300, 0)],
  }, {
    titel: 'Vier Schrauben auf jeden Ständer', dauer: 8.5, kamera: weit2, farbig: alt,
    schnur: { a: P(u1, -62, 0), b: P(u1, -62, H), ab: 0.2 },
    text: `Tellerkopfschrauben 6 × 120 (${hfw[0].b.buchstabe}) genau in die Ständermitte. Die Mitte vorher auf der Platte anreißen. Der große Teller darf nur bündig einsinken.`,
    bewegungen: [...r1.map((q, i) => ({ b: zu(erst).b, teil: q.i, start: 0.6 + i * 1.1, dauer: 0.9 })), { b: zu(erst).b, teil: restN, start: 6, dauer: 0.8 }],
    masse: r1.map((q, i) => ({ a: P(u1 + 45, -66, i ? r1[i - 1].p[2] : 0), b: P(u1 + 45, -66, q.p[2]), text: `${cm(q.p[2] - (i ? r1[i - 1].p[2] : 0))} cm`, dx: 48, ab: 1.4 + i * 1.1 })),
    fahnen: [{ an: P(u1, -62, 550), text: 'Riss: hier steht der Ständer', dx: -140, dy: 40, ab: 0.4 }],
  }, {
    titel: `Platte 2 bis ${n}`, dauer: 1 + (n - 1) * 2 + 1.2, kamera: aussen, farbig: alt,
    text: `Dicht an dicht weiter, jeder Stoß liegt mittig auf einem Ständer.${cut.length ? ' Die Öffnung sägt ihr vorher am Boden aus, Maße stehen im Plan.' : ''}`,
    bewegungen: folge.slice(1).flatMap((q, i) => [{ b: q.b, start: 0.4 + i * 2, dauer: 1.1, von: richt(0, -700, 0) }, { b: zu(q).b, start: 1.6 + i * 2, dauer: 0.6 }]),
    fahnen: nr.map((q, i) => ({ ...q, ab: i ? 1.2 + (i - 1) * 2 : 0 })),
  }, {
    titel: 'Kontrolle', dauer: 5.5, kamera: aussen, farbig: alt,
    text: 'Keine offene Fuge, jeder Schraubenkopf bündig, die Öffnung ist frei. Fugen über 2 mm mit einem Streifen Holzfaser stopfen, nicht mit Schaum.',
    masse: folge.map((q) => ({ a: P(q.u0, -64, H + 30), b: P(q.u1, -64, H + 30), text: `${cm2(q.u1 - q.u0)} cm`, dy: -20 })),
  }] }
}

/* ── 06 Dämmung ── */
function daemmung(w, im) {
  const { P, H, lang, tief, richt } = w, f = im('DGF').map((q) => ({ ...q, br: q.u1 - q.u0, ho: q.z1 - q.z0, u: q.u }))
  const alt = [...rahmen(w), ...w.rolle('BP', 'MDG'), ...w.rolle('PI', 'KLF', 'OSN').filter((q) => /\.03$/.test(q.b.schritt))].map((q) => q.b), waende = [w.modul, ...w.nachbarnAW], breit = f.filter((q) => q.br > 120), schmal = f.filter((q) => q.br <= 120)
  const a = [...breit].sort((p, q) => q.br * q.ho - p.br * p.ho)[0], rest = breit.filter((q) => q !== a)
  const innen = { pos: P(lang * 0.4, 5200, 1800), ziel: P(lang * 0.5, 0, 1250) }
  const rein = (q, start, dauer = 0.8) => ({ b: q.b, start, dauer, von: richt(0, 480, 0) })
  const zu = (q) => `${cm(q.br + 10)} × ${cm(q.ho + 10)}`
  const s = schmal[0]
  return { kapitel: [{
    titel: 'Überblick', dauer: 5, kamera: innen, farbig: alt, waende,
    text: `Von innen seht ihr ${f.length} Felder zwischen den Hölzern. Jedes wird lückenlos mit Mineralwolle (${a.b.buchstabe}) gefüllt, ${cm(tief)} cm dick.`,
    fahnen: f.map((q, i) => ({ an: P(q.u, tief, q.z0 + q.ho * 0.55), text: String(i + 1), dx: 0, dy: 0 })),
  }, {
    titel: 'Zuschneiden: 1 cm größer als das Feld', dauer: 7, kamera: { pos: P(a.u - 900, 3500, 1500), ziel: P(a.u + 100, 300, 1200) }, farbig: alt, waende, grau: [],
    text: `Dieses Feld ist ${cm(a.br)} cm breit und ${cm(a.ho)} cm hoch. Ihr schneidet die Wolle ${zu(a)} cm. Der eine Zentimeter mehr klemmt sie fest.`,
    bewegungen: [{ ...rein(a, 4.6, 1.8), lager: richt(0, 480, 0), von: undefined, kran: { kapitel: 1, start: 1.6, dauer: 0.5, hoehe: 0 } }],
    masse: [{ a: P(a.u0, tief + 2, a.z0 + 400), b: P(a.u1, tief + 2, a.z0 + 400), text: `${cm(a.br)} cm`, dy: -18, ab: 0.4 }],
    fahnen: [{ an: P(a.u, 640, 1500), text: `Zuschnitt ${zu(a)} cm`, chip: a.b.buchstabe, dx: -150, dy: -60, ab: 2.2 }],
  }, {
    titel: 'Von oben nach unten einklemmen', dauer: 1 + rest.length * 1.2 + 1.4, kamera: innen, farbig: alt, waende,
    text: 'Erst oben ansetzen, dann nach unten eindrücken, bündig mit den Ständern. Nicht zusammenstauchen. Hinter die Montagediagonale von der Seite einschieben.',
    bewegungen: rest.map((q, i) => rein(q, 0.5 + i * 1.2, 1)),
    fahnen: rest.map((q, i) => ({ an: P(q.u, tief, q.z0 + q.ho * 0.55), text: zu(q), dx: 0, dy: (i % 2) * 46 - 23, ab: 1.5 + i * 1.2 })),
    personen: [mann(w, 1, -650, 1100, OK, lang * 0.3, 0)],
  }, ...(s ? [{
    titel: 'Auch die schmalen Schlitze', dauer: 6, kamera: { pos: P(s.u - 750, 2000, 1500), ziel: P(s.u + 60, tief, 1250) }, farbig: alt, waende,
    text: `${schmal.length === 1 ? 'Ein Schlitz ist' : `${schmal.length} Schlitze sind`} nur ${schmal.map((q) => cm(q.br)).join(' und ')} cm breit. Reststreifen mit einem Brettchen hineinschieben. Bleibt hier Luft, wird die Stelle kalt und kann schimmeln.`,
    bewegungen: schmal.map((q, i) => rein(q, 0.6 + i * 1.6, 1.2)),
    fahnen: schmal.map((q, i) => ({ an: P(q.u, tief, 1500 - i * 350), text: `${cm(q.br)} cm`, dx: i % 2 ? 90 : -90, dy: -40, ab: 1.6 + i * 1.6 })),
  }] : []), {
    titel: 'Kontrolle', dauer: 5, kamera: innen, farbig: alt, waende,
    text: 'Mit der Hand über alle Fugen fahren: nirgends ein Spalt, nichts steht über die Ständer heraus. Erst dann kommt die OSB davor.',
  }] }
}

/* ── 07 OSB innen ── */
function osbInnen(w, im) {
  const { P, H, lang, tief, richt } = w, waende = [w.modul, ...w.nachbarnAW], pi = im('PI'), osn = im('OSN'), klf = im('KLF')[0], klr = im('KLR')[0], mdg = w.rolle('MDG')[0]
  const alt = [...rahmen(w), ...w.rolle('BP', 'MDG'), ...w.rolle('PI', 'KLF', 'OSN').filter((q) => /\.03$/.test(q.b.schritt))].map((q) => q.b), dgf = w.rolle('DGF').map((q) => q.b), zu = (q) => osn.find((o) => o.u > q.u0 && o.u < q.u1)
  const unter = (q) => mdg && q.u1 > mdg.u0 && q.u0 < mdg.u1
  // Montagediagonale im Weg: erst die Platten daneben, dann ist die Wand steif und die Latte darf ab
  const erst = [...pi].sort((a, b) => unter(a) - unter(b) || (b.u1 - b.u0) - (a.u1 - a.u0)), vorher = erst.filter((q) => !unter(q)), danach = erst.filter((q) => unter(q) && q !== erst[0])
  const e = erst[0], ne = zu(e), pts = ne.b.teile.zyl.map((q, i) => ({ i, p: w.Q(q) }))
  const innen = { pos: P(lang * 0.4, 5200, 1800), ziel: P(lang * 0.5, 0, 1250) }
  const streifen = w.rolle('PI').filter((q) => !pi.some((p) => p.b === q.b))
  // Randreihe an der Kante ohne Öffnung, für die Nahaufnahme
  const rand = [e.u0 + 20, e.u1 - 20].map((u) => pts.filter((q) => Math.abs(q.p[0] - u) < 7).sort((a, b) => a.p[2] - b.p[2])).sort((a, b) => b.length - a.length)[0]
  const reihe = rand.filter((q) => q.p[2] > 700).slice(0, 5), u = reihe[0].p[0], rechts = u > e.u
  // Zwischenständer zum Zeigen: volle Nagelreihe mit 15 cm Abstand, zuerst auf Platte 1, sonst auf der nächsten
  const reihen = (q) => {
    const n = zu(q).b.teile.zyl.map((v, k) => ({ i: k, p: w.Q(v) }))
    return [...new Set(n.map((v) => Math.round(v.p[0])))].filter((v) => v > q.u0 + 60 && v < q.u1 - 60)
      .map((v) => n.filter((x) => Math.abs(x.p[0] - v) < 2 && x.p[2] > 700 && x.p[2] < H - 200).sort((a, b) => a.p[2] - b.p[2]))
      .find((l) => l.length > 4 && l[1].p[2] - l[0].p[2] > 120 && l[2].p[2] - l[1].p[2] > 120)
  }
  const mp = erst.find((q) => reihen(q)), mitte = mp ? reihen(mp).slice(0, 5) : [], mitteU = mitte.length ? mitte[0].p[0] : 0
  const uebrig = pts.filter((q) => !reihe.includes(q)).map((q) => q.i)
  const klinke = pi.map((q) => ({ q, c: (q.b.aussparungen || []).find((c) => c.u1 < 600) })).filter((x) => x.c)
  const nr = erst.map((q, i) => ({ an: P(q.u, tief + 15, 1400), text: String(i + 1), dx: 0, dy: 0 }))
  const platte = (q, start) => [{ b: q.b, start, dauer: 1.1, von: richt(0, 600, 0) }, { b: zu(q).b, start: start + 1.3, dauer: 0.6 }]
  const kap = [{
    titel: 'Überblick', dauer: 5.5, kamera: innen, farbig: [...alt, ...dgf], waende,
    text: `${pi.length} OSB-Platten (${e.b.buchstabe}) machen die Wand steif und luftdicht. Die Zahlen zeigen die Reihenfolge: zuerst die Platten neben der Montagediagonale.`,
    fahnen: [...nr, ...streifen.map((q) => ({ an: P(q.u, tief + 15, 2300), text: 'OSB-Streifen: hier steht die Innenwand (ausgeblendet)', dx: 40, dy: -80 }))],
  }]
  if (klinke.length) {
    const { q, c } = klinke[0], v = w.Q(q.b.lage.ursprung)[0], l = v + c.v0, r = v + c.v1
    kap.push({
      titel: 'Für die Zuganker ausschneiden', dauer: 7, kamera: { pos: P(l - 420, 1150, 620), ziel: P((l + r) / 2, tief, 210) }, waende, farbig: [...alt, ...dgf],
      text: `Am Endständer sitzt innen ein Zuganker aus Stahl. Dort schneidet ihr die Platte ${cm(c.v1 - c.v0)} cm breit und ${cm(c.u1)} cm hoch aus. Rund um den Anker bleiben 5 mm Luft.`,
      schnur: [{ a: P(l, tief + 2, 0), b: P(l, tief + 2, c.u1 + 10), ab: 1 }, { a: P(l, tief + 2, c.u1 + 10), b: P(r, tief + 2, c.u1 + 10), ab: 1 }, { a: P(r, tief + 2, 0), b: P(r, tief + 2, c.u1 + 10), ab: 1 }],
      masse: [{ a: P(l, tief + 4, c.u1 + 30), b: P(r, tief + 4, c.u1 + 30), text: `${cm(c.v1 - c.v0)} cm`, dy: -20, ab: 1.4 }, { a: P(r + 25, tief + 4, 10), b: P(r + 25, tief + 4, c.u1 + 10), text: `${cm(c.u1)} cm`, dx: 48, ab: 1.4 }],
      fahnen: [{ an: P((l + r) / 2, tief + 5, 300), text: 'Zuganker', chip: 'F', dx: -140, dy: -30 }],
    })
  }
  kap.push({
    titel: 'Erste Platte auf 1-cm-Klötze stellen', dauer: 6.5, kamera: { pos: P(e.u - 1700, 4000, 1700), ziel: P(e.u - 100, tief, 1160) }, waende, farbig: [...alt, ...dgf],
    text: `Platte 1 hochkant auf 1 cm dicke Klötze stellen und an die Ständer drücken. Jeder Rand liegt auf einem Ständer${streifen.length ? ' oder auf der Latte neben dem OSB-Streifen' : ''}.`,
    bewegungen: [{ b: e.b, start: 0.6, dauer: 1.6, von: richt(0, 700, 0) }],
    masse: [{ a: P(e.u0, tief + 18, H - 360), b: P(e.u1, tief + 18, H - 360), text: `${cm2(e.u1 - e.u0)} cm`, dy: -18, ab: 2.4 }],
    fahnen: [{ an: P(e.u0 + 130, tief + 15, 5), text: '1 cm Luft zum Beton', dx: -150, dy: -20, ab: 2.4 }],
  }, {
    titel: 'Am Rand alle 7,5 cm ein Nagel', dauer: 7.5, kamera: { pos: P(u + (rechts ? -430 : 430), 950, reihe[2].p[2] + 160), ziel: P(u + (rechts ? -40 : 40), tief, reihe[2].p[2]) }, waende, farbig: [...alt, ...dgf],
    text: `Rillennägel 2,8 × 60 (${ne.b.buchstabe}), 2 cm von der Plattenkante, rundum an allen Rändern.${im('ALL').length || w.rolle('ALL').length ? ' Auf den schmalen Auflagerlatten nur 1,5 cm.' : ''} Der Kopf sitzt bündig. Zu tief eingeschossen hält er nicht mehr.`,
    bewegungen: reihe.map((q, i) => ({ b: ne.b, teil: q.i, start: 0.6 + i * 0.75, dauer: 0.6 })),
    masse: [1, 2].map((i) => ({ a: P(u, tief + 18, reihe[i].p[2]), b: P(u, tief + 18, reihe[i + 1].p[2]), text: `${cm(reihe[i + 1].p[2] - reihe[i].p[2])} cm`, dx: rechts ? -52 : 52, ab: 1.8 + i * 0.75 }))
      .concat({ a: P(u, tief + 18, reihe[0].p[2] - 25), b: P(rechts ? e.u1 : e.u0, tief + 18, reihe[0].p[2] - 25), text: `${cm(Math.abs((rechts ? e.u1 : e.u0) - u))} cm`, dy: 22, ab: 2.4 }),
  })
  kap[kap.length - 1].bewegungen.push({ b: ne.b, teil: uebrig, start: 5.6, dauer: 0.6 })
  const folge = vorher.slice(1)
  kap.push({
    titel: 'Montagediagonale abnehmen, Rest beplanken', dauer: 1 + folge.length * 2.2 + 1.2 + danach.length * 2.2 + 1.2, kamera: innen, waende, farbig: [...alt, ...dgf],
    text: `${folge.length ? 'Erst Platte 2 fertig nageln. ' : ''}Jetzt hält die OSB die Wand im Lot, die Diagonale darf ab. Danach die restlichen Platten, jede sofort rundum nageln.`,
    bewegungen: [...folge.flatMap((q, i) => platte(q, 0.4 + i * 2.2)), ...danach.flatMap((q, i) => platte(q, 1.4 + (folge.length + i) * 2.2))],
    weg: mdg && danach.length ? [{ b: mdg.b, start: 0.9 + folge.length * 2.2 }] : [],
    fahnen: nr.map((q, i) => ({ ...q, ab: i ? 1.5 + (i - 1) * 2.2 + (i > folge.length ? 1 : 0) : 0 })),
  })
  if (mitte.length) kap.push({
    titel: 'Auf den Ständern dazwischen: höchstens 15 cm', dauer: 6, kamera: { pos: P(mitteU - 750, 1650, mitte[1].p[2] + 280), ziel: P(mitteU, tief, mitte[1].p[2] + 60) }, waende, farbig: [...alt, ...dgf],
    text: 'An Ständern mitten in der Platte reicht der doppelte Abstand. Den Riss für die Ständermitte vorher auf die Platte übertragen. Daneben getroffen? Nagel ziehen, Loch später überkleben.',
    schnur: { a: P(mitteU, tief + 16, 20), b: P(mitteU, tief + 16, H), ab: 0.2 },
    masse: [0, 1, 2].map((i) => ({ a: P(mitteU, tief + 18, mitte[i].p[2]), b: P(mitteU, tief + 18, mitte[i + 1].p[2]), text: `${cm(mitte[i + 1].p[2] - mitte[i].p[2])} cm`, dx: 52, ab: 1 + i * 0.7 })),
  })
  if (klf) kap.push({
    titel: 'Jede Fuge überkleben', dauer: 6.5, kamera: { pos: P(lang * 0.3 - 300, 3000, 1700), ziel: P(lang * 0.42, tief, 1100) }, waende, farbig: alt,
    text: `Fugen staubfrei wischen. Klebeband 60 mm (${klf.b.buchstabe}) mittig auf jede Fuge, ohne Falten, mit dem Andrückroller fest anreiben. ${streifen.length ? 'Neben der Innenwand nur noch das Schutzpapier abziehen, das Band klebt dort schon halb.' : 'Auch die Ausschnitte an den Zugankern bekommen Band.'}`,
    bewegungen: klf.b.teile.quader.map((_, i) => ({ b: klf.b, teil: i, start: 0.5 + i * 0.65, dauer: 0.7, von: richt(0, 160, 0) })),
    fahnen: [{ an: P(pi[0].u1, tief + 16, 1500), text: 'mittig auf der Fuge', chip: klf.b.buchstabe, dx: -130, dy: -50, ab: 1.4 }],
  })
  if (klr) kap.push({
    titel: 'Unten an die Bodenplatte anschließen', dauer: 6.5, kamera: { pos: P(klr.u0 + 300, 1400, 620), ziel: P(klr.u0 + 900, tief, 40) }, waende, farbig: alt,
    text: `Überstehende Sperrbahn bündig mit der OSB abschneiden, Beton abfegen und grundieren. Das breite Anschlussband (${klr.b.buchstabe}) halb auf die OSB, halb auf den Boden kleben. Die Klötze vorher herausziehen.`,
    bewegungen: klr.b.teile.quader.map((_, i) => ({ b: klr.b, teil: i, start: 0.6 + i * 0.8, dauer: 0.9, von: richt(0, 160, 60) })),
    fahnen: [{ an: P(klr.u0 + 700, tief + 17, 35), text: 'halb auf der Platte', dx: -80, dy: -90, ab: 2.6 }, { an: P(klr.u0 + 900, tief + 60, OK + 2), text: 'halb auf dem Beton', dx: 60, dy: 80, ab: 2.6 }],
  })
  kap.push({
    titel: 'Kontrolle', dauer: 5.5, kamera: innen, waende, farbig: alt,
    text: `Alle Ränder genagelt, alle Fugen und Ausschnitte verklebt, unten rundum angeschlossen. Insgesamt ${summe(osn)} Nägel. Ab jetzt wird diese Platte nicht mehr durchbohrt.`,
  })
  return { kapitel: kap }
}

const BUCH = {
  'wand.vormontage': vormontage, 'wand.aufrichten': aufrichten, 'wand.befestigen': befestigen, 'wand.wetterschutz': holzfaser,
  'wand.daemmung_klemmfilz': daemmung, 'wand.osb_innen': osbInnen,
  'studio.rahmen': studioRahmen, 'studio.aufrichten': studioAufrichten, 'studio.tuersturz': tuerstuerze,
  'wand.gk_seite1': gipskartonSeite, 'wand.daemmung_hohlraum': hohlraum, 'wand.schliessen': gipskartonSeite, 'wand.leitungen': leitungen,
}
