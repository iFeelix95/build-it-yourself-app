import { useEffect, useMemo, useRef, useState } from 'react'
import { buildStepPlan, cm, planSvg } from '../anim/stepPlan'
import { buildVorwandPlan, vorwandSvg } from '../anim/vorwandPlan'
import { buildRoofPlan, roofSvg } from '../anim/roofPlan'
import { blattBild, dachBlatt } from '../anim/dachPlaene'
import { wandBlatt } from '../anim/wandPlaene'
import { buildFacadePlan, facadeSvg } from '../anim/facadePlan'
import { buildAnrissPlan, anrissSvg } from '../anim/anrissPlan'
import { buildModulPlan } from '../anim/modulPlaene'
import { wallGeometry } from '../data/biyExport'

/**
 * Reiter „Maße“: Maßzeichnung des Schritts (aus dem Revit-Export) + Zuschnittliste + Anrissmaße.
 * @param {{ source: { exp: object }, stepId: string, Zoom: Function, label?: string }} props
 *   Zoom = Bildkomponente mit Pinch-/Scroll-Zoom (PinchZoomImage aus GuidePage)
 */
export default function StepPlan({ source, stepId, Zoom, label, typ = 'wand' }) {
  const plan = useMemo(() => {
    try {
      if (typ === 'vorwand') return buildVorwandPlan(source.exp, stepId)
      if (typ === 'dach') return buildRoofPlan(source.exp, stepId)
      if (typ === 'fassade') return buildFacadePlan(source.exp, stepId)
      if (typ === 'modul') return buildModulPlan(source.exp, stepId)
      if (typ === 'anriss') return buildAnrissPlan(source.exp, stepId)
      return buildStepPlan(source.exp, stepId, { geometry: wallGeometry })
    } catch (e) {
      console.error(e)
      return null
    }
  }, [source, stepId, typ])
  // Schritte mit eigenem Zeichenblatt: mehrere Bilder (Plan, Details), eins davon groß
  const blatt = useMemo(() => {
    try {
      return plan && ['dach', 'anriss', 'modul'].includes(plan.typ) ? dachBlatt(plan, source.exp) : plan && typ === 'wand' ? wandBlatt(plan.step, source.exp, source.modul) : null
    } catch (e) { // älterer Export ohne die neuen Bauteile: einfache Maßzeichnung statt leerer Seite
      console.error(e)
      return null
    }
  }, [plan, source, typ])
  const [bild, setBild] = useState(0)
  // Projekt aus der Planung (Gartenstudio): am Handy Blatt in lesbarer Größe zum Schieben, Listen ohne Doppelungen
  const planung = source.exp.projekt?.quelle === 'planung'
  const [gross, setGross] = useState(false)
  useEffect(() => { setBild(0) }, [stepId])
  const nr = blatt ? Math.min(bild, blatt.bilder.length - 1) : 0
  const svg = useMemo(() => (blatt ? blattBild(blatt, nr) : plan && plan.typ !== 'modul' ? (plan.typ === 'vorwand' ? vorwandSvg(plan) : plan.typ === 'dach' ? roofSvg(plan) : plan.typ === 'fassade' ? facadeSvg(plan) : plan.typ === 'anriss' ? anrissSvg(plan) : planSvg(plan)) : null), [plan, blatt, nr])
  const src = svg ? 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg) : null
  const vb = svg ? svg.match(/viewBox="[\d.]+ [\d.]+ ([\d.]+) ([\d.]+)"/) : null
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
  const run = planung ? null : plan.runs[0]

  return (
    <div className={`sp${full ? ' sp--full' : ''}`} ref={rootRef}>
      {blatt && (
        <div className="sp-bilder" role="tablist" aria-label="Zeichnungen dieses Schritts">
          {blatt.bilder.map(([t], i) => (
            <button key={t} type="button" role="tab" aria-selected={i === nr} className={i === nr ? 'is-on' : ''} onClick={() => setBild(i)}>{i + 1} · {t}</button>
          ))}
        </div>
      )}
      <div className={`sp-draw${planung && gross ? ' sp-draw--gross' : ''}`} style={vb ? { aspectRatio: `${vb[1]} / ${vb[2]}` } : undefined}>
        {planung && gross && !full
          ? <div className="sp-gross"><img src={src} alt={label || `Maßzeichnung ${plan.step.id}`} /></div>
          : <Zoom src={src} alt={label || `Maßzeichnung ${plan.step.id}`} />}
        <button type="button" className="sa-fs" onClick={toggleFull} aria-label={full ? 'Vollbild beenden' : 'Vollbild'} title={full ? 'Vollbild beenden' : 'Vollbild'}>
          {full ? '✕' : '⛶'}
        </button>
        <button type="button" className="sp-more" onClick={() => infoRef.current && infoRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' })}>
          {['dach', 'fassade', 'modul'].includes(plan.typ) ? 'Maße, Verbinder und Zuschnitt ↓' : 'Anreißen und Zuschnitt ↓'}
        </button>
      </div>
      {planung && !full && (
        <button type="button" className="sp-lupe" aria-pressed={gross} onClick={() => setGross((g) => !g)}>{gross ? 'Ganzes Blatt zeigen' : 'Groß ansehen'}</button>
      )}
      <div className="sp-info" ref={infoRef}>
        {plan.leer && (
          <p className="sp-leer">
            {source.exp.bauteile.some((b) => b.schritt === stepId) ? 'Alle Maße und Zuschnitte dieses Schritts stehen in den Zeichnungen oben.' : 'Für diesen Schritt gibt es im Revit-Modell noch keine Bauteile, darum keine Zuschnitte. Die Zeichnung zeigt den Stand davor.'}
          </p>
        )}

        {(plan.warnungen || []).length > 0 && (
          <div className="sp-block sp-warn" role="note">
            <h4>Prüfen <small>aus dem Modell erkannt</small></h4>
            <ul>{plan.warnungen.map((w, i) => <li key={i}>{w}</li>)}</ul>
          </div>
        )}

        {run && (
          <div className="sp-block">
            <h4>Anreißen <small>{plan.typ === 'dach' ? `Achsen ${run.abText}, in cm` : plan.typ === 'vorwand'
              ? `${run.titel} (${plan.ansichtText}), in cm`
              : `Ständerachsen ab linker Außenkante (${plan.ansicht === 'innen' ? 'von innen' : 'von außen'} gesehen), in cm`}</small></h4>
            <ol className="sp-run">
              {run.punkte.map((x, i) => <li key={i}>{cm(x - run.ab)}{run.namen ? ` ${run.namen[i]}` : ''}</li>)}
            </ol>
          </div>
        )}

        {(plan.extra || []).map((t) => (
          <div className="sp-block" key={t.titel}>
            <h4>{t.titel} {t.sub && <small>{planung ? t.sub.replace('aus dem Revit-Modell', 'aus der Planung') : t.sub}</small>}</h4>
            <table className="sp-table">
              <thead><tr>{t.kopf.map((k, i) => <th key={i}>{k}</th>)}</tr></thead>
              <tbody>
                {t.zeilen.map((z, i) => (
                  <tr key={i}>{z.map((c, j) => (
                    <td key={j} className={j === 0 && /^[A-Z]{1,2}$/.test(c) ? '' : /^[−+\d]/.test(c) ? 'sp-num' : ''}>
                      {j === 0 && /^[A-Z]{1,2}$/.test(c) ? <span className="sa-chip">{c}</span> : c}
                    </td>
                  ))}</tr>
                ))}
              </tbody>
            </table>
          </div>
        ))}

        {holz.length > 0 && (
          <div className="sp-block">
            <h4>{plan.typ === 'vorwand' ? 'Material und Zuschnitt' : 'Zuschnitt'} <small>Maße in cm</small></h4>
            <table className="sp-table">
              <thead>
                <tr><th><span className="nur-vorlesen">Buchstabe</span></th><th>Bauteil</th><th>Maß</th><th>Stk</th><th>Kennzeichen</th></tr>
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

        {vm.length > 0 && !(planung && (plan.extra || []).length > 0) && (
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
