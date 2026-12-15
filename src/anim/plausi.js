/**
 * Plausibilitätsprüfung von Bauzuständen (ohne Three.js, testbar mit node).
 * Grundregel: Kein Bauzustand darf physikalisch unmöglich sein. Bauteile durchdringen sich nicht,
 * und ein abgesetztes Element liegt auf etwas auf (Schwelle oder Bodenplatte), nicht auf einem Plattenrand in der Luft.
 *
 * Koordinaten: Wandsystem mit Drehpunkt im Ursprung (x entlang der Wand, y nach oben, z quer).
 * Box = { min: [x, y, z], max: [x, y, z] } in Metern. Das Element dreht um die x-Achse (Winkel a) und wird um `lift` angehoben.
 */

const TOL = 0.001 // 1 mm: Berühren ist erlaubt, Durchdringen nicht

/** Ecken der Box in der y-z-Ebene nach Drehung um x (Winkel a) und Anheben */
function yzPoly(b, a, lift) {
  const c = Math.cos(a), s = Math.sin(a)
  return [[b.min[1], b.min[2]], [b.max[1], b.min[2]], [b.max[1], b.max[2]], [b.min[1], b.max[2]]]
    .map(([y, z]) => [y * c - z * s + lift, y * s + z * c])
}

/** Überlappen zwei konvexe Polygone (2D) um mehr als TOL? (Trennachsen-Satz) */
function polyOverlap(p, q) {
  for (const poly of [p, q]) {
    for (let i = 0; i < poly.length; i++) {
      const [x0, y0] = poly[i], [x1, y1] = poly[(i + 1) % poly.length]
      const len = Math.hypot(x1 - x0, y1 - y0) || 1
      const n = [-(y1 - y0) / len, (x1 - x0) / len]
      const pr = (P) => P.map(([x, y]) => x * n[0] + y * n[1])
      const a = pr(p), b = pr(q)
      if (Math.max(...a) <= Math.min(...b) + TOL || Math.max(...b) <= Math.min(...a) + TOL) return false
    }
  }
  return true
}

const xOverlap = (a, b) => a.max[0] > b.min[0] + TOL && b.max[0] > a.min[0] + TOL

/** Kollisionen des gedrehten Elements (Teile `moving`) mit festen Teilen (`fixed`, nicht gedreht) */
export function collisions(moving, fixed, a, lift) {
  const hits = []
  for (const m of moving) {
    const pm = yzPoly(m.box, a, lift)
    for (const f of fixed) {
      if (!xOverlap(m.box, f.box)) continue
      const pf = yzPoly(f.box, 0, 0)
      if (polyOverlap(pm, pf)) hits.push({ teil: m.id, gegen: f.id })
    }
  }
  return hits
}

/**
 * Aufrichten prüfen: vom liegenden Winkel `lie` auf 0, bei konstanter Anhebung.
 * Sucht die kleinste Anhebung (0 … maxLift), bei der nichts kollidiert.
 * @returns {{ lift: number|null, hits: object[] }} lift = null: auch mit maxLift nicht kollisionsfrei
 */
export function liftForRaise(moving, fixed, lie, { maxLift = 0.4, step = 0.005, samples = 90 } = {}) {
  let firstHits = []
  for (let lift = 0; lift <= maxLift + 1e-9; lift += step) {
    let hits = []
    for (let i = 0; i <= samples && !hits.length; i++) hits = collisions(moving, fixed, lie * (1 - i / samples), lift)
    if (!hits.length) return { lift: Math.round(lift * 1000) / 1000, hits: firstHits }
    if (!firstHits.length) firstHits = hits
  }
  return { lift: null, hits: firstHits }
}

/**
 * Stehendes Element (a = 0, lift = 0): Durchdringung und Auflager.
 * `tragend` = Teile, die Last abgeben (Hölzer); `auflager` = feste Teile und Bodenplatte (Oberkante y = 0).
 * @returns {{ hits: object[], spalt: number, ueberstand: boolean }}
 *   spalt = Abstand Unterkante tragender Teile → Auflager darunter (m); ueberstand = nicht tragende Teile reichen tiefer
 */
export function standCheck(moving, fixed, tragendIds) {
  const hits = collisions(moving, fixed, 0, 0)
  const tragend = moving.filter((m) => tragendIds.has(m.id))
  let spalt = 0
  if (tragend.length) {
    const yb = Math.min(...tragend.map((m) => m.box.min[1]))
    const unten = tragend.filter((m) => m.box.min[1] < yb + TOL)
    // Auflager je unterstem Teil: höchste feste Oberkante darunter (in x/z überlappend; die Bodenplatte gehört zu `fixed`)
    spalt = Math.max(...unten.map((m) => {
      const top = fixed
        .filter((f) => xOverlap(m.box, f.box) && f.box.max[2] > m.box.min[2] + TOL && m.box.max[2] > f.box.min[2] + TOL && f.box.max[1] <= m.box.min[1] + TOL)
        .reduce((t, f) => Math.max(t, f.box.max[1]), -Infinity)
      return m.box.min[1] - top // Infinity: gar kein Auflager
    }))
  }
  const yAll = Math.min(...moving.map((m) => m.box.min[1]))
  const yTr = tragend.length ? Math.min(...tragend.map((m) => m.box.min[1])) : yAll
  return { hits, spalt, ueberstand: yAll < yTr - TOL }
}

/**
 * Aussteifung im Bauzustand (Felix, 15.12.2026: erst alle Wände nackt stellen, dann beplanken).
 * Ein stehender Rahmen ist in seiner Ebene ein Gelenkviereck: Er braucht eine Montagediagonale oder eine
 * aussteifende Platte (OSB). Gegen Umkippen braucht er Stützen, bis er befestigt ist.
 * @param {{ type: 'aufrichten'|'stuetzen_an'|'stuetzen_ab'|'diagonale_an'|'diagonale_ab'|'platte'|'befestigt'|'gehalten'|'schritt_ende', text?: string }[]} events
 * *   in zeitlicher Reihenfolge; 'platte' = eine aussteifende Platte ist montiert; 'gehalten' = Innenwand oben an der Decke und seitlich befestigt (zählt nur nach 'befestigt').
 *   Geprüft wird nach jedem Abnehmen und an jedem Schrittende (innerhalb eines Schritts darf die Sicherung erst entstehen).
 * @returns {{ stufe: 'fehler', text: string }[]}
 */
export function bracingCheck(events) {
  const out = []
  let steht = false, stuetzen = 0, diag = 0, platten = 0, fest = false, gehalten = false
  for (const e of events) {
    if (e.type === 'aufrichten') steht = true
    else if (e.type === 'stuetzen_an') stuetzen++
    else if (e.type === 'stuetzen_ab') stuetzen = Math.max(0, stuetzen - 1)
    else if (e.type === 'diagonale_an') diag++
    else if (e.type === 'diagonale_ab') diag = Math.max(0, diag - 1)
    else if (e.type === 'platte') platten++
    else if (e.type === 'befestigt') fest = true
    // Innenwand im fertigen Gebäude: oben an der Decke, seitlich an den Wänden befestigt -> in ihrer Ebene gehalten
    else if (e.type === 'gehalten') gehalten = fest
    if (!steht || !['schritt_ende', 'stuetzen_ab', 'diagonale_ab'].includes(e.type)) continue
    if (!diag && !platten && !gehalten) out.push({ stufe: 'fehler', text: `Wand steht ohne Aussteifung in ihrer Ebene (keine Montagediagonale, keine OSB)${e.text ? `: ${e.text}` : ''}.` })
    if (!stuetzen && !fest) out.push({ stufe: 'fehler', text: `Wand steht ohne Stützen und ist noch nicht befestigt${e.text ? `: ${e.text}` : ''}.` })
  }
  return out
}
