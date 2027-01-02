/** Pfad über dem Seitentitel: Projekte / Gartenstudio / … */
export default function Breadcrumb({ items }) {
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
