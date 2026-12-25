/**
 * Gipskarton an den Wänden, solange er noch kein eigenes Bauteil im Revit-Modell ist: Flächen aus Wandachse, Wandtyp und
 * Öffnungen des Exports. Ohne Plattenfugen, weil die Aufteilung noch nicht geplant ist. Alles in Revit-mm.
 * Innenwand (IW): beide Seiten auf dem Rahmen. Außenwand (AW): innen auf OSB und Installationsebene.
 */
const DICKE = 12.5
const AUFBAU_AW = 15 + 40 // OSB innen + Lattung der Installationsebene

/** @returns {{modul: string, schritt: string, o: number[], u: number[], n: number[], l: number, h: number, dicke: number, oeffnungen: {u0:number,u1:number,z0:number,z1:number}[]}[]} o = Anfang der Platte auf der Unterlage, n = zum Raum */
export function gipskarton(exp) {
  const da = new Set(exp.schritte.map((s) => s.id)), out = []
  for (const m of exp.module) {
    if (!/^W\d+$/.test(m.id) || !m.achse || !da.has(`${m.id}.11`)) continue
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
      out.push({
        modul: m.id, schritt: `${m.id}.11`, u, n, l: l0 + v0 + v1, h: m.hoehe, dicke: DICKE,
        o: [a[0] - u[0] * v0 + -u[1] * rand, a[1] - u[1] * v0 + u[0] * rand, 0],
        oeffnungen: (m.oeffnungen || []).map((q) => ({ u0: q.u0 + v0, u1: q.u1 + v0, z0: q.zs, z1: q.zh })),
      })
    }
  }
  return out
}
