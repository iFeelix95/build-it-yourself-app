/**
 * Freie Sicht in den Arbeitsraum, wenn der Nutzer selbst dreht und zoomt: Alles, was zwischen Kamera und Raum liegt
 * (Wände, Deckenplatten, Bodenplatte, Fassade), wird genau dort weggelassen, wo es den Raum verdeckt. Das übrige Haus
 * bleibt stehen. Entschieden wird je Bildpunkt auf der Grafikkarte, deshalb braucht es keine Regeln je Schritt.
 * Räume sind Rechtecke zwischen den Wandflächen, ermittelt aus den Wandachsen (mm, Revit-Achsen).
 */
import * as THREE from 'three'

export const MAX = 8 // Quader im Shader: Raum (in Rechtecke zerlegt) + Arbeitsbereich
const RASTER = 25

/** Räume des Hauses: raumBei([x, y]) -> { nr, rechtecke: [[x0, y0, x1, y1], ...] } oder null (in der Wand, draußen) */
export function raeume(exp) {
  const waende = exp.module.filter((m) => /^W\d+$/.test(m.id) && m.achse).map((m) => {
    // Oberfläche samt Latten und Gipskarton; etwas zu dick schadet nicht, die ferne Wand bleibt trotzdem sichtbar
    const d = (m.rahmentiefe || 100) / 2 + (m.art === 'AW' ? 80 : 30), { start: a, ende: b } = m.achse
    return [Math.min(a[0], b[0]) - d, Math.min(a[1], b[1]) - d, Math.max(a[0], b[0]) + d, Math.max(a[1], b[1]) + d]
  })
  if (!waende.length) return () => null
  const x0 = Math.min(...waende.map((w) => w[0])) - 4 * RASTER, y0 = Math.min(...waende.map((w) => w[1])) - 4 * RASTER
  const nx = Math.ceil((Math.max(...waende.map((w) => w[2])) - x0) / RASTER) + 4, ny = Math.ceil((Math.max(...waende.map((w) => w[3])) - y0) / RASTER) + 4
  const feld = new Int16Array(nx * ny) // 0 frei, -1 Wand, 1 draußen, ab 2 Räume
  for (const w of waende) for (let j = Math.floor((w[1] - y0) / RASTER); j < (w[3] - y0) / RASTER; j++) for (let i = Math.floor((w[0] - x0) / RASTER); i < (w[2] - x0) / RASTER; i++) feld[j * nx + i] = -1
  let nr = 0
  for (let s = 0; s < feld.length; s++) { // Feld 0 liegt draußen, der erste Durchlauf füllt also die Umgebung
    if (feld[s]) continue
    nr++
    const offen = [s]; feld[s] = nr
    while (offen.length) {
      const c = offen.pop(), i = c % nx
      for (const n of [i > 0 ? c - 1 : -1, i < nx - 1 ? c + 1 : -1, c - nx, c + nx]) if (n >= 0 && n < feld.length && !feld[n]) { feld[n] = nr; offen.push(n) }
    }
  }
  const fertig = new Map()
  const rechtecke = (n) => { // gleiche Zeilen zusammenfassen: ein L-Raum wird zu zwei Rechtecken
    const out = []
    for (let j = 0; j < ny; j++) {
      let i = 0
      while (i < nx) {
        if (feld[j * nx + i] !== n) { i++; continue }
        const a = i
        while (i < nx && feld[j * nx + i] === n) i++
        const alt = out.find((r) => r[0] === a && r[2] === i && r[3] === j)
        if (alt) alt[3] = j + 1; else out.push([a, j, i, j + 1])
      }
    }
    return out.sort((p, q) => (q[2] - q[0]) * (q[3] - q[1]) - (p[2] - p[0]) * (p[3] - p[1])).slice(0, MAX - 1).map((r) => [x0 + r[0] * RASTER, y0 + r[1] * RASTER, x0 + r[2] * RASTER, y0 + r[3] * RASTER])
  }
  return ([x, y]) => {
    const i = Math.floor((x - x0) / RASTER), j = Math.floor((y - y0) / RASTER), n = i < 0 || j < 0 || i >= nx || j >= ny ? 1 : feld[j * nx + i]
    if (n < 2) return null
    if (!fertig.has(n)) fertig.set(n, { nr: n, rechtecke: rechtecke(n) })
    return fertig.get(n)
  }
}

/** Gemeinsame Werte aller Materialien einer Szene: setze(raum, arbeit) mit Quadern { min, max } in Weltkoordinaten.
 * raum = davor wird geöffnet; arbeit = bleibt immer stehen, öffnet aber nichts; leer = nichts weglassen */
export function createFreieSicht() {
  const vecs = () => Array.from({ length: MAX }, () => new THREE.Vector3())
  const u = { sichtA: { value: vecs() }, sichtB: { value: vecs() }, sichtN: { value: 0 }, sichtR: { value: 0 } }
  return {
    setze(raum, arbeit = []) {
      const quader = [...raum, ...arbeit]
      u.sichtR.value = raum.length
      u.sichtN.value = Math.min(MAX, quader.length)
      quader.slice(0, MAX).forEach((q, i) => { u.sichtA.value[i].copy(q.min); u.sichtB.value[i].copy(q.max) })
    },
    get aktiv() { return u.sichtN.value > 0 },
    /** Material mit der Regel ausstatten (ergänzt ein vorhandenes onBeforeCompile) */
    material(m) {
      if (!m || m.userData.freieSicht) return m
      const alt = m.onBeforeCompile, key = Object.hasOwn(m, 'customProgramCacheKey') ? m.customProgramCacheKey() : ''
      m.onBeforeCompile = (sh, r) => {
        alt.call(m, sh, r)
        Object.assign(sh.uniforms, u)
        sh.vertexShader = sh.vertexShader.replace('void main() {', 'varying vec3 vSicht;\nvoid main() {').replace('#include <project_vertex>', '#include <project_vertex>\nvSicht = mvPosition.xyz;')
        sh.fragmentShader = sh.fragmentShader.replace('void main() {', `varying vec3 vSicht;
uniform vec3 sichtA[${MAX}]; uniform vec3 sichtB[${MAX}]; uniform int sichtN; uniform int sichtR;
void main() {
  if (sichtN > 0) {
    vec3 strahl = vSicht * mat3(viewMatrix) + vec3(1e-6), punkt = cameraPosition + strahl;
    bool drin = false, davor = false;
    for (int i = 0; i < ${MAX}; i++) {
      if (i >= sichtN) break;
      if (all(greaterThan(punkt, sichtA[i])) && all(lessThan(punkt, sichtB[i]))) drin = true;
      vec3 p = (sichtA[i] - cameraPosition) / strahl, q = (sichtB[i] - cameraPosition) / strahl, lo = min(p, q), hi = max(p, q);
      float ein = max(max(lo.x, lo.y), lo.z), aus = min(min(hi.x, hi.y), hi.z);
      if (i < sichtR && aus > ein && ein > 1.0) davor = true;
    }
    if (davor && !drin) discard;
  }`)
      }
      m.customProgramCacheKey = () => `${key}|freieSicht`
      m.userData.freieSicht = true
      m.needsUpdate = true
      return m
    },
  }
}
