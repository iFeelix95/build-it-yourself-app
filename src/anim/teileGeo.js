/**
 * Geometrie und Oberfläche der Bauteile aus `teile` (Verbinder, Bleche, Dachhaut, Fenster, Gerüst): gemeinsam für die
 * Haus-Szene (roofScene.js) und die Materialbilder (partThumb.js), damit das Bild in der Liste genau das Teil aus
 * der Animation zeigt.
 */
import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { rohrweg } from './rohrweg.js'

export const MM = 0.001

/** Revit (x, y, z) mm → Three (x, z, −y) m */
export const R = (p) => new THREE.Vector3(p[0] * MM, p[2] * MM, -p[1] * MM)
export const Rdir = (v) => new THREE.Vector3(v[0], v[2], -v[1])

/**
 * Metall und Dachhaut je Rolle (M3-Rollen schon vorbereitet, Abstimmung mit Thread „Hülle dicht machen“ 21.12.):
 * Dachsteine ziegelrot, Bleche/Rinne Stahl beschichtet anthrazit, Kunststoff schwarz, Alu blank, Edelstahl/verzinkt.
 */
export const OBERFLAECHE = {
  verzinkt: { color: '#b9bfc4', metalness: 0.85, roughness: 0.38 },
  edelstahl: { color: '#c8ccd0', metalness: 0.9, roughness: 0.26 },
  alu: { color: '#d3d6d9', metalness: 0.9, roughness: 0.3 },
  anthrazit: { color: '#3a3e42', metalness: 0.3, roughness: 0.5 },
  kunststoff: { color: '#1d1e20', metalness: 0, roughness: 0.6 },
  dachstein: { color: '#8f3d27', metalness: 0, roughness: 0.82 },
  messing: { color: '#c9a24a', metalness: 0.75, roughness: 0.35 },
  isorot: { color: '#c23b2e', metalness: 0, roughness: 0.75 },
  isoblau: { color: '#2f6fb5', metalness: 0, roughness: 0.75 },
  grau: { color: '#8d959b', metalness: 0, roughness: 0.55 }, // Spülkasten
  bunt: { color: '#ffffff', metalness: 0.15, roughness: 0.5, bunt: true }, // Farbe je Körper (vertexColors)
  weiss: { color: '#eceeee', metalness: 0, roughness: 0.45 },
  gitter: { color: '#d0d4d8', metalness: 0.6, roughness: 0.4, opacity: 0.25 },
  kg: { color: '#b5602a', metalness: 0, roughness: 0.5 }, // KG-Rohr orange
  haustuer: { color: '#5b6670', metalness: 0.1, roughness: 0.5 },
  einstand: { color: '#a08a63', metalness: 0, roughness: 0.9 }, // PU-Recyclingplatte
  glas: { color: '#a9c4cc', metalness: 0.1, roughness: 0.05, opacity: 0.35 },
  dichtband: { color: '#3c3f42', metalness: 0, roughness: 0.9 },
  douglasie: { color: '#b98260', metalness: 0, roughness: 0.75 },
  latte: { color: '#cfb38c', metalness: 0, roughness: 0.85 },
  osb: { color: '#c79f63', metalness: 0, roughness: 0.9 },
  moertel: { color: '#8f8f8a', metalness: 0, roughness: 0.95 },
  wolle: { color: '#d9c25e', metalness: 0, roughness: 1 },
  klebeband: { color: '#2c5f9e', metalness: 0, roughness: 0.55 },
  miete: { color: '#d9822b', metalness: 0.2, roughness: 0.5 },
  gelblack: { color: '#e3b21c', metalness: 0.15, roughness: 0.45 }, // pulverbeschichtetes Lukengeländer
  duofix: { color: '#2f6ea3', metalness: 0.2, roughness: 0.5 }, // blau lackierter Rahmen
  gipskarton: { color: '#ece8de', metalness: 0, roughness: 0.95 },
  gipsbad: { color: '#b9cfb2', metalness: 0, roughness: 0.95 }, // imprägniert, Karton grün
  schwarz: { color: '#2b2e31', metalness: 0.5, roughness: 0.5 }, // phosphatierte Schnellbauschraube
  netz: { color: '#5f7f9a', metalness: 0.2, roughness: 0.6 },
  eps: { color: '#f1f2ef', metalness: 0, roughness: 1 },
  schuettung: { color: '#b9a98c', metalness: 0, roughness: 1 },
  schaum: { color: '#7fb0d6', metalness: 0, roughness: 0.9 },
  noppen: { color: '#5a626a', metalness: 0, roughness: 0.55 },
  heizrohr: { color: '#e9682a', metalness: 0, roughness: 0.45 }, // in echt weiß, zur Unterscheidung kräftig
  bahn: { color: '#59636c', metalness: 0.1, roughness: 0.7 }, // Abdichtungsbahn
  bahnrand: { color: '#8b98a3', metalness: 0.1, roughness: 0.6 },
  estrich: { color: '#cbc4b6', metalness: 0, roughness: 0.75 },
  kabel: { color: '#8f999f', metalness: 0, roughness: 0.6 }, // Mantelleitung NYM, grau
  folie: { color: '#e6eef2', metalness: 0, roughness: 0.35, opacity: 0.8 }, // Dampfbremsfolie, Balken scheinen durch
  dose: { color: '#e07b1f', metalness: 0, roughness: 0.55 }, // Hohlwanddose, orange
}
const ROLLE_OBERFLAECHE = {
  GKP: 'gipskarton', GKS: 'schwarz', GKL: 'latte', GKZ: 'latte',
  DKP: 'gipskarton', DKQ: 'schwarz', GAP: 'gipskarton', GAL: 'gipskarton', GAH: 'latte', GAS: 'schwarz', GAT: 'schwarz', GAD: 'bunt', // Decke und Außenwände
  DST: 'dachstein', OGS: 'dachstein', FST: 'dachstein', FES: 'dachstein',
  RIN: 'anthrazit', RVB: 'anthrazit', REN: 'anthrazit', RST: 'anthrazit', FAR: 'anthrazit', TBL: 'anthrazit', RHT: 'anthrazit', FRS: 'anthrazit',
  TKM: 'kunststoff', LFR: 'kunststoff', LGT: 'gitter', SKL: 'edelstahl', OSS: 'edelstahl', FKL: 'edelstahl', FLH: 'edelstahl',
  // Haustechnik Teil 1: Rohre durch Bodenplatte, Decke und Dach
  GLR: 'kg', GLB: 'kg', GLA: 'kg', SRR: 'kg', SRB: 'kg', HEF: 'kunststoff', SLR: 'kunststoff', ABR: 'kunststoff', ABF: 'kunststoff', TWR: 'weiss', TWF: 'kunststoff', TWH: 'latte', TWZ: 'latte', VWH: 'latte', VWE: 'bunt', VWF: 'kunststoff', DUL: 'kunststoff', DUF: 'kunststoff', MAN: 'dichtband', DUA: 'kunststoff', DUS: 'kunststoff', DUR: 'dachstein',
  KWR: 'weiss', KWF: 'kunststoff', THL: 'latte', THP: 'osb', TAM: 'dichtband', TAA: 'bunt', TLR: 'kunststoff', TLF: 'bunt', TVA: 'bunt', TVR: 'weiss', TVF: 'kunststoff', // Küche und Technikraum
  FBF: 'verzinkt', FBQ: 'duofix', FBU: 'grau', FBV: 'grau', FBE: 'eps', FBG: 'schuettung', FBR: 'schaum', FBN: 'noppen', FBS: 'kunststoff', FBH: 'heizrohr', // Fußbodenaufbau
  FBB: 'bahn', FBL: 'bahnrand', FBW: 'weiss', FBC: 'kunststoff', FBT: 'eps', FBP: 'kunststoff', FBX: 'bunt', FBY: 'messing', FBZ: 'estrich', // Boden im ganzen Haus
  // Fenster/Türen (M3)
  FEN: 'weiss', FFL: 'weiss', HST: 'weiss', HSF: 'weiss', FGL: 'glas', HSG: 'glas', HTU: 'haustuer', HTB: 'haustuer', TWV: 'verzinkt', FBK: 'douglasie',
  FMB: 'dichtband', FBD: 'dichtband', DBA: 'dichtband', FSR: 'verzinkt', FKZ: 'kunststoff', TSP: 'einstand', FBA: 'alu',
  // Fassade (M3): Stülpschalung Douglasie
  FSB: 'douglasie', FLB: 'douglasie', FAL: 'douglasie', FGA: 'douglasie', FEB: 'douglasie', FLA: 'latte',
  MLT: 'latte', // Montagelatten
  // Rohbauwände (22.12.2026)
  ULH: 'latte', ALL: 'latte', ANB: 'latte', TRL: 'latte', MDG: 'latte', DGF: 'wolle', KLF: 'klebeband', KLR: 'klebeband', AUK: 'kunststoff', QMB: 'moertel', SPB: 'dichtband',
  GRN: 'netz', // Dachfang-Schutzwand
  ELK: 'kabel', ELH: 'bunt', ELD: 'bunt', ILA: 'latte', ILB: 'klebeband', // Elektro in den Wänden, Installationsebene
  DKD: 'wolle', DKF: 'folie', DKC: 'edelstahl', DKB: 'klebeband', DKL: 'latte', DKH: 'bunt', DKK: 'kabel', // Decke von unten
  LUW: 'latte', LUK: 'weiss', LUD: 'weiss', LUL: 'latte', LUG: 'gelblack', LUR: 'gelblack', LUB: 'gelblack', ZPQ: 'latte', ZPG: 'weiss', ZPI: 'grau', ZPT: 'weiss', ZPU: 'weiss', ZPO: 'weiss', ZPN: 'grau', ZPP: 'kunststoff', ZPA: 'glas', // Bodenluke, Zählerplatz
  FLP: 'alu', FLV: 'verzinkt', FEV: 'edelstahl', FSS: 'edelstahl',
}
const MATERIAL_OBERFLAECHE = [[/^GKBI/, 'gipsbad'], [/^SCH-GK/, 'schwarz'], [/^ISO-.*-ROT$/, 'isorot'], [/^ISO-.*-BLAU$/, 'isoblau'], [/^FF-(WW|UEB|UEW|UE)-|^MAP-/, 'messing']]
export const oberflaeche = (b) => OBERFLAECHE[(b.rolle === 'ZPI' && /-REIHEN$/.test(b.familie && b.familie.orte ? b.familie.orte[0][0] : '') && 'kunststoff') || (MATERIAL_OBERFLAECHE.find(([r]) => r.test(b.material || '')) || [])[1] || ROLLE_OBERFLAECHE[b.rolle] || 'verzinkt']

/** Revit-Material einzelner Körper einer Familie (Geberit-Elemente: Rahmen, Spülkasten, Rohre, Schrauben) */
const KOERPER_FARBE = { 'HSB Duofix blau': 'duofix', 'HSB Kunststoff grau': 'grau', 'HSB Kunststoff weiß': 'weiss', 'HSB Kunststoff schwarz': 'kunststoff', 'HSB Stahl verzinkt': 'verzinkt', 'HSB Messing': 'messing', 'HSB Kunststoff orange': 'dose', 'HSB Alu': 'alu', 'HSB Dämmschlauch blau': 'isoblau', 'HSB Dämmschlauch rot': 'isorot' }

/**
 * Kanten einer Platte aus zwei Körpern (Türausschnitt) ohne die Naht dazwischen, die sonst wie eine Fuge aussieht.
 * p = Punktpaare aus EdgesGeometry; auf Höhe der Naht bleibt nur der Rand der Türöffnung übrig.
 */
export function ohneNaht(p) {
  const ext = [0, 1, 2].map((i) => { let lo = Infinity, hi = -Infinity; for (let k = i; k < p.length; k += 3) { lo = Math.min(lo, p[k]); hi = Math.max(hi, p[k]) } return [lo, hi] })
  const folge = [0, 1, 2].sort((a, b) => ext[b][1] - ext[b][0] - ext[a][1] + ext[a][0]), [h, l, t] = folge, eps = (ext[h][1] - ext[h][0]) * 1e-3
  const raus = [], naht = []
  for (let k = 0; k < p.length; k += 6) {
    const z = p[k + h], flach = Math.abs(z - p[k + 3 + h]) < eps && z > ext[h][0] + eps && z < ext[h][1] - eps
    if (flach) naht.push([Math.min(p[k + l], p[k + 3 + l]), Math.max(p[k + l], p[k + 3 + l]), z]); else for (let i = 0; i < 6; i++) raus.push(p[k + i])
  }
  const [A, B] = ext[l], z = naht.length ? naht[0][2] : 0, unten = [] // Beine der Platte: senkrechte Kanten, die unten beginnen und an der Naht enden
  for (let k = 0; k < p.length; k += 6) if (Math.min(p[k + h], p[k + 3 + h]) < ext[h][0] + eps && Math.abs(Math.max(p[k + h], p[k + 3 + h]) - z) < eps) unten.push(p[k + l])
  const innen = unten.filter((x) => x > A + eps && x < B - eps).sort((a, b) => a - b), links = unten.some((x) => x < A + eps), rechts = unten.some((x) => x > B - eps)
  const von = links ? innen[0] : A, bis = rechts ? innen[innen.length - 1] : B // Türöffnung zwischen den Beinen oder bis zum Plattenrand
  if (bis > von) for (const tiefe of ext[t]) { const a = [0, 0, 0], b = [0, 0, 0]; a[h] = b[h] = z; a[t] = b[t] = tiefe; a[l] = von; b[l] = bis; raus.push(...a, ...b) }
  return raus
}

/**
 * Gebohrte Platte (Dosenlöcher): Kanten der rohen Platte und die Lochränder auf der Sichtseite, getrennt, damit die Löcher
 * im Bild erst beim Sägen erscheinen. Rückgabe null, wenn die Familie keine Löcher hat.
 */
export const PLATTE = /^(GKP|DKP|GAP)$/
export function plattenLoecher(b, exp) {
  const f = PLATTE.test(b.rolle) && b.familie && exp.familien && exp.familien[b.familie.typ], o = f && b.familie.orte[0]
  if (!f || !f.koerper.some((k) => (k.loecher || []).length || (k.fenster || []).length)) return null
  const lage = new THREE.Matrix4().makeBasis(Rdir(o.slice(4, 7)), Rdir(o.slice(7, 10)), Rdir(o.slice(10, 13))).setPosition(R(o.slice(1, 4)))
  const roh = { ...f, koerper: f.koerper.map((k) => ({ ...k, loecher: [], fenster: [] })) }, tafel = familieGeometry({ ...f, koerper: [roh.koerper[0]] }), vorn = f.koerper[f.koerper.length - 1], pts = []
  for (const [x0, y0, x1, y1] of vorn.fenster || []) { const r = [[x0, y0], [x1, y0], [x1, y1], [x0, y1]]; r.forEach((q, i) => { for (const e of [q, r[(i + 1) % 4]]) pts.push(new THREE.Vector3(...e, vorn.o[2] + vorn.dicke + 0.3).multiplyScalar(MM)) }) }
  for (const [x, y, d] of vorn.loecher) for (let i = 0; i < 48; i++) for (const j of [i, i + 1]) { const a = (j * Math.PI) / 24; pts.push(new THREE.Vector3(x + (Math.cos(a) * d) / 2, y + (Math.sin(a) * d) / 2, vorn.o[2] + vorn.dicke + 0.3).multiplyScalar(MM)) }
  const g = familieGeometry(roh), kanten = new THREE.EdgesGeometry(tafel, 30), rand = new THREE.BufferGeometry().setFromPoints(pts)
  for (const q of [g, kanten, rand]) q.applyMatrix4(lage)
  tafel.dispose()
  return { roh: g, kanten, rand }
}

/** Dreiecke umdrehen, falls eine Lage-Basis gespiegelt ist (sonst wären die Flächen innen) */
export function fixWinding(g, m) {
  if (m.determinant() >= 0) return
  const idx = g.index
  if (idx) for (let i = 0; i < idx.count; i += 3) { const a = idx.getX(i + 1); idx.setX(i + 1, idx.getX(i + 2)); idx.setX(i + 2, a) }
  else for (const at of Object.values(g.attributes)) {
    const n = at.itemSize, w = at.array
    for (let i = 0; i < at.count; i += 3) for (let j = 0; j < n; j++) { const a = (i + 1) * n + j, c = (i + 2) * n + j, t = w[a]; w[a] = w[c]; w[c] = t }
  }
}

/**
 * Kopfform je Verbindungsmittel (Ø als Vielfaches von d, Höhe in mm, Lage zur Oberfläche):
 * TK Tellerkopf liegt auf, VG Zylinderkopf versenkt bündig, HB Senkkopf bündig, Nägel Flachkopf liegt auf.
 */
function kopf(material, d) {
  if (/^SCH-TK/.test(material)) return { r: 1.25 * d, h: 2.2, auf: true }
  if (/^SCH-VG/.test(material)) return { r: 0.65 * d, h: 5, auf: false }
  if (/^SCH-HB/.test(material)) return { r: 1.0 * d, h: 3, auf: false }
  if (/^NAG/.test(material)) return { r: 1.25 * d, h: 1.4, auf: true }
  return { r: 1.05 * d, h: Math.max(1.5, 0.5 * d), auf: true }
}

/**
 * Verbindungsmittel und Metallteile (R17): Bauteil mit `teile` = Einzelteile aus Revit (Welt-mm).
 * zyl [x0,y0,z0,x1,y1,z1,d] (Schraube/Nagel, Spitze bei p1), quader [o(3),ex(3),ey(3),ez(3),lx,ly,lz] (Winkel, Band, Klammer).
 * Schrauben und Nägel bekommen den Kopf ihrer Bauart, damit man Einschraubpunkt und Richtung erkennt.
 * Rückgabe: Geometrie + mittlere Eintreibrichtung und -länge (für die Animation).
 */
const UP = new THREE.Vector3(0, 1, 0)
export function partsGeometry(b, fein) {
  const gs = []
  const drive = new THREE.Vector3()
  let lenSum = 0, nZyl = 0
  const seg = fein ? 10 : 6
  for (const z of b.teile.zyl || []) {
    const a = R(z.slice(0, 3)), e = R(z.slice(3, 6))
    const len = a.distanceTo(e)
    if (len < 1e-4) continue
    const d = (z[6] || 4) * MM
    if (b.bauteilart === 'Gerüst' || d > 0.02) { // Gerüstrohr, Richtstütze, Rolle: gerades Rohr ohne Kopf und Spitze
      const g = new THREE.CylinderGeometry(d / 2, d / 2, len, d > 0.02 ? 10 : 4)
      g.translate(0, len / 2, 0).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(UP, e.clone().sub(a).normalize()))
      g.translate(a.x, a.y, a.z)
      gs.push(g.toNonIndexed())
      continue
    }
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
    const g = k[15] // schräg gesägt: Umriss statt Rechteck
      ? new THREE.ExtrudeGeometry(new THREE.Shape(k[15].map(([a, c]) => new THREE.Vector2(a / k[12], c / k[13]))), { depth: 1, bevelEnabled: false })
      : new THREE.BoxGeometry(1, 1, 1).translate(0.5, 0.5, 0.5)
    const m = new THREE.Matrix4().makeBasis(ex, ey, ez).setPosition(o)
    g.applyMatrix4(m)
    fixWinding(g, m)
    gs.push(g.index ? g.toNonIndexed() : g)
  }
  if (!gs.length) return null
  for (const g of gs) { g.deleteAttribute('uv') }
  const m = mergeGeometries(gs, false)
  m.computeVertexNormals()
  return { geo: m, drive: nZyl ? drive.normalize() : null, len: nZyl ? lenSum / nZyl : 0 }
}


/** Kontur mit weniger Punkten (Abweichung höchstens tol mm), für Teile, die hundertfach im Bild sind */
function vereinfacht(k, tol) {
  const lauf = (a, b) => {
    const [x0, y0] = k[a], [x1, y1] = k[b], l = Math.hypot(x1 - x0, y1 - y0) || 1
    let weit = tol, bei = -1
    for (let i = a + 1; i < b; i++) { const d = Math.abs((x1 - x0) * (k[i][1] - y0) - (y1 - y0) * (k[i][0] - x0)) / l; if (d > weit) { weit = d; bei = i } }
    return bei < 0 ? [k[a]] : [...lauf(a, bei), ...lauf(bei, b)]
  }
  const m = k.length >> 1
  const r = [...lauf(0, m), ...lauf(m, k.length - 1), k[k.length - 1]]
  return r.length >= 3 ? r : k
}

/** Kontur [[x, y], …] mit runden Ecken (Radius r) als Shape */
function rundeKontur(k, r) {
  const s = new THREE.Shape()
  if (!r) { k.forEach(([x, y], i) => (i ? s.lineTo(x, y) : s.moveTo(x, y))); s.closePath(); return s }
  const n = k.length
  for (let i = 0; i < n; i++) {
    const p = k[i], a = k[(i + n - 1) % n], c = k[(i + 1) % n]
    const to = (q) => { const l = Math.hypot(q[0] - p[0], q[1] - p[1]); const t = Math.min(r, l / 2) / l; return [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t] }
    const e = to(a), f = to(c)
    if (i) s.lineTo(...e); else s.moveTo(...e)
    s.quadraticCurveTo(p[0], p[1], ...f)
  }
  s.closePath()
  return s
}

/** Langes Rohr aus wenigen Punkten (nur an den Bögen dicht): `pkt` in den Einheiten der Rückgabe, ohne Stirnflächen */
export function schlauch(pkt, r, seg, ziel) {
  const n = pkt.length - 1, g = ziel || new THREE.CylinderGeometry(r, r, 1, seg, n, true), pos = g.attributes.position, p = pkt.map((q) => (q.isVector3 ? q : new THREE.Vector3(...q)))
  let quer = null
  for (let i = 0; i <= n; i++) {
    // Richtung = Mittel der beiden Stücke, damit lange Geraden den Bogenanfang nicht verdrehen
    const a = i ? p[i].clone().sub(p[i - 1]).normalize() : new THREE.Vector3(), b = i < n ? p[i + 1].clone().sub(p[i]).normalize() : new THREE.Vector3(), t = a.add(b).normalize()
    if (!quer) quer = Math.abs(t.y) < 0.9 ? new THREE.Vector3(0, 1, 0) : new THREE.Vector3(1, 0, 0)
    quer.addScaledVector(t, -quer.dot(t)).normalize()
    const c = t.clone().cross(quer)
    for (let j = 0; j <= seg; j++) {
      const w = (j / seg) * Math.PI * 2, v = p[i].clone().addScaledVector(quer, Math.cos(w) * r).addScaledVector(c, -Math.sin(w) * r)
      pos.setXYZ(i * (seg + 1) + j, v.x, v.y, v.z)
    }
  }
  pos.needsUpdate = true; g.computeVertexNormals(); g.computeBoundingSphere()
  if (!ziel) g.deleteAttribute('uv')
  return g
}

/** Punktzug mit runden Bögen als Rohr (Wandstärke nur an den Enden sichtbar) oder voller Stab */
function rohrGeometry({ rohr, d, wand, radius = 0 }, viele) {
  if (viele) { // Noppen: tausendfach im Bild, die Unterseite sieht niemand
    const [a, b] = rohr.map((q) => new THREE.Vector3(...q)), q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize()), l = a.distanceTo(b)
    const g = [new THREE.CylinderGeometry(d / 2, d / 2, l, 8, 1, true).translate(0, l / 2, 0), new THREE.CircleGeometry(d / 2, 8).rotateX(-Math.PI / 2).translate(0, l, 0)]
    return g.map((x) => { x.applyQuaternion(q).translate(a.x, a.y, a.z); x.deleteAttribute('uv'); return x.toNonIndexed() })
  }
  if (radius && rohr.reduce((s, q, i) => s + (i ? Math.hypot(...q.map((c, j) => c - rohr[i - 1][j])) : 0), 0) > 9000) return [schlauch(rohrweg(rohr, radius).map((q) => q.p), d / 2, 10).toNonIndexed()]
  const p = rohr.map((q) => new THREE.Vector3(...q)), pfad = new THREE.CurvePath()
  let von = p[0]
  for (let i = 1; i < p.length; i++) {
    if (i === p.length - 1 || !radius) { pfad.add(new THREE.LineCurve3(von, p[i])); von = p[i]; continue }
    const a = von.clone().sub(p[i]).normalize(), b = p[i + 1].clone().sub(p[i]).normalize()
    const t = Math.min(radius * Math.tan((Math.PI - a.angleTo(b)) / 2), p[i].distanceTo(p[i + 1]) * 0.49, p[i].distanceTo(von) * 0.98)
    const e = p[i].clone().addScaledVector(a, t), f = p[i].clone().addScaledVector(b, t)
    pfad.add(new THREE.LineCurve3(von, e)); pfad.add(new THREE.QuadraticBezierCurve3(e, p[i], f)); von = f
  }
  const n = radius ? Math.min(700, Math.max(90, Math.ceil(pfad.getLength() / 9))) : 1, out = [new THREE.TubeGeometry(pfad, n, d / 2, 28, false)]
  if (wand) { // Innenseite, sonst schaut man durch offene Muffen hindurch
    const g = new THREE.TubeGeometry(pfad, n, d / 2 - wand, 28, false), i = g.index
    for (let j = 0; j < i.count; j += 3) { const a = i.getX(j + 1); i.setX(j + 1, i.getX(j + 2)); i.setX(j + 2, a) }
    out.push(g)
  }
  const enden = [[p[0], p[1]], [p[p.length - 1], p[p.length - 2]]]
  for (const [q, innen] of enden) {
    const g = wand ? new THREE.RingGeometry(d / 2 - wand, d / 2, 28) : new THREE.CircleGeometry(d / 2, 28)
    g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), q.clone().sub(innen).normalize())).translate(q.x, q.y, q.z)
    out.push(g)
  }
  return out.map((g) => { g.deleteAttribute('uv'); return g.toNonIndexed() })
}

/**
 * Bauteilfamilie (biy-revit-tools rules/familien.json, im Export unter `familien`): dieselbe Beschreibung, aus der die
 * Revit-Familie entsteht, mit Löchern, Rippen und Rundungen. Rückgabe in m, Achsen der Familie (x, y, z).
 */
export function familieGeometry(fam, grob = 0, streck = 1) {
  const gs = [], bunt = fam.koerper.some((q) => q.material), farben = []
  for (const q of fam.koerper) {
    if (bunt) while (farben.length < gs.length) farben.push(farben.naechste)
    farben.naechste = q.material || fam.material
    // Körper mit `fest` (Rohrmuffe) behält sein Maß, wenn das Rohr auf Länge gestreckt wird
    const k = q.fest && q.rohr && streck !== 1 ? { ...q, rohr: q.rohr.map(([x, y, z]) => [x, y / streck, z]) } : q
    if (k.rohr) { gs.push(...rohrGeometry(k, fam.koerper.length > 60 && !k.wand)); continue }
    const shape = rundeKontur(grob ? vereinfacht(k.kontur, grob) : k.kontur, k.radius)
    for (const [x, y, d] of k.loecher || []) shape.holes.push(new THREE.Path().absarc(x, y, d / 2, 0, Math.PI * 2, true))
    for (const [x0, y0, x1, y1] of k.fenster || []) shape.holes.push(new THREE.Path([[x0, y0], [x0, y1], [x1, y1], [x1, y0]].map((q) => new THREE.Vector2(...q))))
    const g = new THREE.ExtrudeGeometry(shape, { depth: k.dicke, bevelEnabled: false, curveSegments: 10 })
    const x = new THREE.Vector3(...k.x), y = new THREE.Vector3(...k.y), z = x.clone().cross(y)
    g.applyMatrix4(new THREE.Matrix4().makeBasis(x, y, z).setPosition(...k.o))
    g.deleteAttribute('uv')
    gs.push(g.index ? g.toNonIndexed() : g)
  }
  if (bunt) {
    while (farben.length < gs.length) farben.push(farben.naechste)
    gs.forEach((g, i) => {
      const c = new THREE.Color(OBERFLAECHE[KOERPER_FARBE[farben[i]] || 'duofix'].color), n = g.attributes.position.count, w = new Float32Array(n * 3)
      for (let j = 0; j < n; j++) c.toArray(w, j * 3)
      g.setAttribute('color', new THREE.BufferAttribute(w, 3))
    })
  }
  const g = mergeGeometries(gs, false)
  g.scale(MM, MM, MM)
  g.computeVertexNormals()
  return g
}

/**
 * Familie an ihrer Stelle im Haus: `bauteil.familie` = {typ, ursprung, x, y, z} oder für Reihen gleicher Teile (Dachsteine,
 * Rinnenhalter) {typ, orte: [[typ, ursprung(3), x(3), y(3), z(3)], …]}. `nur` = Nummern der Einzelteile.
 * `halb` = nur das Unterteil ('unten') oder ein abnehmbares Teil: 'deckel' (Vorderteil der Rohrschelle) oder das benannte
 * Stück (`deckel: 'fuss'` am Geberit-Element).
 */
export const HALB = /^(unten|deckel|fuss|schraube|bolzen|vorlauf|ruecklauf)$/
export const stueckKoerper = (fam, halb) => fam.koerper.filter((k) => (halb === 'unten' ? !k.deckel : halb === 'deckel' ? k.deckel === true : k.deckel === halb))
const vorlagen = new WeakMap()
export function familieImHaus(b, exp, nur, halb) {
  const f = b.familie
  if (!f || !exp.familien) return null
  const viele = f.orte && f.orte.length > 12
  const orte = f.orte ? f.orte.filter((_, i) => !nur || nur.includes(i)) : [[f.typ, ...f.ursprung, ...f.x, ...f.y, ...f.z]]
  const gs = []
  for (const o of orte) {
    const ganz = exp.familien[o[0]]
    if (!ganz) return null
    const fam = halb ? { material: ganz.material, koerper: stueckKoerper(ganz, halb).map((k) => (ganz.koerper.some((q) => q.material) ? { ...k, material: k.material || ganz.material } : k)) } : ganz
    if (!vorlagen.has(fam)) vorlagen.set(fam, {})
    const streck = fam.koerper.some((k) => k.fest) ? Math.hypot(...o.slice(7, 10)) : 1
    const v = vorlagen.get(fam), key = `${viele ? 'grob' : 'fein'}${streck === 1 ? '' : streck}`
    if (!v[key]) v[key] = familieGeometry(fam, viele ? 1.2 : 0, streck)
    const g = v[key].clone()
    g.applyMatrix4(new THREE.Matrix4().makeBasis(Rdir(o.slice(4, 7)), Rdir(o.slice(7, 10)), Rdir(o.slice(10, 13))).setPosition(R(o.slice(1, 4))))
    gs.push(g)
  }
  return gs.length > 1 ? mergeGeometries(gs, false) : gs[0] || null
}
