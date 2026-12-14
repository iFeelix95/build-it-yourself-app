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
import { rasterOf, wallGeometry } from '../data/biyExport'
import { catalog, formatMaterial } from '../data/catalog'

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
  const s0 = geo.start, DIR = geo.dir, OUT = geo.out
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
  const wVec = (v) => V(dot(v, DIR), v[2], dot(v, OUT))
  const wPt = (p) => { const d = [p[0] - s0[0], p[1] - s0[1], p[2] - s0[2]]; return wVec(d).multiplyScalar(0.001) }

  const L = geo.laenge / 1000, H = geo.hoehe / 1000
  const K = Math.max(1, L / 2.5) // Kamera-Maßstab für lange Wände

  const teile = exp.bauteile.filter((b) => b.modul === modul && b.lage)
  const schritte = exp.schritte.filter((s) => s.modul === modul).sort((a, b) => a.nr - b.nr)
  const raster = rasterOf(exp, modul)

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
  const vorher = new Set(raiseIdx >= 0 ? schritte.slice(0, raiseIdx).map((s) => s.id) : [])
  const liegendInnen = teile.some((b) => vorher.has(b.schritt) && b.bauteilart === 'Beplankung' && aabb(b).max.z <= Z0 + 0.001)
  const SG = liegendInnen ? -1 : 1 // +1: außen oben (Drehpunkt innen), -1: innen oben (Drehpunkt außen)
  const PIVOT = SG > 0 ? Z0 : Z1
  const LIE = SG > 0 ? -Math.PI / 2 : Math.PI / 2
  const ZC = PIVOT - SG * H / 2 // Mitte der liegenden Wand (Welt-z)

  /* ── Kamerapositionen (Welt) ── */
  const CAM = {
    start:      { p: V(L / 2 + 3.4 * K, 4.6 * K, ZC + SG * 4.3 * K), t: V(L / 2, 0, ZC) },
    liegend:    { p: V(L + 1.7 * K, 3.1 * K, ZC + SG * 2.6 * K),   t: V(L / 2, 0.05, ZC) },
    schwelle:   { p: V(L / 2 + 1.2, 1.25, ZC + SG * 2.43),        t: V(L / 2, 0.08, ZC + SG * 0.88) },
    raehm:      { p: V(L / 2 + 1.2, 1.25, ZC - SG * 2.57),        t: V(L / 2, 0.08, ZC - SG * 0.92) },
    platten:    { p: V(L + 1.4 * K, 3.6 * K, ZC + SG * 2.0 * K),   t: V(L / 2, 0.1, ZC) },
    schrauben:  { p: V(L / 2 + 1.3, 2.7 * K, ZC + SG * 1.9 * K),   t: V(L / 2, 0.15, ZC) },
    aufrichten: { p: V(L + 4.3 * K, 1.6, ZC / 1.2),                t: V(L / 2, 0.95, ZC / 1.2) },
    boden:      { p: V(L / 2 + 0.9, 1.5, Z0 - 1.8),                t: V(L / 2, 0.1, 0) },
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

  scene.add(new THREE.HemisphereLight(0xdfe8f0, 0x5a5236, 2.4))
  const sun = new THREE.DirectionalLight(0xfff1dc, 4.2)
  sun.position.set(L / 2 + 5, 10, 6); sun.target.position.set(L / 2, 0, -1); sun.castShadow = true
  sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -6 * K, right: 6 * K, top: 6 * K, bottom: -6 * K }); sun.shadow.bias = -0.0004
  scene.add(sun, sun.target)
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(400, 400), new THREE.MeshStandardMaterial({ map: tex.grass, roughness: 1 }))
  ground.rotation.x = -Math.PI / 2; ground.position.y = -0.25; ground.receiveShadow = true; scene.add(ground)
  // Bodenplatte: Außenkante bündig mit der Wand, nach innen so tief, dass die liegende Wand Platz hat
  const slabZ0 = Math.min(Z1 - (H + 1.1), PIVOT - SG * (H + 0.4)), slabZ1 = Math.max(Z1, PIVOT - SG * (H + 0.4))
  const slab = new THREE.Mesh(new THREE.BoxGeometry(L + 1.4, 0.25, slabZ1 - slabZ0), new THREE.MeshStandardMaterial({ map: tex.conc, roughness: 0.9 }))
  slab.position.set(L / 2, -0.125, (slabZ0 + slabZ1) / 2); slab.receiveShadow = true; scene.add(slab)

  /* Wandgruppe: Drehpunkt = Unterkante der Seite, die beim Vormontieren unten liegt. */
  const wall = new THREE.Group(); wall.position.set(0, 0, PIVOT); scene.add(wall)
  const toLocal = (p) => V(p.x, p.y, p.z - PIVOT)
  const pickables = []
  const mat = (map, opts) => new THREE.MeshStandardMaterial(Object.assign({ map, roughness: 0.75, transparent: true, opacity: 1 }, opts || {}))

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
      obj = boxes(cells.map(shrink), mat(map, hfu ? { roughness: 0.95, color: 0x8a6a48 } : { roughness: 0.85 }), infoOf(b))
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
        SB: { cam: 'boden', text: `${n} Schrauben ${L_} mittig durch die Schwelle in den Boden.` },
        ZS: { cam: 'anker', text: `Mit ${n} kurzen Schrauben ${L_} am Ständer befestigen.` },
        ZB: { cam: 'anker', text: `${n === 1 ? 'Eine lange Schraube' : n + ' lange Schrauben'} ${L_} schräg durch die Verankerung in den Boden.` },
      }[key] || { cam: liegend ? 'liegend' : 'fertig', text: `${n} × ${list[0].rolle_name || 'Verbindungsmittel'} ${L_} setzen.` }
      return [{ ...base, ...T_ }]
    }
    if (list[0].bauteilart === 'Beplankung') { // jede Platte ein eigener Teilschritt
      const innen = OBJ.get(list[0].id) && aabb(list[0]).max.z <= Z0 + 0.001
      const cam = liegend ? 'platten' : innen ? 'innen' : 'aussen'
      const from = V(0, 0, liegend ? up * 0.9 : innen ? -0.9 : 0.9)
      const verb = liegend ? 'auflegen' : 'ansetzen'
      return list.map((b, i) => ({
        cam, from, items: [OBJ.get(b.id)], stagger: 0, slow: 1.4,
        text: i === 0
          ? `Erste ${plattenName(b)} ${chips([b])} ${verb}, bündig mit der Unterkante der Schwelle.`
          : `Nächste ${plattenName(b)} ${chips([b])} daneben: Der Stoß liegt mittig auf einem Ständer.`,
      }))
    }
    if (list[0].bauteilart === 'Zugverankerung') {
      return [{ cam: 'anker', items, from: V(0.35 * aSide, 0, 0), stagger: 0, text: `Zugverankerung ${L_} seitlich am Endständer ansetzen.` }]
    }
    if (list[0].bauteilart === 'Dämmung') {
      return [{ cam: 'daemmung', items, from: V(0, 0, -0.9), stagger: 1.2, text: `${n} Dämmplatten ${L_} passgenau zwischen die Ständer setzen: bündig, ohne Fugen.` }]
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
    return [{ cam: liegend ? 'liegend' : key === 'BP' ? 'aufrichten' : 'boden', items, from, stagger, ...T_ }]
  }

  const STEPS = schritte.map((s, idx) => {
    const lage = raiseIdx < 0 ? 'stehend' : idx < raiseIdx ? 'liegend' : idx === raiseIdx ? 'aufrichten' : 'stehend'
    const list = teile.filter((b) => b.schritt === s.id && OBJ.has(b.id)).sort((a, b) => a.reihenfolge - b.reihenfolge)
    const phases = []
    if (idx === 0 && lage === 'liegend') phases.push({ cam: 'start', text: 'Die Wand wird liegend auf der Bodenplatte vormontiert.', items: [], after: 1.6 })
    if (lage === 'aufrichten') phases.push({ cam: 'aufrichten', text: 'Wand über die Schwelle aufrichten, lotrecht und bündig zur Außenkante der Bodenplatte stellen.', raise: 5.5, items: [], after: 1.2 })
    for (let i = 0; i < list.length;) {
      let j = i + 1
      while (j < list.length && gruppe(list[j]) === gruppe(list[i])) j++
      phases.push(...phasesFor(gruppe(list[i]), list.slice(i, j), lage === 'liegend'))
      i = j
    }
    if (!phases.length) phases.push({ cam: lage === 'liegend' ? 'liegend' : 'fertig', text: s.titel, items: [], after: 2.5 })
    if (idx === schritte.length - 1) phases.push({ cam: 'fertig', text: `Fertig: Wand ${modul} steht.`, items: [], after: 3 })
    return { nr: s.nr, title: s.titel, lage, phases }
  })

  /* ── Zeitleiste ── */
  const tracks = [], phases = []
  let tcur = 0, prevCam = 'start', raiseAt = null, raiseDur = 0
  for (const st of STEPS) {
    st.t0 = tcur
    for (const ph of st.phases) {
      ph.step = st; ph.t0 = tcur; ph.camFrom = prevCam; prevCam = ph.cam
      const lead = ph.camFrom !== ph.cam ? CAMDUR + 0.3 : 0.5
      let end = tcur + lead
      if (ph.raise) { raiseAt = tcur + lead; raiseDur = ph.raise; end = raiseAt + ph.raise }
      const k = ph.slow || (ph.quick ? 0.45 : 1)
      ph.items.forEach((obj, i) => {
        const fade = T.fade * k, hold = T.hold * k, move = T.move * k * (ph.screw ? 0.9 : 1)
        const s = tcur + lead + i * ph.stagger
        const from = ph.screw ? V(0, -1, 0).applyQuaternion(obj.userData.base).multiplyScalar(-ph.dist) : ph.from.clone()
        const tr = { obj, s, fade, hold, move, end: s + fade + hold + move, from, home: obj.position.clone(), screw: !!ph.screw, phase: ph }
        tracks.push(tr); end = Math.max(end, tr.end)
      })
      ph.t1 = end + (ph.after != null ? ph.after : 1.1)
      tcur = ph.t1; phases.push(ph)
    }
    st.t1 = tcur
  }
  const TOTAL = tcur

  /* ── Zustand ── */
  const state = { t: 0, playing: false, speed: 1, free: false, selected: null, range: [0, TOTAL] }
  const spinQ = new THREE.Quaternion(), yAxis = V(0, 1, 0)
  const glowCol = new THREE.Color(0xc4832a), black = new THREE.Color(0)
  const tmpV = V(0, 0, 0)

  function setLook(obj, op, glow) {
    obj.visible = op > 0.002
    obj.traverse((o) => {
      if (!o.isMesh) return
      o.material.opacity = op; o.material.depthWrite = op > 0.98; o.material.transparent = op < 0.999
      o.material.emissive.copy(glow > 0 ? glowCol : black); o.material.emissiveIntensity = 0.45 * glow
      if (state.selected === obj) { o.material.emissive.setHex(0x8a4d10); o.material.emissiveIntensity = 0.6 }
    })
  }

  function currentPhase() {
    let ph = phases[0]
    for (const p of phases) if (state.t >= p.t0) ph = p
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
      if (tr.screw) { spinQ.setFromAxisAngle(yAxis, f * Math.PI * 10); tr.obj.quaternion.copy(tr.obj.userData.base).multiply(spinQ) }
      const glow = t < tr.s ? 0 : t < tr.end ? 1 : clamp(1 - (t - tr.end) / 1.2)
      setLook(tr.obj, op, glow)
    }
    wall.rotation.x = raiseAt == null ? 0 : LIE * (1 - easeIO((t - raiseAt) / raiseDur))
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
    renderer.render(scene, camera)
    raf = requestAnimationFrame(loop)
  }
  resize(); apply()
  raf = requestAnimationFrame(loop)

  /* ── Steuerung von außen ── */
  return {
    TOTAL,
    steps: STEPS.map((s) => ({ nr: s.nr, title: s.title, t0: s.t0, t1: s.t1 })),
    phases: phases.map((p) => ({ t0: p.t0, t1: p.t1, step: p.step.nr, text: p.text })),
    /** Abschnitt für die angegebenen Anleitungsschritte (z. B. [3, 4]); springt an den Anfang. */
    setRange(stepNrs) {
      const sel = STEPS.filter((s) => stepNrs.includes(s.nr))
      state.range = sel.length ? [Math.min(...sel.map((s) => s.t0)), Math.max(...sel.map((s) => s.t1))] : [0, TOTAL]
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
      renderer.dispose(); renderer.forceContextLoss()
      renderer.domElement.remove()
    },
  }
}
