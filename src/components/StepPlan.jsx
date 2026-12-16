import { useEffect, useMemo, useRef, useState } from 'react'
import { buildStepPlan, cm, planSvg } from '../anim/stepPlan'
import { wallGeometry } from '../data/biyExport'

/**
 * Reiter „Maße“: Maßzeichnung des Schritts (aus dem Revit-Export) + Zuschnittliste + Anrissmaße.
 * @param {{ source: { exp: object }, stepId: string, Zoom: Function, label?: string }} props
 *   Zoom = Bildkomponente mit Pinch-/Scroll-Zoom (PinchZoomImage aus GuidePage)
 */
export default function StepPlan({ source, stepId, Zoom, label }) {
  const plan = useMemo(() => {
    try {
      return buildStepPlan(source.exp, stepId, { geometry: wallGeometry })
    } catch (e) {
      console.error(e)
      return null
    }
  }, [source, stepId])
  const svg = useMemo(() => (plan ? planSvg(plan) : null), [plan])
  const src = svg ? 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg) : null
  const vb = svg ? svg.match(/viewBox="0 0 (\d+) (\d+)"/) : null
  // Vollbild wie bei der Animation (ohne Fullscreen-API, z. B. iPhone: als Overlay)
  const rootRef = useRef(null)
  const infoRef = useRef(null)
  const [full, setFull] = useState(false)
  useEffect(() => {
    const on = () => setFull(document.fullscreenElement === rootRef.current)
    document.addEventListener('fullscreenchange', on)
    return () => document.removeEventListener('fullscreenchange', on)
  }, [])
  const toggleFull = () => {
    const el = rootRef.current
    if (!el) return
    if (document.fullscreenElement) document.exitFullscreen()
    else if (el.requestFullscreen) el.requestFullscreen().catch(() => setFull((f) => !f))
    else setFull((f) => !f)
  }

  if (!plan) return <div className="gd-no-media" role="status"><span>Für diesen Schritt gibt es keine Maßzeichnung.</span></div>

  const holz = plan.liste.filter((z) => z.art !== 'Verbindungsmittel')
  const vm = plan.liste.filter((z) => z.art === 'Verbindungsmittel')
  const run = plan.runs[0]

  return (
    <div className={`sp${full ? ' sp--full' : ''}`} ref={rootRef}>
      <div className="sp-draw" style={vb ? { aspectRatio: `${vb[1]} / ${vb[2]}` } : undefined}>
        <Zoom src={src} alt={label || `Maßzeichnung ${plan.step.id}`} />
        <button type="button" className="sa-fs" onClick={toggleFull} aria-label={full ? 'Vollbild beenden' : 'Vollbild'} title={full ? 'Vollbild beenden' : 'Vollbild'}>
          {full ? '✕' : '⛶'}
        </button>
        <button type="button" className="sp-more" onClick={() => infoRef.current && infoRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' })}>
          Anreißen und Zuschnitt ↓
        </button>
      </div>
      <div className="sp-info" ref={infoRef}>
        {plan.leer && (
          <p className="sp-leer">
            Für diesen Schritt gibt es im Revit-Modell noch keine Bauteile, darum keine Zuschnitte. Die Zeichnung zeigt den Stand der Wand davor.
          </p>
        )}

        {run && (
          <div className="sp-block">
            <h4>Anreißen <small>Ständerachsen ab linker Außenkante ({plan.ansicht === 'innen' ? 'von innen' : 'von außen'} gesehen), in cm</small></h4>
            <ol className="sp-run">
              {run.punkte.map((x, i) => <li key={i}>{cm(x - run.ab)}</li>)}
            </ol>
          </div>
        )}

        {holz.length > 0 && (
          <div className="sp-block">
            <h4>Zuschnitt <small>Maße in cm</small></h4>
            <table className="sp-table">
              <thead>
                <tr><th /><th>Bauteil</th><th>Maß</th><th>Stk</th><th>Kennzeichen</th></tr>
              </thead>
              <tbody>
                {holz.map((z, i) => (
                  <tr key={i}>
                    <td><span className="sa-chip">{z.letter}</span></td>
                    <td>{z.name}{z.aussparung && <span className="sp-sub">Aussparung {z.aussparung} cm</span>}</td>
                    <td className="sp-num">{z.mass}<span className="sp-sub">{z.einheit}</span></td>
                    <td className="sp-num">{z.stueck}</td>
                    <td className="sp-kz">{z.kz.join(' · ')}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {vm.length > 0 && (
          <div className="sp-block">
            <h4>Verbindungsmittel</h4>
            <ul className="sp-vm">
              {vm.map((z, i) => (
                <li key={i}><span className="sa-chip">{z.letter}</span> {z.stueck} × {z.name} <span className="sp-sub">{z.mass}</span></li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </div>
  )
}
