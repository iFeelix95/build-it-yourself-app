/**
 * Modulliste der App = Wände aus dem Revit-Projekt-Export + von Hand gepflegte Module.
 *
 * - Export mit `ablauf[]` (steps.json v4, Gewerke-Ablauf): ein Modul je Bauabschnitt in Bau-Reihenfolge.
 * - Älterer Export: jede Wand, der mindestens ein Bauteil mit Arbeitsschritt zugewiesen ist, wird ein Modul
 *   (W1, W2 … in der Reihenfolge der Nummern = Aufstellreihenfolge aus dem Schrittplaner).
 * - Von Hand gepflegte Platzhalter (`platzhalter: 'W4'`) verschwinden, sobald der Export diese Wand liefert.
 * - Fehlt der Export oder ist er kaputt, zeigt die App nur die Hand-Module (nichts geht kaputt).
 */
import { useEffect, useState } from 'react'
import { loadExport, SZENE_DACH } from './biyExport'
import { GEPLANT, standVonSchritten } from './baustand'
import { modules as handModules, PROJEKT_EXPORT, wandWerkzeuge } from './modules'

/** Bauabschnitte (ablauf[].id), die in der Übersicht unter „Rohbau“ stehen; alle übrigen unter „Hülle & Ausbau“ */
export const ROHBAU_ABSCHNITTE = ['vorleistung', 'rohbau_waende', 'aussen']
/** Bauabschnitte unter „Decken & Dach – Hülle schließen“ (M3: Fenster, Türen, Fassade) */
export const DACH_ABSCHNITTE = SZENE_DACH

const nr = (id) => Number(String(id).replace(/\D+/g, '')) || 0

/** Wände mit mindestens einem zugewiesenen Arbeitsschritt (in Revit „angeleitet“) */
const angeleitet = (exp) => exp.module.filter((m) => m.typ === 'wand' && exp.bauteile.some((b) => b.modul === m.id && b.schritt))

/**
 * steps.json v4 (Export mit `ablauf[]`): ein Modul je Bauabschnitt, Gewerk für Gewerk übers ganze Haus.
 * Gezeigt werden die Schritte der angeleiteten Wände (und Modulschritte wie Dach/TGA, falls im Export).
 */
export function phaseModulesFromExport(exp, datei) {
  const waende = angeleitet(exp).map((m) => m.id)
  const set = new Set(waende)
  const byId = new Map(exp.schritte.map((s) => [s.id, s]))
  const out = []
  // Grundriss für die Wandauswahl (Wandachsen in mm, alle Wände des Exports)
  const grundriss = exp.module.filter((m) => m.typ === 'wand' && m.achse)
    .map((m) => ({ id: m.id, art: m.art, a: m.achse.start.slice(0, 2), b: m.achse.ende.slice(0, 2) }))
  ;(exp.ablauf || []).forEach((ph, i) => {
    const st = ph.schritte.map((id) => byId.get(id)).filter((s) => s && (set.has(s.modul) || !/^W\d+$/.test(s.modul)))
    if (!st.length) return
    const n = exp.bauteile.filter((b) => st.some((s) => s.id === b.schritt)).length
    const wn = [...new Set(st.map((s) => s.modul).filter((m) => set.has(m)))]
    const phase = ROHBAU_ABSCHNITTE.includes(ph.id) ? 'tragwerk' : DACH_ABSCHNITTE.includes(ph.id) ? 'decken-dach' : 'ausbau'
    const stand = (ids) => standVonSchritten(exp, ids, ph.id)
    // Abschnitte, die im Bauablauf noch fehlen, an ihrem späteren Platz zeigen
    GEPLANT.filter((g) => g.vor === ph.id && !exp.schritte.some((s) => s.modul === g.da)).forEach((g) => out.push({
      id: g.id, title: g.titel, shortTitle: g.titel, titel: g.titel, category: 'Bauablauf', duration: '–', locked: false,
      phase, ablaufId: g.id, geplant: true, description: g.text, steps: [], materials: [], tools: [],
      baustand: { stand: 'offen', fertig: 0, gesamt: 0, gruende: [{ text: g.text, paket: g.paket }], punkte: [] },
    }))
    out.push({
      id: 'ba' + String(i + 1).padStart(2, '0'),
      title: `Bauabschnitt ${i + 1} – ${ph.titel}`,
      shortTitle: `${i + 1}. ${ph.titel}`,
      category: 'Bauablauf',
      duration: '–',
      completed: false,
      locked: false,
      price: '89',
      // Gruppe in der Modulübersicht: Rohbau (Wände stellen, Holzfaser außen), danach Hülle & Ausbau
      phase,
      ablaufId: ph.id,
      titel: ph.titel,
      schrittZahl: st.length,
      // Baustand der Anleitung (fertig / in Arbeit / folgt), nicht der Baufortschritt des Kunden
      baustand: stand(st.map((s) => s.id)),
      schrittIds: st.map((s) => s.id),
      grundriss,
      description: [`${st.length} ${st.length === 1 ? 'Schritt' : 'Schritte'}`, wn.length ? `Wände ${wn.join(', ')}` : null, `${n} Bauteile aus dem Revit-Modell`].filter(Boolean).join(' · '),
      tools: wandWerkzeuge,
      export: { datei, phase: ph.id, waende },
      ausExport: true,
      bauabschnitt: true,
      // Auswahl in der Modulübersicht: jede Wand einzeln (weniger Seiten am Stück)
      wandAuswahl: wn.map((id) => {
        const m = exp.module.find((x) => x.id === id)
        return { id, art: m && m.art === 'IW' ? 'Innenwand' : 'Außenwand', schritte: st.filter((s) => s.modul === id).length, schrittIds: st.filter((s) => s.modul === id).map((s) => s.id), baustand: stand(st.filter((s) => s.modul === id).map((s) => s.id)) }
      }),
      // Modulschritte ohne Wand in einem Wand-Bauabschnitt (z. B. WR Aussteifung nach dem Stellen aller Wände): eigene Karte
      zusatz: wn.length ? [...new Set(st.map((s) => s.modul).filter((m) => !/^W\d+$/.test(m)))].map((id) => {
        const m = exp.module.find((x) => x.id === id)
        const titel = (m && m.titel) || id
        const ids = st.filter((s) => s.modul === id).map((s) => s.id)
        return { id, titel, kurz: id === 'TG' ? 'Haustechnik' : titel.split(' ')[0], schritte: ids.length, schrittIds: ids, baustand: stand(ids) }
      }) : [],
    })
  })
  return out
}

export function modulesFromExport(exp, datei) {
  if (exp.ablauf && exp.ablauf.length) return phaseModulesFromExport(exp, datei)
  return exp.module
    .filter((m) => m.typ === 'wand' && exp.bauteile.some((b) => b.modul === m.id && b.schritt))
    .map((m) => {
      const art = m.art === 'IW' ? 'Innenwand' : 'Außenwand'
      const laenge = m.laenge ? `${(m.laenge / 1000).toLocaleString('de-DE', { maximumFractionDigits: 2 })} m` : null
      const n = exp.bauteile.filter((b) => b.modul === m.id && b.schritt).length
      return {
        id: m.id.toLowerCase(),
        title: `Bauteil ${m.id} – ${art}`,
        shortTitle: `${m.id} – ${art}`,
        category: 'Wände',
        duration: '–',
        completed: false,
        locked: false,
        price: '89',
        phase: 'tragwerk',
        description: [laenge && `Wandelement ${laenge}`, m.wandtyp, `${n} Bauteile aus dem Revit-Modell`].filter(Boolean).join(' · '),
        tools: wandWerkzeuge,
        export: { datei, modul: m.id },
        ausExport: true,
      }
    })
}

/** Bauabschnitt auf eine Wand eingeschränkt (Auswahl im Dropdown der Modulübersicht) */
export function moduleForWall(mod, wall) {
  if (!wall || !mod.wandAuswahl) return mod
  const w = mod.wandAuswahl.find((x) => x.id === wall)
  return {
    ...mod,
    id: `${mod.id}-${wall.toLowerCase()}`,
    title: `${mod.title} · ${wall}`,
    shortTitle: `${mod.shortTitle} · ${wall}`,
    description: w ? `${wall} – ${w.art} · ${w.schritte} ${w.schritte === 1 ? 'Schritt' : 'Schritte'}` : mod.description,
    // eine Wand: nur ihre Schritte, keine Modulschritte des Bauabschnitts (die haben eine eigene Karte)
    export: { ...mod.export, waende: [wall], module: [] },
  }
}

/** Bauabschnitt auf ein Modul ohne Wand eingeschränkt (z. B. WR Aussteifung im Bauabschnitt Rohbau) */
export function moduleForZusatz(mod, id) {
  const z = (mod.zusatz || []).find((x) => x.id === id)
  if (!z) return mod
  return {
    ...mod,
    id: `${mod.id}-${id.toLowerCase()}`,
    title: `${mod.title} · ${z.titel}`,
    shortTitle: `${mod.shortTitle} · ${z.titel}`,
    description: `${z.titel} · ${z.schritte} ${z.schritte === 1 ? 'Schritt' : 'Schritte'}`,
    export: { ...mod.export, waende: [], module: [id] },
  }
}

/** Modul zu einer ID aus der Adresse („ba02“, „ba02-w1“, „ba02-wr“), mit seinem Platz in der Übersicht */
export function findModule(modules, id) {
  for (const m of modules) {
    if (m.id === id) return { module: m, pfad: { gruppe: m.phase, modul: (m.wandAuswahl || []).length > 1 ? m.id : null } }
    const pfad = { gruppe: m.phase, modul: m.id }
    const w = (m.wandAuswahl || []).find((x) => `${m.id}-${x.id.toLowerCase()}` === id)
    if (w) return { module: moduleForWall(m, w.id), pfad: m.wandAuswahl.length > 1 ? pfad : { ...pfad, modul: null } }
    const z = (m.zusatz || []).find((x) => `${m.id}-${x.id.toLowerCase()}` === id)
    if (z) return { module: moduleForZusatz(m, z.id), pfad }
  }
  return null
}

export function mergeModules(hand, fromExport) {
  // Wände aus dem Export: alte Modul-IDs (w4) und Wände der Bauabschnitte (W4 in „Rohbau“) ersetzen Platzhalter
  const have = new Set([...fromExport.map((m) => m.id), ...fromExport.flatMap((m) => (m.wandAuswahl || []).map((w) => w.id.toLowerCase()))])
  const dach = fromExport.some((m) => m.phase === 'decken-dach')
  const keep = hand.filter((m) => !m.archiv && !(m.platzhalter && have.has(m.platzhalter.toLowerCase())) && !(dach && m.placeholder && m.phase === 'decken-dach'))
  const abschnitte = fromExport.filter((m) => m.bauabschnitt || m.geplant) // Reihenfolge = Bauablauf, nicht umsortieren
  const walls = [...abschnitte,
    ...[...fromExport.filter((m) => !m.bauabschnitt && !m.geplant), ...keep.filter((m) => m.phase === 'tragwerk')].sort((a, b) => nr(a.id) - nr(b.id))]
  const rest = keep.filter((m) => m.phase !== 'tragwerk')
  return [...walls, ...rest].map((m, i) => ({ ...m, step: String(i + 1).padStart(2, '0') }))
}

/** @returns {{ modules: object[], loading: boolean, error: string|null }} */
export function useModules() {
  const [state, setState] = useState({ list: null, error: null })
  useEffect(() => {
    let alive = true
    loadExport(PROJEKT_EXPORT)
      .then((exp) => { if (alive) setState({ list: modulesFromExport(exp, PROJEKT_EXPORT), error: null }) })
      .catch((e) => { if (alive) setState({ list: [], error: e.message || String(e) }) })
    return () => { alive = false }
  }, [])
  return {
    modules: mergeModules(handModules, state.list || []),
    loading: state.list === null,
    error: state.error,
  }
}
