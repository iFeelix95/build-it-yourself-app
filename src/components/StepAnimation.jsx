import { useEffect, useRef, useState } from 'react'
import { createWallScene } from '../anim/wallScene'
import { createVorwandScene } from '../anim/vorwandScene'
import { createRoofScene } from '../anim/roofScene'
import { setQuality } from '../anim/look'

const SCENES = { wand: createWallScene, vorwand: createVorwandScene, dach: createRoofScene }

/** "(A)" im Text → Buchstaben-Chip */
function withChips(text) {
  return text.split(/(\([A-Z]{1,2}\))/g).map((part, i) =>
    /^\([A-Z]{1,2}\)$/.test(part)
      ? <span key={i} className="sa-chip">{part.slice(1, -1)}</span>
      : <span key={i}>{part}</span>,
  )
}

function fmt(s) {
  s = Math.max(0, Math.round(s))
  return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0')
}

/**
 * 3D-Animation eines Anleitungsschritts.
 * @param {{ scene: 'wand', steps: number[], source: { exp: object, modul: string }, label?: string }} props
 *   steps  = Schrittnummern aus dem Export, die gezeigt werden (z. B. [3, 4])
 *   source = Revit-Export und Modul-ID, aus denen Geometrie und Drehbuch gebaut werden
 */
export default function StepAnimation({ scene = 'wand', steps, source, label }) {
  const viewRef = useRef(null)
  const rootRef = useRef(null)
  const [full, setFull] = useState(false)
  const unten = source?.exp?.projekt?.quelle === 'planung' // Gartenstudio: Text am Handy unter dem Bild statt darüber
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
    else setFull((f) => !f) // ohne Fullscreen-API (iPhone): als Overlay über die Seite
  }
  const ctrlRef = useRef(null)
  const [ready, setReady] = useState(false)
  const [error, setError] = useState(null)
  const [frame, setFrame] = useState(null)
  const [range, setRange] = useState([0, 1])
  const [speed, setSpeed] = useState(1)
  const [touched, setTouched] = useState(false)
  const stepsKey = steps.join(',')
  const [qRev, setQRev] = useState(0) // Qualitätsstufe gewechselt → Szene neu aufbauen

  // Szene einmal pro Bauteil aufbauen
  useEffect(() => {
    const create = SCENES[scene]
    if (!create || !viewRef.current) return undefined
    let ctrl
    try {
      ctrl = create(viewRef.current, { onFrame: setFrame, onUserCamera: () => setTouched(true) }, source)
    } catch (e) {
      console.error(e)
      setError('3D-Ansicht konnte nicht gestartet werden.')
      return undefined
    }
    ctrlRef.current = ctrl
    setReady(true)
    return () => { ctrl.dispose(); ctrlRef.current = null; setReady(false) }
  }, [scene, source, qRev])

  // Abschnitt für den aktuellen Schritt setzen. Kein Autoplay (Felix 16.12.): die Animation steht am Anfang
  // des Schritts und startet erst, wenn man auf „Animation abspielen“ tippt.
  const [started, setStarted] = useState(false)
  useEffect(() => {
    const ctrl = ctrlRef.current
    if (!ready || !ctrl) return
    setRange(ctrl.setRange(steps))
    setTouched(false)
    setStarted(false)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, stepsKey, qRev]) // qRev: neue Szene nach dem Qualitätswechsel, sonst stünde sie auf Schritt 1
  const toggleQuality = () => {
    const q = ctrlRef.current && ctrlRef.current.quality
    if (!q) return
    setQuality(q === 'hoch' ? 'normal' : 'hoch'); setQRev((n) => n + 1)
  }
  const start = () => { if (ctrlRef.current) { ctrlRef.current.play(); setStarted(true) } }

  useEffect(() => { if (ctrlRef.current) ctrlRef.current.setSpeed(speed) }, [speed, qRev])

  const ctrl = ctrlRef.current
  const [r0, r1] = range
  const t = frame ? frame.t : r0
  const playing = frame ? frame.playing : false
  const atEnd = t >= r1 - 0.01
  const phases = ctrl ? ctrl.phases.filter((p) => p.t0 >= r0 - 0.001 && p.t1 <= r1 + 0.001) : []
  const curIdx = phases.findIndex((p) => t >= p.t0 && t < p.t1)
  const cur = curIdx >= 0 ? curIdx : phases.length - 1

  if (error) return <div className="gd-no-media" role="status"><span>{error}</span></div>

  return (
    <div className={`sa${full ? ' sa--full' : ''}${unten ? ' sa--unten' : ''}`} ref={rootRef}>
      <div className="sa-view" ref={viewRef} aria-label={label || '3D-Animation'}>
        {frame && frame.selected ? (
          <div className="sa-info">
            <span className="sa-chip">{frame.selected.letter}</span>
            <b>{frame.selected.name}</b>
            <span>{frame.selected.material} · {frame.selected.size}</span>
          </div>
        ) : (
          !touched && <div className="sa-hint">Ziehen: drehen · Zwei Finger: zoomen · Antippen: Bauteil</div>
        )}

        {ready && ctrl && ctrl.quality && (
          <button type="button" className={`sa-q${ctrl.quality === 'hoch' ? ' on' : ''}`} onClick={toggleQuality}
            title={ctrl.quality === 'hoch' ? 'Bildqualität: Hoch (für schwächere Geräte auf Normal stellen)' : 'Bildqualität: Normal (auf Hoch stellen)'}
            aria-label={`Bildqualität ${ctrl.quality === 'hoch' ? 'Hoch' : 'Normal'}, umschalten`}>
            {ctrl.quality === 'hoch' ? 'HD' : 'SD'}
          </button>
        )}

        <button type="button" className="sa-fs" onClick={toggleFull} aria-label={full ? 'Vollbild beenden' : 'Vollbild'} title={full ? 'Vollbild beenden' : 'Vollbild'}>
          {full ? '✕' : '⛶'}
        </button>

        {ready && !started && !(frame && frame.playing) && (
          <button type="button" className="sa-start" onClick={start} aria-label="Animation abspielen">
            <span className="sa-start-icon" aria-hidden="true">▶</span>
            Animation abspielen
          </button>
        )}

        {frame && frame.free && (
          <button type="button" className="sa-follow" onClick={() => ctrl && ctrl.follow()}>
            Kamerafahrt folgen
          </button>
        )}

        {frame && frame.tag && (
          <div className="sa-tag" style={{ left: `${frame.tag.x * 100}%`, top: `${frame.tag.y * 100}%` }}>
            <span className="sa-chip">{frame.tag.letter}</span>
            {frame.tag.name}{frame.tag.count > 1 ? ` × ${frame.tag.count}` : ''}
          </div>
        )}

        {frame && (
          <div className="sa-caption" aria-live="polite">
            <span className="sa-cap-k">
              Teilschritt {cur + 1} von {phases.length} · {frame.phase.lage}
            </span>
            {frame.phase.titel && <span className="sa-cap-h">{frame.phase.titel}</span>}
            <span className="sa-cap-t">{withChips(frame.phase.text)}</span>
          </div>
        )}
      </div>

      <div className="sa-bar">
        <div className="sa-subs" role="group" aria-label="Teilschritte">
          {phases.map((p, i) => (
            <button
              key={p.t0}
              type="button"
              className={`sa-sub${i === cur ? ' active' : ''}${i < cur ? ' done' : ''}`}
              style={{ flex: p.t1 - p.t0 }}
              onClick={() => { if (ctrl) { ctrl.seek(p.t0 + 0.001); setStarted(true) } }}
              title={p.text.replace(/\(([A-Z]{1,2})\)/g, '$1')}
              aria-label={`Teilschritt ${i + 1}: ${p.text}`}
            >
              <i style={{ width: `${Math.max(0, Math.min(1, (t - p.t0) / (p.t1 - p.t0))) * 100}%` }} />
            </button>
          ))}
        </div>
        <div className="sa-controls">
          <button
            type="button"
            className="sa-play"
            onClick={() => { if (!ctrl) return; if (playing) ctrl.pause(); else { ctrl.play(); setStarted(true) } }}
            aria-label={playing ? 'Pause' : atEnd ? 'Nochmal abspielen' : 'Abspielen'}
          >
            {playing ? '❚❚' : atEnd ? '↻' : '▶'}
          </button>
          <input
            type="range"
            className="sa-scrub"
            min={0}
            max={1000}
            value={Math.round(((t - r0) / Math.max(0.001, r1 - r0)) * 1000)}
            onChange={(e) => { if (ctrl) { ctrl.seek(r0 + (Number(e.target.value) / 1000) * (r1 - r0)); setStarted(true) } }}
            aria-label="Zeitpunkt der Animation"
          />
          <span className="sa-time">{fmt(t - r0)} / {fmt(r1 - r0)}</span>
          <select
            className="sa-speed"
            value={speed}
            onChange={(e) => setSpeed(Number(e.target.value))}
            aria-label="Geschwindigkeit"
          >
            <option value={0.5}>0,5×</option>
            <option value={0.75}>0,75×</option>
            <option value={1}>1×</option>
            <option value={1.5}>1,5×</option>
            <option value={2}>2×</option>
          </select>
        </div>
      </div>
      {unten && frame && frame.phase && (
        <div className="sa-caption sa-caption--unten" aria-live="polite">
            <span className="sa-cap-k">
              Teilschritt {cur + 1} von {phases.length} · {frame.phase.lage}
            </span>
            {frame.phase.titel && <span className="sa-cap-h">{frame.phase.titel}</span>}
            <span className="sa-cap-t">{withChips(frame.phase.text)}</span>
          </div>
      )}
    </div>
  )
}
