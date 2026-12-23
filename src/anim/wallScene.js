/**
 * Bauablauf einer Wand als 3D-Animation (Three.js, ohne React) – gebaut aus dem Revit-Export (biy-export/1).
 *
 * Geometrie: jedes Bauteil aus `bauteile[].lage` (Quader in mm, Revit-Koordinaten) in Wandkoordinaten umgerechnet.
 * Drehbuch: Schritte aus `schritte[]`, Bauteile je Schritt in `reihenfolge`; gleichartige Bauteile hintereinander
 * bilden einen Teilschritt. Die Vorlage `wand.aufrichten` dreht die Wand von liegend auf stehend.
 * Liegend oben liegt die Seite, die vor dem Aufrichten beplankt wird (v1: außen, v3: innen).
 * Die Zeitleiste umfasst alle Schritte; die Anleitungsseite spielt jeweils nur den Abschnitt
 * des aktuellen Schritts ab (setRange). Alles davor steht dann bereits fertig da.
 */
import * as THREE from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import { bracingCheck, collisions, liftForRaise, standCheck } from './plausi'
import { buildingFootprint, rasterOf, wallGeometry } from '../data/biyExport'
import { houseBracing } from './bracing'
import { catalog, formatMaterial } from '../data/catalog'
import { createLook, lookFor } from './look'

const V = (x, y, z) => new THREE.Vector3(x, y, z)

/* ── Texturen (prozedural) ── */
function rnd(seed) { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296) }
function canvasTex(w, h, draw, rep) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h)
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4
  if (rep) t.repeat.set(rep[0], rep[1])
  return t
}
function makeTextures() {
  const woodV = canvasTex(128, 512, (g, w, h) => {
    const r = rnd(7); g.fillStyle = '#b07a44'; g.fillRect(0, 0, w, h)
    for (let i = 0; i < 46; i++) {
      const x = r() * w, a = 0.08 + r() * 0.18
      g.strokeStyle = r() > 0.5 ? `rgba(92,52,22,${a})` : `rgba(214,168,110,${a})`; g.lineWidth = 0.6 + r() * 2.2
      g.beginPath(); g.moveTo(x, 0); for (let y = 0; y <= h; y += 16) g.lineTo(x + Math.sin(y / 60 + i) * 3, y); g.stroke()
    }
  })
  const woodH = woodV.clone(); woodH.needsUpdate = true; woodH.center.set(0.5, 0.5); woodH.rotation = Math.PI / 2
  const osb = canvasTex(512, 512, (g, w, h) => {
    const r = rnd(11); g.fillStyle = '#c6955a'; g.fillRect(0, 0, w, h)
    for (let i = 0; i < 2600; i++) {
      const tone = 120 + r() * 100
      g.fillStyle = `rgba(${(tone + 40) | 0},${tone | 0},${(tone * 0.55) | 0},${0.35 + r() * 0.4})`
      g.save(); g.translate(r() * w, r() * h); g.rotate(r() * Math.PI); g.fillRect(-12, -4, 22 + r() * 26, 7 + r() * 5); g.restore()
    }
  }, [0.8, 0.8])
  const wool = canvasTex(256, 256, (g, w, h) => {
    const r = rnd(19); g.fillStyle = '#a9aaa4'; g.fillRect(0, 0, w, h)
    for (let i = 0; i < 2200; i++) {
      const v = (140 + r() * 70) | 0; g.strokeStyle = `rgba(${v},${v},${v - 8},0.35)`
      g.beginPath(); const x = r() * w, y = r() * h; g.moveTo(x, y); g.lineTo(x + (r() - 0.5) * 18, y + (r() - 0.5) * 6); g.stroke()
    }
  }, [1, 2])
  const grass = canvasTex(256, 256, (g, w, h) => {
    const r = rnd(3); g.fillStyle = '#56703a'; g.fillRect(0, 0, w, h)
    for (let i = 0; i < 9000; i++) {
      g.fillStyle = r() > 0.5 ? `rgba(125,155,75,${0.25 + r() * 0.3})` : `rgba(40,62,26,${0.25 + r() * 0.3})`
      g.fillRect(r() * w, r() * h, 1 + r() * 2, 2 + r() * 4)
    }
  }, [90, 90])
  const conc = canvasTex(256, 256, (g, w, h) => {
    const r = rnd(5); g.fillStyle = '#a3aaae'; g.fillRect(0, 0, w, h)
    for (let i = 0; i < 5000; i++) { const v = (130 + r() * 70) | 0; g.fillStyle = `rgba(${v},${v + 3},${v + 6},.25)`; g.fillRect(r() * w, r() * h, 1.5, 1.5) }
  }, [3, 3])
  const sky = canvasTex(4, 256, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h)
    gr.addColorStop(0, '#7f95a8'); gr.addColorStop(0.55, '#bac4ca'); gr.addColorStop(0.8, '#d9c8b9'); gr.addColorStop(1, '#cfc2b3')
    g.fillStyle = gr; g.fillRect(0, 0, w, h)
  })
  // Art je Textur: daraus setzt der realistische Look (look.js) die PBR-Materialien
  woodV.userData.kind = woodH.userData.kind = 'kvh'; osb.userData.kind = 'osb'; wool.userData.kind = 'wolle'
  return { woodV, woodH, osb, wool, grass, conc, sky }
}

const T = { fade: 0.6, hold: 0.45, move: 1.1 }
const CAMDUR = 1.8
const clamp = (x) => (x < 0 ? 0 : x > 1 ? 1 : x)
const ease = (x) => { x = clamp(x); return x * x * (3 - 2 * x) }
const easeIO = (x) => { x = clamp(x); return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2 }

/**
 * @param {HTMLElement} container  Element, in das die Leinwand gelegt wird (muss eine Größe haben)
 * @param {{ onFrame?: (info) => void, onUserCamera?: () => void }} hooks
 * @param {{ exp: object, modul: string }} source  Revit-Export (biy-export/1) und Modul-ID
 */
export function createWallScene(container, hooks = {}, source) {
  if (!source || !source.exp) throw new Error('Keine Exportdaten für die 3D-Szene')
  const { exp, modul } = source
  const mod = exp.module.find((m) => m.id === modul)
  if (!mod) throw new Error(`Modul ${modul} fehlt im Export`)

  /* ── Export → Wandkoordinaten (m): x entlang der Wand, y Höhe, z Tiefe (außen = +z) ── */
  const geo = wallGeometry(exp, modul)
  const DIR = geo.dir, OUT = geo.out
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
  // Ursprung der Wandkoordinaten = Anfang der Bauteile (u), Achse (w), Fußpunkt (z)
  let U0 = Infinity, U1 = -Infinity
  exp.bauteile.filter((b) => b.modul === modul && b.lage).forEach((b) => {
    for (const a of [0, b.laenge]) for (const c of [0, b.b]) for (const d of [0, b.h]) {
      const q = [0, 1, 2].map((i) => b.lage.ursprung[i] + b.lage.x[i] * a + b.lage.y[i] * c + b.lage.z[i] * d - geo.start[i])
      const u = dot(q, DIR); U0 = Math.min(U0, u); U1 = Math.max(U1, u)
    }
  })
  if (!isFinite(U0)) { U0 = 0; U1 = geo.laenge }
  const s0 = [0, 1, 2].map((i) => geo.start[i] + DIR[i] * U0)
  const wVec = (v) => V(dot(v, DIR), v[2], dot(v, OUT))
  const wPt = (p) => { const d = [p[0] - s0[0], p[1] - s0[1], p[2] - s0[2]]; return wVec(d).multiplyScalar(0.001) }

  const L = (U1 - U0) / 1000, H = geo.hoehe / 1000
  const K = Math.max(1, L / 2.5) // Kamera-Maßstab für lange Wände

  const teile = exp.bauteile.filter((b) => b.modul === modul && b.lage)
  const schritte = exp.schritte.filter((s) => s.modul === modul).sort((a, b) => a.nr - b.nr)
  const raster = rasterOf(exp, modul)
  // Gewerke-Ablauf: laufende Nummer jedes Schritts im ganzen Haus (hsb-export 1.2) → was steht schon?
  const LFD = new Map(exp.schritte.filter((s) => s.lfd != null).map((s) => [s.id, s.lfd]))

  /** Quader aus `lage` (ggf. Teilstück u0..u1 × v0..v1) als achsparallele Box in Wandkoordinaten */
  function aabb(b, u0 = 0, u1 = b.laenge, v0 = 0, v1 = b.b) {
    const o = wPt(b.lage.ursprung), x = wVec(b.lage.x), y = wVec(b.lage.y), z = wVec(b.lage.z)
    const min = V(Infinity, Infinity, Infinity), max = V(-Infinity, -Infinity, -Infinity)
    for (const a of [u0, u1]) for (const c of [v0, v1]) for (const d of [0, b.h]) {
      const p = o.clone().addScaledVector(x, a / 1000).addScaledVector(y, c / 1000).addScaledVector(z, d / 1000)
      min.min(p); max.max(p)
    }
    return { min, max }
  }

  /* Rahmenkern (innen Z0, außen Z1) aus den Hölzern */
  const HOLZ = new Set(['Ständer', 'Schwelle/Rähm', 'Sturz/Riegel'])
  let Z0 = Infinity, Z1 = -Infinity
  teile.filter((b) => HOLZ.has(b.bauteilart)).forEach((b) => { const bb = aabb(b); Z0 = Math.min(Z0, bb.min.z); Z1 = Math.max(Z1, bb.max.z) })
  if (!isFinite(Z0)) { Z0 = -(geo.rahmentiefe || 160) / 2000; Z1 = -Z0 }

  /* Welche Seite liegt beim Vormontieren oben? Die Seite, die vor dem Aufrichten beplankt wird. */
  const raiseIdx = schritte.findIndex((s) => s.vorlage === 'wand.aufrichten')
  const raiseIdxPre = raiseIdx
  const vorher = new Set(raiseIdx >= 0 ? schritte.slice(0, raiseIdx).map((s) => s.id) : [])
  const liegendInnen = teile.some((b) => vorher.has(b.schritt) && b.bauteilart === 'Beplankung' && aabb(b).max.z <= Z0 + 0.001)
  const liegendAussen = teile.some((b) => vorher.has(b.schritt) && b.bauteilart === 'Beplankung' && aabb(b).min.z >= Z1 - 0.001)
  // Bauteile des Aufricht-Schritts (untere Schwelle) liegen vorher fest auf der Platte; YB = Unterkante des tragenden Rahmens
  const raiseStepId = raiseIdx >= 0 ? schritte[raiseIdx].id : null
  const rahmenY = teile.filter((b) => HOLZ.has(b.bauteilart) && b.schritt !== raiseStepId).map((b) => aabb(b).min.y)
  const RAHMEN_UK = rahmenY.length ? Math.min(...rahmenY) : 0
  const YB = raiseIdx >= 0 ? RAHMEN_UK : 0 // Drehpunkt = Außen-/Innenkante Unterseite Rahmen (liegt auf dem Auflager)

  /* Liegeplatz zum Vormontieren (Regel Felix 15.12.2026): neben der Wand, aber nie dort, wo schon eine Wand steht.
     Bevorzugt innen (Drehpunkt innen, wie bisher), sonst auf der anderen Seite; geht beides nicht, wird die Wand an
     einer freien Stelle vormontiert, dort aufgerichtet und stehend eingesetzt ('extern'). */
  const STAND = [] // Rahmen der Wände, die vor dem ersten Schritt dieser Wand schon stehen (Wandkoordinaten)
  if (LFD.size && schritte.length && schritte[0].lfd != null) {
    for (const om of exp.module.filter((m) => m.id !== modul && (m.typ || 'wand') === 'wand')) {
      const auf = exp.schritte.find((x) => x.modul === om.id && x.vorlage === 'wand.aufrichten' && x.lfd != null)
      if (!auf || auf.lfd >= schritte[0].lfd) continue
      let box = null
      for (const b of exp.bauteile.filter((b) => b.modul === om.id && b.lage && HOLZ.has(b.bauteilart) && LFD.has(b.schritt))) {
        const bb = aabb(b)
        box = box ? { min: box.min.min(bb.min), max: box.max.max(bb.max) } : bb
      }
      if (box) STAND.push({ id: om.id, box })
    }
  }
  // liegend ist nur der Rahmen da (Platten, die über die Ecke reichen, kommen später): Länge = Rahmen
  let FX0 = Infinity, FX1 = -Infinity
  teile.filter((b) => HOLZ.has(b.bauteilart) && b.schritt !== raiseStepId).forEach((b) => { const bb = aabb(b); FX0 = Math.min(FX0, bb.min.x); FX1 = Math.max(FX1, bb.max.x) })
  if (!isFinite(FX0)) { FX0 = 0; FX1 = L }
  const lieRange = (sg) => { const pv = sg > 0 ? Z0 : Z1, a = pv + sg * YB, b = pv - sg * (H - YB); return [Math.min(a, b), Math.max(a, b)] }
  const blockers = (sg, dx = 0, dz = 0) => {
    const [z0, z1] = lieRange(sg)
    return STAND.filter((w) => w.box.min.x < dx + FX1 - 0.02 && w.box.max.x > dx + FX0 + 0.02 && w.box.min.z < dz + z1 - 0.02 && w.box.max.z > dz + z0 + 0.02)
  }
  // Welche Seite oben liegen muss: die vor dem Aufrichten beplankte; nackte Wände dürfen auf beide Seiten
  const SIDES = raiseIdx < 0 ? [1] : liegendInnen ? [-1] : liegendAussen ? [1] : [1, -1]
  let SG = SIDES[0], VORMONTAGE = 'innen', EXT = V(0, 0, 0), EXT_IM = []
  if (raiseIdx >= 0 && STAND.length) {
    const frei = SIDES.find((sg) => !blockers(sg).length)
    if (frei != null) { SG = frei; VORMONTAGE = frei === SIDES[0] ? 'innen' : 'gegenseite' }
    else {
      EXT_IM = blockers(SIDES[0]).map((w) => w.id)
      VORMONTAGE = 'extern'
      // nächste freie Stelle mit freiem Tragweg: entlang der Wand oder quer dazu verschoben (Raster 0,25 m)
      search: for (let d = 0.5; d <= 40; d += 0.25) {
        for (const [dx, dz] of [[-d, 0], [d, 0], [0, -d], [0, d]]) {
          for (const sg of SIDES) {
            // darf auch über der eigenen Stelle liegen: die untere Schwelle kommt dort erst nach dem Aufkippen
            if (blockers(sg, dx, dz).length) continue
            // Tragweg: die stehende Wand fährt von der freien Stelle gerade an ihre Stelle – nichts darf im Weg stehen
            const px0 = FX0 + Math.min(dx, 0), px1 = FX1 + Math.max(dx, 0), pz0 = Z0 + Math.min(dz, 0), pz1 = Z1 + Math.max(dz, 0)
            const weg = STAND.filter((w) => w.box.min.x < px1 - 0.02 && w.box.max.x > px0 + 0.02 && w.box.min.z < pz1 - 0.02 && w.box.max.z > pz0 + 0.02)
            if (!weg.length) { SG = sg; EXT = V(dx, 0, dz); break search }
          }
        }
      }
    }
  }
  const EXTERN = VORMONTAGE === 'extern'
  const PIVOT = SG > 0 ? Z0 : Z1
  const LIE = SG > 0 ? -Math.PI / 2 : Math.PI / 2
  const ZC = PIVOT - SG * (H / 2 - YB) // Mitte der liegenden Wand (Welt-z)

  /* ── Kamerapositionen (Welt) ── */
  const CAM = {
    start:      null, // ganze Bodenplatte, s. u.
    liegend:    { p: V(L + 1.7 * K, 3.1 * K, ZC + SG * 2.6 * K),   t: V(L / 2, 0.05, ZC) },
    schwelle:   { p: V(L / 2 + 1.2, 1.25, ZC + SG * 2.43),        t: V(L / 2, 0.08, ZC + SG * 0.88) },
    raehm:      { p: V(L / 2 + 1.2, 1.25, ZC - SG * 2.57),        t: V(L / 2, 0.08, ZC - SG * 0.92) },
    platten:    { p: V(L + 1.4 * K, 3.6 * K, ZC + SG * 2.0 * K),   t: V(L / 2, 0.1, ZC) },
    schrauben:  { p: V(L / 2 + 1.3, 2.7 * K, ZC + SG * 1.9 * K),   t: V(L / 2, 0.15, ZC) },
    aufrichten: { p: V(L + 4.3 * K, 1.6, ZC / 1.2),                t: V(L / 2, 0.95, ZC / 1.2) },
    boden:      { p: V(L / 2 + 0.9, 1.5, Z0 - 1.8),                t: V(L / 2, 0.1, 0) },
    stuetzen:   { p: V(L + 2.2 * K, 2.4, Z0 - 4.6 * K),            t: V(L / 2, 0.9, Z0 - 1.0) },
    fuss:       { p: V(L / 2 + 1.4, 1.5, Z0 - 3.6 * K),            t: V(L / 2, 0.35, Z0) },
    stoss:      { p: V(L / 2 + 1.8, 2.3, Z0 - 5.2 * K),            t: V(L / 2, 1.1, Z0) },
    anker:      null, // aus der Lage der Zugverankerung, s. u.
    daemmung:   { p: V(L / 2 + 1.5, 1.7, -3.7 * K),                t: V(L / 2, 1.2, 0) },
    innen:      { p: V(L / 2 - 1.3, 1.7, -4.1 * K),                t: V(L / 2, 1.25, 0) },
    innenSchr:  { p: V(L / 2 + 1.7, 1.6, -3.9 * K),                t: V(L / 2, 1.2, 0) },
    aussen:     { p: V(L / 2 + 1.3, 1.7, 3.9 * K),                 t: V(L / 2, 1.2, 0) },
    fertig:     { p: V(L + 2.7 * K, 2.1 * K, 3.7 * K),             t: V(L / 2, 1.2, -0.2) },
  }

  const tex = makeTextures()
  const disposables = Object.values(tex)

  /* ── Renderer, Szene, Kamera ── */
  const renderer = new THREE.WebGLRenderer({ antialias: true })
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2))
  renderer.toneMapping = THREE.ACESFilmicToneMapping
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap
  renderer.domElement.style.display = 'block'
  renderer.domElement.style.width = '100%'; renderer.domElement.style.height = '100%'
  renderer.domElement.style.touchAction = 'none'
  container.prepend(renderer.domElement)

  const scene = new THREE.Scene(); scene.background = tex.sky; scene.fog = new THREE.Fog(0xc4c6c2, 30, 140)
  const camera = new THREE.PerspectiveCamera(40, 16 / 9, 0.02, 400)
  const controls = new OrbitControls(camera, renderer.domElement)
  controls.enableDamping = true; controls.dampingFactor = 0.12
  controls.maxPolarAngle = Math.PI * 0.495; controls.minDistance = 0.4; controls.maxDistance = 30 * K

  const hemi = new THREE.HemisphereLight(0xdfe8f0, 0x5a5236, 2.4); scene.add(hemi)
  const sun = new THREE.DirectionalLight(0xfff1dc, 4.2)
  sun.position.set(L / 2 + 5, 10, 6); sun.target.position.set(L / 2, 0, -1); sun.castShadow = true
  sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -6 * K, right: 6 * K, top: 6 * K, bottom: -6 * K }); sun.shadow.bias = -0.0004
  scene.add(sun, sun.target)
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(400, 400), new THREE.MeshStandardMaterial({ map: tex.grass, roughness: 1 }))
  ground.rotation.x = -Math.PI / 2; ground.position.y = -0.25; ground.receiveShadow = true; scene.add(ground)
  // realistischer Look (HDRI, PBR, Kontaktschatten) – erst W1; Sonne schräg von außen links, damit Schatten sichtbar zur Seite fallen
  const QUALITY = lookFor(modul)
  const look = QUALITY ? createLook({ renderer, scene, camera, sun, hemi, quality: QUALITY, azimuth: Math.atan2(1, -0.55) }) : null
  // Bodenplatte = Grundriss aus allen Wänden des Exports (Außenkante = Außenseite Kern der Außenwände)
  // nur mit einem echten Grundriss (mind. 3 Außenwände); sonst Platte unter der Wand
  const fp0 = buildingFootprint(exp)
  const fp = fp0 && (fp0.platte || fp0.waende.filter((w) => w.art === 'AW').length >= 3) ? fp0 : null
  const BP = fp && fp.platte // echte Bodenplatte aus Revit
  const toW2 = (q) => wPt([q[0], q[1], s0[2]]) // Grundrisspunkt (mm) → Wandkoordinaten (m)
  let SX0, SX1, SZ0, SZ1
  if (fp) {
    const c = [[fp.min[0], fp.min[1]], [fp.max[0], fp.min[1]], [fp.max[0], fp.max[1]], [fp.min[0], fp.max[1]]].map(toW2)
    SX0 = Math.min(...c.map((v) => v.x)); SX1 = Math.max(...c.map((v) => v.x)); SZ0 = Math.min(...c.map((v) => v.z)); SZ1 = Math.max(...c.map((v) => v.z))
  } else { // ohne Grundriss: Platte unter der Wand
    SX0 = -0.7; SX1 = L + 0.7; SZ0 = Z1 - (H + 1.1); SZ1 = Z1
  }
  let slab
  const slabMat = new THREE.MeshStandardMaterial({ map: tex.conc, roughness: 0.9 }); slabMat.userData.kind = 'beton'
  if (BP) { // Kontur und Dicke aus Revit; Oberkante relativ zur Wandunterkante
    const dk = (BP.dicke || 250) / 1000, top = BP.oberkante != null ? (BP.oberkante - s0[2]) / 1000 : 0
    const shp = (loop) => loop.map((q) => { const w = toW2(q); return new THREE.Vector2(w.x, -w.z) })
    const shape = new THREE.Shape(shp(BP.kontur))
    ;(BP.aussparungen || []).forEach((h) => shape.holes.push(new THREE.Path(shp(h))))
    const geo = new THREE.ExtrudeGeometry(shape, { depth: dk, bevelEnabled: false })
    geo.rotateX(-Math.PI / 2) // Form liegt in x/z, Extrusion nach oben
    // UVs der Betontextur in Metern
    const uv = geo.attributes.uv, pos = geo.attributes.position
    for (let i = 0; i < uv.count; i++) uv.setXY(i, pos.getX(i) / 2.5 + pos.getY(i) / 2.5, pos.getZ(i) / 2.5)
    slab = new THREE.Mesh(geo, slabMat); slab.position.y = top - dk
  } else {
    slab = new THREE.Mesh(new THREE.BoxGeometry(SX1 - SX0, 0.25, SZ1 - SZ0), slabMat)
    slab.position.set((SX0 + SX1) / 2, -0.125, (SZ0 + SZ1) / 2)
  }
  slab.receiveShadow = true; scene.add(slab)
  // Die Bodenplatte ist (noch) kein Bauteil im Revit-Modell: abgeleitet aus der Außenkontur der Außenwände, antippbar mit Hinweis
  slab.userData.data = { id: 'Bodenplatte', letter: '·', name: BP ? `Bodenplatte ${BP.name || ''}`.trim() : fp ? 'Bodenplatte (abgeleitet aus den Außenwänden)' : 'Bodenplatte (Platzhalter)',
    material: BP ? `aus Revit${BP.dicke ? `, ${Math.round(BP.dicke)} mm` : ''}` : 'nicht im Revit-Modell', size: `${((SX1 - SX0)).toFixed(2).replace('.', ',')} × ${((SZ1 - SZ0)).toFixed(2).replace('.', ',')} m` }
  slab.userData.owner = slab
  const SLAB = { c: V((SX0 + SX1) / 2, 0, (SZ0 + SZ1) / 2), size: Math.max(SX1 - SX0, SZ1 - SZ0, L) }
  const SLAB_TOP = BP && BP.oberkante != null ? (BP.oberkante - s0[2]) / 1000 : 0
  // Plattenumriss in Wandkoordinaten (x, z) – für die Prüfung, ob ein Fußpunkt auf der Platte steht
  const SLAB_POLY = BP ? BP.kontur.map(toW2).map((v) => [v.x, v.z]) : [[SX0, SZ0], [SX1, SZ0], [SX1, SZ1], [SX0, SZ1]]
  const SLAB_HOLES = BP ? (BP.aussparungen || []).map((h) => h.map(toW2).map((v) => [v.x, v.z])) : []
  const inPoly = (x, z, poly) => {
    let c = false
    for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
      const [xi, zi] = poly[i], [xj, zj] = poly[j]
      if ((zi > z) !== (zj > z) && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) c = !c
    }
    return c
  }
  const onSlab = (x, z, rand = 0.05) => [[0, 0], [rand, 0], [-rand, 0], [0, rand], [0, -rand]]
    .every(([dx, dz]) => inPoly(x + dx, z + dz, SLAB_POLY) && !SLAB_HOLES.some((h) => inPoly(x + dx, z + dz, h)))
  {
    const d = SLAB.size * 1.05
    CAM.start = { p: V(SLAB.c.x + 0.3 * d, 0.95 * d, Math.max(SLAB.c.z, Z1) + 0.8 * d), t: SLAB.c.clone() }
    sun.position.set(SLAB.c.x + 5, 12, SLAB.c.z + 7); sun.target.position.copy(SLAB.c)
    const r = SLAB.size * 0.75 + 3
    Object.assign(sun.shadow.camera, { left: -r, right: r, top: r, bottom: -r, far: 60 }); sun.shadow.camera.updateProjectionMatrix()
    if (look) {
      look.aimSun(SLAB.c, r + 15)
      look.foto({ mitte: V(L / 2, 1.2, Math.min(0, SLAB.c.z)), umkreis: Math.max(4, L * 0.75 + 1.5), fenster: V(0.9, 1, 0.8), himmel: 0.6, raumlicht: 2.4, abstand: () => camera.position.distanceTo(controls.target) })
      ground.visible = false
      look.terrain(ground.position.y, { cx: (SX0 + SX1) / 2, cz: (SZ0 + SZ1) / 2, w: SX1 - SX0, d: SZ1 - SZ0 })
    }
  }
  // angerissene Wandlagen aller Wände; die aktuelle Wand in der Akzentfarbe
  if (fp) {
    const lineMat = new THREE.MeshBasicMaterial({ color: 0x6f6a62 }), hereMat = new THREE.MeshBasicMaterial({ color: 0xc4832a })
    for (const w of fp.waende) {
      const c = w.ecken.map(toW2)
      const x0 = Math.min(...c.map((v) => v.x)), x1 = Math.max(...c.map((v) => v.x)), z0 = Math.min(...c.map((v) => v.z)), z1 = Math.max(...c.map((v) => v.z))
      const m = new THREE.Mesh(new THREE.BoxGeometry(x1 - x0, 0.002, z1 - z0), w.id === modul ? hereMat : lineMat)
      m.position.set((x0 + x1) / 2, 0.001, (z0 + z1) / 2); m.material.transparent = true; m.material.opacity = w.id === modul ? 0.55 : 0.35
      scene.add(m)
    }
  }
  // Liegt die Wand zum Vormontieren außerhalb der Platte (innen oben → Element liegt außen), tragen Unterleghölzer sie auf Plattenhöhe
  /* ── Plausibilität der Bauzustände (docs/animation-regeln.md §0) ──
     Koordinaten: Drehpunkt (Unterkante Rahmen an der Kippkante) im Ursprung. */
  const PRUEFUNG = []
  let HUB = 0 // nötige Anhebung beim Aufrichten (m)
  if (raiseIdx >= 0) {
    const vorStep = new Set(schritte.slice(0, raiseIdx).map((x) => x.id))
    const pb = (b) => { const bb = aabb(b); return { id: b.id, box: { min: [bb.min.x, bb.min.y - YB, bb.min.z - PIVOT], max: [bb.max.x, bb.max.y - YB, bb.max.z - PIVOT] } } }
    const moving = teile.filter((b) => vorStep.has(b.schritt) && b.bauteilart !== 'Verbindungsmittel').map(pb)
    const slabTop = SLAB_TOP
    const fixed = teile.filter((b) => b.schritt === raiseStepId && b.bauteilart !== 'Verbindungsmittel').map(pb)
      .concat([{ id: 'Bodenplatte', box: { min: [SX0, slabTop - 0.3 - YB, SZ0 - PIVOT], max: [SX1, slabTop - YB, SZ1 - PIVOT] } }])
    const r = liftForRaise(moving, fixed, LIE)
    if (r.lift == null) PRUEFUNG.push({ stufe: 'fehler', text: `Aufrichten nicht kollisionsfrei möglich (${r.hits.slice(0, 3).map((h) => `${h.teil} gegen ${h.gegen}`).join(', ')}).` })
    else HUB = r.lift
    const st = standCheck(moving, fixed, new Set(teile.filter((b) => HOLZ.has(b.bauteilart)).map((b) => b.id)))
    if (st.hits.length) PRUEFUNG.push({ stufe: 'fehler', text: `Nach dem Absetzen durchdringen sich Bauteile: ${st.hits.slice(0, 3).map((h) => `${h.teil} / ${h.gegen}`).join(', ')}.` })
    if (st.spalt > 0.002) PRUEFUNG.push({ stufe: 'fehler', text: st.ueberstand
      ? `Die Wand stünde auf dem Plattenrand: Der Rahmen hängt ${Math.round(st.spalt * 1000)} mm in der Luft. Die untere Schwelle muss vor dem Aufrichten liegen (Schritt ${schritte[raiseIdx].nr}).`
      : `Die Wand hat kein Auflager: ${Math.round(st.spalt * 1000)} mm Luft unter dem Rahmen.` })
  }
  { // Endzustand: keine zwei Bauteile (ohne Verbindungsmittel) dürfen sich durchdringen
    const fest = teile.filter((b) => !['Verbindungsmittel', 'Zugverankerung'].includes(b.bauteilart))
      .map((b) => { const bb = aabb(b); return { id: b.id, box: { min: bb.min.toArray(), max: bb.max.toArray() } } })
    const hits = []
    fest.forEach((m, i) => collisions([m], fest.slice(i + 1), 0, 0).forEach((h) => hits.push(h)))
    if (hits.length) PRUEFUNG.push({ stufe: 'warnung', text: `Bauteile durchdringen sich im fertigen Zustand: ${hits.slice(0, 4).map((h) => `${h.teil} / ${h.gegen}`).join(', ')}${hits.length > 4 ? ` und ${hits.length - 4} weitere` : ''}.` })
  }
  PRUEFUNG.forEach((m) => console.warn(`[BIY Prüfung ${modul}] ${m.stufe}: ${m.text}`))
  const PY_UP = YB + HUB // Höhe des Drehpunkts beim Liegen und Aufrichten; danach Absetzen auf YB
  const lieA = PIVOT + SG * YB, lieB = PIVOT - SG * (H - YB)
  const lieZ0 = Math.min(lieA, lieB), lieZ1 = Math.max(lieA, lieB)
  // Unterleghölzer (Hilfsmittel, nicht im Modell): werden im ersten Teilschritt sichtbar ausgelegt, nach dem Aufrichten weggeräumt
  const SLEEPER_OBJS = []
  // Felix 15.12.2026: keine Unterleghölzer – die Wand liegt direkt auf der Platte (LIE_Y); vor dem Aufrichten wird nur
  // das Fußende auf die Kante der unteren Schwelle gelegt (Kopf bleibt auf der Platte), dann kippt sie über diese Kante.
  const SLEEPERS = false
  const LIE_Y = SLAB_TOP
  const TILT_D = raiseIdxPre >= 0 && !EXTERN && PY_UP - LIE_Y > 0.002 ? Math.asin(Math.min(1, (PY_UP - LIE_Y) / Math.max(0.5, H - YB))) : 0
  const LIE_T = LIE + Math.sign(LIE) * TILT_D // Lage mit angehobenem Fußende
  const LOW_FROM = EXTERN ? YB + 0.02 : PY_UP
  if (raiseIdxPre >= 0 && (EXT.x || 0) === 0 && (EXT.z || 0) === 0 && (lieZ0 < SZ0 - 0.05 || lieZ1 > SZ1 + 0.05)) {
    const m = { stufe: 'warnung', text: 'Die Wand liegt beim Vormontieren teilweise über dem Plattenrand – ohne Unterleghölzer liegt sie dort nicht eben.' }
    PRUEFUNG.push(m); console.warn(`[BIY Prüfung ${modul}] ${m.stufe}: ${m.text}`)
  }
  const SLEEPER_N = Math.max(2, Math.ceil(L / 1.25) + 1)
  if (SLEEPERS) {
    for (let i = 0; i < SLEEPER_N; i++) {
      const x = EXT.x + Math.min(L - 0.05, Math.max(0.05, (L * i) / (SLEEPER_N - 1)))
      const zc = EXT.z + (lieZ0 + lieZ1) / 2, len = lieZ1 - lieZ0 + 0.3
      // steht auf der Platte, wo Platte ist, sonst auf dem Gelände (0,25 m tiefer)
      const fuss = onSlab(x, zc, 0) ? SLAB_TOP : -0.25
      if (PY_UP - fuss < 0.02) continue // liegt dort direkt auf der Platte
      const h = PY_UP - fuss
      const m = new THREE.Mesh(new THREE.BoxGeometry(0.1, h, len), new THREE.MeshStandardMaterial({ map: tex.woodH, roughness: 0.9, color: 0x9c8a74, transparent: true }))
      m.material.userData.kind = 'helfer'
      m.castShadow = m.receiveShadow = true
      const g = new THREE.Group(); g.add(m); g.position.set(x, fuss + h / 2, zc); m.userData.owner = g
      g.userData.data = { id: 'Unterlegholz', letter: '·', name: `Unterlegholz, Kantholz ${Math.round(h * 1000)} mm hoch (Hilfsmittel)`, material: 'nicht im Revit-Modell', size: `${Math.round(len * 1000)} mm` }
      scene.add(g); SLEEPER_OBJS.push(g)
    }
  }

  /* Wandgruppe: Drehpunkt = Unterkante der Seite, die beim Vormontieren unten liegt. */
  const wall = new THREE.Group(); wall.position.set(0, YB, PIVOT); scene.add(wall)
  // Bauteile, die schon vor dem Aufrichten fest auf der Platte liegen (untere Schwelle): eigene, feste Gruppe
  const base = new THREE.Group(); base.position.set(0, 0, PIVOT); scene.add(base)
  const toLocal = (p) => V(p.x, p.y - YB, p.z - PIVOT) // in der Wandgruppe
  const toBase = (p) => V(p.x, p.y, p.z - PIVOT) // in der festen Gruppe
  const pickables = [slab]
  const mat = (map, opts) => {
    const { kind, ...o } = opts || {}
    const m = new THREE.MeshStandardMaterial(Object.assign({ map, roughness: 0.75, transparent: true, opacity: 1 }, o))
    m.userData.kind = kind || (map && map.userData.kind)
    return m
  }

  /** Bauteil aus einer oder mehreren Boxen (Wandkoordinaten) */
  function boxes(list, m, data) {
    const min = V(Infinity, Infinity, Infinity), max = V(-Infinity, -Infinity, -Infinity)
    list.forEach((bb) => { min.min(bb.min); max.max(bb.max) })
    const c = min.clone().add(max).multiplyScalar(0.5)
    const g = new THREE.Group(); g.position.copy(toLocal(c))
    list.forEach((bb) => {
      const size = bb.max.clone().sub(bb.min)
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(Math.max(size.x, 0.001), Math.max(size.y, 0.001), Math.max(size.z, 0.001)), m)
      mesh.position.copy(bb.min.clone().add(bb.max).multiplyScalar(0.5).sub(c))
      mesh.castShadow = mesh.receiveShadow = true; mesh.userData.owner = g; pickables.push(mesh); g.add(mesh)
    })
    g.userData.data = data; wall.add(g); return g
  }
  const steel = { color: 0x9aa1a7, metalness: 0.75, roughness: 0.35 }
  function screw(len, d, head, dir, data) { // Kopf im Ursprung, Schaft zeigt in Richtung -Y
    const g = new THREE.Group(), m = new THREE.MeshStandardMaterial(Object.assign({ transparent: true, opacity: 1 }, steel))
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(d / 2, (d / 2) * 0.6, len, 10), m); shaft.position.y = -len / 2
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(head / 2, (head / 2) * 0.8, head * 0.3, 14), m); cap.position.y = head * 0.1 // Kopf steht leicht vor
    g.add(shaft, cap); g.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.userData.owner = g; pickables.push(o) } })
    g.userData.base = new THREE.Quaternion().setFromUnitVectors(V(0, -1, 0), dir.clone().normalize())
    g.quaternion.copy(g.userData.base); g.userData.data = data; wall.add(g); return g
  }

  /* ── Bauteile aus dem Export ── */
  const infoOf = (b) => ({
    id: b.id,
    letter: b.buchstabe || '?',
    name: (catalog[b.buchstabe] && catalog[b.buchstabe].name) || b.rolle_name || b.bauteilart,
    material: formatMaterial(b.material),
    size: b.bauteilart === 'Beplankung' || b.bauteilart === 'Dämmung' ? `${Math.round(b.b)} × ${Math.round(b.laenge)} mm` : `${Math.round(b.laenge)} mm`,
  })
  const ancMat = new THREE.MeshStandardMaterial({ transparent: true, opacity: 1, color: 0xb7bdc2, metalness: 0.7, roughness: 0.4 })
  const OBJ = new Map() // Bauteil-ID → Three-Objekt

  for (const b of teile) {
    let obj
    if (b.bauteilart === 'Verbindungsmittel') {
      const d = b.b / 1000, l = b.laenge / 1000
      obj = screw(l, d, d >= 0.006 ? 2 * d : 0.014, wVec(b.lage.x), infoOf(b))
      obj.position.copy(toLocal(wPt(b.lage.ursprung)))
    } else if (b.bauteilart === 'Zugverankerung') {
      const bb = aabb(b), side = (bb.min.x + bb.max.x) / 2 >= L / 2 ? 1 : -1
      const fx = side > 0 ? bb.max.x : bb.min.x
      const foot = { min: V(Math.min(fx, fx + side * 0.09), bb.min.y, bb.min.z), max: V(Math.max(fx, fx + side * 0.09), bb.min.y + 0.004, bb.max.z) }
      obj = boxes([bb, foot], ancMat, infoOf(b))
    } else if (b.bauteilart === 'Beplankung') {
      const cells = plateCells(b).map((c) => aabb(b, c[0], c[1], c[2], c[3]))
      const shrink = (bb) => ({ min: bb.min.clone().add(V(0.0015, 0, 0)), max: bb.max.clone().sub(V(0.0015, 0, 0)) })
      const map = tex.osb.clone(); map.needsUpdate = true
      const x0 = aabb(b).min.x; map.offset.set((x0 * 0.37) % 1, (x0 * 0.61) % 1); disposables.push(map)
      const hfu = /^HFU/.test(b.material || '') // Holzfaser: dunkler, matter
      obj = boxes(cells.map(shrink), mat(map, hfu ? { roughness: 0.95, color: 0x8a6a48, kind: 'hfu' } : { roughness: 0.85 }), infoOf(b))
    } else if (b.bauteilart === 'Dämmung') {
      const bb = aabb(b), e = V(0.002, 0.002, 0.002)
      obj = boxes([{ min: bb.min.clone().add(e), max: bb.max.clone().sub(e) }], mat(tex.wool, { roughness: 1, color: 0xd9d9d2 }), infoOf(b))
    } else {
      const vertical = Math.abs(wVec(b.lage.x).y) > 0.7
      obj = boxes([aabb(b)], mat(vertical ? tex.woodV : tex.woodH), infoOf(b))
    }
    obj.userData.teil = b
    OBJ.set(b.id, obj)
  }
  // Bauteile des Aufricht-Schritts werden vorher gesetzt (Entscheidung 7: untere Schwelle zuerst) → fest, nicht mitdrehen
  const vorabTeile = teile.filter((b) => b.schritt === raiseStepId && OBJ.has(b.id))
  vorabTeile.forEach((b) => base.add(OBJ.get(b.id)))
  // Beim Aufrichten so weit anheben, dass das Element über die vorab gesetzten Teile schwenkt, dann absetzen
  vorabTeile.forEach((b) => { OBJ.get(b.id).position.y += YB })
  const PLATTEN = teile.filter((b) => b.bauteilart === 'Beplankung' && OBJ.has(b.id)).map((b) => OBJ.get(b.id))

  /* ── Umgebung: die anderen Wände des Hauses, so weit sie zum gezeigten Zeitpunkt schon stehen ──
     Gewerke-Ablauf (lfd je Schritt): ein Bauteil einer anderen Wand ist da, wenn sein Schritt vor dem gezeigten liegt.
     Hilfsmittel stehender Wände (Stützen, Montagediagonalen) nach denselben Regeln wie bei der eigenen Wand. */
  const CTX = [] // { obj, von, bis } – sichtbar, solange von < lfd < bis
  const CTX_FADE = [] // Stützen anderer Wände, die in einem Schritt dieser Wand abkommen: { objs, lfd, wand }
  const HB = houseBracing(exp) // Stützen fürs ganze Haus (gleich in allen Szenen)
  const CTX_WAENDE = [] // { id, von, box } – Rahmen stehender Wände (für Anschlüsse)
  if (LFD.size) {
    const opaque = (m) => { m.transparent = false; return m }
    const cm = { v: opaque(mat(tex.woodV)), h: opaque(mat(tex.woodH)), osb: opaque(mat(tex.osb, { roughness: 0.85 })), hfu: opaque(mat(tex.osb, { roughness: 0.95, color: 0x8a6a48, kind: 'hfu' })),
      latte: opaque(new THREE.MeshStandardMaterial({ map: tex.woodH, color: 0xb9a27f, roughness: 0.9 })) }
    cm.latte.userData.kind = 'helfer'
    const add = (mesh, von, bis, data) => {
      mesh.castShadow = mesh.receiveShadow = true; mesh.userData.owner = mesh; mesh.userData.data = data
      mesh.visible = false; pickables.push(mesh); scene.add(mesh); CTX.push({ obj: mesh, von, bis })
      return mesh
    }
    const beam = (a, b, w, t, m) => { // Latte zwischen zwei Punkten (Wandkoordinaten)
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, a.distanceTo(b), t), m)
      mesh.position.copy(a.clone().add(b).multiplyScalar(0.5)); mesh.quaternion.setFromUnitVectors(V(0, 1, 0), b.clone().sub(a).normalize())
      return mesh
    }
    for (const om of exp.module.filter((m) => m.id !== modul && (m.typ || 'wand') === 'wand')) {
      const os = exp.schritte.filter((x) => x.modul === om.id && x.lfd != null).sort((a, b) => a.nr - b.nr)
      const auf = os.find((x) => x.vorlage === 'wand.aufrichten')
      if (!auf) continue
      const ot = exp.bauteile.filter((b) => b.modul === om.id && b.lage && b.bauteilart !== 'Verbindungsmittel' && LFD.has(b.schritt))
      let box = null
      for (const b of ot) {
        const bb = aabb(b), size = bb.max.clone().sub(bb.min)
        const m = b.bauteilart === 'Beplankung' ? (/^HFU/.test(b.material || '') ? cm.hfu : cm.osb) : Math.abs(wVec(b.lage.x).y) > 0.7 ? cm.v : cm.h
        const mesh = new THREE.Mesh(new THREE.BoxGeometry(Math.max(size.x, 0.001), Math.max(size.y, 0.001), Math.max(size.z, 0.001)), m)
        mesh.position.copy(bb.min.clone().add(bb.max).multiplyScalar(0.5))
        const info = infoOf(b)
        // Rahmen steht ab dem Aufrichten (vormontiert wird er neben der Platte – das zeigt die eigene Anleitung der Wand)
        add(mesh, Math.max(LFD.get(b.schritt), auf.lfd), Infinity, { ...info, name: `${om.id}: ${info.name}` })
        if (HOLZ.has(b.bauteilart)) box = box ? { min: box.min.min(bb.min), max: box.max.max(bb.max) } : { min: bb.min.clone(), max: bb.max.clone() }
      }
      if (!box) continue
      CTX_WAENDE.push({ id: om.id, von: auf.lfd, box })
      // Hilfsmittel: in der Ebene der anderen Wand (deren Achse, außen-Vektor)
      const og = wallGeometry(exp, om.id), oDir = og.dir, oOut = og.out
      const gp = (u, y, w) => wPt([0, 1, 2].map((i) => og.start[i] + oDir[i] * u + oOut[i] * w + (i === 2 ? y : 0)))
      const rel = (p) => [0, 1, 2].map((i) => p[i] - og.start[i])
      const holz = ot.filter((b) => HOLZ.has(b.bauteilart))
      const ecken = (b) => { const r = []; for (const a of [0, b.laenge]) for (const c of [0, b.b]) for (const d of [0, b.h]) r.push([0, 1, 2].map((i) => b.lage.ursprung[i] + b.lage.x[i] * a + b.lage.y[i] * c + b.lage.z[i] * d)); return r }
      const all = holz.flatMap(ecken).map(rel)
      const w0 = Math.min(...all.map((q) => dot(q, oOut))), w1 = Math.max(...all.map((q) => dot(q, oOut)))
      const u0 = Math.min(...all.map((q) => dot(q, oDir))), u1 = Math.max(...all.map((q) => dot(q, oDir)))
      const oH = Math.max(...all.map((q) => q[2])), oUK = Math.min(...holz.filter((b) => b.schritt !== auf.id).flatMap(ecken).map((q) => rel(q)[2]))
      const sx = holz.filter((b) => b.bauteilart === 'Ständer').map((b) => { const e = ecken(b).map(rel).map((q) => dot(q, oDir)); return (Math.min(...e) + Math.max(...e)) / 2 })
        .sort((a, b) => a - b).filter((x, i, arr) => !i || x - arr[i - 1] > 100)
      const nachAuf = (v) => { const x = os.find((st) => st.vorlage === v); return x ? x.lfd : Infinity }
      const diagBis = Math.min(nachAuf('wand.osb_innen'), nachAuf('wand.schliessen'))
      const bef = os.findIndex((x) => x.vorlage === 'wand.befestigen')
      const stuetzBis = bef >= 0 && os[bef + 1] ? os[bef + 1].lfd : Infinity
      // Montagediagonalen (innen, Endfelder gegenläufig) wie bei der eigenen Wand
      const pairs = sx.length >= 4 ? [[sx[0], sx[1]], [sx[sx.length - 1], sx[sx.length - 2]]] : [[u0 + 60, u1 - 60]]
      for (const [a, b] of pairs) {
        const pa = gp(a, oUK + 100, w0 - 12), pb = gp(b, oH - 120, w0 - 12)
        add(beam(pa, pb, 0.1, 0.024, cm.latte), auf.lfd, diagBis, { id: 'Diagonale', letter: '·', name: `${om.id}: Montagediagonale (Hilfsmittel)`, material: 'nicht im Revit-Modell', size: '' })
      }
      // Schrägstützen nach dem Plan fürs ganze Haus (bracing.js): gleich wie in der Szene der anderen Wand
      for (const b of HB.braces.get(om.id) || []) {
        const ft = wPt(b.foot), tp = wPt(b.top)
        const bis = b.bis === Infinity ? Infinity : b.bis + 1 // im Schritt, in dem sie abkommt, noch sichtbar
        const st = add(beam(ft, tp, 0.045, 0.07, cm.latte), b.von, bis, { id: 'Stütze', letter: '·', name: `${om.id}: Schrägstütze (Hilfsmittel)`, material: 'nicht im Revit-Modell', size: '' })
        const kl = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.06, 0.2), cm.latte); kl.position.copy(ft)
        const k2 = add(kl, b.von, bis, { id: 'Fußklotz', letter: '·', name: `${om.id}: Fußklotz der Stütze (Hilfsmittel)`, material: 'nicht im Revit-Modell', size: '' })
        if (b.bis !== Infinity) CTX_FADE.push({ objs: [st, k2], lfd: b.bis, wand: om.id })
      }
    }
  }
  // Rahmen dieser Wand (stehend) und Anschlüsse an Wände, die vor dem Befestigen schon stehen
  const OWN_BOX = (() => {
    const bbs = teile.filter((b) => HOLZ.has(b.bauteilart)).map(aabb)
    return bbs.length ? { min: bbs.reduce((a, c) => a.min(c.min), bbs[0].min.clone()), max: bbs.reduce((a, c) => a.max(c.max), bbs[0].max.clone()) } : null
  })()
  const befSchritt = schritte.find((x) => x.vorlage === 'wand.befestigen')
  const ANSCHLUESSE = OWN_BOX && befSchritt && befSchritt.lfd != null
    ? CTX_WAENDE.filter((w) => w.von < befSchritt.lfd).map((w) => {
      const tol = 0.03
      const lo = V(Math.max(OWN_BOX.min.x, w.box.min.x) - tol, Math.max(OWN_BOX.min.y, w.box.min.y), Math.max(OWN_BOX.min.z, w.box.min.z) - tol)
      const hi = V(Math.min(OWN_BOX.max.x, w.box.max.x) + tol, Math.min(OWN_BOX.max.y, w.box.max.y), Math.min(OWN_BOX.max.z, w.box.max.z) + tol)
      return lo.x <= hi.x && lo.z <= hi.z && lo.y < hi.y ? { id: w.id, lo, hi } : null
    }).filter(Boolean)
    : []
  // Prüfung: Liegeplatz zum Vormontieren (Seite oben/neben der Wand oder freie Stelle, s. o.)
  if (EXTERN) {
    const m = EXT.lengthSq() > 0
      ? { stufe: 'warnung', text: `Kein freier Liegeplatz neben der Wand (${EXT_IM.join(', ')} steht schon): Sie wird ${EXT.length().toLocaleString('de-DE', { maximumFractionDigits: 2 })} m versetzt vormontiert, dort aufgerichtet und stehend eingesetzt (Tragweg geprüft, frei).` }
      : { stufe: 'fehler', text: `Vormontage nicht möglich: Neben der Wand steht schon ${EXT_IM.join(', ')}, und es gibt keine freie Stelle.` }
    PRUEFUNG.push(m); console.warn(`[BIY Prüfung ${modul}] ${m.stufe}: ${m.text}`)
  }
  /** Umgebung für den Zeitpunkt „vor Schritt mit laufender Nummer lfd“ zeigen */
  function showContext(lfd) {
    for (const c of CTX) c.obj.visible = c.obj.userData.ctxOn = lfd != null && c.von < lfd && lfd < c.bis
  }

  /* Gefache (für Einblasdämmung, aus der Ständerlage berechnet) */
  function gefache() {
    const bbs = teile.filter((b) => HOLZ.has(b.bauteilart)).map((b) => ({ b, bb: aabb(b) }))
    const st = bbs.filter((x) => x.b.bauteilart === 'Ständer').map((x) => x.bb).sort((a, c) => a.min.x - c.min.x)
    const horiz = bbs.filter((x) => x.b.bauteilart !== 'Ständer').map((x) => x.bb)
    const out = []
    const oeff = (mod.oeffnungen || []).map((o) => ({ x0: (o.u0 - U0) / 1000, x1: (o.u1 - U0) / 1000, y0: o.zs / 1000, y1: o.zh / 1000 }))
    for (let i = 0; i < st.length - 1; i++) {
      const x0 = st[i].max.x, x1 = st[i + 1].min.x
      if (x1 - x0 < 0.04) continue
      // waagerechte Hölzer und Öffnungen in diesem Feld teilen es in Abschnitte
      const block = horiz.filter((h) => h.min.x < x1 - 0.01 && h.max.x > x0 + 0.01).map((h) => [h.min.y, h.max.y])
        .concat(oeff.filter((o) => o.x0 < x1 - 0.01 && o.x1 > x0 + 0.01).map((o) => [o.y0, o.y1]))
        .sort((a, c) => a[0] - c[0])
      let y = 0
      for (const [b0, b1] of block) { if (b0 - y > 0.05) out.push({ x0, x1, y0: y, y1: b0 }); y = Math.max(y, b1) }
      if (H - y > 0.05) out.push({ x0, x1, y0: y, y1: H })
    }
    return out.filter((g) => g.y0 > 0.01) // unterhalb der Schwelle ist kein Gefach
  }
  const fillMat = new THREE.MeshStandardMaterial({ color: 0xcfd3c4, roughness: 1, transparent: true, opacity: 1 }); fillMat.userData.kind = 'wolle'
  function fillObj(g, name = 'Einblasdämmung (aus den Gefachen berechnet)') { // wächst von unten nach oben (scale.y)
    const grp = new THREE.Group(), h = g.y1 - g.y0
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(g.x1 - g.x0 - 0.004, h - 0.004, Z1 - Z0 - 0.004), fillMat.clone())
    mesh.position.y = h / 2; mesh.userData.owner = grp; mesh.castShadow = true; pickables.push(mesh); grp.add(mesh)
    grp.position.copy(toLocal(V((g.x0 + g.x1) / 2, g.y0, (Z0 + Z1) / 2)))
    grp.userData.data = { id: 'Gefach', letter: '·', name, material: 'nicht im Revit-Modell', size: `${Math.round((g.x1 - g.x0) * 1000)} × ${Math.round(h * 1000)} mm` }
    grp.userData.grow = true; wall.add(grp); return grp
  }
  /** markierter Arbeitsbereich für Schritte ohne Bauteile im Modell */
  const zoneMat = new THREE.MeshStandardMaterial({ color: 0xe0a04a, roughness: 1, transparent: true, opacity: 0.4, depthWrite: false })
  function zoneObj(x0, x1, y0, y1, z0, z1, label, color, fest = false) {
    const grp = new THREE.Group(), m = zoneMat.clone()
    if (color) m.color.setHex(color)
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0), m)
    mesh.userData.owner = grp; pickables.push(mesh); grp.add(mesh)
    const c = V((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2)
    grp.position.copy(fest ? toBase(c) : toLocal(c))
    grp.userData.data = { id: 'Bereich', letter: '·', name: label, material: 'noch keine Bauteile im Revit-Modell', size: '' }
    grp.userData.zone = true; (fest ? base : wall).add(grp); return grp
  }
  /* Abstützung (Hilfsmittel, nicht im Modell): zwei Schrägstützen von innen */
  const braceMat = new THREE.MeshStandardMaterial({ map: tex.woodH, color: 0xb9a27f, roughness: 0.9, transparent: true, opacity: 1 }); braceMat.userData.kind = 'helfer'
  /** Lage einer Schrägstütze: oben an der Rahmenfläche, unten mit Fußklotz auf der Platte.
   *  Erst die Innenseite, sonst die Außenseite, notfalls steiler – immer mit Fußpunkt auf der Bodenplatte. */
  function braceGeom(x, zIn, zOut, h) {
    for (const [zf, side] of [[zIn, -1], [zOut, 1]]) {
      for (const k of [0.75, 0.6, 0.45]) {
        const fz = zf + side * h * k
        if (onSlab(x, fz, 0.1)) return { top: V(x, h * 0.7, zf + side * 0.035), foot: V(x, SLAB_TOP + 0.03, fz), side }
      }
    }
    return null
  }
  const braceFootMat = new THREE.MeshStandardMaterial({ map: tex.woodH, color: 0x9c8a74, roughness: 0.9, transparent: true, opacity: 1 }); braceFootMat.userData.kind = 'helfer'
  function braceMesh(g, parentGrp, data) {
    const len = g.top.distanceTo(g.foot)
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(0.045, len, 0.07), braceMat)
    const c = g.top.clone().add(g.foot).multiplyScalar(0.5)
    mesh.quaternion.setFromUnitVectors(V(0, 1, 0), g.top.clone().sub(g.foot).normalize())
    // Fußklotz (Kantholz, mit zwei Betonschrauben auf der Platte) und Kopflasche am Ständer
    const klotz = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.06, 0.2), braceFootMat)
    klotz.position.copy(V(g.foot.x, SLAB_TOP + 0.03, g.foot.z).sub(c))
    const lasche = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.25, 0.024), braceFootMat)
    lasche.position.copy(V(g.top.x, g.top.y, g.top.z - g.side * 0.0235).sub(c))
    for (const m of [mesh, klotz, lasche]) { m.castShadow = true; m.userData.owner = parentGrp; parentGrp.add(m); pickables.push(m) }
    parentGrp.userData.data = data(len)
    return c
  }
  const STUETZ_FEHLER = []
  /** Stütze aus dem Hausplan (bracing.js, Welt-mm) in Wandkoordinaten */
  function braceFromPlan(b) {
    const top = wPt(b.top), foot = wPt(b.foot)
    return { top, foot: V(foot.x, SLAB_TOP + 0.03, foot.z), side: foot.z > top.z ? 1 : -1 }
  }
  function braceObj(x, plan) {
    const zIn = NACKT ? Z0 : OSB_IN, zOut = Z1
    const g = plan ? braceFromPlan(plan) : braceGeom(x, zIn, zOut, H)
    if (!g) { STUETZ_FEHLER.push(x); return null }
    const grp = new THREE.Group()
    const c = braceMesh(g, grp, (len) => ({ id: 'Stütze', letter: '·', name: 'Schrägstütze mit Fußklotz (Hilfsmittel)', material: 'nicht im Revit-Modell, Fußklotz auf der Platte verschraubt', size: `${Math.round(len * 1000)} mm` }))
    grp.children.forEach((m) => m.position.add(c)); grp.position.copy(toBase(V(0, 0, 0)))
    grp.userData.side = g.side
    base.add(grp); return grp
  }
  /* Montagediagonale (Hilfsmittel, nicht im Modell): Latte schräg über die Innenseite des nackten Rahmens,
     hält ihn rechtwinklig, bis die aussteifende OSB drauf ist (steps.json v4, Felix 15.12.2026) */
  function diagObj(x0, x1) {
    const grp = new THREE.Group()
    const a = V(x0, RAHMEN_UK + 0.1, Z0 - 0.012), b = V(x1, H - 0.12, Z0 - 0.012)
    const len = a.distanceTo(b)
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(0.1, len, 0.024), braceMat.clone())
    mesh.castShadow = true; mesh.userData.owner = grp; grp.add(mesh)
    grp.position.copy(toLocal(a.clone().add(b).multiplyScalar(0.5))); mesh.quaternion.setFromUnitVectors(V(0, 1, 0), b.clone().sub(a).normalize())
    grp.userData.data = { id: 'Diagonale', letter: '·', name: 'Montagediagonale, Latte 24/100 (Hilfsmittel)', material: 'nicht im Revit-Modell', size: `${Math.round(len * 1000)} mm` }
    grp.userData.x = [Math.min(x0, x1) - 0.05, Math.max(x0, x1) + 0.05]
    pickables.push(mesh); wall.add(grp); return grp
  }
  /** Zwei Diagonalen gegenläufig (V) je im Endfeld: von Ständermitte zu Ständermitte, so bleiben die
   *  mittleren Felder frei für die ersten OSB-Platten. Wenige Ständer: eine Diagonale über die ganze Wand. */
  function diagonals() {
    const xs = teile.filter((b) => b.bauteilart === 'Ständer').map((b) => { const bb = aabb(b); return (bb.min.x + bb.max.x) / 2 })
      .sort((a, c) => a - c).filter((x, i, arr) => !i || x - arr[i - 1] > 0.1)
    if (xs.length < 4) return [diagObj(0.06, L - 0.06)]
    return [diagObj(xs[0], xs[1]), diagObj(xs[xs.length - 1], xs[xs.length - 2])]
  }

  /** Platte in Zellen ohne Aussparungen zerlegen (Plattenkoordinaten u = laenge, v = b, mm) */
  function plateCells(b) {
    const holes = b.aussparungen || []
    if (!holes.length) return [[0, b.laenge, 0, b.b]]
    const us = [...new Set([0, b.laenge, ...holes.flatMap((h) => [h.u0, h.u1])])].filter((u) => u >= 0 && u <= b.laenge).sort((a, c) => a - c)
    const vs = [...new Set([0, b.b, ...holes.flatMap((h) => [h.v0, h.v1])])].filter((v) => v >= 0 && v <= b.b).sort((a, c) => a - c)
    const cells = []
    for (let i = 0; i < us.length - 1; i++) for (let j = 0; j < vs.length - 1; j++) {
      const um = (us[i] + us[i + 1]) / 2, vm = (vs[j] + vs[j + 1]) / 2
      if (!holes.some((h) => um > h.u0 && um < h.u1 && vm > h.v0 && vm < h.v1)) cells.push([us[i], us[i + 1], vs[j], vs[j + 1]])
    }
    return cells
  }

  /* Kamera an der Zugverankerung */
  const anker = teile.filter((b) => b.bauteilart === 'Zugverankerung').map((b) => { const bb = aabb(b); return bb.min.clone().add(bb.max).multiplyScalar(0.5) })
  const A = anker[0] || V(L, 0.2, Z0)
  const aSide = A.x >= L / 2 ? 1 : -1
  CAM.anker = { p: V(A.x + 0.93 * aSide, 0.85, A.z - 0.91), t: V(A.x + 0.02 * aSide, 0.22, A.z) }

  /* ── Drehbuch aus Schritten und Reihenfolge ── */
  const chips = (list) => [...new Set(list.map((b) => b.buchstabe).filter(Boolean))].sort().map((l) => `(${l})`).join(' ')
  const plattenName = (b) => (/^HFU/.test(b.material) ? 'Holzfaserplatte' : /^OSB/.test(b.material) ? 'OSB-Platte' : 'Platte')
  const rasterTxt = raster ? (raster / 10).toLocaleString('de-DE', { maximumFractionDigits: 1 }) + ' cm' : null
  const gruppe = (b) => (b.bauteilart === 'Ständer' ? 'ST*' : b.rolle)

  /** Maßkette der senkrechten Hölzer (Achsabstände aus Revit) neben dem Rahmen, in der Ebene der oberen Seite */
  function textPlane(txt, w, h) {
    const t = canvasTex(256, 96, (g, cw, ch) => {
      g.fillStyle = 'rgba(44,26,14,0.82)'; g.fillRect(0, 0, cw, ch)
      g.fillStyle = '#f5efe6'; g.font = 'bold 54px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(txt, cw / 2, ch / 2 + 2)
    })
    disposables.push(t)
    return new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false }))
  }
  function dimChain() {
    const xs = teile.filter((b) => b.bauteilart === 'Ständer').map((b) => { const bb = aabb(b); return (bb.min.x + bb.max.x) / 2 })
      .sort((a, c) => a - c).filter((x, i, arr) => !i || x - arr[i - 1] > 0.02)
    if (xs.length < 2) return null
    const grp = new THREE.Group(), lm = new THREE.MeshBasicMaterial({ color: 0x2c1a0e, transparent: true })
    const zf = (SG > 0 ? Z1 : Z0) + SG * 0.004, y = RAHMEN_UK - 0.22
    const put = (m, x, yy) => { m.position.copy(toLocal(V(x, yy, zf))); if (SG < 0) m.rotation.y = Math.PI; m.userData.owner = grp; grp.add(m) }
    put(new THREE.Mesh(new THREE.BoxGeometry(xs[xs.length - 1] - xs[0], 0.012, 0.002), lm), (xs[0] + xs[xs.length - 1]) / 2, y)
    xs.forEach((x) => put(new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.14, 0.002), lm), x, y + 0.04))
    for (let i = 0; i < xs.length - 1; i++) {
      const d = (xs[i + 1] - xs[i]) * 100
      if (xs[i + 1] - xs[i] < 0.12) continue
      put(textPlane(d.toLocaleString('de-DE', { maximumFractionDigits: 1 }), 0.3, 0.11), (xs[i] + xs[i + 1]) / 2, y - 0.1)
    }
    grp.userData.data = { id: 'Maß', letter: '·', name: 'Achsabstände der Ständer in cm (aus dem Revit-Modell)', material: '', size: '' }
    grp.userData.zone = true; grp.userData.keep = 2.5; wall.add(grp); return grp
  }

  /** Kamera auf die Wand-an-Wand-Schrauben (Mitte der Köpfe, von innen schräg) */
  function svCam(list) {
    const ps = list.map((b) => wPt(b.lage.ursprung))
    const c = ps.reduce((a, p) => a.add(p), V(0, 0, 0)).multiplyScalar(1 / ps.length)
    const side = c.x < L / 2 ? 1 : -1 // vom Wandinneren her auf das Ende schauen
    CAM.sv = { p: V(c.x + side * 2.2, 2.0, Z0 - 2.6), t: V(c.x, c.y, (Z0 + Z1) / 2) }
    return 'sv'
  }

  /** Teilschritte für eine Gruppe gleichartiger Bauteile */
  function phasesFor(key, list, liegend) {
    const n = list.reduce((s, b) => s + (b.menge || 1), 0), L_ = chips(list), items = list.map((b) => OBJ.get(b.id))
    const up = liegend ? SG : 1 // „von oben“ in Wandkoordinaten (liegend: die obere Seite)
    if (list[0].bauteilart === 'Verbindungsmittel') {
      const len = list[0].laenge / 1000
      const base = { items, screw: true, dist: Math.min(0.35, Math.max(0.1, len * 2.6)), stagger: n > 12 ? 0.16 : n > 6 ? 0.35 : 0.75, quick: n > 6 }
      const T_ = {
        SU: { cam: 'schwelle', text: `${n} Schrauben ${L_} durch die Schwelle in die Ständer, je eine mittig pro Ständer.` },
        SO: { cam: 'raehm', text: `Ebenso durch den Rähm: ${n} Schrauben ${L_}.` },
        NA: { cam: liegend ? 'schrauben' : 'aussen', text: `${n} Schrauben ${L_} im Raster durch die Platten in Schwelle, Rähm und Ständer.` },
        NI: { cam: liegend ? 'schrauben' : 'innenSchr', text: `${n} Schrauben ${L_} im Raster, wie auf der anderen Seite.` },
        SB: { cam: 'boden', text: `${n} Betonschrauben ${L_} mittig durch die untere Schwelle in die Bodenplatte (vorbohren, Bohrmehl ausblasen). Erst danach kommt der Rahmen drauf.` },
        SF: { cam: 'fuss', text: `Wandfuß: ${n} Schrauben ${L_} von oben durch die obere in die untere Schwelle, je Gefach eine in der Mitte.` },
        SV: { cam: svCam(list), text: `Wand an Wand: ${n} Schrauben ${L_} waagrecht durch den Endständer in den Ständer der Nachbarwand, gleichmäßig über die Höhe.` },
        ZS: { cam: 'anker', text: `Mit ${n} kurzen Schrauben ${L_} am Ständer befestigen.` },
        ZB: { cam: 'anker', text: `${n === 1 ? 'Eine lange Schraube' : n + ' lange Schrauben'} ${L_} schräg durch die Verankerung in den Boden.` },
      }[key] || { cam: liegend ? 'liegend' : 'fertig', text: `${n} × ${list[0].rolle_name || 'Verbindungsmittel'} ${L_} setzen.` }
      // Erste Schraube der Schwelle in Nahaufnahme: welche Schraube, wo genau, in welcher Richtung
      if (key === 'SU' && liegend && n > 1) {
        // die Schraube, die am freiesten liegt (nicht über einem Unterlegholz), zuerst
        const sx = SLEEPER_OBJS.map((o) => o.position.x)
        const frei = (b) => { const x = wPt(b.lage.ursprung).x; return sx.length ? Math.min(...sx.map((v) => Math.abs(v - x))) : -Math.abs(x - L / 2) }
        const i0 = list.reduce((best, b, i) => (frei(b) > frei(list[best]) ? i : best), 0)
        const b0 = list[i0], o0 = items[i0]
        const rest = items.filter((_, i) => i !== i0)
        const q = new THREE.Quaternion().setFromAxisAngle(V(1, 0, 0), LIE)
        const pos = o0.position.clone().applyQuaternion(q).add(V(0, PY_UP, PIVOT))
        const dir = wVec(b0.lage.x).normalize().applyQuaternion(q)
        CAM.zoomSU = { p: pos.clone().addScaledVector(dir, -0.6).add(V(pos.x > L / 2 ? -0.28 : 0.28, 0.22, 0)), t: pos.clone().addScaledVector(dir, 0.06) }
        const nm = (catalog[b0.buchstabe] && catalog[b0.buchstabe].name) || 'Schraube'
        return [
          { ...base, items: [o0], stagger: 0, quick: false, slow: 1.6, cam: 'zoomSU', after: 1.6,
            text: `Nahaufnahme, eine Schraube: ${nm} ${formatMaterial(b0.material)} (${b0.buchstabe}). Von der Unterseite der Schwelle mittig in das Hirnholz des Ständers, rechtwinklig, Kopf bündig.` },
          { ...base, ...T_, items: rest, text: `Genauso bei jedem Ständer: noch ${n - 1} Schrauben ${L_}, je eine mittig pro Ständer.` },
        ]
      }
      return [{ ...base, ...T_ }]
    }
    if (list[0].bauteilart === 'Beplankung') { // jede Platte ein eigener Teilschritt
      const innen = OBJ.get(list[0].id) && aabb(list[0]).max.z <= Z0 + 0.001
      const cam = liegend ? 'platten' : innen ? 'innen' : 'aussen'
      const from = V(0, 0, liegend ? up * 0.9 : innen ? -0.9 : 0.9)
      const verb = liegend ? 'auflegen' : 'ansetzen'
      // Überstand unten: Platte reicht tiefer als der schon montierte Rahmen (überdeckt später die untere Schwelle)
      const ueber = Math.round((RAHMEN_UK - Math.min(...list.map((b) => aabb(b).min.y))) * 1000)
      const name = plattenName(list[0]) + (n > 1 ? (/e$/.test(plattenName(list[0])) ? 'n' : 'en') : '')
      const unten = liegend && ueber > 5
        ? ` Unten stehen sie ${ueber} mm über den Rahmen: Damit überdecken sie später die untere Schwelle.`
        : ' Unten bündig mit der Schwelle.'
      return [{
        cam, from, items, stagger: n > 4 ? 0.35 : 0.5, slow: 0.7,
        text: `${n} ${name} ${L_} ${verb}, Stöße mittig auf einem Ständer.${unten}`,
      }]
    }
    if (list[0].bauteilart === 'Zugverankerung') {
      return [{ cam: 'anker', items, from: V(0.35 * aSide, 0, 0), stagger: 0, text: `Zugverankerung ${L_} seitlich am Endständer ansetzen.` }]
    }
    if (list[0].bauteilart === 'Dämmung') {
      return [{ cam: 'daemmung', items, from: V(0, 0, -0.9), stagger: 1.2, text: `${n} Dämmplatten ${L_} passgenau zwischen die Ständer setzen: bündig, ohne Fugen.` }]
    }
    if (key === 'BP' && !liegend) {
      // untere Schwelle: von der freien Seite her flach auf der Platte an ihre Stelle schieben (nicht von oben)
      const bb = list.map(aabb).reduce((a, c) => ({ min: a.min.clone().min(c.min), max: a.max.clone().max(c.max) }))
      const slide = { cam: 'aufrichten', items, from: V(0, 0.01, 0.9 * SG), stagger: n <= 2 ? 0.9 : 0.5, slow: 1.2,
        text: `Untere Schwelle ${L_} von der Seite flach auf der Platte an ihre Stelle schieben und an der Anrisslinie ausrichten.` }
      // Betonschrauben im Modell (Rolle SB, gleicher Schritt): die zeigen die Verankerung, keine markierte Fuge
      if (teile.some((b) => b.rolle === 'SB' && b.schritt === list[0].schritt)) return [slide]
      const anker = zoneObj(bb.min.x, bb.max.x, SLAB_TOP, SLAB_TOP + 0.012, bb.min.z - 0.01, bb.max.z + 0.01, 'Verankerung untere Schwelle – Bodenplatte', 0xd9822b, true)
      return [
        { cam: 'aufrichten', items, from: V(0, 0.01, 0.9 * SG), stagger: n <= 2 ? 0.9 : 0.5, slow: 1.2,
          text: `Untere Schwelle ${L_} von der Seite flach auf der Platte an ihre Stelle schieben und an der Anrisslinie ausrichten.` },
        { cam: 'aufrichten', items: [anker], from: V(0, 0, 0), stagger: 0, zone: true,
          text: 'Untere Schwelle mit der Bodenplatte verankern (Fuge markiert). Art und Abstand der Anker legt die Statik fest; sie sind noch nicht im Revit-Modell.' },
      ]
    }
    const from = liegend ? V(0, 0, up * 0.7) : V(0, 0.6, 0)
    const stagger = n <= 2 ? 1.3 : n <= 6 ? 1.0 : 0.55
    const T_ = {
      BP: { text: liegend ? `Schwelle ${L_} auslegen.` : `Untere Schwelle ${L_} setzen.` },
      TP: { text: `Rähm ${L_} gegenüber auslegen.` },
      'ST*': { text: `${n} Ständer ${L_} dazwischen legen${rasterTxt ? `: Achsmaß ${rasterTxt}` : ''}.` },
      HD: { text: `Sturz ${L_} über der Öffnung einsetzen.` },
      SL: { text: `Brüstungsriegel ${L_} unter der Öffnung einsetzen.` },
      QR: { text: `${n} Querriegel ${L_} am Plattenstoß einsetzen.` },
    }[key] || { text: `${n} × ${list[0].rolle_name || list[0].bauteilart} ${L_} einsetzen.` }
    const out = [{ cam: liegend ? 'liegend' : key === 'BP' ? 'aufrichten' : 'boden', items, from, stagger, ...T_ }]
    if (key === 'ST*' && liegend) {
      const dims = dimChain()
      CAM.mass = { p: V(L / 2, 2.2 * K, ZC + SG * (H / 2 + 1.0 * K)), t: V(L / 2, 0, ZC + SG * (H / 2 - 0.1)) }
      if (dims) out.push({ cam: 'mass', items: [dims], from: V(0, 0, 0), stagger: 0, zone: true, after: 2.5,
        text: `Achsmaße nachmessen (Maße in cm, aus dem Revit-Modell)${rasterTxt ? `: Regelabstand ${rasterTxt}, an Rändern, Öffnungen und Anschlüssen abweichend` : ''}. Erst dann verschrauben.` })
    }
    return out
  }

  /* Schritte ohne Bauteile im Modell: sichtbarer Arbeitsbereich bzw. berechnete Füllung statt erfundener Teile */
  const OSB_IN = Math.min(Z0, ...teile.filter((b) => b.bauteilart === 'Beplankung').map((b) => aabb(b).min.z))
  const leer = ' Dafür gibt es im Revit-Modell noch keine Bauteile, darum ist hier nur der Arbeitsbereich markiert.'
  function emptyPhases(s) {
    const z = (lo, hi) => [Math.min(lo, hi), Math.max(lo, hi)]
    if (s.vorlage === 'wand.befestigen') {
      void z
      // Wandfuß = Fuge zwischen der Schwelle des Rahmens und der unteren Schwelle (beide aus Revit)
      const fy = RAHMEN_UK
      const fuss = zoneObj(0, L, fy - 0.006, fy + 0.006, Z0 - 0.01, Z1 + 0.01, 'Wandfuß: Fuge Rahmen-Schwelle / untere Schwelle')
      const out = [{ cam: 'fuss', items: [fuss], from: V(0, 0, 0), stagger: 0, zone: true,
        text: 'Wandfuß: Die Schwelle des Rahmens liegt auf der unteren Schwelle. Beide werden von oben miteinander verschraubt (Fuge markiert). Schraubentyp und Abstand legt die Statik fest; diese Schrauben sind noch nicht im Revit-Modell.' }]
      if (ANSCHLUESSE.length) {
        const zs = ANSCHLUESSE.map((a) => zoneObj(a.lo.x, a.hi.x, Math.max(a.lo.y, RAHMEN_UK), Math.min(a.hi.y, H), a.lo.z, a.hi.z, `Anschluss an ${a.id}`))
        const c = ANSCHLUESSE[0].lo.clone().add(ANSCHLUESSE[0].hi).multiplyScalar(0.5)
        const side = c.z > (Z0 + Z1) / 2 ? 1 : -1
        CAM.stoss = { p: V(c.x + (c.x > L / 2 ? 1.6 : -1.6), 1.9, c.z + side * 2.4), t: V(c.x, 1.1, c.z) }
        out.push({ cam: 'stoss', items: zs, from: V(0, 0, 0), stagger: 0.4, zone: true,
          text: `Mit ${ANSCHLUESSE.map((a) => a.id).join(', ')} verschrauben: Endständer an den Ständer der Wand, die schon steht (Anschluss markiert). Die Schrauben sind noch nicht im Revit-Modell. Wände, die erst später kommen, werden in deren Schritt angeschlossen.` })
      } else {
        out.push({ cam: 'fertig', items: [], after: 2.2,
          text: 'An diese Wand stößt noch keine stehende Wand: Sie wird angeschlossen, sobald die Nachbarwand steht. Zuganker folgen nach der Bemessung durch die Statik.' })
      }
      return out
    }
    if (s.vorlage === 'wand.installationsebene') {
      const zn = zoneObj(0, L, RAHMEN_UK, H, OSB_IN - 0.04, OSB_IN - 0.002, 'Installationsebene innen (Lattung, Leitungen)', 0xe08a2a)
      return [{ cam: 'innen', items: [zn], from: V(0, 0, -0.5), stagger: 0, zone: true, text: 'Installationsebene innen vor der OSB-Platte: Lattung, Leitungen und Dosen. Die OSB-Ebene bleibt dabei unverletzt (luftdicht).' + leer }]
    }
    if (s.vorlage === 'wand.daemmung' || s.vorlage === 'daemmung') {
      const gs = gefache()
      if (!gs.length) return null
      const vol = gs.reduce((v, g) => v + (g.x1 - g.x0) * (g.y1 - g.y0) * (Z1 - Z0), 0)
      const items = gs.map(fillObj)
      return [{ cam: 'daemmung', items, from: V(0, 0, 0), stagger: Math.min(0.7, 4 / items.length), slow: 1.3, xray: true,
        text: `${gs.length} Gefache durch die Platten ausblasen: rund ${vol.toLocaleString('de-DE', { maximumFractionDigits: 2 })} m³ Einblasdämmung, dicht bis in jede Ecke. Die Platten sind hier durchsichtig gezeigt. Die Dämmung selbst ist noch nicht im Revit-Modell, die Gefache sind aus der Ständerlage berechnet.` }]
    }
    if (s.vorlage === 'wand.daemmung_klemmfilz' || s.vorlage === 'wand.daemmung_hohlraum') {
      const gs = gefache()
      if (!gs.length) return null
      const filz = s.vorlage === 'wand.daemmung_klemmfilz'
      const items = gs.map((g) => fillObj(g, filz ? 'Mineralwolle-Klemmfilz (aus den Gefachen berechnet)' : 'Mineralwolle (aus den Gefachen berechnet)'))
      return [{ cam: 'daemmung', items, from: V(0, 0, -0.5), stagger: Math.min(0.7, 4 / items.length), slow: 1.1,
        text: filz
          ? `${gs.length} Gefache von innen mit Klemmfilz füllen, pro Feld ein Stück etwas breiter als das Feld, damit es klemmt. Die Dämmung ist noch nicht im Revit-Modell, die Gefache sind aus der Ständerlage berechnet.`
          : `${gs.length} Gefache von der offenen Seite mit Mineralwolle füllen, um die Leitungen herum. Noch nicht im Revit-Modell, aus der Ständerlage berechnet.` }]
    }
    if (s.vorlage === 'wand.leitungen') {
      const zn = zoneObj(0, L, RAHMEN_UK, H, Z0 + 0.01, Z1 - 0.01, 'Leitungen im Gefach (Elektro, dünne Rohre)', 0xe08a2a)
      return [{ cam: 'innen', items: [zn], from: V(0, 0, -0.5), stagger: 0, zone: true, text: 'Solange beide Seiten offen sind, werden Elektro und dünne Rohre im Gefach verlegt. Dicke Abwasserrohre gehören in die Vorwand.' + leer }]
    }
    if (s.vorlage === 'wand.gk_seite1') {
      const zn = zoneObj(0, L, RAHMEN_UK, H, Z1 + 0.0005, Z1 + 0.013, 'Gipskarton erste Seite', 0xf2f0ea)
      return [{ cam: 'aussen', items: [zn], from: V(0, 0, 0.7), stagger: 0, zone: true, text: 'Erste Seite mit Gipskarton schließen, die Montagediagonale auf der anderen Seite bleibt.' + leer }]
    }
    if (s.vorlage === 'wand.schliessen' || s.vorlage === 'beplankung_innen') {
      const zn = zoneObj(0, L, RAHMEN_UK, H, OSB_IN - 0.0565, OSB_IN - 0.044, 'Gipskarton innen', 0xf2f0ea)
      return [{ cam: 'innen', items: [zn], from: V(0, 0, -0.7), stagger: 0, zone: true, text: 'Gipskarton auf die Installationsebene schrauben, Fugen spachteln.' + leer }]
    }
    return null
  }

  /* Gewerke-Ablauf (steps.json v4): Rahmen wird nackt aufgerichtet → Montagediagonalen bis zur OSB */
  const NACKT = raiseIdx >= 0 && !teile.some((b) => vorher.has(b.schritt) && b.bauteilart === 'Beplankung')
  const BRACES = []
  let DIAGS = []
  /** OSB innen bei stehender Wand mit Diagonalen: erst die freien Platten, eine Diagonale erst abnehmen,
   *  wenn eine Platte sie stört – und nur, solange noch etwas anderes aussteift (Prüfung: bracingCheck). */
  function osbMitDiagonalen(grp) {
    const xr = (b) => { const bb = aabb(b); return [bb.min.x, bb.max.x] }
    const hits = (b, d) => { const [a0, a1] = xr(b); return !d.userData.removed && a0 < d.userData.x[1] && a1 > d.userData.x[0] }
    const sorted = [...grp].sort((a, b) => (DIAGS.some((d) => hits(a, d)) ? 1 : 0) - (DIAGS.some((d) => hits(b, d)) ? 1 : 0) || xr(a)[0] - xr(b)[0])
    const out = []
    let batch = []
    const flush = () => { if (batch.length) out.push(...phasesFor('PI', batch, false)); batch = [] }
    for (const b of sorted) {
      const stoert = DIAGS.filter((d) => hits(b, d))
      if (stoert.length) {
        flush()
        stoert.forEach((d) => { d.userData.removed = true })
        const ersteFrei = out.length > 0
        out.push({ cam: 'innen', items: [], remove: stoert, events: stoert.map(() => 'diagonale_ab'), after: 1.0,
          text: ersteFrei ? 'Die ersten OSB-Platten steifen jetzt aus: Montagediagonale im Endfeld abnehmen.' : 'Die andere Diagonale hält den Rahmen noch: diese Diagonale abnehmen und die Platte direkt verschrauben.' })
      }
      batch.push(b)
    }
    flush()
    return out
  }
  const befestigtIdx = schritte.findIndex((s) => s.vorlage === 'wand.befestigen')
  const STEPS = schritte.map((s, idx) => {
    const lage = raiseIdx < 0 ? 'stehend' : idx < raiseIdx ? 'liegend' : idx === raiseIdx ? 'aufrichten' : 'stehend'
    const list = teile.filter((b) => b.schritt === s.id && OBJ.has(b.id)).sort((a, b) => a.reihenfolge - b.reihenfolge)
    const phases = [], st_end = [] // st_end: Teilschritte am Ende des Schritts (Stützen ab)
    if (idx === 0 && lage === 'liegend') {
      phases.push({ cam: 'start', items: [], after: 1.6,
        text: EXTERN
          ? `Neben dieser Wand (orange markiert) ist kein Platz zum Liegen: Dort steht schon ${EXT_IM.join(', ')}. Sie wird deshalb ${EXT.length().toLocaleString('de-DE', { maximumFractionDigits: 2 })} m versetzt vormontiert, wo der Platz reicht, dort aufgerichtet und dann stehend eingesetzt.`
          : VORMONTAGE === 'gegenseite'
            ? `Die Wand wird liegend vormontiert, direkt neben ihrer späteren Stelle (orange markiert), und zwar auf der anderen Seite: Auf der üblichen Seite steht schon eine Wand.`
            : `Die Wand wird liegend vormontiert, direkt neben ihrer späteren Stelle (orange markiert). Von dort wird sie nur noch aufgekippt.` })
      if (SLEEPER_OBJS.length) {
        const draussen = EXTERN ? SLEEPER_OBJS.some((o) => !onSlab(o.position.x, o.position.z, 0)) : lieZ0 < SZ0 - 0.01 || lieZ1 > SZ1 + 0.01
        phases.push({ cam: 'liegend', items: SLEEPER_OBJS, from: V(0, 0.5, 0), stagger: 0.35, after: 1.2,
          text: `Zuerst ${SLEEPER_OBJS.length} Unterleghölzer (Kanthölzer, Hilfsmittel) quer auslegen, etwa alle ${(L / (SLEEPER_N - 1)).toLocaleString('de-DE', { maximumFractionDigits: 2 })} m. ` +
            (draussen ? 'Die Wand ragt beim Liegen über den Plattenrand: Die Hölzer tragen sie dort auf Plattenhöhe, damit sie eben liegt.'
              : EXTERN ? 'Auf ihnen wird die Wand zusammengebaut und aufgekippt.' : 'Sie heben die Wand so weit an, dass sie beim Aufkippen über die untere Schwelle schwenkt.') +
            ' Nach dem Aufrichten werden sie weggeräumt.' })
      }
    }
    for (let i = 0; i < list.length;) {
      let j = i + 1
      while (j < list.length && gruppe(list[j]) === gruppe(list[i])) j++
      const grp = list.slice(i, j)
      if (DIAGS.some((d) => !d.userData.removed) && grp[0].bauteilart === 'Beplankung' && grp.some((b) => /^OSB/.test(b.material || ''))) phases.push(...osbMitDiagonalen(grp))
      else phases.push(...phasesFor(gruppe(list[i]), grp, lage === 'liegend'))
      i = j
    }
    if (lage === 'aufrichten') {
      const warn = PRUEFUNG.filter((m) => m.stufe === 'fehler').map((m) => 'Achtung, Bauzustand nicht möglich: ' + m.text).join(' ')
      const ueber = PLATTEN.some((o) => { const bb = aabb(o.userData.teil); return bb.min.y < RAHMEN_UK - 0.005 && vorher.has(o.userData.teil.schritt) })
      const kante = SG > 0 ? 'Innenkante' : 'Außenkante'
      const kippen = vorabTeile.length
        ? `Wand über die ${kante} der unteren Schwelle aufrichten${ueber ? ': Der Plattenüberstand fasst dabei innen über die Schwelle' : ''}.` +
          ` ${SG > 0 ? 'Außen' : 'Innen'} an der Schwelle verhindern zwei angeschraubte Anschlagklötze, dass sie über die Kante hinauskippt.`
        : 'Wand aufrichten.'
      if (EXTERN) {
        // erst aufkippen (die Wand liegt dort, wo später die untere Schwelle hinkommt), dann Schwelle setzen, dann einrücken
        const vorab = phases.splice(0, phases.length)
        phases.push({ cam: 'aufrichten', items: [], raise: 5.5, after: 0.3,
          text: (warn ? warn + ' ' : '') + 'Die Wand an der freien Stelle direkt auf der Platte aufkippen und senkrecht halten.' })
        phases.push(...vorab)
        const weit = EXT.length(), m_ = weit.toLocaleString('de-DE', { maximumFractionDigits: 2 })
        phases.push({ cam: 'einsetzen', items: [], carry: Math.min(4.5, 1.5 + weit), after: 0.3,
          text: (EXT.z !== 0 ? `Die Wand stehend ${m_} m seitlich an ihre Stelle rücken` : `Die Wand stehend ${m_} m in Längsrichtung an ihre Stelle tragen`) +
            ' (mehrere Personen, oben und unten halten) und über die untere Schwelle stellen.' })
        phases.push({ cam: 'aufrichten', items: [], lower: 1.6, after: 0.6, text: 'Wand auf die untere Schwelle absetzen: lotrecht und bündig mit der Außenkante.' })
      } else {
        if (TILT_D > 0) phases.push({ cam: 'aufrichten', items: [], tilt: 1.6, after: 0.3,
          text: `Die Wand liegt direkt auf der Platte. Fußende anheben und auf die ${kante} der unteren Schwelle legen, der Kopf bleibt auf der Platte.` })
        phases.push({ cam: 'aufrichten', items: [], raise: 5.5, after: 0.3,
        text: (warn ? warn + ' ' : '') + (HUB > 0 ? `Wand aufrichten und dabei ${Math.round(HUB * 1000)} mm anheben, damit nichts aneinanderstößt.` : kippen) })
      }
      if (HUB > 0 && !EXTERN) phases.push({ cam: 'aufrichten', items: [], lower: 1.6, after: 0.6, text: 'Wand auf die untere Schwelle absetzen: lotrecht und bündig mit der Außenkante.' })
      const plan = HB.braces.get(modul)
      const braces = (plan ? plan.map((b) => braceObj(0, b)) : [braceObj(Math.min(0.6, L * 0.2)), braceObj(Math.max(L - 0.6, L * 0.8))]).filter(Boolean)
      BRACES.push(...braces)
      if (STUETZ_FEHLER.length || HB.fehler.has(modul)) {
        const m = { stufe: 'fehler', text: HB.fehler.get(modul) || 'Schrägstütze ohne Fußpunkt: Weder innen noch außen liegt die Bodenplatte unter dem Stützenfuß.' }
        PRUEFUNG.push(m); console.warn(`[BIY Prüfung ${modul}] ${m.stufe}: ${m.text}`)
      }
      const bs = braces.length && braces.every((b) => b.userData.side > 0) ? 1 : -1
      CAM.stuetzen = { p: V(L + 2.2 * K, 2.4, (bs > 0 ? Z1 : Z0) + bs * 4.6 * K), t: V(L / 2, 0.9, (bs > 0 ? Z1 : Z0) + bs * 1.0) }
      phases.push({ cam: 'stuetzen', items: braces, from: V(0, 0.4, 0.4 * bs), stagger: 0.6, events: braces.map(() => 'stuetzen_an'),
        text: `Mit ${braces.length === 1 ? 'einer Schrägstütze' : 'zwei Schrägstützen'} ${bs > 0 ? 'von außen' : 'von innen'} abstützen: oben mit einer Lasche an den Ständer geschraubt, unten auf einem Fußklotz, der mit zwei Betonschrauben auf der Bodenplatte sitzt. ` +
          (HB.partner.has(modul) ? `Sie bleiben, bis die Wand über Eck mit ${HB.partner.get(modul)} verschraubt ist.` : 'Sie bleiben, bis die Wand befestigt ist.') })
      if (NACKT) {
        DIAGS = diagonals()
        phases.push({ cam: 'innen', items: DIAGS, from: V(0, 0, -0.6), stagger: 0.5, events: DIAGS.map(() => 'diagonale_an'),
          text: `Rahmen rechtwinklig stellen (beide Diagonalen gleich lang) und innen ${DIAGS.length === 1 ? 'eine Latte' : 'zwei Latten gegenläufig in den Endfeldern'} schräg aufschrauben: Montagediagonale${DIAGS.length === 1 ? '' : 'n'}. Sie bleib${DIAGS.length === 1 ? 't' : 'en'}, bis die OSB drauf ist (Hilfsmittel, nicht im Revit-Modell).` })
      }
    }
    // Stützen ab, sobald die Wand über Eck verschraubt ist (bracing.js): im Schritt, in dem das passiert, am Ende;
    // passiert es in einem Schritt einer anderen Wand, zu Beginn des nächsten eigenen Schritts danach
    const ab = BRACES.length && !BRACES[0].userData.removed ? (HB.braces.get(modul) || [])[0] : null
    const fremd = s.lfd != null ? CTX_FADE.filter((c) => c.lfd === s.lfd) : []
    if (ab && s.lfd != null && ab.bis !== Infinity && s.lfd >= ab.bis) {
      BRACES.forEach((b) => { b.userData.removed = true })
      const mit = HB.partner.get(modul)
      const ph = { cam: 'stuetzen', items: [], remove: BRACES.slice(), events: BRACES.map(() => 'stuetzen_ab'), after: 1.2, ctxFade: true,
        nachBefestigt: idx === befestigtIdx,
        text: mit ? `${modul} ist über Eck mit ${mit} verschraubt und steht von selbst: Schrägstützen ab${fremd.length ? ` (auch die von ${[...new Set(fremd.map((c) => c.wand))].join(', ')})` : ''}. Die Montagediagonale bleibt.`
          : 'Die Wand ist befestigt: Schrägstützen ab. Die Montagediagonale bleibt.' }
      if (s.lfd === ab.bis) st_end.push(ph); else phases.unshift(ph)
    } else if (fremd.length) {
      st_end.push({ cam: 'fertig', items: [], after: 1.2, ctxFade: true,
        text: `${[...new Set(fremd.map((c) => c.wand))].join(', ')} ist jetzt über Eck verschraubt: deren Schrägstützen kommen ab.` })
    } else if (ab && idx === befestigtIdx && ab.bis !== Infinity && HB.partner.has(modul)) {
      st_end.push({ cam: 'fertig', items: [], after: 1.5, text: `Die Schrägstützen bleiben stehen, bis ${HB.partner.get(modul)} steht und über Eck angeschraubt ist.` })
    }
    if (!list.length && lage !== 'aufrichten') phases.push(...(emptyPhases(s) || [{ cam: lage === 'liegend' ? 'liegend' : 'fertig', text: s.titel + '.' + leer, items: [], after: 2.5 }]))
    // Innenwand: Montagediagonalen vor der zweiten Gipskartonseite ab (keine OSB, Decke und Außenwände steifen aus)
    const rest = DIAGS.filter((d) => !d.userData.removed)
    if (rest.length && s.vorlage === 'wand.schliessen') {
      rest.forEach((d) => { d.userData.removed = true })
      // 'gehalten': Wand oben an der Decke und seitlich an den Wänden befestigt, Haus über Decke + OSB der Außenwände ausgesteift
      phases.unshift({ cam: 'innen', items: [], remove: rest, events: ['gehalten', ...rest.map(() => 'diagonale_ab')], after: 1.2,
        text: 'Vor dem Schließen die Montagediagonalen abnehmen: Decke und Außenwände steifen das Haus jetzt aus.' })
    }
    phases.push(...st_end)
    if (idx === schritte.length - 1) phases.push({ cam: 'fertig', text: `Fertig: Wand ${modul} steht.`, items: [], after: 3 })
    return { nr: s.nr, title: s.titel, lage, phases, lfd: s.lfd }
  })
  // freie Stelle: Kameras bis zum Einsetzen mitverschieben; Kamera fürs Tragen zeigt Start und Ziel
  if (EXTERN && EXT.lengthSq() > 0) {
    let vorher = true
    for (const st of STEPS) for (const ph of st.phases) {
      if (ph.carry) vorher = false
      if (!vorher || ph.cam === 'start' || !CAM[ph.cam] || ph.items.some((o) => o.parent === base)) continue
      const key = ph.cam + '@frei'
      if (!CAM[key]) CAM[key] = { p: CAM[ph.cam].p.clone().add(EXT), t: CAM[ph.cam].t.clone().add(EXT) }
      ph.cam = key
    }
    const t = V(L / 2 + EXT.x / 2, 1.2, (Z0 + Z1) / 2 + EXT.z / 2), d = 4 * K + EXT.length() * 0.8
    CAM.einsetzen = { p: EXT.x !== 0 ? t.clone().add(V(0.6 * d, 5.5, -0.5 * d)) : t.clone().add(V(L / 2 + 0.5 * d, 5.5, -0.6 * d)), t } // schräg von oben: über die stehenden Wände hinweg
  }
  if (!CAM.einsetzen) CAM.einsetzen = CAM.aufrichten

  /* Aussteifung im Bauzustand prüfen (plausi.bracingCheck): aus den Teilschritten der Animation */
  {
    const ev = []
    if (raiseIdx >= 0 && !NACKT) ev.push({ type: 'platte' }) // v3: OSB liegend vor dem Aufrichten
    STEPS.forEach((st, idx) => {
      for (const ph of st.phases) {
        if (ph.raise) ev.push({ type: 'aufrichten' })
        if (ph.nachBefestigt) ev.push({ type: 'befestigt' })
        ;(ph.events || []).forEach((type) => ev.push({ type, text: ph.text }))
        if (st.lage !== 'liegend' && ph.items.some((o) => o.userData.teil && /^OSB/.test(o.userData.teil.material || ''))) ev.push({ type: 'platte' })
      }
      if (idx === befestigtIdx) ev.push({ type: 'befestigt' })
      ev.push({ type: 'schritt_ende', text: `Schritt ${st.nr} – ${st.title}` })
    })
    bracingCheck(ev).forEach((m) => {
      if (PRUEFUNG.some((x) => x.text === m.text)) return
      PRUEFUNG.push(m); console.warn(`[BIY Prüfung ${modul}] ${m.stufe}: ${m.text}`)
    })
  }

  /* ── Zeitleiste ── */
  const tracks = [], phases = []
  let tcur = 0, prevCam = 'start', raiseAt = null, raiseDur = 0, lowerAt = null, lowerDur = 0, carryAt = null, carryDur = 0, tiltAt = null, tiltDur = 0
  const xrays = []
  for (const st of STEPS) {
    st.t0 = tcur
    for (const ph of st.phases) {
      ph.step = st; ph.t0 = tcur; ph.camFrom = prevCam; prevCam = ph.cam
      const lead = ph.camFrom !== ph.cam ? CAMDUR + 0.3 : 0.5
      let end = tcur + lead
      if (ph.raise) { raiseAt = tcur + lead; raiseDur = ph.raise; end = raiseAt + ph.raise }
      if (ph.lower) { lowerAt = tcur + lead; lowerDur = ph.lower; end = lowerAt + ph.lower }
      if (ph.carry) { carryAt = tcur + lead; carryDur = ph.carry; end = carryAt + ph.carry }
      if (ph.tilt) { tiltAt = tcur + lead; tiltDur = ph.tilt; end = tiltAt + ph.tilt }
      const k = ph.slow || (ph.quick ? 0.45 : 1)
      ph.items.forEach((obj, i) => {
        const fade = T.fade * k, hold = T.hold * k, move = T.move * k * (ph.screw ? 0.9 : 1)
        const s = tcur + lead + i * ph.stagger
        const from = ph.screw ? V(0, -1, 0).applyQuaternion(obj.userData.base).multiplyScalar(-ph.dist) : ph.from.clone()
        const tr = { obj, s, fade, hold, move, end: s + fade + hold + move, from, home: obj.position.clone(), screw: !!ph.screw, grow: !!obj.userData.grow, zone: !!obj.userData.zone, phase: ph }
        tracks.push(tr); end = Math.max(end, tr.end)
      })
      if (ph.remove) ph.remove.forEach((obj) => { obj.userData.goneAt = tcur + lead })
      if (ph.ctxFade && st.lfd != null) CTX_FADE.filter((c) => c.lfd === st.lfd).forEach((c) => { c.at = tcur + lead })
      ph.t1 = end + (ph.after != null ? ph.after : 1.1)
      if (ph.xray) xrays.push([tcur + lead * 0.5, ph.t1])
      tcur = ph.t1; phases.push(ph)
    }
    st.t1 = tcur
  }
  const TOTAL = tcur
  if (raiseAt != null) SLEEPER_OBJS.forEach((o) => { o.userData.goneAt = raiseAt + raiseDur + 0.3 })

  /* ── Zustand ── */
  const state = { t: 0, playing: false, speed: 1, free: false, selected: null, range: [0, TOTAL] }
  const spinQ = new THREE.Quaternion(), yAxis = V(0, 1, 0)
  const glowCol = new THREE.Color(0xc4832a), black = new THREE.Color(0)
  const tmpV = V(0, 0, 0)

  // `transparent` ist Teil des Shaders (OPAQUE): beim Umschalten neu übersetzen lassen
  function setTransparent(m, on) { if (m.transparent !== on) { m.transparent = on; m.needsUpdate = true } }

  function setLook(obj, op, glow) {
    obj.visible = op > 0.002
    obj.traverse((o) => {
      if (!o.isMesh) return
      o.material.opacity = op; o.material.depthWrite = op > 0.98; setTransparent(o.material, op < 0.999)
      if (!o.material.emissive) return
      o.material.emissive.copy(glow > 0 ? glowCol : black); o.material.emissiveIntensity = 0.45 * glow
      if (state.selected === obj) { o.material.emissive.setHex(0x8a4d10); o.material.emissiveIntensity = 0.6 }
    })
  }

  function currentPhase() {
    let ph = phases[0]
    // am Ende des Abschnitts den letzten Teilschritt zeigen, nicht schon den ersten des nächsten Schritts
    const t = state.range ? Math.min(state.t, state.range[1] - 1e-4) : state.t
    for (const p of phases) if (t >= p.t0) ph = p
    return ph
  }

  /* Schild über den Bauteilen, die gerade kommen (Bildschirmkoordinaten 0…1) */
  function tagInfo() {
    const t = state.t, act = tracks.filter((tr) => t >= tr.s && t <= tr.end + 0.6)
    if (!act.length) return null
    const c = V(0, 0, 0); act.forEach((tr) => c.add(tr.obj.getWorldPosition(tmpV))); c.divideScalar(act.length)
    c.project(camera)
    if (c.z > 1) return null
    const d = act[0].obj.userData.data, n = act[0].phase.items.length
    return { x: (c.x + 1) / 2, y: (1 - c.y) / 2, letter: d.letter, name: d.name, count: n }
  }

  function emit() {
    if (!hooks.onFrame) return
    const ph = currentPhase()
    hooks.onFrame({
      t: state.t, playing: state.playing, free: state.free,
      phase: { text: ph.text, step: ph.step.nr, stepTitle: ph.step.title, lage: ph.step.lage, index: phases.indexOf(ph) },
      tag: tagInfo(),
      selected: state.selected ? state.selected.userData.data : null,
    })
  }

  function apply() {
    const t = state.t
    for (const tr of tracks) {
      const kf = (t - tr.s) / tr.fade, km = (t - tr.s - tr.fade - tr.hold) / tr.move
      const op = t < tr.s ? 0 : ease(kf), f = 1 - easeIO(km)
      tr.obj.position.copy(tr.home).addScaledVector(tr.from, f)
      if (tr.grow) tr.obj.scale.y = t < tr.s + tr.fade ? 0.02 : Math.max(0.02, 1 - f)
      if (tr.screw) { spinQ.setFromAxisAngle(yAxis, f * Math.PI * 10); tr.obj.quaternion.copy(tr.obj.userData.base).multiply(spinQ) }
      const glow = t < tr.s ? 0 : t < tr.end ? 1 : clamp(1 - (t - tr.end) / 1.2)
      // markierte Bereiche sind keine Bauteile: nach ihrem Teilschritt wieder ausblenden
      const zf = tr.zone ? 0.7 * clamp(1 - (t - tr.phase.t1) / 0.8) : 1
      // Hilfsmittel (Stützen, Diagonale) werden in ihrem Teilschritt wieder abgenommen
      const gone = tr.obj.userData.goneAt != null ? clamp(1 - (t - tr.obj.userData.goneAt) / 0.9) : 1
      setLook(tr.obj, op * zf * gone, tr.zone ? 0 : glow)
    }
    // Röntgenblick: Platten durchsichtig, solange die Gefache gefüllt werden
    let xr = 0
    for (const [a0, a1] of xrays) xr = Math.max(xr, Math.min(clamp((t - a0) / 0.8), clamp((a1 - t) / 0.8)))
    if (xr > 0) PLATTEN.forEach((o) => o.visible && o.traverse((m) => {
      if (!m.isMesh) return
      m.material.opacity *= 1 - 0.8 * xr; setTransparent(m.material, true); m.material.depthWrite = false
    }))
    for (const c of CTX_FADE) if (c.at != null) c.objs.forEach((o) => { if (o.userData.ctxOn) o.visible = t < c.at })
    const kT = tiltAt == null ? 0 : easeIO((t - tiltAt) / tiltDur) // Fußende auf die Schwellenkante
    const lieRot = LIE + (LIE_T - LIE) * kT
    wall.rotation.x = raiseAt == null ? 0 : t < raiseAt ? lieRot : (tiltAt == null ? LIE : LIE_T) * (1 - easeIO((t - raiseAt) / raiseDur))
    // freie Stelle: bis zum Einsetzen um EXT verschoben, dann stehend an die Stelle getragen
    const ex = carryAt == null ? 0 : 1 - easeIO((t - carryAt) / carryDur)
    wall.position.x = EXT.x * ex; wall.position.z = PIVOT + EXT.z * ex
    // Anheben zu Beginn des Aufrichtens, Absetzen im eigenen Teilschritt
    // liegend und beim Kippen auf PY_UP (Drehpunkt auf dem Auflager), dann auf YB absetzen
    const carryY = carryAt == null ? LIE_Y : LIE_Y + (LOW_FROM - LIE_Y) * easeIO((t - carryAt) / carryDur)
    wall.position.y = raiseAt == null ? YB
      : t < raiseAt ? LIE_Y + (PY_UP - LIE_Y) * kT
        : EXTERN ? (lowerAt != null && t >= lowerAt ? LOW_FROM + (YB - LOW_FROM) * easeIO((t - lowerAt) / lowerDur) : carryY)
          : t < raiseAt + raiseDur ? PY_UP
            : lowerAt == null ? YB : PY_UP + (YB - PY_UP) * easeIO((t - lowerAt) / lowerDur)
    const ph = currentPhase()
    if (!state.free) {
      const a = CAM[ph.camFrom], b = CAM[ph.cam], k = ease((t - ph.t0) / CAMDUR)
      camera.position.copy(a.p).lerp(b.p, k); controls.target.copy(a.t).lerp(b.t, k); camera.lookAt(controls.target)
    }
    emit()
  }

  /* ── Eingaben ── */
  controls.addEventListener('start', () => { state.free = true; if (hooks.onUserCamera) hooks.onUserCamera(); emit() })

  const ray = new THREE.Raycaster(), ptr = new THREE.Vector2()
  let down = null
  const onDown = (e) => { down = [e.clientX, e.clientY] }
  const onUp = (e) => {
    if (!down || Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 6) { down = null; return }
    down = null
    const r = renderer.domElement.getBoundingClientRect()
    ptr.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1); ray.setFromCamera(ptr, camera)
    const hit = ray.intersectObjects(pickables.filter((m) => m.userData.owner.visible && m.material.opacity > 0.5), false)[0]
    state.selected = hit ? hit.object.userData.owner : null
    apply()
  }
  renderer.domElement.addEventListener('pointerdown', onDown)
  renderer.domElement.addEventListener('pointerup', onUp)

  function resize() {
    const w = container.clientWidth, h = container.clientHeight
    if (!w || !h) return
    renderer.setSize(w, h, false); camera.aspect = w / h
    if (look) look.setSize(w, h)
    // Hochformat (Handy): Blickfeld weiten, damit seitlich genauso viel zu sehen ist wie im Querformat
    const minAspect = 1.35, base = THREE.MathUtils.degToRad(40)
    camera.fov = camera.aspect >= minAspect ? 40
      : Math.min(78, THREE.MathUtils.radToDeg(2 * Math.atan(Math.tan(base / 2) * minAspect / camera.aspect)))
    camera.updateProjectionMatrix()
  }
  const ro = new ResizeObserver(resize); ro.observe(container)

  let raf = 0, last = performance.now(), alive = true
  function loop(now) {
    if (!alive) return
    const dt = Math.min(0.05, (now - last) / 1000); last = now
    if (state.playing) {
      state.t = Math.min(state.range[1], state.t + dt * state.speed)
      if (state.t >= state.range[1]) state.playing = false
      apply()
    } else if (state.free) emit()
    if (state.free) controls.update()
    if (look) look.render(); else renderer.render(scene, camera)
    raf = requestAnimationFrame(loop)
  }
  if (look) look.upgrade(scene)
  showContext(schritte.length && schritte[0].lfd != null ? schritte[0].lfd : null)
  resize(); apply()
  raf = requestAnimationFrame(loop)

  /* ── Steuerung von außen ── */
  return {
    TOTAL,
    /** Bildqualität des realistischen Looks ('hoch' | 'normal') oder null (alter Look) */
    quality: QUALITY,
    /** Ergebnis der Plausibilitätsprüfung der Bauzustände: [{ stufe, text }] */
    pruefung: PRUEFUNG,
    /** Liegeplatz zum Vormontieren: 'innen' | 'gegenseite' | 'extern' */
    vormontage: VORMONTAGE,
    steps: STEPS.map((s) => ({ nr: s.nr, title: s.title, t0: s.t0, t1: s.t1 })),
    phases: phases.map((p) => ({ t0: p.t0, t1: p.t1, step: p.step.nr, text: p.text })),
    /** Abschnitt für die angegebenen Anleitungsschritte (z. B. [3, 4]); springt an den Anfang. */
    setRange(stepNrs) {
      const sel = STEPS.filter((s) => stepNrs.includes(s.nr))
      state.range = sel.length ? [Math.min(...sel.map((s) => s.t0)), Math.max(...sel.map((s) => s.t1))] : [0, TOTAL]
      const lf = schritte.filter((s) => stepNrs.includes(s.nr) && s.lfd != null).map((s) => s.lfd)
      showContext(lf.length ? Math.min(...lf) : null)
      state.t = state.range[0]; state.free = false; state.selected = null; apply()
      return state.range
    },
    get range() { return state.range },
    play() {
      if (state.t >= state.range[1] - 0.01) { state.t = state.range[0]; state.free = false }
      state.playing = true; last = performance.now(); emit()
    },
    pause() { state.playing = false; emit() },
    seek(t) { state.t = Math.max(state.range[0], Math.min(state.range[1], t)); state.free = false; apply() },
    setSpeed(s) { state.speed = s },
    follow() { state.free = false; apply() },
    dispose() {
      alive = false; cancelAnimationFrame(raf); ro.disconnect(); controls.dispose()
      renderer.domElement.removeEventListener('pointerdown', onDown)
      renderer.domElement.removeEventListener('pointerup', onUp)
      scene.traverse((o) => {
        if (o.geometry) o.geometry.dispose()
        if (o.material) (Array.isArray(o.material) ? o.material : [o.material]).forEach((m) => m.dispose())
      })
      disposables.forEach((t) => t.dispose())
      if (look) look.dispose()
      renderer.dispose(); renderer.forceContextLoss()
      renderer.domElement.remove()
    },
  }
}
