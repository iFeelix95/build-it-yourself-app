import { useEffect, useRef, useState } from 'react'

const klemme = (v, a, b) => Math.min(b, Math.max(a, v))

/**
 * Zeichnung eines Handgriffs: Ausschnitt aus dem Blatt, zum Schieben und Zoomen (zwei Finger, Doppeltippen, Mausrad).
 * Es ändert sich nur die viewBox, darum bleibt alles scharf. Die Schrift wächst auf kleinen Bildschirmen mit (--f).
 */
export default function StudioZeichnung({ zeichnung, texte, feld, rand, allein, label, knoepfe }) {
  const ref = useRef(null)
  const api = useRef(null)
  const [weit, setWeit] = useState(false)

  useEffect(() => {
    const el = ref.current
    el.innerHTML = `<svg xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><defs><clipPath id="zs-rand"><rect x="-3000" y="${rand[1] - (allein ? 20 : 0)}" width="7600" height="${rand[3] + (allein ? 40 : 0)}"/></clipPath></defs><g clip-path="url(#zs-rand)">${zeichnung}</g></svg>`
    const svg = el.firstElementChild
    // Beschriftung der Nachbarzeichnung ausblenden
    if (allein) for (const g of svg.querySelectorAll('.zs-s, .zs-n')) { const x = parseFloat(g.style.transformOrigin); if (x < feld[0] - 10 || x > feld[0] + feld[2] + 10) g.style.display = 'none' }
    let grund = null, v = null
    const male = () => {
      const a = el.clientHeight / el.clientWidth
      const wMax = Math.max(grund[2], rand[2] * 1.04, (rand[3] * 1.04) / a)
      v[2] = klemme(v[2], grund[2] / 8, wMax); v[3] = v[2] * a
      // Schieben nur so weit, wie es im Bild etwas zu sehen gibt
      const x0 = Math.min(grund[0], rand[0]), x1 = Math.max(grund[0] + grund[2], rand[0] + rand[2]), y0 = Math.min(grund[1], rand[1]), y1 = Math.max(grund[1] + grund[3], rand[1] + rand[3])
      v[0] = v[2] >= x1 - x0 ? (x0 + x1 - v[2]) / 2 : klemme(v[0], x0, x1 - v[2])
      v[1] = v[3] >= y1 - y0 ? (y0 + y1 - v[3]) / 2 : klemme(v[1], y0, y1 - v[3])
      svg.setAttribute('viewBox', v.join(' '))
      const f = (12.5 * v[2]) / (18 * el.clientWidth)
      svg.style.setProperty('--f', klemme(f, 0.55, 2).toFixed(3))
      svg.style.setProperty('--n', klemme(f, 0.55, 1.35).toFixed(3))
      setWeit(Math.abs(v[2] - grund[2]) > grund[2] * 0.02 || Math.abs(v[0] - grund[0]) > grund[2] * 0.03 || Math.abs(v[1] - grund[1]) > grund[2] * 0.03)
    }
    const passe = () => {
      if (!el.clientWidth || !el.clientHeight) return
      const a = el.clientWidth / el.clientHeight
      let [x, y, w, h] = feld, W = Math.max(w, h * a)
      // Beschriftung, die im Ausschnitt beginnt, soll auch ganz hineinpassen
      const drin = texte.filter((t) => t[0] >= x && t[0] <= x + w && t[1] >= y && t[1] <= y + h)
      for (let i = 0; i < 3; i++) {
        const f = (t) => Math.min(t[4], klemme((12.5 * W) / (18 * el.clientWidth), 0.55, 2))
        const l = Math.min(feld[0], ...drin.map((t) => t[0] - t[2] * f(t) - 8)), r = Math.max(feld[0] + feld[2], ...drin.map((t) => t[0] + t[3] * f(t) + 8))
        const o = Math.min(feld[1], ...drin.map((t) => t[1] - 14 * f(t))), u = Math.max(feld[1] + feld[3], ...drin.map((t) => t[1] + 14 * f(t)))
        x = l; w = r - l; y = o; h = u - o; W = Math.max(w, h * a)
        // Im breiten Bild ist mehr zu sehen als der Ausschnitt: knapp angeschnittene Beschriftung noch mit hineinnehmen
        if (!allein && i < 2) {
          const m = x + w / 2, n = y + h / 2, B = W / 2, C = W / a / 2
          for (const t of texte) if (!drin.includes(t) && Math.abs(t[0] - m) < B + 30 && Math.abs(t[1] - n) < C && Math.max(m - t[0] + t[2] * f(t), t[0] + t[3] * f(t) - m) < B * 1.2) drin.push(t)
        }
      }
      if (allein) { const c = svg.querySelector('#zs-rand rect'); c.setAttribute('x', x); c.setAttribute('width', w) }
      const H = W / a
      grund = [x - (W - w) / 2, y - (H - h) / 2, W, H]; v = [...grund]; male()
      grund = [...v]; setWeit(false)
    }
    const zoom = (f, px, py) => {
      if (!v) return
      const b = el.getBoundingClientRect(), u = (px - b.left) / b.width, q = (py - b.top) / b.height
      const w = klemme(v[2] / f, grund[2] / 8, Math.max(grund[2], rand[2] * 1.04)), x = v[0] + u * v[2], y = v[1] + q * v[3]
      v = [x - u * w, y - (q * w * el.clientHeight) / el.clientWidth, w, 0]; male()
    }
    const finger = new Map()
    let tipp = 0, tx = 0, ty = 0, weg = 0
    const ab = (e) => { el.setPointerCapture(e.pointerId); finger.set(e.pointerId, [e.clientX, e.clientY]); weg = finger.size === 1 ? 0 : 99 }
    const zug = (e) => {
      const o = finger.get(e.pointerId)
      if (!o || !v) return
      const n = [e.clientX, e.clientY], k = v[2] / el.clientWidth
      if (finger.size === 1) { v[0] -= (n[0] - o[0]) * k; v[1] -= (n[1] - o[1]) * k; weg += Math.hypot(n[0] - o[0], n[1] - o[1]); male() } else if (finger.size === 2) {
        const q = [...finger].find(([i]) => i !== e.pointerId)[1], d = (p) => Math.hypot(p[0] - q[0], p[1] - q[1])
        v[0] -= ((n[0] - o[0]) / 2) * k; v[1] -= ((n[1] - o[1]) / 2) * k
        zoom(d(n) / Math.max(1, d(o)), (n[0] + q[0]) / 2, (n[1] + q[1]) / 2)
      }
      finger.set(e.pointerId, n)
    }
    const los = (e) => {
      if (!finger.delete(e.pointerId) || e.type !== 'pointerup' || finger.size || weg > 10) return
      const t = performance.now()
      if (t - tipp < 320 && Math.hypot(e.clientX - tx, e.clientY - ty) < 40) { tipp = 0; if (v[2] < grund[2] * 0.9) passe(); else zoom(2.5, e.clientX, e.clientY) } else { tipp = t; tx = e.clientX; ty = e.clientY }
    }
    const rad = (e) => { e.preventDefault(); zoom(e.deltaY < 0 ? 1.2 : 1 / 1.2, e.clientX, e.clientY) }
    el.addEventListener('pointerdown', ab); el.addEventListener('pointermove', zug); el.addEventListener('pointerup', los); el.addEventListener('pointercancel', los)
    el.addEventListener('wheel', rad, { passive: false })
    const ro = new ResizeObserver(passe)
    ro.observe(el); passe()
    api.current = { passe, mitte: (f) => { const b = el.getBoundingClientRect(); zoom(f, b.left + b.width / 2, b.top + b.height / 2) } }
    return () => {
      ro.disconnect(); el.removeEventListener('pointerdown', ab); el.removeEventListener('pointermove', zug); el.removeEventListener('pointerup', los); el.removeEventListener('pointercancel', los); el.removeEventListener('wheel', rad)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [zeichnung, feld.join(), rand.join()])

  return (
    <>
      <div className="sg-zeichnung" ref={ref} role="img" aria-label={label} />
      <div className="sg-zoom">
        {weit && <button type="button" className="sg-klein" onClick={() => api.current.passe()}>Zurücksetzen</button>}
        {knoepfe && <button type="button" className="sg-quadrat" aria-label="Verkleinern" onClick={() => api.current.mitte(1 / 1.5)}>−</button>}
        {knoepfe && <button type="button" className="sg-quadrat" aria-label="Vergrößern" onClick={() => api.current.mitte(1.5)}>+</button>}
      </div>
    </>
  )
}
