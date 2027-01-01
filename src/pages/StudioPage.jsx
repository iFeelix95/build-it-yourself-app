import { studioModule } from '../data/studio'

/** Gartenstudio (Entwurf): nicht verlinkt, nur über #studio. Zeigt die Bauabschnitte, die es schon gibt */
export default function StudioPage({ onOpenModule }) {
  return (
    <section className="page-shell mn-page mx-page bs-page">
      <header className="mn-header" aria-labelledby="gs-heading">
        <h1 id="gs-heading" className="mn-h1 mx-h1">Gartenstudio, 5,00 × 3,75 m</h1>
        <p className="mn-subtitle">
          Entwurf: Bisher gibt es die Fundamente und die Rückwand als Muster. Maße und Mengen kommen aus der Planung, noch nicht aus Revit.
          Die Statik ist vorläufig und nicht geprüft. Bitte noch nicht danach bauen.
        </p>
      </header>
      <ul className="bs-liste">
        {studioModule.map((m, i) => (
          <li key={m.id}>
            <button type="button" className="bs-zeile" onClick={() => onOpenModule(m)}>
              <span className="bs-nr">{i + 1}</span>
              <span className="bs-text"><strong>{m.title}</strong><span>{m.description}</span></span>
              <span className="bs-rechts"><small>{m.duration}</small></span>
            </button>
          </li>
        ))}
      </ul>
    </section>
  )
}
