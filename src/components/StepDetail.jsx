import { useEffect, useState } from 'react'
import StepAnimation from './StepAnimation'
import { loadExport } from '../data/biyExport'
import { PROJEKT_EXPORT } from '../data/modules'
import { asset } from '../utils/asset'

const cache = new Map()
function ladeJson(path) {
  const url = asset(path)
  if (!cache.has(url)) {
    const p = fetch(url).then((r) => { if (!r.ok) throw new Error(`Detail nicht gefunden (${r.status})`); return r.json() })
    p.catch(() => cache.delete(url))
    cache.set(url, p)
  }
  return cache.get(url)
}

/**
 * Handgriffe im Reiter „3D-Animation“: lädt Detaildaten und Haus-Export erst beim Öffnen und zeigt sie mit der Steuerung der 3D-Animation.
 * @param {{ detail: { datei: string, steps: number[] }, source: { exp: object, modul: string }, label?: string }} props
 */
export default function StepDetail({ detail, source, label }) {
  const [src, setSrc] = useState(null)
  const [error, setError] = useState(null)
  useEffect(() => {
    let alive = true
    Promise.all([ladeJson(detail.datei), loadExport(PROJEKT_EXPORT)])
      .then(([daten, haus]) => { if (alive) setSrc({ ...source, daten, haus }) })
      .catch((e) => { if (alive) setError(e.message || String(e)) })
    return () => { alive = false }
  }, [detail.datei, source])
  if (error) return <div className="gd-no-media" role="status"><span>{error}</span></div>
  if (!src) return <div className="gd-no-media" role="status"><span>Detail wird geladen …</span></div>
  return <StepAnimation scene="detail" steps={detail.steps} source={src} label={label} />
}
