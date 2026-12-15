import { useEffect, useRef, useState } from 'react'
import { loadExport } from '../data/biyExport'
import { asset } from '../utils/asset'

const EXPORT = '/data/project-automation/biy-export.json'

/**
 * Wand W1 aus dem echten Revit-Export; der Bauablauf folgt dem Scroll-Fortschritt der Bühne.
 * Die Szene wird erst kurz vor dem Sichtbereich aufgebaut und weit außerhalb wieder freigegeben
 * (WebGL-Kontext, iPad). Die Leinwand nimmt keine Berührungen an, damit das Scrollen frei bleibt.
 * @param {{ progressRef: { current: { p: number, on: ((p: number) => void) | null } } }} props
 */
export default function W1Stage({ progressRef }) {
  const boxRef = useRef(null)
  const [near, setNear] = useState(false)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    const io = new IntersectionObserver(([e]) => setNear(e.isIntersecting), { rootMargin: '100% 0px' })
    io.observe(boxRef.current)
    return () => io.disconnect()
  }, [])

  useEffect(() => {
    if (!near) return undefined
    let ctrl = null
    let raf = 0
    let alive = true
    let cur = progressRef.current.p
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches

    // Weich nachführen, damit Mausrad-Sprünge nicht ruckeln
    function tick() {
      raf = 0
      if (!ctrl) return
      const target = progressRef.current.p
      cur = reduce ? target : cur + (target - cur) * 0.18
      if (Math.abs(target - cur) < 0.0005) cur = target
      // Jeder Arbeitsschritt bekommt gleich viel Scrollweg (passend zu den Zeilen links),
      // innerhalb des Schritts läuft die Animation linear
      const st = ctrl.steps
      if (!st.length || !Number.isFinite(cur)) return
      const x = Math.max(0, Math.min(1, cur)) * st.length
      const i = Math.min(st.length - 1, Math.floor(x))
      const s = st[i]
      ctrl.seek(s.t0 + Math.min(1, x - i) * (s.t1 - s.t0))
      if (cur !== target) raf = requestAnimationFrame(tick)
    }
    const kick = () => { if (!raf) raf = requestAnimationFrame(tick) }

    // Three.js und der Export (~1 MB) werden erst hier geladen, nicht mit dem Hero
    Promise.all([import('../anim/wallScene'), loadExport(EXPORT)])
      .then(([{ createWallScene }, exp]) => {
        if (!alive) return
        ctrl = createWallScene(boxRef.current, {}, { exp, modul: 'W1' })
        ctrl.setRange(ctrl.steps.map((s) => s.nr))
        progressRef.current.on = kick
        kick()
      })
      .catch((err) => { console.error(err); if (alive) setFailed(true) })

    return () => {
      alive = false
      progressRef.current.on = null
      if (raf) cancelAnimationFrame(raf)
      if (ctrl) ctrl.dispose()
    }
  }, [near, progressRef])

  return (
    <div className="sl-w1" ref={boxRef} aria-label="3D-Ansicht: Wand W1 wird Schritt für Schritt gebaut" role="img">
      {failed && <img src={asset('/landing/rohbau-1200.jpg')} alt="" className="sl-w1-fallback" />}
    </div>
  )
}
