/**
 * Detail-Ansicht (im Reiter „3D-Animation“): ein kniffliger Einbau Handgriff für Handgriff, mitten im echten Haus.
 * Gleiche Steuerung wie die anderen Szenen (setRange, play, pause, seek, setSpeed, follow, dispose, phases, hooks.onFrame).
 *
 * Woher was kommt:
 * - Teile, Lage, Reihenfolge, Einbauwege, Texte: `source.daten` (public/data/details/*.json, aus 3D Builds).
 *   Teile mit `annahme` stehen noch nicht im Revit-Modell. Der Schalter „Annahmen“ färbt sie orange.
 * - Installationselemente (Geberit): Dreiecksnetz aus dem Revit-Export des Moduls (`source.exp`).
 * - Haus: Wände, Platten, Dämmung, Fenster und Bodenplatte aus dem Projekt-Export (`source.haus`). Decke und Dach sind
 *   ausgeblendet, Wände zwischen Kamera und Einbau auch.
 *
 * Koordinaten der Daten: Wandkoordinaten (t entlang der Wand, d Tiefe in den Raum, z Höhe), 3D Builds rechnet mit (t, −d, z).
 * `daten.haus` sagt, wo diese Achsen im Haus liegen.
 */
import * as THREE from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import { mergeGeometries, toCreasedNormals } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { boxUV, createLook, getQuality, planarUV, rnd, tileFor } from './look'
import { fixWinding, MM, OBERFLAECHE, partsGeometry, R, Rdir } from './teileGeo'
import { createOverlay } from './overlay'
import { createRuhebild } from './ruhebild'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'

const clamp = (x) => (x < 0 ? 0 : x > 1 ? 1 : x)
const ease = (x) => { x = clamp(x); return x * x * (3 - 2 * x) }
const V = (a) => new THREE.Vector3(...a)
const KAMERA = 1.5 // Sekunden je Kamerafahrt
const ORANGE = new THREE.Color('#e08a2e')

/** Oberfläche je Teil: reale Farbe, Trinkwasser mit Kennfarbe kalt/warm */
const STOFF = {
  pp: { color: '#2f3134', roughness: 0.36, metalness: 0 },
  fitting: { color: '#4a4f55', roughness: 0.35, metalness: 0.15 },
  kalt: { color: '#3d78b8', roughness: 0.38, metalness: 0.05 },
  warm: { color: '#b9493a', roughness: 0.38, metalness: 0.05 },
  zink: { color: '#c3c8cc', roughness: 0.32, metalness: 0.9 },
  daemm: { color: '#6a6f75', roughness: 1, metalness: 0 },
  gips: { color: '#ebe8e1', roughness: 0.95, metalness: 0 },
  schraube: { color: '#26282a', roughness: 0.45, metalness: 0.7 },
  rahmen: { color: '#2f659c', roughness: 0.34, metalness: 0.1 },
  kasten: { color: '#d5d8da', roughness: 0.55, metalness: 0 },
  messing: { color: '#c39a4a', roughness: 0.3, metalness: 0.9 },
}
const stoffVon = (t) => {
  const g = t.geo || ''
  if (/^gk/.test(g)) return 'gips'
  if (/^daemm/.test(g)) return 'daemm'
  if (/^(schelle|anker|stab|stock)/.test(g)) return 'zink'
  if (/^(t_stueck|ff)/.test(g)) return 'fitting'
  if (/kalt|_k$|steig_wc/.test(g)) return 'kalt'
  if (/warm|_w$/.test(g)) return 'warm'
  return 'pp'
}
/** Bauteile des Hauses, die im fertigen Rohbau nicht mehr da sind, und Verbindungsmittel */
const HAUS_ROLLEN = { BP: 'kvh', TP: 'kvh', ES: 'kvh', AS: 'kvh', ST: 'kvh', KS: 'kvh', TR: 'kvh', HD: 'kvh', SL: 'kvh', CT: 'kvh', CB: 'kvh', QR: 'kvh', PI: 'osb', PA: 'hfu', DGF: 'wolle' }

const bytes = (s) => { const b = atob(s), a = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) a[i] = b.charCodeAt(i); return a.buffer }

/**
 * @param {HTMLElement} container
 * @param {{ onFrame?: Function, onUserCamera?: Function }} hooks
 * @param {{ exp: object, modul: string, daten: object, haus: object }} source
 */
export function createDetailScene(container, hooks = {}, source) {
  const { exp, modul, daten, haus } = source
  const H = daten.haus
  /* Wandkoordinaten (t, d, z) → Haus (Revit-mm) → Three (m) */
  const welt = ([t, d, z]) => [0, 1, 2].map((i) => H.ursprung[i] + H.t[i] * t + H.d[i] * d + (i === 2 ? z : 0))
  const P = (p) => R(welt(p))
  const richtung = ([x, y, z]) => Rdir([0, 1, 2].map((i) => H.t[i] * x - H.d[i] * y + (i === 2 ? z : 0))) // 3D-Builds-Achsen (t, −d, z)
  const MW = new THREE.Matrix4().makeBasis(richtung([1, 0, 0]), richtung([0, 1, 0]), richtung([0, 0, 1])).setPosition(P([0, 0, 0]))

  /* ── Renderer, Licht, Look ── */
  const renderer = new THREE.WebGLRenderer({ antialias: true })
  renderer.shadowMap.enabled = true
  Object.assign(renderer.domElement.style, { display: 'block', width: '100%', height: '100%', touchAction: 'none' })
  container.prepend(renderer.domElement)
  const scene = new THREE.Scene()
  const camera = new THREE.PerspectiveCamera(44, 16 / 9, 0.03, 800)
  const hemi = new THREE.HemisphereLight('#ffffff', '#b5a58c', 0.8)
  const sun = new THREE.DirectionalLight('#fff2df', 4)
  sun.castShadow = true
  scene.add(hemi, sun, sun.target)
  const controls = new OrbitControls(camera, renderer.domElement)
  controls.enableDamping = true; controls.minDistance = 0.15; controls.maxDistance = 25; controls.maxPolarAngle = Math.PI * 0.53
  const quality = getQuality()
  const mitte = P([1550, 700, 500])
  const look = createLook({ renderer, scene, camera, sun, hemi, quality, azimuth: Math.atan2(1, -0.75) })
  Object.assign(sun.shadow.camera, { left: -9, right: 9, top: 9, bottom: -9, near: 0.5 })
  look.aimSun(mitte, 20)
  // Fotografischer Farbumfang: helle Flächen laufen weich aus, Holz und Blau werden nicht bonbonfarben
  renderer.toneMapping = THREE.AgXToneMapping; renderer.toneMappingExposure = 1.45
  const ruhe = createRuhebild({ renderer, scene, camera, sun, mitte, umkreis: 3, fenster: richtung([-1.1, -0.8, 1.15]) })
  scene.environmentIntensity *= 0.32; hemi.intensity = 0
  const overlay = createOverlay(container, camera)
  const rand = rnd(11)

  /* ── Haus aus dem Projekt-Export ── */
  const waende = [] // je Wand: Gruppe + Hülle, damit Wände vor der Kamera verschwinden können
  const hausMat = Object.fromEntries(['kvh', 'osb', 'hfu', 'wolle', 'beton'].map((k) => {
    const m = new THREE.MeshStandardMaterial({ roughness: 0.9 }); m.userData.kind = k; return [k, m]
  }))
  const merge = (g, mat, gruppe) => {
    const m = new THREE.Mesh(g.length > 1 ? mergeGeometries(g, false) : g[0], mat)
    m.geometry.userData.uvMeter = true; m.castShadow = m.receiveShadow = true; gruppe.add(m)
    return m
  }
  /** KVH mit gefasten Kanten (3 mm): fängt Licht an der Kante wie echtes, gehobeltes Holz */
  const gefast = (x, y, z, kachel) => {
    const g = new RoundedBoxGeometry(x, y, z, 1, Math.min(0.003, Math.min(x, y, z) / 4))
    g.setIndex([...Array(g.attributes.position.count).keys()])
    g.parameters = { width: x, height: y, depth: z }; boxUV(g, kachel, rand)
    return g
  }
  const quader = (l, b, h, m, kind) => {
    const g = kind === 'kvh' ? gefast(l * MM, b * MM, h * MM, tileFor(kind)) : new THREE.BoxGeometry(l * MM, b * MM, h * MM)
    if (kind !== 'kvh') boxUV(g, tileFor(kind), rand)
    g.translate(l * MM / 2, b * MM / 2, h * MM / 2).applyMatrix4(m); fixWinding(g, m)
    return g
  }
  for (const mod of haus.module.filter((m) => m.typ === 'wand')) {
    const gruppe = new THREE.Group(), je = {}
    for (const b of haus.bauteile) {
      const kind = b.modul === mod.id && HAUS_ROLLEN[b.rolle]
      if (!kind) continue
      const list = je[kind] || (je[kind] = [])
      if (b.lage && !b.teile) {
        const { ursprung, x, y, z } = b.lage
        list.push(quader(b.laenge, b.b, b.h, new THREE.Matrix4().makeBasis(Rdir(x), Rdir(y), Rdir(z)).setPosition(R(ursprung)), kind))
      } else for (const q of (b.teile && b.teile.quader) || []) {
        list.push(quader(q[12], q[13], q[14], new THREE.Matrix4().makeBasis(Rdir(q.slice(3, 6)), Rdir(q.slice(6, 9)), Rdir(q.slice(9, 12))).setPosition(R(q)), kind))
      }
    }
    for (const k in je) if (je[k].length) merge(je[k], hausMat[k], gruppe)
    if (!gruppe.children.length) continue
    scene.add(gruppe)
    waende.push({ id: mod.id, gruppe, box: new THREE.Box3().setFromObject(gruppe) })
  }
  // Fenster und Türen gehören zu der Wand, in der sie sitzen
  const oeffMat = { weiss: new THREE.MeshStandardMaterial({ ...OBERFLAECHE.weiss }), glas: new THREE.MeshStandardMaterial({ ...OBERFLAECHE.glas, transparent: true, side: THREE.DoubleSide }) }
  for (const b of haus.bauteile.filter((x) => /^(FEN|FGL|HST|HSF|HSG|HTU)$/.test(x.rolle) && x.teile)) {
    const g = partsGeometry(b, false)
    if (!g) continue
    const glas = /^(FGL|HSG)$/.test(b.rolle)
    const m = new THREE.Mesh(g.geo, glas ? oeffMat.glas : oeffMat.weiss)
    m.castShadow = !glas; m.receiveShadow = true
    const c = new THREE.Box3().setFromObject(m).getCenter(new THREE.Vector3())
    const w = waende.reduce((a, x) => (!a || x.box.distanceToPoint(c) < a.box.distanceToPoint(c) ? x : a), null)
    if (w) w.gruppe.add(m)
  }
  for (const pl of (haus.decken || []).filter((x) => x.art === 'bodenplatte' && x.kontur)) {
    const inHaus = pl.kontur.some(([x]) => x > H.ursprung[0]) && pl.kontur.some(([, y]) => y > H.ursprung[1] - 100)
    if (!inHaus) continue
    const s = new THREE.Shape(pl.kontur.map(([x, y]) => new THREE.Vector2(x * MM, y * MM)))
    // Aussparung für die Grundleitung (Annahme, wie im 3D-Builds-Modell)
    const gl = daten.teile.find((t) => t.id === 'ab01')
    if (gl) { const q = welt([gl.o[0], -gl.o[1], 0]); s.holes.push(new THREE.Path().absarc(q[0] * MM, q[1] * MM, 0.065, 0, Math.PI * 2, true)) }
    const g = new THREE.ExtrudeGeometry(s, { depth: pl.dicke * MM, bevelEnabled: false, curveSegments: 32 })
    g.rotateX(-Math.PI / 2); g.translate(0, (pl.oberkante - pl.dicke) * MM, 0); planarUV(g, tileFor('beton')[0]); g.userData.uvMeter = true
    const m = new THREE.Mesh(g, hausMat.beton); m.receiveShadow = true; scene.add(m)
    const bb = new THREE.Box3().setFromObject(m)
    look.terrain(-0.12, { cx: (bb.min.x + bb.max.x) / 2, cz: (bb.min.z + bb.max.z) / 2, w: bb.max.x - bb.min.x, d: bb.max.z - bb.min.z })
  }

  /* ── Teile des Details ── */
  const OBJ = new Map(), pickables = []
  const geos = new Map()
  const geoVon = (name) => {
    if (geos.has(name)) return geos.get(name)
    const q = daten.geo[name], p16 = new Int16Array(bytes(q.p)), pos = new Float32Array(p16.length)
    for (let i = 0; i < pos.length; i++) pos[i] = p16[i] * q.s
    let g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setIndex(new THREE.BufferAttribute(new Uint16Array(bytes(q.i)), 1))
    g = toCreasedNormals(g, THREE.MathUtils.degToRad(32))
    g.scale(MM, MM, MM)
    geos.set(name, g)
    return g
  }
  /** Gipskarton: stehende Platte mit runden und eckigen Ausschnitten oder liegender Streifen (3D-Builds-Achsen, mm) */
  const platte = ({ t, y, z, loch }) => {
    const s = new THREE.Shape([[t[0], z[0]], [t[1], z[0]], [t[1], z[1]], [t[0], z[1]]].map(([a, b]) => new THREE.Vector2(a * MM, b * MM)))
    for (const [a, h, d, hoch] of loch) {
      s.holes.push(hoch == null ? new THREE.Path().absarc(a * MM, h * MM, d * MM / 2, 0, Math.PI * 2, true)
        : new THREE.Path([[-1, -1], [-1, 1], [1, 1], [1, -1]].map(([i, j]) => new THREE.Vector2((a + i * d / 2) * MM, (h + j * hoch / 2) * MM))))
    }
    // Umriss in (t, z), Dicke nach hinten: (x, y, z) der Extrusion → (t, −y, z)
    return new THREE.ExtrudeGeometry(s, { depth: (y[1] - y[0]) * MM, bevelEnabled: false, curveSegments: 24 }).rotateX(Math.PI / 2).translate(0, y[1] * MM, 0)
  }
  const neuesTeil = (id, mesh, info, annahme) => {
    const g = new THREE.Group()
    for (const m of [].concat(mesh)) { m.castShadow = m.receiveShadow = true; m.userData.owner = g; pickables.push(m); g.add(m) }
    g.userData = { id, info: { letter: annahme ? '≈' : '·', name: info.name, material: info.material || '', size: annahme ? 'Annahme, noch nicht im Revit-Modell' : 'aus dem Revit-Modell' }, annahme: !!annahme }
    scene.add(g); OBJ.set(id, g)
    return g
  }
  for (const t of daten.teile) {
    // Achsen des Teils (z, x) in 3D-Builds-Koordinaten, dann ins Haus
    const z = V(t.z).normalize(), x = V(t.x), y = z.clone().cross(x).normalize()
    x.copy(y.clone().cross(z)).normalize()
    const lage = MW.clone().multiply(new THREE.Matrix4().makeBasis(x, y, z).setPosition(V(t.o).multiplyScalar(MM)))
    let mesh
    if (t.quader) { // Kantholz b × t × h, Ursprung vorne links unten
      const [b, tief, h] = t.quader
      const mat = new THREE.MeshStandardMaterial({ roughness: 0.9 }); mat.userData.kind = 'kvh'
      const geo = gefast(b * MM, tief * MM, h * MM, tileFor('kvh'))
      geo.translate(b * MM / 2, -tief * MM / 2, h * MM / 2); geo.userData.uvMeter = true
      mesh = new THREE.Mesh(geo, mat)
    } else if (t.platte) mesh = new THREE.Mesh(platte(t.platte), new THREE.MeshStandardMaterial(STOFF.gips))
    else mesh = new THREE.Mesh(geoVon(t.geo), new THREE.MeshStandardMaterial(STOFF[stoffVon(t)]))
    mesh.applyMatrix4(lage)
    neuesTeil(t.id, mesh, { name: t.name, material: t.produkt }, t.annahme)
  }

  /* Installationselemente: Netz aus Revit, in Einzelteile zerlegt und nach Lage und Größe eingefärbt */
  for (const b of exp.bauteile.filter((x) => x.modul === modul && x.gruppe === 'gestell' && x.mesh)) {
    const v = b.mesh.v, f = b.mesh.f, key = new Map(), par = []
    const wurzel = (a) => { while (par[a] !== a) { par[a] = par[par[a]]; a = par[a] } return a }
    const nr = []
    for (let i = 0; i < v.length; i += 3) {
      const k = `${Math.round(v[i])},${Math.round(v[i + 1])},${Math.round(v[i + 2])}`
      if (!key.has(k)) { key.set(k, par.length); par.push(par.length) }
      nr.push(key.get(k))
    }
    for (let i = 0; i < f.length; i += 3) { par[wurzel(nr[f[i + 1]])] = wurzel(nr[f[i]]); par[wurzel(nr[f[i + 2]])] = wurzel(nr[f[i]]) }
    const teile = new Map()
    for (let i = 0; i < f.length; i += 3) { const w = wurzel(nr[f[i]]); if (!teile.has(w)) teile.set(w, []); teile.get(w).push(f[i], f[i + 1], f[i + 2]) }
    const meshes = [], mats = {}
    for (const idx of teile.values()) {
      const pos = new Float32Array(idx.length * 3), box = new THREE.Box3(), q = new THREE.Vector3()
      idx.forEach((n, i) => { q.set(v[3 * n], v[3 * n + 1], v[3 * n + 2]); box.expandByPoint(q); P([q.x, q.y, q.z]).toArray(pos, 3 * i) })
      const s = box.getSize(new THREE.Vector3())
      // Anschlussbögen kommen als eigene Teile aus 3D Builds
      if ((s.x > 40 && s.x < 60 && s.y > 100 && s.z > 90 && s.z < 120) || (s.x > 250 && s.x < 300 && s.y > 120 && s.z > 80 && s.z < 110)) continue
      const art = s.x < 12 && s.y > 100 ? 'zink' : s.x < 32 && s.z < 60 && s.y > 60 ? 'messing' : (s.x > 400 && s.z > 150 && s.z < 260) || (s.x > 200 && s.x < 260) || (s.y > 100 && s.z > 300 && s.x < 100) ? 'kasten' : 'rahmen'
      let g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3))
      g = toCreasedNormals(g, THREE.MathUtils.degToRad(35))
      if (!mats[art]) mats[art] = new THREE.MeshStandardMaterial({ ...STOFF[art], side: THREE.DoubleSide })
      meshes.push(new THREE.Mesh(g, mats[art]))
    }
    neuesTeil(b.id, meshes, { name: b.name, material: 'Geberit' }, false)
  }

  /* Schrauben: je Art ein InstancedMesh, jede fährt entlang ihrer Achse ein */
  const schrauben = new Map()
  for (const art of new Set(daten.schrauben.map((s) => s[7]))) {
    const l = daten.schrauben.filter((s) => s[7] === art).sort((a, b) => a[0] - b[0] || b[2] - a[2])
    const d = l[0][6] * MM, len = Math.hypot(l[0][3] - l[0][0], l[0][4] - l[0][1], l[0][5] - l[0][2]) * MM
    // Senkkopf bündig: Oberseite bei y = 0, Spitze bei −len
    const pr = [[0, 0.0004], [d * 1.05, 0.0004], [d * 1.05, 0], [d * 0.5, -d * 0.75], [d * 0.5, -len + d * 1.5], [0, -len]].map(([x, y]) => new THREE.Vector2(x, y))
    const im = new THREE.InstancedMesh(new THREE.LatheGeometry(pr.reverse(), 12), new THREE.MeshStandardMaterial({ ...STOFF[art === 'riegel' ? 'zink' : 'schraube'], side: THREE.DoubleSide }), l.length)
    im.castShadow = true; im.frustumCulled = false; scene.add(im)
    const sitz = l.map((s) => {
      const a = P(s.slice(0, 3)), e = P(s.slice(3, 6)), dir = e.clone().sub(a).normalize()
      return { a, dir, q: new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, -1, 0), dir) }
    })
    schrauben.set(art, { im, sitz, len, s: Infinity, dauer: 0, takt: 0 })
  }
  look.upgrade(scene)

  /* ── Drehbuch aus den Daten ── */
  const phases = [], tracks = []
  let t0 = 0
  for (const s of daten.schritte) {
    const ph = { step: s.nr, titel: s.titel, text: s.text, s, t0, kam: s.kam }
    let t = t0 + (phases.length ? KAMERA : 0.4) + 0.2
    for (const b of s.bewegungen) {
      const schub = V(b.schub), von = V(b.von).normalize(), biegsam = b.teile.some((id) => (s.biegsam || []).includes(id))
      if (biegsam) schub.y -= 16 // biegsames Rohr: vor den offenen Schellen absenken, dann hineindrücken
      const geschoben = schub.lengthSq() > 0
      const weit = b.teile.some((id) => /^gk/.test(id)) ? 800 : b.teile.some((id) => /^(ab0|tk01|tw01|tk04)/.test(id)) ? 700 : 260
      b.teile.forEach((id, i) => {
        if (!OBJ.has(id)) return
        const start = t + i * (b.teile.length > 1 ? 0.45 : 0)
        tracks.push({ obj: OBJ.get(id), s: start, ein: 0.4, weg: 1.1, schieb: geschoben ? 0.8 : 0,
          a: richtung(schub.clone().addScaledVector(von, weit).toArray()).multiplyScalar(MM), b: richtung(schub.toArray()).multiplyScalar(MM), ph })
      })
      const n = b.teile.length
      t += (n > 1 ? (n - 1) * 0.45 : 0) + 0.4 + 1.1 + (geschoben ? 0.8 : 0) + (s.bewegungen.length > 6 ? -0.9 : 0.1)
    }
    if (s.bewegungen.length > 6) t += 1
    for (const art of s.schrauben || []) {
      const k = schrauben.get(art); k.s = t + 0.2; k.takt = Math.min(0.12, 3.5 / k.sitz.length); k.dauer = 0.5
      t += 0.2 + k.takt * k.sitz.length + k.dauer
    }
    ph.t1 = Math.max(t, t0 + 2.2) + 1.8 + Math.min(3.5, s.text.length / 60)
    t0 = ph.t1; phases.push(ph)
  }
  const TOTAL = t0
  const nummern = [...new Set(phases.map((p) => p.step))]
  const steps = nummern.map((nr) => {
    const l = phases.filter((p) => p.step === nr)
    return { nr, t0: l[0].t0, t1: l[l.length - 1].t1 }
  })
  for (const p of phases) {
    p.fahnen = (p.s.fahnen || []).map((f) => ({ an: welt(f.an), text: f.text, chip: f.annahme ? '≈' : undefined }))
  }

  /* ── Zustand ── */
  const state = { t: 0, playing: false, speed: 1, free: false, selected: null, range: [0, TOTAL], annahmen: false }
  const glow = new THREE.Color('#c4832a')
  const setzeBild = (obj, op, leuchten) => {
    obj.visible = op > 0.003
    for (const m of obj.children) {
      const mat = m.material, durch = op < 0.999
      mat.opacity = op; mat.depthWrite = op > 0.9
      if (mat.transparent !== durch) { mat.transparent = durch; mat.needsUpdate = true }
      if (!mat.userData.farbe) mat.userData.farbe = mat.color.clone()
      mat.color.copy(state.annahmen && obj.userData.annahme ? ORANGE : mat.userData.farbe)
      const sel = state.selected === obj
      mat.emissive.copy(glow); mat.emissiveIntensity = sel ? 0.5 : 0.35 * leuchten
    }
  }
  const phaseBei = () => { let p = phases[0]; for (const q of phases) if (state.t >= q.t0 && q.t0 < state.range[1] - 1e-6) p = q; return p }

  // Wand ausblenden, wenn sie zwischen Kamera und Einbau steht
  const ray = new THREE.Ray(), tmp = new THREE.Vector3()
  const ziele = [[300, 400, 200], [1550, 400, 600], [2900, 400, 200], [300, 400, 1100], [2900, 400, 1100]].map(P)
  function sichtFrei() {
    const alles = phaseBei().s.haus && !state.free && state.t < phaseBei().t1 // Überblick: ganzes Haus zeigen
    for (const w of waende) {
      if (w.id === H.wand) continue
      if (alles) { w.gruppe.visible = true; continue }
      const drin = w.box.containsPoint(camera.position)
      w.gruppe.visible = !drin && !ziele.some((z) => {
        ray.origin.copy(camera.position); ray.direction.copy(z).sub(camera.position)
        const l = ray.direction.length(); ray.direction.normalize()
        return ray.intersectBox(w.box, tmp) && tmp.distanceTo(camera.position) < l - 0.02
      })
    }
  }

  function emit() {
    if (!hooks.onFrame) return
    const p = phaseBei()
    hooks.onFrame({ t: state.t, playing: state.playing, free: state.free, phase: { text: p.text, titel: p.titel, step: p.step, lage: 'im Bad des Bungalows' }, tag: null,
      selected: state.selected ? state.selected.userData.info : null })
  }
  const M4 = new THREE.Matrix4(), EINS = new THREE.Vector3(1, 1, 1), NULL = new THREE.Matrix4().makeScale(0, 0, 0)
  function apply() {
    const t = state.t, p = phaseBei(), glas = p.s.glas ? ease((t - p.t0) / 1.2) : 0
    const bewegt = new Set()
    for (const tr of tracks) {
      bewegt.add(tr.obj)
      const k1 = ease((t - tr.s - tr.ein) / tr.weg), k2 = tr.schieb ? ease((t - tr.s - tr.ein - tr.weg) / tr.schieb) : 0
      // erst heran (a → b), dann in die Endlage schieben (b → 0)
      tr.obj.position.copy(tr.a).lerp(tr.b, k1).addScaledVector(tr.b, -k2)
      const ende = tr.s + tr.ein + tr.weg + tr.schieb
      let op = ease((t - tr.s) / tr.ein)
      if (glas && /^gk/.test(tr.obj.userData.id)) op = 1 - 0.94 * glas
      const zeigen = p.s.zeigen.includes(tr.obj.userData.id) ? 0.5 + 0.5 * Math.sin((t - p.t0) * 4) : 0
      setzeBild(tr.obj, op, t < tr.s ? 0 : t < ende ? 1 : Math.max(zeigen, clamp(1 - (t - ende) / 0.9)))
    }
    for (const o of OBJ.values()) if (!bewegt.has(o)) setzeBild(o, 1, 0)
    for (const [art, k] of schrauben) {
      k.im.visible = t >= k.s && !(glas > 0.5 && art !== 'riegel')
      if (!k.im.visible) continue
      k.sitz.forEach((s, i) => {
        const x = ease((t - k.s - i * k.takt) / k.dauer)
        k.im.setMatrixAt(i, x <= 0 ? NULL : M4.compose(tmp.copy(s.a).addScaledVector(s.dir, -(1 - x) * k.len * 1.05), s.q, EINS))
      })
      k.im.instanceMatrix.needsUpdate = true
      const f = k.im.material.userData.farbe || (k.im.material.userData.farbe = k.im.material.color.clone())
      k.im.material.color.copy(state.annahmen ? ORANGE : f)
    }
    if (!state.free) {
      const vor = phases[Math.max(0, phases.indexOf(p) - 1)], k = p.t0 <= state.range[0] + 1e-6 ? 1 : ease((t - p.t0) / KAMERA)
      camera.position.copy(P(vor.kam[0])).lerp(P(p.kam[0]), k); controls.target.copy(P(vor.kam[1])).lerp(P(p.kam[1]), k)
      camera.lookAt(controls.target)
    }
    const da = t - p.t0 > KAMERA * 0.8 || p.t0 <= state.range[0] + 1e-6
    overlay.set('p' + phases.indexOf(p) + da, { fahnen: da ? p.fahnen : [] })
    emit()
  }

  /* ── Eingaben ── */
  controls.addEventListener('start', () => { state.free = true; if (hooks.onUserCamera) hooks.onUserCamera(); emit() })
  const rc = new THREE.Raycaster(), ptr = new THREE.Vector2()
  let down = null
  const onDown = (e) => { down = [e.clientX, e.clientY] }
  const onUp = (e) => {
    const d = down; down = null
    if (!d || Math.hypot(e.clientX - d[0], e.clientY - d[1]) > 6) return
    const r = renderer.domElement.getBoundingClientRect()
    ptr.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1); rc.setFromCamera(ptr, camera)
    const hit = rc.intersectObjects(pickables.filter((m) => m.userData.owner.visible && m.material.opacity > 0.4), false)[0]
    state.selected = hit ? hit.object.userData.owner : null
    apply()
  }
  renderer.domElement.addEventListener('pointerdown', onDown)
  renderer.domElement.addEventListener('pointerup', onUp)

  function resize() {
    const w = container.clientWidth, h = container.clientHeight
    if (!w || !h) return
    renderer.setSize(w, h, false); look.setSize(w, h); ruhe.setSize(w, h); camera.aspect = w / h
    // Waagerechter Bildausschnitt bleibt auch im Hochformat erhalten
    const quer = 2 * Math.atan(Math.tan(THREE.MathUtils.degToRad(44 / 2)) * 1.5)
    camera.fov = camera.aspect >= 1.5 ? 44 : Math.min(74, THREE.MathUtils.radToDeg(2 * Math.atan(Math.tan(quer / 2) / camera.aspect)))
    camera.updateProjectionMatrix()
  }
  const ro = new ResizeObserver(resize); ro.observe(container)
  /** Fingerabdruck des Bildes: ändert er sich, bewegt sich etwas und das Ruhebild beginnt von vorn */
  let abdruck = '', still = 0
  function stand() {
    const z = [...camera.position.toArray(), ...camera.quaternion.toArray(), camera.fov, look.geladen]
    for (const o of OBJ.values()) { const m = o.children[0].material; z.push(o.position.x + 3 * o.position.y + 7 * o.position.z, m.opacity, m.emissiveIntensity, m.color.r) }
    for (const w of waende) z.push(+w.gruppe.visible)
    for (const k of schrauben.values()) z.push(k.im.visible ? clamp((state.t - k.s) / (k.takt * k.sitz.length + k.dauer)) : -1)
    return z.map((x) => x.toFixed(4)).join()
  }
  function zeichne() {
    camera.updateMatrixWorld(); sichtFrei()
    const s = stand()
    if (s !== abdruck) { abdruck = s; still = 0; ruhe.neustart() } else still++
    if (!ruhe.fertig) {
      if (ruhe.deckung < 1) look.render()
      if (still > 1) { ruhe.schritt(camera.position.distanceTo(controls.target)); ruhe.render() }
    }
    overlay.render()
  }

  let raf = 0, last = performance.now(), alive = true
  function loop(now) {
    if (!alive) return
    const dt = Math.min(0.05, (now - last) / 1000); last = now
    if (state.playing) {
      state.t = Math.min(state.range[1], state.t + dt * state.speed)
      if (state.t >= state.range[1]) state.playing = false
      apply()
    }
    if (state.free) controls.update()
    zeichne()
    raf = requestAnimationFrame(loop)
  }
  resize(); apply()
  raf = requestAnimationFrame(loop)

  return {
    TOTAL,
    quality,
    steps,
    phases: phases.map((p) => ({ t0: p.t0, t1: p.t1, step: p.step, text: p.titel })),
    setRange(nrn) {
      const sel = steps.filter((s) => nrn.includes(s.nr))
      state.range = sel.length ? [Math.min(...sel.map((s) => s.t0)), Math.max(...sel.map((s) => s.t1))] : [0, TOTAL]
      state.t = state.range[0]; state.free = false; state.selected = null; apply()
      return state.range
    },
    get range() { return state.range },
    get annahmen() { return state.annahmen },
    setAnnahmen(an) { state.annahmen = an; apply() },
    play() {
      if (state.t >= state.range[1] - 0.01) { state.t = state.range[0]; state.free = false }
      state.playing = true; last = performance.now(); emit()
    },
    pause() { state.playing = false; emit() },
    seek(t) { state.t = Math.max(state.range[0], Math.min(state.range[1], t)); state.free = false; apply() },
    setSpeed(s) { state.speed = s },
    follow() { state.free = false; apply() },
    /** nur für Tests: Zeitpunkt setzen und sofort zeichnen */
    renderAt(t, bilder = 1) { state.t = t; apply(); for (let i = 0; i < bilder; i++) zeichne() },
    dispose() {
      alive = false; cancelAnimationFrame(raf); ro.disconnect(); controls.dispose(); overlay.dispose(); ruhe.dispose()
      renderer.domElement.removeEventListener('pointerdown', onDown)
      renderer.domElement.removeEventListener('pointerup', onUp)
      scene.traverse((o) => {
        if (o.geometry) o.geometry.dispose()
        if (o.material) [].concat(o.material).forEach((m) => m.dispose())
      })
      look.dispose(); renderer.dispose(); renderer.forceContextLoss(); renderer.domElement.remove()
    },
  }
}
