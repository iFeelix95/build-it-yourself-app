/**
 * Grundriss-Miniatur für die Wandauswahl: alle Wände aus dem Export (Achsen), gewählte Wand(e) hervorgehoben.
 * grundriss: [{ id, art: 'AW'|'IW', a: [x, y], b: [x, y] }] in mm (Revit-Planachsen, y nach oben).
 */
export default function WallPlan({ grundriss, aktiv }) {
  if (!grundriss || !grundriss.length) return null
  const xs = grundriss.flatMap((w) => [w.a[0], w.b[0]])
  const ys = grundriss.flatMap((w) => [w.a[1], w.b[1]])
  const pad = 900
  const x0 = Math.min(...xs) - pad, x1 = Math.max(...xs) + pad
  const y0 = Math.min(...ys) - pad, y1 = Math.max(...ys) + pad
  const on = (id) => aktiv === '*' || aktiv === id
  // Zeichnungsreihenfolge: aktive Wand zuletzt (oben)
  const sorted = [...grundriss].sort((p, q) => Number(on(p.id)) - Number(on(q.id)))
  return (
    <svg className="wp-svg" viewBox={`${x0} ${-y1} ${x1 - x0} ${y1 - y0}`} preserveAspectRatio="xMidYMid meet">
      <rect className="wp-slab" x={x0 + pad * 0.6} y={-y1 + pad * 0.6} width={x1 - x0 - pad * 1.2} height={y1 - y0 - pad * 1.2} rx="120" />
      {sorted.map((w) => (
        <line
          key={w.id}
          className={`wp-wall wp-wall--${w.art === 'IW' ? 'iw' : 'aw'}${on(w.id) ? ' wp-wall--on' : ''}`}
          x1={w.a[0]} y1={-w.a[1]} x2={w.b[0]} y2={-w.b[1]}
        />
      ))}
    </svg>
  )
}
