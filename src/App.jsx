import { useEffect, useState } from 'react'
import GuidePage from './pages/GuidePage'
import ImportTestPage from './pages/ImportTestPage'
import MenuPage from './pages/MenuPage'
import { asset } from './utils/asset'

function HouseLogo() {
  return (
    <div className="logo-wrap" aria-hidden="true">
      <svg viewBox="0 0 64 64" className="house-logo">
        <path d="M10 30 32 12l22 18v22a2 2 0 0 1-2 2H38V40H26v14H12a2 2 0 0 1-2-2Z" />
        <path d="M24 54V38h16v16" className="house-detail" />
      </svg>
    </div>
  )
}

export default function App() {
  const getInitialScreen = () =>
    window.location.hash === '#import-test' ? 'import-test' : 'menu'

  const [screen, setScreen] = useState(getInitialScreen)
  const [selectedModule, setSelectedModule] = useState(null)
  // Position in der Modulübersicht (Etappe → Bauabschnitt), bleibt beim Wechsel zur Anleitung erhalten
  const [menuPfad, setMenuPfad] = useState({ gruppe: null, modul: null })

  // Neue Seite immer von oben zeigen (sonst bleibt die Scrollposition der Modulübersicht stehen
  // und die Navigationsleiste liegt über dem Kopf der Anleitung)
  useEffect(() => { window.scrollTo(0, 0) }, [screen, selectedModule])

  const navigateTo = (nextScreen) => {
    setScreen(nextScreen)
    window.location.hash = nextScreen === 'import-test' ? 'import-test' : ''
  }

  const openModule = (module) => {
    setSelectedModule(module)
    navigateTo('guide')
  }

  return (
    <div className={`app-shell${screen === 'guide' && selectedModule ? ' app-shell--guide' : ''}`}>
      <div className="top-accent" />
      <div className="topbar-positioner">
        <nav className="topbar" aria-label="Hauptnavigation">
          <a className="brand-button" href={asset('/')} aria-label="Zur Startseite">
            <HouseLogo />
            <span>Build it yourself</span>
          </a>
          <div className="nav-actions">
            <button
              className="text-btn"
              onClick={() => { if (screen === 'menu') setMenuPfad({ gruppe: null, modul: null }); navigateTo('menu') }}
            >Module</button>
            <button className="text-btn" onClick={() => navigateTo('guide')} disabled={!selectedModule}>Anleitung</button>
            <button className="text-btn" onClick={() => navigateTo('import-test')}>Import Test</button>
          </div>
        </nav>
      </div>

      {screen === 'menu' && <MenuPage onOpenModule={openModule} pfad={menuPfad} setPfad={setMenuPfad} />}
      {screen === 'guide' && selectedModule && <GuidePage module={selectedModule} onBack={() => navigateTo('menu')} />}
      {screen === 'guide' && !selectedModule && <MenuPage onOpenModule={openModule} pfad={menuPfad} setPfad={setMenuPfad} />}
      {screen === 'import-test' && <ImportTestPage onOpenModule={openModule} />}
    </div>
  )
}
