/**
 * Modulliste der App = Wände aus dem Revit-Projekt-Export + von Hand gepflegte Module.
 *
 * - Jede Wand im Export, der mindestens ein Bauteil mit Arbeitsschritt zugewiesen ist, wird ein Modul
 *   (W1, W2 … in der Reihenfolge der Nummern = Aufstellreihenfolge aus dem Schrittplaner).
 * - Von Hand gepflegte Platzhalter (`platzhalter: 'W4'`) verschwinden, sobald der Export diese Wand liefert.
 * - Fehlt der Export oder ist er kaputt, zeigt die App nur die Hand-Module (nichts geht kaputt).
 */
import { useEffect, useState } from 'react'
import { loadExport } from './biyExport'
import { modules as handModules, PROJEKT_EXPORT, wandWerkzeuge } from './modules'

const nr = (id) => Number(String(id).replace(/\D+/g, '')) || 0

export function modulesFromExport(exp, datei) {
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

export function mergeModules(hand, fromExport) {
  const have = new Set(fromExport.map((m) => m.id))
  const keep = hand.filter((m) => !(m.platzhalter && have.has(m.platzhalter.toLowerCase())))
  const walls = [...fromExport, ...keep.filter((m) => m.phase === 'tragwerk')].sort((a, b) => nr(a.id) - nr(b.id))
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
