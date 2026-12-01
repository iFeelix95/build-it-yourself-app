/**
 * Bauablauf Wand W4 als 3D-Animation (Three.js, ohne React).
 *
 * Geometrie und Drehbuch folgen der Bauanleitung W4 (Vorschlag_Anleitung_v1):
 * liegend vormontieren → außen beplanken → aufrichten → befestigen/verankern → dämmen → innen beplanken.
 * Die Zeitleiste umfasst alle sechs Schritte; die Anleitungsseite spielt jeweils nur den Abschnitt
 * des aktuellen Schritts ab (setRange). Alles davor steht dann bereits fertig da.
 *
 * Später: Geometrie und Drehbuch aus dem BIY-Export (Revit) statt von Hand.
 */
import * as THREE from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'

const V = (x, y, z) => new THREE.Vector3(x, y, z)

/* ── Maße W4 in m. Wandkoordinaten: x entlang der Wand, y Höhe, z Tiefe (außen = +z) ── */
const L = 2.5, H = 2.5, PL = 0.08, Z0 = -0.08, Z1 = 0.08, OSB = 0.015
const STUDS = [0.04, 0.625, 1.25, 1.875, 2.46] // Achsen 58,5 / 62,5 / 62,5 / 58,5 cm
const FIELDS = []
for (let i = 0; i < STUDS.length - 1; i++) FIELDS.push([STUDS[i] + 0.04, STUDS[i + 1] - 0.04])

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

/* ── Kamerapositionen (Welt) ── */
const CAM = {
  start:      { p: V(L / 2 + 3.4, 4.6, 3.0),  t: V(L / 2, 0, -1.3) },
  liegend:    { p: V(L + 1.7, 3.1, 1.3),      t: V(L / 2, 0.05, -1.35) },
  schwelle:   { p: V(L / 2 + 1.2, 1.25, 1.1), t: V(L / 2, 0.08, -0.45) },
  raehm:      { p: V(L / 2 + 1.2, 1.25, -3.9), t: V(L / 2, 0.08, -2.25) },
  platten:    { p: V(L + 1.4, 3.6, 0.7),      t: V(L / 2, 0.1, -1.35) },
  schrauben:  { p: V(L / 2 + 1.3, 2.7, 0.6),  t: V(L / 2, 0.15, -1.3) },
  aufrichten: { p: V(L + 4.3, 1.6, -1.1),     t: V(L / 2, 0.95, -1.1) },
  boden:      { p: V(L / 2 + 0.9, 1.5, -1.9), t: V(L / 2, 0.1, 0) },
  anker:      { p: V(L + 0.95, 0.85, -0.95),  t: V(L + 0.02, 0.22, -0.04) },
  daemmung:   { p: V(L / 2 + 1.5, 1.7, -3.7), t: V(L / 2, 1.2, 0) },
  innen:      { p: V(L / 2 - 1.3, 1.7, -4.1), t: V(L / 2, 1.25, 0) },
  innenSchr:  { p: V(L / 2 + 1.7, 1.6, -3.9), t: V(L / 2, 1.2, 0) },
  fertig:     { p: V(L + 2.7, 2.1, 3.7),      t: V(L / 2, 1.2, -0.2) },
}

const T = { fade: 0.6, hold: 0.45, move: 1.1 }
const CAMDUR = 1.8
const clamp = (x) => (x < 0 ? 0 : x > 1 ? 1 : x)
const ease = (x) => { x = clamp(x); return x * x * (3 - 2 * x) }
const easeIO = (x) => { x = clamp(x); return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2 }

/**
 * @param {HTMLElement} container  Element, in das die Leinwand gelegt wird (muss eine Größe haben)
 * @param {{ onFrame?: (info) => void, onUserCamera?: () => void }} hooks
 */
export function createW4Scene(container, hooks = {}) {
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
  controls.maxPolarAngle = Math.PI * 0.495; controls.minDistance = 0.4; controls.maxDistance = 30

  scene.add(new THREE.HemisphereLight(0xdfe8f0, 0x5a5236, 2.4))
  const sun = new THREE.DirectionalLight(0xfff1dc, 4.2)
  sun.position.set(L / 2 + 5, 10, 6); sun.target.position.set(L / 2, 0, -1); sun.castShadow = true
  sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -6, right: 6, top: 6, bottom: -6 }); sun.shadow.bias = -0.0004
  scene.add(sun, sun.target)
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(400, 400), new THREE.MeshStandardMaterial({ map: tex.grass, roughness: 1 }))
  ground.rotation.x = -Math.PI / 2; ground.position.y = -0.25; ground.receiveShadow = true; scene.add(ground)
  const slab = new THREE.Mesh(new THREE.BoxGeometry(L + 1.4, 0.25, 3.6), new THREE.MeshStandardMaterial({ map: tex.conc, roughness: 0.9 }))
  slab.position.set(L / 2, -0.125, Z1 - 1.8); slab.receiveShadow = true; scene.add(slab)

  /* Wandgruppe: Drehpunkt = innere Unterkante der Schwelle. Liegend = um x gekippt, Außenseite oben. */
  const wall = new THREE.Group(); wall.position.set(0, 0, Z0); scene.add(wall)
  const toLocal = (p) => V(p.x, p.y, p.z - Z0)
  const pickables = []
  const mat = (map, opts) => new THREE.MeshStandardMaterial(Object.assign({ map, roughness: 0.75, transparent: true, opacity: 1 }, opts || {}))

  function box(x0, x1, y0, y1, z0, z1, m, data) {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0), m)
    mesh.castShadow = mesh.receiveShadow = true
    const g = new THREE.Group(); g.add(mesh); g.position.copy(toLocal(V((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2)))
    g.userData.data = data; mesh.userData.owner = g; pickables.push(mesh); wall.add(g); return g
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

  /* ── Bauteile ── */
  const P = {}
  const D_PLATE = { letter: 'C', name: 'Schwelle/Rähm', material: 'KVH C24 80 × 160', size: '2500 mm' }
  P.BP = box(0, L, 0, PL, Z0, Z1, mat(tex.woodH), { id: 'W4-SW01', ...D_PLATE })
  P.TP = box(0, L, H - PL, H, Z0, Z1, mat(tex.woodH), { id: 'W4-RA01', ...D_PLATE })
  P.ST = STUDS.map((c, i) => box(c - 0.04, c + 0.04, PL, H - PL, Z0, Z1, mat(tex.woodV),
    { id: 'W4-ST0' + (i + 1), letter: 'B', name: 'Ständer', material: 'KVH C24 80 × 160', size: '2340 mm' }))
  const dScrewA = (id) => ({ id, letter: 'A', name: 'Schraube', material: 'Vollgewinde 8 × 160', size: '160 mm' })
  P.SU = STUDS.map((c, i) => { const s = screw(0.16, 0.008, 0.016, V(0, 1, 0), dScrewA('W4-SU0' + (i + 1))); s.position.copy(toLocal(V(c, 0, 0))); return s })
  P.SO = STUDS.map((c, i) => { const s = screw(0.16, 0.008, 0.016, V(0, -1, 0), dScrewA('W4-SO0' + (i + 1))); s.position.copy(toLocal(V(c, H, 0))); return s })

  function osbPanel(x0, x1, side, id) {
    const z = side > 0 ? [Z1, Z1 + OSB] : [Z0 - OSB, Z0]
    const map = tex.osb.clone(); map.needsUpdate = true; map.offset.set((x0 * 0.37) % 1, (x0 * 0.61) % 1); disposables.push(map)
    return box(x0 + 0.0015, x1 - 0.0015, 0, H, z[0], z[1], mat(map, { roughness: 0.85 }),
      { id, letter: 'D', name: 'OSB-Platte', material: 'OSB/3 15 mm', size: '1250 × 2500 mm' })
  }
  P.PA = [osbPanel(0, 1.25, 1, 'W4-PA01'), osbPanel(1.25, 2.5, 1, 'W4-PA02')]
  P.PI = [osbPanel(0, 1.25, -1, 'W4-PI01'), osbPanel(1.25, 2.5, -1, 'W4-PI02')]

  function panelScrews(panelIdx, side, prefix) { // 15 je Platte: 3 Spalten (Ständer) × 5 Reihen
    const cols = panelIdx === 0 ? [0.04, 0.625, 1.23] : [1.27, 1.875, 2.46]
    const rows = [0.04, 0.625, 1.25, 1.875, H - 0.04], list = []
    const zHead = side > 0 ? Z1 + OSB : Z0 - OSB, dir = V(0, 0, -side)
    rows.forEach((y) => cols.forEach((x) => {
      const s = screw(0.04, 0.0035, 0.014, dir, { id: prefix + String(list.length + 1).padStart(2, '0'), letter: 'E', name: 'Schraube', material: 'Holzschraube 3,5 × 40', size: '40 mm' })
      s.position.copy(toLocal(V(x, y, zHead))); list.push(s)
    }))
    return list
  }
  P.EA = [panelScrews(0, 1, 'W4-EA'), panelScrews(1, 1, 'W4-EB')]
  P.EI = [panelScrews(0, -1, 'W4-EC'), panelScrews(1, -1, 'W4-ED')]
  P.SB = FIELDS.map((f, i) => { const s = screw(0.16, 0.008, 0.016, V(0, -1, 0), dScrewA('W4-SB0' + (i + 1))); s.position.copy(toLocal(V((f[0] + f[1]) / 2, PL, 0))); return s })

  const ancMat = new THREE.MeshStandardMaterial({ transparent: true, opacity: 1, color: 0xb7bdc2, metalness: 0.7, roughness: 0.4 })
  P.F = (() => { // Winkel seitlich am rechten Endständer + Fuß auf der Bodenplatte
    const g = new THREE.Group()
    const strap = new THREE.Mesh(new THREE.BoxGeometry(0.004, 0.42, 0.06), ancMat); strap.position.set(0.002, 0.21, 0)
    const foot = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.004, 0.06), ancMat); foot.position.set(0.045, 0.002, 0)
    g.add(strap, foot); g.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.userData.owner = g; pickables.push(o) } })
    g.position.copy(toLocal(V(L, 0, -0.035)))
    g.userData.data = { id: 'W4-ZA01', letter: 'F', name: 'Zugverankerung', material: 'Stahlwinkel verzinkt', size: '420 mm' }
    wall.add(g); return g
  })()
  P.FS = [0.08, 0.13, 0.18, 0.23, 0.28, 0.33, 0.37, 0.41].map((y, i) => {
    const s = screw(0.04, 0.0035, 0.012, V(-1, 0, 0), { id: 'W4-ZS0' + (i + 1), letter: 'E', name: 'Schraube', material: 'Holzschraube 3,5 × 40', size: '40 mm' })
    s.position.copy(toLocal(V(L + 0.004, y, -0.035))); return s
  })
  P.FA = (() => { const s = screw(0.16, 0.008, 0.016, V(-0.55, -1, 0), dScrewA('W4-SZ01')); s.position.copy(toLocal(V(L + 0.07, 0.004, -0.035))); return [s] })()
  P.G = FIELDS.map((f, i) => box(f[0] + 0.002, f[1] - 0.002, PL + 0.002, H - PL - 0.002, Z0 + 0.002, Z1 - 0.002, mat(tex.wool, { roughness: 1, color: 0xd9d9d2 }),
    { id: 'W4-DA0' + (i + 1), letter: 'G', name: 'Dämmplatte', material: 'Mineralwolle 160 mm', size: Math.round((f[1] - f[0]) * 1000) + ' × 2340 mm' }))

  /* ── Drehbuch: Schritte und Teilschritte ── */
  const off = (x, y, z) => V(x, y, z)
  const STEPS = [
    { nr: 1, title: 'Ständerwand vormontieren', lage: 'liegend', phases: [
      { cam: 'start', text: 'Die Wand wird liegend auf der Bodenplatte vormontiert.', items: [], after: 1.6 },
      { cam: 'liegend', text: 'Schwelle und Rähm (C) lose auslegen.', items: [P.BP, P.TP], from: off(0, 0, 0.7), stagger: 1.3 },
      { cam: 'liegend', text: 'Fünf Ständer (B) dazwischen legen: Achsmaß 62,5 cm, am Rand 58,5 cm.', items: P.ST, from: off(0, 0, 0.7), stagger: 1.0 },
      { cam: 'schwelle', text: 'Je eine Schraube (A) mittig durch die Schwelle in jeden Ständer.', items: P.SU, screw: true, dist: 0.32, stagger: 0.75 },
      { cam: 'raehm', text: 'Ebenso durch den Rähm: je eine Schraube (A) pro Ständer.', items: P.SO, screw: true, dist: 0.32, stagger: 0.75 },
    ] },
    { nr: 2, title: 'OSB-Beplankung montieren', lage: 'liegend', phases: [
      { cam: 'platten', text: 'Erste OSB-Platte (D) auflegen, bündig mit der Unterkante der Schwelle.', items: [P.PA[0]], from: off(0, 0, 0.9), stagger: 0, slow: 1.4 },
      { cam: 'platten', text: 'Zweite Platte (D) daneben: Der Stoß liegt mittig auf dem mittleren Ständer.', items: [P.PA[1]], from: off(0, 0, 0.9), stagger: 0, slow: 1.4 },
      { cam: 'schrauben', text: 'Je Platte 15 Schrauben (E): 3 in die Schwelle, 3 in den Rähm, 3 pro Ständer.', items: P.EA[0].concat(P.EA[1]), screw: true, dist: 0.12, stagger: 0.16, quick: true },
    ] },
    { nr: 3, title: 'Wand aufrichten', lage: 'aufrichten', phases: [
      { cam: 'aufrichten', text: 'Wand über die Schwelle aufrichten, lotrecht und bündig zur Außenkante der Bodenplatte stellen.', raise: 5.5, items: [], after: 1.2 },
    ] },
    { nr: 4, title: 'Befestigen und Zugverankerung', lage: 'stehend', phases: [
      { cam: 'boden', text: 'Pro Wandfeld eine Schraube (A) mittig durch die Schwelle in den Boden.', items: P.SB, screw: true, dist: 0.35, stagger: 0.8 },
      { cam: 'anker', text: 'Zugverankerung (F) seitlich am rechten Endständer ansetzen.', items: [P.F], from: off(0.35, 0, 0), stagger: 0 },
      { cam: 'anker', text: 'Mit acht kurzen Schrauben (E) am Ständer befestigen.', items: P.FS, screw: true, dist: 0.1, stagger: 0.35, quick: true },
      { cam: 'anker', text: 'Eine lange Schraube (A) schräg durch die Verankerung in den Boden.', items: P.FA, screw: true, dist: 0.3, stagger: 0 },
    ] },
    { nr: 5, title: 'Dämmung einlegen', lage: 'stehend', phases: [
      { cam: 'daemmung', text: 'Dämmplatten (G) passgenau zwischen die Ständer setzen: bündig, ohne Fugen.', items: P.G, from: off(0, 0, -0.9), stagger: 1.5 },
    ] },
    { nr: 6, title: 'Rückseite beplanken', lage: 'stehend', phases: [
      { cam: 'innen', text: 'Erste OSB-Platte (D) innen ansetzen.', items: [P.PI[0]], from: off(0, 0, -0.9), stagger: 0, slow: 1.4 },
      { cam: 'innen', text: 'Zweite Platte (D) daneben, Stoß wieder mittig auf dem Ständer.', items: [P.PI[1]], from: off(0, 0, -0.9), stagger: 0, slow: 1.4 },
      { cam: 'innenSchr', text: 'Je Platte 15 Schrauben (E), wie auf der Außenseite.', items: P.EI[0].concat(P.EI[1]), screw: true, dist: 0.12, stagger: 0.16, quick: true },
      { cam: 'fertig', text: 'Fertig: Wand W4 steht, gedämmt und beidseitig beplankt.', items: [], after: 3 },
    ] },
  ]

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
    wall.rotation.x = raiseAt == null ? 0 : (-Math.PI / 2) * (1 - easeIO((t - raiseAt) / raiseDur))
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
