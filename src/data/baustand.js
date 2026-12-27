/**
 * Baustand der Anleitung: Was ist fertig, was ist in Arbeit, was fehlt noch ganz?
 * (Nicht zu verwechseln mit dem Baufortschritt des Kunden, src/utils/fortschritt.js.)
 *
 * Der Stand wird aus dem Export gerechnet und zieht mit jedem neuen Export von selbst nach:
 * - fertig:    Arbeitsanweisung, Bild (Zeichnung/Animation) und Bauteile sind da
 * - teilweise: davon fehlt etwas
 * - offen:     weder Bauteile noch Arbeitsanweisung, nur der Titel aus dem Bauablauf
 * Von Hand gepflegt sind nur die Gründe (GRUENDE), die geplanten Abschnitte (GEPLANT) und bekannte Punkte (PUNKTE).
 * Ein Grund erscheint nur, solange ein passender Schritt nicht fertig ist.
 */
import { dachSchritte, szeneVon } from '../anim/roofPlan.js'

export const STAND_TEXT = { fertig: 'Anleitung fertig', teilweise: 'In Arbeit', offen: 'Folgt' }

/** Reihenfolge, in der die Lücken gefüllt werden (Felix, 26.12.2026) */
export const PAKETE = [
  { nr: 1, titel: 'Installationsebene der Außenwände und Kabel unter der Decke' },
  { nr: 2, titel: 'Hausanschlüsse, Strangentlüftung und Heizung' },
  { nr: 3, titel: 'Decke von innen und Gipskarton der Außenwände' },
  { nr: 4, titel: 'Fußbodenheizung und Boden' },
  { nr: 5, titel: 'Oberflächen und Endmontage' },
]

/** Was an unfertigen Schritten fehlt; `schritt` passt auf die Schritt-ID, der erste Treffer gilt */
const GRUENDE = [
  { schritt: /^TG\.01$/, paket: 2, text: 'Hausanschlüsse für Wasser, Strom und Telekommunikation' },
  { schritt: /^TG\.02$/, paket: 2, text: 'Zeichnung und Animation der Strangentlüftung' },
  { schritt: /^TG\.03$/, paket: 2, text: 'Wärmepumpe, Speicher und Heizungsleitungen im Technikraum' },
  { schritt: /^W\d+\.08$/, paket: 1, text: 'Lattung vor den Außenwänden, Kabel und Dosen' },
  { schritt: /^TG\.04$/, paket: 1, text: 'Kabel unter der Decke' },
  { schritt: /^LU\.\d+$/, paket: 3, text: 'Luke mit Treppe zum Spitzboden' },
  { schritt: /^ZP\.\d+$/, paket: 1, text: 'Zählerschrank, Kabelkanäle und Netzwerkkasten' },
  { schritt: /^TG\.05$/, paket: 1, text: 'Prüfliste und Fotos vor dem Schließen der Wände' },
  { schritt: /^DK\.0[12]$/, paket: 3, text: 'Dämmung und luftdichte Folie der Decke' },
  { schritt: /^DK\.03$/, paket: 3, text: 'Dichtheitsprüfung' },
  { schritt: /^DK\.04$/, paket: 3, text: 'Lattung unter der Decke' },
  { schritt: /^DK\.05$/, paket: 3, text: 'Gipskarton der Decke' },
  { schritt: /^W\d+\.11$/, paket: 3, text: 'Gipskartonplatten der Außenwände' },
  { schritt: /^GA\.\d+$/, paket: 3, text: 'Gipskarton an den Außenwänden dieses Raums' },
  { schritt: /^FB\.\d+$/, paket: 4, text: 'Bodenbelag und Duschfläche' },
  { schritt: /^TG\.06$/, paket: 5, text: 'Schalter, Leuchten, WC, Waschtisch, Dusche und Inbetriebnahme' },
]

/** Abschnitte, die im Bauablauf noch ganz fehlen; `da` = Modul im Export, das sie ersetzt; `vor` = ablauf[].id danach */
export const GEPLANT = [
  { id: 'plan-boden', titel: 'Fußbodenheizung und Boden', paket: 4, da: 'FB', vor: 'fertigstellung', text: 'Dämmung, Heizrohre, Estrich, Bodenbelag und Duschfläche' },
  { id: 'plan-oberflaechen', titel: 'Wände und Decken fertig machen', paket: 5, da: 'OF', vor: 'fertigstellung', text: 'Fugen spachteln, Fliesen und Malern' },
]

/** Bekannte offene Punkte in Abschnitten, die sonst fertig sind (ablauf[].id) */
const PUNKTE = {
  rohbau_waende: ['Vier Innenwände berühren die Deckenbalken, dort fehlt noch die 4 cm hohe Gleitfuge.'],
  aussen: ['Die Platten sind im Modell höher als das Produkt in der Preisliste.'],
  unterdach: ['An der Traufe fehlt der Windschutz für die oberen 8 cm der Deckendämmung.'],
  luftdicht: ['Die Ausschnitte für die Zuganker fehlen in den Daten, und die Platten sind höher als das Produkt in der Preisliste.'],
  vorwand_bad: ['Duschablauf und Duschfläche kommen mit dem Boden, WC, Waschtisch und Armaturen mit der Endmontage.'],
}

/** Bei der Durchsicht am 26.12.2026 herausgenommen oder berichtigt */
export const AUFGERAEUMT = [
  { titel: 'Alte Bad-Vorwand (VW1)', text: 'Stand als zweite Anleitung neben dem echten Bad. Der Übungsraum ist aus der Übersicht entfernt.' },
  { titel: 'Vorwände im Abschnitt Leitungen', text: 'Das Bad hat dafür einen eigenen, fertigen Abschnitt. Hier bleibt nur die Strangentlüftung.' },
  { titel: 'Lüftungsanlage', text: 'Ist nicht geplant und steht deshalb nicht mehr in den Schritten für Heizung und Endmontage.' },
]

/**
 * Überholte Schritttitel, solange der Export sie noch so liefert. Mit geänderter steps.json greift hier nichts mehr.
 */
const TITEL = {
  'Vorwandinstallation Bad, WC, Küche, HWR: Träger, Abwasser DN 50–100 an die Stutzen aus der Bodenplatte, Trinkwasser': 'Strangentlüftung: Rohr durch die Decke in den Spitzboden führen',
  'Heizung und Lüftung: Geräte HWR, Leitungen und Kanäle': 'Heizung: Geräte im Technikraum und Leitungen',
  'Endmontage Elektro, Sanitär, Heizung/Lüftung, Inbetriebnahme (Fachbetrieb)': 'Endmontage Elektro, Sanitär und Heizung, Inbetriebnahme (Fachbetrieb)',
}
const HINWEIS_ALT = / Bisher ist nur das obere Stück der Strangentlüftung ausgearbeitet, der Rest folgt mit dem Pilot an der Wand zwischen Bad und Technik\./
const PHASEN_TITEL = { 'Leitungen durch die Hülle und in Vorwänden': 'Hausanschlüsse, Entlüftung und Heizung' }

/** Innenwand ohne Leitungen (W20): Der Schritt bleibt stehen, sagt aber, dass es nichts zu verlegen gibt. Erst, wenn andere Wände ihre Kabel haben. */
function ohneLeitungen(exp) {
  const l = (exp.schritte || []).filter((s) => s.vorlage === 'wand.leitungen'), belegt = new Set((exp.bauteile || []).map((b) => b.schritt))
  if (!l.some((s) => belegt.has(s.id))) return
  for (const s of l) {
    if (belegt.has(s.id)) continue
    s.ohneBauteile = true
    s.titel = 'Keine Leitungen in dieser Wand'
    s.vorlage = 'wand.ohne_leitungen'
  }
}

/** Ändert den Export an Ort und Stelle und gibt ihn zurück; mehrfach aufrufbar */
export function raeumeAblaufAuf(exp) {
  for (const s of exp.schritte || []) {
    if (TITEL[s.titel]) s.titel = TITEL[s.titel]
    if (s.montage && s.montage.hinweis) s.montage.hinweis = s.montage.hinweis.replace(HINWEIS_ALT, '')
  }
  for (const p of exp.ablauf || []) if (PHASEN_TITEL[p.titel]) p.titel = PHASEN_TITEL[p.titel]
  ohneLeitungen(exp)
  return exp
}

/** Stand aller Schritte: Map Schritt-ID → 'fertig' | 'teilweise' | 'offen' (je Export einmal gerechnet) */
const cache = new WeakMap()
export function schrittStaende(exp) {
  if (cache.has(exp)) return cache.get(exp)
  const teile = new Map()
  for (const b of exp.bauteile) if (b.schritt) teile.set(b.schritt, (teile.get(b.schritt) || 0) + 1)
  const dach = new Set(dachSchritte(exp))
  const typ = new Map(exp.module.map((m) => [m.id, m.typ]))
  const out = new Map(exp.schritte.map((s) => {
    const wand = typ.get(s.modul) === 'wand'
    const anweisung = !!(s.montage && s.montage.handgriffe && s.montage.handgriffe.length)
    const bauteile = teile.has(s.id)
    const bild = wand || dach.has(s.id) || !!szeneVon(s, exp)
    // Reine Handlungen (z. B. AB.01 anzeichnen und bohren) brauchen keine Bauteile, Wandschritte immer
    const fertig = !!s.ohneBauteile || (anweisung && bild && (bauteile || !wand))
    return [s.id, fertig ? 'fertig' : anweisung || bauteile ? 'teilweise' : 'offen']
  }))
  cache.set(exp, out)
  return out
}

/** Stand mehrerer Schritte zusammen */
export function gesamtStand(staende) {
  if (staende.every((s) => s === 'fertig')) return 'fertig'
  return staende.every((s) => s === 'offen') ? 'offen' : 'teilweise'
}

export const grundFuer = (id) => GRUENDE.find((g) => g.schritt.test(id)) || { paket: null, text: 'Bauteile und Zeichnung' }

/** Zusammenfassung für Karten und Übersicht: { stand, fertig, gesamt, gruende: [{ text, paket }], punkte } */
export function standVonSchritten(exp, ids, ablaufId) {
  const st = schrittStaende(exp)
  const staende = ids.map((id) => st.get(id) || 'offen')
  const gruende = []
  ids.forEach((id, i) => {
    if (staende[i] === 'fertig') return
    const g = grundFuer(id)
    if (!gruende.some((x) => x.text === g.text)) gruende.push({ text: g.text, paket: g.paket })
  })
  return {
    stand: gesamtStand(staende),
    fertig: staende.filter((s) => s === 'fertig').length,
    gesamt: ids.length,
    gruende,
    punkte: PUNKTE[ablaufId] || [],
  }
}
