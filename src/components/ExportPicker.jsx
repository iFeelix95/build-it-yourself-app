import { useState } from 'react'
import { validateExport } from '../data/biyExport'
import { modules } from '../data/modules'

/**
 * Eigenen Revit-Export (biy-export.json) im Browser öffnen und als Anleitung ansehen.
 * Die Datei bleibt im Browser – sie wird nirgends hochgeladen.
 */
export default function ExportPicker({ onOpenModule }) {
  const [exp, setExp] = useState(null)
  const [file, setFile] = useState('')
  const [error, setError] = useState(null)

  async function onFile(e) {
    const f = e.target.files && e.target.files[0]
    if (!f) return
    setError(null); setExp(null); setFile(f.name)
    try {
      const data = JSON.parse(await f.text())
      validateExport(data)
      setExp(data)
    } catch (err) {
      setError(err.message || String(err))
    }
  }

  const wand = modules.find((m) => m.id === 'w4') || {}
  const walls = exp
    ? exp.module
      .filter((m) => m.typ === 'wand')
      .map((m) => ({ m, n: exp.bauteile.filter((b) => b.modul === m.id && b.schritt).length }))
      .filter((x) => x.n > 0)
      .sort((a, b) => a.m.id.localeCompare(b.m.id, 'de', { numeric: true }))
    : []

  function open(m) {
    const titel = `${m.id} – ${m.art === 'IW' ? 'Innenwand' : 'Außenwand'}`
    onOpenModule({
      id: m.id.toLowerCase(),
      title: `Bauteil ${titel}${m.wandtyp ? ` (${m.wandtyp})` : ''}`,
      shortTitle: titel,
      category: 'Wände',
      duration: '–',
      price: wand.price,
      tools: wand.tools || [],
      description: `Aus ${exp.projekt?.revit_datei || file}, exportiert am ${exp.projekt?.exportiert_am || '–'}.`,
      export: { datei: `lokal:${file}:${exp.projekt?.exportiert_am || ''}`, inline: exp, modul: m.id },
    })
  }

  return (
    <section className="import-test-panel">
      <div className="import-test-panel-head">
        <h2>Eigenen Revit-Export öffnen</h2>
        <span>biy-export.json</span>
      </div>
      <p>
        Wähle die Datei, die „BIY Export“ in Revit geschrieben hat. Sie bleibt in deinem Browser und wird nicht hochgeladen.
      </p>
      <input type="file" accept=".json,application/json" onChange={onFile} aria-label="biy-export.json wählen" />
      {error && <p className="import-test-status--error">Datei nicht lesbar: {error}</p>}
      {exp && !walls.length && <p>Im Export ist noch keine Wand mit Arbeitsschritten.</p>}
      {walls.length > 0 && (
        <div className="export-picker-list">
          {walls.map(({ m, n }) => (
            <button key={m.id} type="button" className="text-btn" onClick={() => open(m)}>
              {m.id} öffnen · {n} Bauteile
            </button>
          ))}
        </div>
      )}
    </section>
  )
}
