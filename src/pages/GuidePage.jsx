import { useEffect, useMemo, useRef, useState } from 'react'
import StepAnimation from '../components/StepAnimation'
import StepPlan from '../components/StepPlan'
import StudioGuide from './StudioGuide'
import { useGuideModule } from '../data/biyExport'
import { partThumb } from '../anim/partThumb'
import { useDialog } from '../utils/useDialog'
import { merkeStand, schrittKey, setzeErledigt, standVon, useFortschritt } from '../utils/fortschritt'

// ── Data ─────────────────────────────────────────────────────────────────────

const serviceProviders = {
  Elektro: {
    name: 'VoltWerk Elektroservice',
    region: 'Einsatzgebiet: Hamburg Mitte und Nord',
    description:
      'Unterstützt bei Elektroinstallationen, Leitungsführung und dem fachgerechten Anschluss im Ausbau.',
    days: [
      { day: 'Di, 18.03.', slots: ['08:30 Uhr', '11:00 Uhr', '15:30 Uhr'] },
      { day: 'Do, 20.03.', slots: ['09:15 Uhr', '12:30 Uhr', '16:00 Uhr'] },
    ],
  },
  Heizung: {
    name: 'ThermoPlan Heiztechnik',
    region: 'Einsatzgebiet: Hamburg West und Pinneberg',
    description:
      'Begleitet bei Heizungsleitungen, Anschlusspunkten und technischen Abstimmungen im Ausbau.',
    days: [
      { day: 'Mi, 19.03.', slots: ['07:45 Uhr', '10:30 Uhr', '14:00 Uhr'] },
      { day: 'Fr, 21.03.', slots: ['08:15 Uhr', '11:45 Uhr', '15:15 Uhr'] },
    ],
  },
  Sanitär: {
    name: 'KlarRohr Sanitärpartner',
    region: 'Einsatzgebiet: Hamburg Süd und Harburg',
    description:
      'Unterstützt bei Sanitärleitungen, Wasseranschlüssen und der Koordination im Innenausbau.',
    days: [
      { day: 'Mo, 17.03.', slots: ['09:00 Uhr', '12:00 Uhr', '16:15 Uhr'] },
      { day: 'Do, 20.03.', slots: ['08:45 Uhr', '13:15 Uhr', '17:00 Uhr'] },
    ],
  },
}

const productModals = {
  nagelpistole: {
    name: 'Schnurloser Gastacker / Nagelpistole',
    description:
      'Geeignet für die schnelle Befestigung von OSB-Platten und Holzverbindungen im Montageablauf.',
    price: 'Preis auf Anfrage / tagesweise Miete möglich',
    vendor: 'Boels Mietservice',
    link: 'https://www.boels.com/de-de/mieten/schnurloser-gastacker/p/11289',
    rentalPrices: [
      { label: 'pro Tag', value: '46,41 EUR' },
      { label: 'Tagespreis ab 5 Miettagen', value: '37,13 EUR' },
    ],
  },
}

const PREIS_STUFEN = {
  passend: 'Marktpreis',
  vergleich: 'Nur vergleichbar',
  richtwert: 'Richtwert',
  angebot: 'Angebot nötig',
  miete: 'Miete, Angebot nötig',
  enthalten: 'Im Preis enthalten',
  vorhanden: 'Kein Kauf nötig',
  platzhalter: 'Platzhalter',
  offen: 'Preis offen',
}

const euroText = (v) => v.toFixed(2).replace('.', ',') + ' EUR'

/** Kauffenster-Daten zu einem Material mit Marktpreis (data/preise.js) */
function angebotProdukt(item) {
  const a = item.angebot
  if (!a || !a.url || a.preis == null || item.preisStufe === 'enthalten') return null
  const nurQuelle = ['richtwert', 'angebot', 'miete'].includes(a.stufe)
  const einheit = { stk: 'Stück', lfm: 'm', m2: 'm²' }[a.einheit]
  const inhalt = a.inhalt === 1 ? '' : ` für ${String(a.inhalt).replace('.', ',')} ${einheit}`
  return {
    name: item.name,
    description: a.produkt,
    link: a.url,
    linkText: nurQuelle ? 'Quelle ansehen' : 'Beim Anbieter ansehen',
    zeilen: [
      [nurQuelle ? 'Quelle' : 'Händler', a.haendler],
      [nurQuelle ? 'Richtwert' : 'Preis', euroText(a.preis) + (a.inhalt === 1 ? ` je ${einheit}` : inhalt)],
      ['Treffer', PREIS_STUFEN[a.stufe]],
      ['Preis gesehen', a.stand],
    ],
    warnung: a.keinErsatz ? 'Kein freigegebener Ersatz. Das verlinkte Produkt dient nur dem Preisvergleich. Verbaue das Bauteil aus der Materialliste, solange der Tragwerksplaner nichts anderes freigibt.' : null,
    hinweis: a.hinweis,
  }
}

const materialTooltipMeta = {
  A: { dimension: '80 mm x 160 mm' },
  B: { dimension: 'KVH Ständerprofil' },
  C: { dimension: 'KVH Rähm / Schwelle' },
  D: { dimension: 'OSB Platte, Wandformat' },
  E: { dimension: '35 mm x 40 mm' },
  F: { dimension: 'Metallverbinder' },
  G: { dimension: 'Dämmplatte, Gefachformat' },
}

// ── SVG Icons ─────────────────────────────────────────────────────────────────

function BackArrowIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true" focusable="false">
      <path d="M10 3L5 8l5 5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

function ArrowRightIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true" focusable="false">
      <path d="M3 8h10M9 4l4 4-4 4" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

function CheckCircleIcon({ size = 16 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 16 16" fill="none" aria-hidden="true" focusable="false">
      <circle cx="8" cy="8" r="7" stroke="currentColor" strokeWidth="1.5" />
      <path d="M5 8l2.2 2.2 4-4" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

function ClockIcon() {
  return (
    <svg width="13" height="13" viewBox="0 0 16 16" fill="none" aria-hidden="true" focusable="false">
      <circle cx="8" cy="8" r="7" stroke="currentColor" strokeWidth="1.6" />
      <path d="M8 4.5V8l2.5 2" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  )
}

function TipIcon() {
  return (
    <svg width="15" height="15" viewBox="0 0 16 16" fill="none" aria-hidden="true" focusable="false">
      <circle cx="8" cy="8" r="7" stroke="#C4832A" strokeWidth="1.5" />
      <path d="M8 5v4M8 11v.5" stroke="#C4832A" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  )
}

function MaterialIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden="true" focusable="false">
      <path d="M1 1h2l1.5 7h7l1.5-5H4" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="6.5" cy="13" r="1" fill="currentColor" />
      <circle cx="11.5" cy="13" r="1" fill="currentColor" />
    </svg>
  )
}

function CartIcon() {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
      <circle cx="9" cy="21" r="1" />
      <circle cx="20" cy="21" r="1" />
      <path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6" />
    </svg>
  )
}

// Seitenleiste (Linien-Icons im Stil der Werkzeug-Icons)
function ToolsNavIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
      <path d="M7 10h3V7L6.5 3.5a6 6 0 0 1 8 8l6 6a2 2 0 0 1-3 3l-6-6a6 6 0 0 1-8-8L7 10" />
    </svg>
  )
}

function BoxNavIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
      <path d="M12 3l8 4.5v9L12 21l-8-4.5v-9L12 3" />
      <path d="M12 12l8-4.5M12 12v9M12 12L4 7.5" />
    </svg>
  )
}

function StepsNavIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
      <path d="M11 6h9M11 12h9M12 18h8" />
      <path d="M4 16a2 2 0 1 1 4 0c0 .6-.3 1-.7 1.4L4 20h4" />
      <path d="M6 10V4L4 6" />
    </svg>
  )
}

// ── Service Calendar ──────────────────────────────────────────────────────────

const DAY_LETTERS = ['S', 'M', 'D', 'M', 'D', 'F', 'S']

function parseServiceDay(str) {
  const match = str.match(/(\d+)\.(\d+)\./)
  return match ? parseInt(match[1]) : null
}

function ServiceCalendar({ provider, activeTrade, selectedSlots, onSelectSlot }) {
  const [selectedDayNum, setSelectedDayNum] = useState(null)

  const YEAR = 2025, MONTH = 2 // März 2025
  const daysInMonth = new Date(YEAR, MONTH + 1, 0).getDate()

  const availableMap = {}
  provider.days.forEach((entry) => {
    const d = parseServiceDay(entry.day)
    if (d) availableMap[d] = entry
  })

  const days = Array.from({ length: daysInMonth }, (_, i) => {
    const dayNum = i + 1
    const date = new Date(YEAR, MONTH, dayNum)
    return { dayNum, letter: DAY_LETTERS[date.getDay()], available: !!availableMap[dayNum], entry: availableMap[dayNum] || null }
  })

  const selectedEntry = selectedDayNum ? availableMap[selectedDayNum] : null

  return (
    <div className="sc-root">
      <div className="sc-month-row">
        <span className="sc-month-name">März (Beispiel)</span>
        <span className="sc-available-hint">{Object.keys(availableMap).length} Termine verfügbar</span>
      </div>

      <div className="sc-days-track">
        {days.map((day) => (
          <div key={day.dayNum} className="sc-day-col">
            <span className="sc-day-letter">{day.letter}</span>
            <button
              type="button"
              className={`sc-day-btn${day.available ? ' sc-day-btn--available' : ''}${selectedDayNum === day.dayNum ? ' sc-day-btn--selected' : ''}`}
              onClick={() => day.available && setSelectedDayNum(day.dayNum === selectedDayNum ? null : day.dayNum)}
              disabled={!day.available}
              aria-label={`${day.dayNum}. März${day.available ? ', verfügbar' : ''}`}
              aria-pressed={selectedDayNum === day.dayNum}
            >
              {day.dayNum}
            </button>
          </div>
        ))}
      </div>

      {selectedEntry ? (
        <div className="sc-slots">
          <span className="sc-slots-label">{selectedEntry.day}</span>
          <div className="sc-slot-row">
            {selectedEntry.slots.map((slot) => {
              const slotId = `${selectedEntry.day} ${slot}`
              const isActive = selectedSlots[activeTrade] === slotId
              return (
                <button
                  key={slot}
                  type="button"
                  className={`sc-slot-btn${isActive ? ' sc-slot-btn--active' : ''}`}
                  onClick={() => onSelectSlot(activeTrade, slotId)}
                  aria-pressed={isActive}
                >
                  {slot}
                </button>
              )
            })}
          </div>
        </div>
      ) : (
        <p className="sc-hint">Wähle einen markierten Tag aus</p>
      )}
    </div>
  )
}

// ── Service Card ──────────────────────────────────────────────────────────────

function StepServiceCard({ onOpen }) {
  return (
    <div className="service-card">
      <div className="service-card-copy">
        <span className="service-card-kicker">Service-Option</span>
        <h4>Unterstützung bei Elektro, Heizung oder Sanitär</h4>
        <p>
          Wenn du dir Installationen im Ausbau nicht selbst zutraust, kannst du für
          diese Gewerke bei Bedarf Fachfirmen einbinden.
        </p>
      </div>
      <button type="button" className="text-btn service-card-btn" onClick={onOpen}>
        Handwerker gefällig?
      </button>
    </div>
  )
}

// ── Service Modal ─────────────────────────────────────────────────────────────

function ServiceModal({ activeTrade, selectedSlots, onSelectTrade, onSelectSlot, onClose }) {
  const provider = serviceProviders[activeTrade]
  const dialogRef = useDialog(true, onClose)

  return (
    <div className="video-modal-overlay" onClick={onClose} role="presentation">
      <div
        ref={dialogRef}
        tabIndex={-1}
        className="video-modal-card service-modal-card"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label="Handwerker-Service"
      >
        <button type="button" className="video-modal-close" onClick={onClose} aria-label="Servicefenster schließen">
          {'\u00d7'}
        </button>

        <div className="service-modal-head">
          <div>
            <span className="service-card-kicker">Fiktive Partnerbetriebe</span>
            <h3>Passende Unterstützung für den Ausbau</h3>
            <p className="section-copy">
              Wähle das Gewerk, für das du Unterstützung brauchst.
            </p>
          </div>
          <div className="service-chip-row">
            {Object.keys(serviceProviders).map((trade) => (
              <button
                key={trade}
                type="button"
                className={`service-chip${trade === activeTrade ? ' service-chip--active' : ''}`}
                onClick={() => onSelectTrade(trade)}
              >
                {trade}
              </button>
            ))}
          </div>
        </div>

        <div className="service-provider-card">
          <h4>{provider.name}</h4>
          <p className="service-provider-region">{provider.region}</p>
          <p className="section-copy">{provider.description}</p>
        </div>

        <ServiceCalendar
          provider={provider}
          activeTrade={activeTrade}
          selectedSlots={selectedSlots}
          onSelectSlot={onSelectSlot}
        />

        <div className="service-modal-actions">
          <button type="button" className="primary-btn" disabled>Termin anfragen</button>
          <p className="service-demo-note">Prototyp: Betriebe und Termine sind Beispiele, anfragen geht noch nicht.</p>
        </div>
      </div>
    </div>
  )
}

// ── Product Modal ─────────────────────────────────────────────────────────────

function ProductModal({ product, onClose }) {
  const dialogRef = useDialog(true, onClose)
  return (
    <div className="video-modal-overlay" onClick={onClose} role="presentation">
      <div
        ref={dialogRef}
        tabIndex={-1}
        className="product-modal-new"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label={product.name}
      >
        <div className="product-hero-section">
          <button type="button" className="product-modal-close-new" onClick={onClose} aria-label="Produktfenster schließen">
            ×
          </button>
          <h3 className="product-title-new">{product.name}</h3>
          <p className="product-benefit-subtitle">{product.description}</p>
        </div>

        <div className="product-body-section">
          <div className="vendor-info-box">
            {(product.zeilen || [
              ['Beispielanbieter', product.vendor],
              ...(product.rentalPrices ? product.rentalPrices.map((p) => [p.label, p.value]) : [['Preis', product.price]]),
            ]).map(([label, value]) => (
              <div key={label} className="vendor-detail-row">
                <span className="vendor-label-new">{label}</span>
                <span className="vendor-value-new">{value}</span>
              </div>
            ))}
          </div>

          {product.warnung && <p className="product-warnung" role="note">{product.warnung}</p>}
          {product.hinweis && <p className="product-hinweis">{product.hinweis}</p>}

          <div className="product-actions-new">
            <a href={product.link} target="_blank" rel="noopener noreferrer" className="btn-rent-now">
              {product.linkText || 'Beim Anbieter ansehen'} <ArrowRightIcon />
            </a>
          </div>

          <p className="affiliate-note">Richtpreise zur Orientierung. Es gilt der Preis auf der Seite des Anbieters.</p>
        </div>
      </div>
    </div>
  )
}

// ── Pinch-Zoom Image ──────────────────────────────────────────────────────────

function PinchZoomImage({ src, alt }) {
  const wrapRef = useRef(null)
  const imgRef = useRef(null)

  useEffect(() => {
    const wrap = wrapRef.current
    const img = imgRef.current
    if (!wrap || !img) return

    let scale = 1, tx = 0, ty = 0
    let lastTap = 0
    let pinchStartDist = 0, pinchStartScale = 1
    let dragging = false
    let dragStartX = 0, dragStartY = 0, dragTxStart = 0, dragTyStart = 0

    function apply() {
      img.style.transform = `translate(${tx}px, ${ty}px) scale(${scale})`
    }

    function clamp() {
      const maxTx = Math.max(0, (scale - 1) * wrap.clientWidth / 2)
      const maxTy = Math.max(0, (scale - 1) * wrap.clientHeight / 2)
      tx = Math.max(-maxTx, Math.min(maxTx, tx))
      ty = Math.max(-maxTy, Math.min(maxTy, ty))
    }

    function reset() { scale = 1; tx = 0; ty = 0; apply() }

    function touchDist(t) {
      const dx = t[0].clientX - t[1].clientX, dy = t[0].clientY - t[1].clientY
      return Math.sqrt(dx * dx + dy * dy)
    }

    function onTouchStart(e) {
      if (e.touches.length === 2) {
        e.preventDefault()
        pinchStartDist = touchDist(e.touches)
        pinchStartScale = scale
        dragging = false
      } else if (e.touches.length === 1) {
        const now = Date.now()
        if (now - lastTap < 300) { reset(); lastTap = 0; return }
        lastTap = now
        if (scale > 1) {
          dragging = true
          dragStartX = e.touches[0].clientX; dragStartY = e.touches[0].clientY
          dragTxStart = tx; dragTyStart = ty
        }
      }
    }

    function onTouchMove(e) {
      if (e.touches.length === 2) {
        e.preventDefault()
        scale = Math.max(1, Math.min(5, pinchStartScale * (touchDist(e.touches) / pinchStartDist)))
        clamp(); apply()
      } else if (e.touches.length === 1 && dragging) {
        e.preventDefault()
        tx = dragTxStart + (e.touches[0].clientX - dragStartX)
        ty = dragTyStart + (e.touches[0].clientY - dragStartY)
        clamp(); apply()
      }
    }

    function onTouchEnd(e) {
      if (e.touches.length === 0) dragging = false
      if (scale < 1) reset()
    }

    function onWheel(e) {
      e.preventDefault()
      scale = Math.max(1, Math.min(5, scale * (e.deltaY < 0 ? 1.1 : 1 / 1.1)))
      if (scale === 1) { tx = 0; ty = 0 }
      clamp(); apply()
    }

    wrap.addEventListener('touchstart', onTouchStart, { passive: false })
    wrap.addEventListener('touchmove', onTouchMove, { passive: false })
    wrap.addEventListener('touchend', onTouchEnd)
    wrap.addEventListener('wheel', onWheel, { passive: false })
    wrap.addEventListener('dblclick', reset)

    return () => {
      wrap.removeEventListener('touchstart', onTouchStart)
      wrap.removeEventListener('touchmove', onTouchMove)
      wrap.removeEventListener('touchend', onTouchEnd)
      wrap.removeEventListener('wheel', onWheel)
      wrap.removeEventListener('dblclick', reset)
    }
  }, [src])

  useEffect(() => {
    if (imgRef.current) imgRef.current.style.transform = 'translate(0px, 0px) scale(1)'
  }, [src])

  return (
    <div ref={wrapRef} className="pz-wrap">
      <img ref={imgRef} src={src} alt={alt} className="pz-img" draggable={false} />
      <span className="pz-hint">Pinch oder Scroll zum Zoomen · Doppeltippen zum Zurücksetzen</span>
    </div>
  )
}

// ── Main Component ────────────────────────────────────────────────────────────

/** Abschnitt nur aus Schritten, in denen nichts verlegt wird (Innenwand ohne Leitungen) */
const ohneMaterial = (module) => module.steps.length > 0 && module.steps.every((s) => s.vorlage === 'wand.ohne_leitungen')

/**
 * Lädt die Daten des Moduls (Revit-Export) und zeigt dann die Anleitung.
 * Module ohne Export (Platzhalter) werden direkt angezeigt.
 */
export default function GuidePage({ module: meta, onBack, onScroll }) {
  const { module, status, error } = useGuideModule(meta)

  if (status === 'loading') {
    return (
      <section className="page-shell">
        <div className="gd-no-media" role="status"><span>Anleitung wird geladen …</span></div>
      </section>
    )
  }
  if (status === 'error') {
    return (
      <section className="page-shell">
        <button className="back-btn" onClick={onBack}>
          <BackArrowIcon /> Zurück zur Übersicht
        </button>
        <div className="gd-no-media" role="alert">
          <span>Die Bauteildaten für {meta.shortTitle || meta.title} konnten nicht geladen werden: {error}</span>
        </div>
      </section>
    )
  }
  // Gartenstudio: eigene Schrittseite im neuen Aufbau, das Haus bleibt bei GuideView
  if (module.projekt?.quelle === 'planung') return <StudioView module={module} onBack={onBack} />
  return <GuideView module={module} onBack={onBack} onScroll={onScroll} />
}

function StudioView({ module, onBack }) {
  const mitBildern = useMemo(() => ({ ...module, materials: module.materials.map((m) => (m.sample ? { ...m, icon: partThumb(m.sample) || m.icon } : m)) }), [module])
  return <StudioGuide module={mitBildern} onBack={onBack} />
}

function GuideView({ module: rawModule, onBack, onScroll }) {
  // Materialbilder aus der Revit-Geometrie (Beispielbauteil je Buchstabe), sonst das hinterlegte Bild
  const module = useMemo(() => ({
    ...rawModule,
    materials: rawModule.materials.map((m) => (m.sample ? { ...m, icon: partThumb(m.sample) || m.icon } : m)),
  }), [rawModule])
  const [isServiceModalOpen, setIsServiceModalOpen] = useState(false)
  const [activeTrade, setActiveTrade] = useState('Elektro')
  const [selectedServiceSlots, setSelectedServiceSlots] = useState({
    Elektro: '', Heizung: '', Sanitär: '',
  })
  const [activeProduct, setActiveProduct] = useState(null)
  // Seitenleiste: Werkzeuge, Materialien, Arbeitsschritte – frei wechselbar (Felix 17.12.)
  // Beim erneuten Öffnen geht es dort weiter, wo man aufgehört hat (src/utils/fortschritt.js)
  const schrittKeys = useMemo(() => (rawModule.steps || []).map((st) => schrittKey(rawModule, st)), [rawModule])
  const [gemerkt] = useState(() => standVon(rawModule.id))
  const [view, setView] = useState(['werkzeuge', 'materialien', 'schritte'].includes(gemerkt?.bereich) ? gemerkt.bereich : 'materialien')
  const [currentStepIndex, setCurrentStepIndex] = useState(() => Math.max(schrittKeys.indexOf(gemerkt?.schritt), 0))
  const { erledigt } = useFortschritt()
  const completedSteps = useMemo(() => new Set(schrittKeys.flatMap((k, i) => (erledigt[k] ? [i] : []))), [schrittKeys, erledigt])
  // Reiter je Schritt: „Maße“ ist vorausgewählt (Felix 16.12.), die 3D-Animation startet nur auf Wunsch
  const [activeVisualTab, setActiveVisualTab] = useState('mass')

  const actualSteps = module.steps
  const currentStep = view === 'schritte' ? actualSteps[currentStepIndex] || null : null
  useEffect(() => { setActiveVisualTab('mass') }, [currentStepIndex])
  useEffect(() => { window.scrollTo(0, 0) }, [currentStepIndex, view])
  // Aktuellen Schritt in der Seitenleiste sichtbar halten (bei „Alle Wände am Stück“ ist die Liste lang)
  const sideRef = useRef(null)
  useEffect(() => {
    const el = sideRef.current?.querySelector('.gd-side-step.is-current')
    if (el && sideRef.current.scrollHeight > sideRef.current.clientHeight) el.scrollIntoView({ block: 'nearest' })
  }, [currentStepIndex, view])
  // Gemeinsamen Wandvorsatz („W1 · “) in der Schrittliste weglassen, die Wand steht schon im Kopf
  const sideTitle = useMemo(() => {
    const pre = (t) => (/^(W\d+\s*·\s*)/.exec(t || '') || [])[1]
    const first = pre(actualSteps[0]?.title)
    const same = first && actualSteps.every((st) => pre(st.title) === first)
    return (t) => (same ? t.slice(first.length) : t)
  }, [actualSteps])
  const hasTab = { mass: !!(currentStep?.plan || currentStep?.image), anim: !!currentStep?.animation, photo: !!currentStep?.image }
  const visualTab = hasTab[activeVisualTab] ? activeVisualTab : (['mass', 'anim', 'photo'].find((k) => hasTab[k]) || 'photo')
  const totalSteps = actualSteps.length
  // Kopfzeile kurz halten, damit die Wand auch auf dem Handy lesbar bleibt: „W1“ + „Rohbau: alle Wände …“
  const kopf = useMemo(() => {
    if (module.kurz) return { kurz: module.kurz, titel: module.title }
    const [, nr, rest] = /^Bauabschnitt (\d+) – (.*)$/.exec(module.title) || []
    if (!nr) return { kurz: module.id.toUpperCase(), titel: module.title }
    const [titel, teil] = rest.split(' · ')
    if (!teil) return { kurz: `Abschnitt ${nr}`, titel }
    return /^W\d+$/.test(teil) ? { kurz: teil, titel } : { kurz: `Abschnitt ${nr}`, titel: teil }
  }, [module.id, module.title, module.kurz])
  const isLastStep = currentStepIndex === totalSteps - 1

  const totalCost = useMemo(() => {
    if (module.beispiel) return 'folgt (Beispiel)'
    if (!module.materials.length) return ohneMaterial(module) ? 'keins nötig' : 'noch offen'
    const sum = module.materials.reduce((acc, item) => acc + (item.totalValue || 0), 0)
    return sum.toFixed(2).replace('.', ',') + ' EUR'
  }, [module.materials, module.beispiel])

  // Wie belastbar ist die Summe? Anteil der Positionen, die noch Platzhalter oder nur vergleichbar sind
  const preisHinweis = useMemo(() => {
    const summe = (stufe) => module.materials.reduce((n, m) => (m.preisStufe === stufe ? n + m.totalValue : n), 0)
    const ohne = module.materials.filter((m) => m.preisStufe === 'offen' || m.price === 'auf Anfrage').length
    if (!module.materials.length) return null
    const richtwerte = summe('richtwert') + summe('angebot') + summe('miete')
    const teile = [
      summe('vergleich') > 0 && `${euroText(summe('vergleich'))} mit nur vergleichbaren Produkten`,
      richtwerte > 0 && `${euroText(richtwerte)} Richtwerte`,
      summe('platzhalter') > 0 && `${euroText(summe('platzhalter'))} Platzhalter`,
    ].filter(Boolean)
    return [teile.length && `Davon ${teile.join(', ')}.`, ohne > 0 && `${ohne} ${ohne === 1 ? 'Position' : 'Positionen'} ohne Preis.`, 'Brutto, ohne Fracht und Verschnitt.'].filter(Boolean).join(' ')
  }, [module.materials])

  // Gesamtdauer aus den Schrittzeiten („20 min bei 2 Personen“), sonst die Angabe des Moduls
  const totalDuration = useMemo(() => {
    let min = 0
    let offen = false
    actualSteps.forEach((st) => {
      const m = /(\d+)\s*min/.exec(st.time || '')
      if (m) min += Number(m[1])
      else offen = true
    })
    if (!min) return module.duration
    const txt = min >= 90 ? `${(min / 60).toLocaleString('de-DE', { maximumFractionDigits: 1 })} h` : `${min} min`
    return `ca. ${txt}${offen ? ' +' : ''}`
  }, [actualSteps, module.duration])

  // In welchen Schritten wird ein Werkzeug / Material gebraucht (Querverweise in den Übersichten)
  const stepsByTool = useMemo(() => {
    const map = {}
    actualSteps.forEach((st, i) => (st.tools || []).forEach((t) => { (map[t.id] ||= []).push(i) }))
    return map
  }, [actualSteps])
  const stepsByMaterial = useMemo(() => {
    const map = {}
    actualSteps.forEach((st, i) => (st.materials || []).forEach((k) => { (map[k] ||= []).push(i) }))
    return map
  }, [actualSteps])

  const progressWidth = view === 'schritte'
    ? ((currentStepIndex + 1) / Math.max(totalSteps, 1)) * 100
    : (completedSteps.size / Math.max(totalSteps, 1)) * 100

  function openStep(i) {
    setCurrentStepIndex(i)
    setView('schritte')
  }

  // Letzte Stelle merken; Dateien aus der Prüfseite (inline) sind nach dem Neuladen nicht mehr da
  useEffect(() => {
    if (module.placeholder || module.export?.inline || !actualSteps[currentStepIndex]) return
    merkeStand(module.id, {
      bereich: view,
      schritt: schrittKeys[currentStepIndex],
      alle: schrittKeys,
      titel: actualSteps[currentStepIndex].title,
      no: actualSteps[currentStepIndex].no,
      modulTitel: module.title,
    }, !!module.vorsatz)
  }, [module, view, currentStepIndex, actualSteps, schrittKeys])

  const istErledigt = completedSteps.has(currentStepIndex)

  function handleMarkComplete() {
    // zweites Tippen nimmt den Haken zurück
    if (istErledigt) { setzeErledigt(schrittKeys[currentStepIndex], false); return }
    setzeErledigt(schrittKeys[currentStepIndex], true)
    if (!isLastStep) {
      setCurrentStepIndex((prev) => prev + 1)
    } else {
      onBack()
    }
  }

  // ── Placeholder ──
  if (module.placeholder) {
    return (
      <section className="page-shell">
        <button className="back-btn" onClick={onBack}>
          <BackArrowIcon /> Zurück zur Übersicht
        </button>
        <div className="placeholder-page">
          <h2>{module.title}</h2>
          <p>{module.description}</p>
          <p>Dieser Abschnitt ist noch in Arbeit. Die Anleitung dazu folgt.</p>
        </div>
      </section>
    )
  }

  const showServiceCard =
    currentStep && (currentStep.vorlage
      // Handwerker-Angebot dort, wo die Installationen anfallen (Vorlage aus dem Export)
      ? ['wand.daemmung', 'wand.installationsebene', 'wand.leitungen'].includes(currentStep.vorlage) &&
        !(currentStep.vorlage === 'wand.daemmung' && module.steps.some((st) => st.vorlage === 'wand.installationsebene'))
      : module.id === 'w4' && String(currentStep.no).replace(/^0+/, '') === '5')

  const meldungen = (module.meldungen || []).filter((m) => m.stufe !== 'info')
  // „Statik offen“: der Export meldet unbemessene Bauteile, oder alles ist nur vorläufig bemessen
  // (Hinweis statik_vorlaeufig aus BIY Check, Regeln R1–R8 vom 18.12.2026, vom Tragwerksplaner nicht geprüft)
  const unbemessen = meldungen.some((m) => /nicht bemessen/i.test(m.text || ''))
  const statikVorlaeufig = (module.meldungen || []).some((m) => m.regel === 'statik_vorlaeufig')
  const statikOffen = unbemessen || statikVorlaeufig
  const statikLabel = unbemessen ? 'Statik offen' : 'Statik vorläufig'

  return (
    <div className="gd-container">

      {/* ── Sticky Progress Header ─────────────────────── */}
      <header className="gd-header" aria-label={`Anleitung: ${module.title}`}>
        <div className="gd-header-row">
          <button className="gd-back-btn" onClick={onBack} aria-label="Zurück zur Übersicht">
            <BackArrowIcon /> Übersicht
          </button>

          <div className="gd-header-center">
            <span className="gd-module-badge">{kopf.kurz}</span>
            <h1 className="gd-module-title">{kopf.titel}</h1>
          </div>

          {/* Kein „geprüft“-Siegel, solange keine Prüfung belegt ist; nur Hinweis, wenn der Export unbemessene Bauteile meldet */}
          {statikOffen && (
            <span className="gd-prof-badge gd-prof-badge--offen" aria-label="Statik noch nicht vom Tragwerksplaner geprüft">
              {statikLabel}
            </span>
          )}
        </div>

        <div className="gd-header-progress">
          <div
            className="gd-prog-track"
            role="progressbar"
            aria-valuenow={Math.round(progressWidth)}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label={
              view === 'schritte'
                ? `Schritt ${currentStepIndex + 1} von ${totalSteps}`
                : `${completedSteps.size} von ${totalSteps} Schritten erledigt`
            }
          >
            <div className="gd-prog-fill" style={{ width: `${progressWidth}%` }} />
          </div>
          <span className="gd-prog-label">
            {view === 'schritte'
              ? `Schritt ${currentStepIndex + 1} / ${totalSteps}`
              : `${completedSteps.size} / ${totalSteps} erledigt`}
          </span>
        </div>
      </header>

      <div className={`gd-body gd-body--${view}`}>
        {/* ── Seitenleiste: Werkzeuge / Materialien / Arbeitsschritte ── */}
        <nav className="gd-side" aria-label="Bereiche der Anleitung" ref={sideRef}>
          <div className="gd-side-nav" role="tablist" aria-orientation="vertical">
            {[
              { id: 'werkzeuge', label: 'Werkzeuge', Icon: ToolsNavIcon, count: module.tools.length },
              { id: 'materialien', label: 'Materialien', Icon: BoxNavIcon, count: module.materials.length },
              { id: 'schritte', label: 'Arbeitsschritte', Icon: StepsNavIcon, count: totalSteps },
            ].map(({ id, label, Icon, count }) => (
              <button
                key={id}
                type="button"
                role="tab"
                aria-selected={view === id}
                aria-label={`${label}, ${count}`}
                className={`gd-side-item${view === id ? ' is-active' : ''}`}
                onClick={() => setView(id)}
              >
                <span className="gd-side-icon"><Icon /></span>
                <span className="gd-side-label">{label}</span>
                <span className="gd-side-count">{count}</span>
              </button>
            ))}
          </div>

          {totalSteps > 0 && (
            <ol className="gd-side-steps" aria-label="Arbeitsschritte">
              {actualSteps.map((st, i) => {
                const done = completedSteps.has(i)
                const current = view === 'schritte' && i === currentStepIndex
                return (
                  <li key={st.id || i}>
                    <button
                      type="button"
                      className={`gd-side-step${current ? ' is-current' : ''}${done ? ' is-done' : ''}${st.fehlt ? ' is-offen' : ''}`}
                      onClick={() => openStep(i)}
                      aria-current={current ? 'step' : undefined}
                      title={st.title}
                    >
                      <span className="gd-side-step-no">{done ? <CheckCircleIcon size={14} /> : st.no}</span>
                      <span className="gd-side-step-text">
                        <span className="gd-side-step-focus">{st.fehlt ? (st.stand === 'offen' ? 'Folgt' : 'In Arbeit') : st.focus}</span>
                        <span className="gd-side-step-title">{sideTitle(st.title)}</span>
                      </span>
                    </button>
                  </li>
                )
              })}
            </ol>
          )}

          <div className="gd-side-foot">
            <div><span>Material</span><strong>{totalCost}</strong></div>
            <div><span>Dauer</span><strong>{totalDuration}</strong></div>
          </div>
        </nav>

        <main className={`gd-main gd-main--${view}`}>

      {/* ── Werkzeuge ─────────────────────────────────── */}
      {view === 'werkzeuge' && (
        <div className="gd-view">
          <div className="gd-view-head">
            <div>
              <span className="gd-view-kicker">Vor dem Start</span>
              <h2>Werkzeuge</h2>
              <p>{module.tools.length} Werkzeuge für diesen Abschnitt. Die Schrittnummern zeigen, wann du sie brauchst.</p>
            </div>
            <button type="button" className="gd-view-cta" onClick={() => setView('materialien')}>
              Weiter zu den Materialien <ArrowRightIcon />
            </button>
          </div>

          <div className="gd-tool-grid">
            {module.tools.map((tool) => {
              const inSteps = stepsByTool[tool.id] || []
              return (
                <article key={tool.id || tool.name} className="gd-tool-card">
                  <div className={`gd-tool-card-icon${/\.svg$/.test(tool.icon) ? ' is-svg' : ''}`}>
                    <img src={tool.icon} alt="" aria-hidden="true" />
                  </div>
                  <div className="gd-tool-card-body">
                    <h3>{tool.name}</h3>
                    {tool.zweck && <p>{tool.zweck}</p>}
                    {inSteps.length > 0 && (
                      <div className="gd-step-refs" aria-label="Gebraucht in Schritt">
                        {inSteps.map((i) => (
                          <button key={i} type="button" onClick={() => openStep(i)} title={actualSteps[i].title}>
                            {actualSteps[i].no}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                  {tool.name === 'Nagelpistole' && (
                    <button
                      type="button"
                      className="gd-row-cart"
                      aria-label="Nagelpistole mieten"
                      onClick={() => setActiveProduct(productModals.nagelpistole)}
                    >
                      <CartIcon />
                    </button>
                  )}
                </article>
              )
            })}
          </div>
        </div>
      )}

      {/* ── Materialien ───────────────────────────────── */}
      {view === 'materialien' && (
        <div className="gd-view">
          <div className="gd-view-head">
            <div>
              <span className="gd-view-kicker">Vor dem Start</span>
              <h2>Materialien</h2>
              <p>Prüfe deine Einkaufsliste, bevor du mit dem Bau beginnst. Buchstaben wie auf den Bauteilen im Plan.</p>
            </div>
            <button type="button" className="gd-view-cta" onClick={() => openStep(Math.min(currentStepIndex, Math.max(totalSteps - 1, 0)))}>
              {completedSteps.size ? 'Weiterbauen' : 'Bau starten'} <ArrowRightIcon />
            </button>
          </div>

          <div className="gd-stat-row">
            <div className="gd-stat"><span>Positionen</span><strong>{module.materials.length}</strong></div>
            <div className="gd-stat"><span>Teile gesamt</span><strong>{module.materials.reduce((a, m) => a + (Number(m.qty) || 0), 0)}</strong></div>
            <div className="gd-stat"><span>Materialkosten</span><strong>{totalCost}</strong></div>
            <div className="gd-stat"><span>Arbeitszeit</span><strong>{totalDuration}</strong></div>
          </div>

          {/* Meldungen aus dem Revit-Export (BIY Check): eingeklappt */}
          {meldungen.length > 0 && (
            <details className="gd-export-warn">
              <summary>
                {meldungen.length} {meldungen.length === 1 ? 'Hinweis' : 'Hinweise'} zu den Bauteildaten
                {statikOffen ? ' (Statik noch offen)' : ''}
              </summary>
              <ul>
                {meldungen.map((m, i) => (
                  <li key={i}>{m.bauteil ? `${m.bauteil}: ` : ''}{m.text}</li>
                ))}
              </ul>
            </details>
          )}

          <div className="gd-mat-table" role="table" aria-label="Materialliste">
            <div className="gd-mat-row gd-mat-row--head" role="row">
              <span role="columnheader">Bauteil</span>
              <span role="columnheader">Schritt</span>
              <span role="columnheader" className="num">Menge</span>
              <span role="columnheader" className="num">Preis</span>
              <span role="columnheader" className="num">Gesamt</span>
              <span aria-hidden="true" />
            </div>
            {module.materials.map((item) => {
              const inSteps = stepsByMaterial[item.key] || []
              const shop = angebotProdukt(item)
              return (
                <div key={item.key} className="gd-mat-row" role="row">
                  <div className="gd-mat-part" role="cell">
                    <div className="gd-mat-thumb">
                      <img src={item.icon} alt="" aria-hidden="true" />
                      <span className="gd-mat-letter">{item.key}</span>
                    </div>
                    <div className="gd-mat-text">
                      <strong>{item.name}</strong>
                      {item.dimension && <span>{item.dimension}</span>}
                      {item.detail && item.detail !== item.dimension && (
                        <small title={item.detail}>{item.detail}</small>
                      )}
                      {PREIS_STUFEN[item.preisStufe] && (
                        <span className={`gd-preis-stufe gd-preis-stufe--${item.preisStufe}`}>{PREIS_STUFEN[item.preisStufe]}</span>
                      )}
                      {item.angebot?.hinweis && !shop && <span className="gd-preis-hinweis">{item.angebot.hinweis}</span>}
                      {item.angebot?.keinErsatz && <span className="gd-kein-ersatz">Kauflink ist kein freigegebener Ersatz</span>}
                    </div>
                  </div>
                  <div className="gd-step-refs" role="cell" aria-label="Gebraucht in Schritt">
                    {inSteps.map((i) => (
                      <button key={i} type="button" onClick={() => openStep(i)} title={actualSteps[i].title}>
                        {actualSteps[i].no}
                      </button>
                    ))}
                  </div>
                  <span className="num gd-mat-qty" role="cell"><em>Menge </em>{item.qty} Stk</span>
                  <span className="num gd-mat-price" role="cell"><em>Preis </em>{item.price}</span>
                  <strong className="num gd-mat-total" role="cell"><em>Gesamt </em>{item.total}</strong>
                  <span role="cell" className="gd-mat-actions">
                    {shop && (
                      <button
                        type="button"
                        className="gd-row-cart"
                        aria-label={`${item.name}: Angebot ansehen`}
                        onClick={() => setActiveProduct(shop)}
                      >
                        <CartIcon />
                      </button>
                    )}
                  </span>
                </div>
              )
            })}
            {!module.materials.length && (
              <p className="gd-mat-leer">{ohneMaterial(module) ? 'Für diesen Abschnitt braucht ihr kein Material.' : 'Für diesen Abschnitt sind im Revit-Modell noch keine Bauteile geplant. Sobald sie im Modell sind, stehen hier Mengen, Preise und Kauflinks.'}</p>
            )}
            <div className="gd-mat-row gd-mat-row--sum" role="row">
              <span role="cell">Summe Material{preisHinweis && <small className="gd-richtpreis">{preisHinweis}</small>}</span>
              <span role="cell" />
              <span role="cell" />
              <span role="cell" />
              <strong className="num" role="cell">{totalCost}</strong>
              <span role="cell" />
            </div>
          </div>
        </div>
      )}

      {/* ── Step Wizard Split Screen ────────────────────── */}
      {view === 'schritte' && currentStep && (
        <div className="gd-split" key={currentStepIndex}>

          {/* Left: Instruction Panel */}
          <aside
            className="gd-instruction"
            aria-labelledby={`gd-step-title-${currentStepIndex}`}
          >
            <div className="gd-instruction-inner" onScroll={onScroll ? (e) => onScroll(e.currentTarget.scrollTop) : undefined}>

              {/* Step Hero */}
              <div className="gd-step-hero">
                <div className={`gd-step-num${completedSteps.has(currentStepIndex) ? ' gd-step-num--done' : ''}`} aria-hidden="true">
                  {completedSteps.has(currentStepIndex)
                    ? <CheckCircleIcon size={20} />
                    : currentStep.no}
                </div>
                <div className="gd-step-meta">
                  <span className="gd-step-focus">{currentStep.focus}</span>
                  <h2 id={`gd-step-title-${currentStepIndex}`} className="gd-step-title">
                    {currentStep.title}
                  </h2>
                  {currentStep.time !== '–' && <span className="gd-time-badge">
                    <ClockIcon /> {currentStep.time}
                  </span>}
                </div>
              </div>

              {/* Baustand der Anleitung: sagen, was an diesem Schritt noch fehlt (src/data/baustand.js) */}
              {currentStep.fehlt && (
                <div className="bs-fehlt" role="note">
                  <strong>{currentStep.stand === 'offen' ? 'Dieser Schritt ist noch nicht ausgearbeitet.' : 'An diesem Schritt fehlt noch etwas.'}</strong>
                  <span>{currentStep.stand === 'offen' ? 'Hier kommt' : 'Fehlt'}: {currentStep.fehlt}</span>
                </div>
              )}

              {/* Instruction Text */}
              {currentStep.text && <p className="gd-step-text">{currentStep.text}</p>}

              {/* Handgriffe (Dach: steps.json montage.handgriffe) – Arbeitsanweisung Schritt für Schritt, zu zweit */}
              {currentStep.handgriffe && currentStep.handgriffe.length > 0 && (
                <div className="gd-handgriffe">
                  <h3 className="gd-handgriffe-title">So geht's</h3>
                  <ol>{currentStep.handgriffe.map((h, i) => <li key={i}>{h}</li>)}</ol>
                </div>
              )}

              {/* Material Reference Chips — nur für diesen Schritt */}
              {currentStep.materials && currentStep.materials.length > 0 && (
                <div className="gd-mat-section" aria-label="Material für diesen Schritt">
                  <div className="gd-mat-header">
                    <MaterialIcon />
                    <span className="gd-mat-label">Material für diesen Schritt</span>
                  </div>
                  <div className="gd-mat-chips">
                    {module.materials
                      .filter((mat) => currentStep.materials.includes(mat.key))
                      .map((mat) => {
                        const shop = angebotProdukt(mat)
                        const isShopLink = !!shop
                        return (
                          <button
                            key={mat.key}
                            type="button"
                            className={`gd-mat-chip${isShopLink ? ' gd-mat-chip--clickable' : ''}`}
                            onClick={() => isShopLink && setActiveProduct(shop)}
                            aria-label={`Material ${mat.key}: ${mat.name}, ${mat.qty} Stk, ${mat.price}`}
                            disabled={!isShopLink}
                          >
                            <span className="gd-mat-code">{mat.key}</span>
                            <span className="gd-mat-name">{mat.name}</span>
                            <div className="gd-mat-tooltip" role="tooltip">
                              <div className="gd-mat-tooltip-img-wrap">
                                <img
                                  src={mat.icon}
                                  alt={mat.name}
                                  className="gd-mat-tooltip-img"
                                />
                              </div>
                              <div className="gd-mat-tooltip-title">
                                <span className="gd-mat-tooltip-code">{mat.key}</span>
                                {mat.name}
                              </div>
                              {(mat.detail || materialTooltipMeta[mat.key]?.dimension) && (
                                <span className="gd-mat-tooltip-dim">
                                  {mat.detail || materialTooltipMeta[mat.key].dimension}
                                </span>
                              )}
                              <div className="gd-mat-tooltip-row">
                                <span>Menge</span><strong>{mat.qty} Stk</strong>
                              </div>
                              <div className="gd-mat-tooltip-row">
                                <span>{PREIS_STUFEN[mat.preisStufe] || 'Preis'}</span><strong>{mat.price}</strong>
                              </div>
                              <div className="gd-mat-tooltip-row gd-mat-tooltip-row--total">
                                <span>Gesamt</span><strong>{mat.total}</strong>
                              </div>
                              {isShopLink && (
                                <span className="gd-mat-tooltip-cta">{mat.angebot.keinErsatz ? 'Vergleichspreis ansehen →' : 'Angebot ansehen →'}</span>
                              )}
                            </div>
                          </button>
                        )
                      })}
                  </div>
                </div>
              )}

              {/* Werkzeuge für diesen Schritt (per Regel aus Vorlage und Bauteilen) */}
              {currentStep.tools && currentStep.tools.length > 0 && (
                <div className="gd-tool-section" aria-label="Werkzeug für diesen Schritt">
                  <span className="gd-mat-label">Werkzeug für diesen Schritt</span>
                  <div className="gd-tool-chips">
                    {currentStep.tools.map((t) => (
                      <span key={t.id} className="gd-tool-chip" title={t.zweck}>
                        <img src={t.icon} alt="" aria-hidden="true" />
                        {t.name}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {/* Notes / Hinweise */}
              {currentStep.notes.length > 0 && <div className="gd-notes-box" aria-label="Hinweise zur Ausführung">
                <div className="gd-notes-header">
                  <TipIcon />
                  <strong>Hinweise zur Ausführung</strong>
                </div>
                <ul className="gd-notes-list">
                  {currentStep.notes.map((note) => (
                    <li key={note}>{note}</li>
                  ))}
                </ul>
              </div>}

              {/* Service Card */}
              {showServiceCard && (
                <StepServiceCard onOpen={() => setIsServiceModalOpen(true)} />
              )}

              {/* Module Meta */}
              <div className="gd-meta-row">
                <div className="gd-meta-item">
                  <span className="gd-meta-label">Gesamtdauer</span>
                  <strong>{totalDuration}</strong>
                </div>
                <div className="gd-meta-item">
                  <span className="gd-meta-label">Materialkosten</span>
                  <strong>{totalCost}</strong>
                </div>
              </div>

            </div>

            {/* Navigation */}
            <nav className="gd-nav" aria-label="Schritt-Navigation">
              <button
                className="gd-btn-back"
                onClick={() => (currentStepIndex <= 0 ? setView('materialien') : setCurrentStepIndex((prev) => prev - 1))}
                aria-label="Zurück zum vorherigen Schritt"
              >
                <BackArrowIcon /> Zurück
              </button>
              <button
                className={`gd-btn-complete${istErledigt ? ' is-done' : ''}`}
                onClick={handleMarkComplete}
                aria-pressed={istErledigt}
                aria-label={istErledigt ? 'Haken zurücknehmen' : isLastStep ? 'Abschnitt abschließen' : 'Schritt als erledigt markieren und weiter'}
              >
                <CheckCircleIcon /> {istErledigt ? 'Ist erledigt' : isLastStep ? 'Abschließen' : 'Erledigt'}
              </button>
              <button
                className="gd-btn-next"
                onClick={() => isLastStep ? onBack() : setCurrentStepIndex((prev) => prev + 1)}
                aria-label={isLastStep ? 'Abschnitt abschließen' : 'Weiter zum nächsten Schritt'}
              >
                {isLastStep ? 'Fertig' : 'Weiter'} <ArrowRightIcon />
              </button>
            </nav>
          </aside>

          {/* Right: Visual Panel */}
          <section
            className="gd-visual"
            aria-label={`Visualisierung Schritt ${currentStep.no}: ${currentStep.title}`}
          >
            {/* Handy: Die Zeichnung steht über dem Text, darum hier der Schritttitel dazu */}
            <p className="gd-phone-title" aria-hidden="true">
              <strong>{sideTitle(currentStep.title)}</strong>
              <span>{currentStep.time}</span>
            </p>

            {/* Visual Tabs: erst Maße ablesen, dann die Animation */}
            <div className="gd-visual-tabs" role="tablist" aria-label="Anzeigemodus wählen">
              {hasTab.mass && (
                <button
                  role="tab"
                  aria-selected={visualTab === 'mass'}
                  className={`gd-vtab${visualTab === 'mass' ? ' active' : ''}`}
                  onClick={() => setActiveVisualTab('mass')}
                >
                  Maße
                </button>
              )}
              {currentStep.animation && (
                <button
                  role="tab"
                  aria-selected={visualTab === 'anim'}
                  className={`gd-vtab${visualTab === 'anim' ? ' active' : ''}`}
                  onClick={() => setActiveVisualTab('anim')}
                >
                  3D-Animation
                </button>
              )}
              {currentStep.image && currentStep.plan && (
                <button
                  role="tab"
                  aria-selected={visualTab === 'photo'}
                  className={`gd-vtab${visualTab === 'photo' ? ' active' : ''}`}
                  onClick={() => setActiveVisualTab('photo')}
                >
                  Schritt-Foto
                </button>
              )}
            </div>

            {/* Visual Content */}
            <div className={`gd-visual-content${visualTab === 'anim' ? ' gd-visual-content--anim' : ''}${visualTab === 'mass' && currentStep.plan ? ' gd-visual-content--plan' : ''}`}>
              {visualTab === 'mass' && currentStep.plan && (
                <StepPlan
                  source={currentStep.plan.source}
                  typ={currentStep.plan.typ}
                  stepId={currentStep.id}
                  Zoom={PinchZoomImage}
                  label={`Maßzeichnung zu Schritt ${currentStep.no}: ${currentStep.title}`}
                />
              )}
              {visualTab === 'anim' && currentStep.animation && (
                <StepAnimation
                  scene={currentStep.animation.scene}
                  steps={currentStep.animation.steps}
                  source={currentStep.animation.source}
                  label={`3D-Animation zu Schritt ${currentStep.no}: ${currentStep.title}`}
                />
              )}
              {(visualTab === 'photo' || (visualTab === 'mass' && !currentStep.plan)) && currentStep.image && (
                <PinchZoomImage
                  src={currentStep.image}
                  alt={`Schritt ${currentStep.no}: ${currentStep.title}`}
                />
              )}
              {visualTab === 'photo' && !currentStep.image && (
                <div className="gd-no-media" role="status">
                  <span>{module.beispiel ? 'Beispielschritt: noch nicht im Revit-Modell, 3D-Ansicht folgt' : currentStep.fehlt ? 'Zeichnung und Animation folgen' : 'Kein Foto für diesen Schritt'}</span>
                </div>
              )}
            </div>

            {/* Visual Footer */}
            <div className="gd-visual-footer">
              <span className="gd-vf-caption">Schritt {currentStep.no} — {currentStep.title}</span>
              <span className="gd-vf-sub">{visualTab === 'mass' ? 'Maßzeichnung aus dem Revit-Modell' : visualTab === 'anim' ? 'Interaktive 3D-Ansicht' : currentStep.image ? 'Schritt-Foto' : ''}</span>
            </div>
          </section>

        </div>
      )}
        </main>
      </div>

      {/* ── Modals ─────────────────────────────────────── */}
      {isServiceModalOpen && (
        <ServiceModal
          activeTrade={activeTrade}
          selectedSlots={selectedServiceSlots}
          onSelectTrade={setActiveTrade}
          onSelectSlot={(trade, slot) =>
            setSelectedServiceSlots((curr) => ({ ...curr, [trade]: slot }))
          }
          onClose={() => setIsServiceModalOpen(false)}
        />
      )}

      {activeProduct && (
        <ProductModal product={activeProduct} onClose={() => setActiveProduct(null)} />
      )}

    </div>
  )
}
