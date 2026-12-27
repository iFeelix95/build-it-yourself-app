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
 * Schritte mit Drehbuch (dachRegie.js) laufen in Kapiteln mit fester Kamera, Maßen und Hinweisfahnen (overlay.js).
 *
 * Look (21.12.2026, wie W1): HDRI-Himmel, Sonne mit Schatten, PBR-Texturen im echten Maßstab (KVH, OSB, Holzfaser,
 * Beton), Metall mit Spiegelungen, Gelände. Holzteile werden von oben eingesetzt, Schrauben und Nägel entlang ihrer
 * Achse eingetrieben (Richtung aus Revit), statt nur eingeblendet zu werden. ?look=alt zeigt den alten Look.
 */
import * as THREE from 'three'
import { duenn, naheGrenze, vorn } from './tiefe.js'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { catalog, formatMaterial } from '../data/catalog'
import { createLook, lookFor, tileFor, boxUV, rnd } from './look'
import { dachSchritte, MODUL_SZENE, modulSchritte, szeneVon } from './roofPlan'
import { modulRegie } from './modulRegie'
import { gipskarton } from './gipskarton'
import { createFreieSicht, MAX, raeume } from './freieSicht'
import { box as wandBox } from './regieHilfe'
import { HALB, familieImHaus, fixWinding, MM, oberflaeche, partsGeometry, R, Rdir, ohneNaht, plattenLoecher, schlauch } from './teileGeo'
import { geruestSeite, regie } from './dachRegie'
import { alsStab, wandRegie, wandSchritte } from './wandRegie'
import { GK_SCHRITT } from './gkRegie'
import { kerbStuecke, plattenUmriss, wolleNischen } from './regieHilfe'
import { createOverlay } from './overlay'
import { createPerson } from './person'

const clamp = (x) => (x < 0 ? 0 : x > 1 ? 1 : x)
const ease = (x) => { x = clamp(x); return x * x * (3 - 2 * x) }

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

/* ── Geometrie ── */
/**
 * UVs in echtem Maßstab für Profil-Extrusionen (lokal in mm). Das Profil ist die Seitenansicht des Bauteils
 * (Kerve, Firstschnitt, schräge Enden), extrudiert über die Breite. Die Maserung läuft entlang der längsten
 * Profilkante (= Bauteilachse): auf den Seitenflächen (Profilebene) und auf den schmalen Flächen längs dazu.
 * Bei Latten, Brettern und Platten ist die Extrusion selbst die lange Richtung (tiefe): dann Maserung entlang der Extrusion.
 */
function axisUV(g, punkte, tile, r, tiefe) {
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
    if (tiefe > best) {
      if (Math.abs(nz) > 0.7) uv.setXY(i, x / tu + o[0], y / tu + o[1]) // Hirnholz
      else uv.setXY(i, (-x * ny + y * nx) / tu + o[0], z / tv + o[1])
      continue
    }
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

const prisma = (punkte, von, tiefe) => new THREE.ExtrudeGeometry(new THREE.Shape(punkte.map(([y, z]) => new THREE.Vector2(y, z))), { depth: tiefe, bevelEnabled: false, curveSegments: 1 }).translate(0, 0, von)

/** Profilplatte mit einer runden Bohrung quer zur Fläche: außen herum Prismen, in der Mitte ein Block mit Loch */
function gebohrt(p, [x0, y0, z0, , y1, z1, d], depth) {
  const l = Math.hypot(y1 - y0, z1 - z0), a = [(y1 - y0) / l, (z1 - z0) / l], t = [a[1], -a[0]], u = x0 - p.von, r = d / 2, R0 = r + 8
  if (!(l > 1) || u - R0 < 1 || u + R0 > depth - 1) return null
  const T = (q) => (q[0] - y0) * t[0] + (q[1] - z0) * t[1], A = (q) => (q[0] - y0) * a[0] + (q[1] - z0) * a[1]
  const halb = (l0, f) => l0.flatMap((q, i) => { const n = l0[(i + 1) % l0.length], g0 = f(q), g1 = f(n), s = g0 / (g0 - g1); return [...(g0 <= 0 ? [q] : []), ...(g0 < 0 !== g1 < 0 ? [[q[0] + (n[0] - q[0]) * s, q[1] + (n[1] - q[1]) * s]] : [])] })
  const unten = halb(p.punkte, (q) => T(q) + R0), oben = halb(p.punkte, (q) => R0 - T(q)), mitte = halb(halb(p.punkte, (q) => T(q) - R0), (q) => -R0 - T(q))
  if (unten.length < 3 || oben.length < 3 || mitte.length < 3) return null
  const s = new THREE.Shape([[-R0, -R0], [R0, -R0], [R0, R0], [-R0, R0]].map(([x, y]) => new THREE.Vector2(x, y)))
  s.holes = [new THREE.Path().absarc(0, 0, r, 0, Math.PI * 2, true)]
  const a0 = Math.min(...mitte.map(A)), block = new THREE.ExtrudeGeometry(s, { depth: Math.max(...mitte.map(A)) - a0, bevelEnabled: false, curveSegments: 24 })
  block.applyMatrix4(new THREE.Matrix4().set(0, t[0], a[0], y0 + a[0] * a0, 0, t[1], a[1], z0 + a[1] * a0, 1, 0, 0, u, 0, 0, 0, 1))
  return mergeGeometries([prisma(p.punkte, 0, u - R0), prisma(p.punkte, u + R0, depth - u - R0), prisma(unten, u - R0, 2 * R0), prisma(oben, u - R0, 2 * R0), block])
}

/** Querschnitt [[y, z], ...] an der Linie y = v abschneiden; seite 1 = der Teil darüber bleibt, -1 = der Teil darunter */
function halb(punkte, v, seite) {
  const d = (p) => (p[0] - v) * seite
  return punkte.flatMap((a, i) => { const b = punkte[(i + 1) % punkte.length], s = d(a), t = d(b), f = s / (s - t); return [...(s >= 0 ? [a] : []), ...(s * t < 0 ? [[v, a[1] + (b[1] - a[1]) * f]] : [])] })
}
function profileGeometry(b, r) {
  const p = b.profil
  const depth = Math.max(1, p.bis - p.von)
  const g = (b.bohrungen && b.bohrungen.length && gebohrt(p, b.bohrungen[0], depth)) || prisma(p.punkte, 0, depth)
  if (r) axisUV(g, p.punkte, tileFor(kindOf(b)), r, depth)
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
  let g
  if (b.aussparungen && b.aussparungen.length) {
    const [rand, ...loecher] = plattenUmriss(b.laenge, b.b, b.aussparungen).map((q) => q.map(([x, y]) => new THREE.Vector2(x * MM, y * MM)))
    const s = new THREE.Shape(rand)
    s.holes = loecher.map((q) => new THREE.Path(q))
    g = new THREE.ExtrudeGeometry(s, { depth: h, bevelEnabled: false }).translate(-l / 2, -w / 2, -h / 2)
    const n = g.attributes.position.count
    g.clearGroups(); g.setIndex([...Array(n).keys()])
    g.parameters = { width: l, height: w, depth: h }
  } else if (b.kerben && b.kerben.length && b.kerben.every((k) => k.w1 - k.w0 === b.kerben[0].w1 - b.kerben[0].w0 && (!k.w0 || k.w1 === b.h))) {
    // Kerben gleicher Tiefe von einer oder beiden Seiten: außen je eine Schicht mit Umriss, dazwischen das volle Holz. So liegt keine Naht in der Ansicht
    const t = b.kerben[0].w1 - b.kerben[0].w0, seiten = [b.kerben.filter((k) => !k.w0), b.kerben.filter((k) => k.w0)], [vorn, hinten] = seiten.map((l) => (l.length ? t : 0))
    const lagen = seiten.map((k, i) => k.length && boxGeometry({ ...b, h: t, kerben: null, aussparungen: k, lage: { ursprung: [0, 0, 0], x: [1, 0, 0], y: [0, 0, 1], z: [0, -1, 0] } }).toNonIndexed().translate(-l / 2, -w / 2, i ? h / 2 - t * MM : -h / 2)).filter(Boolean)
    lagen.push(new THREE.BoxGeometry(l, w, h - (vorn + hinten) * MM).translate(0, 0, ((vorn - hinten) * MM) / 2).toNonIndexed())
    g = mergeGeometries(lagen); g.setIndex([...Array(g.attributes.position.count).keys()])
    g.parameters = { width: l, height: w, depth: h }
  } else if (b.kerben && b.kerben.length) {
    g = mergeGeometries(kerbStuecke(b).map(([a, c, v0, v1, w0, w1]) => { // ganze Stücke 0,3 mm in die Kerbe ragen lassen, sonst scheint Licht durch die Naht
      const d = v1 - v0 === b.b && w1 - w0 === b.h ? 0.3 : 0, u0 = Math.max(0, a - d), u1 = Math.min(b.laenge, c + d)
      return new THREE.BoxGeometry((u1 - u0) * MM, (v1 - v0) * MM, (w1 - w0) * MM).translate(((u0 + u1) * MM - l) / 2, ((v0 + v1) * MM - w) / 2, ((w0 + w1) * MM - h) / 2)
    }))
    g.parameters = { width: l, height: w, depth: h }
  } else g = new THREE.BoxGeometry(l, w, h)
  if (r) { boxUV(g, tileFor(kindOf(b)), r); g.userData.uvMeter = true }
  g.translate(l / 2, w / 2, h / 2)
  const { ursprung, x, y, z } = b.lage
  const m = new THREE.Matrix4().makeBasis(Rdir(x), Rdir(y), Rdir(z)).setPosition(R(ursprung))
  g.applyMatrix4(m)
  fixWinding(g, m)
  return g
}

/** Maschen (12 mm) auf der Fläche flacher Quader */
function gitterLinien(quader, w = 12) {
  const pts = []
  for (const q of quader) {
    const p = (a, b) => R([0, 1, 2].map((i) => q[i] + q[3 + i] * a + q[6 + i] * b))
    for (let a = 0; a <= q[12]; a += w) pts.push(p(a, 0), p(a, q[13]))
    for (let b = 0; b <= q[13]; b += w) pts.push(p(0, b), p(q[12], b))
  }
  return new THREE.BufferGeometry().setFromPoints(pts)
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
  // Wand mit Drehbuch (wandRegie.js): nur ihre Schritte, alles andere ist Umgebung
  const wandId = /^W\d+$/.test(source.modul || '') ? source.modul : null
  // Ausbau-Modul (modulRegie.js): spielt in einem Raum, Wände und Leitungen ringsum sind Umgebung
  const modulId = MODUL_SZENE.test(source.modul || '') ? source.modul : null
  const fremd = (s) => { const q = szeneVon(s, exp); return !!q && q !== modulId }
  const steps = wandId ? wandSchritte(exp, wandId) : modulId ? modulSchritte(exp, modulId) : roofSteps(exp)
  // Ausbau: das Haus steht schon, Fenster, Fassade und fertiger Gipskarton gehören ins Bild
  const ausbau = !!modulId || (!!wandId && steps.some((s) => GK_SCHRITT.test(s.vorlage)))
  const modulBuch = new Map(modulId ? steps.map((s) => [s.id, modulRegie(s, exp)]) : [])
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
  if (modulId === 'DK') { // Untersicht der Decke liegt sonst im Dunkeln: Baustrahler vom Boden
    const strahler = new THREE.DirectionalLight('#fff8ee', 1.5)
    strahler.position.set(-2, -6, 3)
    scene.add(strahler)
  }
  const controls = new OrbitControls(camera, renderer.domElement)
  controls.enableDamping = true
  controls.maxPolarAngle = Math.PI * (modulId === 'DK' ? 0.98 : 0.49) // an die Decke schaut man von unten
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
    const key = `m|${o.bunt ? 'bunt' : o.color}|${duenn(b)}`
    if (!mats.has(key)) {
      // ohne Umgebungslicht (alter Look) wirkt Metall schwarz: dann weniger metallisch
      const m = new THREE.MeshStandardMaterial({ color: o.color, roughness: o.roughness, metalness: look ? o.metalness : Math.min(o.metalness, 0.45) })
      if (o.bunt) m.vertexColors = true
      if (duenn(b)) vorn(m)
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
  // nur die Bodenplatte des Hauses (daneben liegt im Modell noch die Platte des Showcase-Bads)
  for (const m of slabs.splice(1)) m.geometry.dispose()
  for (const m of slabs) { scene.add(m); geos.push(m.geometry) }

  // Wände als fertiger Kontext (ohne Schrauben), je Material und Wand-Schritt zusammengefasst. Sichtbar erst, wenn ihr
  // Schritt vor dem aktuellen liegt (lfd): bei der Bodenplatte noch keine Wände, beim Dach noch keine OSB innen
  const gkMat = new THREE.MeshStandardMaterial({ color: '#f3f1ea', roughness: 0.95, emissive: '#f3f1ea', emissiveIntensity: 0.1 }), gkBadMat = new THREE.MeshStandardMaterial({ color: '#b9cfb2', roughness: 0.95 }), modulLoecher = [...modulBuch.values()].flatMap((q) => (q && q.loecher) || [])
  // Löcher und Leitungen der anderen Ausbau-Module, soweit sie im Ablauf schon da sind
  if (modulId) for (const s of exp.schritte) if (fremd(s)) modulLoecher.push(...((modulRegie(s, exp) || {}).loecher || []).map((q) => ({ ...q, abLfd: s.lfd })))
  const wandKontext = [], wolleMat = new THREE.MeshStandardMaterial({ color: '#d3cbb0', roughness: 1 })
  {
    const eigen = new Set(steps.map((s) => s.id))
    const lfdOf = new Map(exp.schritte.map((s) => [s.id, s.lfd ?? 0]))
    const byKey = new Map(), gebohrt = []
    for (const b of exp.bauteile) {
      if (!/^W\d+$/.test(b.modul) || !b.lage || b.bauteilart === 'Verbindungsmittel' || b.bauteilart === 'Zugverankerung' || b.rolle === 'GKP' || eigen.has(b.schritt)) continue // Gipskarton zeichnet gipskarton(), mit Löchern
      if (modulId && ((/^(TW|DK|ZP|DR|DT)$/.test(modulId) ? /^(Hilfsmittel|Dämmung)$/ : /^(Hilfsmittel|Ständer|Sturz\/Riegel|Dämmung)$/).test(b.bauteilart) || /^KL[FR]$/.test(b.rolle))) continue // steckt hinter dem Gipskarton, Stützen und Unterleghölzer sind längst weg
      const l0 = modulLoecher.find((q) => q.stab === b)
      if (l0) { gebohrt.push(b); continue }
      const wolle = modulId && b.bauteilart === 'Dämmung' // behält ihre Farbe, sonst sind die Ständer nicht zu erkennen
      const mat = wolle ? wolleMat : holzMat(b)
      const lfd = lfdOf.get(b.schritt) ?? 0
      const key = `${mat.uuid}|${lfd}|${b.modul}`
      if (!byKey.has(key)) byKey.set(key, { mat, lfd, modul: b.modul, farbe: wolle, list: [] })
      byKey.get(key).list.push(boxGeometry(b, rand))
    }
    if (modulId === 'DK') for (const b of exp.bauteile) { // Balken, Deckenplatten und Winkel, an denen von unten gearbeitet wird
      if (!/^(DB|RB|DBL|WV)$/.test(b.rolle)) continue
      const luke = b.profil && modulLoecher.find((q) => q.stab === b && q.rechteck)
      const mat = b.teile ? metallMat(b) : holzMat(b), modul = b.rolle === 'DBL' ? 'DEP' : 'DE', key = `${modul}|${mat.uuid}`, g = b.teile ? (partsGeometry(b, false) || {}).geo : b.profil ? profileGeometry(b, rand) : boxGeometry(b, rand)
      if (!g) continue
      if (!byKey.has(key)) byKey.set(key, { mat, lfd: 0, modul, farbe: true, list: [] })
      if (!luke) { byKey.get(key).list.push(g); continue }
      // Öffnung der Bodenluke: Platte ringsum, dazu das Stück im Loch, bis es gesägt ist
      g.dispose()
      const [[x0, x1], [y0, y1]] = luke.rechteck, { von, bis, punkte } = b.profil, m0 = Math.max(von, x0), m1 = Math.min(bis, x1), form = (v, w, p) => profileGeometry({ ...b, profil: { von: v, bis: w, punkte: p } }, rand)
      byKey.get(key).list.push(...[[von, m0, punkte], [m1, bis, punkte], [m0, m1, halb(punkte, y0, -1)], [m0, m1, halb(punkte, y1, 1)]].filter(([v, w, p]) => w - v > 1 && p.length > 2).map((q) => form(...q)))
      const m = new THREE.Mesh(form(m0, m1, halb(halb(punkte, y0, 1), y1, -1)), mat)
      m.castShadow = m.receiveShadow = true
      m.userData = { lfd: 0, modul, bis: Infinity, farbe: true, stopfen: luke }
      scene.add(m); geos.push(m.geometry); wandKontext.push(m)
    }
    // zu welcher Wand gehört ein Teil der Umgebung? Die, an deren unterer Schwelle seine Mitte am nächsten liegt
    const fuss = exp.bauteile.filter((b) => b.rolle === 'BP' && b.lage && b.lage.ursprung[2] < 10).map((b) => {
      const { ursprung: o, x } = b.lage
      return { modul: b.modul, a: o, x, l: b.laenge }
    })
    const wandVon = (b) => {
      const z = (b.teile.zyl || []).map((q) => q.slice(0, 2)), pts = z.length ? z : (b.teile.quader || []).map((q) => [q[0] + (q[3] * q[12] + q[6] * q[13]) / 2, q[1] + (q[4] * q[12] + q[7] * q[13]) / 2])
      const p = [0, 1].map((i) => pts.reduce((a, q) => a + q[i], 0) / (pts.length || 1))
      let best = null, min = Infinity
      for (const f of fuss) {
        const t = Math.max(0, Math.min(f.l, (p[0] - f.a[0]) * f.x[0] + (p[1] - f.a[1]) * f.x[1]))
        const e = Math.hypot(p[0] - f.a[0] - f.x[0] * t, p[1] - f.a[1] - f.x[1] * t)
        if (e < min) { min = e; best = f.modul }
      }
      return best
    }
    // Wand-Szene: Sperrbahn, Klötze, Zuganker und Windrispen gehören zur Umgebung (in der Haus-Szene sind es eigene Schritte)
    if (wandId) for (const b of exp.bauteile) {
      if (!/^(BO|WR)$/.test(b.modul) || !b.teile) continue
      const mat = metallMat(b), lfd = lfdOf.get(b.schritt) ?? 0, an = wandVon(b), key = `${mat.uuid}|${lfd}|${b.modul}|${an}`
      const pg = partsGeometry(b, false)
      if (!pg) continue
      if (!byKey.has(key)) byKey.set(key, { mat, lfd, modul: b.modul, an, echt: true, list: [] })
      byKey.get(key).list.push(pg.geo)
    }
    // Latten der Installationsebene an den Nachbarwänden: Sie stehen schon, wenn an dieser Wand oder an den Leitungen davor weitergearbeitet wird
    const ebene = new Set(exp.schritte.filter((q) => q.vorlage === 'wand.installationsebene').map((q) => q.id))
    if (wandId || modulId) for (const b of exp.bauteile) {
      if (!ebene.has(b.schritt) || !(modulId ? /^(ILA|ILB|ELK|ELH)$/ : /^IL[AB]$/).test(b.rolle) || b.modul === wandId) continue
      const g = familieImHaus(b, exp)
      if (g) byKey.set(b.id, { mat: metallMat(b), lfd: lfdOf.get(b.schritt) ?? 0, modul: b.modul, echt: true, list: [g] })
    }
    // An der offenen Außenwand zeigen Klebeband und Nagelreihen, wo die Ständer stehen
    const offen = { KW: ['W4'], TE: ['W1', 'W13'] }[modulId]
    if (offen) for (const b of exp.bauteile) {
      if (!offen.includes(b.modul) || !/^(KLF|OSN)$/.test(b.rolle) || !b.teile) continue
      const pg = partsGeometry(b, false)
      if (!pg) continue
      if (b.rolle === 'KLF') pg.geo.translate(...(modulId === 'KW' ? [1.5 * MM, 0, 0] : [0, 0, -1.5 * MM])) // das Band wird gedrückt, Blech oder Latte liegt darüber
      byKey.set(b.id, { mat: metallMat(b), lfd: lfdOf.get(b.schritt) ?? 0, modul: b.modul, echt: true, list: [pg.geo] })
    }
    if (ausbau) {
      const seiteVon = (id) => { const m = exp.module.find((q) => q.id === id); return m && m.aussen ? `Seite ${m.aussen}` : id } // Fassade läuft über mehrere Wände
      // schon verlegte Leitungen; was ein Schritt bewegt (Entlüftungsrohr hochschieben), zeigt ab da das Drehbuch
      const bisSchritt = Math.max(...steps.map((q) => q.lfd ?? 0))
      const bewegt = new Map(), wandHoehe = Math.max(...exp.module.map((m) => m.hoehe || 0)) // Giebel darüber gehört zum weggelassenen Dach
      for (const s of steps) for (const k of modulBuch.get(s.id)?.kapitel || []) for (const w of k.bewegungen || []) if (w.b.modul !== modulId) bewegt.set(w.b, s.lfd)
      // was ein anderes Modul wieder abnimmt (Stopfen, Kappen), ist danach weg
      if (modulId) for (const s of exp.schritte) if (fremd(s)) for (const k of (modulRegie(s, exp) || {}).kapitel || []) for (const w of k.weg || []) if (!bewegt.has(w.b)) bewegt.set(w.b, s.lfd)
      for (const b of exp.bauteile) {
        // Fenster, Türen und Fassade gehören zur Wand, vor der sie sitzen, und verschwinden mit ihr
        if (b.modul === 'HU' && b.teile && (b.teile.quader || []).every((q) => { const z = [q[2], q[2] + q[5] * q[12] + q[8] * q[13] + q[11] * q[14]]; return Math.min(...z) < wandHoehe - 100 && Math.max(...z) < wandHoehe + 350 }) && !/^(Verbindungsmittel|Dichtband|Zubehör)$/.test(b.bauteilart)) {
          const fam = familieImHaus(b, exp), g = fam || (partsGeometry(b, false) || {}).geo, an = /^(Fassade|Lattung|Profil)$/.test(b.bauteilart) && !/^FB/.test(b.rolle) ? seiteVon(wandVon(b)) : wandVon(b), mat = metallMat(b), key = `HU|${mat.uuid}|${an}`
          if (!g) continue
          if (!byKey.has(key)) byKey.set(key, { mat, lfd: lfdOf.get(b.schritt) ?? 0, modul: 'HU', an, echt: true, list: [] })
          byKey.get(key).list.push(g)
        }
        if ((lfdOf.get(b.schritt) ?? 0) > bisSchritt) continue // kommt erst nach diesem Modul
        if (!modulId || !(/^(GLR|GLB|SLR|MAN|HEF|SRR|SRB)$/.test(b.rolle) || ((MODUL_SZENE.test(b.modul) || (modulId === 'ZP' && (b.rolle === 'DKK' || (b.rolle === 'ELD' && b.modul === 'W19')))) && !eigen.has(b.schritt)))) continue
        if (modulId === 'ZP' && (/^(AB|DU|VO|AD)$/.test(b.modul) || b.rolle === 'SLR')) continue // steckt in und hinter der Badwand, die für den Blick auf den Zählerplatz wegbleibt
        const g = familieImHaus(b, exp)
        if (g) byKey.set(b.id, { mat: metallMat(b), lfd: lfdOf.get(b.schritt) ?? 0, bis: bewegt.get(b), modul: b.modul, an: null, echt: true, list: [g] })
      }
    }
    // Gipskarton: fertige Wandflächen mit Türen und Fenstern, an der Wand des Moduls mit den gebohrten Löchern
    // Ständer mit Bohrungen genauso, als Platte quer zum Loch
    const balken = gebohrt.map((b) => { const q = wandBox(b); return { stab: b, modul: b.modul, schritt: b.schritt, mat: holzMat(b), o: q.lo, u: [0, 1, 0], n: [1, 0, 0], l: q.hi[1] - q.lo[1], h: q.hi[2] - q.lo[2], dicke: q.hi[0] - q.lo[0], oeffnungen: [] } })
    if (ausbau) for (const p of [...balken, ...gipskarton(exp)]) {
      if (p.modul === wandId) continue // eigene Platten zeigt das Drehbuch
      const s = new THREE.Shape([[0, 0], [p.l, 0], [p.l, p.h], [0, p.h]].map(([x, y]) => new THREE.Vector2(x * MM, y * MM)))
      const pfad = (q) => s.holes.push(new THREE.Path(q.map(([x, y]) => new THREE.Vector2(x * MM, y * MM))))
      for (const q of p.oeffnungen) { const z0 = Math.max(1, q.z0); pfad([[q.u0, z0], [q.u0, q.z1], [q.u1, q.z1], [q.u1, z0]]) }
      const basis = (o) => new THREE.Matrix4().makeBasis(Rdir(p.u), new THREE.Vector3(0, 1, 0), Rdir(p.n)).setPosition(R(o))
      const platte = (form, extra) => {
        const g = new THREE.ExtrudeGeometry(form, { depth: p.dicke * MM, bevelEnabled: false, curveSegments: 24 }), m4 = basis(p.o)
        g.applyMatrix4(m4); fixWinding(g, m4); if (!p.mat) g.deleteAttribute('uv')
        const m = new THREE.Mesh(g.index ? g.toNonIndexed() : g, p.mat || (/^GKBI/.test(p.material || '') ? gkBadMat : gkMat))
        m.castShadow = m.receiveShadow = true
        m.userData = { lfd: lfdOf.get(p.schritt) ?? 0, modul: p.modul, bis: Infinity, farbe: true, ...extra }
        scene.add(m); geos.push(m.geometry); wandKontext.push(m)
      }
      for (const l of modulLoecher.filter((q) => (p.stab ? q.stab === p.stab : q.wand === p.modul && (!q.vorn || Math.abs((q.p[0] - p.o[0]) * p.n[0] + (q.p[1] - p.o[1]) * p.n[1]) < 30))) /* vorn: nur durch die Platte, an der das Loch liegt */) {
        const uu = (l.p[0] - p.o[0]) * p.u[0] + (l.p[1] - p.o[1]) * p.u[1], kreis = (r) => new THREE.Path().absarc(uu * MM, (l.p[2] - p.o[2]) * MM, r * MM, 0, Math.PI * 2, true)
        if (uu < 0 || uu > p.l) continue // Loch sitzt in der Nachbarplatte
        s.holes.push(kreis(l.d / 2))
        platte(new THREE.Shape(kreis(l.d / 2 + 0.3).getPoints(48)), { stopfen: l }) // Gipskarton im Loch, bis gebohrt ist
      }
      platte(s)
    }
    for (const { mat, lfd, bis, modul, echt, an, farbe, list } of byKey.values()) {
      const g = mergeGeometries(list, false)
      list.forEach((x) => x.dispose())
      g.userData.uvMeter = true
      const m = new THREE.Mesh(g, mat)
      m.castShadow = m.receiveShadow = true
      m.userData.lfd = lfd; m.userData.modul = modul; m.userData.echt = echt; m.userData.an = an; m.userData.bis = bis ?? Infinity; m.userData.farbe = farbe
      scene.add(m); geos.push(g); wandKontext.push(m)
    }
  }

  // Außenkanten der Wandrahmen (Bezug für alle Maße im Drehbuch)
  const haus = { x0: Infinity, x1: -Infinity, y0: Infinity, y1: -Infinity, z1: -Infinity }
  for (const b of exp.bauteile) {
    if (!/^W\d+$/.test(b.modul) || !b.lage || b.bauteilart !== 'Schwelle/Rähm') continue
    const { ursprung: o, x, y, z } = b.lage
    for (const p of [0, b.laenge]) for (const q of [0, b.b]) for (const r of [0, b.h]) {
      const v = [0, 1, 2].map((i) => o[i] + x[i] * p + y[i] * q + z[i] * r)
      haus.x0 = Math.min(haus.x0, v[0]); haus.x1 = Math.max(haus.x1, v[0]); haus.y0 = Math.min(haus.y0, v[1]); haus.y1 = Math.max(haus.y1, v[1]); haus.z1 = Math.max(haus.z1, v[2])
    }
  }
  const overlay = createOverlay(container, camera)

  // Dachteile + Drehbuch
  const all = new THREE.Box3()
  const tracks = []
  const phases = []
  const STEPS = []
  let t = 0
  const nagelMat = vorn(new THREE.MeshStandardMaterial({ color: '#2f3439', metalness: 0.5, roughness: 0.45 })) // Nägel dunkel, sonst gehen sie im Blech und im OSB unter
  const kantenMat = new THREE.LineBasicMaterial({ color: '#3a2413' })
  const gitterMat = new THREE.LineBasicMaterial({ color: '#4a5157' })
  const lfdVon = (id) => (exp.schritte.find((q) => q.id === id) || {}).lfd ?? 0
  /** Mesh für ein Bauteil (oder ein Stück davon: 'blech' bzw. Nagelnummer) in seiner Endlage */
  function teilMesh(b, stueck) {
    let geo, drive = null, len = 0
    const metall = !!b.teile
    if (metall) {
      const zyl = b.teile.zyl || [], reihe = b.familie && b.familie.orte, halb = HALB.test(stueck) ? stueck : null, nur = stueck == null || stueck === 'blech' || halb ? null : [].concat(stueck)
      // Nummern zählen Einzelteile der Reihe (Steine, Halter), sonst Schrauben/Nägel, sonst Körper (Klammern, Gitter)
      const koerper = nur && typeof nur[0] === 'string' ? nur.filter((i) => typeof i === 'string').map((i) => b.teile.quader[+i.slice(1)]) : null
      const t = koerper ? { quader: koerper, zyl: nur.filter((i) => typeof i === 'number').map((i) => zyl[i]) } : stueck === 'blech' ? { quader: b.teile.quader } : nur ? (zyl.length ? { zyl: nur.map((i) => zyl[i]) } : { quader: nur.map((i) => b.teile.quader[i]) }) : b.teile
      const fam = reihe || !nur ? familieImHaus(b, exp, nur, halb) : null
      const pg = partsGeometry({ ...b, teile: fam ? { zyl: reihe || stueck === 'blech' ? [] : zyl } : t }, fein)
      if (!pg && !fam) return null
      geo = fam && pg ? mergeGeometries([fam, pg.geo], false) : fam || pg.geo
      if (pg) { drive = pg.drive; len = pg.len }
    } else geo = b.profil ? profileGeometry(b, rand) : boxGeometry(b, rand)
    if (b.rolle === 'GKS') { // Kopf sitzt 0,3 mm im Karton und wäre ohne Bohrung in der Platte unsichtbar: für das Bild 1 mm vorziehen
      const [x, y, z] = b.familie.orte[0].slice(4, 7)
      geo.translate(x * MM, z * MM, -y * MM)
    }
    geos.push(geo)
    const base = (typeof [].concat(stueck)[0] === 'number' && b.teile.zyl && !(b.familie && b.familie.orte)) || (metall && /^NAG/.test(b.material || '')) ? nagelMat : metall ? metallMat(b) : holzMat(b)
    const m = new THREE.Mesh(geo, base)
    m.castShadow = true; m.receiveShadow = !metall || !!(b.teile.quader && b.teile.quader.length) // Bänder im Schatten sonst hell
    m.userData.part = b
    if (b.bauteilart === 'Gerüst') { m.userData.seite = geruestSeite(b, haus); m.receiveShadow = true; m.castShadow = b.rolle !== 'GRN' }
    m.visible = false
    // Kerben im Holz und Dosenlöcher in der Platte sind erst zu sehen, wenn das Drehbuch sie sägt (saegen)
    // stufen = Formen nacheinander, jede ab dem Schritt, der sie herstellt
    const gelocht = plattenLoecher(b, exp), stufe = (q) => { const g = boxGeometry(q, rand); geos.push(g); return g }
    let stufen = null
    const nische = wolleNischen(b, exp), vorher = nische && wolleNischen(b, exp, true)
    if (nische) {
      const spaeter = exp.schritte.find((q) => q.modul === b.modul && q.vorlage === 'wand.schliessen')
      stufen = [{ geo: vorher ? stufe(vorher) : geo }, ...(!vorher || vorher.kerben.length < nische.kerben.length ? [{ geo: stufe(nische), schritt: spaeter && spaeter.id }] : [])]
    }
    if (gelocht) {
      geos.push(gelocht.roh, gelocht.kanten, gelocht.rand)
      const rand0 = new THREE.LineSegments(gelocht.rand, kantenMat)
      m.add(new THREE.LineSegments(gelocht.kanten, kantenMat), rand0)
      stufen = [{ geo: gelocht.roh }, { geo, schritt: b.schritt, rand: rand0 }]
    } else if (b.lage && b.kerben && b.kerben.length) {
      const ids = [...new Set(b.kerben.map((k) => k.schritt))].sort((p, q) => lfdVon(p) - lfdVon(q))
      stufen = [{ geo: stufe({ ...b, kerben: null }) }, ...ids.map((id, i) => ({ geo: i === ids.length - 1 ? geo : stufe({ ...b, kerben: b.kerben.filter((k) => ids.indexOf(k.schritt) <= i) }), schritt: id }))]
    }
    if (!gelocht && (b.bauteilart === 'Beplankung' && b.profil) || !gelocht && /^(FSB|GKP)$/.test(b.rolle)) { // Plattenkanten nachziehen, sonst verschwimmen die Fugen
      const eg = new THREE.EdgesGeometry(geo, 30)
      if (b.rolle === 'GKP' && exp.familien[b.familie?.typ]?.koerper.length > 1) eg.setAttribute('position', new THREE.Float32BufferAttribute(ohneNaht([...eg.attributes.position.array]), 3))
      geos.push(eg)
      m.add(new THREE.LineSegments(eg, kantenMat))
    }
    if (b.rolle === 'LGT') { // Lüftungsgitter: Drahtnetz statt geschlossenem Blech, sonst sieht es luftdicht aus
      const g = gitterLinien(typeof [].concat(stueck)[0] === 'number' ? [].concat(stueck).map((i) => b.teile.quader[i]) : b.teile.quader)
      geos.push(g)
      m.add(new THREE.LineSegments(g, gitterMat))
    }
    scene.add(m)
    geo.computeBoundingBox()
    return { m, base, drive, len, bb: geo.boundingBox.clone(), metall, stufen }
  }
  const kippen = new Map() // Wandrahmen: liegt, bis ein späteres Kapitel ihn aufrichtet
  const saegen = [] // Kerbe oder Dosenloch: ab hier gesägt
  const weg = [] // temporäre Teile (Montagelatten): ab hier abgebaut
  const mm3 = (v) => new THREE.Vector3(v[0] * MM, v[2] * MM, -v[1] * MM)

  /** Biegsames Rohr: solange es sich biegt, folgt ein fein geteilter Schlauch der Achse f(s, wert) aus dem Drehbuch, danach zeigt es wieder die Familie */
  function biegsam(m, b, k) {
    if (k.laenge) return kabel(m, b, k)
    const q = b.familie.orte[0], fam = exp.familien[q[0]].koerper[0], l = Math.hypot(...q.slice(7, 10)) * 1000, n = 80, weich = new THREE.CylinderGeometry(fam.d / 2, fam.d / 2, l, 18, n)
    // s zählt ab dem Rohrende, an dem die Achse im Drehbuch beginnt
    const pos = weich.attributes.position, s = [], quer = []
    for (let i = 0; i < pos.count; i++) { s.push(l / 2 - pos.getY(i)); quer.push([pos.getX(i), pos.getZ(i)]) }
    geos.push(weich)
    return { ...k, fertig: m.geometry, weich, biege(wert) {
      for (let i = 0; i < pos.count; i++) {
        const p = k.f(s[i], wert), v = k.f(s[i] + 1, wert), r = R(p), t = R(v).sub(r).normalize(), oben = new THREE.Vector3(0, 1, 0), seit = oben.clone().cross(t).normalize()
        r.addScaledVector(seit, quer[i][0] * MM).addScaledVector(oben, quer[i][1] * MM)
        pos.setXYZ(i, r.x, r.y, r.z)
      }
      pos.needsUpdate = true; weich.computeVertexNormals(); weich.computeBoundingSphere()
    } }
  }

  /** Kabel mit eigenem Weg (laenge, f) in alle Richtungen: der Querschnitt wird von Ring zu Ring weitergedreht, damit er sich an senkrechten Stücken nicht verdrillt */
  function kabel(m, b, k) {
    // lange Heizrohre liefern ihre Bogenpunkte (`stellen`) selbst, sonst alle 12 mm ein Ring
    const r = exp.familien[b.familie.orte[0][0]].koerper[0].d / 2 * MM, seg = 12, s = k.stellen || Array.from({ length: Math.ceil(k.laenge / 12) + 1 }, (_, i, a = Math.ceil(k.laenge / 12)) => (k.laenge * i) / a)
    const punkte = (wert) => s.map((q) => R(k.f(q, wert))), weich = schlauch(punkte(k.stationen[0].von), r, seg)
    geos.push(weich)
    return { ...k, fertig: m.geometry, weich, biege(wert) { schlauch(punkte(wert), r, seg, weich) } }
  }

  /** Schritt mit Drehbuch (dachRegie.js): ein Teilschritt je Kapitel, Kamera steht im Kapitel fest */
  function kapitelBauen(buch, st, teile, t0) {
    const start = []
    let tt = t0
    for (const k of buch.kapitel) { for (const q of k.kippen || []) kippen.set(q.id, { ...q, s: tt + q.start, e: tt + q.start + q.dauer }); start.push(tt); tt += k.dauer }
    const fertig = new Map() // Bauteil → gezeigte Stücke
    buch.kapitel.forEach((k, i) => {
      const ph = { t0: start[i], t1: start[i] + k.dauer, step: st, box: new THREE.Box3(), text: k.text, kap: k }
      phases.push(ph)
      for (const w of k.saegen || []) saegen.push({ b: w.b, schritt: w.schritt, s: start[i] + w.start })
      for (const w of k.weg || []) weg.push({ b: w.b, teil: w.teil, s: start[i] + w.start })
      for (const w of k.bewegungen || []) {
        const tm = teilMesh(w.b, w.teil)
        if (!tm) continue
        if (!fertig.has(w.b)) fertig.set(w.b, [])
        fertig.get(w.b).push(w.teil)
        if (w.b.bauteilart !== 'Gerüst') all.union(tm.bb)
        st.box.union(tm.bb); ph.box.union(tm.bb)
        const s0 = start[i] + w.start
        const from = w.von ? mm3(w.von) : tm.drive ? tm.drive.clone().multiplyScalar(-Math.max(0.03, tm.len)) : new THREE.Vector3(0, 0.3, 0)
        tracks.push({
          m: tm.m, teil: w.teil, base: tm.base, stufen: tm.stufen, live: null, step: st, from, s: s0, e: s0 + w.dauer, schraube: !w.von && !!tm.drive,
          lager: w.lager ? mm3(w.lager) : null, hub: (w.hub || 0) * MM,
          // Kippen: liegt flach auf dem Boden (Drehachse in y durch x/z) und wird aufgerichtet
          kippId: w.kippId,
          // Stationen: Teil wandert nacheinander über mehrere Plätze (Fenster ausgepackt, Flügel ausgehängt, eingehängt)
          stationen: w.stationen ? w.stationen.map((q) => ({ s: start[q.kapitel ?? i] + q.start, e: start[q.kapitel ?? i] + q.start + q.dauer, v: mm3(q.lage), w: q.winkel || 0 })) : null,
          angel: w.angel ? mm3(w.angel) : null, winkel0: w.winkel0 || 0,
          kurve: w.kurve ? biegsam(tm.m, w.b, { f: w.kurve.f, laenge: w.kurve.laenge, stellen: w.kurve.stellen, stationen: w.kurve.stationen.map((q) => ({ s: start[q.kapitel ?? i] + q.start, e: start[q.kapitel ?? i] + q.start + q.dauer, von: q.von, bis: q.bis })) }) : null,
          // Gelenk: Teil klappt in der Ebene y/z (Bodentreppe), f(wert) = [Winkel um x, dy, dz], kommt zur Lage aus den Stationen dazu
          gelenk: w.gelenk ? { f: w.gelenk.f, quer: w.gelenk.quer, stationen: w.gelenk.stationen.map((q) => ({ s: start[q.kapitel ?? i] + q.start, e: start[q.kapitel ?? i] + q.start + q.dauer, von: q.von, bis: q.bis })) } : null,
          kipp: w.kipp ? { s: start[w.kipp.kapitel ?? i] + w.kipp.start, e: start[w.kipp.kapitel ?? i] + w.kipp.start + w.kipp.dauer, p: mm3([w.kipp.x, 0, w.kipp.z]), sgn: w.kipp.sgn || 1 } : null,
          kran: w.kran ? { s: start[w.kran.kapitel] + w.kran.start, e: start[w.kran.kapitel] + w.kran.start + w.kran.dauer, h: w.kran.hoehe * MM } : null,
        })
      }
    })
    // Sicherheitsnetz: was das Drehbuch vergisst, erscheint am Schluss statt zu fehlen (Test meldet es)
    for (const b of teile) {
      if (fertig.has(b)) continue
      const tm = teilMesh(b)
      if (tm) tracks.push({ m: tm.m, base: tm.base, live: null, step: st, from: new THREE.Vector3(), s: tt - 0.5, e: tt - 0.1 })
    }
    return tt
  }

  const staebe = new Map(), stab = (b) => { if (!staebe.has(b)) staebe.set(b, alsStab(b)); return staebe.get(b) }
  const T_TEIL = 0.55, T_MIN = 1.6, T_MAX = 6, T_LEER = 2.6
  for (const s of steps) {
    const teile = exp.bauteile.filter((b) => b.schritt === s.id && (b.profil || b.lage || b.teile)).sort((a, b) => a.reihenfolge - b.reihenfolge).map(wandId ? stab : (b) => b)
    const st = { id: s.id, nr: s.nr, title: s.titel, t0: t, lfd: s.lfd, box: new THREE.Box3(), lage: s.montage && s.montage.stand ? `Stand: ${s.montage.stand}` : s.id }
    const buch = wandId ? wandRegie(s, exp, wandId, stab) : modulId ? modulBuch.get(s.id) : regie(s, teile, haus, exp.bauteile, exp)
    if (buch) {
      t = kapitelBauen(buch, st, teile, t)
    } else if (!teile.length) {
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
          const tm = teilMesh(b)
          if (!tm) return
          const { m, base, metall, bb } = tm
          // Schrauben/Nägel/Klammern entlang ihrer Achse eintreiben (Spitze setzt an der Oberfläche an), Winkel/Bänder
          // ohne Achse kurz von oben anlegen; Holz von oben einsetzen
          const hub = b.bauteilart === 'Balken' ? 0.9 : b.bauteilart === 'Beplankung' || b.bauteilart === 'Lattung' ? 0.35 : 0.6
          const from = !metall ? new THREE.Vector3(0, hub, 0)
            : tm.drive ? tm.drive.clone().multiplyScalar(-Math.max(0.03, tm.len)) : new THREE.Vector3(0, 0.15, 0)
          st.box.union(bb); all.union(bb); ph.box.union(bb)
          const s0 = t + (n > 1 ? (i / (n - 1)) * (dur - T_TEIL) : 0)
          tracks.push({ m, base, live: null, step: st, from, s: s0, e: s0 + T_TEIL, schraube: metall && !!b.teile.zyl && b.teile.zyl.length > 0 })
        })
        t += dur
      }
    }
    st.t1 = t
    STEPS.push(st)
  }
  for (const tr of tracks) if (tr.kippId && kippen.has(tr.kippId)) { const q = kippen.get(tr.kippId); tr.dreh = { winkel: Math.PI / 2 - (q.neigung || 0), s: q.s, e: q.e, p: mm3(q.p), achse: Rdir(q.achse) } }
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

  // Bleistiftrisse, Kranseile und Figuren: Hilfen der Anleitung, keine Bauteile
  const rissMat = new THREE.MeshBasicMaterial({ color: '#1f2a33' })
  const schnurMat = new THREE.MeshBasicMaterial({ color: '#1d5fa8' }), lochMat = new THREE.MeshBasicMaterial({ color: '#2b2018' }), hilfsholzMat = new THREE.MeshStandardMaterial({ color: '#e3c48f', roughness: 0.85 })
  const leiterMat = new THREE.MeshStandardMaterial({ color: '#c9ced2', metalness: 0.6, roughness: 0.4 })
  const farbMats = new Map(), farbMat = (f) => { if (!farbMats.has(f)) farbMats.set(f, new THREE.MeshStandardMaterial({ color: f, roughness: 0.6 })); return farbMats.get(f) } // Kabelende, einzelne Ader, Silikonfuge
  const seilMat = new THREE.MeshBasicMaterial({ color: '#2a2a2a' })
  const seilGeo = new THREE.CylinderGeometry(0.012, 0.012, 1, 6).translate(0, 0.5, 0)
  geos.push(seilGeo)
  const risse = [], seile = []
  for (const ph of phases) {
    const k = ph.kap
    if (!k) continue
    if (Array.isArray(k.risse)) {
      for (const r of k.risse) {
        for (const y of [haus.y0 + 82, haus.y1 - 82]) {
          const g = new THREE.BoxGeometry(0.005, 0.0015, 0.165)
          geos.push(g)
          const m = new THREE.Mesh(g, rissMat)
          m.position.copy(R([r.x, y, haus.z1 + 1])); m.visible = false
          scene.add(m); risse.push({ m, s: ph.t0 + r.ab, step: ph.step })
        }
      }
    }
    for (const q of [].concat(k.schnur || [])) {
      const a = R(q.a), b = R(q.b), m = new THREE.Mesh(new THREE.BoxGeometry(a.distanceTo(b), q.rund ? q.breit * MM : q.holz ? q.holz * MM : 0.0015, (q.breit || 4) * MM), q.farbe ? farbMat(q.farbe) : q.holz ? hilfsholzMat : q.dunkel ? lochMat : schnurMat) // holz = Dicke eines Hilfsholzes (Klotz, Richtbrett), kein Bauteil
      geos.push(m.geometry)
      m.position.copy(a).add(b).multiplyScalar(0.5); m.quaternion.setFromUnitVectors(new THREE.Vector3(1, 0, 0), b.clone().sub(a).normalize()); m.visible = false
      scene.add(m); risse.push({ m, s: ph.t0 + (q.ab || 0), step: ph.step, e: q.nur === false ? Infinity : q.bis !== undefined ? ph.t0 + q.bis : ph.t1 })
    }
    for (const q of k.stapel || []) { // Dachsteine auf Vorrat: gleiche Form wie das Bauteil, das im nächsten Schritt gedeckt wird
      const g0 = familieImHaus(q.b, exp, [q.ort])
      if (!g0) continue
      geos.push(g0)
      const g = new THREE.Group()
      for (let i = 0; i < q.n; i++) { const m = new THREE.Mesh(g0, metallMat(q.b)); m.position.copy(mm3([0, 0, 40 * i])); m.castShadow = m.receiveShadow = true; g.add(m) }
      g.visible = false
      scene.add(g); risse.push({ m: g, s: ph.t0 + (q.ab || 0), step: ph.step, e: ph.t1 })
    }
    for (const l of k.leitern || []) { // Auflegeleiter, Bockleiter: gemietetes Werkzeug, kein Bauteil
      const a = R(l.a), b = R(l.b), len = a.distanceTo(b), g = new THREE.Group(), halb = (l.breite || 380) * MM / 2
      const holm = new THREE.BoxGeometry(0.03, len, 0.05).translate(0, len / 2, 0), spr = new THREE.CylinderGeometry(0.014, 0.014, halb * 2, 8).rotateZ(Math.PI / 2)
      geos.push(holm, spr)
      for (const q of [-halb, halb]) { const m = new THREE.Mesh(holm, leiterMat); m.position.x = q; m.castShadow = true; g.add(m) }
      for (let q = 0.2; q < len - 0.1; q += 0.28) { const m = new THREE.Mesh(spr, leiterMat); m.position.y = q; g.add(m) }
      const y = b.clone().sub(a).normalize(), quer = l.quer ? Rdir(l.quer) : new THREE.Vector3(1, 0, 0)
      g.matrixAutoUpdate = false; g.matrix.makeBasis(quer, y, quer.clone().cross(y)).setPosition(a); g.visible = false
      scene.add(g); risse.push({ m: g, s: ph.t0 + (l.ab || 0), step: ph.step, e: ph.t1 })
    }
    for (const q of k.seile || []) {
      const g = new THREE.Group()
      for (const [dx, dy] of [[0, -1500], [0, 1500]]) {
        const v = new THREE.Vector3(-dx * MM, 2.4, dy * MM), m = new THREE.Mesh(seilGeo, seilMat)
        m.position.copy(R([dx, dy, 0])); m.scale.y = v.length()
        m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), v.normalize())
        g.add(m)
      }
      const auf = new THREE.Mesh(seilGeo, seilMat); auf.position.y = 2.4; auf.scale.set(1.4, 12, 1.4); g.add(auf)
      g.visible = false
      scene.add(g)
      seile.push({ g, p: R([q.x, q.y, q.z]), s: ph.t0 + q.start, e: ph.t0 + q.start + q.dauer, h: q.hoehe * MM })
    }
  }
  // In Schritten mit Drehbuch ist alles, was schon steht, hellgrau: nur die Teile dieses Schritts haben Farbe
  const grauMat = new THREE.MeshStandardMaterial({ color: '#cfccc5', roughness: 0.95 }), grauDuenn = vorn(grauMat.clone())
  const grauFuer = (m) => (m.polygonOffset ? grauDuenn : grauMat)
  for (const m of wandKontext) m.userData.farbig = m.material
  // Durchsichtiges Holz, damit man sieht, wie weit und in welchem Winkel eine Schraube darin steckt
  const glasMat = new THREE.MeshStandardMaterial({ color: '#d9b27c', roughness: 0.6, transparent: true, opacity: 0.32, depthWrite: false })
  const personen = [1, 2].map((nr) => { const g = createPerson(nr); g.visible = false; scene.add(g); return g })

  if (look) {
    look.upgrade(scene)
    for (const m of mats.values()) if (m.userData.tint != null) m.color.setHex(m.userData.tint)
  }

  // Innenräume: beim eigenen Drehen und Zoomen bleibt der Raum einsehbar (freieSicht.js)
  const sicht = wandId || modulId ? createFreieSicht() : null
  if (sicht) {
    const helfer = new Set(personen.flatMap((g) => { const l = []; g.traverse((o) => l.push(o)); return l }))
    scene.traverse((o) => { if (o.material && !helfer.has(o)) [].concat(o.material).forEach(sicht.material) })
    ;[grauMat, grauDuenn, glasMat, ...mats.values()].forEach(sicht.material)
    if (look && look.ao) sicht.material(look.ao.normalMaterial)
  }
  const raumBei = sicht && raeume(exp)
  let raum = null, raumKapitel = null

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
  const HOCH = 16 / 10
  /** feste Kamera eines Kapitels; auf schmalen Bildschirmen weiter weg, damit derselbe Ausschnitt zu sehen ist */
  const kameraVon = (k) => (camera.aspect < 1 && k.kamera.hochkant) || k.kamera // eigene Kamera für das hochkant gehaltene Handy, ihr Abstand passt schon
  function kapitelKamera(k) {
    const eigen = kameraVon(k), z = R(eigen.ziel), p = R(eigen.pos)
    camGoal.target.copy(z)
    let f = eigen !== k.kamera ? 1.65 : Math.min(2.2, Math.max(1, HOCH / camera.aspect))
    if (sicht) { // im Raum erst den Blickwinkel weiten (höchstens 62°), dann zurückgehen: die Kamera bleibt möglichst im Raum
      const w = Math.min(f, 1.65), fov = THREE.MathUtils.radToDeg(2 * Math.atan(Math.tan(THREE.MathUtils.degToRad(20)) * w))
      f /= w
      if (Math.abs(camera.fov - fov) > 0.01) { camera.fov = fov; camera.updateProjectionMatrix() }
    }
    camGoal.pos.copy(p.sub(z).multiplyScalar(f).add(z))
  }
  // Schnitt durchs Haus: Wände zwischen Kamera und Blickpunkt bleiben weg, auch wenn die Kamera auf dem Handy weiter hinten steht
  const wandAchsen = exp.module.filter((m) => /^W\d+$/.test(m.id) && m.achse).map((m) => ({ id: m.id, seite: m.art === 'AW' && m.aussen ? `Seite ${m.aussen}` : null, a: m.achse.start, b: m.achse.ende, h: m.hoehe }))
  function imWeg(k) {
    kapitelKamera(k)
    const p = [camGoal.pos.x / MM, -camGoal.pos.z / MM, camGoal.pos.y / MM], z = kameraVon(k).ziel, weg = new Set(), l = Math.hypot(z[0] - p[0], z[1] - p[1]) || 1, q = [-(z[1] - p[1]) / l, (z[0] - p[0]) / l]
    for (const s of [-900, -450, 0, 450, 900]) {
      const e = [z[0] + q[0] * s, z[1] + q[1] * s], r = [e[0] - p[0], e[1] - p[1]]
      for (const w of wandAchsen) {
        const v = [w.b[0] - w.a[0], w.b[1] - w.a[1]], n = r[0] * v[1] - r[1] * v[0]
        if (Math.abs(n) < 1) continue
        const c = [w.a[0] - p[0], w.a[1] - p[1]], t = (c[0] * v[1] - c[1] * v[0]) / n, u = (c[0] * r[1] - c[1] * r[0]) / n, rand = 160 / Math.hypot(...v)
        if (t > -0.05 && t < 1 - 200 / l && u > -rand && u < 1 + rand && p[2] + (z[2] - p[2]) * t < w.h + 300 && !k.schnitt.includes(w.id)) { weg.add(w.id); if (w.seite) weg.add(w.seite) }
      }
    }
    return weg
  }
  for (const q of modulLoecher) { const ph = phases.find((f) => f.kap === q.kapitel); q.t = ph ? ph.t0 + q.ab : q.abLfd ? Infinity : 0; q.lfd = ph ? ph.step.lfd : q.abLfd || 0 }
  const ACHSE_Y = new THREE.Vector3(0, 0, 1) // Revit y quer zum First (Vorzeichen: Spitze kippt nach +x)
  for (const tr of tracks) { const w = weg.find((q) => q.b === tr.m.userData.part && (!q.teil || q.teil.includes(tr.teil))); tr.weg = w ? w.s : Infinity }
  const bisLfd = Math.max(0, ...phases.map((p) => p.step.lfd ?? lfdVon(p.step.id)))
  for (const tr of tracks) if (tr.stufen) for (const q of tr.stufen.slice(1)) { const v = saegen.find((c) => c.b === tr.m.userData.part && (!c.schritt || c.schritt === q.schritt)); q.s = v ? v.s : lfdVon(q.schritt) <= bisLfd ? 0 : Infinity }
  const HOCHACHSE = new THREE.Vector3(0, 1, 0), FIRSTACHSE = new THREE.Vector3(1, 0, 0), QUERACHSE = new THREE.Vector3(0, 0, 1)
  const drehung = (tt, q) => { const x = clamp((tt - q.s) / (q.e - q.s)); return x * x * (3 - 2 * x) }
  /** Eine lange Wand läuft oft durch mehrere Räume: alle auf der Seite, von der aus gearbeitet wird */
  function nebenraeume(v) {
    const w = wandId && wandAchsen.find((q) => q.id === wandId)
    if (!w) return []
    const d = [w.b[0] - w.a[0], w.b[1] - w.a[1]], l = Math.hypot(...d) || 1, n = [-d[1] / l, d[0] / l], seite = Math.sign(v[0] * n[0] + v[1] * n[1]) || 1, dazu = new Set()
    for (let i = 1; i < 12; i++) { const q = raumBei([w.a[0] + (d[0] * i) / 12 + n[0] * seite * 450, w.a[1] + (d[1] * i) / 12 + n[1] * seite * 450]); if (q && q !== raum) dazu.add(q) }
    return [...dazu].flatMap((q) => q.rechtecke)
  }
  /** Raum um den Blickpunkt freihalten, dazu den Arbeitsbereich des Schritts darin (Deckenbalken, Leitungen in der Wand) */
  function raumFrei() {
    if (!sicht) return
    const ph = currentPhase(), k = ph.kap && ph.kap.kamera && kameraVon(ph.kap)
    const aus = () => { if (sicht.aktiv) sicht.setze([]); raum = raumKapitel = null }
    // feste Kapitelkamera: nur in Raumhöhe, Übersichten von oben bleiben wie sie sind (auf dem Handy steht sie weiter hinten und damit oft hinter der Wand oder unter der Bodenplatte)
    const z = state.free ? [controls.target.x / MM, -controls.target.z / MM] : k ? k.ziel : null
    if (!z) return aus()
    // der Blickpunkt liegt oft genau auf der Wand: ein Stück zur Kapitelkamera hin steht man im Raum
    const v = k ? [k.pos[0] - k.ziel[0], k.pos[1] - k.ziel[1]] : [0, 0], l = Math.hypot(...v)
    let neu = null
    for (const d of l > 1 ? [0, 150, 300, 450] : [0]) if ((neu = raumBei([z[0] + (l > 1 ? (v[0] / l) * d : 0), z[1] + (l > 1 ? (v[1] / l) * d : 0)]))) break
    if (!state.free && (!neu || k.pos[2] > haus.z1)) return aus()
    if (!neu) neu = raum
    if (neu === raum && raumKapitel === ph.step) return
    raum = neu; raumKapitel = ph.step
    if (!raum) return aus()
    const oben = haus.z1 - 40, quader = [...raum.rechtecke, ...nebenraeume(v)].slice(0, MAX - 1).map(([x0, y0, x1, y1]) => new THREE.Box3().setFromPoints([R([x0, y0, 0]), R([x1, y1, oben])]))
    const arbeit = new THREE.Box3(), rand = new THREE.Vector3(0.3, 0, 0.3), hoch = quader.map((q) => { const w = q.clone().expandByVector(rand); w.min.y = -Infinity; w.max.y = Infinity; return w })
    for (const tr of tracks) if (tr.step === ph.step) {
      if (!tr.m.geometry.boundingBox) tr.m.geometry.computeBoundingBox()
      for (const w of hoch) { const q = tr.m.geometry.boundingBox.clone().intersect(w); if (!q.isEmpty()) arbeit.union(q) }
    }
    if (arbeit.isEmpty()) return sicht.setze(quader)
    arbeit.expandByScalar(0.002)
    if (modulId === 'DK') arbeit.min.y = Math.max(arbeit.min.y, quader[0].max.y) // was von der Decke hängt, liegt ohnehin im Raum; Wandköpfe davor dürfen weg
    for (const q of quader) if (q.max.y < arbeit.max.y) q.max.y = arbeit.max.y // Arbeit an der Decke: der Raum reicht bis Oberkante der Teile
    sicht.setze(quader, [arbeit])
  }
  function apply() {
    const tt = state.t
    const jetzt = currentPhase()
    const glas = (jetzt.kap && jetzt.kap.glas) || []
    const ohne = (!state.free && jetzt.kap && jetzt.kap.ohne) || []
    for (const tr of tracks) {
      const x = (tt - tr.s) / (tr.e - tr.s)
      const m = tr.m
      m.visible = (tt >= tr.s || (!!tr.kran && tt >= tr.kran.s)) && tt < tr.weg && !ohne.includes(m.userData.seite) && !ohne.includes(m.userData.part.rolle)
      // Bewegung: Holz sanft absetzen, Schrauben gleichmäßig eintreiben
      const k = tr.schraube ? clamp((x - 0.25) / 0.75) : ease(x)
      const op = tr.kran ? clamp((tt - tr.kran.s) * 3) : clamp(x * 3.5)
      const glow = tt < tr.s ? 0 : tt < tr.e ? 1 : clamp(1 - (tt - tr.e) / 1.2)
      if (op < 1 || glow > 0) {
        if (!tr.live) { tr.live = tr.base.clone(); tr.live.emissive = new THREE.Color(); if (sicht) { delete tr.live.userData.freieSicht; sicht.material(tr.live) } }
        const glas = tr.base.userData.opacity
        tr.live.transparent = op < 1 || glas != null; tr.live.opacity = op * (glas != null ? glas : 1); tr.live.depthWrite = op >= 1 && glas == null
        tr.live.emissive.copy(BLACK).lerp(GLOW, glow * 0.6)
        m.material = tr.live
      } else m.material = jetzt.kap && tr.step !== jetzt.step && m.userData.part.bauteilart !== 'Gerüst' && !(jetzt.kap.farbig || []).includes(m.userData.part) ? grauFuer(tr.base) : tr.base
      if (tr.lager) { // liegt im Paket, wird angehoben, verschoben und abgesetzt
        const q = ease(x)
        m.position.copy(tr.lager).multiplyScalar(1 - q)
        m.position.y += tr.hub * Math.min(1, 4 * Math.min(clamp(x), 1 - clamp(x)))
        if (tr.kran) m.position.y += tr.kran.h * (1 - ease((tt - tr.kran.s) / (tr.kran.e - tr.kran.s)))
      } else m.position.copy(tr.from).multiplyScalar(1 - k)
      if (tr.stationen) {
        let v = tr.from, w = tr.winkel0
        for (const q of tr.stationen) { const f = ease((tt - q.s) / (q.e - q.s)); if (f <= 0) break; v = v.clone().lerp(q.v, f); w += (q.w - w) * f }
        m.position.copy(v)
        if (tr.angel) { // Fensterflügel dreht um seine Bänder
          m.quaternion.setFromAxisAngle(HOCHACHSE, w)
          m.position.add(tr.angel).sub(tr.angel.clone().applyQuaternion(m.quaternion))
        }
      }
      if (tr.gelenk) {
        let wert = tr.gelenk.stationen[0].von
        for (const q of tr.gelenk.stationen) { if (tt <= q.s) break; wert = q.von + (q.bis - q.von) * drehung(tt, q) }
        const [w, y, z] = tr.gelenk.f(wert)
        m.quaternion.setFromAxisAngle(tr.gelenk.quer ? QUERACHSE : FIRSTACHSE, w)
        m.position.add(mm3(tr.gelenk.quer ? [y, 0, z] : [0, y, z])) // quer: Drehung in der Ebene x/z
      }
      if (tr.stufen) {
        m.geometry = tr.stufen[0].geo
        for (const q of tr.stufen.slice(1)) { if (tt >= q.s) m.geometry = q.geo; if (q.rand) q.rand.visible = tt >= q.s }
      }
      if (tr.kurve) {
        let wert = tr.kurve.stationen[0].von
        for (const q of tr.kurve.stationen) { const f = ease((tt - q.s) / (q.e - q.s)); if (f <= 0) break; wert = q.von + (q.bis - q.von) * f }
        m.position.set(0, 0, 0)
        if (wert !== tr.kurve.wert && wert !== 0) tr.kurve.biege(wert)
        tr.kurve.wert = wert
        m.geometry = wert === 0 ? tr.kurve.fertig : tr.kurve.weich
      }
      if (tr.kipp) {
        const w = -tr.kipp.sgn * (Math.PI / 2) * (1 - ease((tt - tr.kipp.s) / (tr.kipp.e - tr.kipp.s)))
        m.quaternion.setFromAxisAngle(ACHSE_Y, w)
        m.position.sub(tr.kipp.p).applyQuaternion(m.quaternion).add(tr.kipp.p)
      }
      if (tr.dreh) { // Wandrahmen: Endlage ist stehend, davor liegt er mit dem Rähm zur Hausmitte
        m.quaternion.setFromAxisAngle(tr.dreh.achse, tr.dreh.winkel * (1 - drehung(tt, tr.dreh)))
        m.position.sub(tr.dreh.p).applyQuaternion(m.quaternion).add(tr.dreh.p)
      }
      if (glas.includes(m.userData.part) && tt >= tr.e) m.material = glasMat
      if (jetzt.kap && (jetzt.kap.grau || []).includes(m.userData.part)) m.material = grauFuer(tr.base)
    }
    const ph = jetzt
    const kap = ph.kap
    for (const r of risse) r.m.visible = ph.step === r.step && tt >= r.s && tt < (r.e ?? Infinity)
    for (const q of seile) {
      const x = (tt - q.s) / (q.e - q.s)
      q.g.visible = x >= 0 && x < 1.15
      q.g.position.copy(q.p); q.g.position.y += q.h * (1 - ease(x))
    }
    const leute = (kap && kap.personen) || []
    personen.forEach((g, i) => {
      const p = leute.find((q) => q.nr === i + 1)
      g.visible = !!p
      if (!p) return
      g.position.copy(R(p.pos))
      const q = p.mitKippen && kippen.get(p.mitKippen.id)
      if (q) { // geht mit dem Rahmen auf die Wand zu: erst am Rähm, ab 1,75 m Höhe an den Ständern
        const a = (q.neigung || 0) + (Math.PI / 2 - (q.neigung || 0)) * drehung(tt, q), r = p.mitKippen.r, weit = r * Math.sin(a) > 1750 ? 1750 / Math.tan(a) : r * Math.cos(a)
        g.position.addScaledVector(Rdir(q.rein), (weit - r) * MM)
      }
      g.rotation.y = Math.atan2(p.blick[0] - p.pos[0], -(p.blick[1] - p.pos[1]))
    })
    if (kap) {
      const da = (x) => tt - ph.t0 >= (x.ab || 0) && (x.bis === undefined || tt - ph.t0 < x.bis)
      const masse = (kap.masse || []).filter(da), fahnen = (kap.fahnen || []).filter(da)
      overlay.set(`${phases.indexOf(ph)}|${(kap.masse || []).map((x) => +da(x)).join('')}|${(kap.fahnen || []).map((x) => +da(x)).join('')}`, { masse, fahnen })
    } else overlay.set('', null)
    const jetztLfd = ph.step && ph.step.lfd != null ? ph.step.lfd : Infinity
    const schnitt = !state.free && kap && kap.schnitt ? imWeg(kap) : null
    const da = (!state.free && kap && kap.waende) || null // nur diese Nachbarwände zeigen (Innenwände stünden sonst im Bild)
    for (const m of wandKontext) {
      const u = m.userData
      m.visible = u.lfd < jetztLfd && jetztLfd < u.bis && !(u.echt && ohne.includes(u.modul)) && !(da && !(u.echt && !u.an) && !da.includes(u.echt ? u.an : u.modul)) && !(schnitt && schnitt.has(u.an || u.modul))
        && !(u.stopfen && (jetztLfd > u.stopfen.lfd || tt >= u.stopfen.t))
      m.material = glas.includes('wand') || glas.includes(u.modul) ? glasMat : kap ? (u.echt || u.farbe ? u.farbig : grauMat) : u.farbig
    }
    zone.material.opacity = ph.leer ? 0.07 : 0
    zoneEdges.material.opacity = ph.leer ? 0.9 : 0
    zone.visible = !!ph.leer
    // Kapitel haben ihre feste Kamera; Schritte ohne Drehbuch zeigen den ganzen Schritt, ohne je Teilschritt zu springen
    if (!state.free) { if (kap) kapitelKamera(kap); else aimAt(ph.leer || ph.step.box.isEmpty() ? all : ph.step.box) }
    emit()
  }
  function emit() {
    if (!hooks.onFrame) return
    const ph = currentPhase()
    hooks.onFrame({
      t: state.t, playing: state.playing, free: state.free,
      phase: { text: ph.text, titel: ph.kap ? ph.kap.titel : null, step: ph.step.nr, stepTitle: ph.step.title, lage: ph.step.lage, index: phases.indexOf(ph) },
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
    raumFrei()
    naheGrenze(camera, controls.target, 0.03)
    if (look) look.render(); else renderer.render(scene, camera)
    overlay.render()
    raf = requestAnimationFrame(loop)
  }
  raf = requestAnimationFrame(loop)
  apply()
  if (import.meta.env.DEV) window.__roof = { scene, camera, controls, state, apply }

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
      betonMat.dispose(); wolleMat.dispose(); gkMat.dispose(); gkBadMat.dispose(); ground.geometry.dispose(); ground.material.dispose()
      zoneGeo.dispose(); zone.material.dispose(); zoneEdges.geometry.dispose(); zoneEdges.material.dispose()
      rissMat.dispose(); kantenMat.dispose(); nagelMat.dispose(); schnurMat.dispose(); hilfsholzMat.dispose(); lochMat.dispose(); grauMat.dispose(); grauDuenn.dispose(); gitterMat.dispose(); glasMat.dispose(); seilMat.dispose()
      for (const g of personen) { g.traverse((o) => o.geometry && o.geometry.dispose()); g.userData.mats.forEach((m) => m.dispose()) }
      overlay.dispose()
      if (look) look.dispose()
      renderer.dispose()
      if (renderer.domElement.parentNode) renderer.domElement.parentNode.removeChild(renderer.domElement)
    },
  }
}
