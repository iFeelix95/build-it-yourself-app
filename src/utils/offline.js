/**
 * Offline-Betrieb: Service Worker anmelden, neue Version melden, 3D-Texturen für die Baustelle laden.
 * Die Dateiliste und der Service Worker selbst entstehen beim Build (scripts/offline-plugin.mjs).
 */
import { useSyncExternalStore } from 'react'

let zustand = { bereit: false, neu: false, laden: null, komplett: false, mb: 0, fehler: null }
const hoerer = new Set()
let anmeldung = null
let neuLaden = false

const setze = (teil) => { zustand = { ...zustand, ...teil }; hoerer.forEach((f) => f()) }
export function useOffline() {
  return useSyncExternalStore((f) => { hoerer.add(f); return () => hoerer.delete(f) }, () => zustand)
}

/** Eine Nachricht an den aktiven Service Worker, Antworten laufen über einen eigenen Kanal */
function frage(art, beiAntwort) {
  const sw = anmeldung && anmeldung.active
  if (!sw) return
  const kanal = new MessageChannel()
  kanal.port1.onmessage = (e) => beiAntwort(e.data)
  sw.postMessage({ art }, [kanal.port2])
}

const pruefeStand = () => frage('stand', (d) => setze({ bereit: true, komplett: d.fehlt === 0, mb: d.mb }))

export function starteOffline() {
  if (!import.meta.env.PROD || !('serviceWorker' in navigator)) return
  const url = `${import.meta.env.BASE_URL}sw.js`
  let vorher = !!navigator.serviceWorker.controller
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (neuLaden) window.location.reload()
    else if (vorher) setze({ neu: true }) // die Startseite oder ein zweiter Tab hat die neue Version schon übernommen
    vorher = true // beim allerersten Besuch ist es nur die erste Anmeldung
  })
  navigator.serviceWorker.register(url).then((reg) => {
    anmeldung = reg
    const wartet = () => { if (reg.waiting && navigator.serviceWorker.controller) setze({ neu: true }) }
    wartet()
    reg.addEventListener('updatefound', () => {
      const sw = reg.installing
      if (sw) sw.addEventListener('statechange', () => { if (sw.state === 'installed') wartet() })
    })
    // Startbildschirm-Apps bleiben oft tagelang offen: beim Zurückkehren nach einer neuen Version sehen
    document.addEventListener('visibilitychange', () => { if (!document.hidden) reg.update().catch(() => {}) })
    return navigator.serviceWorker.ready.then(pruefeStand)
  }).catch(() => { /* z. B. in einer eingebetteten Vorschau: App läuft ohne Offline-Betrieb */ })
}

export function aktualisieren() {
  if (!anmeldung) return
  if (!anmeldung.waiting) { window.location.reload(); return }
  neuLaden = true
  anmeldung.waiting.postMessage({ art: 'uebernehmen' })
}

/** Startseite: liegt eine neue Version bereit, gleich übernehmen, damit „App öffnen“ nicht die alte App zeigt. Meldet selbst nichts an */
export function uebernimmNeueVersion() {
  if (!import.meta.env.PROD || !('serviceWorker' in navigator)) return
  navigator.serviceWorker.getRegistration(import.meta.env.BASE_URL).then((reg) => {
    if (!reg) return
    const los = () => reg.waiting?.postMessage({ art: 'uebernehmen' })
    los()
    reg.addEventListener('updatefound', () => {
      const sw = reg.installing
      sw?.addEventListener('statechange', () => { if (sw.state === 'installed') los() })
    })
    return reg.update()
  }).catch(() => { /* ohne Netz bleibt die gespeicherte Version */ })
}

export function ladeAlles() {
  setze({ laden: 0, fehler: null })
  // Bitte an den Browser, die Daten bei Platzmangel nicht zu löschen (wird nicht immer gewährt)
  navigator.storage?.persist?.().catch(() => {})
  frage('laden', (d) => {
    if (d.fehler) setze({ laden: null, fehler: 'Nicht alles geladen. Prüfe die Verbindung und versuche es noch einmal.' })
    else if (d.fertig) setze({ laden: null, komplett: true, mb: 0 })
    else setze({ laden: d.anteil })
  })
}
