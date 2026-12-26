/**
 * Bildkarten mit Hover-Reveal: die Karte unter der Maus (oder mit Tastaturfokus) tritt hervor,
 * die übrigen treten leicht zurück (kleiner, blasser, unscharf).
 *
 * Portiert vom Tailwind/shadcn-Vorbild „HoverRevealCards“ (21st.dev) auf das eigene CSS der App
 * (Klassen `hr-*` in styles.css) – kein Tailwind/TypeScript nötig.
 *
 * items: { id, title, subtitle, imageUrl?, visual?, imagePosition?, imageFit?, action?, kicker?, meta?, badge?, stand?, hinweis?, price?, locked?, disabled? }
 *  - imageUrl: Hintergrundbild (cover). visual: eigenes React-Element statt Bild (z. B. Grundriss-SVG)
 *  - kicker: große Ordnungszahl oben links, badge: kleines Etikett oben rechts
 *  - stand: Baustand der Anleitung (fertig/teilweise/offen), färbt das Etikett. hinweis: was noch fehlt
 *  - meta: Zeile unter dem Titel, price: Preis rechts unten, locked: Schloss + „Freischalten“
 * onSelect(item): Klick oder Enter/Leertaste.
 */

function LockGlyph() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="3" y="11" width="18" height="11" rx="2" />
      <path d="M7 11V7a5 5 0 0 1 10 0v4" />
    </svg>
  )
}

function ArrowGlyph() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <path d="M3 8h10M9 4l4 4-4 4" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

export default function HoverRevealCards({ items, onSelect, className = '', cardClassName = '', size = 'md', label }) {
  return (
    <ul className={`hr-grid hr-grid--${size} ${className}`.trim()} aria-label={label}>
      {items.map((item) => (
        <li key={item.id} className="hr-cell">
          <button
            type="button"
            className={`hr-card${item.locked ? ' hr-card--locked' : ''}${item.disabled ? ' hr-card--disabled' : ''} ${cardClassName}`.trim()}
            onClick={() => !item.disabled && onSelect && onSelect(item)}
            aria-disabled={item.disabled || undefined}
            aria-label={[item.subtitle, item.title, item.badge, item.meta, item.hinweis, item.locked ? 'gesperrt' : null].filter(Boolean).join(', ')}
          >
            {item.visual
              ? <span className="hr-visual" aria-hidden="true">{item.visual}</span>
              : <span className={`hr-image${item.imageFit === 'contain' ? ' hr-image--contain' : ''}`} aria-hidden="true" style={{ backgroundImage: `url(${item.imageUrl})`, backgroundPosition: item.imagePosition || 'center', backgroundSize: item.imageFit || 'cover' }} />}
            <span className="hr-shade" aria-hidden="true" />

            {item.kicker && <span className="hr-kicker" aria-hidden="true">{item.kicker}</span>}
            {(item.badge || item.locked) && (
              <span className={`hr-badge${item.locked ? ' hr-badge--locked' : item.stand ? ` bs-stand bs-stand--${item.stand}` : ''}`} aria-hidden="true">
                {item.locked && <LockGlyph />}{item.badge}
              </span>
            )}

            <span className="hr-content">
              <span className="hr-subtitle">{item.subtitle}</span>
              <span className="hr-title">{item.title}</span>
              {item.meta && <span className="hr-meta">{item.meta}</span>}
              {item.hinweis && <span className="hr-hinweis">{item.hinweis}</span>}
              <span className="hr-foot">
                {item.price && <span className="hr-price">€ {item.price}</span>}
                {!item.disabled && <span className="hr-go">
                  {item.locked ? 'Freischalten' : (item.action || 'Öffnen')}
                  <ArrowGlyph />
                </span>}
              </span>
            </span>
          </button>
        </li>
      ))}
    </ul>
  )
}
