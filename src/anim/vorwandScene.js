/**
 * Bauablauf einer Vorwand (Modul typ 'vorwand', Export von HSB → Bad → Vorwand anleiten) als 3D-Animation.
 * Gleiche Steuerung wie wallScene (setRange, play, pause, seek, setSpeed, follow, dispose, phases, hooks.onFrame).
 *
 * Geometrie nur aus dem Export: Quader aus `box`, Rohre aus `rohr` (Achse + d), Formteile aus `formteil`
 * (Mitte + Enden), Geberit-Teile als Dreiecksnetz `mesh`, Ausschnitte im Gipskarton aus `module.ausschnitte`.
 * Umgebung (Rohwand, Nachbarwände) aus `module.rohwand` / `module.umgebung`. Der Boden ist nur Bezugsebene (OKFF).
 *
 * Welt (m): x = ab linkem Ende der Vorwand (vom Raum gesehen), y = über OKFF, z = ab Wandoberfläche Richtung Raum.
 */
import * as THREE from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import { toCreasedNormals } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { catalog, formatMaterial } from '../data/catalog'
import { vorwandFrame } from './vorwandPlan'
import { createLook, lookFor } from './look'

const V = (x, y, z) => new THREE.Vector3(x, y, z)
const T = { fade: 0.5, hold: 0.35, move: 1.0 }
const CAMDUR = 1.6
const clamp = (x) => (x < 0 ? 0 : x > 1 ? 1 : x)
const ease = (x) => { x = clamp(x); return x * x * (3 - 2 * x) }
const easeIO = (x) => { x = clamp(x); return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2 }

function rnd(seed) { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296) }
function canvasTex(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h)
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4
  return t
}
function woodTex(vertical) {
  const t = canvasTex(128, 512, (g, w, h) => {
    const r = rnd(7); g.fillStyle = '#b8834c'; g.fillRect(0, 0, w, h)
    for (let i = 0; i < 46; i++) {
      const x = r() * w, a = 0.08 + r() * 0.18
      g.strokeStyle = r() > 0.5 ? `rgba(92,52,22,${a})` : `rgba(214,168,110,${a})`; g.lineWidth = 0.6 + r() * 2.2
      g.beginPath(); g.moveTo(x, 0); for (let y = 0; y <= h; y += 16) g.lineTo(x + Math.sin(y / 60 + i) * 3, y); g.stroke()
    }
  })
  if (!vertical) { t.center.set(0.5, 0.5); t.rotation = Math.PI / 2 }
  return t
}

const FARBE = { abwasser: 0x2e3033, kalt: 0x3f7fc4, warm: 0xc4513f }
const VERB = {
  BP: 'auf den Boden schrauben', ES: 'stellen und verschrauben', ST: 'stellen und verschrauben', TP: 'aufsetzen und verschrauben',
  QR: 'von der Wand zum Rähm setzen', gestell: 'setzen, ausrichten und befestigen', rohr: 'ablängen und einbauen',
  formteil: 'einbauen', front: 'mit Ausschnitten aufschrauben', sims: 'auf den Sims schrauben', keramik: 'einhängen und anschließen',
}
const FROM = {
  BP: V(0, 0.5, 0.5), ES: V(0, 0.7, 0.5), ST: V(0, 0.7, 0.5), TP: V(0, 0.6, 0.2), QR: V(0, 0.5, 0.25),
  gestell: V(0, 0, 1.0), rohr: V(0, 0, 0.55), formteil: V(0, 0, 0.45), front: V(0, 0, 0.8), sims: V(0, 0.5, 0), keramik: V(0, 0, 0.9),
}

/**
 * @param {HTMLElement} container
 * @param {{ onFrame?: Function, onUserCamera?: Function }} hooks
 * @param {{ exp: object, modul: string }} source
 */
export function createVorwandScene(container, hooks = {}, source) {
  if (!source || !source.exp) throw new Error('Keine Exportdaten für die 3D-Szene')
  const { exp, modul } = source
  const mod = exp.module.find((m) => m.id === modul)
  if (!mod || mod.typ !== 'vorwand') throw new Error(`Vorwand ${modul} fehlt im Export`)
  const F = vorwandFrame(mod)
  const W = F.W / 1000, H = F.H / 1000
  const P = (p) => V(F.X(p[0]) / 1000, p[2] / 1000, F.Y(p[1]) / 1000) // [t, d, z] mm → Welt
  const boxW = (b) => {
    const xs = [F.X(b.t0), F.X(b.t1)], zs = [F.Y(b.d0), F.Y(b.d1)]
    return { min: V(Math.min(...xs) / 1000, b.z0 / 1000, Math.min(...zs) / 1000), max: V(Math.max(...xs) / 1000, b.z1 / 1000, Math.max(...zs) / 1000) }
  }
  const schritte = exp.schritte.filter((s) => s.modul === modul).sort((a, b) => a.nr - b.nr)
  const teile = exp.bauteile.filter((b) => b.modul === modul)

  /* ── Renderer, Szene, Kamera ── */
  const renderer = new THREE.WebGLRenderer({ antialias: true })
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2))
  renderer.toneMapping = THREE.ACESFilmicToneMapping
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap
  Object.assign(renderer.domElement.style, { display: 'block', width: '100%', height: '100%', touchAction: 'none' })
  container.prepend(renderer.domElement)
  const scene = new THREE.Scene(); scene.background = new THREE.Color(0xcfc9bf)
  const camera = new THREE.PerspectiveCamera(40, 16 / 9, 0.02, 200)
  const controls = new OrbitControls(camera, renderer.domElement)
  controls.enableDamping = true; controls.dampingFactor = 0.12; controls.minDistance = 0.3; controls.maxDistance = 20
  const hemi = new THREE.HemisphereLight(0xf2efe8, 0x6b6150, 2.3); scene.add(hemi)
  const sun = new THREE.DirectionalLight(0xfff3e2, 2.6)
  sun.position.set(W * 0.3, 4, 4); sun.target.position.set(W / 2, 0.5, 0); sun.castShadow = true
  sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -W, right: W, top: 3, bottom: -3, near: 0.5, far: 15 })
  scene.add(sun, sun.target)
  const fill = new THREE.DirectionalLight(0xdfe8f0, 0.8); fill.position.set(-2, 2, 3); scene.add(fill)
  // realistischer Look wie bei den Wänden; Innenraum, deshalb ohne Landschaft
  const QUALITY = lookFor('vorwand')
  const look = QUALITY ? createLook({ renderer, scene, camera, sun, hemi, quality: QUALITY, azimuth: Math.atan2(1, -0.75) }) : null
  if (look) {
    fill.visible = false
    look.ohneHimmel(0xcfc9bf); look.aimSun(V(W / 2, 0.5, 0), 10)
    look.foto({ mitte: V(W / 2, 0.7, 0.3), umkreis: Math.max(3, W * 0.65), fenster: V(-0.9, 1.15, 0.9), raumlicht: 2.4, belichtung: 1.1, abstand: () => camera.position.distanceTo(controls.target) })
  }
  const art = (m, kind) => { m.userData.kind = kind; return m } // Textur aus look.js

  const disposables = []
  const pickables = []
  const mat = (opts) => new THREE.MeshStandardMaterial(Object.assign({ transparent: true, opacity: 1, roughness: 0.8 }, opts))
  const woodV = woodTex(true), woodH = woodTex(false)
  disposables.push(woodV, woodH)

  /* ── Umgebung: Boden (OKFF), Rohwand, Nachbarwände ── */
  const ctx = new THREE.Group(); scene.add(ctx)
  const ctxBox = (min, max, m, data) => {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(max.x - min.x, max.y - min.y, max.z - min.z), m)
    mesh.position.copy(min.clone().add(max).multiplyScalar(0.5)); mesh.receiveShadow = true
    mesh.userData.owner = mesh; mesh.userData.data = data; pickables.push(mesh); ctx.add(mesh); return mesh
  }
  const floorM = look ? art(mat({ roughness: 0.95 }), 'beton') : mat({ color: 0xb9b2a6, roughness: 0.95, opacity: 0.55, depthWrite: false })
  ctxBox(V(-1.2, -0.02, -0.4), V(W + 1.2, 0, 3.2), floorM, { id: 'Boden', letter: '·', name: 'Boden, Oberkante Fertigfußboden (OKFF ±0)', material: 'Aufbau nicht im Revit-Modell', size: '' })
  const wallM = mat({ color: 0xe6e0d6, roughness: 0.95 })
  if (mod.rohwand) {
    const rw = mod.rohwand, xs = [F.X(0), F.X(rw.laenge)].map((v) => v / 1000)
    ctxBox(V(Math.min(...xs), 0, -rw.dicke / 1000), V(Math.max(...xs), (rw.hoehe || 2500) / 1000, 0), wallM,
      { id: 'Rohwand', letter: '·', name: 'Wand dahinter (Rohwand)', material: `Revit-Wand ${rw.element_id}`, size: `${Math.round(rw.dicke)} mm dick` })
  }
  for (const w of (mod.umgebung || {}).waende || []) {
    const xs = [F.X(w.a[0]), F.X(w.b[0])].map((v) => v / 1000), zs = [F.Y(w.a[1]), F.Y(w.b[1])].map((v) => v / 1000)
    const hd = (w.dicke || 0) / 2000, quer = Math.abs(xs[0] - xs[1]) < Math.abs(zs[0] - zs[1])
    const min = quer ? V(Math.min(...xs) - hd, 0, Math.max(Math.min(...zs), -0.4)) : V(Math.min(...xs), 0, Math.min(...zs) - hd)
    const max = quer ? V(Math.max(...xs) + hd, (w.hoehe || 2500) / 1000, Math.min(Math.max(...zs), 3.2)) : V(Math.max(...xs), (w.hoehe || 2500) / 1000, Math.max(...zs) + hd)
    ctxBox(min, max, wallM, { id: 'Nachbarwand', letter: '·', name: 'Nachbarwand', material: `Revit-Wand ${w.element_id}`, size: `${Math.round(w.dicke)} mm dick` })
  }

  /* ── Bauteile ── */
  const infoOf = (b) => ({
    id: b.id, letter: b.buchstabe || '?',
    name: (catalog[b.buchstabe] && catalog[b.buchstabe].name) || b.name || b.bauteilart,
    material: formatMaterial(b.material),
    size: b.gruppe === 'gk' ? `${Math.round(b.b)} × ${Math.round(b.laenge)} mm` : b.rohr || b.gruppe === 'holz' ? `${Math.round(b.laenge)} mm` : b.name,
  })
  const OBJ = new Map(), HOLZ_OBJ = []
  const holder = (center, data) => { const g = new THREE.Group(); g.position.copy(center); g.userData.data = data; scene.add(g); return g }
  const addMesh = (g, geo, m, pos) => {
    const mesh = new THREE.Mesh(geo, m); if (pos) mesh.position.copy(pos)
    mesh.castShadow = mesh.receiveShadow = true; mesh.userData.owner = g; pickables.push(mesh); g.add(mesh); return mesh
  }
  const ausschnitte = (mod.ausschnitte || []).map((a) => ({ ...a, x: F.X(a.t) / 1000, y: a.z / 1000 }))

  /* Rohre: Farbe aus dem Revit-Material (Export „farbe“); sonst je System: Silent-PP dunkel wie in Revit,
     Systemrohr ML mit Farbkennung kalt/warm */
  // je Bauteil eigenes Material (Ein-/Ausblenden setzt die Deckkraft je Bauteil)
  const pressMat = () => mat({ color: 0xc9ccce, roughness: 0.3, metalness: 0.75 })
  const rohrMat = (b) => {
    const k = b.rolle || 'abwasser'
    // Trinkwasser behält die Kennfarbe kalt/warm (Lesbarkeit der Anleitung)
    const color = k === 'abwasser' && b.farbe ? new THREE.Color(b.farbe) : (FARBE[k] || FARBE.abwasser)
    return mat({ color, roughness: k === 'abwasser' ? 0.5 : 0.35 })
  }
  // Fließrichtung Abwasser: zum tiefsten Punkt (Übergang in die Bodenplatte)
  const awEnden = teile.filter((b) => b.rohr && b.rolle === 'abwasser').flatMap((b) => [b.rohr.a, b.rohr.b])
  const ablauf = awEnden.length ? awEnden.reduce((m, q) => (q[2] < m[2] ? q : m)) : null
  const dist = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2])
  const upstreamEnd = (b) => {
    const { a, b: e } = b.rohr
    if (Math.abs(a[2] - e[2]) > 1) return a[2] > e[2] ? 'a' : 'b'
    return !ablauf || dist(a, ablauf) >= dist(e, ablauf) ? 'a' : 'b'
  }
  /** Dreiecksnetz aus Revit (mm, Wandkoordinaten) → Geometrie um c, mit Gruppen je Revit-Material und Kanten-Normalen */
  const revitGeometry = (b, c) => {
    const v = b.mesh.v, pos = new Float32Array(v.length)
    for (let i = 0; i < v.length; i += 3) {
      const q = P([v[i], v[i + 1], v[i + 2]]).sub(c); pos[i] = q.x; pos[i + 1] = q.y; pos[i + 2] = q.z
    }
    let geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setIndex(b.mesh.f)
    ;(b.mesh.gruppen || []).forEach((gr, i) => geo.addGroup(gr.start * 3, gr.anzahl * 3, i))
    geo = toCreasedNormals(geo, THREE.MathUtils.degToRad(35))
    return geo
  }
  const revitMaterials = (b, base) => {
    const gr = b.mesh.gruppen || []
    if (!gr.length) return base
    return gr.map((x) => {
      if (!x.farbe) return base
      const m = base.clone(); m.color = new THREE.Color(x.farbe)
      return m
    })
  }

  for (const b of teile) {
    const data = infoOf(b)
    let g = null
    if (b.rohr) {
      const a = P(b.rohr.a), c = P(b.rohr.b), len = a.distanceTo(c), r = b.rohr.d / 2000
      g = holder(a.clone().add(c).multiplyScalar(0.5), data)
      const m = rohrMat(b)
      const dir = c.clone().sub(a).normalize()
      const mesh = addMesh(g, new THREE.CylinderGeometry(r, r, Math.max(len, 0.001), 48, 1, false), m)
      mesh.quaternion.setFromUnitVectors(V(0, 1, 0), dir)
      // Silent-PP: Muffe am oberen Ende (das Spitzende zeigt in Fließrichtung); Länge aus d (Herstellerform nicht im Export)
      if (b.rolle === 'abwasser' && len > b.rohr.d * 1.2 / 1000) {
        const up = upstreamEnd(b) === 'a' ? a : c, sl = Math.min(len * 0.4, (b.rohr.d * 0.95) / 1000)
        const into = (up === a ? dir : dir.clone().negate())
        const sock = addMesh(g, new THREE.CylinderGeometry(r * 1.14, r * 1.14, sl, 48), m, up.clone().addScaledVector(into, sl / 2).sub(g.position))
        sock.quaternion.copy(mesh.quaternion)
        const lip = addMesh(g, new THREE.TorusGeometry(r * 1.12, r * 0.035, 8, 48), m, up.clone().sub(g.position))
        lip.quaternion.setFromUnitVectors(V(0, 0, 1), dir)
      }
    } else if (b.formteil && b.mesh && b.mesh.v && b.mesh.v.length >= 9) {
      const bb = boxW(b.box), c = bb.min.clone().add(bb.max).multiplyScalar(0.5)
      g = holder(c, data)
      addMesh(g, revitGeometry(b, c), revitMaterials(b, rohrMat(b)))
    } else if (b.formteil) {
      const f = b.formteil, r = (f.d / 2000) * 1.08, mid = P(f.mitte), ends = (f.enden || []).map(P)
      g = holder(mid, data)
      const m = rohrMat(b)
      if (ends.length === 2) {
        const curve = new THREE.QuadraticBezierCurve3(ends[0].clone().sub(mid), V(0, 0, 0), ends[1].clone().sub(mid))
        addMesh(g, new THREE.TubeGeometry(curve, 24, r, 40, false), m)
      } else {
        for (const e of ends) {
          const d = e.clone().sub(mid), mesh = addMesh(g, new THREE.CylinderGeometry(r, r, d.length(), 40), m, d.clone().multiplyScalar(0.5))
          mesh.quaternion.setFromUnitVectors(V(0, 1, 0), d.normalize())
        }
      }
      // Muffen an den Enden (PP) bzw. Pressringe (ML)
      for (const e of ends) {
        const d = e.clone().sub(mid), n = d.clone().normalize(), pp = b.rolle === 'abwasser'
        const sl = pp ? (f.d * 0.8) / 1000 : (f.d * 0.9) / 1000
        const ring = addMesh(g, new THREE.CylinderGeometry(r * (pp ? 1.1 : 1.25), r * (pp ? 1.1 : 1.25), sl, 40), pp ? m : pressMat(),
          d.clone().addScaledVector(n, -sl / 2))
        ring.quaternion.setFromUnitVectors(V(0, 1, 0), n)
      }
    } else if (b.mesh && b.mesh.v && b.mesh.v.length >= 9) {
      const bb = boxW(b.box), c = bb.min.clone().add(bb.max).multiplyScalar(0.5)
      g = holder(c, data)
      const base = b.gruppe === 'keramik'
        ? mat({ color: 0xf7f6f2, roughness: 0.18, metalness: 0.02, side: THREE.DoubleSide })
        : mat({ color: 0xb4bcc3, roughness: 0.42, metalness: 0.55, side: THREE.DoubleSide })
      addMesh(g, revitGeometry(b, c), revitMaterials(b, base))
    } else if (b.box) {
      const bb = boxW(b.box), size = bb.max.clone().sub(bb.min), c = bb.min.clone().add(bb.max).multiplyScalar(0.5)
      g = holder(c, data)
      if (b.gruppe === 'holz') {
        const vertical = size.y > Math.max(size.x, size.z)
        addMesh(g, new THREE.BoxGeometry(size.x, size.y, size.z), art(mat({ map: vertical ? woodV : woodH, roughness: 0.75 }), 'kvh'))
        HOLZ_OBJ.push(g)
      } else if (b.gruppe === 'gk') {
        const m = mat({ color: b.lage_nr === 2 ? 0xebe9e4 : 0xdedbd4, roughness: 0.95 })
        const holes = b.teil === 'front' ? ausschnitte.filter((a) => {
          const hx = a.art === 'rund' ? a.d / 2000 : a.b / 2000, hy = a.art === 'rund' ? a.d / 2000 : a.h / 2000
          return a.x + hx > bb.min.x && a.x - hx < bb.max.x && a.y + hy > bb.min.y && a.y - hy < bb.max.y
        }) : []
        if (holes.length) {
          // Platte als Umriss mit Löchern (Ausschnitte aus Revit), in Plattenebene x/y, Dicke in z
          const sh = new THREE.Shape()
          sh.moveTo(bb.min.x, bb.min.y); sh.lineTo(bb.max.x, bb.min.y); sh.lineTo(bb.max.x, bb.max.y); sh.lineTo(bb.min.x, bb.max.y); sh.closePath()
          for (const a of holes) {
            const hp = new THREE.Path()
            if (a.art === 'rund') hp.absarc(a.x, a.y, a.d / 2000, 0, Math.PI * 2, true)
            else {
              const x0 = Math.max(a.x - a.b / 2000, bb.min.x + 0.001), x1 = Math.min(a.x + a.b / 2000, bb.max.x - 0.001)
              const y0 = a.y - a.h / 2000, y1 = a.y + a.h / 2000
              hp.moveTo(x0, y0); hp.lineTo(x0, y1); hp.lineTo(x1, y1); hp.lineTo(x1, y0); hp.closePath()
            }
            sh.holes.push(hp)
          }
          const geo = new THREE.ExtrudeGeometry(sh, { depth: size.z, bevelEnabled: false, curveSegments: 24 })
          geo.translate(-c.x, -c.y, bb.min.z - c.z)
          addMesh(g, geo, m)
        } else addMesh(g, new THREE.BoxGeometry(size.x, size.y, size.z), m)
      } else {
        addMesh(g, new THREE.BoxGeometry(size.x, size.y, size.z), mat({ color: 0x9aa8b4 }))
      }
    }
    if (!g) continue
    g.userData.teil = b
    OBJ.set(b.id, g)
  }

  /* Anriss auf dem Boden (Hilfslinien aus den Revit-Achsen und der Vorderkante): ab Schritt 1 sichtbar */
  const anriss = new THREE.Group(); scene.add(anriss)
  {
    const lm = new THREE.MeshBasicMaterial({ color: 0x2c4f7a, transparent: true, opacity: 1 })
    const line = (x0, z0, x1, z1) => {
      const len = Math.hypot(x1 - x0, z1 - z0), m = new THREE.Mesh(new THREE.PlaneGeometry(len, 0.008), lm)
      m.rotation.x = -Math.PI / 2; m.rotation.z = -Math.atan2(z1 - z0, x1 - x0); m.position.set((x0 + x1) / 2, 0.002, (z0 + z1) / 2)
      anriss.add(m)
    }
    const tf = (F.tiefe || 225) / 1000
    line(0, tf, W, tf)
    for (const k of ['wt', 'wc']) if (mod.achsen && mod.achsen[k] != null) { const x = F.X(mod.achsen[k]) / 1000; line(x, 0, x, tf + 0.35) }
    anriss.userData.data = { id: 'Anriss', letter: '·', name: 'Anriss: Vorderkante Vorwand und Achsen WC/WT', material: 'Bleistift/Laser (Hilfsmittel)', size: '' }
  }

  /* ── Drehbuch ── */
  const ax = mod.achsen || {}
  const cm = (mm) => (Math.round(mm) / 10).toLocaleString('de-DE', { maximumFractionDigits: 1 })
  const keyOf = (b) => (b.gruppe === 'holz' ? b.rolle : b.gruppe === 'gk' ? b.teil : b.gruppe)
  const bboxOf = (objs) => {
    const box = new THREE.Box3()
    objs.forEach((o) => {
      const b = o.userData.teil && o.userData.teil.box
      if (b) { const w = boxW(b); box.expandByPoint(w.min); box.expandByPoint(w.max) } else box.expandByObject(o)
    })
    return box
  }
  const CAM = {
    start: { p: V(W * 0.62, 1.9, Math.max(3.2, W * 0.78)), t: V(W / 2, 0.55, 0.15) },
  }
  let camN = 0
  const camFor = (objs, { hoch = 0.45, links = 0.25 } = {}) => {
    const box = bboxOf(objs), c = box.getCenter(V(0, 0, 0)), sz = box.getSize(V(0, 0, 0))
    const d = Math.min(6.5, Math.max(1.1, Math.max(sz.x, sz.y * 1.6) * 1.05 + 0.6))
    const key = 'c' + camN++
    CAM[key] = { p: c.clone().add(V(links * d, hoch * d + 0.15, d)), t: c.clone().add(V(0, 0.02, 0)) }
    return key
  }
  const STEPS = schritte.map((s) => {
    const list = teile.filter((b) => b.schritt === s.id && OBJ.has(b.id))
    const leitung = list.some((b) => b.rohr || b.formteil)
    // Leitungen von der Ecke aus verlegen (vom Anschluss an der Bodenplatte bzw. am Ende der Vorwand her)
    if (leitung) list.sort((a, c) => (F.X(a.box.t0) - F.X(c.box.t0)) || a.box.z0 - c.box.z0)
    else list.sort((a, c) => a.reihenfolge - c.reihenfolge)
    const phases = []
    if (s.vorlage === 'vorwand.schwelle') {
      phases.push({ cam: camFor([anriss], { hoch: 0.9, links: 0.1 }), items: [anriss], from: V(0, 0, 0), after: 1.2,
        text: `Anreißen: Vorderkante ${cm(F.tiefe || 0)} cm vor der Wand, Waschtisch-Achse bei ${cm(F.X(ax.wt))} cm, WC-Achse bei ${cm(F.X(ax.wc))} cm ab linkem Ende.` })
    }
    // Leitungen: eine ruhige Kamera auf den ganzen Leitungsweg des Schritts (sonst springt sie bei jedem kurzen Rohr)
    const leitCam = leitung ? camFor(list.map((b) => OBJ.get(b.id)), { hoch: 0.5, links: 0.12 }) : null
    let i = 0
    while (i < list.length) {
      const k = keyOf(list[i]), letter = list[i].buchstabe
      let j = i
      while (j < list.length && keyOf(list[j]) === k && list[j].buchstabe === letter) j++
      const grp = list.slice(i, j), objs = grp.map((b) => OBJ.get(b.id))
      const name = (catalog[letter] && catalog[letter].name) || grp[0].name
      const n = grp.length
      phases.push({
        cam: leitCam || camFor(objs, grp[0].gruppe === 'gk' && grp[0].teil === 'sims' ? { hoch: 1.0 } : {}),
        items: objs, from: (FROM[k] || V(0, 0, 0.6)).clone(), stagger: Math.min(0.32, 2.4 / n),
        text: `${n > 1 ? n + ' × ' : ''}${name} (${letter || '?'}) ${VERB[k] || 'einbauen'}.`,
      })
      i = j
    }
    if (s.vorlage === 'vorwand.trinkwasser') {
      phases.push({ cam: phases.length ? phases[phases.length - 1].cam : 'start', items: [], after: 2.2,
        text: 'Dichtheitsprüfung durch den Installateur, mit Protokoll. Erst danach wird die Vorwand geschlossen.' })
    }
    if (!list.length) phases.push({ cam: 'start', items: [], after: 2, text: 'Für diesen Schritt gibt es noch keine Bauteile im Revit-Modell.' })
    return { nr: s.nr, title: s.titel, phases }
  })
  STEPS[STEPS.length - 1].phases.push({ cam: 'start', items: [], after: 2.5, text: 'Fertig: Vorwand mit WC und Waschtisch steht.' })

  /* ── Zeitleiste ── */
  const tracks = [], phases = []
  let tcur = 0, prevCam = 'start'
  for (const st of STEPS) {
    st.t0 = tcur
    for (const ph of st.phases) {
      ph.step = st; ph.t0 = tcur; ph.camFrom = prevCam; prevCam = ph.cam
      const lead = ph.camFrom !== ph.cam ? CAMDUR + 0.2 : 0.4
      let end = tcur + lead
      ph.items.forEach((obj, i) => {
        const s = tcur + lead + i * (ph.stagger || 0.3)
        const tr = { obj, s, fade: T.fade, hold: T.hold, move: T.move, end: s + T.fade + T.hold + T.move, from: ph.from || V(0, 0, 0), home: obj.position.clone(), phase: ph }
        tracks.push(tr); end = Math.max(end, tr.end)
      })
      ph.t1 = end + (ph.after != null ? ph.after : 0.9)
      tcur = ph.t1; phases.push(ph)
    }
    st.t1 = tcur
  }
  const TOTAL = tcur

  /* ── Zustand ── */
  const state = { t: 0, playing: false, speed: 1, free: false, selected: null, range: [0, TOTAL] }
  const glowCol = new THREE.Color(0xc4832a), black = new THREE.Color(0), tmpV = V(0, 0, 0)
  const setTransparent = (m, on) => { if (m.transparent !== on) { m.transparent = on; m.needsUpdate = true } }
  function setLook(obj, op, glow) {
    obj.visible = op > 0.002
    obj.traverse((o) => {
      if (!o.isMesh) return
      for (const mm of Array.isArray(o.material) ? o.material : [o.material]) {
        mm.opacity = op; mm.depthWrite = op > 0.98; setTransparent(mm, op < 0.999)
        if (!mm.emissive) continue
        mm.emissive.copy(glow > 0 ? glowCol : black); mm.emissiveIntensity = 0.4 * glow
        if (state.selected === obj) { mm.emissive.setHex(0x8a4d10); mm.emissiveIntensity = 0.6 }
      }
    })
  }
  const currentPhase = () => { let ph = phases[0]; for (const p of phases) if (state.t >= p.t0 && p.t0 < state.range[1] - 1e-6) ph = p; return ph }
  function tagInfo() {
    const t = state.t, act = tracks.filter((tr) => t >= tr.s && t <= tr.end + 0.6 && tr.obj.userData.data)
    if (!act.length) return null
    const c = V(0, 0, 0); act.forEach((tr) => c.add(tr.obj.getWorldPosition(tmpV))); c.divideScalar(act.length)
    c.project(camera)
    if (c.z > 1) return null
    const d = act[0].obj.userData.data
    return { x: (c.x + 1) / 2, y: (1 - c.y) / 2, letter: d.letter, name: d.name, count: act[0].phase.items.length }
  }
  function emit() {
    if (!hooks.onFrame) return
    const ph = currentPhase()
    hooks.onFrame({
      t: state.t, playing: state.playing, free: state.free,
      phase: { text: ph.text, step: ph.step.nr, stepTitle: ph.step.title, lage: 'Vorwand', index: phases.indexOf(ph) },
      tag: tagInfo(), selected: state.selected ? state.selected.userData.data : null,
    })
  }
  function apply() {
    const t = state.t
    for (const tr of tracks) {
      const kf = (t - tr.s) / tr.fade, km = (t - tr.s - tr.fade - tr.hold) / tr.move
      const op = t < tr.s ? 0 : ease(kf), f = 1 - easeIO(km)
      tr.obj.position.copy(tr.home).addScaledVector(tr.from, f)
      const glow = t < tr.s ? 0 : t < tr.end ? 1 : clamp(1 - (t - tr.end) / 1.2)
      setLook(tr.obj, op, glow)
    }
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
    const hit = ray.intersectObjects(pickables.filter((m) => m.userData.owner.visible && (Array.isArray(m.material) ? m.material[0] : m.material).opacity > 0.4), false)[0]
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
    const minAspect = 1.35, base = THREE.MathUtils.degToRad(40)
    camera.fov = camera.aspect >= minAspect ? 40 : Math.min(78, THREE.MathUtils.radToDeg(2 * Math.atan(Math.tan(base / 2) * minAspect / camera.aspect)))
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
  resize(); apply()
  raf = requestAnimationFrame(loop)

  return {
    TOTAL,
    quality: QUALITY,
    pruefung: [],
    steps: STEPS.map((s) => ({ nr: s.nr, title: s.title, t0: s.t0, t1: s.t1 })),
    phases: phases.map((p) => ({ t0: p.t0, t1: p.t1, step: p.step.nr, text: p.text })),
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
    /** nur für Tests: Zeitpunkt setzen und sofort zeichnen */
    renderAt(t) { state.t = t; apply(); if (look) look.render(); else renderer.render(scene, camera) },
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
