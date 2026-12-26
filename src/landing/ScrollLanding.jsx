/**
 * Landingpage für Kunden (Startseite index.html; die App liegt unter app.html).
 *
 * Aufbau: vier gepinnte Scroll-Bühnen, danach drei normale Bänder.
 *   1 Hero: Holzrahmen des Bungalows (Parallax), Wortmarke hebt sich ab
 *   Trailer: 48 Sekunden mit Ton und festen Untertiteln, startet erst auf Klick
 *   2 Rahmen: Rohbau öffnet sich aus einem kleinen Ausschnitt zur vollen Fläche
 *   3 Iris: fertiges Haus erscheint in einem wachsenden Kreis
 *   4 Bauablauf: echte Wand W1 aus dem Revit-Export, die 3D-Szene folgt dem Scrollen
 *   Ablauf · Pakete (Preise Platzhalter) · FAQ
 *
 * Bewegung: Jede Bühne spielt ihre Animation von selbst ab, sobald sie zur Hälfte sichtbar ist
 * (Fortschritt als CSS-Variable --p); der Hero folgt dem Scrollen; Einblendungen über EINEN IntersectionObserver ([data-rev]).
 * Unter prefers-reduced-motion entfallen Pinning, Clip-Pfade und Wort-Animationen.
 */
import { Fragment, useEffect, useRef, useState } from 'react'
import { asset } from '../utils/asset'
import W1Stage from './W1Stage'

/* ── Inhalte ── */

const NAV = [
  { href: '#trailer', label: 'Trailer' },
  { href: '#ablauf', label: 'Ablauf' },
  { href: '#pakete', label: 'Pakete' },
  { href: '#faq', label: 'Fragen' },
]

/** Arbeitsschritte der Wand W1, wie sie im Revit-Export stehen (Titel gekürzt) */
const W1_STEPS = [
  { nr: '01', title: 'Ständerwand liegend vormontieren', note: 'Schwelle, Ständer im 62,5er Raster, Rähm' },
  { nr: '02', title: 'Aussteifende OSB-Beplankung', note: 'Noch liegend, Platte für Platte' },
  { nr: '03', title: 'Aufrichten und ausrichten', note: 'Untere Schwelle setzen, Wand lotrecht abstützen' },
  { nr: '04', title: 'Befestigen', note: 'Elementstoß verschrauben, Zugverankerung' },
  { nr: '05', title: 'Holzfaserplatte außen', note: 'Wetterschutz für die Gebäudehülle' },
  { nr: '06', title: 'Installationsebene innen', note: 'Lattung für Leitungen' },
  { nr: '07', title: 'Dämmung', note: 'Gefach einblasen' },
  { nr: '08', title: 'Wand schließen', note: 'Gipskarton innen' },
]

const HOW = [
  {
    k: '01',
    title: 'Grundriss wählen',
    text: 'Du startest mit einem fertig geplanten Bungalow und passt Räume, Fenster und Türen an deine Wünsche an.',
  },
  {
    k: '02',
    title: 'Planung, die mitzieht',
    text: 'Ändert sich der Grundriss, entstehen Rahmen, Bauteile und Stückliste neu aus einem einzigen Modell. Die Statik prüft ein Tragwerksplaner.',
  },
  {
    k: '03',
    title: 'Bauen mit der App',
    text: 'Jede Wand hat ihre Schritte, jedes Bauteil einen Buchstaben. Die 3D-Anleitung zeigt dir, was wohin gehört.',
  },
]

const FACTS = [
  { num: '21', label: 'Wände im Referenzhaus' },
  { num: '8', label: 'Arbeitsschritte je Außenwand' },
  { num: '62,5', label: 'cm Ständerraster' },
  { num: 'C24', label: 'Konstruktionsvollholz' },
]

const PAKETE = [
  { name: 'Planung', inhalt: 'Grundriss nach Wunsch, statische Vorbemessung, Bauteilliste', preis: 'folgt' },
  { name: 'Bausatz-Anleitung', inhalt: '3D-Anleitung in der App, Videos, Stückliste mit Bauteilbuchstaben', preis: 'folgt' },
  { name: 'Material', inhalt: 'Holz, Platten und Verbindungsmittel nach Stückliste, sortiert nach Bauabschnitt', preis: 'folgt' },
  { name: 'Begleitung', inhalt: 'Ansprechpartner während der Bauphase, Termine auf der Baustelle', preis: 'auf Anfrage' },
]

const FAQ = [
  {
    q: 'Brauche ich handwerkliche Vorkenntnisse?',
    a: 'Du solltest mit Akkuschrauber, Säge und Wasserwaage umgehen können. Alles Weitere erklärt die Anleitung in kleinen Schritten, mit 3D-Ansicht zu jedem Bauteil.',
  },
  {
    q: 'Wer prüft die Statik?',
    a: 'Bemessen wird nach Eurocode 5 für den Holzbau. Die Statik der Grundrisse wird von einem Tragwerksplaner geprüft, bevor gebaut wird.',
  },
  {
    q: 'Kann ich den Grundriss ändern?',
    a: 'Ja. Rahmen, Bauteile, Stückliste und Anleitung werden aus dem geänderten Modell neu erzeugt, damit alles zusammenpasst.',
  },
  {
    q: 'Was ist mit der Baugenehmigung?',
    a: 'Für den Bauantrag brauchst du eine bauvorlageberechtigte Person. Die Pläne aus dem Modell sind dafür die Grundlage.',
  },
  {
    q: 'Warum Holzrahmenbau?',
    a: 'Die Wände werden liegend am Boden vormontiert und dann aufgerichtet. Das ist sicherer, genauer und mit wenigen Helfern machbar.',
  },
]

/* ── Bausteine ── */

/**
 * Text in einzelne Wörter zerlegen; jedes Wort steigt mit 38 ms Versatz auf.
 * parts: Strings und { em: 'Wort' } für das eine kursive, leichte Wort je Überschrift.
 */
function Words({ parts, start = 0 }) {
  let i = start
  return parts.map((part, pi) => {
    if (part === '\n') return <br key={pi} />
    const isEm = typeof part === 'object'
    const words = (isEm ? part.em : part).split(/(\s+)/)
    return (
      <Fragment key={pi}>
        {pi > 0 && parts[pi - 1] !== '\n' ? ' ' : null}
        {words.map((w, wi) => {
          if (!w) return null
          if (/^\s+$/.test(w)) return ' '
          const idx = i++
          return (
            <span key={wi} className={`sl-w${isEm ? ' sl-em' : ''}`} style={{ '--i': idx }}>
              {w}
            </span>
          )
        })}
      </Fragment>
    )
  })
}

function Strap({ children, className = '', ...rest }) {
  return <span className={`sl-mono ${className}`} {...rest}>{children}</span>
}

/** Kennzeichnung der Bilder: Visualisierung aus dem Modell, kein Foto */
function PlaceholderTag({ children }) {
  return <span className="sl-tag sl-mono">{children}</span>
}

/** Trailer: lädt erst beim Klick auf Abspielen, das Handy bekommt die kleinere Datei */
function Trailer() {
  const ref = useRef(null)
  const [an, setAn] = useState(false)
  function start() {
    setAn(true)
    ref.current.play().catch(() => {}) // sonst bleiben die normalen Bedienelemente
    ref.current.focus()
  }
  return (
    <div className="sl-film">
      <video ref={ref} controls={an} tabIndex={an ? 0 : -1} playsInline preload="none" poster={asset('/landing/trailer-poster.jpg')} aria-label="Trailer: vom ersten Bauteil bis zum fertigen Haus, mit Untertiteln" onPlay={() => setAn(true)}>
        <source src={asset('/landing/trailer-720.mp4')} type="video/mp4" media="(max-width: 900px)" />
        <source src={asset('/landing/trailer-1080.mp4')} type="video/mp4" />
      </video>
      {!an && (
        <button type="button" className="sl-film-play" onClick={start} aria-label="Trailer abspielen, 48 Sekunden, mit Ton">
          <span className="sl-film-knopf" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M8 5.2v13.6L19 12Z" /></svg></span>
        </button>
      )}
    </div>
  )
}

/* ── Seite ── */

export default function ScrollLanding() {
  const rootRef = useRef(null)
  const w1Ref = useRef({ p: 0, on: null }) // Fortschritt der Bühne 4 für die 3D-Szene
  const [row, setRow] = useState(-1)
  const [open, setOpen] = useState(0)

  // Bühnen spielen von selbst ab, sobald sie zur Hälfte im Bild sind (einmal scrollen genügt).
  // Fortschritt je Bühne als --p (0..1, zeitgesteuert); der Hero folgt weiter dem Scrollen.
  useEffect(() => {
    const root = rootRef.current
    const hero = root.querySelector('[data-stage="hero"]')
    const stages = [...root.querySelectorAll('[data-stage]:not([data-stage="hero"])')]
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const ease = (x) => 1 - Math.pow(1 - x, 3)
    let lastRow = -2
    const runs = new Map() // Bühne -> rAF-Id

    function setP(st, p) {
      st.style.setProperty('--p', p.toFixed(4))
      if (st.dataset.stage === 'log') {
        w1Ref.current.p = p
        if (w1Ref.current.on) w1Ref.current.on(p)
        const nr = p <= 0 ? -1 : Math.min(W1_STEPS.length - 1, Math.floor(p * W1_STEPS.length))
        if (nr !== lastRow) { lastRow = nr; setRow(nr) } // DOM nur beim Zeilenwechsel anfassen
      }
    }
    function play(st) {
      if (runs.has(st)) return
      if (reduce) { setP(st, 1); runs.set(st, 0); return }
      const dur = Number(st.dataset.dur) || 1600
      const linear = st.dataset.stage === 'log' // Bauablauf: gleichmäßig, Schritt für Schritt
      const t0 = performance.now()
      const step = (now) => {
        const x = Math.min(1, (now - t0) / dur)
        setP(st, linear ? x : ease(x))
        runs.set(st, x < 1 ? requestAnimationFrame(step) : 0)
      }
      runs.set(st, requestAnimationFrame(step))
    }
    function reset(st) {
      if (!runs.has(st)) return
      cancelAnimationFrame(runs.get(st))
      runs.delete(st)
      setP(st, 0)
    }

    stages.forEach((st) => setP(st, reduce ? 1 : 0))
    const io = new IntersectionObserver((entries) => entries.forEach((e) => {
      if (e.isIntersecting && e.intersectionRatio >= 0.5) play(e.target)
      else if (!e.isIntersecting) reset(e.target) // beim nächsten Besuch spielt sie wieder
    }), { threshold: [0, 0.5] })
    stages.forEach((st) => io.observe(st))

    let ticking = false
    function onScroll() {
      if (ticking) return
      ticking = true
      requestAnimationFrame(() => {
        ticking = false
        const p = reduce ? 0 : Math.min(1, Math.max(0, window.scrollY / Math.max(1, hero.offsetHeight)))
        hero.style.setProperty('--p', p.toFixed(4))
        root.classList.toggle('sl-scrolled', window.scrollY > 40)
      })
    }
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => {
      io.disconnect()
      runs.forEach((id) => cancelAnimationFrame(id))
      window.removeEventListener('scroll', onScroll)
    }
  }, [])

  // EIN IntersectionObserver für alle Einblendungen
  useEffect(() => {
    const els = rootRef.current.querySelectorAll('[data-rev]')
    const io = new IntersectionObserver(
      (entries) => entries.forEach((e) => {
        if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target) }
      }),
      { threshold: 0.12 },
    )
    els.forEach((el) => io.observe(el))
    return () => io.disconnect()
  }, [])

  return (
    <div className="sl" ref={rootRef}>
      <div className="sl-grain" aria-hidden="true" />

      {/* ── Navigation ── */}
      <header className="sl-nav">
        <a className="sl-brand" href="#top" aria-label="Build it yourself, nach oben">
          <svg viewBox="0 0 64 64" aria-hidden="true"><path d="M10 30 32 12l22 18v22a2 2 0 0 1-2 2H38V40H26v14H12a2 2 0 0 1-2-2Z" /></svg>
          <span>Build it yourself</span>
        </a>
        <nav aria-label="Seitenbereiche">
          {NAV.map((n, i) => (
            <a key={n.href} href={n.href} className="sl-mono sl-navlink" data-rev style={{ '--d': i }}>{n.label}</a>
          ))}
        </nav>
        <a className="sl-btn sl-btn--small" href={asset('/app.html')}>App öffnen</a>
      </header>

      <main id="top">
        {/* ── 1 Hero ── */}
        <section className="sl-stage sl-hero" data-stage="hero" aria-labelledby="sl-h1">
          <div className="sl-pin">
            <picture className="sl-hero-img">
              <source media="(max-width: 900px)" srcSet={asset('/landing/rahmen-abend-1200.jpg')} />
              <img src={asset('/landing/rahmen-abend.jpg')} alt="Holzrahmen eines Bungalows, alle Wände aufgestellt" fetchpriority="high" />
            </picture>
            <div className="sl-veil" aria-hidden="true" />

            <div className="sl-hero-copy">
              <Strap className="sl-kicker" data-rev>Holzrahmenbau zum Selbermachen</Strap>
              <h1 id="sl-h1" className="sl-display sl-wordmark" data-rev style={{ '--chars': 14 }}>
                <Words parts={['Dein Haus.', '\n', { em: 'Selbst' }, 'gebaut.']} />
              </h1>
              <p className="sl-lede" data-rev>
                <Words parts={['Durchgeplanter Bungalow, Material mit Bauteilbuchstaben und eine 3D-Anleitung, die dich Wand für Wand durch den Bau führt.']} start={4} />
              </p>
              <div className="sl-hero-actions">
                <a className="sl-btn" href="#trailer" data-rev style={{ '--d': 2 }}>Trailer ansehen</a>
                <a className="sl-btn sl-btn--ghost" href="#ablauf" data-rev style={{ '--d': 3 }}>So funktioniert es</a>
                <a className="sl-btn sl-btn--ghost" href={asset('/app.html')} data-rev style={{ '--d': 4 }}>App öffnen</a>
              </div>
              <ul className="sl-straps" aria-label="Eckdaten">
                {['Eurocode 5', 'C24-Vollholz', 'Raster 62,5 cm', 'Holzrahmenbau'].map((s, i) => (
                  <li key={s} className="sl-mono" data-rev style={{ '--d': i + 5 }}>{s}</li>
                ))}
              </ul>
            </div>
            <PlaceholderTag>Visualisierung aus dem Revit-Modell · Foto folgt</PlaceholderTag>
            <span className="sl-scrollhint sl-mono" aria-hidden="true">Scrollen</span>
          </div>
        </section>

        {/* ── Trailer ── */}
        <section id="trailer" className="sl-band sl-band--dark sl-trailer" aria-labelledby="sl-h-trailer">
          <div className="sl-wrap">
            <h2 id="sl-h-trailer" className="sl-display sl-h2" data-rev>
              <Words parts={['Dein Haus in', { em: '48 Sekunden.' }]} />
            </h2>
            <Trailer />
            <p className="sl-trailer-note sl-mono">Mit Ton und Untertiteln · Bilder computergeneriert</p>
          </div>
        </section>

        {/* ── 2 Rahmen öffnet sich ── */}
        <section className="sl-stage sl-frame" data-stage="frame" data-dur="1700" aria-labelledby="sl-h-frame">
          <div className="sl-pin">
            <div className="sl-frame-img">
              <img src={asset('/landing/rohbau.jpg')} srcSet={`${asset('/landing/rohbau-1200.jpg')} 1000w, ${asset('/landing/rohbau.jpg')} 2000w`} sizes="100vw" alt="Rohbau: Holzrahmen mit ersten OSB-beplankten Außenwänden" loading="lazy" />
              <div className="sl-frame-scrim" aria-hidden="true" />
            </div>
            <div className="sl-frame-num" aria-hidden="true">21</div>
            <div className="sl-frame-cap">
              <Strap className="sl-kicker">Wand für Wand</Strap>
              <h2 id="sl-h-frame" className="sl-display sl-h2" data-rev>
                <Words parts={['Einundzwanzig Wände.', { em: 'Eine' }, 'Reihenfolge.']} />
              </h2>
              <p className="sl-lede" data-rev>
                <Words parts={['Jede Wand wird liegend vormontiert, aufgerichtet und befestigt. Die Reihenfolge kommt aus dem Modell, nicht aus dem Bauch.']} start={5} />
              </p>
            </div>
            <PlaceholderTag>Visualisierung · Rohbau mit OSB-Beplankung</PlaceholderTag>
          </div>
        </section>

        {/* ── 3 Iris ── */}
        <section className="sl-stage sl-iris" data-stage="iris" data-dur="1900" aria-labelledby="sl-h-iris">
          <div className="sl-pin">
            <div className="sl-iris-img">
              <img src={asset('/landing/haus-fertig.jpg')} srcSet={`${asset('/landing/haus-fertig-1200.jpg')} 1100w, ${asset('/landing/haus-fertig.jpg')} 2200w`} sizes="100vw" alt="Fertiger Bungalow mit Holzfassade" loading="lazy" />
            </div>
            <h2 id="sl-h-iris" className="sl-display sl-iris-h">
              <span>Am Ende steht <em className="sl-em">dein</em> Haus.</span>
            </h2>
            <div className="sl-iris-caps">
              <Strap>Bungalow · 1 Geschoss · 21 Wände</Strap>
              <Strap>Visualisierung, Dach vereinfacht · Foto folgt</Strap>
            </div>
          </div>
        </section>

        {/* ── 4 Bauablauf W1 ── */}
        <section className="sl-stage sl-log" data-stage="log" data-dur="16000" aria-labelledby="sl-h-log">
          <div className="sl-pin">
            <div className="sl-log-grid">
              <div className="sl-log-text">
                <Strap className="sl-kicker">Wand W1 · echtes Modell</Strap>
                <h2 id="sl-h-log" className="sl-display sl-h2" data-rev>
                  <Words parts={['Schritt für Schritt', { em: 'erklärt.' }]} />
                </h2>
                <ol className="sl-rows">
                  {W1_STEPS.map((s, i) => (
                    <li key={s.nr} className={`sl-row${i <= row ? ' is-lit' : ''}${i === row ? ' is-now' : ''}`}>
                      <span className="sl-mono sl-row-k">W1.{s.nr}</span>
                      <b>{s.title}</b>
                      <span className="sl-row-n">{s.note}</span>
                    </li>
                  ))}
                </ol>
              </div>
              <div className="sl-log-view">
                <W1Stage progressRef={w1Ref} />
                <Strap className="sl-log-cap">3D aus dem Revit-Export</Strap>
              </div>
            </div>
          </div>
        </section>

        {/* ── Ablauf ── */}
        <section id="ablauf" className="sl-band sl-band--light" aria-labelledby="sl-h-ablauf">
          <div className="sl-wrap">
            <Strap className="sl-kicker sl-kicker--dark" data-rev>Ablauf</Strap>
            <h2 id="sl-h-ablauf" className="sl-display sl-h2" data-rev>
              <Words parts={['Ein Modell.', { em: 'Alles' }, 'andere folgt.']} />
            </h2>
            <div className="sl-cols">
              {HOW.map((c, i) => (
                <article key={c.k} className="sl-col" data-rev style={{ '--d': i }}>
                  <span className="sl-mono sl-col-k">{c.k}</span>
                  <h3>{c.title}</h3>
                  <p>{c.text}</p>
                </article>
              ))}
            </div>
            <dl className="sl-facts">
              {FACTS.map((f, i) => (
                <div key={f.label} data-rev style={{ '--d': i }}>
                  <dt className="sl-display">{f.num}</dt>
                  <dd className="sl-mono">{f.label}</dd>
                </div>
              ))}
            </dl>
          </div>
        </section>

        {/* ── Pakete ── */}
        <section id="pakete" className="sl-band sl-band--sand" aria-labelledby="sl-h-pakete">
          <div className="sl-wrap">
            <Strap className="sl-kicker sl-kicker--dark" data-rev>Pakete</Strap>
            <h2 id="sl-h-pakete" className="sl-display sl-h2" data-rev>
              <Words parts={['Nimm, was du', { em: 'brauchst.' }]} />
            </h2>
            <p className="sl-note sl-mono" data-rev>Preise sind Platzhalter und folgen</p>
            <table className="sl-table">
              <thead>
                <tr><th scope="col" className="sl-mono">Paket</th><th scope="col" className="sl-mono">Enthalten</th><th scope="col" className="sl-mono">Preis</th></tr>
              </thead>
              <tbody>
                {PAKETE.map((p, i) => (
                  <tr key={p.name} data-rev style={{ '--d': i }}>
                    <th scope="row">{p.name}</th>
                    <td>{p.inhalt}</td>
                    <td className="sl-mono sl-price">{p.preis}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* ── FAQ ── */}
        <section id="faq" className="sl-band sl-band--light" aria-labelledby="sl-h-faq">
          <div className="sl-wrap sl-faq-wrap">
            <div>
              <Strap className="sl-kicker sl-kicker--dark" data-rev>Fragen</Strap>
              <h2 id="sl-h-faq" className="sl-display sl-h2" data-rev>
                <Words parts={['Gut zu', { em: 'wissen.' }]} />
              </h2>
            </div>
            <div className="sl-faq">
              {FAQ.map((f, i) => (
                <details key={f.q} open={open === i} data-rev style={{ '--d': i }}>
                  <summary onClick={(e) => { e.preventDefault(); setOpen(open === i ? -1 : i) }}>{f.q}</summary>
                  <p>{f.a}</p>
                </details>
              ))}
            </div>
          </div>
        </section>

        {/* ── Abschluss ── */}
        <section className="sl-band sl-band--dark sl-end" aria-labelledby="sl-h-end">
          <div className="sl-wrap">
            <h2 id="sl-h-end" className="sl-display sl-h2" data-rev>
              <Words parts={['Fang mit der', { em: 'ersten' }, 'Wand an.']} />
            </h2>
            <a className="sl-btn" href={asset('/app.html')} data-rev style={{ '--d': 2 }}>Anleitung W1 ansehen</a>
          </div>
        </section>
      </main>

      <footer className="sl-foot">
        <span className="sl-mono" data-rev>Build it yourself · Holzrahmenbau</span>
        <span className="sl-mono" data-rev style={{ '--d': 1 }}>Testseite · Bilder sind Visualisierungen aus dem Modell</span>
      </footer>
    </div>
  )
}
