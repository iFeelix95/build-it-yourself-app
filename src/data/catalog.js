import { asset } from '../utils/asset'

/**
 * App-Katalog, Schlüssel = Bauteilbuchstabe (docs/data-contract.md §7 in biy-revit-tools).
 *
 * Hier steht nur, was Revit nicht weiß: Bild, Anzeigename für Laien, Preis (Platzhalter), Shop-Link.
 * `einheit` 'lfm' / 'm2': Preis je laufendem Meter bzw. Quadratmeter (sonst je Stück).
 * `richtpreis`: grob geschätzter Händlerpreis (brutto, Stand 12/2026), noch nicht mit einem Lieferanten abgeglichen.
 * Welcher Buchstabe welches Material ist und wie viele Stück gebraucht werden, kommt aus dem Export.
 * Fehlt ein Buchstabe hier, zeigt die App einen neutralen Platzhalter.
 */
export const catalog = {
  A: { name: 'Schraube', icon: asset('/icons/schraube_80_160.png'), preis: 0.7 },
  B: { name: 'Ständer', icon: asset('/icons/stuetze.png'), preis: 23.17 },
  C: {
    name: 'Rähm / Schwelle',
    icon: asset('/icons/balken.png'),
    preis: 23.17,
    shopUrl:
      'https://www.holzland.de/p/konstruktionsvollholz-fichte-nsi-nicht-sichtbarer-einbau-c24/HL1634565/?itemId=7000537361&pmzr=10133',
  },
  D: { name: 'OSB-Platte', icon: asset('/icons/osb.png'), preis: 26.97 },
  E: { name: 'Schraube', icon: asset('/icons/schraube_35_40.png'), preis: 0.04 },
  F: { name: 'Zugverankerung', icon: asset('/icons/zugverankerung.png'), preis: 7.42 },
  G: { name: 'Dämmplatte', icon: asset('/icons/daemmplatte.png'), preis: 35.39 },
  H: { name: 'Ständer', icon: asset('/icons/stuetze.png'), preis: null },
  I: { name: 'Sturz / Riegel', icon: asset('/icons/balken.png'), preis: null },
  J: { name: 'Sturz / Riegel', icon: asset('/icons/balken.png'), preis: null },
  K: { name: 'Holzfaserplatte 60 (Wand außen, Traufstreifen)', icon: asset('/icons/daemmplatte.png'), preis: 24.0, einheit: 'm2', richtpreis: true },
  L: { name: 'Anschlussständer', icon: asset('/icons/stuetze.png'), preis: null },
  // Bad-Vorwand (codes.json 1.5): Bild rendert die App aus der Revit-Geometrie (partThumb)
  N: { name: 'Gipskartonplatte', preis: null },
  Z: { name: 'Schwelle / Rähm (Vorwand)', preis: null },
  AA: { name: 'Ständer (Vorwand)', preis: null },
  AB: { name: 'Sims-Riegel', preis: null },
  AC: { name: 'Installationselement WC', preis: null },
  AD: { name: 'Installationselement Waschtisch', preis: null },
  AE: { name: 'Wand-WC', preis: null },
  AF: { name: 'Waschtisch', preis: null },
  // Rohre und Formteile (Buchstaben hat „Vorwand anleiten“ am 16.12. in codes.json vergeben)
  AG: { name: 'FlowFit Bogen 90° (Trinkwasser)', preis: null },
  AH: { name: 'Silent-PP Bogen d 90', preis: null },
  AI: { name: 'Silent-PP Bogen d 50', preis: null },
  AJ: { name: 'Systemrohr ML d 20 (Trinkwasser)', preis: null },
  AK: { name: 'Silent-PP Rohr d 90 (Abwasser)', preis: null },
  AL: { name: 'Silent-PP Rohr d 50 (Abwasser)', preis: null },
  // Wand-Statik (codes.json 1.6) und Decke/Dach (codes.json 1.7, M2): Bild aus der Revit-Geometrie
  AM: { name: 'Sturz 160/120', preis: null },
  AN: { name: 'Sturz 160/200', preis: null },
  AO: { name: 'Schraube VG 6×140', preis: null },
  AQ: { name: 'Laibungsständer', preis: null },
  AR: { name: 'Deckenbalken 80/280', preis: 15.0, einheit: 'lfm', richtpreis: true },
  AS: { name: 'Sparren 80/160', preis: 8.5, einheit: 'lfm', richtpreis: true },
  AT: { name: 'Kehlbalkenzange 60/160', preis: 6.5, einheit: 'lfm', richtpreis: true },
  AU: { name: 'Firstlasche OSB 22', preis: 1.8, richtpreis: true },
  AV: { name: 'Leitersprosse', preis: null },
  AX: { name: 'Stirnbrett 24/200', preis: 3.2, einheit: 'lfm', richtpreis: true },
  AY: { name: 'Rauspund 24 mm', preis: null },
  AZ: { name: 'Dachlatte 30/50', preis: 0.85, einheit: 'lfm', richtpreis: true },
  BA: { name: 'Unterdeckbahn', preis: null },
  BB: { name: 'Windrispenband 40×2', preis: 1.3, einheit: 'lfm', richtpreis: true },
  BC: { name: 'OSB-Verlegeplatte 22 N+F', preis: 14.5, einheit: 'm2', richtpreis: true },
  BD: { name: 'Holzfaser-Unterdeckplatte 22', preis: 13.5, einheit: 'm2', richtpreis: true },
  BE: { name: 'Sparren 80/180', preis: 9.5, einheit: 'lfm', richtpreis: true },
  // Verbindungsmittel und Metallteile Dach (codes.json 2.0, R17): Preis je Stück
  AP: { name: 'Rillennagel 2,8×60', preis: 0.02, richtpreis: true },
  V: { name: 'Schraube VG 8×160', preis: 0.75, richtpreis: true },
  W: { name: 'Schraube VG 8×140', preis: 0.65, richtpreis: true },
  BF: { name: 'Schraube VG 8×300 (Sparrenfuß)', preis: 1.6, richtpreis: true },
  BG: { name: 'Winkelverbinder 90×90×65', preis: 1.4, richtpreis: true },
  BH: { name: 'Breitrückenklammer 50', preis: 0.01, richtpreis: true },
  BI: { name: 'Tellerkopfschraube 6×120', preis: 0.28, richtpreis: true },
  BJ: { name: 'Rillennagel 3,1×90', preis: 0.03, richtpreis: true },
  BK: { name: 'Holzbauschraube 5×80', preis: 0.07, richtpreis: true },
  BL: { name: 'Schraube VG 8×240', preis: 1.3, richtpreis: true },
}

export const fallbackIcon = asset('/icons/biy_icon.png')

/** Materialcode lesbar machen: KVH-C24-80x160 → „KVH C24 80 × 160 mm“ */
export function formatMaterial(code) {
  if (!code) return ''
  const [gruppe, typ, mass] = code.split('-')
  const m = (mass || '').replace(/x/g, ' × ').replace('.', ',')
  switch (gruppe) {
    case 'KVH': return `KVH ${typ} ${m} mm`
    case 'OSB': return `OSB/${typ} ${m} mm${code.endsWith('-NF') ? ' Nut und Feder' : ''}`
    case 'SCH': return `${{ VG: 'Vollgewinde', TG: 'Teilgewinde', SP: 'Holzschraube', TK: 'Tellerkopf', HB: 'Holzbauschraube' }[typ] || 'Schraube'} ${m} mm`
    case 'HFU': return `Holzfaserplatte ${typ}${m ? ' ' + m : ''} mm`.replace('  ', ' ')
    case 'DAE': return `${typ === 'MW' ? 'Mineralwolle' : 'Dämmung'} ${m} mm`
    case 'ZUG': return 'Stahlwinkel verzinkt'
    case 'WV': return `Winkelverbinder ${code.slice(3).replace(/x/g, ' × ').replace('.', ',')} mm, verzinkt`
    case 'NAG': return `Rillennagel ${m} mm`
    case 'KLA': return `Breitrückenklammer ${m} mm`
    case 'RSP': return `Rauspund Fichte ${typ} mm`
    case 'LAT': return `Dachlatte ${typ} ${m} mm`
    case 'BRE': return `Brett ${typ} ${m} mm`
    case 'UDB': return 'Unterdeckbahn diffusionsoffen'
    case 'WRB': return `Windrispenband ${m} mm`
    case 'GKB': return `Gipskarton GKB ${typ.replace('.', ',')} mm`
    case 'GEB': return `Geberit ${code.split('-').slice(1).join(' ').replace(/(\d+)$/, '$1 cm')}`
    case 'PP': return code.includes('-BOGEN-') || code.includes('-ABZW-') ? silentFt(code) : `Silent-PP ${code.split('-')[2].replace('d', 'd ')} mm`
    case 'ML': return /-(BOGEN|ABZW)-/.test(code) ? `FlowFit ${code.split('-')[1] === 'BOGEN' ? 'Bogen' : 'T-Stück'} ${code.split('-')[2].replace('d', 'd ')}${code.split('-')[3] ? ' · ' + code.split('-')[3] + '°' : ''}` : `Systemrohr ML ${code.split('-')[1].replace('d', 'd ')} mm`
    default: return code
  }
}

function silentFt(code) {
  const [, , art, d, w] = code.split('-')
  return `Silent-PP ${art === 'BOGEN' ? 'Bogen' : 'Abzweig'} ${d.replace('d', 'd ').replace('x', '/')}${w ? ' · ' + w.replace('.', ',') + '°' : ''}`
}

export function formatEuro(v) {
  return v == null ? '–' : v.toFixed(2).replace('.', ',') + ' €'
}
