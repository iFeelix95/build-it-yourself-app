/**
 * Gipskarton an den Wänden als Umgebung. Stehen die Platten einer Wand als Bauteile im Export (GKP), kommen sie von dort,
 * sonst Flächen aus Wandachse, Wandtyp und Öffnungen, ohne Plattenfugen. Alles in Revit-mm.
 * Innenwand (IW): beide Seiten auf dem Rahmen. Außenwand (AW): innen auf OSB und Installationsebene.
 */
const DICKE = 12.5
/** Seite 2 zeigt immer ins Bad (hsb_gipskarton): sie bleibt offen, bis die Leitungen in der Wand geprüft sind */
const BADSEITE = { W15: [1, 0], W16: [0, 1], W18: [-1, 0] }
const AUFBAU_AW = 15 + 40 // OSB innen + Lattung der Installationsebene

/** @returns {{modul: string, schritt: string, material?: string, o: number[], u: number[], n: number[], l: number, h: number, dicke: number, oeffnungen: {u0:number,u1:number,z0:number,z1:number}[]}[]} o = Anfang der Platte auf der Unterlage, n = zum Raum */
export function gipskarton(exp) {
  const da = new Set(exp.schritte.map((s) => s.id)), out = [], echt = new Set(), letzter = exp.schritte.filter((s) => s.modul === 'GA').sort((a, b) => b.lfd - a.lfd)[0]
  // Außenwände Raum für Raum (Modul GA): wo die Platten schon als Bauteile da sind, keine Fläche mehr
  const raum = letzter ? exp.bauteile.filter((b) => b.rolle === 'GAP') : []
  for (const b of exp.bauteile) if (b.rolle === 'GKP') {
    const q = b.familie.orte[0].slice(1) // Einfügepunkt Rückseite; x = Breite, y = Höhe (auch kopfüber), z = Sichtseite
    echt.add(b.modul)
    // Tür- und Fensterausschnitt aus der Öffnung der Wand: der Umriss der Platte ist hier nur ein Rechteck
    const m = exp.module.find((w) => w.id === b.modul), o = [q[0], q[1], Math.min(q[2], q[2] + q[8] * b.laenge)], u = q.slice(3, 6), a = m && m.achse && m.achse.start, e = m && m.achse && m.achse.ende, l0 = a ? Math.hypot(e[0] - a[0], e[1] - a[1]) : 1
    const oeffnungen = !a ? [] : (m.oeffnungen || []).map((w) => {
      const [t0, t1] = [w.u0, w.u1].map((t) => [0, 1].reduce((s, i) => s + (a[i] + ((e[i] - a[i]) / l0) * t - o[i]) * u[i], 0)).sort((p, r) => p - r)
      return { u0: Math.max(1, t0), u1: Math.min(b.h - 1, t1), z0: w.zs - o[2], z1: Math.min(b.laenge - 1, w.zh - o[2]) }
    }).filter((w) => w.u1 - w.u0 > 5 && w.z1 > 5)
    out.push({ modul: b.modul, schritt: b.schritt, material: b.material, u, n: q.slice(9, 12), l: b.h, h: b.laenge, dicke: b.b, o, oeffnungen })
  }
  for (const m of exp.module) {
    if (!/^W\d+$/.test(m.id) || !m.achse || echt.has(m.id) || !(da.has(`${m.id}.11`) || (letzter && m.art === 'AW'))) continue
    const { start: a, ende: e } = m.achse, l0 = Math.hypot(e[0] - a[0], e[1] - a[1]), u = [(e[0] - a[0]) / l0, (e[1] - a[1]) / l0, 0]
    // Rahmenflächen aus den Schwellen, nicht aus der Achse (die liegt bei Außenwänden in der Mitte des ganzen Aufbaus)
    const quer = (p) => p[0] * -u[1] + p[1] * u[0], q0 = quer(a)
    const s = exp.bauteile.filter((b) => b.modul === m.id && b.rolle === 'BP' && b.lage).flatMap((b) => {
      const { ursprung: o, y, z } = b.lage
      return [0, 1, 2, 3].map((i) => quer([0, 1].map((k) => o[k] + (i & 1 ? y[k] * b.b : 0) + (i & 2 ? z[k] * b.h : 0))))
    })
    if (!s.length) continue
    const aussen = (m.aussen || [0, 0])[0] * -u[1] + (m.aussen || [0, 0])[1] * u[0] > 0 ? 1 : -1
    const durch = (t) => ((m.anschluesse_text || []).some((q) => q.startsWith(`${t}: L-Ecke`) && /läuft durch/.test(q)) ? 62.5 : 0)
    const v0 = m.art === 'IW' ? durch('Anfang') : 0, v1 = m.art === 'IW' ? durch('Ende') : 0
    for (const seite of m.art === 'IW' ? [1, -1] : [-aussen]) {
      const rand = (seite > 0 ? Math.max(...s) : Math.min(...s)) + (m.art === 'AW' ? seite * AUFBAU_AW : 0) - q0, n = [-u[1] * seite, u[0] * seite, 0]
      const bad = BADSEITE[m.id], erste = m.art === 'IW' && da.has(`${m.id}.09`) && (bad ? n[0] * bad[0] + n[1] * bad[1] < 0 : seite > 0)
      const o = [a[0] - u[0] * v0 + -u[1] * rand, a[1] - u[1] * v0 + u[0] * rand, 0], lang = l0 + v0 + v1
      const belegt = m.art !== 'AW' ? [] : raum.map((b) => { const q = b.familie.orte[0].slice(1), x = q.slice(3, 6), t = [0, b.h].map((d) => (q[0] + x[0] * d - o[0]) * u[0] + (q[1] + x[1] * d - o[1]) * u[1]).sort((p, r) => p - r); return Math.abs((q[0] - o[0]) * n[0] + (q[1] - o[1]) * n[1]) < 30 ? t : null }).filter(Boolean).sort((p, q) => p[0] - q[0])
      let von = 0
      for (const [t0, t1] of [...belegt, [lang, lang]]) {
        const bis = Math.min(t0, lang), ab = von
        von = Math.max(von, t1)
        if (bis - ab < 30) continue
        out.push({
          modul: m.id, schritt: m.art === 'AW' && letzter ? letzter.id : `${m.id}.${erste ? '09' : '11'}`, u, n, l: bis - ab, h: m.hoehe, dicke: DICKE,
          o: o.map((v, k) => v + u[k] * ab),
          oeffnungen: (m.oeffnungen || []).map((q) => ({ u0: Math.max(1, q.u0 + v0 - ab), u1: Math.min(bis - ab - 1, q.u1 + v0 - ab), z0: q.zs, z1: q.zh })).filter((q) => q.u1 > q.u0),
        })
      }
    }
  }
  return out
}
