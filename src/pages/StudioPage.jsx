import { studioModule } from '../data/studio'
import { standVon, useFortschritt, zaehle } from '../utils/fortschritt'
import '../studio.css'

/** Gartenstudio (Entwurf): nicht verlinkt, nur über #studio. Alle Bauabschnitte in Bau-Reihenfolge, der nächste ist hervorgehoben */
export default function StudioPage({ onOpenModule, onStrom }) {
  const { erledigt } = useFortschritt()
  const stand = studioModule.map((m) => { const alle = standVon(m.id)?.alle || []; return { alle: alle.length, n: zaehle(alle, erledigt) } })
  const dran = Math.max(0, stand.findIndex((s) => !s.alle || s.n < s.alle))
  return (
    <section className="sgu">
      <header>
        <h1>Gartenstudio, 5,00 × 3,75 m</h1>
        <p>Von den Fundamenten bis zur Fassade, in der Reihenfolge, in der ihr baut.</p>
      </header>
      <ol>
        {studioModule.map((m, i) => {
          const { alle, n } = stand[i], fertig = alle > 0 && n === alle
          return (
            <li key={m.id}>
              <button type="button" className={fertig ? 'ist-fertig' : i === dran ? 'ist-dran' : ''} onClick={() => onOpenModule(m)}>
                <span className="sg-nr">{fertig ? '✓' : i + 1}</span>
                <span className="sg-t"><b>{m.title}</b><small>{m.description}</small><small className="sgu-zeit">{fertig ? 'fertig' : n ? `${n} von ${alle} Schritten fertig` : m.duration}</small></span>
              </button>
            </li>
          )
        })}
      </ol>
      <button type="button" className="sgu-extra" onClick={onStrom}><b>Elektroplan</b><small>Dosen, Licht, Kabelwege, Stromkreise und Kosten auf einer Seite</small></button>
      <p className="sgu-entwurf"><strong>Entwurf:</strong> Maße und Mengen kommen aus der Planung, noch nicht aus Revit. Die Statik ist vorläufig und nicht geprüft. Bitte noch nicht danach bauen.</p>
    </section>
  )
}
