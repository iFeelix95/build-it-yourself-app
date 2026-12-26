/** Rohrweg mit ausgerundeten Ecken, für jeden Knickwinkel: [{ p, s }], s = Länge ab Rohranfang */
export function rohrweg(ecken, radius) {
  const v = (a, b) => b.map((c, i) => c - a[i]), l = (a) => Math.hypot(...a), pkt = [ecken[0]]
  for (let i = 1; i < ecken.length - 1; i++) {
    const p = ecken[i], a = v(p, ecken[i - 1]), b = v(p, ecken[i + 1]), la = l(a), lb = l(b), ea = a.map((c) => c / la), eb = b.map((c) => c / lb)
    const halb = Math.acos(Math.max(-1, Math.min(1, ea.reduce((s, c, k) => s + c * eb[k], 0)))) / 2 // halber Winkel zwischen den Schenkeln
    if (halb > 1.56) { pkt.push(p); continue }
    const t = Math.min(radius / Math.tan(halb), la * (i === 1 ? 0.98 : 0.5), lb * (i === ecken.length - 2 ? 0.98 : 0.5)), r = t * Math.tan(halb)
    const ab = l(ea.map((c, k) => c + eb[k])), m = p.map((c, k) => c + ((ea[k] + eb[k]) / ab) * (t / Math.cos(halb)))
    const e = v(m, p.map((c, k) => c + ea[k] * t)), f = v(m, p.map((c, k) => c + eb[k] * t)), w = Math.PI - 2 * halb
    for (let k = 0; k <= 8; k++) { const q = (k / 8) * w, g = Math.sin(w - q) / Math.sin(w), h = Math.sin(q) / Math.sin(w); pkt.push(m.map((c, j) => c + e[j] * g + f[j] * h)) }
  }
  pkt.push(ecken[ecken.length - 1])
  let s = 0
  return pkt.map((p, i) => ({ p, s: (s += i ? l(v(pkt[i - 1], p)) : 0) }))
}
