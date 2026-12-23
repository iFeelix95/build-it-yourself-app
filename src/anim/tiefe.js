/**
 * Gegen Flackern (zwei Flächen streiten um denselben Bildpunkt), gemeinsam für alle 3D-Szenen.
 * 1. Dünne Teile (Bänder, Bleche, Folien, Nägel) liegen im Modell oft exakt in einer Ebene mit Holz oder Platte: sie gewinnen.
 * 2. Je weiter die Kamera weg ist, desto gröber die Tiefe: die nahe Bildgrenze wandert mit dem Abstand mit.
 */
export const duenn = (b) => !!b && (Math.min(b.b ?? 99, b.h ?? 99) <= 4 || !!(b.teile && b.teile.zyl && b.teile.zyl.length))

/** Ohne Neigungsanteil: sonst drückt es auch die Schmalseiten eingebetteter Bänder durch die Platte (Punktreihen) */
export function vorn(material, stufe = 8) {
  material.polygonOffset = true
  material.polygonOffsetFactor = 0
  material.polygonOffsetUnits = -stufe
  return material
}

export function naheGrenze(camera, ziel, min = 0.02) {
  const n = Math.max(min, Math.min(0.6, camera.position.distanceTo(ziel) * 0.03))
  if (Math.abs(n / camera.near - 1) < 0.15) return
  camera.near = n
  camera.updateProjectionMatrix()
}
