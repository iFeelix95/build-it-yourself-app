import { PRODUKTE } from '../data/produkte'
import { studioModule } from '../data/studio'
import { STAND_TEXT } from '../data/baustand'
import { findModule, useModules } from '../data/useModules'
import { standVon, useFortschritt, zaehle } from '../utils/fortschritt'
import HoverRevealCards from '../components/ui/HoverRevealCards'

/** Startseite der App: erst das Projekt wählen, dann weiter in dessen Übersicht. Zahlen kommen aus den Daten, nicht aus Texten */
export default function ProduktPage({ onOpen, onOpenModule }) {
  const { modules } = useModules()
  const { stand, zuletzt: imHaus, projekt, erledigt } = useFortschritt()
  const zuletzt = projekt || imHaus
  const studioWeiter = studioModule.find((m) => m.id === zuletzt)
  const hausWeiter = zuletzt && stand[zuletzt] ? findModule(modules, zuletzt)?.module : null
  const weiter = studioWeiter || (hausWeiter && !hausWeiter.locked ? hausWeiter : null)
  const ort = weiter && stand[zuletzt]
  const mitStand = modules.filter((m) => m.baustand)
  const fertig = mitStand.filter((m) => m.baustand.stand === 'fertig').length
  const gebaut = studioModule.filter((m) => { const alle = standVon(m.id)?.alle || []; return alle.length && zaehle(alle, erledigt) === alle.length }).length
  const zahlen = {
    studio: { badge: 'Entwurf', stand: 'teilweise', meta: gebaut ? `${gebaut} von ${studioModule.length} Abschnitten gebaut` : `${studioModule.length} Abschnitte` },
    haus: mitStand.length ? { badge: fertig === mitStand.length ? STAND_TEXT.fertig : `${fertig} von ${mitStand.length} fertig`, stand: fertig === mitStand.length ? 'fertig' : 'teilweise', meta: `${mitStand.length} Abschnitte` } : {},
  }
  return (
    <section className="page-shell mn-page mx-page">
      <header className="mn-header" aria-labelledby="pp-heading">
        <span className="lp-context-badge" role="note">Projekte</span>
        <h1 id="pp-heading" className="mn-h1">Was willst du bauen?</h1>
        <p className="mn-subtitle">Beide Projekte sind Holzrahmenbau zum Selbermachen: gleiche Bauweise, gleiche Anleitung Schritt für Schritt, mit Material und Preisen.</p>
        {weiter && (
          <button type="button" className="mx-weiter" onClick={() => onOpenModule(weiter)}>
            <span>
              <small>Weitermachen: {studioWeiter ? 'Gartenstudio' : 'Bungalow'}</small>
              <strong>{weiter.title}</strong>
              {ort?.titel && ort.bereich === 'schritte' && <span>Schritt {ort.no}: {ort.titel}</span>}
            </span>
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="M3 8h10M9 4l4 4-4 4" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></svg>
          </button>
        )}
      </header>
      <div className="mx-stage">
        <HoverRevealCards
          size="lg"
          className="hr-grid--zwei"
          label="Projekte"
          items={PRODUKTE.map((p) => ({
            id: p.ziel, subtitle: p.art, title: p.name, imageUrl: p.bild, imagePosition: p.bildPos, action: 'Ansehen',
            ...zahlen[p.id], meta: [p.groesse, zahlen[p.id].meta].filter(Boolean).join(' · '), hinweis: p.satz,
          }))}
          onSelect={(it) => onOpen(it.id)}
        />
        <p className="pp-fuss">Die Statik beider Projekte ist vorläufig und nicht geprüft. Bitte noch nicht danach bauen.</p>
      </div>
    </section>
  )
}
