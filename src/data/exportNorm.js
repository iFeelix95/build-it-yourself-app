/**
 * Bringt die Geometrie eines Exports in eine feste Schreibweise. Revit liefert denselben Körper je nach Familie mit
 * anderer Achsenfolge oder anderem Startpunkt. Drehbücher und Zeichnungen verlassen sich danach auf:
 * - Bauteile mit `profil` oder `teile` haben keine zusätzliche `lage` (sie wäre nur der umhüllende Quader)
 * - `profil.punkte` gegen den Uhrzeigersinn, erster Punkt = kleinstes y, darunter kleinstes z
 * - achsparallele Quader: Ursprung = kleinste Ecke, Kanten in der Folge x, y, z
 * - schräge Quader: längste Kante zuerst, Richtung mit positiver Hauptkomponente
 * - schräg gesägte Platten: 16. Eintrag = Umriss [[a, b], …] entlang der ersten beiden Kanten, Dicke = dritte Kante
 * Reihenfolge und Anzahl der Körper bleiben, wie Revit sie liefert.
 * Dazu die Namen: Revit setzt die Bauteilrolle vor den Produktnamen („Rohrschelle Rohrschelle DN 70“), hier bleibt das Produkt.
 */
const dreh = (q, r) => { // Kanten in der Folge `r`; negative Hauptkomponente = Kante vom anderen Ende aus
  const o = q.slice(0, 3), achsen = [], mass = []
  for (const i of r) {
    let a = q.slice(3 + 3 * i, 6 + 3 * i)
    const l = q[12 + i], k = a.reduce((m, v, j) => (Math.abs(v) > Math.abs(a[m]) + 1e-6 ? j : m), 0)
    if (a[k] < 0) { a.forEach((v, j) => { o[j] += v * l }); a = a.map((v) => -v) }
    achsen.push(...a.map((v) => v + 0)); mass.push(l)
  }
  return [...o, ...achsen, ...mass]
}
export function normQuader(q) {
  if (q[15]) { // schräg gesägte Platte: die Dicke bleibt die dritte Kante, der Umriss dreht mit
    const n = dreh(q.slice(0, 15), q[13] > q[12] + 0.05 ? [1, 0, 2] : [0, 1, 2]), welt = q[15].map(([a, b]) => [0, 1, 2].map((i) => q[i] + q[3 + i] * a + q[6 + i] * b))
    const in2D = (p, k) => Math.round([0, 1, 2].reduce((s, i) => s + (p[i] - n[i]) * n[k + i], 0) * 10) / 10
    return [...n, welt.map((p) => [in2D(p, 3), in2D(p, 6)])]
  }
  const achse = [0, 1, 2].map((i) => [0, 1, 2].findIndex((j) => Math.abs(q[3 + 3 * i + j]) > 0.9999))
  if (new Set(achse).size === 3 && !achse.includes(-1)) return dreh(q, [0, 1, 2].map((j) => achse.indexOf(j)))
  return dreh(q, [0, 1, 2].sort((a, b) => q[12 + b] - q[12 + a]))
}
export function normPunkte(p) {
  const flaeche = p.reduce((s, a, i) => { const b = p[(i + 1) % p.length]; return s + a[0] * b[1] - b[0] * a[1] }, 0)
  const r = flaeche < 0 ? [...p].reverse() : p
  let s = 0
  r.forEach((a, i) => { if (a[0] < r[s][0] - 0.05 || (Math.abs(a[0] - r[s][0]) <= 0.05 && a[1] < r[s][1])) s = i })
  return [...r.slice(s), ...r.slice(0, s)]
}

/** Nur vor Produktnamen kürzen: „Ständer 80x160“ bleibt, wie es ist */
const normName = (name, rolle) => {
  const rest = name && rolle && name.startsWith(`${rolle} `) ? name.slice(rolle.length + 1) : ''
  return /^[A-ZÄÖÜ]/.test(rest) ? rest : name
}

/** Ändert den Export an Ort und Stelle und gibt ihn zurück; mehrfach aufrufbar */
export function normExport(exp) {
  const namenNeu = !exp.namenNormiert // ein zweiter Durchgang würde „Rohrschelle DN 70“ weiter kürzen
  exp.namenNormiert = true
  for (const b of exp.bauteile || []) {
    if (namenNeu) b.name = normName(b.name, b.rolle_name)
    const t = b.teile, hat = t && ((t.quader || []).length || (t.zyl || []).length)
    if (b.profil && b.profil.punkte) b.profil.punkte = normPunkte(b.profil.punkte)
    if (hat && t.quader) t.quader = t.quader.map(normQuader)
    if ((b.profil || hat) && b.lage) b.lage = null
  }
  return exp
}
