import { Fragment, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import StudioZeichnung from '../components/StudioZeichnung'
import StudioSzene from '../components/StudioSzene'
import { dauerText, studioSchritt } from '../data/studioSchritt'
import { merkeStand, schrittKey, setzeErledigt, useFortschritt } from '../utils/fortschritt'
import '../studio.css'

/**
 * Schrittseite des Gartenstudios (Entwurf vom 27.12.2026, Runde 3): ein Bild, eine Liste der Handgriffe, ein „Weiter“.
 * Das Haus nutzt weiter GuidePage. Handgriffe kommen aus der Animation, Zeichnungen aus den Blättern (src/data/studioSchritt.js).
 */
const KEY = 'biy-studio-v1'
const LEER = { abschnitt: {}, schritt: {}, haken: {} }
const lade = () => { try { return { ...LEER, ...JSON.parse(localStorage.getItem(KEY)) } } catch { return LEER } }
const sichere = (d) => { try { localStorage.setItem(KEY, JSON.stringify(d)) } catch { /* ohne Speicher gilt der Stand bis zum Schließen */ } }

/** „(AQ)“ im Text wird zum Buchstaben wie auf dem Aufkleber */
const mitBuchstaben = (text) => text.split(/(\([A-Z]{1,2}\))/g).map((t, i) => (/^\([A-Z]{1,2}\)$/.test(t) ? <span key={i} className="sg-b">{t.slice(1, -1)}</span> : <Fragment key={i}>{t}</Fragment>))
const euro = (v) => `${v.toLocaleString('de-DE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} €`

function useMedien(frage) {
  const [an, setAn] = useState(() => window.matchMedia(frage).matches)
  useEffect(() => {
    const m = window.matchMedia(frage), auf = () => setAn(m.matches)
    m.addEventListener('change', auf)
    return () => m.removeEventListener('change', auf)
  }, [frage])
  return an
}

function Haken({ an, onClick, children }) {
  return <button type="button" className="sg-zeile sg-pruef" role="checkbox" aria-checked={an} onClick={onClick}><span className="sg-kasten">{an ? '✓' : ''}</span>{children}</button>
}

export default function StudioGuide({ module, onBack }) {
  const exp = module.steps[0].plan.source.exp
  const [d, setD] = useState(lade)
  const { erledigt } = useFortschritt()
  const merken = (f) => setD((alt) => { const neu = f(alt); sichere(neu); return neu })

  const ab = d.abschnitt[module.id] || {}
  const sIdx = Math.max(0, module.steps.findIndex((s) => s.id === ab.schritt))
  const bereich = ab.bereich || 'schritt', art = ab.art || 'mass'
  const setzeAb = (neu) => merken((a) => ({ ...a, abschnitt: { ...a.abschnitt, [module.id]: { ...a.abschnitt[module.id], ...neu } } }))

  const st = module.steps[sIdx]
  const s = useMemo(() => studioSchritt(exp, st.id), [exp, st.id])
  const n = s.handgriffe.length
  const fertig = !!erledigt[schrittKey(module, st)]
  const pos = d.schritt[s.id] || {}
  const nr = Math.min(pos.nr || 0, n - 1), max = fertig ? n : pos.max || 0
  const hg = s.handgriffe[nr], letzter = nr === n - 1
  const hakenAn = (k) => !!d.haken[`${s.id}|${k}`]
  const hake = (k) => merken((a) => ({ ...a, haken: { ...a.haken, [`${s.id}|${k}`]: !a.haken[`${s.id}|${k}`] } }))
  const offen = hg.pruefen.filter((p) => !hakenAn(p)).length

  const [spielZahl, setSpielZahl] = useState(0)
  const [war3d, setWar3d] = useState(false)
  const in3d = art === '3d' || !hg.bild
  useEffect(() => { if (in3d && bereich === 'schritt') setWar3d(true) }, [in3d, bereich])
  const maus = useMedien('(pointer: fine)'), flach = useMedien('(orientation: landscape) and (max-height: 520px)')
  const liste = useRef(null), dialog = useRef(null)

  // Der vorige Handgriff bleibt sichtbar, im flachen Querformat steht der aktuelle ganz oben
  useLayoutEffect(() => {
    const a = liste.current?.querySelector('.ist-dran')
    if (a) liste.current.scrollTop = (flach ? a : a.previousElementSibling || a).offsetTop
  }, [s.id, nr, bereich, flach])
  useEffect(() => {
    merkeStand(module.id, { bereich: 'schritte', schritt: schrittKey(module, st), alle: module.steps.map((q) => schrittKey(module, q)), titel: st.title, no: st.no, modulTitel: module.title }, true)
  }, [module, st])

  const geheZu = (i, neuMax) => merken((a) => ({ ...a, schritt: { ...a.schritt, [s.id]: { nr: i, max: Math.max(a.schritt[s.id]?.max || 0, neuMax ?? 0) } } }))
  const oeffne = (i) => { setzeAb({ schritt: module.steps[i].id, bereich: 'schritt' }); dialog.current?.close() }
  const weiter = () => {
    if (!letzter) { setSpielZahl((z) => z + 1); geheZu(nr + 1, nr + 1); return }
    if (offen) {
      const o = liste.current.querySelector('.sg-pruef[aria-checked=false]')
      o.scrollIntoView({ block: 'center' }); o.focus({ preventScroll: true }); return
    }
    geheZu(0, n); setzeErledigt(schrittKey(module, st), true)
    if (sIdx < module.steps.length - 1) setzeAb({ schritt: module.steps[sIdx + 1].id }); else onBack()
  }
  const begonnen = nr > 0 || max > 0
  const zweit = s.personen === 1 ? 'allein' : 'zu zweit'
  const kurz = (q) => { const m = exp.schritte.find((x) => x.id === q.id).montage || {}; return dauerText(m.zeit_min || 0) }
  const fertigText = sIdx < module.steps.length - 1 ? `Weiter zu Schritt ${sIdx + 2}` : 'Abschnitt fertig'

  return (
    <div className="sg">
      <header className="sg-kopf">
        <button type="button" className="sg-zurueck" onClick={onBack} aria-label="Zurück zur Übersicht des Studios">
          <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M15 5l-7 7 7 7" /></svg>
        </button>
        <div className="sg-titel">
          <h1>{s.titel}</h1>
          <div className="sg-schritte" role="group" aria-label="Schritte">
            {module.steps.length > 1 && <button type="button" className="sg-pfeil" aria-label="Vorheriger Schritt" disabled={!sIdx} onClick={() => oeffne(sIdx - 1)}><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M15 5l-7 7 7 7" /></svg></button>}
            <button type="button" className="sg-wo" aria-haspopup="dialog" onClick={() => dialog.current.showModal()}>
              <i>{module.steps.length > 1 ? `Schritt ${sIdx + 1} von ${module.steps.length}` : module.title}<span aria-hidden="true"> ▾</span></i>
              <small>{fertig ? 'fertig' : begonnen ? `Handgriff ${nr + 1} von ${n}` : `${dauerText(s.minuten)} · ${zweit}`}</small>
            </button>
            {module.steps.length > 1 && <button type="button" className="sg-pfeil" aria-label="Nächster Schritt" disabled={sIdx >= module.steps.length - 1} onClick={() => oeffne(sIdx + 1)}><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M9 5l7 7-7 7" /></svg></button>}
          </div>
        </div>
        <nav aria-label="Bereiche">
          {[['schritt', 'Handgriffe'], ['material', 'Material'], ['werkzeug', 'Werkzeug']].map(([k, t]) => (
            <button key={k} type="button" aria-current={bereich === k ? 'page' : undefined} onClick={() => setzeAb({ bereich: k })}>{t}</button>
          ))}
        </nav>
      </header>

      <main className="sg-schritt" hidden={bereich !== 'schritt'}>
        <div className="sg-bild">
          <div className="sg-leiste">
            <div className="sg-wahl" role="group" aria-label="Ansicht">
              <button type="button" aria-pressed={!in3d} disabled={!hg.bild} onClick={() => setzeAb({ art: 'mass' })}>Maße</button>
              <button type="button" aria-pressed={in3d} onClick={() => setzeAb({ art: '3d' })}>3D</button>
            </div>
          </div>
          {bereich === 'schritt' && !in3d && (
            <StudioZeichnung zeichnung={s.zeichnung} texte={s.texte} feld={hg.bild.feld} rand={hg.bild.rand} allein={hg.bild.allein} label={`Zeichnung: ${hg.titel}`} knoepfe={maus} />
          )}
          {war3d && <StudioSzene source={st.animation.source} schritt={s.id} nr={nr} spielZahl={spielZahl} sichtbar={in3d && bereich === 'schritt'} label={`3D: ${hg.titel}`} />}
          {!in3d && hg.bild.titel && <p className="sg-legende"><b>{hg.bild.titel.t}</b>{hg.bild.titel.sub && ` ${hg.bild.titel.sub}`}</p>}
          {in3d && hg.nur3d && <p className="sg-legende sg-legende--oben">{hg.nur3d}</p>}
        </div>
        <div className="sg-liste" ref={liste}>
          {s.handgriffe.map((h, i) => (i !== nr ? (
            <button key={i} type="button" className={`sg-hg${i < max ? ' ist-fertig' : ''}`} onClick={() => geheZu(i)}>
              <span className="sg-nr">{i < max ? '✓' : i + 1}</span><b>{h.titel}</b>
            </button>
          ) : (
            <section key={i} className="sg-hg ist-dran" aria-current="step">
              <span className="sg-nr">{i + 1}</span>
              <div>
                <h2>{h.titel}</h2>
                <p>{mitBuchstaben(h.text)}</p>
                {h.tipps && <div className="sg-tipps"><strong>{h.tipps.kopf}</strong><ul>{h.tipps.punkte.map((t) => <li key={t}>{t}</li>)}</ul></div>}
                {h.achtung && <p className="sg-achtung"><strong>Achtung:</strong> {h.achtung}</p>}
                {h.pruefen.map((t) => <Haken key={t} an={hakenAn(t)} onClick={() => hake(t)}>{t}</Haken>)}
              </div>
            </section>
          )))}
          {sIdx < module.steps.length - 1 && (
            <button type="button" className="sg-danach" onClick={() => oeffne(sIdx + 1)}>
              <span className="sg-t"><small>{`Danach: Schritt ${sIdx + 2} von ${module.steps.length}`}</small><b>{module.steps[sIdx + 1].title}</b></span>
              <span aria-hidden="true">→</span>
            </button>
          )}
        </div>
        <footer className="sg-fuss">
          <button type="button" className="sg-neben" disabled={!nr} onClick={() => { setSpielZahl((z) => z + 1); geheZu(nr - 1) }}>Zurück</button>
          <button type="button" className="sg-haupt" onClick={weiter}>{!letzter ? 'Weiter' : offen ? `Noch ${offen} zu prüfen` : fertigText}</button>
        </footer>
      </main>

      {bereich === 'material' && <Material module={module} s={s} nr={sIdx} haken={hakenAn} hake={hake} ganz={!!ab.einkauf} setGanz={(v) => setzeAb({ einkauf: v })} tools={st.tools}
        knopf={begonnen ? `Zurück zu Handgriff ${nr + 1}` : 'Weiter zum Werkzeug'} onKnopf={() => setzeAb({ bereich: begonnen ? 'schritt' : 'werkzeug' })} />}
      {bereich === 'werkzeug' && <Werkzeug module={module} st={st} nr={sIdx} haken={hakenAn} hake={hake} ganz={!!ab.alleWerkzeuge} setGanz={(v) => setzeAb({ alleWerkzeuge: v })}
        knopf={begonnen ? `Zurück zu Handgriff ${nr + 1}` : 'Alles da, los geht’s'} onKnopf={() => setzeAb({ bereich: 'schritt' })} />}

      <dialog className="sg-dialog" ref={dialog} aria-labelledby="sg-dt" onClick={(e) => { if (e.target === dialog.current) dialog.current.close() }}>
        <h2 id="sg-dt">{module.title}</h2>
        <div className="sg-dialog-liste">
          {module.steps.map((q, i) => {
            const ok = !!erledigt[schrittKey(module, q)]
            return (
              <button key={q.id} type="button" className={`sg-zeile${ok ? ' ist-fertig' : ''}`} aria-current={i === sIdx ? 'step' : undefined} onClick={() => oeffne(i)}>
                <span className="sg-nr">{ok ? '✓' : i + 1}</span><span className="sg-t"><b>{q.title}</b><small>{ok ? 'fertig' : i === sIdx && begonnen ? `Handgriff ${nr + 1} von ${n}` : kurz(q)}</small></span>
              </button>
            )
          })}
        </div>
        <p className="sg-entwurf">Entwurf: Die Statik ist vorläufig und nicht geprüft. Bitte noch nicht danach bauen.</p>
        {fertig && <button type="button" className="sg-neben" onClick={() => { setzeErledigt(schrittKey(module, st), false); merken((a) => ({ ...a, schritt: { ...a.schritt, [s.id]: { nr: 0, max: 0 } } })); dialog.current.close() }}>Diesen Schritt wieder öffnen</button>}
        <button type="button" className="sg-haupt" onClick={() => dialog.current.close()}>Schließen</button>
      </dialog>
    </div>
  )
}

const Filter = ({ ganz, setGanz, a, b }) => (
  <div className="sg-filter" role="group" aria-label="Umfang">
    <button type="button" aria-pressed={!ganz} onClick={() => setGanz(false)}>{a}</button>
    <button type="button" aria-pressed={ganz} onClick={() => setGanz(true)}>{b}</button>
  </div>
)
const KLEIN = /^Kleinmaterial: /

function Material({ module, s, nr, haken, hake, ganz, setGanz, tools, knopf, onKnopf }) {
  const je = new Map(module.materials.map((m) => [m.key, m]))
  const bild = (k) => <span className="sg-foto">{je.get(k) && <img src={je.get(k).icon} alt="" />}</span>
  const teil = (k, name, sub, menge, i) => (
    <Haken key={`${k}${i}`} an={haken(`m${k}${name}${sub}`)} onClick={() => hake(`m${k}${name}${sub}`)}>
      {bild(k)}<span className="sg-t"><b><span className="sg-b">{k}</span> {name}</b>{sub && <small>{sub}</small>}</span><span className="sg-menge">{menge && (/^\d+$/.test(menge) ? `${menge} ×` : menge)}</span>
    </Haken>
  )
  const klein = tools.filter((t) => KLEIN.test(t.name)).map((t) => t.name.replace(KLEIN, ''))
  const gruppen = [['Hölzer, Platten, Bahnen', s.paket.zeilen.map(([k, name, mass, lang, stk], i) => teil(k, name, [mass && (/\d$/.test(mass) ? `${mass} cm` : mass), lang].filter(Boolean).join(', '), stk, i))],
    ['Schrauben und Zubehör', s.paket.zubehoer.map(([k, name, stk], i) => teil(k, name.replace(' (habt ihr schon)', ''), / \(habt ihr schon\)$/.test(name) ? 'habt ihr schon' : '', stk, i))],
    ['Kleinmaterial', klein.map((t) => <Haken key={t} an={haken(`k${t}`)} onClick={() => hake(`k${t}`)}><span className="sg-t"><b>{t}</b></span></Haken>)]].filter(([, l]) => l.length)
  const summe = module.materials.reduce((a, m) => a + (m.totalValue || 0), 0)
  return (
    <main className="sg-seite">
      <div className="sg-liste">
        <Filter ganz={ganz} setGanz={setGanz} a={module.steps.length > 1 ? `Bereitlegen für Schritt ${nr + 1}` : 'Bereitlegen'} b="Einkauf ganzer Abschnitt" />
        {!ganz && gruppen.map(([t, l]) => <Fragment key={t}><h2>{t}</h2>{l}</Fragment>)}
        {!ganz && s.paketHinweise.map((l) => <div key={l.kopf} className="sg-tipps"><strong>{l.kopf}</strong><ul>{l.punkte.map((t) => <li key={t}>{t}</li>)}</ul></div>)}
        {ganz && module.materials.map((m) => {
          const maß = /^[A-Z0-9]+(-[A-Z0-9x]+)+$/i.test(m.dimension || '') && !/\s/.test(m.dimension) ? '' : m.dimension
          const link = m.angebot?.url && m.preisStufe !== 'enthalten' ? m.angebot : null
          return (
            <div key={m.key} className="sg-zeile">
              {bild(m.key)}
              <span className="sg-t"><b><span className="sg-b">{m.key}</span> {m.name}</b>{maß && <small>{maß}</small>}
                {link && <small><a href={link.url} target="_blank" rel="noreferrer">{link.keinErsatz ? 'Vergleichspreis' : 'Angebot'}{link.haendler ? ` bei ${link.haendler}` : ''}</a></small>}</span>
              <span className="sg-menge">{m.lfm && m.qty < 2 ? `${m.lfm.toLocaleString('de-DE')} m` : `${m.qty.toLocaleString('de-DE')} ×`}<small>{m.totalValue ? m.total : { enthalten: 'im Paket dabei', 'kein Kauf': 'habt ihr schon' }[m.price] || m.price}</small></span>
            </div>
          )
        })}
        {ganz && <div className="sg-summe"><span>Zusammen</span><span>≈ {euro(summe)}</span></div>}
        {ganz && <p className="sg-klein-text">Brutto, ohne Fracht und Verschnitt. Preise mit ≈ sind Richtwerte oder von vergleichbaren Produkten.</p>}
      </div>
      <footer className="sg-fuss"><button type="button" className="sg-haupt" onClick={onKnopf}>{knopf}</button></footer>
    </main>
  )
}

function Werkzeug({ module, st, nr, haken, hake, ganz, setGanz, knopf, onKnopf }) {
  const echte = (l) => l.filter((t) => !KLEIN.test(t.name))
  const wo = (t) => module.steps.flatMap((q, i) => (q.tools.some((x) => x.id === t.id) ? [i + 1] : []))
  return (
    <main className="sg-seite">
      <div className="sg-liste">
        {module.steps.length > 1 && <Filter ganz={ganz} setGanz={setGanz} a={`Für Schritt ${nr + 1}`} b="Ganzer Abschnitt" />}
        {ganz && module.steps.length > 1
          ? echte(module.tools).map((t) => { const l = wo(t); return <div key={t.id} className="sg-zeile"><span className="sg-t"><b>{t.name}</b>{t.zweck && <small>{t.zweck}</small>}</span><span className="sg-menge"><small>{l.length === module.steps.length ? 'alle Schritte' : `Schritt ${l.join(', ')}`}</small></span></div> })
          : echte(st.tools).map((t) => <Haken key={t.id} an={haken(`w${t.id}`)} onClick={() => hake(`w${t.id}`)}><span className="sg-t"><b>{t.name}</b>{t.zweck && <small>{t.zweck}</small>}</span></Haken>)}
      </div>
      <footer className="sg-fuss"><button type="button" className="sg-haupt" onClick={onKnopf}>{knopf}</button></footer>
    </main>
  )
}
