// Regie fürs Gartenstudio: ruhige Kamera mit gezieltem Zoom auf den wichtigen Moment, Werkzeuge, Schrauben und Nägel einzeln,
// Bänder und Bahnen abrollen, Erdaushub, laufende Figuren.
// Hängt sich an die 3D-Szene der App (createRoofScene, hooks.regie), nur fürs Studio: StudioSzene gibt sie mit, das Haus nicht. Alles ist eine reine Funktion
// der Zeit, damit der Schieberegler immer stimmt.
import { Vector3 as V3, Mesh, MeshStandardMaterial as Std, BoxGeometry as Box, CylinderGeometry as Zyl, Group as Gruppe, Quaternion as Quat, SphereGeometry as Kugel, Matrix4 as Mat4, Box3, Raycaster as Strahl } from 'three'

const MM = 0.001
const k01 = x => (x < 0 ? 0 : x > 1 ? 1 : x)
const weich = x => ((x = k01(x)), x * x * (3 - 2 * x))
const mix = (a, b, k) => a + (b - a) * k
const welt = p => new V3(p[0] * MM, p[2] * MM, -p[1] * MM)
const OBEN = new V3(0, 1, 0)

export function regie({ scene, camera, tracks: Z, phases: F, ziel: Xe, boden, personen, posen }) {
  const muell = []
  const mat = (color, roughness = 0.6, metalness = 0) => { const m = new Std({ color, roughness, metalness }); muell.push(m); return m }
  const M = {
    dunkel: mat('#23262a', 0.55), ocker: mat('#d98a24', 0.5), stahl: mat('#c3c8cc', 0.3, 0.85), chrom: mat('#8f969c', 0.35, 0.8),
    holz: mat('#b98a55', 0.7), rot: mat('#a8321f', 0.6), gelb: mat('#d8b34a', 0.35, 0.7), span: mat('#e2bd84', 0.9),
    rolle: mat('#e9e4d8', 0.8), erde: mat('#6d4a2c', 1), led: mat('#fff6d8', 0.3),
  }
  const teil = (g, geo, m, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => {
    muell.push(geo)
    const t = new Mesh(geo, m); t.position.set(x, y, z); t.rotation.set(rx, ry, rz); t.castShadow = true; g.add(t); return t
  }
  const neu = () => { const g = new Gruppe(); g.visible = false; g.userData.regie = true; scene.add(g); return g }
  const H = Math.PI / 2

  // ---- Werkzeuge: Spitze im Ursprung, Eindrehrichtung +Z, Griff nach -Y
  function schrauber() {
    const g = neu(), dreh = new Gruppe(); g.add(dreh)
    teil(dreh, new Zyl(0.0035, 0.0035, 0.06, 6), M.stahl, 0, 0, -0.03, H)
    teil(dreh, new Zyl(0.021, 0.013, 0.036, 20), M.dunkel, 0, 0, -0.075, -H)
    for (let i = 0; i < 6; i++) teil(dreh, new Box(0.004, 0.004, 0.028), M.chrom, Math.cos(i * 1.047) * 0.0185, Math.sin(i * 1.047) * 0.0185, -0.077)
    teil(g, new Zyl(0.027, 0.023, 0.03, 24), M.chrom, 0, 0, -0.106, -H)
    teil(g, new Zyl(0.031, 0.029, 0.085, 24), M.ocker, 0, 0, -0.162, -H)
    teil(g, new Zyl(0.03, 0.031, 0.032, 24), M.dunkel, 0, 0, -0.22, -H)
    teil(g, new Box(0.032, 0.115, 0.042), M.ocker, 0, -0.075, -0.178, 0.16)
    teil(g, new Box(0.034, 0.085, 0.02), M.dunkel, 0, -0.072, -0.2, 0.16)
    teil(g, new Box(0.012, 0.022, 0.014), M.rot, 0, -0.042, -0.15, 0.2)
    teil(g, new Box(0.05, 0.016, 0.078), M.ocker, 0, -0.135, -0.172)
    teil(g, new Box(0.062, 0.044, 0.1), M.dunkel, 0, -0.164, -0.168)
    teil(g, new Box(0.02, 0.006, 0.006), M.led, 0, -0.13, -0.131)
    g.userData = { dreh, art: 'schrauber' }; g.scale.setScalar(1.15); return g
  }
  function nagler() {
    const g = neu()
    teil(g, new Box(0.016, 0.026, 0.05), M.stahl, 0, 0, -0.025)
    teil(g, new Zyl(0.036, 0.032, 0.13, 22), M.rot, 0, 0.004, -0.115, -H)
    teil(g, new Zyl(0.041, 0.041, 0.026, 22), M.dunkel, 0, 0.004, -0.19, -H)
    teil(g, new Box(0.03, 0.12, 0.036), M.dunkel, 0, -0.08, -0.15, 0.1)
    teil(g, new Box(0.02, 0.2, 0.05), M.chrom, 0, -0.11, -0.055, 0.38)
    teil(g, new Zyl(0.008, 0.008, 0.06, 10), M.gelb, 0, -0.16, -0.158)
    g.userData = { art: 'nagler' }; g.scale.setScalar(1.15); return g
  }
  function hammer() {
    const g = neu(), arm = new Gruppe(); arm.position.set(0, -0.3, 0); g.add(arm)
    teil(arm, new Zyl(0.014, 0.014, 0.03, 16), M.stahl, 0, 0.3, -0.015, H)
    teil(arm, new Box(0.024, 0.026, 0.06), M.dunkel, 0, 0.3, -0.055)
    teil(arm, new Box(0.02, 0.018, 0.05), M.stahl, 0, 0.3, -0.105, 0.18)
    teil(arm, new Zyl(0.011, 0.014, 0.3, 12), M.holz, 0, 0.15, -0.055)
    teil(arm, new Zyl(0.016, 0.017, 0.11, 12), M.dunkel, 0, 0.03, -0.055)
    g.userData = { arm, art: 'hammer' }; g.scale.setScalar(1.15); return g
  }
  const baue = { schrauber, nagler, hammer }
  const satz = [0, 1].map(() => ({}))
  const werkzeug = (i, art) => (satz[i][art] ||= baue[art]())

  // Schraube in Nahaufnahme mit echtem Gewinde, dreht sich beim Eindrehen
  const gewinde = (() => {
    const g = new Zyl(1, 1, 1, 18, 130).rotateX(-H).translate(0, 0, 0.5), p = g.attributes.position
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i), a = Math.atan2(y, x) / (2 * Math.PI)
      const s = (((z * 18 + a) % 1) + 1) % 1, r = (0.72 + 0.42 * Math.max(0, 1 - Math.abs(s - 0.5) * 3.4)) * (z > 0.93 ? (1 - z) / 0.07 + 0.05 : 1)
      const l = Math.hypot(x, y) || 1
      if (l > 0.01) p.setXY(i, (x / l) * r, (y / l) * r)
    }
    g.computeVertexNormals(); muell.push(g); return g
  })()
  const schraube = [0, 1].map(() => {
    const g = neu(), schaft = new Mesh(gewinde, M.gelb), kopf = new Gruppe(); schaft.castShadow = true
    teil(kopf, new Zyl(2.1, 1.1, 1.6, 22), M.gelb, 0, 0, 0.4, -H)
    teil(kopf, new Zyl(0.95, 0.95, 0.1, 6), M.dunkel, 0, 0, -0.42, H)
    g.add(schaft, kopf); g.userData = { schaft, kopf }; return g
  })

  // Späne: kleine Holzsplitter, Flugbahn rein aus der Zeit
  const spanGeo = new Box(0.006, 0.0015, 0.0025); muell.push(spanGeo)
  const spaene = [0, 1].map(() => Array.from({ length: 16 }, () => { const m = new Mesh(spanGeo, M.span); m.visible = false; scene.add(m); return m }))
  const zufall = n => { const s = Math.sin(n * 127.1 + 11.7) * 43758.5453; return s - Math.floor(s) }

  // ---- Schrauben und Nägel: statt alle auf einen Schlag nacheinander
  const reihe = []
  for (const X of Z) {
    const part = X.m.userData.part, z = part && part.teile && part.teile.zyl
    if (!X.schraube || !z || !z.length) continue
    const t = X.teil == null ? null : [].concat(X.teil)
    if (t && t.some(n => typeof n !== 'number')) continue
    const liste = (t ? t.map(n => z[n]) : z).filter(u => Math.hypot(u[3] - u[0], u[4] - u[1], u[5] - u[2]) > 0.1)
    const geo = X.m.geometry, pos = geo.attributes.position, N = liste.length
    if (geo.index || !N || pos.count % N) continue
    const n = pos.count / N, voll = pos.array.slice(), st = []
    let ok = true
    for (let i = 0; i < N && ok; i++) {
      const a = welt(liste[i]), b = welt(liste[i].slice(3)), len = a.distanceTo(b), mitte = new V3()
      for (let j = i * n; j < i * n + n; j++) mitte.add(new V3(voll[3 * j], voll[3 * j + 1], voll[3 * j + 2]))
      if (mitte.divideScalar(n).distanceTo(a.clone().lerp(b, 0.5)) > 0.02 + len) ok = false
      st.push({ i, a, dir: b.sub(a).normalize(), len, d: (liste[i][6] || 4) * MM })
    }
    if (!ok) continue
    // Reihenfolge: immer zur nächstgelegenen Schraube
    const folge = [st.shift()]
    while (st.length) { const l = folge[folge.length - 1].a; let b = 0; for (let j = 1; j < st.length; j++) if (st[j].a.distanceToSquared(l) < st[b].a.distanceToSquared(l)) b = j; folge.push(st.splice(b, 1)[0]) }
    const mt = part.material || '', erd = part.rolle === 'ERN'
    X.from = new V3()
    const r = { X, folge, N, n, voll, pos, stand: -1, erd, art: erd || /^(MDG|ZLA)$/.test(part.rolle) || (/^NAG/.test(mt) && part.rolle !== 'OSN') ? 'hammer' : part.rolle === 'OSN' ? 'nagler' : 'schrauber' }
    r.w = N === 1 ? 0.72 : 0.72 / N
    r.ab = i => (N === 1 ? 0.2 : i / N)
    X.reihe = r; reihe.push(r)
  }
  function setze(r, V) {
    const q = k01((V - r.X.s) / (r.X.e - r.X.s))
    if (q === r.stand) return
    r.stand = q
    const { voll, pos, n } = r, A = pos.array
    r.folge.forEach((s, f) => {
      const p = k01((q - r.ab(f)) / r.w), von = 3 * s.i * n, bis = von + 3 * n
      if (s.p === p) return
      s.p = p
      if (p <= 0 && q < 1) { for (let j = von; j < bis; j += 3) { A[j] = s.a.x; A[j + 1] = s.a.y; A[j + 2] = s.a.z } return }
      const l = -(1 - p) * Math.max(0.03, s.len), x = s.dir.x * l, y = s.dir.y * l, z = s.dir.z * l
      for (let j = von; j < bis; j += 3) { A[j] = voll[j] + x; A[j + 1] = voll[j + 1] + y; A[j + 2] = voll[j + 2] + z }
    })
    pos.needsUpdate = true
  }

  // Ein Werkzeug, eine Schraube nach der anderen: überlappende Zeiten hintereinander legen
  for (const f of F) {
    const L = reihe.map(r => r.X).filter(X => X.s >= f.t0 - 0.01 && X.s < f.t1 - 0.05).sort((a, b) => a.s - b.s)
    if (L.length < 2) continue
    const ende = Math.max(L[L.length - 1].e, f.t1 - 1.1), lauf = k => { let t = -1; return L.map(X => { const s = Math.max(X.s, t); t = s + (X.e - X.s) * k; return [s, t] }) }
    let a = 0.02, b = 1
    if (lauf(1)[L.length - 1][1] > ende) { for (let i = 0; i < 18; i++) { const m = (a + b) / 2; if (lauf(m)[L.length - 1][1] > ende) b = m; else a = m } } else a = 1
    lauf(a).forEach(([s, e], i) => { L[i].s = s; L[i].e = e })
  }
  // Was im Handgriff davor schon angeschrieben war, bleibt stehen und wird nicht neu gezeichnet
  F.forEach((f, i) => {
    const v = F[i - 1]
    if (!v || v.step !== f.step || !v.kap || !f.kap) return
    const art = { masse: m => JSON.stringify([m.a, m.b, m.text]), fahnen: m => JSON.stringify([m.an, m.text]) }
    for (const k in art) { const alt = new Set((v.kap[k] || []).map(art[k])); for (const m of f.kap[k] || []) if (alt.has(art[k](m))) { m.ab = 0; m.fest = true } }
  })

  // ---- Bänder und Bahnen: abrollen statt einblenden
  const rollen = []
  for (const X of Z) {
    const p = X.m.userData.part
    if (!p || X.reihe || X.dreh || X.kipp || X.lager || X.stationen || X.kurve || !(/^(Dichtband|Bahn)$/.test(p.bauteilart) && p.rolle !== 'FMB' || p.rolle === 'WBA')) continue
    const b = X.m.geometry.boundingBox || (X.m.geometry.computeBoundingBox(), X.m.geometry.boundingBox), g = b.getSize(new V3()).toArray()
    const ax = g.indexOf(Math.max(...g)), zw = [0, 1, 2].filter(i => i !== ax).sort((i, j) => g[j] - g[i])[0]
    if (g[ax] < 0.3 || g[zw] < 0.02) continue
    const P = X.m.geometry.attributes.position, e = [new V3(), new V3()], c = [0, 0], lo = b.min.toArray()[zw], hi = b.max.toArray()[zw]
    for (let i = 0; i < P.count; i++) { const v = new V3().fromArray(P.array, 3 * i), w = v.getComponent(zw), s = w < lo + g[zw] * 0.1 ? 0 : w > hi - g[zw] * 0.1 ? 1 : -1; if (s >= 0) { e[s].add(v); c[s]++ } }
    e[0].divideScalar(c[0] || 1); e[1].divideScalar(c[1] || 1)
    X.from = new V3(); rollen.push({ X, ax, a: e[0], b: e[1], min: b.min.getComponent(ax), lang: g[ax], dick: p.bauteilart === 'Bahn' ? 0.075 : 0.045 })
  }
  const walze = [0, 1, 2].map(() => { const g = neu(); teil(g, new Zyl(1, 1, 1, 26), M.rolle); teil(g, new Zyl(0.45, 0.45, 1.03, 18), M.dunkel); return g })

  // ---- Erdarbeiten und Abziehen: Handgriffe, die bisher still standen
  const haufen = neu(), schaufel = neu(), latte = neu()
  {
    const geo = new Kugel(1, 40, 20, 0, Math.PI * 2, 0, H), p = geo.attributes.position
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), r = 1 + 0.07 * Math.sin(x * 4 + z * 3) + 0.03 * Math.sin(z * 9 - y * 6) + 0.018 * Math.sin(x * 21 + y * 17 + z * 13); p.setXYZ(i, x * r, Math.pow(Math.max(0, y), 1.25) * 0.62 * r, z * r) }
    geo.computeVertexNormals(); const m = new Std({ color: '#7a5533', roughness: 1 }); m.userData.kind = 'kies'; muell.push(m)
    teil(haufen, geo, m).receiveShadow = true
    teil(schaufel, new Zyl(0.014, 0.014, 1.15, 12), M.holz, 0, 0.72, 0)
    teil(schaufel, new Box(0.11, 0.022, 0.022), M.holz, 0, 1.3, 0)
    teil(schaufel, new Box(0.2, 0.26, 0.006), M.chrom, 0, 0.06, 0.012, 0.1)
    teil(schaufel, new Kugel(0.085, 12, 8), M.erde, 0, 0.05, 0.05).scale.set(1, 0.9, 0.5)
    teil(latte, new Box(0.5, 0.06, 0.024), M.holz, 0, 0.03, 0)
  }
  const graben = f => f.kap && /graben$|ausheben$/i.test(f.kap.titel) && !/fertig/i.test(f.kap.titel)
  const abziehen = f => f.kap && /glatt abziehen/i.test(f.kap.titel)

  // ---- Plan je Handgriff: einmal berechnet, dann nur noch abgelesen
  const ruhig = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches
  const plaene = new Map()
  let still = false
  function plan(f) {
    if (plaene.has(f)) return plaene.get(f)
    const P = { f, teile: [], weg: null, slot: [] }
    plaene.set(f, P)
    // Endlage aller Teile dieses Handgriffs, damit liegende und stehende Wände stimmen
    still = true; const zurueck = posen(Math.max(f.t0, f.t1 - 0.11))
    for (const X of Z) {
      const part = X.m.userData.part
      if (X.s < f.t0 - 0.01 || X.s >= f.t1 - 0.05 || (part && part.bauteilart === 'Gerüst')) continue
      X.m.updateMatrixWorld(true)
      const g = X.m.geometry, mw = X.m.matrixWorld
      if (!g.boundingBox) g.computeBoundingBox()
      const T = { X, s: X.s, e: X.e, box: g.boundingBox.clone().applyMatrix4(mw), versatz: X.lager || X.from || new V3() }
      if (X.reihe) {
        const dreh = new Quat().setFromRotationMatrix(mw)
        T.r = X.reihe; T.box.makeEmpty()
        T.koepfe = X.reihe.folge.map(s => ({ ...s, a: s.a.clone().applyMatrix4(mw), dir: s.dir.clone().applyQuaternion(dreh) }))
        for (const k of T.koepfe) T.box.expandByPoint(k.a)
      }
      P.teile.push(T)
    }
    zurueck(); still = false
    P.teile.sort((a, b) => a.s - b.s)
    const schr = P.teile.filter(T => T.r)
    P.slot = schr
    const m = moment(f, P, schr)
    P.tempo = V => {
      if (m) {
        if (V >= m.hin && V < m.s) return Math.min(1, Math.max(0.08, (m.s - m.hin) / 1.5))
        if (V >= m.s && V < m.e) return Math.min(1, Math.max(0.08, (m.e - m.s) / m.dauer))
      }
      for (const T of schr) if (V >= T.s && V < T.e) return T.r.N > 14 ? Math.max(0.4, Math.min(1, (T.e - T.s) / 2)) : Math.max(0.5, Math.min(1, (T.e - T.s) / 0.3))
      return 1
    }
    if (f.kap && f.kap.kamera) P.weg = blick(f, m)
    return P
  }

  // Der Moment, auf den es ankommt: die ersten Schrauben oder Nägel, sonst das erste Kleinteil
  function moment(f, P, schr) {
    if (ruhig || !f.kap || !f.kap.kamera || (f.kap.kippen || []).length) return null
    const M1 = { punkte: [], dir: null }
    // Jede Verbindung einmal je Arbeitsschritt zeigen, Wiederholungen bleiben in der Übersicht
    const art = X => (X.m.userData.part || {}).material, da = Math.max(0, F.findIndex(g => g.step === f.step)), frueher = new Set(Z.filter(X => X.s >= F[da].t0 - 0.01 && X.s < f.t0 - 0.01).map(art))
    const T = schr.find(t => !frueher.has(art(t.X)))
    if (schr.length && !T) return null
    schr = T ? schr.slice(schr.indexOf(T)) : schr
    if (T) {
      const r = T.r, K = T.koepfe; M1.dir = K[0].dir; M1.punkte = [K[0].a]; M1.s = T.s
      const viele = r.N > 14
      if (r.N > 1) {
        let k = 1; while (k < Math.min(r.N, viele ? 6 : 3) && K[k].a.distanceTo(K[0].a) < (viele ? 0.9 : 0.5)) M1.punkte.push(K[k++].a)
        M1.e = T.s + (T.e - T.s) * Math.min(1, r.ab(k - 1) + r.w); M1.dauer = viele ? k * 0.5 : k === 1 ? 2.4 : k * 1.6
      } else {
        let k = 1; while (k < Math.min(3, schr.length) && schr[k].r.N === 1 && schr[k].s - schr[k - 1].e < 0.3 && schr[k].koepfe[0].a.distanceTo(K[0].a) < 0.5) M1.punkte.push(schr[k++].koepfe[0].a)
        M1.e = schr[k - 1].e; M1.dauer = k === 1 ? 2.4 : k * 1.6
      }
    } else {
      const k = P.teile.find(t => { const d = t.box.getSize(new V3()).length(); return d > 0.03 && d < 0.75 })
      if (k && (frueher.has(art(k.X)) || k.X.m.userData.part.bauteilart === 'Hilfsmittel')) return null
      if (!k || k !== P.teile[0]) return null
      M1.punkte = [k.box.min, k.box.max]; M1.s = k.s; M1.e = k.e; M1.dauer = Math.max(1.6, k.e - k.s)
    }
    const b = new Box3(); for (const p of M1.punkte) b.expandByPoint(p)
    const c = b.getCenter(new V3()), rad = b.getSize(new V3()).length() / 2, ziel = welt(f.kap.kamera.ziel), auge = welt(f.kap.kamera.pos), D0 = auge.distanceTo(ziel)
    const D = Math.max(T ? 1.15 : 1.0, (rad / 0.342) * 1.2 + 0.25)
    if (D > D0 * 0.72) return null // der Handgriff ist ohnehin schon nah dran
    // Freie Sicht suchen: erst die gewohnte Richtung, dann Schritt für Schritt darum herum
    still = true; const zurueck = posen(M1.s + 0.01); scene.updateMatrixWorld(true)
    const sperre = scene.children.filter(o => o.visible && !o.userData.regie && !o.userData.terrain && !o.userData.noAO && !o.isLight && !(o.material && o.material.transparent && o.material.opacity < 0.5 && o.userData.part == null))
    const start = auge.clone().sub(c).normalize(), s = new Strahl(), frei = (p, e) => { const d = e.clone().sub(p), l = d.length(); s.set(p, d.divideScalar(l)); s.near = 0.02; s.far = l; return !s.intersectObjects(sperre, true).some(h => h.object.isMesh && !(h.object.material.transparent && h.object.material.opacity < 0.5)) }
    let best = null
    suche: for (const hoch of [0, 0.35, 0.8]) for (const w of [0, 0.35, -0.35, 0.7, -0.7, 1.1, -1.1, 1.6, -1.6, 2.2, -2.2, 3.1]) {
      const d = start.clone().applyAxisAngle(OBEN, w); d.y = Math.max(0.12, d.y + hoch); d.normalize()
      if (M1.dir && d.dot(M1.dir) > 0.1) continue // Schraubenkopf zeigt von der Kamera weg
      const e = c.clone().addScaledVector(d, D * 1.3)
      if (e.y < boden + 0.25) continue
      const pruef = M1.dir ? M1.punkte.flatMap(p => [p.clone().addScaledVector(M1.dir, -0.02), p.clone().addScaledVector(M1.dir, -0.22)]) : [c.clone().addScaledVector(d, rad + 0.03)]
      if (pruef.every(p => frei(p, e))) { best = d; break suche }
    }
    zurueck(); still = false
    if (!best) return null
    M1.c = M1.dir ? c.addScaledVector(M1.dir, -0.09) : c; M1.auge = M1.c.clone().addScaledVector(best, D)
    M1.hin = Math.max(f.t0, M1.s - 1.3); M1.weg = Math.min(M1.e + 0.35, f.t1 - 0.9); M1.zu = Math.min(M1.weg + 1.2, f.t1 - 0.2)
    return M1
  }
  function blick(f, nah) {
    const ziel = welt(f.kap.kamera.ziel), auge = welt(f.kap.kamera.pos), D0 = auge.distanceTo(ziel), e = f.kap.kamera.pos
    const innen = /^G[AHI]/.test(f.step.id) && e[0] > 200 && e[0] < 4800 && e[1] > 200 && e[1] < 3550 && e[2] < 2500
    return { ziel, auge, innen, eng: innen && D0 < 1.8, nah }
  }

  // ---- Kamera ablesen
  const tmp = new V3()
  function kamera(V, f, faktor) {
    if (still || !f.kap) return
    const W = plan(f).weg
    if (!W) return
    // Ruhiger Standpunkt; nur für den wichtigen Moment einmal heran und wieder zurück
    const n = W.nah, k = !n ? 0 : V < n.s ? (n.s - n.hin < 0.05 ? 1 : weich((V - n.hin) / (n.s - n.hin))) : V < n.weg ? 1 : 1 - weich((V - n.weg) / (n.zu - n.weg))
    Xe.target.copy(W.ziel); tmp.copy(W.auge).sub(W.ziel).multiplyScalar(faktor).add(W.ziel); Xe.pos.copy(tmp)
    if (k > 0) {
      const fn = Math.min(1.3, faktor)
      Xe.target.lerp(n.c, k)
      // Richtung und Abstand getrennt mischen, damit der Zoom gerade und gleichmäßig wirkt
      const a = tmp.clone().sub(W.ziel), b = n.auge.clone().sub(n.c).multiplyScalar(fn), la = a.length(), lb = b.length()
      a.divideScalar(la).lerp(b.divideScalar(lb), k).normalize()
      Xe.pos.copy(Xe.target).addScaledVector(a, Math.exp(mix(Math.log(la), Math.log(lb), k)))
    }
    Xe.pos.y = Math.max(Xe.pos.y, boden + 0.25)
    if (W.eng) { Xe.target.copy(W.ziel); Xe.pos.copy(W.auge) } // zwischen den Sparren ist kein Platz für eine Fahrt
    // Steht die Kamera im Raum, bleibt sie dort: lieber weiterer Blickwinkel als durch die Wand
    let fov = 40
    if (W.innen) {
      const d = Xe.pos.distanceTo(Xe.target)
      Xe.pos.x = Math.min(4.6, Math.max(0.4, Xe.pos.x)); Xe.pos.z = Math.min(-0.4, Math.max(-3.35, Xe.pos.z)); if (!W.eng) Xe.pos.y = Math.min(2.3, Xe.pos.y)
      fov = Math.min(64, 2 * Math.atan((Math.tan(0.349) * d * (W.eng ? faktor : 1)) / Math.max(0.3, Xe.pos.distanceTo(Xe.target))) * 57.3)
    }
    if (Math.abs(camera.fov - fov) > 0.05) { camera.fov = fov; camera.updateProjectionMatrix() }
  }

  // ---- Werkzeug an die richtige Stelle setzen
  const basis = new Mat4(), yy = new V3(), xx = new V3()
  function richte(q, dir) {
    if (Math.abs(dir.y) > 0.75) yy.copy(Xe.target).sub(Xe.pos).setY(0).normalize().applyAxisAngle(OBEN, 0.7)
    else yy.copy(OBEN)
    yy.addScaledVector(dir, -yy.dot(dir)).normalize(); xx.crossVectors(yy, dir)
    return q.setFromRotationMatrix(basis.makeBasis(xx, yy, dir))
  }
  function ort(T, V) { // Spitze, Richtung, Fortschritt der laufenden Schraube
    const { r, koepfe: K } = T, q = k01((V - T.s) / (T.e - T.s)), g = q * r.N
    if (r.N > 14) { const i = Math.min(r.N - 1, Math.floor(g)), j = Math.min(r.N - 1, i + 1); return { p: K[i].a.clone().lerp(K[j].a, g - i), dir: K[i].dir, k: K[i], f: 1, lauf: true } }
    const i = r.N === 1 ? 0 : Math.min(r.N - 1, Math.floor(g)), k = K[i], f = k01((q - r.ab(i)) / r.w), L = Math.max(0.03, k.len)
    const p = k.a.clone().addScaledVector(k.dir, -L * (1 - f))
    if (f >= 1 && i < r.N - 1) { const n = K[i + 1], h = weich((g - i - 0.72) / 0.28); p.lerp(n.a.clone().addScaledVector(n.dir, -Math.max(0.03, n.len)), h).addScaledVector(k.dir, -0.05 * Math.sin(h * Math.PI)) }
    return { p, dir: k.dir, k, f, i }
  }
  const q1 = new Quat(), q2 = new Quat()
  function werkzeuge(V, P) {
    const slot = P.slot, n = 0
    {
      for (const a in satz[n]) satz[n][a].visible = false
      schraube[n].visible = false; for (const m of spaene[n]) m.visible = false
      let i = -1
      for (let j = 0; j < slot.length; j++) if (V >= slot[j].s) i = j
      if (i < 0 ? slot.length && V > slot[0].s - 0.35 : V > slot[i].e && slot[i + 1] && (slot[i + 1].s - slot[i].e < 0.9 || V > slot[i + 1].s - 0.35)) i++
      if (i < 0 || V > slot[i].e + 0.35) return
      const T = slot[i], vor = slot[i - 1], w = werkzeug(n, T.r.art), O = ort(T, Math.max(T.s, Math.min(T.e, V)))
      let gr = 1
      richte(q1, O.dir)
      if (V < T.s) {
        if (vor && T.s - vor.e < 0.9 && vor.r.art === T.r.art) {
          const k = weich((V - vor.e) / Math.max(0.01, T.s - vor.e)), A = ort(vor, vor.e)
          O.p = A.p.clone().lerp(O.p, k).addScaledVector(O.dir, -0.08 * Math.sin(k * Math.PI)); richte(q2, A.dir); q1.copy(q2.slerp(q1, k))
        } else { gr = weich((V - T.s + 0.3) / 0.3); O.p.addScaledVector(O.dir, -0.16 * (1 - gr)) }
      } else if (V > T.e) { const k = weich((V - T.e) / 0.3); gr = 1 - k; O.p.addScaledVector(O.dir, -0.14 * k) }
      if (gr <= 0.01) return
      w.visible = true; w.position.copy(O.p); w.quaternion.copy(q1); w.scale.setScalar((T.r.erd ? 2.1 : 1.15) * gr)
      const laeuft = V >= T.s && V <= T.e && O.f > 0 && O.f < 1
      if (w.userData.dreh) { w.userData.dreh.rotation.z = O.f * 40; if (laeuft) w.position.x += Math.sin(V * 190) * 0.0006 }
      if (w.userData.arm) { const s = Math.abs(Math.cos(O.f * Math.PI * (T.r.erd ? 4 : 3))); w.userData.arm.rotation.x = -(laeuft ? 0.62 * s : V < T.s ? 0.62 : 0.2) }
      if (w.userData.art === 'nagler' && O.lauf) w.position.addScaledVector(O.dir, -0.012 * Math.abs(Math.sin(V * 40)))
      if (!O.lauf && T.r.art === 'schrauber' && V >= T.s && V <= T.e && O.f < 1 && camera.position.distanceTo(O.p) < 4.5) {
        const g = schraube[n], r = Math.max(0.0016, O.k.d * 0.5), L = O.k.len
        g.visible = true; g.position.copy(O.p); g.quaternion.copy(q1); g.rotateZ(O.f * 40)
        g.userData.schaft.scale.set(r * 1.12, r * 1.12, L); g.userData.kopf.scale.setScalar(r * 1.05)
      }
      if (laeuft && T.r.art === 'schrauber' && O.f > 0.06) spaene[n].forEach((m, j) => {
        const z = V * 2.3 + j / 16, a = (z % 1) * 0.42, nr = Math.floor(z) * 16 + j, w1 = zufall(nr) * 6.283, v = 0.25 + zufall(nr + 0.5) * 0.45
        m.visible = true
        m.position.copy(O.k.a).addScaledVector(O.dir, -a * (0.5 + zufall(nr + 0.3) * 0.5)).addScaledVector(xx, Math.cos(w1) * v * a).addScaledVector(yy, Math.sin(w1) * v * a)
        m.position.y -= 4.9 * a * a; m.rotation.set(nr + a * 18, nr * 2 + a * 11, nr)
      })
    }
  }

  // ---- Figuren: gehen zum nächsten Platz, Arme arbeiten mit
  for (const p of personen) for (const c of p.children) c.userData.r0 = { p: c.position.clone(), x: c.rotation.x }
  const um = (c, px, py, pz, a) => { // Teil c um ein Gelenk drehen
    const r = c.userData.r0, y = r.p.y - py, z = r.p.z - pz
    c.position.set(r.p.x, py + y * Math.cos(a) - z * Math.sin(a), pz + y * Math.sin(a) + z * Math.cos(a)); c.rotation.x = r.x + a
  }
  function figuren(V, f, P) {
    const liste = (f.kap && f.kap.personen) || [], vor = F[F.indexOf(f) - 1]
    personen.forEach((X, i) => {
      if (!X.visible) return
      const b = liste.find(p => p.nr === i + 1); let gang = 0
      if (b && !b.mitKippen && vor && vor.step === f.step && vor.kap) {
        const a = (vor.kap.personen || []).find(p => p.nr === i + 1)
        if (a) {
          const von = welt(a.pos), nach = welt(b.pos), d = von.distanceTo(nach), dauer = Math.min(2.2, d / 1.5), k = weich((V - f.t0) / (dauer || 1))
          if (d > 0.15 && d < 6 && k < 1) { X.position.lerpVectors(von, nach, k); gang = Math.sin(Math.PI * Math.min(1, k * 1.1)); X.rotation.y = Math.atan2(nach.x - von.x, nach.z - von.z) }
        }
      }
      const s = Math.sin(V * 8.5), akt = P.teile.some(T => V > T.s - 0.2 && V < T.e + 0.2), c = X.children
      for (const r of [0, 1]) {
        const sg = (r ? 1 : -1) * s * gang * 0.5, arm = gang > 0.05 ? -sg * 0.7 + 0.5 * gang : akt ? 0.13 * Math.sin(V * 7 + r * 1.7) : 0.035 * Math.sin(V * 1.9 + r)
        um(c[4 * r], 0, 0.86, 0, sg); um(c[4 * r + 1], 0, 0.86, 0, sg); um(c[4 * r + 2], 0, 1.37, 0, arm); um(c[4 * r + 3], 0, 1.37, 0, arm)
      }
      X.position.y += Math.abs(s) * 0.02 * gang
    })
  }

  // ---- ein Zeitpunkt
  function takt(V, f) {
    for (const r of reihe) setze(r, V)
    let w = 0
    for (const g of walze) g.visible = false
    for (const R of rollen) {
      const { X, ax } = R, p = weich((V - X.s) / (X.e - X.s)), A = ['x', 'y', 'z'][ax]
      const q = Math.max(0.002, p); X.m.scale[A] = q; X.m.position[A] = R.min * (1 - q)
      if (still || !X.m.visible || V < X.s || V >= X.e || w > 2) continue
      const g = walze[w++], r = R.dick * (1 - 0.5 * p), m = R.a.clone().lerp(R.b, 0.5), q0 = R.b.clone().sub(R.a), br = q0.length()
      m[A] = R.min + R.lang * p
      const n = new V3(ax === 0 ? 1 : 0, ax === 1 ? 1 : 0, ax === 2 ? 1 : 0).cross(q0).normalize(), c = Xe.pos.clone().sub(m)
      if (n.dot(c) < 0) n.negate()
      g.visible = true; g.position.copy(m).addScaledVector(n, r); g.quaternion.setFromUnitVectors(OBEN, q0.normalize()); g.rotateY((R.lang * p) / r); g.scale.set(r, br * 1.02, r)
    }
    if (still) return
    const P = plan(f)
    werkzeuge(V, P); figuren(V, f, P)
    const gr = graben(f), ab = abziehen(f), t = V - f.t0, T = f.t1 - f.t0
    haufen.children[0].material.color.set('#8f8272')
    haufen.visible = schaufel.visible = gr; latte.visible = ab
    if (gr) {
      const fa = (f.kap.fahnen || [])[0], o = welt(fa ? fa.an : f.kap.kamera.ziel); o.y = boden
      const s = new V3().subVectors(welt(f.kap.kamera.pos), o).setY(0).normalize().applyAxisAngle(OBEN, 1.75), p = k01(t / (T * 0.8)), z = (t * 0.75) % 1
      haufen.position.copy(o).addScaledVector(s, 0.95); haufen.scale.setScalar(0.06 + 0.5 * Math.cbrt(p)); haufen.scale.y *= 0.9
      const hin = weich(z * 2 - 0.3), her = weich(z * 3 - 2.1), k = hin * (1 - her)
      schaufel.visible = p < 1; schaufel.position.copy(o).addScaledVector(s, 0.72 * k); schaufel.position.y = boden - 0.12 * (1 - k) + 0.42 * Math.sin(k * Math.PI * 0.8)
      schaufel.rotation.set(0.35 - 0.5 * k, Math.atan2(s.x, s.z), 0, 'YXZ'); schaufel.children[3].visible = z > 0.2 && z < 0.66
    }
    if (ab) {
      const fa = (f.kap.fahnen || [])[0], o = welt(fa ? fa.an : f.kap.kamera.ziel), z = Math.sin(t * 1.7)
      latte.position.set(o.x, welt(f.kap.kamera.ziel).y + 0.004, welt(f.kap.kamera.ziel).z + z * 0.15); latte.rotation.y = 0.12 * Math.sin(t * 9)
      if (fa) latte.position.y = Math.max(latte.position.y, o.y + 0.004)
    }
  }

  return {
    takt, kamera, plan,
    get still() { return still },
    tempo: (V, f) => plan(f).tempo(V),
    dispose() { for (const m of muell) m.dispose() },
  }
}
