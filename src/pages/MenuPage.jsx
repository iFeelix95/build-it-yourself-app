import { useState } from 'react'
import { moduleForWall, moduleForZusatz, useModules } from '../data/useModules'
import { STAND_TEXT } from '../data/baustand'
import { GRUPPEN, modulBild } from '../data/menuBilder'
import HoverRevealCards from '../components/ui/HoverRevealCards'
import WallPlan from '../components/WallPlan'
import { useFortschritt, zaehle } from '../utils/fortschritt'
import { ladeAlles, useOffline } from '../utils/offline'
import { findModule } from '../data/useModules'
import { useDialog } from '../utils/useDialog'

// ── SVG Icons ─────────────────────────────────────────────────────────────────

function UnlockIcon({ size = 14 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
      <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
      <path d="M7 11V7a5 5 0 0 1 9.9-1" />
    </svg>
  )
}

function ArrowIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true" focusable="false">
      <path d="M3 8h10M9 4l4 4-4 4" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

function CheckCircleIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden="true" focusable="false">
      <circle cx="8" cy="8" r="7" stroke="currentColor" strokeWidth="1.5" />
      <path d="M5 8l2.2 2.2 4-4" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

// ── Purchase Modal ────────────────────────────────────────────────────────────

function PurchaseModal({ isOpen, onClose, module, onPurchaseComplete }) {
  const [selectedPayment, setSelectedPayment] = useState('paypal')
  const [isProcessing, setIsProcessing] = useState(false)
  const dialogRef = useDialog(isOpen && !!module, onClose)

  function handlePurchase() {
    setIsProcessing(true)
    setTimeout(() => {
      setIsProcessing(false)
      onPurchaseComplete(module.id)
      onClose()
    }, 2000)
  }

  if (!isOpen || !module) return null

  const paymentOptions = [
    { value: 'paypal', label: 'PayPal', desc: 'PayPal-Konto' },
    { value: 'card', label: 'Visa · Mastercard', desc: 'Kreditkarte' },
    { value: 'sofort', label: 'Sofortüberweisung', desc: 'Direkte Überweisung' },
    { value: 'sepa', label: 'SEPA-Lastschrift', desc: 'Bankkonto' },
  ]

  const benefits = [
    'Schritt-für-Schritt 3D-Anleitung',
    'Materialliste mit Richtpreisen',
    'Bauteilbuchstaben für jedes Teil',
  ]

  return (
    <div className="pm-overlay" onClick={onClose} role="presentation">
      <div
        ref={dialogRef}
        tabIndex={-1}
        className="pm-modal"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label={`Abschnitt ${module.id.toUpperCase()} freischalten`}
      >
        <button
          type="button"
          className="pm-close"
          onClick={onClose}
          aria-label="Kaufdialog schließen"
        >
          ×
        </button>

        {/* Header */}
        <div className="pm-header">
          <div className="pm-module-info">
            <span className="pm-module-badge">{module.id.toUpperCase()}</span>
            <h3 className="pm-title">{module.title}</h3>
            <p className="pm-desc">{module.description}</p>
          </div>
          <div className="pm-price">
            <span className="pm-currency">€</span>
            <span className="pm-amount">89</span>
          </div>
        </div>

        {/* Benefits */}
        <div className="pm-benefits">
          <h4 className="pm-section-label">Das ist enthalten:</h4>
          <ul className="pm-benefit-list">
            {benefits.map((b) => (
              <li key={b} className="pm-benefit-item">
                <CheckCircleIcon />
                {b}
              </li>
            ))}
          </ul>
        </div>

        {/* Payment Options */}
        <div className="pm-payment">
          <h4 className="pm-section-label">Bezahlmethode wählen:</h4>
          <div className="pm-options" role="radiogroup" aria-label="Bezahlmethode">
            {paymentOptions.map((opt) => (
              <label
                key={opt.value}
                className={`pm-option${selectedPayment === opt.value ? ' pm-option--selected' : ''}`}
              >
                <input
                  type="radio"
                  name="payment"
                  value={opt.value}
                  checked={selectedPayment === opt.value}
                  onChange={() => setSelectedPayment(opt.value)}
                  className="pm-radio"
                />
                <div className="pm-option-card">
                  <span className="pm-option-label">{opt.label}</span>
                  <span className="pm-option-desc">{opt.desc}</span>
                </div>
                {selectedPayment === opt.value && (
                  <span className="pm-option-check" aria-hidden="true">
                    <CheckCircleIcon />
                  </span>
                )}
              </label>
            ))}
          </div>
        </div>

        {/* Actions */}
        <div className="pm-actions">
          <button type="button" className="pm-btn-cancel" onClick={onClose}>
            Abbrechen
          </button>
          <button
            type="button"
            className={`pm-btn-purchase${isProcessing ? ' pm-btn-purchase--processing' : ''}`}
            onClick={handlePurchase}
            disabled={isProcessing}
            aria-busy={isProcessing}
          >
            {isProcessing ? (
              <>
                <span className="pm-spinner" aria-hidden="true" />
                Wird verarbeitet…
              </>
            ) : (
              <>
                <UnlockIcon size={15} />
                Zum Ausprobieren freischalten
              </>
            )}
          </button>
        </div>

        {/* Trust */}
        <div className="pm-trust">
          <span className="pm-trust-badge">Prototyp: Es wird nichts gekauft und nichts abgebucht.</span>
        </div>
      </div>
    </div>
  )
}

// ── Success Toast ─────────────────────────────────────────────────────────────

function SuccessToast({ moduleId, onDismiss }) {
  return (
    <div className="pm-toast" role="status" aria-live="polite">
      <span className="pm-toast-icon"><CheckCircleIcon /></span>
      <span>
        <strong>Abschnitt {moduleId.toUpperCase()} freigeschaltet!</strong>
        <br />
        Du kannst jetzt mit dem Bau beginnen.
      </span>
      <button type="button" className="pm-toast-close" onClick={onDismiss} aria-label="Meldung schließen">
        ×
      </button>
    </div>
  )
}

// ── Helpers ───────────────────────────────────────────────────────────────────

const plural = (n, eins, mehr) => `${n} ${n === 1 ? eins : mehr}`

function Breadcrumb({ items }) {
  return (
    <nav className="mx-crumbs" aria-label="Pfad">
      {items.map((it, i) => (
        <span key={it.label} className="mx-crumb">
          {i > 0 && <span className="mx-crumb-sep" aria-hidden="true">/</span>}
          {it.onClick
            ? <button type="button" onClick={it.onClick}>{it.label}</button>
            : <span aria-current="page">{it.label}</span>}
        </span>
      ))}
    </nav>
  )
}

// ── Main Component ────────────────────────────────────────────────────────────
//
// Drei Ebenen: Gruppen (Rohbau, Decken & Dach, Hülle & Ausbau) → Bauabschnitte/Module der Gruppe →
// bei Bauabschnitten mit mehreren Wänden die Wandauswahl (Grundriss je Wand) oder „alle Wände am Stück“.
// Der Pfad liegt in App.jsx, damit „Zurück“ aus der Anleitung wieder an derselben Stelle landet.

export default function MenuPage({ onOpenModule, pfad: pfadProp, setPfad: setPfadProp, onBaustand }) {
  const isDemoMode = typeof window !== 'undefined' && window.location.search.includes('demo=true')

  const { modules } = useModules()
  const [pfadLokal, setPfadLokal] = useState({ gruppe: null, modul: null })
  const pfad = pfadProp || pfadLokal
  const setPfad = setPfadProp || setPfadLokal
  // gekaufte Module (Demo); nicht gesperrte Module sind immer frei
  const [unlockedModules, setUnlockedModules] = useState([])
  const [purchaseTarget, setPurchaseTarget] = useState(null)
  const [showModal, setShowModal] = useState(false)
  const [toastModuleId, setToastModuleId] = useState(null)

  const { erledigt, stand, zuletzt } = useFortschritt()
  const offline = useOffline()
  // Schritte je Modul: aus dem Export, sonst aus der zuletzt geöffneten Anleitung
  const idsVon = (m) => m.schrittIds || stand[m.id]?.alle || []
  const fertig = (ids) => ids.length > 0 && zaehle(ids, erledigt) === ids.length
  const schrittText = (ids, zahl) => {
    const n = zaehle(ids, erledigt)
    return n ? `${n} von ${zahl} erledigt` : plural(zahl, 'Schritt', 'Schritte')
  }
  // Etikett einer Karte: selbst gebaut, sonst der Baustand der Anleitung (fertig ausgearbeitet, in Arbeit, folgt)
  const etikett = (x, ids) => (fertig(ids) ? { badge: 'Gebaut' } : x.baustand ? {
    badge: STAND_TEXT[x.baustand.stand],
    stand: x.baustand.stand,
    disabled: x.baustand.stand === 'offen',
  } : {})
  const fehltText = (b) => (b && b.gruende.length ? `${b.stand === 'offen' ? 'Kommt' : 'Fehlt'}: ${b.gruende[0].text}${b.gruende.length > 1 ? ' und mehr' : ''}` : null)
  const weiter = zuletzt && stand[zuletzt] ? findModule(modules, zuletzt) : null
  const zaehlbar = modules.filter((m) => !m.placeholder && !m.geplant)
  const completedCount = zaehlbar.filter((m) => fertig(idsVon(m))).length
  const totalCount = zaehlbar.length

  function isUnlocked(mod) {
    return isDemoMode || unlockedModules.includes(mod.id) || !mod.locked
  }

  function handlePurchaseComplete(moduleId) {
    setUnlockedModules((prev) => [...prev, moduleId])
    setToastModuleId(moduleId)
    setTimeout(() => setToastModuleId(null), 4000)
  }

  function buy(mod) {
    setPurchaseTarget(mod)
    setShowModal(true)
  }

  /** Modul gewählt: gesperrt → Kaufdialog, mehrere Wände → Wandauswahl, sonst direkt öffnen */
  function selectModule(mod) {
    if (!isUnlocked(mod)) return buy(mod)
    if (mod.wandAuswahl && mod.wandAuswahl.length > 1) return setPfad({ ...pfad, modul: mod.id })
    onOpenModule(moduleForWall(mod, mod.wandAuswahl?.[0]?.id || ''))
  }

  const gruppen = GRUPPEN.map((g) => ({ ...g, module: modules.filter((m) => m.phase === g.phase) }))
    .filter((g) => g.module.length > 0)
  const gruppe = gruppen.find((g) => g.phase === pfad.gruppe) || null
  const modul = gruppe && pfad.modul ? gruppe.module.find((m) => m.id === pfad.modul) : null

  const nummer = (mod) => (/^ba\d+$/.test(mod.id) ? mod.id.slice(2) : mod.step)
  const toTop = () => setPfad({ gruppe: null, modul: null })
  const toGruppe = () => setPfad({ gruppe: pfad.gruppe, modul: null })

  // ── Ebene 1: Gruppen ──
  const gruppenKarten = gruppen.map((g) => {
    const schritte = g.module.reduce((n, m) => n + (m.schrittZahl || 0), 0)
    const offen = g.module.every((m) => m.placeholder)
    const mitStand = g.module.filter((m) => m.baustand)
    const ausgearbeitet = mitStand.filter((m) => m.baustand.stand === 'fertig').length
    return {
      id: g.phase,
      kicker: g.nr,
      subtitle: g.subtitle,
      title: g.title,
      meta: [plural(g.module.length, 'Abschnitt', 'Abschnitte'), schritte ? plural(schritte, 'Schritt', 'Schritte') : null].filter(Boolean).join(' · '),
      badge: offen ? 'folgt' : !mitStand.length ? null : ausgearbeitet === mitStand.length ? STAND_TEXT.fertig : `${ausgearbeitet} von ${mitStand.length} fertig`,
      stand: mitStand.length ? (ausgearbeitet === mitStand.length ? 'fertig' : 'teilweise') : undefined,
      imageUrl: g.bild,
      imagePosition: g.bildPos,
      action: 'Ansehen',
    }
  })

  // ── Ebene 2: Module einer Gruppe ──
  const modulKarten = gruppe ? gruppe.module.map((m) => {
    const unlocked = isUnlocked(m)
    const waende = m.wandAuswahl ? m.wandAuswahl.length : 0
    return {
      id: m.id,
      kicker: m.bauabschnitt ? nummer(m) : null,
      subtitle: m.bauabschnitt ? `Bauabschnitt ${nummer(m)}` : m.geplant ? 'Kommt noch dazu' : (m.category || 'Modul'),
      title: m.titel || m.shortTitle,
      meta: m.bauabschnitt
        ? [schrittText(idsVon(m), m.schrittZahl), waende ? plural(waende, 'Wand', 'Wände') : null].filter(Boolean).join(' · ')
        : (m.placeholder ? 'In Vorbereitung' : m.duration && m.duration !== '–' ? m.duration : null),
      badge: m.placeholder ? 'folgt' : m.beispiel || /Beispiel/.test(m.title) ? 'Beispiel' : null,
      ...(m.placeholder || m.beispiel ? {} : etikett(m, idsVon(m))),
      hinweis: fehltText(m.baustand),
      price: m.baustand?.stand === 'offen' ? null : m.price || '89',
      locked: !unlocked,
      action: waende > 1 ? 'Wand wählen' : 'Starten',
      ...modulBild(m),
    }
  }) : []

  // ── Ebene 3: Wände eines Bauabschnitts ──
  const wandKarten = (art) => (modul?.wandAuswahl || []).filter((w) => w.art === art).map((w) => ({
    id: w.id,
    subtitle: w.art,
    title: w.id,
    meta: schrittText(w.schrittIds, w.schritte),
    ...etikett(w, w.schrittIds),
    visual: <WallPlan grundriss={modul.grundriss} aktiv={w.id} />,
    action: 'Öffnen',
  }))
  // Rohbau: Aussteifung, wenn alle Wände stehen. In den anderen Abschnitten: Decke und Haustechnik
  const zusatzTitel = modul?.ablaufId === 'rohbau_waende' ? 'Nach dem Stellen aller Wände' : 'Decke und Haustechnik'
  const openWall = (item) => onOpenModule(moduleForWall(modul, item.id))

  let kopf
  if (modul) {
    kopf = (
      <>
        <Breadcrumb items={[{ label: 'Übersicht', onClick: toTop }, { label: gruppe.title, onClick: toGruppe }, { label: modul.titel || modul.shortTitle }]} />
        <span className="lp-context-badge" role="note">Bauabschnitt {nummer(modul)}</span>
        <h1 id="mn-heading" className="mn-h1 mx-h1">{modul.titel || modul.shortTitle}</h1>
        <p className="mn-subtitle">
          {plural(modul.schrittZahl, 'Schritt', 'Schritte')} in {plural(modul.wandAuswahl.length, 'Wand', 'Wänden')}.
          Wähle eine Wand für die Anleitung Schritt für Schritt – oder arbeite alle Wände am Stück ab.
        </p>
        {modul.baustand?.gruende.length > 0 && (
          <div className="bs-fehlt" role="note">
            <strong>Hier fehlt noch:</strong>
            <ul>{modul.baustand.gruende.map((g) => <li key={g.text}>{g.text}</li>)}</ul>
          </div>
        )}
        <div className="mx-actions">
          <button type="button" className="mx-btn" onClick={() => onOpenModule(moduleForWall(modul, ''))}>
            Alle Wände am Stück <ArrowIcon />
          </button>
          <span className="mx-price">€ {modul.price || '89'}</span>
        </div>
      </>
    )
  } else if (gruppe) {
    kopf = (
      <>
        <Breadcrumb items={[{ label: 'Übersicht', onClick: toTop }, { label: gruppe.title }]} />
        <span className="lp-context-badge" role="note">Etappe {gruppe.nr} · {gruppe.subtitle}</span>
        <h1 id="mn-heading" className="mn-h1 mx-h1">{gruppe.title}</h1>
        <p className="mn-subtitle">{gruppe.desc}</p>
      </>
    )
  } else {
    kopf = (
      <>
        <span className="lp-context-badge" role="note">Bauablauf</span>
        <h1 id="mn-heading" className="mn-h1">Dein Haus in<br />drei Etappen</h1>
        <p className="mn-subtitle">
          Gewerk für Gewerk durchs ganze Haus. Wähle eine Etappe, dann den Bauabschnitt und die Wand.
        </p>
        {onBaustand && modules.some((m) => m.baustand) && (
          <button type="button" className="bs-link" onClick={onBaustand}>
            Baustand ansehen: Was ist fertig, was fehlt noch? <ArrowIcon />
          </button>
        )}
        <div className="mn-progress-row" >
          <div className="mn-progress-bar" role="progressbar" aria-label="Gebaute Abschnitte" aria-valuenow={completedCount} aria-valuemin={0} aria-valuemax={totalCount}>
            <div className="mn-progress-fill" style={{ width: `${(completedCount / totalCount) * 100}%` }} />
          </div>
          <span className="mn-progress-label">{completedCount} von {totalCount} Abschnitten gebaut</span>
        </div>
        {weiter && (isDemoMode || !weiter.module.locked) && (
          <button type="button" className="mx-weiter" onClick={() => onOpenModule(weiter.module)}>
            <span>
              <small>Weitermachen</small>
              <strong>{weiter.module.title}</strong>
              <span>{stand[zuletzt].bereich === 'schritte' ? `Schritt ${stand[zuletzt].no}: ${stand[zuletzt].titel}` : stand[zuletzt].bereich === 'werkzeuge' ? 'Werkzeuge' : 'Materialien'}</span>
            </span>
            <ArrowIcon />
          </button>
        )}
        {offline.bereit && (
          <div className="mx-offline" role="status">
            {offline.komplett ? <span>Alles gespeichert. Die App funktioniert jetzt auch ohne Netz.</span>
              : offline.laden !== null ? <span>Wird gespeichert … {Math.round(offline.laden * 100)} %</span>
                : (
                  <>
                    <span>{offline.fehler || 'Anleitung und Pläne gehen schon ohne Netz. Für die 3D-Ansicht fehlen noch die Bilder.'}</span>
                    <button type="button" onClick={ladeAlles}>3D für offline laden (ca. {Math.ceil(offline.mb)} MB)</button>
                  </>
                )}
          </div>
        )}
      </>
    )
  }

  return (
    <section className="page-shell mn-page mx-page">

      <header className="mn-header" aria-labelledby="mn-heading" key={`${pfad.gruppe}-${pfad.modul}`}>
        {kopf}
        {isDemoMode && (
          <span className="pm-demo-badge" role="note">Demo-Modus: alles freigeschaltet</span>
        )}
      </header>

      <div className="mx-stage" key={`s-${pfad.gruppe}-${pfad.modul}`}>
        {!gruppe && (
          <HoverRevealCards
            size="lg"
            label="Etappen"
            items={gruppenKarten}
            onSelect={(it) => setPfad({ gruppe: it.id, modul: null })}
          />
        )}

        {gruppe && !modul && (
          <HoverRevealCards
            size={modulKarten.length <= 3 ? 'lg' : 'md'}
            label={`Abschnitte: ${gruppe.title}`}
            items={modulKarten}
            onSelect={(it) => selectModule(gruppe.module.find((m) => m.id === it.id))}
          />
        )}

        {modul && ['Außenwand', 'Innenwand'].map((art) => {
          const items = wandKarten(art)
          if (!items.length) return null
          return (
            <div key={art} className="mx-section">
              <h2 className="mx-section-title">{art === 'Außenwand' ? 'Außenwände' : 'Innenwände'} <span>{items.length}</span></h2>
              <HoverRevealCards size="sm" className="hr-grid--plan" label={art} items={items} onSelect={openWall} />
            </div>
          )
        })}

        {modul && (modul.zusatz || []).length > 0 && (
          <div className="mx-section">
            <h2 className="mx-section-title">{zusatzTitel} <span>{modul.zusatz.length}</span></h2>
            <HoverRevealCards
              size="sm"
              className="hr-grid--plan"
              label={zusatzTitel}
              items={modul.zusatz.map((z) => ({
                id: z.id,
                subtitle: 'Ganzes Haus',
                title: z.kurz,
                meta: schrittText(z.schrittIds, z.schritte),
                ...etikett(z, z.schrittIds),
                visual: <WallPlan grundriss={modul.grundriss} aktiv="*" />,
                action: 'Starten',
              }))}
              onSelect={(it) => onOpenModule(moduleForZusatz(modul, it.id))}
            />
          </div>
        )}
      </div>

      {/* ── Purchase Modal ── */}
      <PurchaseModal
        isOpen={showModal}
        onClose={() => setShowModal(false)}
        module={purchaseTarget}
        onPurchaseComplete={handlePurchaseComplete}
      />

      {/* ── Success Toast ── */}
      {toastModuleId && (
        <SuccessToast moduleId={toastModuleId} onDismiss={() => setToastModuleId(null)} />
      )}

    </section>
  )
}
