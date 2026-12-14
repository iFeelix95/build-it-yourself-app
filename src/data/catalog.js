import { asset } from '../utils/asset'

/**
 * App-Katalog, Schlüssel = Bauteilbuchstabe (docs/data-contract.md §7 in biy-revit-tools).
 *
 * Hier steht nur, was Revit nicht weiß: Bild, Anzeigename für Laien, Preis (Platzhalter), Shop-Link.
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
  K: { name: 'Holzfaserplatte', icon: asset('/icons/daemmplatte.png'), preis: null },
  L: { name: 'Anschlussständer', icon: asset('/icons/stuetze.png'), preis: null },
}

export const fallbackIcon = asset('/icons/biy_icon.png')

/** Materialcode lesbar machen: KVH-C24-80x160 → „KVH C24 80 × 160 mm“ */
export function formatMaterial(code) {
  if (!code) return ''
  const [gruppe, typ, mass] = code.split('-')
  const m = (mass || '').replace(/x/g, ' × ').replace('.', ',')
  switch (gruppe) {
    case 'KVH': return `KVH ${typ} ${m} mm`
    case 'OSB': return `OSB/${typ} ${m} mm`
    case 'SCH': return `${{ VG: 'Vollgewinde', TG: 'Teilgewinde', SP: 'Holzschraube' }[typ] || 'Schraube'} ${m} mm`
    case 'HFU': return `Holzfaserplatte ${typ}${m ? ' ' + m : ''} mm`.replace('  ', ' ')
    case 'DAE': return `${typ === 'MW' ? 'Mineralwolle' : 'Dämmung'} ${m} mm`
    case 'ZUG': return 'Stahlwinkel verzinkt'
    default: return code
  }
}

export function formatEuro(v) {
  return v == null ? '–' : v.toFixed(2).replace('.', ',') + ' €'
}
