/**
 * Gegen Flackern (zwei Flächen streiten um denselben Bildpunkt), gemeinsam für alle 3D-Szenen.
 * 1. Dünne Teile (Bänder, Bleche, Folien, Nägel) liegen im Modell oft exakt in einer Ebene mit Holz oder Platte: sie gewinnen.
 * 2. Je weiter die Kamera weg ist, desto gröber die Tiefe: die nahe Bildgrenze wandert mit dem Abstand mit.
 */
export const duenn = (b) => !!b && (Math.min(b.b ?? 99, b.h ?? 99) <= 4 || !!(b.teile && b.teile.zyl && b.teile.zyl.length))

export function vorn(material, stufe = 4) {
  material.polygonOffset = true
  material.polygonOffsetFactor = -1
  material.polygonOffsetUnits = -stufe
  return material
}

export function naheGrenze(camera, ziel, min = 0.02) {
  const n = Math.max(min, Math.min(0.6, camera.position.distanceTo(ziel) * 0.03))
  if (Math.abs(n / camera.near - 1) < 0.15) return
  camera.near = n
  camera.updateProjectionMatrix()
}
