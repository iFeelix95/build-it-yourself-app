/**
 * Schlichte Figur (1,78 m, Helm, Warnweste) für die Haus-Szene. Sie zeigt, von wo aus gearbeitet wird und wie groß die
 * Teile sind. Kein Bauteil: Figuren stehen nicht im Revit-Modell und in keiner Liste.
 */
import * as THREE from 'three'

const WESTE = { 1: '#e07a1f', 2: '#2f6fb0' }

/** @param {1|2} nr Person 1 (orange) oder 2 (blau); steht auf y = 0 und schaut nach +z */
export function createPerson(nr) {
  const g = new THREE.Group()
  const mat = (color, roughness = 0.85) => new THREE.MeshStandardMaterial({ color, roughness })
  const hose = mat('#3b4148'), weste = mat(WESTE[nr] || WESTE[1]), haut = mat('#d9a986'), helm = mat('#f3f1ea', 0.4), schuh = mat('#26211d')
  const add = (geo, m, x, y, z, rx = 0, rz = 0) => {
    const o = new THREE.Mesh(geo, m)
    o.position.set(x, y, z); o.rotation.set(rx, 0, rz); o.castShadow = true
    g.add(o)
    return o
  }
  for (const s of [-1, 1]) {
    add(new THREE.CapsuleGeometry(0.075, 0.66, 6, 14), hose, s * 0.1, 0.48, 0)
    add(new THREE.BoxGeometry(0.1, 0.09, 0.27), schuh, s * 0.1, 0.045, 0.04)
    add(new THREE.CapsuleGeometry(0.048, 0.26, 6, 12), weste, s * 0.25, 1.24, 0.06, -0.55, s * 0.12) // Oberarm
    add(new THREE.CapsuleGeometry(0.04, 0.24, 6, 12), haut, s * 0.25, 1.09, 0.25, -1.35, s * -0.1) // Unterarm nach vorn
  }
  const rumpf = add(new THREE.CapsuleGeometry(0.17, 0.36, 8, 18), weste, 0, 1.15, 0)
  rumpf.scale.set(1.08, 1, 0.72)
  add(new THREE.CylinderGeometry(0.05, 0.055, 0.1, 12), haut, 0, 1.5, 0)
  add(new THREE.SphereGeometry(0.1, 20, 16), haut, 0, 1.62, 0)
  add(new THREE.SphereGeometry(0.125, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2), helm, 0, 1.65, 0)
  add(new THREE.CylinderGeometry(0.15, 0.15, 0.012, 24), helm, 0, 1.655, 0.02)
  g.userData.mats = [hose, weste, haut, helm, schuh]
  return g
}
