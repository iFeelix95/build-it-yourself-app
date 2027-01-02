/** Gartenstudio: ein Schritt für die Schrittseite. Handgriffe aus dem Drehbuch der Animation, Zeichnung aus dem Blatt, Paket aus den Bauteilen */
import { regie } from '../anim/dachRegie.js'
import { wandRegie } from '../anim/wandRegie.js'
import { buildRoofPlan } from '../anim/roofPlan.js'
import { dachBlatt } from '../anim/dachPlaene.js'
import { wandBlatt } from '../anim/wandPlaene.js'
import { altTeile, paketListe } from '../anim/studioPlaene2.js'
import { titelFuer, zerlege } from '../anim/studioBild.js'
import { ANSICHT } from './studioAnsicht.js'

const NUR_3D = /\s*\(((?:Die Vorderwand ist|Wände im Vordergrund sind) ausgeblendet\.)\)/
/** Listen, die zum Bereitlegen gehören und nicht zu einem Handgriff */
const ZUM_PAKET = ['Gut zu wissen', 'So viel Band', 'Was nicht im Paket liegt', 'Vorher mit der Elektrofachkraft klären']


export function studioSchritt(exp, id) {
  const s = exp.schritte.find((q) => q.id === id), wand = /^W\d/.test(s.modul), a = ANSICHT[id] || {}
  const teile = exp.bauteile.filter((b) => b.schritt === id && (b.profil || b.lage || b.teile)).sort((p, q) => p.reihenfolge - q.reihenfolge)
  const buch = wand ? wandRegie(s, exp, s.modul) : regie(s, teile, null, exp.bauteile, exp)
  const blatt = wand ? wandBlatt(s, exp, s.modul) : dachBlatt(buildRoofPlan(exp, id), exp)
  const { zeichnung, titel, listen, notizen, texte } = zerlege(blatt.svg)
  const pruefen = listen.find((l) => l.haken)?.punkte || []
  const m = s.montage || {}, kap = buch?.kapitel || []
  const handgriffe = kap.map((k, i) => {
    const n = i + 1, b = a.bild?.[i], text = a.text?.[n] || k.text
    let bild = null
    if (b) {
      const [nr, x, y, w, h, allein] = b, [, bx, by, bw, bh] = blatt.bilder[nr], feld = [bx + x, by + y, w, h].map(Math.round)
      bild = { feld, rand: allein ? feld : [bx, by, bw, bh].map(Math.round), allein: !!allein, titel: titelFuer(titel, feld) }
      if (a.titel?.[n]) bild.titel = { t: a.titel[n][0], sub: a.titel[n][1] }
      // Ausschnitt nur um eine Maßkette: erklären, was die Zahlen heißen, statt die Lage des Blatts zu wiederholen
      const notiz = h < 320 && notizen.find((q) => q.y > by + y && q.y < by + y + h + 110)
      if (notiz && bild.titel) bild.titel = { ...bild.titel, sub: notiz.t }
    }
    return {
      titel: k.titel, text: text.replace(NUR_3D, ''), nur3d: (NUR_3D.exec(k.text) || [])[1] || null, bild,
      achtung: a.achtung === n ? m.hinweis : null,
      tipps: a.tipps?.[n] ? listen.find((l) => l.kopf === a.tipps[n]) || null : null,
      pruefen: n === kap.length ? pruefen : [],
    }
  })
  return {
    id, titel: s.titel, minuten: m.zeit_min || 0, personen: m.personen || 2, zeichnung, texte, handgriffe,
    paket: paketListe(exp, s, { alt: altTeile(s.modul) }), paketHinweise: listen.filter((l) => ZUM_PAKET.includes(l.kopf)),
  }
}

export const dauerText = (min) => (min < 90 ? `${min} min` : `${(min / 60).toLocaleString('de-DE', { maximumFractionDigits: 1 })} h`)
