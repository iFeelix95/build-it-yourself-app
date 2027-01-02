import { useEffect, useRef, useState } from 'react'

/**
 * 3D-Ansicht eines Handgriffs. Steht zuerst auf dem fertigen Zustand. Wer einmal abgespielt hat, bekommt den nächsten
 * Handgriff bei „Weiter“ von selbst vorgespielt (spielZahl steigt mit jedem „Weiter“).
 */
export default function StudioSzene({ source, schritt, nr, spielZahl, sichtbar, label }) {
  const box = useRef(null), c = useRef(null), stand = useRef({}), auto = useRef(false), letzte = useRef(spielZahl)
  const [da, setDa] = useState(false), [fehler, setFehler] = useState(false), [f, setF] = useState(null)
  stand.current = { schritt, nr }

  const teil = () => {
    const k = c.current
    if (!k) return null
    const [a, b] = k.range
    return k.phases.filter((p) => p.t0 >= a - 0.001 && p.t1 <= b + 0.001)[stand.current.nr] || null
  }

  useEffect(() => {
    let lebt = true, k = null
    Promise.all([import('../anim/roofScene'), import('../anim/studioKamera')]).then(([{ createRoofScene }, { regie }]) => {
      if (!lebt) return
      k = createRoofScene(box.current, {
        regie,
        onFrame: (q) => {
          const p = teil()
          if (p && q.playing && q.t >= p.t1 - 0.06) { auto.current = true; k.pause(); return }
          setF({ t: q.t, playing: q.playing, free: q.free })
        },
      }, source)
      c.current = k; setDa(true)
    }).catch((e) => { console.error(e); if (lebt) setFehler(true) })
    return () => { lebt = false; if (k) k.dispose(); c.current = null; setDa(false) }
  }, [source])

  useEffect(() => { if (da) c.current.setRange([schritt]) }, [da, schritt])
  useEffect(() => {
    const p = da && teil()
    if (!p) return
    const weiter = spielZahl !== letzte.current
    letzte.current = spielZahl
    c.current.pause()
    if (weiter && auto.current && sichtbar) { c.current.seek(p.t0 + 0.001); c.current.play() } else c.current.seek(p.t1 - 0.1)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [da, schritt, nr])
  useEffect(() => { if (!sichtbar && c.current) c.current.pause() }, [sichtbar])

  const p = teil(), an = p && f ? Math.min(1, Math.max(0, (f.t - p.t0) / (p.t1 - p.t0))) : 1
  const spiele = () => {
    if (!p) return
    if (f?.playing) { c.current.pause(); return }
    if (an > 0.95) c.current.seek(p.t0 + 0.001)
    c.current.play()
  }
  return (
    <div className="sg-3d" hidden={!sichtbar}>
      <div className="sg-szene" ref={box} role="img" aria-label={label} />
      {!da && <p className="sg-laedt" role="status">{fehler ? '3D geht auf diesem Gerät nicht. Die Maße seht ihr trotzdem.' : '3D lädt …'}</p>}
      {da && (
        <div className="sg-spieler">
          <button type="button" className="sg-abspielen" onClick={spiele}>{f?.playing ? 'Pause' : an > 0.95 && auto.current ? 'Nochmal' : 'Abspielen'}</button>
          <input type="range" min="0" max="1" step="any" value={an} style={{ '--p': `${an * 100}%` }} aria-label="Stelle im Handgriff"
            onChange={(e) => { if (p) { c.current.pause(); c.current.seek(p.t0 + Number(e.target.value) * (p.t1 - p.t0 - 0.08)) } }} />
          {f?.free && <button type="button" className="sg-klein" onClick={() => c.current.follow()}>Kamera zurück</button>}
        </div>
      )}
    </div>
  )
}
