/**
 * Materialbilder aus der Revit-Geometrie: je Bauteilbuchstabe ein Beispielbauteil (Maße aus dem Export)
 * offscreen mit Three.js rendern. Ein gemeinsamer Renderer, Ergebnis als data-URL, im Speicher gecacht.
 */
import * as THREE from 'three'
import { toCreasedNormals } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { familieGeometry, oberflaeche, partsGeometry } from './teileGeo.js'

const SIZE = 320
const cache = new Map()

function grainTex(base, dark, light, seed, vertical = false) {
  const c = document.createElement('canvas'); c.width = 128; c.height = 512
  const g = c.getContext('2d'); let s = seed
  const r = () => { s = (s * 16807) % 2147483647; return s / 2147483647 }
  g.fillStyle = base; g.fillRect(0, 0, 128, 512)
  for (let i = 0; i < 40; i++) {
    const x = r() * 128; g.strokeStyle = r() > 0.5 ? dark : light; g.lineWidth = 0.6 + r() * 2.2; g.globalAlpha = 0.08 + r() * 0.2
    g.beginPath(); g.moveTo(x, 0); for (let y = 0; y <= 512; y += 16) g.lineTo(x + Math.sin(y / 60 + i) * 3, y); g.stroke()
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace
  if (!vertical) t.rotation = Math.PI / 2
  t.center.set(0.5, 0.5)
  return t
}
function strandTex(base, seed) {
  const c = document.createElement('canvas'); c.width = 256; c.height = 256
  const g = c.getContext('2d'); let s = seed
  const r = () => { s = (s * 16807) % 2147483647; return s / 2147483647 }
  g.fillStyle = base; g.fillRect(0, 0, 256, 256)
  for (let i = 0; i < 900; i++) {
    g.save(); g.translate(r() * 256, r() * 256); g.rotate(r() * Math.PI)
    const v = 120 + r() * 90; g.fillStyle = `rgba(${v},${v * 0.78},${v * 0.45},.35)`; g.fillRect(-9, -2, 18 + r() * 10, 3 + r() * 3); g.restore()
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t
}

/**
 * Schraube oder Nagel in der Form seiner Bauart: Vollgewinde mit Zylinderkopf (VG), Tellerkopf, Senkkopf mit Teilgewinde,
 * Rillennagel. Kleine Teile werden in der Länge gestaucht gezeigt, sonst sieht man Kopf und Gewinde nicht.
 */
function stift(add, mat, d, L, m) {
  const len = Math.min(L, d * 14), r = d / 2, nagel = /^NAG|KNG/.test(mat)
  const p = [] // Profil [Radius, Tiefe], von oben
  if (/VG/.test(mat)) p.push([0, 0], [r * 1.3, 0], [r * 1.3, d * 0.9])
  else if (/TK/.test(mat)) p.push([0, -d * 0.35], [r * 1.2, -d * 0.35], [r * 2.6, 0], [r * 2.6, d * 0.12], [r * 0.9, d * 0.3])
  else if (nagel) p.push([0, -d * 0.35], [r * 2.1, -d * 0.35], [r * 2.1, 0])
  else p.push([0, 0], [r * 1.9, 0], [r * 0.9, d * 0.7])
  const ab = nagel ? len * 0.3 : /VG/.test(mat) ? d * 1.1 : len * 0.42, steig = d * (nagel ? 0.35 : 0.6)
  p.push([r * (nagel ? 0.95 : 0.72), p[p.length - 1][1] + 0.0001], [r * (nagel ? 0.95 : 0.72), ab])
  for (let t = ab; t < len - d * 1.2; t += steig) p.push([r * (nagel ? 1.08 : 1), t + steig * 0.5], [r * (nagel ? 0.92 : 0.66), t + steig])
  p.push([0, len])
  const g = new THREE.LatheGeometry(p.map(([x, y]) => new THREE.Vector2(Math.max(x, 0), -y)), 28)
  return add(g, m)
}

const flaeche = (b) => { const { bunt, ...o } = oberflaeche(b); return new THREE.MeshStandardMaterial({ ...o, vertexColors: !!bunt, side: THREE.DoubleSide }) }

/** Kurzform des Bauteils für die Kachel: lange Hölzer gekürzt, Platten in Proportion verkleinert */
function buildObject(b) {
  const art = b.bauteilart || '', mat = b.material || ''
  const L = (b.laenge || 100) / 1000, B = (b.b || 50) / 1000, H = (b.h || 50) / 1000
  const grp = new THREE.Group(), disp = []
  const add = (geo, m) => { const mesh = new THREE.Mesh(geo, m); grp.add(mesh); disp.push(geo, m); return mesh }

  const stahl = () => new THREE.MeshStandardMaterial({ color: 0xc3c9ce, metalness: 0.35, roughness: 0.38, side: THREE.DoubleSide })
  if (b.familie && b.familie.koerper) { // Bauteilfamilie: echtes Lochbild
    add(familieGeometry(b.familie), art === 'Winkelverbinder' ? stahl() : flaeche(b))
    grp.children[0].rotation.x = -Math.PI / 2 // z der Familie nach oben
    grp.rotation.set(0.5, -0.75, 0)
    return { grp, disp }
  }
  if (b.teile && b.teile.zyl && b.teile.zyl.length && !(b.teile.quader || []).length && /^(SCH|NAG)/.test(mat)) {
    const z = b.teile.zyl[0]
    stift(add, mat, (z[6] || 5) / 1000, Math.hypot(z[3] - z[0], z[4] - z[1], z[5] - z[2]) / 1000, stahl())
    grp.rotation.set(0.35, 0, -0.8)
    return { grp, disp }
  }
  if (b.teile) { // Rinne, Dachstein, Gerüst …: Einzelteile aus Revit
    const pg = partsGeometry(b, true)
    if (pg) pg.geo.computeBoundingBox()
    const sz = pg ? pg.geo.boundingBox.getSize(new THREE.Vector3()).toArray().sort((x, y) => y - x) : [1, 0]
    if (pg && (sz[1] > sz[0] * 0.1 || art === 'Gerüst')) { // ganze Reihen (Halter, Klammern) wären nur Punkte
      pg.geo.center()
      add(pg.geo, flaeche(b))
      grp.rotation.set(0.45, -0.6, 0)
      return { grp, disp }
    }
  }
  if (b.profil && /-NF$/.test(mat)) { // Platte mit Nut und Feder: Randstück, damit man das Profil erkennt
    const y0 = b.profil.punkte[0][0], z0 = b.profil.punkte[0][1], k = 0.5 / 675
    const shape = new THREE.Shape(b.profil.punkte.map(([y, z]) => new THREE.Vector2((y - y0) * k, (z - z0) * k * 2)))
    const m = new THREE.MeshStandardMaterial({ map: strandTex('#c9a15e', 7), roughness: 0.85 })
    m.map.wrapS = m.map.wrapT = THREE.RepeatWrapping; m.map.repeat.set(3, 3); disp.push(m.map)
    add(new THREE.ExtrudeGeometry(shape, { depth: 0.62, bevelEnabled: false }), m)
    grp.rotation.set(0.5, -0.5, 0)
    return { grp, disp }
  }
  if (art === 'Verbindungsmittel') {
    const d = B, len = L, steel = new THREE.MeshStandardMaterial({ color: 0xb4bac0, metalness: 0.8, roughness: 0.32 })
    const shaft = add(new THREE.CylinderGeometry(d / 2, d / 2 * 0.55, len, 20), steel); shaft.position.y = -len / 2
    const head = add(new THREE.CylinderGeometry(d, d * 0.85, d * 0.45, 24), steel); head.position.y = d * 0.2
    const turns = Math.round(len / (d * 0.9)) // Gewinde andeuten
    for (let i = 2; i < turns; i++) {
      const ring = add(new THREE.TorusGeometry(d / 2 * (1 - 0.4 * i / turns), d * 0.07, 6, 18), steel)
      ring.rotation.x = Math.PI / 2 + 0.25; ring.position.y = -i * d * 0.9
    }
    grp.rotation.z = -0.9; grp.rotation.y = 0.5
    return { grp, disp }
  }
  if (art === 'Zugverankerung') {
    const steel = new THREE.MeshStandardMaterial({ color: 0xb7bdc2, metalness: 0.7, roughness: 0.4 })
    const h = Math.max(L, 0.2), w = Math.max(B, 0.05), t = 0.004
    add(new THREE.BoxGeometry(w, h, t), steel).position.set(0, h / 2, 0)
    add(new THREE.BoxGeometry(w, t, 0.09), steel).position.set(0, t / 2, 0.045)
    grp.rotation.set(0.35, -0.85, 0)
    return { grp, disp }
  }
  // Geberit-Teile: echtes Dreiecksnetz aus Revit (t, d, z in mm; d zeigt zum Raum = zur Kamera)
  if (b.mesh && b.mesh.v && b.mesh.v.length >= 9) {
    const v = b.mesh.v, pos = new Float32Array(v.length)
    for (let i = 0; i < v.length; i += 3) { pos[i] = v[i] / 1000; pos[i + 1] = v[i + 2] / 1000; pos[i + 2] = v[i + 1] / 1000 }
    let geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setIndex(b.mesh.f)
    const gr = b.mesh.gruppen || []
    gr.forEach((x, i) => geo.addGroup(x.start * 3, x.anzahl * 3, i))
    geo = toCreasedNormals(geo, THREE.MathUtils.degToRad(35)); geo.center()
    const base = art === 'Sanitärobjekt'
      ? new THREE.MeshStandardMaterial({ color: 0xf6f5f1, roughness: 0.18, metalness: 0.02, side: THREE.DoubleSide })
      : new THREE.MeshStandardMaterial({ color: 0xb4bcc3, roughness: 0.42, metalness: 0.55, side: THREE.DoubleSide })
    const m = gr.length ? gr.map((x) => { if (!x.farbe) return base; const c = base.clone(); c.color = new THREE.Color(x.farbe); disp.push(c); return c }) : base
    add(geo, m)
    grp.rotation.set(0.25, -0.6, 0)
    return { grp, disp }
  }
  if (art === 'Rohr' || art === 'Formteil') {
    const d = (b.d || B) / 1000, r = d / 2, pp = /^PP/.test(mat)
    // Farbe aus dem Revit-Material (Export „farbe“), sonst Silent-PP dunkel wie in Revit
    const m = new THREE.MeshStandardMaterial({ color: b.farbe ? new THREE.Color(b.farbe) : (pp ? 0x2e3033 : 0xf2f2ef), roughness: pp ? 0.5 : 0.35 })
    if (art === 'Formteil') {
      const w = THREE.MathUtils.degToRad(b.winkel || 90), R = d * 1.4
      add(new THREE.TorusGeometry(R, r, 20, 40, w), m)
      // Muffen an beiden Enden
      for (const a of [0, w]) {
        const sock = add(new THREE.CylinderGeometry(r * 1.12, r * 1.12, d * 0.9, 28), m)
        sock.position.set(R * Math.cos(a), R * Math.sin(a), 0); sock.rotation.z = a
        sock.position.add(new THREE.Vector3(-Math.sin(a), Math.cos(a), 0).multiplyScalar((a ? 1 : -1) * d * 0.45))
      }
      grp.rotation.set(0.5, -0.5, 0)
    } else {
      const len = d * 4.5
      add(new THREE.CylinderGeometry(r, r, len, 32), m).rotation.z = Math.PI / 2
      if (pp) { const sock = add(new THREE.CylinderGeometry(r * 1.12, r * 1.12, d * 0.9, 32), m); sock.rotation.z = Math.PI / 2; sock.position.x = len / 2 }
      if (/^ML/.test(mat)) { // Systemrohr: Aufdruck-Streifen andeuten
        const st = add(new THREE.CylinderGeometry(r * 1.01, r * 1.01, len * 0.7, 32, 1, true, 0, 0.5), new THREE.MeshStandardMaterial({ color: 0x5b7fa6, roughness: 0.5 }))
        st.rotation.z = Math.PI / 2
      }
      grp.rotation.set(0.45, -0.55, 0)
    }
    return { grp, disp }
  }
  if (art === 'Beplankung' || art === 'Dämmung' || /^(OSB|HFU|DAE|GK)/.test(mat)) {
    const s = 0.9 / Math.max(L, B) // Platte auf 0,9 „Einheiten“ skalieren, Dicke betont
    const t = Math.max(H * s * 2.2, 0.03)
    let m
    if (/^HFU/.test(mat)) m = new THREE.MeshStandardMaterial({ map: strandTex('#8a6a48', 11), roughness: 0.95, color: 0xb59473 })
    else if (art === 'Dämmung' || /^DAE/.test(mat)) m = new THREE.MeshStandardMaterial({ color: 0xe8d98a, roughness: 1 })
    else if (/^GK/.test(mat)) m = new THREE.MeshStandardMaterial({ color: 0xe8e6e1, roughness: 0.95 })
    else m = new THREE.MeshStandardMaterial({ map: strandTex('#c9a15e', 7), roughness: 0.85 })
    if (m.map) disp.push(m.map)
    add(new THREE.BoxGeometry(L * s, B * s, t), m)
    grp.rotation.set(-1.05, 0, 0.55)
    return { grp, disp }
  }
  // Holz: Querschnitt maßstäblich, Länge auf etwa 4 × Querschnitt gekürzt (Stirnseite sichtbar)
  const q = Math.max(B, H), s = 0.42 / q, len = Math.min(L, q * 4.2) * s
  const side = new THREE.MeshStandardMaterial({ map: grainTex('#b07a44', 'rgba(92,52,22,1)', 'rgba(214,168,110,1)', 5), roughness: 0.75 })
  const endc = document.createElement('canvas'); endc.width = endc.height = 128
  const eg = endc.getContext('2d'); eg.fillStyle = '#c99a63'; eg.fillRect(0, 0, 128, 128)
  for (let i = 1; i < 14; i++) { eg.strokeStyle = 'rgba(120,74,36,.35)'; eg.lineWidth = 1.5; eg.beginPath(); eg.arc(10, 138, i * 11, 0, Math.PI * 2); eg.stroke() }
  const endTex = new THREE.CanvasTexture(endc); endTex.colorSpace = THREE.SRGBColorSpace
  const end = new THREE.MeshStandardMaterial({ map: endTex, roughness: 0.85 })
  disp.push(side.map, endTex, end)
  const mesh = add(new THREE.BoxGeometry(len, B * s, H * s), [end, end, side, side, side, side])
  mesh.rotation.set(0.42, -0.7, 0)
  return { grp, disp }
}

let shared = null
function renderer() {
  if (shared) return shared
  const r = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true })
  r.setPixelRatio(1); r.setSize(SIZE, SIZE, false); r.toneMapping = THREE.ACESFilmicToneMapping
  shared = r
  return r
}

/** data-URL für ein Bauteil (Schlüssel: Art, Material, Maße) */
export function partThumb(b) {
  const key = [b.bauteilart, b.material, Math.round(b.laenge), Math.round(b.b), Math.round(b.h), b.mesh ? b.mesh.v.length : '', b.familie ? b.familie.typ : ''].join('|')
  if (cache.has(key)) return cache.get(key)
  let url = null
  try {
    const r = renderer()
    const scene = new THREE.Scene()
    scene.add(new THREE.HemisphereLight(0xffffff, 0x8a7a66, 2.2))
    const sun = new THREE.DirectionalLight(0xfff1dc, 2.6); sun.position.set(2, 3, 4); scene.add(sun)
    const { grp, disp } = buildObject(b)
    scene.add(grp)
    // Kamera so setzen, dass das Objekt die Kachel füllt
    const box = new THREE.Box3().setFromObject(grp), c = box.getCenter(new THREE.Vector3()), sz = box.getSize(new THREE.Vector3())
    const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.01, 50)
    const half = Math.max(sz.x, sz.y) * 0.58
    Object.assign(cam, { left: -half, right: half, top: half, bottom: -half }); cam.updateProjectionMatrix()
    cam.position.set(c.x, c.y, c.z + 10); cam.lookAt(c)
    r.render(scene, cam)
    url = r.domElement.toDataURL('image/png')
    disp.forEach((d) => d && d.dispose && d.dispose())
  } catch (e) {
    console.error('Materialbild konnte nicht gerendert werden', e)
  }
  cache.set(key, url)
  return url
}
