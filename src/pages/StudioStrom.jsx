import { useEffect, useMemo, useState } from 'react'
import { loadExport } from '../data/biyExport'
import { huelle } from '../anim/studioPlaene2'
import { preise } from '../data/preise'
import Breadcrumb from '../components/ui/Breadcrumb'
import '../studio.css'

/** Elektroplan Gartenstudio (#studio-strom): Grundriss, Stromkreise, Aufgaben, Einkauf. Lage und Höhen kommen aus dem Export, Preise aus preise.js */
const L = 5000, B = 3750, T = 160, IN = T + 15
const KREIS = { dosen: ['Steckdosen', '#1D5FA8'], licht: ['Licht', '#B97A00'], zu: ['Kabel vom Haus', '#A23B22'] }
const cm = (mm) => `${Math.round(mm / 10)} cm`
const euro = (v) => `${v.toLocaleString('de-DE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} €`
const Y = (y) => B - y

/** Die Schrittseite öffnet den gemerkten Schritt: auf GA.03 stellen (gleicher Speicher wie StudioGuide) */
const merkeSchritt = () => { try { const d = JSON.parse(localStorage.getItem('biy-studio-v1')) || {}; localStorage.setItem('biy-studio-v1', JSON.stringify({ ...d, abschnitt: { ...d.abschnitt, 'gs-ga': { ...d.abschnitt?.['gs-ga'], schritt: 'GA.03', bereich: 'schritt' } } })) } catch { /* dann öffnet sich der erste Schritt */ } }
/** Was gekauft wird: Materialcode, Name, Packungen, Menge in Worten */
const EINKAUF = [
  ['SD-AP-2F', 'Doppelsteckdose, Aufputz', 5, '5 Stück'], ['SCH-AP-1F', 'Lichtschalter, Aufputz', 1, '1 Stück'], ['LED-1200', 'LED-Leuchte, 120 cm', 2, '2 Stück'],
  ['UV-AP-12', 'Kleinverteiler mit FI-Schalter und 2 Sicherungen', 1, '1 Satz'], ['SLK-20x55', 'Sockelkanal', 8, '8 × 2 m'], ['KKA-60x60', 'Großer Kabelkanal zum Verteiler', 1, '1 × 2 m'],
  ['KKA-15x30', 'Kleiner Kabelkanal fürs Licht', 3, '3 × 2 m'], ['NYM-J-3x2.5', 'Kabel NYM-J 3 × 2,5 für die Dosen', 2, '2 × 10 m'], [null, 'Kabel NYM-J 3 × 1,5 fürs Licht', 1, '1 × 10 m', 9.44],
  ['KONV-1500', 'Heizgerät 1.500 W mit Stecker', 1, '1 Stück'],
]

function Plan({ t, an }) {
  const sicht = (k) => (an === 'alle' || an === k ? 1 : 0.13)
  const linie = (b) => b.teile.zyl.filter((z) => Math.hypot(z[3] - z[0], z[4] - z[1]) > 5)
  const offen = (q, i) => { // Tür oder Fenster als helle Lücke mit Glasstrich
    const vorn = q.y < T
    return vorn ? <g key={i}><rect x={q.x0} y={Y(T)} width={q.x1 - q.x0} height={T} fill="#fff" /><path d={`M${q.x0} ${Y(T / 2)}H${q.x1}`} stroke="#5D8299" strokeWidth="36" /><text x={q.x} y={Y(-190)} className="ssp-k">Tür</text></g>
      : <g key={i}><rect x={L - T} y={Y(q.y1)} width={T} height={q.y1 - q.y0} fill="#fff" /><path d={`M${L - T / 2} ${Y(q.y1)}V${Y(q.y0)}`} stroke="#5D8299" strokeWidth="36" /><text x={L + 130} y={Y(q.y)} className="ssp-k" transform={`rotate(90 ${L + 130} ${Y(q.y)})`}>Fenster</text></g>
  }
  const nr = (x, y, n, f) => <g><circle cx={x} cy={Y(y)} r="135" fill={f} /><text x={x} y={Y(y) + 64} className="ssp-n">{n}</text></g>
  const dose = (q) => { const s = q.x < 400 ? [250, 0] : q.x > L - 400 ? [-250, 0] : [0, -250]; return [q.x + s[0], q.y + s[1]] }
  return (
    <svg className="ssp" viewBox="-90 -90 5340 4200" role="img" aria-label="Grundriss des Studios mit allen Dosen, Leuchten und Kabelwegen">
      <rect x="0" y="0" width={L} height={B} fill="#6B5A48" /><rect x={T} y={T} width={L - 2 * T} height={B - 2 * T} fill="#fff" />
      {t.offen.map(offen)}
      <g opacity={sicht('dosen')} stroke={KREIS.dosen[1]} fill="none" strokeWidth="38">{t.kDosen.flatMap((b) => linie(b).map((z, i) => <path key={b.id + i} d={`M${z[0]} ${Y(z[1])}L${z[3]} ${Y(z[4])}`} strokeLinecap="round" />))}</g>
      <g opacity={sicht('licht')} stroke={KREIS.licht[1]} fill="none" strokeWidth="38">{t.kLicht.flatMap((b) => linie(b).map((z, i) => <path key={b.id + i} d={`M${z[0]} ${Y(z[1])}L${z[3]} ${Y(z[4])}`} strokeDasharray="110 70" />))}</g>
      <path opacity={sicht('zu')} d={`M${t.uv.x} ${B + 330}V${Y(IN + 30)}`} stroke={KREIS.zu[1]} strokeWidth="46" />
      <g opacity={sicht('dosen')}>{t.dosen.map((q, i) => <g key={q.b.id}><rect x={q.x0} y={Y(q.y1)} width={q.x1 - q.x0} height={q.y1 - q.y0} fill={KREIS.dosen[1]} />{nr(...dose(q), i + 1, KREIS.dosen[1])}</g>)}
        <rect x={t.hz.x0} y={Y(t.hz.y1)} width={t.hz.x1 - t.hz.x0} height={t.hz.y1 - t.hz.y0} fill="#EBD9CF" stroke="#A23B22" strokeWidth="18" /><text x={t.hz.x0 - 60} y={Y(t.hz.y0) - 20} className="ssp-t" textAnchor="end">Heizung</text></g>
      <g opacity={sicht('licht')}>{t.licht.map((q, i) => <g key={q.b.id}><rect x={q.x0} y={Y(q.y1)} width={q.x1 - q.x0} height={q.y1 - q.y0} fill="#FFE9AE" stroke={KREIS.licht[1]} strokeWidth="22" /><text x={q.x} y={Y(q.y1) - 70} className="ssp-t">Leuchte {i + 1}</text></g>)}
        <rect x={t.ls.x0} y={Y(t.ls.y1)} width={t.ls.x1 - t.ls.x0} height={t.ls.y1 - t.ls.y0} fill={KREIS.licht[1]} /><text x={t.ls.x - 130} y={Y(t.ls.y1) - 190} className="ssp-t" textAnchor="end">Schalter</text><path d={`M${t.ls.x - 110} ${Y(t.ls.y1) - 170}L${t.ls.x} ${Y(t.ls.y1) - 20}`} stroke="#2C1A0E" strokeWidth="12" /></g>
      <rect x={t.uv.x0} y={Y(t.uv.y1)} width={t.uv.x1 - t.uv.x0} height={t.uv.y1 - t.uv.y0} fill="#2C1A0E" /><text x={t.uv.x + 280} y={Y(t.uv.y1) - 90} className="ssp-t">Verteiler</text>
    </svg>
  )
}

export default function StudioStrom({ onProjekte, onBack, onSchritt }) {
  const [exp, setExp] = useState(null), [fehler, setFehler] = useState(false), [an, setAn] = useState('alle')
  useEffect(() => { loadExport('/data/gartenstudio/biy-export.json').then(setExp, () => setFehler(true)) }, [])
  const t = useMemo(() => {
    if (!exp) return null
    const w = (r, f = () => true) => exp.bauteile.filter((b) => b.rolle === r && f(b)), h = (r) => w(r).map((b) => huelle(b, exp))
    return { dosen: h('EST').sort((a, b) => a.b.id.localeCompare(b.b.id)), licht: h('ELL').sort((a, b) => a.x - b.x), uv: h('EUV')[0], ls: h('ESL')[0], hz: h('EHZ')[0], offen: h('FEN'),
      kDosen: w('EKA', (b) => /^NYM-J-3x2/.test(b.material)), kLicht: w('EKA', (b) => /3x1/.test(b.material)) }
  }, [exp])
  const hoch = (q) => cm(q.z0)
  const ort = (q) => (q.x < 400 ? `linke Wand, ${cm(q.y - IN)} von der Türwand` : q.x > L - 400 ? `rechte Wand, ${cm(q.y - IN)} von der Türwand` : `Rückwand, ${cm(q.x - IN)} von links`)
  const posten = EINKAUF.map(([k, name, n, menge, fest]) => { const p = k && preise[k]; return { name, menge, url: p?.url, summe: n * (fest ?? p.preis) } }), summe = posten.reduce((a, p) => a + p.summe, 0)
  return (
    <section className="page-shell mn-page mx-page">
      <header className="mn-header">
        <Breadcrumb items={[{ label: 'Projekte', onClick: onProjekte }, { label: 'Gartenstudio', onClick: onBack }, { label: 'Elektroplan' }]} />
        <h1 className="mn-h1">Elektroplan</h1>
        <p className="mn-subtitle">Fünf Doppelsteckdosen, zwei Leuchten, eine Heizung. Alle Leitungen laufen sichtbar in Kanälen, damit die Wände luftdicht bleiben.</p>
      </header>
      <div className="sgu sst">
      {fehler && <p role="alert">Der Plan konnte nicht geladen werden. Bitte die Seite neu laden.</p>}
      {t && <>
        <div className="sst-wahl" role="group" aria-label="Im Plan zeigen">
          <button type="button" aria-pressed={an === 'alle'} onClick={() => setAn('alle')}>Alles</button>
          {Object.entries(KREIS).map(([k, [n, f]]) => <button key={k} type="button" aria-pressed={an === k} onClick={() => setAn(k)}><i style={{ background: f }} />{n}</button>)}
        </div>
        <Plan t={t} an={an} />
        <h2>Wo genau</h2>
        <table><thead><tr><th>Gerät</th><th>Platz</th><th>Unterkante</th></tr></thead><tbody>
          {t.dosen.map((q, i) => <tr key={q.b.id}><td>Dose {i + 1}</td><td>{ort(q)}</td><td>{hoch(q)}</td></tr>)}
          <tr><td>Schalter</td><td>Türwand, {cm(L - IN - t.ls.x)} von rechts</td><td>{hoch(t.ls)}</td></tr>
          <tr><td>Verteiler</td><td>Türwand, {cm(L - IN - t.uv.x)} von rechts</td><td>{hoch(t.uv)}</td></tr>
          <tr><td>Heizung</td><td>rechte Wand, unter dem Fenster</td><td>{hoch(t.hz)}</td></tr>
          <tr><td>Leuchten</td><td>unter den Sparren, quer in Raummitte</td><td>{hoch(t.licht[0])}</td></tr>
        </tbody></table>
        <p className="sst-klein">Abstände gemessen von der fertigen Wand bis zur Mitte des Geräts, Höhen ab Boden.</p>
      </>}

      <h2>Stromkreise</h2>
      <ol className="sst-kette">
        <li><b>Haus</b><span>Eigene Sicherung 16 A, nur fürs Studio</span></li>
        <li><b>Erdkabel</b><span>Im Leerrohr, 60 cm tief, mit Warnband darüber</span></li>
        <li><b>FI-Schalter im Studio</b><span>40 A, 30 mA. Schützt Menschen vor einem Stromschlag</span></li>
        <li><b>Sicherung 1, 16 A</b><span>Alle fünf Steckdosen und die Heizung, Kabel 3 × 2,5</span></li>
        <li><b>Sicherung 2, 10 A</b><span>Beide Leuchten, Kabel 3 × 1,5. Löst Sicherung 1 aus, bleibt das Licht an</span></li>
      </ol>
      <div className="sst-merk"><h3>Wo es knapp wird</h3>
        <p>Eine 16-A-Leitung schafft rund 3.700 W. Heizung (1.500 W), Wasserkocher (2.000 W) und Computer (300 W) gleichzeitig sind schon 3.800 W. Dann kann die Sicherung auslösen.</p>
        <p><b>Empfehlung:</b> das Erdkabel gleich mit fünf statt drei Adern kaufen (5 × 2,5). Das kostet rund 0,80 € je Meter mehr. Heizung und Steckdosen können dann auf getrennten Leitungen laufen, auch eine Klimaanlage später. Im Verteiler sitzt dann ein vierpoliger FI-Schalter. Nachträglich müsstet ihr den Graben zwar nicht öffnen, aber das ganze Kabel tauschen.</p></div>

      <h2>Wer macht was</h2>
      <div className="sst-zwei">
        <div><h3>Ihr</h3><ul><li>Graben, Leerrohr, Sand und Warnband</li><li>Kanäle anschrauben</li><li>Dosen, Schalter, Leuchten und Verteiler befestigen</li><li>Kabel einlegen, an jedem Gerät 20 cm Überlänge</li><li>Nach der Prüfung die Deckel aufdrücken</li></ul></div>
        <div><h3>Elektrofachkraft</h3><ul><li>Vorher: Plan, Kabelquerschnitt und Erdung festlegen</li><li>Alle Adern anklemmen</li><li>Verteiler bestücken, Leitung im Haus anschließen</li><li>Messen, einschalten, Prüfprotokoll übergeben</li></ul></div>
      </div>
      <p className="sst-klein">Fragt sie vor dem Kauf. Viele Betriebe schließen nur an, was sie vorher gesehen haben. Ab etwa 25 m Abstand zum Haus kann ein dickeres Kabel nötig sein.</p>

      <h2>Was es kostet</h2>
      <table className="sst-geld"><tbody>
        {posten.map((p) => <tr key={p.name}><td>{p.url ? <a href={p.url} target="_blank" rel="noreferrer">{p.name}</a> : p.name}</td><td>{p.menge}</td><td>{euro(p.summe)}</td></tr>)}
      </tbody><tfoot><tr><td>Material im Studio</td><td /><td>rund {Math.round(summe / 10) * 10} €</td></tr></tfoot></table>
      <p>Dazu kommen das Erdkabel mit 1,50 € je Meter (fünf Adern 2,30 €), Leerrohr und Warnband mit geschätzt 1,70 € je Meter sowie die Elektrofachkraft mit geschätzt 300 bis 600 €.</p>

      <h2>Günstig vorbereiten</h2>
      <ul className="sst-liste"><li><b>Zweites Leerrohr für Internet.</b> Liegt der Graben offen, kostet es nur das Rohr. Strom und Netzwerk gehören in getrennte Rohre.</li><li><b>Licht und Steckdose außen.</b> Sind noch nicht geplant. Sagt es der Elektrofachkraft vor dem Bohren, denn jede Durchführung muss luftdicht verklebt werden.</li></ul>
      <button type="button" className="sgu-extra" onClick={() => { merkeSchritt(); onSchritt() }}><b>Zum Arbeitsschritt</b><small>Sockelkanal, Steckdosen und Licht, Handgriff für Handgriff</small></button>
      <p className="sgu-entwurf"><strong>Entwurf:</strong> Der Plan ersetzt keine Fachplanung. Was eingebaut wird, entscheidet die Elektrofachkraft. Preise brutto, zum Teil von ähnlichen Produkten.</p>
      </div>
    </section>
  )
}
