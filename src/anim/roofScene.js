/**
 * Decke und Dach als 3D-Animation (Three.js, ohne React), gebaut aus dem Revit-Export (biy-export/1, hsb-export ≥ 1.4).
 *
 * Geometrie: Revit ist die Wahrheit (docs/animation-regeln.md).
 * - Dachteile mit `profil` (DirectShapes aus „Decke und Dach anlegen“): Zuschnittprofil (Kerve, Firstschnitt, schräge
 *   Latten) entlang der Achse extrudiert, genau wie in Revit.
 * - alle anderen Bauteile (Deckenbalken, Wände als Kontext) aus `lage` als Quader.
 * - Bodenplatte aus `decken[]`.
 * Drehbuch: alle Schritte des Bauabschnitts „dach“ in Bau-Reihenfolge (`lfd`). Je Schritt ein Teilschritt je Rolle,
 * Bauteile in `reihenfolge`. Schritte ohne Bauteile zeigen einen markierten Bereich mit „noch nicht im Revit-Modell“.
 * Die Bildunterschrift nennt die Standfläche aus `schritte[].montage` (2 Personen, Felix 20.12.2026).
 */
import * as THREE from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { catalog, formatMaterial } from '../data/catalog'

const MM = 0.001
const clamp = (x) => (x < 0 ? 0 : x > 1 ? 1 : x)
const ease = (x) => { x = clamp(x); return x * x * (3 - 2 * x) }

/** Revit (x, y, z) mm → Three (x, z, −y) m */
const R = (p) => new THREE.Vector3(p[0] * MM, p[2] * MM, -p[1] * MM)
const Rdir = (v) => new THREE.Vector3(v[0], v[2], -v[1])

const FARBE = {
  Balken: '#c08a52', Sparren: '#c49155', Kehlbalken: '#be8b50', Sprosse: '#c79659', 'Schwelle/Rähm': '#c49155',
  Ständer: '#c49155', 'Sturz/Riegel': '#c49155', Lasche: '#b98d5e', Brett: '#d0a46c', Schalung: '#d8ae78',
  Lattung: '#b4824a', Bahn: '#4f6b80', Beplankung: '#c6955a', Holzfaser: '#7d5f42',
}
const farbe = (b) => (b.material || '').startsWith('HFU') ? FARBE.Holzfaser : FARBE[b.bauteilart] || '#b08a60'

/** Schritte des Bauabschnitts „dach“ in Bau-Reihenfolge */
export function roofSteps(exp) {
  const ids = (exp.ablauf || []).filter((p) => p.id === 'dach' || p.id === 'huelle').flatMap((p) => p.schritte) // M3: Hülle
  if (!ids.length) return []
  const byId = new Map(exp.schritte.map((s) => [s.id, s]))
  return ids.map((id) => byId.get(id)).filter(Boolean)
}

/* ── Geometrie ── */
function profileGeometry(b) {
  const p = b.profil
  const shape = new THREE.Shape(p.punkte.map(([y, z]) => new THREE.Vector2(y, z)))
  const depth = Math.max(1, p.bis - p.von)
  const g = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false, curveSegments: 1 })
  // lokal (sx = y, sy = z, sz = x − von) → Three (x, z, −y) in m
  const m = new THREE.Matrix4().set(
    0, 0, MM, p.von * MM,
    0, MM, 0, 0,
    -MM, 0, 0, 0,
    0, 0, 0, 1,
  )
  g.applyMatrix4(m)
  g.computeVertexNormals()
  return g
}

/**
 * Verbindungsmittel und Metallteile (R17): Bauteil mit `teile` = Einzelteile aus Revit (Welt-mm).
 * zyl [x0,y0,z0,x1,y1,z1,d] (Schraube/Nagel, Spitze bei p1), quader [o(3),ex(3),ey(3),ez(3),lx,ly,lz] (Winkel, Band, Klammer).
 * Schrauben und Nägel bekommen einen Kopf, damit man Einschraubpunkt und Richtung erkennt.
 */
const UP = new THREE.Vector3(0, 1, 0)
function partsGeometry(b) {
  const gs = []
  for (const z of b.teile.zyl || []) {
    const a = R(z.slice(0, 3)), e = R(z.slice(3, 6))
    const len = a.distanceTo(e)
    if (len < 1e-4) continue
    const r = Math.max(0.0025, (z[6] || 4) * MM * 0.5)
    const dir = e.clone().sub(a).normalize()
    const q = new THREE.Quaternion().setFromUnitVectors(UP, dir)
    const shaft = new THREE.CylinderGeometry(r, r * 0.6, len, 6).translate(0, len / 2, 0)
    const head = new THREE.CylinderGeometry(r * 2.1, r * 2.1, Math.max(0.003, r), 8).translate(0, 0, 0)
    for (const g of [shaft, head]) {
      g.applyQuaternion(q); g.translate(a.x, a.y, a.z)
      gs.push(g.index ? g.toNonIndexed() : g)
    }
  }
  for (const k of b.teile.quader || []) {
    const o = R(k.slice(0, 3))
    const ex = Rdir(k.slice(3, 6)).multiplyScalar(Math.max(k[12], 1) * MM)
    const ey = Rdir(k.slice(6, 9)).multiplyScalar(Math.max(k[13], 1) * MM)
    const ez = Rdir(k.slice(9, 12)).multiplyScalar(Math.max(k[14], 1.5) * MM)
    const g = new THREE.BoxGeometry(1, 1, 1).translate(0.5, 0.5, 0.5)
    g.applyMatrix4(new THREE.Matrix4().makeBasis(ex, ey, ez).setPosition(o))
    gs.push(g.toNonIndexed())
  }
  if (!gs.length) return null
  for (const g of gs) { g.deleteAttribute('uv') }
  const m = mergeGeometries(gs, false)
  m.computeVertexNormals()
  return m
}

const unitBox = new THREE.BoxGeometry(1, 1, 1).translate(0.5, 0.5, 0.5)
function boxMatrix(b) {
  const { ursprung, x, y, z } = b.lage
  const ax = Rdir(x).multiplyScalar(b.laenge * MM), ay = Rdir(y).multiplyScalar(b.b * MM), az = Rdir(z).multiplyScalar(b.h * MM)
  const o = R(ursprung)
  return new THREE.Matrix4().makeBasis(ax, ay, az).setPosition(o)
}

function slab(exp) {
  const d = (exp.decken || []).filter((x) => x.art === 'bodenplatte' && x.kontur && x.kontur.length >= 3)
  return d.map((pl) => {
    const shape = new THREE.Shape(pl.kontur.map(([x, y]) => new THREE.Vector2(x * MM, y * MM)))
    const h = (pl.dicke || 300) * MM
    const g = new THREE.ExtrudeGeometry(shape, { depth: h, bevelEnabled: false })
    g.rotateX(-Math.PI / 2) // Shape (x, y) → Three (x, −z); Extrusion nach +y
    g.translate(0, (pl.oberkante || 0) * MM - h, 0)
    return new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: '#a3aaae', roughness: 0.95 }))
  })
}

/**
 * @param {HTMLElement} container
 * @param {{ onFrame?: Function, onUserCamera?: Function }} hooks
 * @param {{ exp: object }} source
 */
export function createRoofScene(container, hooks = {}, source) {
  const exp = source.exp
  const steps = roofSteps(exp)
  const W = container.clientWidth || 640, H = container.clientHeight || 400

  const renderer = new THREE.WebGLRenderer({ antialias: true })
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2))
  renderer.setSize(W, H)
  renderer.outputColorSpace = THREE.SRGBColorSpace
  container.appendChild(renderer.domElement)
  const scene = new THREE.Scene()
  scene.background = new THREE.Color('#c4cdd3')
  const camera = new THREE.PerspectiveCamera(40, W / H, 0.1, 400)
  scene.add(new THREE.HemisphereLight('#e9eef2', '#6b5a48', 1.1))
  const sun = new THREE.DirectionalLight('#fff4e3', 1.6)
  sun.position.set(-12, 22, 14)
  scene.add(sun)
  const controls = new OrbitControls(camera, renderer.domElement)
  controls.enableDamping = true
  controls.maxPolarAngle = Math.PI * 0.49

  // Boden + Bodenplatte
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(400, 400), new THREE.MeshStandardMaterial({ color: '#647a48', roughness: 1 }))
  ground.rotation.x = -Math.PI / 2
  ground.position.y = -0.31
  scene.add(ground)
  for (const m of slab(exp)) scene.add(m)

  // Wände als fertiger Kontext (ohne Schrauben)
  const mats = new Map()
  const matFor = (c) => { if (!mats.has(c)) mats.set(c, new THREE.MeshStandardMaterial({ color: c, roughness: 0.85 })); return mats.get(c) }
  for (const b of exp.bauteile) {
    if (!/^W\d+$/.test(b.modul) || !b.lage || b.bauteilart === 'Verbindungsmittel' || b.bauteilart === 'Zugverankerung') continue
    const m = new THREE.Mesh(unitBox, matFor(farbe(b)))
    m.matrixAutoUpdate = false
    m.matrix.copy(boxMatrix(b))
    scene.add(m)
  }

  // Dachteile + Drehbuch
  const all = new THREE.Box3()
  const tracks = []
  const phases = []
  const STEPS = []
  let t = 0
  const T_TEIL = 0.55, T_MIN = 1.6, T_MAX = 6, T_LEER = 2.6
  for (const s of steps) {
    const teile = exp.bauteile.filter((b) => b.schritt === s.id && (b.profil || b.lage || b.teile)).sort((a, b) => a.reihenfolge - b.reihenfolge)
    const st = { id: s.id, nr: s.nr, title: s.titel, t0: t, lfd: s.lfd, box: new THREE.Box3(), lage: s.montage && s.montage.stand ? `Stand: ${s.montage.stand}` : s.id }
    if (!teile.length) {
      phases.push({ t0: t, t1: t + T_LEER, step: st, text: `${s.titel} – noch nicht im Revit-Modell`, leer: true })
      t += T_LEER
    } else {
      // Teilschritte: gleiche Rolle hintereinander
      const gruppen = []
      for (const b of teile) {
        const g = gruppen[gruppen.length - 1]
        if (g && g.rolle === b.rolle) g.teile.push(b)
        else gruppen.push({ rolle: b.rolle, teile: [b] })
      }
      // Wechseln sich die Rollen ab (z. B. Sparrenpaar = Sparren + Lasche + Zange), höchstens 10 Teilschritte
      // Einheiten beginnen, wenn die erste Rolle wiederkommt (z. B. je Sparrenpaar: Sparren, Laschen, Zange)
      const einheiten = []
      for (const g of gruppen) {
        if (!einheiten.length || g.rolle === gruppen[0].rolle) einheiten.push([])
        einheiten[einheiten.length - 1].push(...g.teile)
      }
      const k = Math.ceil(einheiten.length / 10)
      const teil = []
      for (let i = 0; i < einheiten.length; i += k) teil.push(einheiten.slice(i, i + k).flat())
      for (const list of teil) {
        const n = list.length
        const dur = Math.min(T_MAX, Math.max(T_MIN, n * 0.12 + T_TEIL))
        const cnt = new Map()
        for (const b of list) { const key = `${b.rolle_name || b.name} (${b.buchstabe})`; cnt.set(key, (cnt.get(key) || 0) + (b.menge || 1)) }
        const g = { teile: list }
        const ph = { t0: t, t1: t + dur, step: st, box: new THREE.Box3(), text: [...cnt.entries()].map(([key, c]) => `${key} × ${c}`).join(', ') }
        phases.push(ph)
        g.teile.forEach((b, i) => {
          const metall = !!b.teile
          const geo = b.profil ? profileGeometry(b) : metall ? partsGeometry(b) : unitBox
          if (!geo) return
          const mat = new THREE.MeshStandardMaterial({ color: metall ? '#9aa3ab' : farbe(b), roughness: metall ? 0.35 : 0.8, metalness: metall ? 0.45 : 0, transparent: true, opacity: 0, side: THREE.DoubleSide })
          if (b.bauteilart === 'Bahn') { mat.roughness = 0.5; mat.metalness = 0.05 }
          const m = new THREE.Mesh(geo, mat)
          if (!b.profil && !metall) { m.matrixAutoUpdate = false; m.matrix.copy(boxMatrix(b)) }
          m.userData.part = b
          m.visible = false
          scene.add(m)
          const bb = new THREE.Box3().setFromObject(m)
          st.box.union(bb); all.union(bb); ph.box.union(bb)
          const s0 = t + (n > 1 ? (i / (n - 1)) * (dur - T_TEIL) : 0)
          tracks.push({ m, drop: metall ? 0.12 : 0.5, s: s0, e: s0 + T_TEIL, home: m.matrixAutoUpdate ? m.position.clone() : null, base: m.matrix.clone() })
        })
        t += dur
      }
    }
    st.t1 = t
    STEPS.push(st)
  }
  const TOTAL = Math.max(t, 0.001)
  if (all.isEmpty()) all.setFromCenterAndSize(new THREE.Vector3(), new THREE.Vector3(10, 5, 8))

  // markierter Arbeitsbereich für leere Schritte (ganze Decke/Dach-Ebene)
  const zoneSize = all.getSize(new THREE.Vector3()), zoneC = all.getCenter(new THREE.Vector3())
  const zone = new THREE.Mesh(new THREE.BoxGeometry(zoneSize.x + 0.6, zoneSize.y + 0.3, zoneSize.z + 0.6),
    new THREE.MeshBasicMaterial({ color: '#c4832a', transparent: true, opacity: 0, depthWrite: false }))
  zone.position.copy(zoneC)
  scene.add(zone)

  const state = { t: 0, playing: false, speed: 1, range: [0, TOTAL], free: false, selected: null }
  const lift = new THREE.Matrix4()
  const camGoal = { pos: new THREE.Vector3(), target: new THREE.Vector3() }

  function currentPhase() {
    return phases.find((p) => state.t >= p.t0 && state.t < p.t1) || phases[phases.length - 1] || { text: '', step: { nr: 0, title: '', lage: '' } }
  }
  function aimAt(box) {
    const c = box.getCenter(new THREE.Vector3()), s = box.getSize(new THREE.Vector3())
    const r = Math.max(2.8, s.length() * 0.75)
    camGoal.target.copy(c)
    camGoal.pos.set(c.x + r * 0.75, c.y + r * 0.55, c.z + r * 0.85)
  }
  function apply() {
    const tt = state.t
    for (const tr of tracks) {
      const k = ease((tt - tr.s) / (tr.e - tr.s))
      tr.m.visible = tt >= tr.s
      tr.m.material.opacity = k
      tr.m.material.transparent = k < 1
      const dz = (1 - k) * tr.drop
      if (tr.home) tr.m.position.copy(tr.home).setY(tr.home.y + dz)
      else { lift.makeTranslation(0, dz, 0); tr.m.matrix.multiplyMatrices(lift, tr.base) }
      tr.m.material.emissive = tr.m.material.emissive || new THREE.Color()
      tr.m.material.emissive.set(tt >= tr.s && tt < tr.e + 1 ? '#5a3a10' : '#000000')
    }
    const ph = currentPhase()
    zone.material.opacity = ph.leer ? 0.18 : 0
    // Kamera folgt dem Teilschritt (z. B. ein Sparrenpaar mit seinen Schrauben), damit Verbinder erkennbar sind
    if (!state.free) aimAt(ph.leer || ph.step.box.isEmpty() ? all : ph.box && !ph.box.isEmpty() ? ph.box : ph.step.box)
    emit()
  }
  function emit() {
    if (!hooks.onFrame) return
    const ph = currentPhase()
    hooks.onFrame({
      t: state.t, playing: state.playing, free: state.free,
      phase: { text: ph.text, step: ph.step.nr, stepTitle: ph.step.title, lage: ph.step.lage, index: phases.indexOf(ph) },
      tag: null,
      selected: state.selected,
    })
  }

  // Startkamera: ganzes Haus
  aimAt(all)
  camera.position.copy(camGoal.pos); controls.target.copy(camGoal.target)

  controls.addEventListener('start', () => { state.free = true; if (hooks.onUserCamera) hooks.onUserCamera(); emit() })

  // Antippen: Bauteil-Info
  const ray = new THREE.Raycaster(), ptr = new THREE.Vector2()
  let down = null
  const onDown = (e) => { down = [e.clientX, e.clientY] }
  const onUp = (e) => {
    if (!down || Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 6) { down = null; return }
    down = null
    const r = renderer.domElement.getBoundingClientRect()
    ptr.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1)
    ray.setFromCamera(ptr, camera)
    const hit = ray.intersectObjects(tracks.filter((x) => x.m.visible).map((x) => x.m), false)[0]
    const b = hit && hit.object.userData.part
    state.selected = b ? {
      letter: b.buchstabe || '–', name: (catalog[b.buchstabe] && catalog[b.buchstabe].name) || b.name,
      material: formatMaterial(b.material), size: `${b.id} · ${Math.round(b.laenge)} mm`,
    } : null
    emit()
  }
  renderer.domElement.addEventListener('pointerdown', onDown)
  renderer.domElement.addEventListener('pointerup', onUp)

  const ro = new ResizeObserver(() => {
    const w = container.clientWidth, h = container.clientHeight
    if (!w || !h) return
    renderer.setSize(w, h); camera.aspect = w / h; camera.updateProjectionMatrix()
  })
  ro.observe(container)

  let alive = true, raf = 0, last = performance.now()
  function loop(now) {
    if (!alive) return
    const dt = Math.min(0.1, (now - last) / 1000); last = now
    if (state.playing) {
      state.t += dt * state.speed
      if (state.t >= state.range[1]) { state.t = state.range[1]; state.playing = false }
      apply()
    }
    if (!state.free) {
      const k = 1 - Math.pow(0.02, dt)
      camera.position.lerp(camGoal.pos, k); controls.target.lerp(camGoal.target, k)
    }
    controls.update()
    renderer.render(scene, camera)
    raf = requestAnimationFrame(loop)
  }
  raf = requestAnimationFrame(loop)
  apply()

  return {
    TOTAL,
    quality: null,
    steps: STEPS.map((s) => ({ nr: s.nr, id: s.id, title: s.title, t0: s.t0, t1: s.t1 })),
    phases: phases.map((p) => ({ t0: p.t0, t1: p.t1, step: p.step.nr, text: p.text })),
    /** Abschnitt für die angegebenen Schritt-IDs (z. B. ['DA.03']); alles davor steht fertig da. */
    setRange(ids) {
      const sel = STEPS.filter((s) => ids.includes(s.id))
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
    seek(x) { state.t = Math.max(state.range[0], Math.min(state.range[1], x)); state.free = false; apply() },
    setSpeed(s) { state.speed = s },
    follow() { state.free = false; apply() },
    dispose() {
      alive = false; cancelAnimationFrame(raf); ro.disconnect(); controls.dispose()
      renderer.domElement.removeEventListener('pointerdown', onDown)
      renderer.domElement.removeEventListener('pointerup', onUp)
      scene.traverse((o) => {
        if (o.isMesh) {
          if (o.geometry !== unitBox) o.geometry.dispose() // auch Verbinder-Geometrie
          if (!mats.has(o.material.color && '#' + o.material.color.getHexString())) o.material.dispose()
        }
      })
      for (const m of mats.values()) m.dispose()
      renderer.dispose()
      if (renderer.domElement.parentNode) renderer.domElement.parentNode.removeChild(renderer.domElement)
    },
  }
}
