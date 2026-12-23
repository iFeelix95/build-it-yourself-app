/**
 * Detail-Ansichten: nur für knifflige Schritte, als Ergänzung zu „Maße“ und „3D-Animation“ (Felix 23.12.2026).
 * Teile, Lage und Montagereihenfolge entstehen in 3D Builds (dort auf Kollision und Einbauweg geprüft) und kommen
 * per Skript als JSON hierher. Gezeigt wird das Detail im Haus aus dem Projekt-Export.
 */
export const DETAILS = {
  VW1: { datei: '/data/details/vw1-rohre.json', schritte: [5, 6, 7, 8] },
}

/** Detail zu einem Schritt oder null */
export function detailFuer(modul, nr) {
  const d = DETAILS[modul]
  return d && d.schritte.includes(nr) ? { datei: d.datei, steps: [nr] } : null
}
