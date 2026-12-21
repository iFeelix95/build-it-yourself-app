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
 *
 * Look (21.12.2026, wie W1): HDRI-Himmel, Sonne mit Schatten, PBR-Texturen im echten Maßstab (KVH, OSB, Holzfaser,
 * Beton), Metall mit Spiegelungen, Gelände. Holzteile werden von oben eingesetzt, Schrauben und Nägel entlang ihrer
 * Achse eingetrieben (Richtung aus Revit), statt nur eingeblendet zu werden. ?look=alt zeigt den alten Look.
 */
import * as THREE from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { catalog, formatMaterial } from '../data/catalog'
import { createLook, lookFor, tileFor, boxUV, rnd } from './look'
import { dachSchritte } from './roofPlan'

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
  const ids = dachSchritte(exp) // M3: Hülle; 21.12.: Bodenplatte und Aussteifung der Wände
  if (!ids.length) return []
  const byId = new Map(exp.schritte.map((s) => [s.id, s]))
  return ids.map((id) => byId.get(id)).filter(Boolean)
}

/* ── Material ── */
/** Textur-Art je Bauteil (look.js): Holzfaser, OSB oder Vollholz */
const kindOf = (b) => { const m = b.material || ''; return /^HFU/.test(m) ? 'hfu' : /^OSB/.test(m) ? 'osb' : 'kvh' }
/** Leichte Farbunterschiede je Bauteil (echtes KVH ist nie ganz gleich), Latten/Bretter sägerau etwas dunkler */
const TINT = { kvh: [0xffffff, 0xf6ecdc, 0xfbf4ea], latte: [0xe4d5bf, 0xdccbb2], osb: [0xffffff], hfu: [0xffffff] }
/**
 * Metall und Dachhaut je Rolle (M3-Rollen schon vorbereitet, Abstimmung mit Thread „Hülle dicht machen“ 21.12.):
 * Dachsteine ziegelrot, Bleche/Rinne Stahl beschichtet anthrazit, Kunststoff schwarz, Alu blank, Edelstahl/verzinkt.
 */
const OBERFLAECHE = {
  verzinkt: { color: '#b9bfc4', metalness: 0.85, roughness: 0.38 },
  edelstahl: { color: '#c8ccd0', metalness: 0.9, roughness: 0.26 },
  alu: { color: '#d3d6d9', metalness: 0.9, roughness: 0.3 },
  anthrazit: { color: '#3a3e42', metalness: 0.3, roughness: 0.5 },
  kunststoff: { color: '#1d1e20', metalness: 0, roughness: 0.6 },
  dachstein: { color: '#8f3d27', metalness: 0, roughness: 0.82 },
  weiss: { color: '#eceeee', metalness: 0, roughness: 0.45 },
  glas: { color: '#a9c4cc', metalness: 0.1, roughness: 0.05, opacity: 0.35 },
  dichtband: { color: '#3c3f42', metalness: 0, roughness: 0.9 },
  douglasie: { color: '#b98260', metalness: 0, roughness: 0.75 },
  latte: { color: '#cfb38c', metalness: 0, roughness: 0.85 },
}
const ROLLE_OBERFLAECHE = {
  DST: 'dachstein', OGS: 'dachstein', FST: 'dachstein', FES: 'dachstein',
  RIN: 'anthrazit', RVB: 'anthrazit', REN: 'anthrazit', RST: 'anthrazit', FAR: 'anthrazit', TBL: 'anthrazit', RHT: 'anthrazit', FRS: 'anthrazit',
  TKM: 'kunststoff', LFR: 'kunststoff', LGT: 'alu', SKL: 'edelstahl', OSS: 'edelstahl', FKL: 'edelstahl', FLH: 'edelstahl',
  // Fenster/Türen (M3)
  FEN: 'weiss', HST: 'weiss', HSF: 'weiss', FGL: 'glas', HSG: 'glas', HTU: 'anthrazit',
  FMB: 'dichtband', FBD: 'dichtband', DBA: 'dichtband', FSR: 'verzinkt', FKZ: 'kunststoff', TSP: 'kunststoff', FBA: 'alu',
  // Fassade (M3): Stülpschalung Douglasie
  FSB: 'douglasie', FLB: 'douglasie', FAL: 'douglasie', FGA: 'douglasie', FEB: 'douglasie', FLA: 'latte',
  FLP: 'alu', FLV: 'verzinkt', FEV: 'edelstahl', FSS: 'edelstahl',
}
const oberflaeche = (b) => OBERFLAECHE[ROLLE_OBERFLAECHE[b.rolle] || 'verzinkt']

/* ── Geometrie ── */
/** Dreiecke umdrehen, falls eine Lage-Basis gespiegelt ist (sonst wären die Flächen innen) */
function fixWinding(g, m) {
  if (m.determinant() >= 0) return
  const idx = g.index
  if (idx) for (let i = 0; i < idx.count; i += 3) { const a = idx.getX(i + 1); idx.setX(i + 1, idx.getX(i + 2)); idx.setX(i + 2, a) }
}

/**
 * UVs in echtem Maßstab für Profil-Extrusionen (lokal in mm). Das Profil ist die Seitenansicht des Bauteils
 * (Kerve, Firstschnitt, schräge Enden), extrudiert über die Breite. Die Maserung läuft entlang der längsten
 * Profilkante (= Bauteilachse): auf den Seitenflächen (Profilebene) und auf den schmalen Flächen längs dazu.
 */
function axisUV(g, punkte, tile, r) {
  let gx = 1, gy = 0, best = -1
  for (let i = 0; i < punkte.length; i++) {
    const [x0, y0] = punkte[i], [x1, y1] = punkte[(i + 1) % punkte.length]
    const l = Math.hypot(x1 - x0, y1 - y0)
    if (l > best) { best = l; gx = (x1 - x0) / l; gy = (y1 - y0) / l }
  }
  const pos = g.attributes.position, n = g.attributes.normal, uv = g.attributes.uv
  const tu = tile[0] * 1000, tv = tile[1] * 1000, o = [r(), r()]
  for (let i = 0; i < uv.count; i++) {
    const nx = n.getX(i), ny = n.getY(i), nz = n.getZ(i)
    const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i)
    const along = x * gx + y * gy, quer = -x * gy + y * gx
    if (Math.abs(nz) > 0.7) uv.setXY(i, quer / tu + o[0], along / tv + o[1]) // Seitenfläche: Maserung längs
    else {
      const ex = -ny, ey = nx // Kantenrichtung der schmalen Fläche
      const s = x * ex + y * ey
      if (Math.abs(ex * gx + ey * gy) > 0.5) uv.setXY(i, z / tu + o[0], s / tv + o[1]) // Ober-/Unterkante: längs
      else uv.setXY(i, s / tu + o[0], z / tu + o[1]) // Hirnholz/Schnittfläche
    }
  }
  uv.needsUpdate = true
  g.userData.uvMeter = true
}

function profileGeometry(b, r) {
  const p = b.profil
  const shape = new THREE.Shape(p.punkte.map(([y, z]) => new THREE.Vector2(y, z)))
  const depth = Math.max(1, p.bis - p.von)
  const g = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false, curveSegments: 1 })
  if (r) axisUV(g, p.punkte, tileFor(kindOf(b)), r)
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

/** Quader aus `lage` (eigene Geometrie je Bauteil, damit die Textur im Maßstab sitzt) */
function boxGeometry(b, r) {
  const l = b.laenge * MM, w = b.b * MM, h = b.h * MM
  const g = new THREE.BoxGeometry(l, w, h)
  if (r) { boxUV(g, tileFor(kindOf(b)), r); g.userData.uvMeter = true }
  g.translate(l / 2, w / 2, h / 2)
  const { ursprung, x, y, z } = b.lage
  const m = new THREE.Matrix4().makeBasis(Rdir(x), Rdir(y), Rdir(z)).setPosition(R(ursprung))
  g.applyMatrix4(m)
  fixWinding(g, m)
  return g
}

/**
 * Kopfform je Verbindungsmittel (Ø als Vielfaches von d, Höhe in mm, Lage zur Oberfläche):
 * TK Tellerkopf liegt auf, VG Zylinderkopf versenkt bündig, HB Senkkopf bündig, Nägel Flachkopf liegt auf.
 */
function kopf(material, d) {
  if (/^SCH-TK/.test(material)) return { r: 1.25 * d, h: 2.2, auf: true }
  if (/^SCH-VG/.test(material)) return { r: 0.65 * d, h: 5, auf: false }
  if (/^SCH-HB/.test(material)) return { r: 1.0 * d, h: 3, auf: false }
  if (/^NAG/.test(material)) return { r: 1.1 * d, h: 1.2, auf: true }
  return { r: 1.05 * d, h: Math.max(1.5, 0.5 * d), auf: true }
}

/**
 * Verbindungsmittel und Metallteile (R17): Bauteil mit `teile` = Einzelteile aus Revit (Welt-mm).
 * zyl [x0,y0,z0,x1,y1,z1,d] (Schraube/Nagel, Spitze bei p1), quader [o(3),ex(3),ey(3),ez(3),lx,ly,lz] (Winkel, Band, Klammer).
 * Schrauben und Nägel bekommen den Kopf ihrer Bauart, damit man Einschraubpunkt und Richtung erkennt.
 * Rückgabe: Geometrie + mittlere Eintreibrichtung und -länge (für die Animation).
 */
const UP = new THREE.Vector3(0, 1, 0)
function partsGeometry(b, fein) {
  const gs = []
  const drive = new THREE.Vector3()
  let lenSum = 0, nZyl = 0
  const seg = fein ? 10 : 6
  for (const z of b.teile.zyl || []) {
    const a = R(z.slice(0, 3)), e = R(z.slice(3, 6))
    const len = a.distanceTo(e)
    if (len < 1e-4) continue
    const d = (z[6] || 4) * MM
    const r = Math.max(0.0014, d * 0.5)
    const dir = e.clone().sub(a).normalize()
    drive.add(dir); lenSum += len; nZyl++
    const q = new THREE.Quaternion().setFromUnitVectors(UP, dir)
    const k = kopf(b.material || '', d)
    const kh = k.h * MM
    const shaft = new THREE.CylinderGeometry(r, r * 0.55, len, seg).translate(0, len / 2, 0)
    // Kopf: aufliegend außerhalb des Holzes (−kh … 0) oder versenkt (Oberseite 0,5 mm über der Fläche)
    const head = new THREE.CylinderGeometry(Math.max(k.r, r * 1.4), Math.max(k.r, r * 1.4) * (k.auf ? 1 : 0.6), kh, seg + 2)
      .translate(0, k.auf ? -kh / 2 : kh / 2 - 0.0005, 0)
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
    const m = new THREE.Matrix4().makeBasis(ex, ey, ez).setPosition(o)
    g.applyMatrix4(m)
    fixWinding(g, m)
    gs.push(g.toNonIndexed())
  }
  if (!gs.length) return null
  for (const g of gs) { g.deleteAttribute('uv') }
  const m = mergeGeometries(gs, false)
  m.computeVertexNormals()
  return { geo: m, drive: nZyl ? drive.normalize() : null, len: nZyl ? lenSum / nZyl : 0 }
}

function slab(exp, mat) {
  const d = (exp.decken || []).filter((x) => x.art === 'bodenplatte' && x.kontur && x.kontur.length >= 3)
  return d.map((pl) => {
    const shape = new THREE.Shape(pl.kontur.map(([x, y]) => new THREE.Vector2(x * MM, y * MM)))
    const h = (pl.dicke || 300) * MM
    const g = new THREE.ExtrudeGeometry(shape, { depth: h, bevelEnabled: false })
    g.rotateX(-Math.PI / 2) // Shape (x, y) → Three (x, −z); Extrusion nach +y
    g.translate(0, (pl.oberkante || 0) * MM - h, 0)
    const m = new THREE.Mesh(g, mat)
    m.receiveShadow = true
    return m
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
  renderer.shadowMap.enabled = true
  container.appendChild(renderer.domElement)
  const scene = new THREE.Scene()
  scene.background = new THREE.Color('#c4cdd3')
  const camera = new THREE.PerspectiveCamera(40, W / H, 0.05, 800)
  const hemi = new THREE.HemisphereLight('#e9eef2', '#6b5a48', 1.1)
  scene.add(hemi)
  const sun = new THREE.DirectionalLight('#fff4e3', 1.6)
  sun.position.set(-12, 22, 14)
  sun.castShadow = true
  scene.add(sun, sun.target)
  const controls = new OrbitControls(camera, renderer.domElement)
  controls.enableDamping = true
  controls.maxPolarAngle = Math.PI * 0.49
  controls.minDistance = 0.3; controls.maxDistance = 60

  // realistischer Look wie W1 (HDRI, PBR, Schatten); Sonne aus Südwest, damit die Südseite Licht und die Sparren Schatten werfen
  const QUALITY = lookFor('dach')
  const look = QUALITY ? createLook({ renderer, scene, camera, sun, hemi, quality: QUALITY, azimuth: Math.atan2(1, -0.55) }) : null
  const fein = QUALITY === 'hoch'
  const rand = look ? rnd(7) : null // Texturversatz je Bauteil (nur mit Look)

  /* Materialien: geteilt je Art (wenige Materialien = schnell); ein Bauteil bekommt nur beim Einsetzen eine eigene Kopie */
  const mats = new Map()
  const holzMat = (b) => {
    const kind = kindOf(b)
    const latte = b.bauteilart === 'Lattung' || b.bauteilart === 'Brett'
    const tints = latte ? TINT.latte : TINT[kind]
    const v = Math.abs([...(b.id || '')].reduce((h, c) => (h * 31 + c.charCodeAt(0)) | 0, 7)) % tints.length
    const key = `${kind}|${latte}|${v}|${look ? '' : farbe(b)}`
    if (!mats.has(key)) {
      const m = new THREE.MeshStandardMaterial({ color: farbe(b), roughness: 0.8 })
      if (look) { m.userData.kind = kind; m.userData.tint = tints[v] }
      mats.set(key, m)
    }
    return mats.get(key)
  }
  const metallMat = (b) => {
    const o = oberflaeche(b)
    const key = `m|${o.color}`
    if (!mats.has(key)) {
      // ohne Umgebungslicht (alter Look) wirkt Metall schwarz: dann weniger metallisch
      const m = new THREE.MeshStandardMaterial({ color: o.color, roughness: o.roughness, metalness: look ? o.metalness : Math.min(o.metalness, 0.45) })
      if (o.opacity != null) { m.transparent = true; m.opacity = o.opacity; m.depthWrite = false; m.userData.opacity = o.opacity }
      mats.set(key, m)
    }
    return mats.get(key)
  }
  const geos = []

  // Bodenplatte
  const betonMat = new THREE.MeshStandardMaterial({ color: '#a3aaae', roughness: 0.95 })
  if (look) betonMat.userData.kind = 'beton'
  const slabs = slab(exp, betonMat)
  for (const m of slabs) { scene.add(m); geos.push(m.geometry) }

  // Wände als fertiger Kontext (ohne Schrauben), je Material und Wand-Schritt zusammengefasst. Sichtbar erst, wenn ihr
  // Schritt vor dem aktuellen liegt (lfd): bei der Bodenplatte noch keine Wände, beim Dach noch keine OSB innen
  const wandKontext = []
  {
    const lfdOf = new Map(exp.schritte.map((s) => [s.id, s.lfd ?? 0]))
    const byKey = new Map()
    for (const b of exp.bauteile) {
      if (!/^W\d+$/.test(b.modul) || !b.lage || b.bauteilart === 'Verbindungsmittel' || b.bauteilart === 'Zugverankerung') continue
      const mat = holzMat(b)
      const lfd = lfdOf.get(b.schritt) ?? 0
      const key = `${mat.uuid}|${lfd}`
      if (!byKey.has(key)) byKey.set(key, { mat, lfd, list: [] })
      byKey.get(key).list.push(boxGeometry(b, rand))
    }
    for (const { mat, lfd, list } of byKey.values()) {
      const g = mergeGeometries(list, false)
      list.forEach((x) => x.dispose())
      g.userData.uvMeter = true
      const m = new THREE.Mesh(g, mat)
      m.castShadow = m.receiveShadow = true
      m.userData.lfd = lfd
      scene.add(m); geos.push(g); wandKontext.push(m)
    }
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
        const ph = { t0: t, t1: t + dur, step: st, box: new THREE.Box3(), text: [...cnt.entries()].map(([key, c]) => `${key} × ${c}`).join(', ') }
        phases.push(ph)
        list.forEach((b, i) => {
          const metall = !!b.teile
          let geo, from
          if (metall) {
            const pg = partsGeometry(b, fein)
            if (!pg) return
            geo = pg.geo
            // Schrauben/Nägel/Klammern entlang ihrer Achse eintreiben (Spitze setzt an der Oberfläche an),
            // Winkel/Bänder ohne Achse kurz von oben anlegen
            from = pg.drive ? pg.drive.clone().multiplyScalar(-Math.max(0.03, pg.len)) : new THREE.Vector3(0, 0.15, 0)
          } else {
            geo = b.profil ? profileGeometry(b, rand) : boxGeometry(b, rand)
            // Holz von oben einsetzen; Balken kommen über die Seilrolle (höher), Platten und Latten werden aufgelegt
            const hub = b.bauteilart === 'Balken' ? 0.9 : b.bauteilart === 'Beplankung' || b.bauteilart === 'Lattung' ? 0.35 : 0.6
            from = new THREE.Vector3(0, hub, 0)
          }
          geos.push(geo)
          const base = metall ? metallMat(b) : holzMat(b)
          const m = new THREE.Mesh(geo, base)
          m.castShadow = true; m.receiveShadow = !metall
          m.userData.part = b
          m.visible = false
          scene.add(m)
          geo.computeBoundingBox()
          const bb = geo.boundingBox.clone()
          st.box.union(bb); all.union(bb); ph.box.union(bb)
          const s0 = t + (n > 1 ? (i / (n - 1)) * (dur - T_TEIL) : 0)
          tracks.push({ m, base, live: null, from, s: s0, e: s0 + T_TEIL, schraube: metall && !!b.teile.zyl && b.teile.zyl.length > 0 })
        })
        t += dur
      }
    }
    st.t1 = t
    STEPS.push(st)
  }
  const TOTAL = Math.max(t, 0.001)
  if (all.isEmpty()) all.setFromCenterAndSize(new THREE.Vector3(), new THREE.Vector3(10, 5, 8))
  const houseC = all.getCenter(new THREE.Vector3())

  // Gelände, Sonne und Schatten auf das ganze Haus (Bodenplatte + Dach) ausrichten
  const site = all.clone()
  for (const m of slabs) site.union(new THREE.Box3().setFromObject(m))
  const siteC = site.getCenter(new THREE.Vector3()), siteS = site.getSize(new THREE.Vector3())
  const slabBox = slabs.length ? new THREE.Box3().setFromObject(slabs[0]) : null
  const groundY = slabBox ? slabBox.max.y - 0.25 : -0.31
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(400, 400), new THREE.MeshStandardMaterial({ color: '#647a48', roughness: 1 }))
  ground.rotation.x = -Math.PI / 2
  ground.position.y = groundY
  ground.receiveShadow = true
  scene.add(ground)
  {
    const r = Math.max(siteS.x, siteS.z) * 0.75 + 3
    Object.assign(sun.shadow.camera, { left: -r, right: r, top: r, bottom: -r })
    sun.shadow.camera.updateProjectionMatrix()
    sun.target.position.copy(siteC)
    if (look) {
      look.aimSun(siteC, r + 20)
      ground.visible = false
      const sb = slabBox || site
      look.terrain(groundY, { cx: (sb.min.x + sb.max.x) / 2, cz: (sb.min.z + sb.max.z) / 2, w: sb.max.x - sb.min.x, d: sb.max.z - sb.min.z })
    } else {
      sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0004
      sun.position.copy(siteC).add(new THREE.Vector3(-12, 22, 14))
    }
  }

  // markierter Arbeitsbereich für leere Schritte: Umriss + leichter Schleier statt einer vollen Box
  const zoneSize = all.getSize(new THREE.Vector3()), zoneC = all.getCenter(new THREE.Vector3())
  const zoneGeo = new THREE.BoxGeometry(zoneSize.x + 0.6, zoneSize.y + 0.3, zoneSize.z + 0.6)
  const zone = new THREE.Mesh(zoneGeo, new THREE.MeshBasicMaterial({ color: '#c4832a', transparent: true, opacity: 0, depthWrite: false }))
  const zoneEdges = new THREE.LineSegments(new THREE.EdgesGeometry(zoneGeo), new THREE.LineBasicMaterial({ color: '#c4832a', transparent: true, opacity: 0 }))
  zone.add(zoneEdges)
  zone.position.copy(zoneC)
  scene.add(zone)

  if (look) {
    look.upgrade(scene)
    for (const m of mats.values()) if (m.userData.tint != null) m.color.setHex(m.userData.tint)
  }

  const state = { t: 0, playing: false, speed: 1, range: [0, TOTAL], free: false, selected: null }
  const camGoal = { pos: new THREE.Vector3(), target: new THREE.Vector3() }
  const GLOW = new THREE.Color('#6a4210'), BLACK = new THREE.Color(0)

  function currentPhase() {
    // am Ende des Abschnitts den letzten Teilschritt zeigen, nicht schon den ersten des nächsten Schritts
    const t = Math.min(state.t, state.range[1] - 1e-4)
    return phases.find((p) => t >= p.t0 && t < p.t1) || phases[phases.length - 1] || { text: '', step: { nr: 0, title: '', lage: '' } }
  }
  /** Kamera wie ein Betrachter neben dem Haus: von außen auf den Bereich, schräg von oben */
  const DEF = new THREE.Vector3(0.66, 0, 0.75)
  function aimAt(box) {
    const c = box.getCenter(new THREE.Vector3()), s = box.getSize(new THREE.Vector3())
    const r = Math.max(3.2, s.length() * 0.8)
    const out = new THREE.Vector3(c.x - houseC.x, 0, c.z - houseC.z)
    if (out.length() < 0.8) out.copy(DEF)
    else out.normalize().addScaledVector(DEF, 0.8).normalize()
    camGoal.target.copy(c)
    camGoal.pos.copy(c).addScaledVector(out, r * 1.05)
    camGoal.pos.y = Math.max(groundY + 1.6, c.y + r * 0.32) // flacher Blick: Horizont und Himmel bleiben im Bild
  }
  function apply() {
    const tt = state.t
    for (const tr of tracks) {
      const x = (tt - tr.s) / (tr.e - tr.s)
      const m = tr.m
      m.visible = tt >= tr.s
      // Bewegung: Holz sanft absetzen, Schrauben gleichmäßig eintreiben
      const k = tr.schraube ? clamp((x - 0.25) / 0.75) : ease(x)
      const op = clamp(x * 3.5)
      const glow = tt < tr.s ? 0 : tt < tr.e ? 1 : clamp(1 - (tt - tr.e) / 1.2)
      if (op < 1 || glow > 0) {
        if (!tr.live) { tr.live = tr.base.clone(); tr.live.emissive = new THREE.Color() }
        const glas = tr.base.userData.opacity
        tr.live.transparent = op < 1 || glas != null; tr.live.opacity = op * (glas != null ? glas : 1); tr.live.depthWrite = op >= 1 && glas == null
        tr.live.emissive.copy(BLACK).lerp(GLOW, glow * 0.6)
        m.material = tr.live
      } else m.material = tr.base
      m.position.copy(tr.from).multiplyScalar(1 - k)
    }
    const ph = currentPhase()
    const jetztLfd = ph.step && ph.step.lfd != null ? ph.step.lfd : Infinity
    for (const m of wandKontext) m.visible = m.userData.lfd < jetztLfd
    zone.material.opacity = ph.leer ? 0.07 : 0
    zoneEdges.material.opacity = ph.leer ? 0.9 : 0
    zone.visible = !!ph.leer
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
    if (look) look.setSize(w, h)
  })
  ro.observe(container)
  if (look) look.setSize(W, H)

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
    if (look) look.render(); else renderer.render(scene, camera)
    raf = requestAnimationFrame(loop)
  }
  raf = requestAnimationFrame(loop)
  apply()
  if (import.meta.env.DEV) window.__roof = { camera, controls, state, apply }

  return {
    TOTAL,
    quality: look ? look.quality : null,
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
      for (const g of geos) g.dispose()
      for (const tr of tracks) if (tr.live) tr.live.dispose()
      for (const m of mats.values()) m.dispose()
      betonMat.dispose(); ground.geometry.dispose(); ground.material.dispose()
      zoneGeo.dispose(); zone.material.dispose(); zoneEdges.geometry.dispose(); zoneEdges.material.dispose()
      if (look) look.dispose()
      renderer.dispose()
      if (renderer.domElement.parentNode) renderer.domElement.parentNode.removeChild(renderer.domElement)
    },
  }
}
