/**
 * Detail-Ansichten: nur für knifflige Schritte, sie laufen im Reiter „3D-Animation“ anstelle der einfachen Animation.
 * Teile, Lage und Montagereihenfolge entstehen in 3D Builds (dort auf Kollision und Einbauweg geprüft) und kommen
 * per Skript als JSON hierher. Gezeigt wird das Detail im Haus aus dem Projekt-Export.
 */
// freigabe: erst true, wenn das Revit-Modell dieselben Teile zeigt. Bis dahin läuft die einfache Animation.
export const DETAILS = {
  VW1: { datei: '/data/details/vw1-rohre.json', schritte: [5, 6, 7, 8], freigabe: false },
}

/** Detail zu einem Schritt oder null */
export function detailFuer(modul, nr) {
  const d = DETAILS[modul]
  return d && d.freigabe && d.schritte.includes(nr) ? { datei: d.datei, steps: [nr] } : null
}
