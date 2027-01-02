import { useCallback, useEffect, useState } from 'react'
import GuidePage from './pages/GuidePage'
import ImportTestPage from './pages/ImportTestPage'
import BaustandPage from './pages/BaustandPage'
import MenuPage from './pages/MenuPage'
import ProduktPage from './pages/ProduktPage'
import StudioPage from './pages/StudioPage'
import StudioStrom from './pages/StudioStrom'
import { studioModule } from './data/studio'
import { findModule, useModules } from './data/useModules'
import { aktualisieren, useOffline } from './utils/offline'
import { asset } from './utils/asset'
import BiyZeichen from './components/BiyZeichen'

function MarkenLogo() {
  return (
    <div className="logo-wrap" aria-hidden="true">
      <BiyZeichen className="brand-zeichen" />
    </div>
  )
}

/** Adresse: leer = Produktauswahl, #haus = Übersicht Bungalow, #anleitung/ba02-w1 = Anleitung, #baustand = Stand aller Bauabschnitte, #studio = Übersicht Gartenstudio, #studio-strom = sein Elektroplan, #import-test = Prüfseite für Revit-Exporte (nicht verlinkt) */
function leseRoute(hash = window.location.hash.slice(1)) {
  const h = decodeURIComponent(hash)
  if (h === 'import-test') return { screen: 'import-test', id: null }
  if (h === 'baustand') return { screen: 'baustand', id: null }
  if (h === 'haus') return { screen: 'menu', id: null }
  if (h === 'studio') return { screen: 'studio', id: null }
  if (h === 'studio-strom') return { screen: 'studio-strom', id: null }
  const m = /^anleitung\/(.+)$/.exec(h)
  return m ? { screen: 'guide', id: m[1] } : { screen: 'projekte', id: null }
}

export default function App() {
  const [route, setRoute] = useState(() => leseRoute())
  // Gewähltes Modul. Steht es nur in der Adresse (neu geladen, Zurück-Taste), wird es unten im Export gesucht.
  const [gewaehlt, setGewaehlt] = useState(null)
  // Position in der Modulübersicht (Etappe → Bauabschnitt), bleibt beim Wechsel zur Anleitung erhalten
  const [menuPfad, setMenuPfad] = useState({ gruppe: null, modul: null })
  const { modules, loading } = useModules()
  const offline = useOffline()

  useEffect(() => {
    const on = () => setRoute(leseRoute())
    window.addEventListener('hashchange', on)
    window.addEventListener('popstate', on)
    return () => { window.removeEventListener('hashchange', on); window.removeEventListener('popstate', on) }
  }, [])

  // Neue Seite immer von oben zeigen (sonst bleibt die Scrollposition der Modulübersicht stehen
  // und die Navigationsleiste liegt über dem Kopf der Anleitung)
  useEffect(() => { window.scrollTo(0, 0) }, [route.screen, route.id])

  // Neue Version von selbst laden, solange niemand mitten in einer Anleitung oder Auswahl steckt (dort bleibt der Hinweis)
  const darfLaden = ['projekte', 'studio', 'baustand'].includes(route.screen) || (route.screen === 'menu' && !menuPfad.gruppe)
  useEffect(() => { if (offline.neu && darfLaden && offline.laden === null) aktualisieren() }, [offline.neu, offline.laden, darfLaden])

  const geheZu = useCallback((hash) => {
    if (window.location.hash.slice(1) === hash) return
    try {
      window.history.pushState(null, '', `${window.location.pathname}${window.location.search}${hash ? `#${hash}` : ''}`)
    } catch { /* eingebettete Vorschau: Adresse bleibt, die Seite wechselt trotzdem */ }
    setRoute(leseRoute(hash))
  }, [])

  const openModule = (module) => {
    setGewaehlt(module)
    geheZu(`anleitung/${module.id}`)
  }

  const demo = window.location.search.includes('demo=true')
  let modul = null
  if (route.screen === 'guide') {
    if (gewaehlt && gewaehlt.id === route.id) modul = gewaehlt
    else if (studioModule.some((m) => m.id === route.id)) modul = studioModule.find((m) => m.id === route.id)
    else {
      const treffer = findModule(modules, route.id)
      if (treffer && (demo || !treffer.module.locked)) modul = treffer.module
    }
  }
  const zurUebersicht = () => {
    if (studioModule.some((m) => m.id === modul?.id)) { geheZu('studio'); return }
    const treffer = modul && findModule(modules, modul.id)
    if (treffer) setMenuPfad(treffer.pfad)
    geheZu('haus')
  }
  // Der Baustand gilt nur für den Bungalow
  const imHaus = ['menu', 'baustand'].includes(route.screen) || (route.screen === 'guide' && !studioModule.some((m) => m.id === route.id))
  const oeffneHaus = (pfad = { gruppe: null, modul: null }) => { setMenuPfad(pfad); geheZu('haus') }
  const sucht = route.screen === 'guide' && !modul && loading

  return (
    <div className={`app-shell${modul ? ' app-shell--guide' : ''}`}>
      <div className="top-accent" />
      <div className="topbar-positioner">
        <nav className="topbar" aria-label="Hauptnavigation">
          <a className="brand-button" href={asset('/')} aria-label="Zur Startseite">
            <MarkenLogo />
            <span>Build it yourself</span>
          </a>
          <div className="nav-actions">
            <button className="text-btn" onClick={() => geheZu('')} aria-current={route.screen === 'projekte' ? 'page' : undefined}>Projekte</button>
            {imHaus && <button className="text-btn text-btn--baustand" onClick={() => geheZu('baustand')}>Baustand</button>}
            <button className="text-btn" onClick={() => geheZu(`anleitung/${gewaehlt.id}`)} disabled={!gewaehlt}>Anleitung</button>
          </div>
        </nav>
      </div>

      {offline.neu && (
        <div className="app-hinweis" role="status">
          <span>Es gibt eine neue Version der App.</span>
          <button type="button" onClick={aktualisieren}>Jetzt laden</button>
        </div>
      )}

      {!modul && <main>
      {sucht && <section className="page-shell"><div className="gd-no-media" role="status"><span>Anleitung wird geladen …</span></div></section>}
      {route.screen === 'import-test' && <ImportTestPage onOpenModule={openModule} />}
      {route.screen === 'studio' && <StudioPage onProjekte={() => geheZu('')} onOpenModule={openModule} onStrom={() => geheZu('studio-strom')} />}
      {route.screen === 'studio-strom' && <StudioStrom onProjekte={() => geheZu('')} onBack={() => geheZu('studio')} onSchritt={() => openModule(studioModule.find((m) => m.id === 'gs-ga'))} />}
      {route.screen === 'baustand' && <BaustandPage onOpenPfad={(m) => oeffneHaus({ gruppe: m.phase, modul: (m.wandAuswahl || []).length > 1 ? m.id : null })} />}
      {(route.screen === 'projekte' || (route.screen === 'guide' && !modul && !sucht)) && <ProduktPage onOpen={(ziel) => (ziel === 'haus' ? oeffneHaus() : geheZu(ziel))} onOpenModule={openModule} />}
      {route.screen === 'menu' && <MenuPage onProjekte={() => geheZu('')} onOpenModule={openModule} pfad={menuPfad} setPfad={setMenuPfad} onBaustand={() => geheZu('baustand')} />}
      </main>}
      {modul && <GuidePage key={modul.id} module={modul} onBack={zurUebersicht} />}
    </div>
  )
}
