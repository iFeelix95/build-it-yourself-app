/**
 * Baufortschritt auf diesem Gerät (localStorage): abgehakte Schritte und die letzte Stelle je Modul.
 *
 * Schritte sind über ihre Kennung aus dem Export gespeichert („W1.02“), nicht über die Position in der Liste.
 * So zählt ein Haken gleich, egal ob man die Wand einzeln oder „Alle Wände am Stück“ öffnet.
 * Ohne Speicher (privater Modus) läuft die App normal weiter, der Stand gilt dann nur bis zum Schließen.
 */
import { useSyncExternalStore } from 'react'

const KEY = 'biy-fortschritt-v1'
const LEER = { erledigt: {}, stand: {}, zuletzt: null, projekt: null }
const hoerer = new Set()
let daten = lesen()

function pruefen(d) {
  const obj = (x) => (x && typeof x === 'object' && !Array.isArray(x) ? x : {})
  return { erledigt: obj(d?.erledigt), stand: obj(d?.stand), zuletzt: typeof d?.zuletzt === 'string' ? d.zuletzt : null, projekt: typeof d?.projekt === 'string' ? d.projekt : null }
}

function lesen() {
  try { return pruefen(JSON.parse(localStorage.getItem(KEY))) } catch { return LEER }
}

function schreiben(neu) {
  daten = neu
  try { localStorage.setItem(KEY, JSON.stringify(neu)) } catch { /* privater Modus oder Speicher voll */ }
  hoerer.forEach((f) => f())
}

if (typeof window !== 'undefined') {
  // zweiter Tab hat etwas abgehakt
  window.addEventListener('storage', (e) => {
    if (e.key !== KEY && e.key !== null) return
    daten = lesen()
    hoerer.forEach((f) => f())
  })
}

export function useFortschritt() {
  return useSyncExternalStore((f) => { hoerer.add(f); return () => hoerer.delete(f) }, () => daten)
}

/** Kennung eines Schritts; Module ohne Export-Kennung bekommen eine eigene. vorsatz trennt Projekte: W1.01 gibt es im Haus und im Studio */
export const schrittKey = (modul, schritt) => (modul.vorsatz || '') + (schritt.id || `${modul.id}:${schritt.no}`)

export function setzeErledigt(key, fertig) {
  const erledigt = { ...daten.erledigt }
  if (fertig) erledigt[key] = new Date().toISOString()
  else delete erledigt[key]
  schreiben({ ...daten, erledigt })
}

/** Letzte Stelle im Modul merken: { schritt, bereich, titel, alle }. zuletzt gilt nur fürs Haus (Übersicht Bungalow), andere Projekte (fremd) ändern es nicht. projekt merkt das letzte Modul über alle Projekte (Produktauswahl) */
export function merkeStand(modulId, stand, fremd = false) {
  schreiben({ ...daten, stand: { ...daten.stand, [modulId]: stand }, zuletzt: fremd ? daten.zuletzt : modulId, projekt: modulId })
}

export const standVon = (modulId) => daten.stand[modulId] || null

/** Wie viele dieser Schritte sind abgehakt? */
export const zaehle = (keys, erledigt) => (keys || []).filter((k) => erledigt[k]).length
