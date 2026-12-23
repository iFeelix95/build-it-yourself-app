/**
 * Realistischer Look für die 3D-Szenen (Echtzeit, bleibt voll interaktiv).
 *
 * Was sich ändert, ist nur Licht und Oberfläche – die Geometrie bleibt 1:1 aus dem Revit-Export
 * (docs/animation-regeln.md: nichts erfinden). Bausteine:
 *  - HDRI-Umgebung (Poly Haven „Meadow 2“, CC0): Himmel, Umgebungslicht, Spiegelungen auf Stahl
 *  - Sonne in Richtung der Sonne im HDRI, weiche Schatten
 *  - PBR-Texturen (Poly Haven, CC0) mit Normal- und Rauheitsmap, im echten Maßstab (Meter) auf die Bauteile gelegt,
 *    Maserung entlang der Bauteilachse. Holzfaser und Klemmfilz sind prozedural erzeugt (docs/look-texturen.md)
 *  - Kontaktschatten (GTAO), nur in der Stufe „Hoch“
 *
 * Qualität: 'hoch' (Desktop) | 'normal' (Handy/Tablet, schwache Geräte). Automatisch gewählt,
 * überschreibbar per Schalter in der Animation (localStorage) oder URL ?q=hoch|normal.
 * Vergleich mit dem alten Look: URL ?look=alt oder #look-alt.
 */
import * as THREE from 'three'
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js'
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js'
import { GTAOPass } from 'three/examples/jsm/postprocessing/GTAOPass.js'
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js'
import { asset } from '../utils/asset'
import { createRuhebild } from './ruhebild'
import { createBildrate } from './bildrate'

/** Wände mit dem neuen Look: erst W1 (Felix 18.12.2026), seit 21.12.2026 alle Wände W1, W2 … */
export const LOOK_WAENDE = /^W\d+$/
/** weitere Szenen mit dem neuen Look (Decke + Dach, 21.12.2026) */
export const LOOK_SZENEN = ['dach', 'vorwand']

const KEY = 'biy-3d-qualitaet'
const params = () => { try { return new URLSearchParams(window.location.search) } catch { return new URLSearchParams() } }

/** automatisch: Handy/Tablet oder schwache CPU → 'normal', sonst 'hoch' */
export function autoQuality() {
  const coarse = typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches
  const ipad = /Mac/.test(navigator.platform || '') && navigator.maxTouchPoints > 1 // iPadOS meldet sich als Mac, mit Trackpad auch ohne 'coarse'
  const weak = (navigator.hardwareConcurrency || 8) <= 4 || (navigator.deviceMemory || 8) <= 4
  return coarse || ipad || weak ? 'normal' : 'hoch'
}
export function getQuality() {
  const q = params().get('q')
  if (q === 'hoch' || q === 'normal') return q
  try { const s = localStorage.getItem(KEY); if (s === 'hoch' || s === 'normal') return s } catch { /* privat */ }
  return autoQuality()
}
export function setQuality(q) { try { localStorage.setItem(KEY, q) } catch { /* privat */ } }

/** gelernte Stufe je Szenengröße: der nächste Schritt fängt nicht wieder ruckelnd von vorn an */
const gelernt = new Map()
/** Bildrate anzeigen: URL #fps oder ?fps (private Vorschau setzt window.__BIY_FPS) · Stufe festhalten: ?stufe=0…3 */
const zeigeRate = () => typeof window !== 'undefined' && (window.__BIY_FPS || window.location.hash === '#fps' || params().has('fps'))
const festeStufe = () => { const s = params().get('stufe'); return /^[0-3]$/.test(s || '') ? Number(s) : null }

/** Look für ein Modul: null = alter Look */
export function lookFor(modul) {
  if (params().get('look') === 'alt' || (typeof location !== 'undefined' && location.hash === '#look-alt')) return null
  return LOOK_WAENDE.test(modul || '') || LOOK_SZENEN.includes(modul) ? getQuality() : null
}

/* ── Umgebung ── */
const ENV = {
  licht: '/env/meadow_2_licht_1k.jpg', // fürs Umgebungslicht: Boden entsättigt, Weißabgleich, Sonne gekappt (kommt als DirectionalLight)
  bg: { hoch: '/env/meadow_2_8k.jpg', normal: '/env/meadow_2_4k.jpg' },
  bgScale: 4, // JPGs enthalten linear/4 (sRGB-kodiert) → Faktor 4 = wieder linear
  sun: { u: 0.6003, v: 0.3501 }, // hellster Punkt im HDRI (Bildkoordinaten)
  radius: 350, // Himmelskugel (m), wandert mit der Kamera mit → wirkt unendlich weit weg
}
/** Richtung zur Sonne im unrotierten HDRI (three: u = atan2(z, x) / 2π + 0.5, v = asin(y) / π + 0.5) */
function hdriSunDir() {
  const phi = (ENV.sun.u - 0.5) * 2 * Math.PI, el = (0.5 - ENV.sun.v) * Math.PI
  return new THREE.Vector3(Math.cos(el) * Math.cos(phi), Math.sin(el), Math.cos(el) * Math.sin(phi))
}

/* ── Texturen: Name → Dateien, Kachelgröße (m) quer/längs zur Maserung ── */
const SETS = {
  kvh: { files: 'kvh', hi: true, tile: [0.45, 1.6], color: 0xffffff, rough: 1 },
  osb: { files: 'osb', hi: true, tile: [2.5, 2.5], color: 0xffffff, rough: 1 },
  hfu: { files: 'hfu', hi: false, tile: [0.6, 0.6], color: 0xffffff, rough: 1, normalScale: 0.8 },
  wolle: { files: 'wolle', hi: false, tile: [0.6, 0.6], color: 0xffffff, rough: 1, noRoughMap: true, normalScale: 1.2 },
  beton: { files: 'beton', hi: true, tile: [2, 2], color: 0xffffff, rough: 1 },
  rasen: { files: 'rasen', hi: false, tile: [2, 2], color: 0xffffff, rough: 1, noRoughMap: true },
  kies: { files: 'kies', hi: false, tile: [2.48, 2.48], color: 0xffffff, rough: 1, noRoughMap: true },
}

/** Kachelgröße (m) einer Textur: [quer, längs zur Maserung] – für Szenen, die ihre UVs selbst setzen */
export function tileFor(kind) { const s = SETS[kind === 'helfer' ? 'kvh' : kind]; return s ? s.tile : [1, 1] }

/** Pseudo-Zufall (reproduzierbar) für den Versatz der Texturen je Bauteil */
export function rnd(seed) { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296) }

/**
 * Würfel-UVs im echten Maßstab: jede Fläche bekommt Koordinaten in Metern / Kachelgröße,
 * die Maserung (Bild-V) läuft entlang der längsten Kante des Bauteils.
 */
export function boxUV(geo, tile, r) {
  const p = geo.parameters
  if (!p || p.width == null) return
  const dims = [p.width, p.height, p.depth]
  const g = dims.indexOf(Math.max(...dims))
  const pos = geo.attributes.position, nrm = geo.attributes.normal, uv = geo.attributes.uv
  const off = [r(), r()]
  for (let i = 0; i < uv.count; i++) {
    const n = [Math.abs(nrm.getX(i)), Math.abs(nrm.getY(i)), Math.abs(nrm.getZ(i))]
    const ax = n.indexOf(Math.max(...n))
    const pl = [0, 1, 2].filter((a) => a !== ax)
    const va = pl.includes(g) ? g : pl[1], ua = pl.find((a) => a !== va)
    uv.setXY(i, pos.getComponent(i, ua) / tile[0] + off[0], pos.getComponent(i, va) / tile[1] + off[1])
  }
  uv.needsUpdate = true
}

/** Planare UVs in Metern für beliebige Körper (z. B. Bodenplatte als Extrusion): Projektion je nach Flächennormale */
export function planarUV(geo, tile) {
  const g = geo.index ? geo.toNonIndexed() : geo
  if (g !== geo) geo.copy(g)
  geo.computeVertexNormals()
  const pos = geo.attributes.position, nrm = geo.attributes.normal, uv = geo.attributes.uv
  for (let i = 0; i < uv.count; i++) {
    const nx = Math.abs(nrm.getX(i)), ny = Math.abs(nrm.getY(i)), nz = Math.abs(nrm.getZ(i))
    const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i)
    if (ny >= nx && ny >= nz) uv.setXY(i, x / tile, z / tile)
    else if (nx >= nz) uv.setXY(i, z / tile, y / tile)
    else uv.setXY(i, x / tile, y / tile)
  }
  uv.needsUpdate = true
}

/** GTAO ohne durchsichtige Dinge (ein-/ausblendende Bauteile, markierte Bereiche) und ohne Himmel */
class SceneAO extends GTAOPass {
  _overrideVisibility() {
    const cache = this._visibilityCache
    this.scene.traverse((o) => {
      if (!o.visible) return
      const m = o.material
      const hide = o.isPoints || o.isLine || o.isLine2 || o.userData.noAO ||
        (o.isMesh && m && !Array.isArray(m) && ((m.transparent && m.opacity < 0.95) || m.isMeshBasicMaterial))
      if (hide) { o.visible = false; cache.push(o) }
    })
  }
}

/** Kachelmuster auf großen Flächen brechen: Textur zusätzlich in zwei größeren, versetzten Maßstäben mischen */
function antiTile(m) {
  m.onBeforeCompile = (sh) => {
    sh.fragmentShader = sh.fragmentShader.replace('#include <map_fragment>', `
      vec4 t1 = texture2D( map, vMapUv );
      vec4 t2 = texture2D( map, vMapUv * 0.237 + vec2( 0.37, 0.11 ) );
      vec4 t3 = texture2D( map, vMapUv * 0.043 + vec2( 0.71, 0.53 ) );
      float l3 = dot( t3.rgb, vec3( 0.333 ) ) / max( 0.05, dot( t1.rgb + t2.rgb, vec3( 0.1667 ) ) );
      vec4 sampledDiffuseColor = vec4( mix( t1.rgb, t2.rgb, 0.45 ) * clamp( 0.65 + 0.35 * l3, 0.6, 1.35 ), t1.a );
      diffuseColor *= sampledDiffuseColor;`)
  }
  m.customProgramCacheKey = () => 'antiTile'
}

/** Weiche Kante als Alpha-Textur: rund (Kreis) oder rechteckig */
function fadeTex(kind, inner) {
  const n = 256, c = document.createElement('canvas'); c.width = c.height = n
  const g = c.getContext('2d'), img = g.createImageData(n, n)
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const u = (x + 0.5) / n * 2 - 1, v = (y + 0.5) / n * 2 - 1
    const d = kind === 'rund' ? Math.hypot(u, v) : Math.max(Math.abs(u), Math.abs(v))
    let a = 1 - Math.min(1, Math.max(0, (d - inner) / (1 - inner)))
    a = a * a * (3 - 2 * a)
    const i = (y * n + x) * 4; img.data[i] = img.data[i + 1] = img.data[i + 2] = Math.round(a * 255); img.data[i + 3] = 255
  }
  g.putImageData(img, 0, 0)
  const t = new THREE.CanvasTexture(c); t.channel = 1
  return t
}

/**
 * Look aufbauen. Ruft man nach dem Aufbau der Szene `upgrade()` auf, werden alle Materialien mit
 * `userData.kind` auf PBR umgestellt und ihre Würfel-UVs in echten Maßstab gesetzt.
 * @param {{ renderer, scene, camera, sun, hemi, quality: 'hoch'|'normal', azimuth: number }} o
 *        azimuth = gewünschte Himmelsrichtung der Sonne in der Szene (atan2(z, x), rad)
 */
export function createLook({ renderer, scene, camera, sun, hemi, quality, azimuth }) {
  const hoch = quality === 'hoch'
  const disposables = []
  const loader = new THREE.TextureLoader()
  const aniso = Math.min(hoch ? 8 : 4, renderer.capabilities.getMaxAnisotropy())
  const cache = new Map()
  let geladen = 0
  function load(path, srgb) {
    if (cache.has(path)) return cache.get(path)
    const t = loader.load(asset(path), () => { geladen++ })
    t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = aniso
    if (srgb) t.colorSpace = THREE.SRGBColorSpace
    cache.set(path, t); disposables.push(t)
    return t
  }
  function set(kind) {
    const s = SETS[kind], res = hoch && s.hi ? '2k' : '1k'
    return {
      map: load(`/textures/${s.files}_diff_${res}.jpg`, true),
      normalMap: load(`/textures/${s.files}_nor_${res}.jpg`, false),
      roughnessMap: s.noRoughMap ? null : load(`/textures/${s.files}_rough.jpg`, false),
    }
  }

  /* Renderer */
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, hoch ? 2 : 1.5))
  renderer.toneMapping = THREE.ACESFilmicToneMapping
  renderer.toneMappingExposure = 1.0
  renderer.shadowMap.type = THREE.PCFShadowMap // PCFSoft ist in three r18x veraltet; weich über shadow.radius
  scene.fog = null

  /* Umgebung: HDRI drehen, bis die Sonne aus der gewünschten Richtung kommt */
  const sd = hdriSunDir()
  const rotY = Math.atan2(sd.z, sd.x) - azimuth // R_y(θ) dreht den Azimut um −θ
  const sunDir = sd.clone().applyAxisAngle(new THREE.Vector3(0, 1, 0), rotY)
  scene.environmentRotation.set(0, rotY, 0)
  scene.environmentIntensity = 1.35 * ENV.bgScale
  const pmrem = new THREE.PMREMGenerator(renderer)
  loader.load(asset(ENV.licht), (img) => {
    img.colorSpace = THREE.SRGBColorSpace; img.mapping = THREE.EquirectangularReflectionMapping
    const env = pmrem.fromEquirectangular(img).texture
    img.dispose(); pmrem.dispose()
    if (disposed) { env.dispose(); return }
    scene.environment = env; disposables.push(env); geladen++
    if (hemi) { hemi.color.setHex(0xffffff); hemi.groundColor.setHex(0xb5a58c); hemi.intensity = 0.35 }
  })
  /* Hintergrund: HDRI auf einer Kugel um die Kamera (wie ein Foto in alle Richtungen, Horizont auf Augenhöhe).
     Keine Bodenprojektion (GroundedSkybox): die zieht die Wiese am Horizont zu einem verschmierten Band. */
  const big = renderer.capabilities.maxTextureSize >= 8192
  const bgTex = load(ENV.bg[hoch && big ? 'hoch' : 'normal'], true)
  bgTex.wrapS = THREE.RepeatWrapping; bgTex.wrapT = THREE.ClampToEdgeWrapping; bgTex.generateMipmaps = true
  const skyGeo = new THREE.SphereGeometry(ENV.radius, 96, 48); skyGeo.scale(1, 1, -1) // von innen sichtbar, gleiche Abbildung wie three-Equirect
  const sky = new THREE.Mesh(skyGeo, new THREE.MeshBasicMaterial({ map: bgTex, depthWrite: false, fog: false }))
  sky.material.color.setScalar(ENV.bgScale); sky.rotation.y = rotY
  sky.userData.noAO = true; sky.renderOrder = -10; sky.frustumCulled = false
  scene.add(sky)
  scene.background = null

  /* Sonne */
  sun.intensity = 4.2
  sun.color.setHex(0xfff2df)
  sun.shadow.mapSize.set(hoch ? 4096 : 2048, hoch ? 4096 : 2048)
  sun.shadow.normalBias = 0.02; sun.shadow.bias = -0.0002; sun.shadow.radius = hoch ? 2.5 : 1.5
  sun.shadow.map && sun.shadow.map.dispose(); sun.shadow.map = null
  /** Sonne auf die Mitte der Szene richten (Abstand d) */
  function aimSun(center, d) {
    sun.position.copy(center).addScaledVector(sunDir, d); sun.target.position.copy(center)
    sun.shadow.camera.far = d * 2; sun.shadow.camera.updateProjectionMatrix()
  }

  /* Gelände: Rasen bis an den Horizont der HDRI, Kies/Sand um die Platte (Baustelle), weiche Ränder */
  function terrain(y, rect) {
    const objs = []
    const R = 300 // reicht bis kurz vor den Horizont; der Rand blendet in die Wiese der HDRI über
    const gGeo = new THREE.CircleGeometry(R, 128)
    const uv = gGeo.attributes.uv, pos = gGeo.attributes.position, uv1 = new Float32Array(uv.count * 2)
    for (let i = 0; i < uv.count; i++) {
      uv1[2 * i] = uv.getX(i); uv1[2 * i + 1] = uv.getY(i)
      uv.setXY(i, pos.getX(i) / SETS.rasen.tile[0], pos.getY(i) / SETS.rasen.tile[1])
    }
    gGeo.setAttribute('uv1', new THREE.BufferAttribute(uv1, 2))
    const rasen = set('rasen')
    const gMat = new THREE.MeshPhysicalMaterial({ ...rasen, roughness: 1, specularIntensity: 0.25, transparent: true, alphaMap: fadeTex('rund', 0.25), depthWrite: true })
    gMat.normalScale.setScalar(0.8)
    antiTile(gMat)
    disposables.push(gMat.alphaMap)
    const g = new THREE.Mesh(gGeo, gMat); g.rotation.x = -Math.PI / 2
    g.position.set(rect.cx, y, rect.cz); g.receiveShadow = true; g.renderOrder = -2
    objs.push(g)
    // Kies/Sand: Rechteck um die Platte, 3 m Rand
    const m = 3, w = rect.w + 2 * m, d = rect.d + 2 * m
    const kGeo = new THREE.PlaneGeometry(w, d, 1, 1)
    const ku = kGeo.attributes.uv, kp = kGeo.attributes.position, ku1 = new Float32Array(ku.count * 2)
    for (let i = 0; i < ku.count; i++) {
      ku1[2 * i] = ku.getX(i); ku1[2 * i + 1] = ku.getY(i)
      ku.setXY(i, kp.getX(i) / SETS.kies.tile[0], kp.getY(i) / SETS.kies.tile[1])
    }
    kGeo.setAttribute('uv1', new THREE.BufferAttribute(ku1, 2))
    const kMat = new THREE.MeshPhysicalMaterial({ ...set('kies'), color: 0xe6e0d6, roughness: 1, specularIntensity: 0.35, transparent: true, alphaMap: fadeTex('eckig', 1 - (2 * m * 0.8) / Math.max(w, d)), depthWrite: true,
      polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 })
    disposables.push(kMat.alphaMap)
    const k = new THREE.Mesh(kGeo, kMat); k.rotation.x = -Math.PI / 2
    k.position.set(rect.cx, y + 0.002, rect.cz); k.receiveShadow = true; k.renderOrder = -1
    objs.push(k)
    objs.forEach((o) => { o.userData.terrain = true; scene.add(o) })
    return objs
  }

  /* Materialien umstellen */
  const tints = { helfer: 0xd8c8b0 } // Hilfsmittel (Stützen, Latten) etwas dunkler als KVH, damit man sie unterscheidet
  function upgrade(root) {
    const r = rnd(42)
    const seen = new Set()
    root.traverse((o) => {
      if (!o.isMesh || !o.material || Array.isArray(o.material)) return
      const m = o.material, kind = m.userData.kind
      if (!kind || !SETS[kind === 'helfer' ? 'kvh' : kind]) return
      const s = SETS[kind === 'helfer' ? 'kvh' : kind]
      if (o.geometry && o.geometry.userData.uvMeter) { /* UVs hat die Szene schon in Metern gesetzt */ }
      else if (o.geometry && o.geometry.type === 'BoxGeometry') boxUV(o.geometry, s.tile, r)
      else if (o.geometry && o.geometry.type === 'ExtrudeGeometry') planarUV(o.geometry, s.tile[0])
      if (seen.has(m)) return
      seen.add(m)
      Object.assign(m, set(kind === 'helfer' ? 'kvh' : kind))
      m.color.setHex(tints[kind] || s.color)
      m.roughness = s.rough; m.metalness = 0
      m.normalScale.setScalar(s.normalScale || 1)
      m.needsUpdate = true
    })
  }

  /* Bild: Hoch mit Kontaktschatten (GTAO), Normal direkt */
  let composer = null, ao = null
  if (hoch) {
    const rt = new THREE.WebGLRenderTarget(2, 2, { type: THREE.HalfFloatType, samples: 4 })
    composer = new EffectComposer(renderer, rt)
    composer.addPass(new RenderPass(scene, camera))
    ao = new SceneAO(scene, camera, 2, 2)
    ao.blendIntensity = 0.85
    ao.updateGtaoMaterial({ radius: 0.25, distanceExponent: 1.5, thickness: 1, scale: 1, samples: 16 })
    ao.updatePdMaterial({ lumaPhi: 10, depthPhi: 2, normalPhi: 3, radius: 6, rings: 2, samples: 16 })
    composer.addPass(ao)
    composer.addPass(new OutputPass())
  }
  let disposed = false

  /* Fotografisches Licht (Felix 23.12.2026): Raumlicht mit echtem Schatten, natürliche Farben, Ruhebild (ruhebild.js) */
  let ruhe = null, fokus = null, abdruck = 0, still = 0
  /* Bildrate: zu langsam → stufenweise einfacher (bildrate.js) */
  let rate = null, stufe = 0, takt = 0, umgebung = 1, schild = null, schildZeit = 0
  const dichte = renderer.getPixelRatio()
  const groesse = new THREE.Vector2()
  const mitComposer = () => composer && stufe === 0
  const echtzeit = () => { if (mitComposer()) composer.render(); else renderer.render(scene, camera) }
  function passeAn() {
    renderer.getSize(groesse)
    if (ruhe) ruhe.setSize(groesse.x, groesse.y)
    if (composer) { composer.setPixelRatio(renderer.getPixelRatio()); composer.setSize(groesse.x, groesse.y) }
  }
  function setzeStufe(s) {
    stufe = s
    renderer.setPixelRatio(Math.min(dichte, [dichte, 1.25, 1, 1][s]))
    sun.shadow.autoUpdate = hoch && s === 0; sun.shadow.needsUpdate = true
    ruhe.raumlicht(s < 3)
    scene.environmentIntensity = s < 3 ? umgebung : umgebung * ruhe.ersatz
    passeAn()
    abdruck = 0; still = 0
  }
  function zeigeSchild(jetzt) {
    if (!schild) {
      schild = document.createElement('div')
      schild.style.cssText = 'position:absolute;left:10px;top:10px;z-index:9;padding:6px 9px;border-radius:8px;background:rgba(0,0,0,.72);color:#fff;font:600 13px/1.45 ui-monospace,Menlo,monospace;white-space:pre;pointer-events:none'
      if (renderer.domElement.parentNode) renderer.domElement.parentNode.appendChild(schild)
    }
    if (jetzt - schildZeit < 400) return
    schildZeit = jetzt
    const w = rate.werte(), z = (x) => String(Math.round(x)).padStart(3)
    schild.textContent = (w ? `${z(w.jetzt)} Bilder/s\n${z(w.mittel)} im Mittel\n${z(w.langsam)} langsamste 5 %` : 'Bildrate: abspielen\noder drehen') +
      `\n${hoch ? 'HD' : 'SD'} · Stufe ${stufe} von 3`
  }
  const summen = new WeakMap() // je InstancedMesh: [Version, Summe]
  /** Fingerabdruck des Bildes: gleich = nichts bewegt sich, kein Teil blendet, keine Textur kam dazu */
  function stand() {
    let h = geladen
    const mix = (x) => { h = (Math.imul(h, 31) + Math.round(x * 2e4)) | 0 }
    const { position: p, quaternion: q } = camera
    mix(p.x); mix(p.y); mix(p.z); mix(q.x); mix(q.y); mix(q.z); mix(q.w); mix(camera.fov); mix(camera.aspect)
    const farbe = (m) => { mix(m.id); mix(m.opacity); if (m.color) { mix(m.color.r); mix(m.color.g); mix(m.color.b) } if (m.emissive) mix(m.emissiveIntensity * (m.emissive.r + m.emissive.g)) }
    scene.traverseVisible((o) => {
      if (o === sky || o.isLight) return
      mix(o.id); mix(o.position.x); mix(o.position.y); mix(o.position.z); mix(o.quaternion.x); mix(o.quaternion.y); mix(o.quaternion.z); mix(o.scale.x)
      if (o.geometry) { mix(o.geometry.id); mix(Math.min(o.geometry.drawRange.count, 1e6)) }
      if (Array.isArray(o.material)) o.material.forEach(farbe); else if (o.material) farbe(o.material)
      if (o.isInstancedMesh) {
        const a = o.instanceMatrix, alt = summen.get(o)
        if (!alt || alt[0] !== a.version) { let s = 0; for (let i = 0; i < a.array.length; i++) s += a.array[i] * (1 + (i % 97)); summen.set(o, [a.version, s]) }
        mix(summen.get(o)[1]); mix(o.count)
      }
    })
    return h
  }
  if (import.meta.env.DEV) window.__look = { sun, sunDir, scene, renderer, camera }
  return {
    quality,
    /** Zahl der fertig geladenen Bilder: ändert sie sich, sieht die Szene anders aus */
    get geladen() { return geladen },
    sunDir,
    aimSun,
    /**
     * Fotografisches Licht einschalten. Innen (Standard): Fensterlicht und zurückhaltende Farben. `draussen`: Sonne und Himmel
     * führen, die kräftigeren Farben bleiben.
     * @param {{ mitte: THREE.Vector3, umkreis: number, fenster: THREE.Vector3, himmel?: number, raumlicht?: number,
     *           belichtung?: number, draussen?: boolean, abstand?: () => number }} f abstand = Entfernung, auf die scharf gestellt wird
     */
    foto({ mitte, umkreis, fenster, draussen = false, himmel = draussen ? 0.75 : 0.25, raumlicht = draussen ? 1.5 : 3.6, belichtung = draussen ? 1 : 1.45, abstand }) {
      const vorherUmgebung = scene.environmentIntensity
      if (!draussen) renderer.toneMapping = THREE.AgXToneMapping
      renderer.toneMappingExposure = belichtung
      scene.environmentIntensity *= draussen ? 0.55 : 0.32
      umgebung = scene.environmentIntensity
      ruhe = createRuhebild({ renderer, scene, camera, sun, mitte, umkreis, fenster, himmel, raumlicht, genauer: hoch, bilder: hoch ? 128 : 72 })
      ruhe.ersatz = draussen ? vorherUmgebung / umgebung : 0.6 * vorherUmgebung / umgebung // ohne Raumlicht hellt der Himmel stärker auf
      fokus = abstand
      const fest = festeStufe(), key = `${quality}|${Math.round(umkreis)}`, start = fest ?? gelernt.get(key) ?? 0
      rate = createBildrate({ start, fest: fest !== null, wechsel: (s) => { gelernt.set(key, s); setzeStufe(s) } })
      if (start || !hoch) setzeStufe(start)
    },
    /** Hintergrund ohne Landschaft (Innenraum) */
    ohneHimmel(farbe) { sky.visible = false; scene.background = new THREE.Color(farbe) },
    terrain,
    upgrade,
    setSize(w, h) {
      if (ruhe) ruhe.setSize(w, h)
      abdruck = 0 // neue Größe leert das Bild: auf jeden Fall neu zeichnen
      if (!composer) return
      composer.setPixelRatio(renderer.getPixelRatio()); composer.setSize(w, h)
    },
    render() {
      sky.position.copy(camera.position)
      if (!ruhe) { if (composer) composer.render(); else renderer.render(scene, camera); return }
      camera.updateMatrixWorld()
      const s = stand()
      if (s !== abdruck) { abdruck = s; still = 0; ruhe.neustart() } else still++
      const jetzt = performance.now()
      rate.bild(jetzt, still === 0)
      if (zeigeRate()) zeigeSchild(jetzt)
      const sonne = still === 1 || stufe < 2 || ++takt % 2 === 0 // ab Stufe 2 Sonnenschatten nur jedes zweite Bild
      if (stufe === 3) { if (sonne) sun.shadow.needsUpdate = true; if (still <= 1) echtzeit(); return } // einfachste Stufe: ohne Ruhebild, bei Stillstand nichts zeichnen
      if (ruhe.fertig) return // Bild steht und ist fertig: nichts mehr zeichnen
      if (ruhe.deckung < 1) {
        // nie beide Schatten im selben bewegten Bild rechnen: so kostet das Raumlicht auf dem Tablet kaum zusätzliche Zeichenaufrufe
        const raum = ruhe.vorEchtzeit()
        if (sonne && (!raum || still > 0)) sun.shadow.needsUpdate = true
        echtzeit()
      }
      if (ruhe.blendetAus) ruhe.ausblenden()
      else if (still > 1) { ruhe.schritt(fokus ? fokus() : 3); ruhe.render() }
    },
    dispose() {
      disposed = true
      disposables.forEach((t) => t.dispose())
      if (ruhe) ruhe.dispose()
      if (schild) schild.remove()
      sky.geometry.dispose(); sky.material.dispose()
      if (composer) { composer.passes.forEach((p) => p.dispose && p.dispose()); composer.dispose() }
    },
  }
}
