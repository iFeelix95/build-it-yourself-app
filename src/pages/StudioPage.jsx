import { STUDIO_FAKTEN } from '../data/produkte'
import { studioModule } from '../data/studio'
import { standVon, useFortschritt, zaehle } from '../utils/fortschritt'
import { asset } from '../utils/asset'
import Breadcrumb from '../components/ui/Breadcrumb'
import HoverRevealCards from '../components/ui/HoverRevealCards'
import '../studio.css'

/** Übersicht Gartenstudio (#studio): gleicher Aufbau wie die Übersicht des Bungalows, aber ohne Etappen, weil es nur zehn Abschnitte sind */
export default function StudioPage({ onProjekte, onOpenModule, onStrom }) {
  const { erledigt } = useFortschritt()
  const karten = studioModule.map((m, i) => {
    const alle = standVon(m.id)?.alle || [], n = zaehle(alle, erledigt), fertig = alle.length > 0 && n === alle.length
    return {
      id: m.id, kicker: String(i + 1).padStart(2, '0'), title: m.title, hinweis: m.description, fertig,
      meta: n && !fertig ? `${n} von ${alle.length} Schritten erledigt` : m.duration, badge: fertig ? 'Gebaut' : null,
      imageUrl: asset(`/menu/studio/${m.id.slice(3)}.jpg`), imagePosition: '50% 0%', action: n && !fertig ? 'Weitermachen' : 'Starten',
    }
  })
  const gebaut = karten.filter((k) => k.fertig).length
  return (
    <section className="page-shell mn-page mx-page">
      <header className="mn-header" aria-labelledby="st-heading">
        <Breadcrumb items={[{ label: 'Projekte', onClick: onProjekte }, { label: 'Gartenstudio' }]} />
        <span className="lp-context-badge" role="note">Bauablauf</span>
        <h1 id="st-heading" className="mn-h1">Dein Gartenstudio in<br />zehn Abschnitten</h1>
        <p className="mn-subtitle">Von den Fundamenten bis zum Licht, in der Reihenfolge, in der ihr baut.</p>
        <dl className="pp-fakten">{STUDIO_FAKTEN.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
        <div className="mn-progress-row">
          <div className="mn-progress-bar" role="progressbar" aria-label="Gebaute Abschnitte" aria-valuenow={gebaut} aria-valuemin={0} aria-valuemax={karten.length}>
            <div className="mn-progress-fill" style={{ width: `${(gebaut / karten.length) * 100}%` }} />
          </div>
          <span className="mn-progress-label">{gebaut} von {karten.length} Abschnitten gebaut</span>
        </div>
        <button type="button" className="bs-link" onClick={onStrom}>Elektroplan ansehen: Dosen, Licht, Kabelwege und Kosten</button>
      </header>
      <div className="mx-stage">
        <HoverRevealCards className="hr-grid--flach" label="Abschnitte des Gartenstudios" items={karten} onSelect={(it) => onOpenModule(studioModule.find((m) => m.id === it.id))} />
        <p className="pp-fuss"><strong>Entwurf:</strong> Maße und Mengen kommen aus der Planung, noch nicht aus Revit. Die Statik ist vorläufig und nicht geprüft. Bitte noch nicht danach bauen.</p>
      </div>
    </section>
  )
}
