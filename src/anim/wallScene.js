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
  const SG = liegendInnen ? -1 : 1 // +1: außen oben (Drehpunkt innen), -1: innen oben (Drehpunkt außen)
  const PIVOT = SG > 0 ? Z0 : Z1
  const LIE = SG > 0 ? -Math.PI / 2 : Math.PI / 2
  // Bauteile des Aufricht-Schritts (untere Schwelle) liegen vorher fest auf der Platte; YB = Unterkante des tragenden Rahmens
  const raiseStepId = raiseIdx >= 0 ? schritte[raiseIdx].id : null
  const rahmenY = teile.filter((b) => HOLZ.has(b.bauteilart) && b.schritt !== raiseStepId).map((b) => aabb(b).min.y)
  const RAHMEN_UK = rahmenY.length ? Math.min(...rahmenY) : 0
  const YB = raiseIdx >= 0 ? RAHMEN_UK : 0 // Drehpunkt = Außen-/Innenkante Unterseite Rahmen (liegt auf dem Auflager)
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

  scene.add(new THREE.HemisphereLight(0xdfe8f0, 0x5a5236, 2.4))
  const sun = new THREE.DirectionalLight(0xfff1dc, 4.2)
  sun.position.set(L / 2 + 5, 10, 6); sun.target.position.set(L / 2, 0, -1); sun.castShadow = true
  sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -6 * K, right: 6 * K, top: 6 * K, bottom: -6 * K }); sun.shadow.bias = -0.0004
  scene.add(sun, sun.target)
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(400, 400), new THREE.MeshStandardMaterial({ map: tex.grass, roughness: 1 }))
  ground.rotation.x = -Math.PI / 2; ground.position.y = -0.25; ground.receiveShadow = true; scene.add(ground)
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
  const slabMat = new THREE.MeshStandardMaterial({ map: tex.conc, roughness: 0.9 })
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
  {
    const d = SLAB.size * 1.05
    CAM.start = { p: V(SLAB.c.x + 0.3 * d, 0.95 * d, Math.max(SLAB.c.z, Z1) + 0.8 * d), t: SLAB.c.clone() }
    sun.position.set(SLAB.c.x + 5, 12, SLAB.c.z + 7); sun.target.position.copy(SLAB.c)
    const r = SLAB.size * 0.75 + 3
    Object.assign(sun.shadow.camera, { left: -r, right: r, top: r, bottom: -r, far: 60 }); sun.shadow.camera.updateProjectionMatrix()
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
    const slabTop = BP && BP.oberkante != null ? (BP.oberkante - s0[2]) / 1000 : 0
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
  const SLEEPER_MATS = []
  const SLEEPERS = raiseIdxPre >= 0 && (lieZ0 < SZ0 - 0.01 || lieZ1 > SZ1 + 0.01 || PY_UP > 0.005)
  if (SLEEPERS) {
    const sleeperMat = new THREE.MeshStandardMaterial({ map: tex.woodH, roughness: 0.9, color: 0x9c8a74, transparent: true })
    SLEEPER_MATS.push(sleeperMat)
    const n = Math.max(2, Math.ceil(L / 1.25) + 1)
    for (let i = 0; i < n; i++) {
      const x = (L * i) / (n - 1)
      const m = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.25 + PY_UP, lieZ1 - lieZ0 + 0.3), sleeperMat)
      m.position.set(Math.min(L - 0.05, Math.max(0.05, x)), (PY_UP - 0.25) / 2, (lieZ0 + lieZ1) / 2); m.castShadow = m.receiveShadow = true; scene.add(m)
    }
  }

  /* Wandgruppe: Drehpunkt = Unterkante der Seite, die beim Vormontieren unten liegt. */
  const wall = new THREE.Group(); wall.position.set(0, YB, PIVOT); scene.add(wall)
  // Bauteile, die schon vor dem Aufrichten fest auf der Platte liegen (untere Schwelle): eigene, feste Gruppe
  const base = new THREE.Group(); base.position.set(0, 0, PIVOT); scene.add(base)
  const toLocal = (p) => V(p.x, p.y - YB, p.z - PIVOT) // in der Wandgruppe
  const toBase = (p) => V(p.x, p.y, p.z - PIVOT) // in der festen Gruppe
  const pickables = [slab]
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
  // Bauteile des Aufricht-Schritts werden vorher gesetzt (Entscheidung 7: untere Schwelle zuerst) → fest, nicht mitdrehen
  const vorabTeile = teile.filter((b) => b.schritt === raiseStepId && OBJ.has(b.id))
  vorabTeile.forEach((b) => base.add(OBJ.get(b.id)))
  // Beim Aufrichten so weit anheben, dass das Element über die vorab gesetzten Teile schwenkt, dann absetzen
  vorabTeile.forEach((b) => { OBJ.get(b.id).position.y += YB })
  const PLATTEN = teile.filter((b) => b.bauteilart === 'Beplankung' && OBJ.has(b.id)).map((b) => OBJ.get(b.id))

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
  const fillMat = new THREE.MeshStandardMaterial({ color: 0xcfd3c4, roughness: 1, transparent: true, opacity: 1 })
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
  function zoneObj(x0, x1, y0, y1, z0, z1, label, color) {
    const grp = new THREE.Group(), m = zoneMat.clone()
    if (color) m.color.setHex(color)
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0), m)
    mesh.userData.owner = grp; pickables.push(mesh); grp.add(mesh)
    grp.position.copy(toLocal(V((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2)))
    grp.userData.data = { id: 'Bereich', letter: '·', name: label, material: 'noch keine Bauteile im Revit-Modell', size: '' }
    grp.userData.zone = true; wall.add(grp); return grp
  }
  /* Abstützung (Hilfsmittel, nicht im Modell): zwei Schrägstützen von innen */
  const braceMat = new THREE.MeshStandardMaterial({ map: tex.woodH, color: 0xb9a27f, roughness: 0.9, transparent: true, opacity: 1 })
  function braceObj(x) {
    const grp = new THREE.Group(), top = V(x, H * 0.7, OSB_IN - 0.04), foot = V(x, 0, OSB_IN - H * 0.75)
    const len = top.distanceTo(foot)
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(0.045, len, 0.07), braceMat)
    mesh.castShadow = true; mesh.userData.owner = grp; grp.add(mesh)
    const c = top.clone().add(foot).multiplyScalar(0.5)
    grp.position.copy(toBase(c)); mesh.quaternion.setFromUnitVectors(V(0, 1, 0), top.clone().sub(foot).normalize())
    grp.userData.data = { id: 'Stütze', letter: '·', name: 'Schrägstütze (Hilfsmittel)', material: 'nicht im Revit-Modell', size: `${Math.round(len * 1000)} mm` }
    pickables.push(mesh); base.add(grp); return grp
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

  /* Schritte ohne Bauteile im Modell: sichtbarer Arbeitsbereich bzw. berechnete Füllung statt erfundener Teile */
  const OSB_IN = Math.min(Z0, ...teile.filter((b) => b.bauteilart === 'Beplankung').map((b) => aabb(b).min.z))
  const leer = ' Dafür gibt es im Revit-Modell noch keine Bauteile, darum ist hier nur der Arbeitsbereich markiert.'
  function emptyPhases(s) {
    const z = (lo, hi) => [Math.min(lo, hi), Math.max(lo, hi)]
    if (s.vorlage === 'wand.befestigen') {
      const fuss = zoneObj(0, L, 0, Math.max(RAHMEN_UK, 0.08) + 0.1, OSB_IN - 0.05, Z1 + 0.05, 'Anschluss Wandfuß: Wand mit unterer Schwelle verbinden')
      const enden = [zoneObj(-0.04, 0.1, 0, H, ...z(OSB_IN - 0.03, Z1 + 0.03), 'Elementstoß / Zugverankerung'), zoneObj(L - 0.1, L + 0.04, 0, H, ...z(OSB_IN - 0.03, Z1 + 0.03), 'Elementstoß / Zugverankerung')]
      return [
        { cam: 'fuss', items: [fuss], from: V(0, 0, 0), stagger: 0, zone: true, text: 'Wandfuß mit der unteren Schwelle verschrauben.' + leer },
        { cam: 'stoss', items: enden, from: V(0, 0, 0), stagger: 0.4, zone: true, text: 'Elementstöße zu den Nachbarwänden verschrauben, Zugverankerung an den Wandenden setzen.' + leer },
      ]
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
    const phases = []
    if (idx === 0 && lage === 'liegend') phases.push({ cam: 'start', items: [], after: 1.8,
      text: SLEEPERS ? 'Die Wand wird liegend neben der Bodenplatte auf Unterleghölzern vormontiert, direkt an ihrer späteren Stelle (orange markiert).' : 'Die Wand wird liegend auf der Bodenplatte vormontiert, direkt an ihrer späteren Stelle (orange markiert).' })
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
          (SG > 0 ? ' Außen an der Schwelle verhindern zwei angeschraubte Anschlagklötze, dass sie über die Kante hinauskippt.' : '')
        : 'Wand aufrichten.'
      phases.push({ cam: 'aufrichten', items: [], raise: 5.5, after: 0.3,
        text: (warn ? warn + ' ' : '') + (HUB > 0 ? `Wand aufrichten und dabei ${Math.round(HUB * 1000)} mm anheben, damit nichts aneinanderstößt.` : kippen) })
      if (HUB > 0) phases.push({ cam: 'aufrichten', items: [], lower: 1.6, after: 0.6, text: 'Wand auf die untere Schwelle absetzen: lotrecht und bündig mit der Außenkante.' })
      const braces = [braceObj(Math.min(0.6, L * 0.2)), braceObj(Math.max(L - 0.6, L * 0.8))]
      BRACES.push(...braces)
      phases.push({ cam: 'stuetzen', items: braces, from: V(0, 0.4, -0.4), stagger: 0.6, events: ['stuetzen_an', 'stuetzen_an'],
        text: NACKT ? 'Mit zwei Schrägstützen von innen abstützen. Sie bleiben, bis die Querwände stehen und das Kopfband liegt.' : 'Mit zwei Schrägstützen von innen abstützen, bis die Wand befestigt ist.' })
      if (NACKT) {
        DIAGS = diagonals()
        phases.push({ cam: 'innen', items: DIAGS, from: V(0, 0, -0.6), stagger: 0.5, events: DIAGS.map(() => 'diagonale_an'),
          text: `Rahmen rechtwinklig stellen (beide Diagonalen gleich lang) und innen ${DIAGS.length === 1 ? 'eine Latte' : 'zwei Latten gegenläufig in den Endfeldern'} schräg aufschrauben: Montagediagonale${DIAGS.length === 1 ? '' : 'n'}. Sie bleib${DIAGS.length === 1 ? 't' : 'en'}, bis die OSB drauf ist (Hilfsmittel, nicht im Revit-Modell).` })
      }
    }
    // Stützen ab: erst wenn alle Wände stehen (erster Schritt nach dem Befestigen, im Gewerke-Ablauf nach dem Kopfband)
    if (NACKT && BRACES.length && befestigtIdx >= 0 && idx === befestigtIdx + 1) {
      phases.unshift({ cam: 'stuetzen', items: [], remove: BRACES.slice(), events: ['stuetzen_ab', 'stuetzen_ab'], after: 1.2,
        text: 'Alle Wände stehen, das Kopfband liegt: Die Schrägstützen kommen ab. Die Montagediagonale bleibt.' })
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
    if (idx === schritte.length - 1) phases.push({ cam: 'fertig', text: `Fertig: Wand ${modul} steht.`, items: [], after: 3 })
    return { nr: s.nr, title: s.titel, lage, phases }
  })

  /* Aussteifung im Bauzustand prüfen (plausi.bracingCheck): aus den Teilschritten der Animation */
  {
    const ev = []
    if (raiseIdx >= 0 && !NACKT) ev.push({ type: 'platte' }) // v3: OSB liegend vor dem Aufrichten
    STEPS.forEach((st, idx) => {
      for (const ph of st.phases) {
        if (ph.raise) ev.push({ type: 'aufrichten' })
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
  let tcur = 0, prevCam = 'start', raiseAt = null, raiseDur = 0, lowerAt = null, lowerDur = 0
  const xrays = []
  for (const st of STEPS) {
    st.t0 = tcur
    for (const ph of st.phases) {
      ph.step = st; ph.t0 = tcur; ph.camFrom = prevCam; prevCam = ph.cam
      const lead = ph.camFrom !== ph.cam ? CAMDUR + 0.3 : 0.5
      let end = tcur + lead
      if (ph.raise) { raiseAt = tcur + lead; raiseDur = ph.raise; end = raiseAt + ph.raise }
      if (ph.lower) { lowerAt = tcur + lead; lowerDur = ph.lower; end = lowerAt + ph.lower }
      const k = ph.slow || (ph.quick ? 0.45 : 1)
      ph.items.forEach((obj, i) => {
        const fade = T.fade * k, hold = T.hold * k, move = T.move * k * (ph.screw ? 0.9 : 1)
        const s = tcur + lead + i * ph.stagger
        const from = ph.screw ? V(0, -1, 0).applyQuaternion(obj.userData.base).multiplyScalar(-ph.dist) : ph.from.clone()
        const tr = { obj, s, fade, hold, move, end: s + fade + hold + move, from, home: obj.position.clone(), screw: !!ph.screw, grow: !!obj.userData.grow, zone: !!obj.userData.zone, phase: ph }
        tracks.push(tr); end = Math.max(end, tr.end)
      })
      if (ph.remove) ph.remove.forEach((obj) => { obj.userData.goneAt = tcur + lead })
      ph.t1 = end + (ph.after != null ? ph.after : 1.1)
      if (ph.xray) xrays.push([tcur + lead * 0.5, ph.t1])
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
    if (raiseAt != null) { const so = clamp(1 - (t - raiseAt - raiseDur) / 1.2); SLEEPER_MATS.forEach((m) => { m.opacity = so; m.depthWrite = so > 0.98 }) }
    wall.rotation.x = raiseAt == null ? 0 : LIE * (1 - easeIO((t - raiseAt) / raiseDur))
    // Anheben zu Beginn des Aufrichtens, Absetzen im eigenen Teilschritt
    // liegend und beim Kippen auf PY_UP (Drehpunkt auf dem Auflager), dann auf YB absetzen
    wall.position.y = raiseAt == null ? YB
      : lowerAt == null ? (t < raiseAt + raiseDur ? PY_UP : YB)
        : PY_UP + (YB - PY_UP) * easeIO((t - lowerAt) / lowerDur)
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
    /** Ergebnis der Plausibilitätsprüfung der Bauzustände: [{ stufe, text }] */
    pruefung: PRUEFUNG,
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
