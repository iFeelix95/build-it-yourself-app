/**
 * Bildrate beobachten und bei Bedarf einfacher zeichnen (Felix 23.12.2026: das neue Licht muss auf dem iPad flüssig laufen).
 *
 * Gemessen wird nur, solange sich im Bild etwas bewegt. Liegt der mittlere Abstand zweier Bilder über ZIEL_MS, geht es eine
 * Stufe tiefer. Bringt eine Stufe nichts und läuft es trotzdem mit rund 30 Bildern, begrenzt das Gerät selbst
 * (Stromsparmodus): dann zurück zur schöneren Stufe und dort bleiben.
 *
 * Stufen (was sie zeichnen, steht in look.js): 0 volle Qualität · 1 weniger Bildpunkte, keine Kontaktschatten ·
 * 2 noch weniger Bildpunkte, Sonnenschatten jedes zweite Bild · 3 ohne Raumlicht und Ruhebild (Licht wie vor dem 23.12.2026)
 */
export const STUFEN = 4
export const ZIEL_MS = 24 // unter etwa 42 Bildern je Sekunde wird vereinfacht
const GEDECKELT_MS = 36 // 30 Bilder je Sekunde mit etwas Luft
const FENSTER = 40 // so viele Bilder je Urteil
const ANLAUF = 12 // Bilder nach Start oder Stufenwechsel, die nicht zählen (Shader werden übersetzt)
const PAUSE_MS = 1000 // längere Lücken sind kein Bild, sondern eine Unterbrechung (App im Hintergrund)

export const mittlerer = (werte) => { const s = [...werte].sort((a, b) => a - b); return s.length ? s[s.length >> 1] : 0 }

/**
 * @param {{ start?: number, fest?: boolean, wechsel: (stufe: number) => void }} o fest = Stufe nie ändern
 */
export function createBildrate({ start = 0, fest = false, wechsel }) {
  let stufe = start, vorher = null, anlauf = ANLAUF, werte = [], davor = 0, ruhig = fest
  const alle = [] // Bildabstände der aktuellen Stufe, höchstens 600 (für die Anzeige)
  const setze = (s) => { stufe = s; werte = []; alle.length = 0; anlauf = ANLAUF; wechsel(s) }
  return {
    get stufe() { return stufe },
    /** je Bild einmal: jetzt (ms) und ob sich seit dem letzten Bild etwas bewegt hat */
    bild(jetzt, bewegt) {
      const dt = vorher === null ? 0 : jetzt - vorher
      vorher = bewegt ? jetzt : null
      if (!bewegt || !dt || dt > PAUSE_MS) return
      if (anlauf > 0) { anlauf--; return }
      alle.push(dt); if (alle.length > 600) alle.shift()
      if (ruhig) return
      werte.push(dt)
      if (werte.length < FENSTER) return
      const m = mittlerer(werte); werte = []
      if (davor && m > davor * 0.9 && m <= GEDECKELT_MS) { ruhig = true; setze(stufe - 1); return }
      davor = 0
      if (m > ZIEL_MS && stufe < STUFEN - 1) { davor = m; setze(stufe + 1) }
    },
    /** Bilder je Sekunde: zuletzt, im Mittel und in den langsamsten 5 % (null = noch nichts gemessen) */
    werte() {
      if (alle.length < 10) return null
      const s = [...alle].sort((a, b) => a - b)
      return { jetzt: 1000 / mittlerer(alle.slice(-20)), mittel: 1000 * alle.length / alle.reduce((a, b) => a + b, 0), langsam: 1000 / s[Math.floor(s.length * 0.95)] }
    },
  }
}
