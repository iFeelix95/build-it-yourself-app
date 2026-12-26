import { AUFGERAEUMT, PAKETE, STAND_TEXT } from '../data/baustand'
import { GRUPPEN } from '../data/menuBilder'
import { useModules } from '../data/useModules'

const STAENDE = ['fertig', 'teilweise', 'offen']

/**
 * Baustand der Anleitung auf einer Seite: jeder Bauabschnitt mit Stand, was fehlt und wann es kommt.
 * Der Stand kommt aus dem Export (src/data/baustand.js), ein Klick führt in die Etappe bzw. zur Wandauswahl.
 */
export default function BaustandPage({ onOpenPfad }) {
  const { modules, loading, error } = useModules()
  const liste = modules.filter((m) => m.baustand)
  const zahl = (st) => liste.filter((m) => m.baustand.stand === st).length

  if (loading) return <section className="page-shell"><div className="gd-no-media" role="status"><span>Baustand wird geladen …</span></div></section>
  if (error || !liste.length) return <section className="page-shell"><div className="gd-no-media" role="status"><span>Der Baustand lässt sich gerade nicht laden.</span></div></section>

  return (
    <section className="page-shell mn-page mx-page bs-page">
      <header className="mn-header" aria-labelledby="bs-heading">
        <h1 id="bs-heading" className="mn-h1 mx-h1">Baustand der Anleitung</h1>
        <p className="mn-subtitle">
          Welche Bauabschnitte sind fertig ausgearbeitet und wo fehlt noch etwas? Der Stand kommt aus dem Revit-Modell.
          „Anleitung fertig“ heißt: Arbeitsanweisung, Zeichnung, Animation und Bauteile sind da. Die Statik ist überall vorläufig und nicht geprüft.
        </p>
        <ul className="bs-summe">
          {STAENDE.map((st) => (
            <li key={st}><strong>{zahl(st)}</strong><span className={`bs-stand bs-stand--${st}`}>{STAND_TEXT[st]}</span></li>
          ))}
        </ul>
      </header>

      {GRUPPEN.map((g) => {
        const abschnitte = liste.filter((m) => m.phase === g.phase)
        if (!abschnitte.length) return null
        return (
          <section key={g.phase} className="bs-etappe" aria-labelledby={`bs-${g.phase}`}>
            <h2 id={`bs-${g.phase}`}>Etappe {g.nr}: {g.title}</h2>
            <ul className="bs-liste">
              {abschnitte.map((m) => {
                const b = m.baustand
                const zeile = (
                  <>
                    <span className="bs-nr">{m.bauabschnitt ? m.id.slice(2) : 'neu'}</span>
                    <span className="bs-text">
                      <strong>{m.titel}</strong>
                      {b.gruende.map((x) => (
                        <span key={x.text}>{b.stand === 'offen' ? 'Kommt' : 'Fehlt'}: {x.text}{x.paket ? ` (Paket ${x.paket})` : ''}</span>
                      ))}
                      {b.punkte.map((p) => <span key={p}>Offener Punkt: {p}</span>)}
                    </span>
                    <span className="bs-rechts">
                      <span className={`bs-stand bs-stand--${b.stand}`}>{STAND_TEXT[b.stand]}</span>
                      <small>{b.gesamt ? `${b.fertig} von ${b.gesamt} Schritten` : 'noch keine Schritte'}</small>
                    </span>
                  </>
                )
                return (
                  <li key={m.id}>
                    {b.stand === 'offen'
                      ? <div className="bs-zeile">{zeile}</div>
                      : <button type="button" className="bs-zeile" onClick={() => onOpenPfad(m)}>{zeile}</button>}
                  </li>
                )
              })}
            </ul>
          </section>
        )
      })}

      <section className="bs-etappe" aria-labelledby="bs-pakete">
        <h2 id="bs-pakete">In dieser Reihenfolge geht es weiter</h2>
        <ol className="bs-pakete">
          {PAKETE.map((p) => <li key={p.nr}><strong>Paket {p.nr}</strong> {p.titel}</li>)}
        </ol>
      </section>

      <section className="bs-etappe" aria-labelledby="bs-raus">
        <h2 id="bs-raus">Herausgenommen</h2>
        <ul className="bs-raus">
          {AUFGERAEUMT.map((a) => <li key={a.titel}><strong>{a.titel}</strong> {a.text}</li>)}
        </ul>
      </section>
    </section>
  )
}
