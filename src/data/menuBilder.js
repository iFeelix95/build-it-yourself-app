/**
 * Bilder und Texte der Modulübersicht (Gruppen → Bauabschnitte → Wände).
 * Alle Bilder sind Renderings aus der Export-Geometrie (scripts/landing-renders, scripts/menu-renders),
 * keine Fotos.
 */
import { asset } from '../utils/asset'

/** Oberste Ebene: Gruppen in Bau-Reihenfolge; `phase` = mod.phase der zugehörigen Module */
export const GRUPPEN = [
  {
    phase: 'tragwerk',
    nr: '01',
    title: 'Rohbau',
    subtitle: 'Tragwerk',
    desc: 'Alle Wände als Holzrahmen stellen und außen mit Holzfaser wetterfest machen.',
    bild: asset('/landing/rohbau-1200.jpg'),
    bildPos: '30% center',
  },
  {
    phase: 'decken-dach',
    nr: '02',
    title: 'Decken & Dach',
    subtitle: 'Hülle schließen',
    desc: 'Deckenbalken, Sparren, Lattung und Dachsteine, dann Fenster, Türen und die Holzfassade – Schritt für Schritt aus dem Revit-Modell.',
    bild: asset('/landing/haus-fertig-1200.jpg'),
    bildPos: '42% center',
  },
  {
    phase: 'ausbau',
    nr: '03',
    title: 'Hülle & Ausbau',
    subtitle: 'Haustechnik · Dämmung · Innenausbau',
    desc: 'Leitungen, Dämmung, luftdichte Ebene und Gipskarton – Gewerk für Gewerk durchs ganze Haus.',
    bild: asset('/menu/schliessen.jpg'),
    bildPos: 'center',
  },
]

/** Kartenbild je Bauabschnitt (ablauf[].id aus dem Revit-Export) */
const ABSCHNITT_BILD = {
  rohbau_waende: ['/menu/rahmen.jpg'],
  aussen: ['/menu/holzfaser.jpg'],
  decke: ['/menu/decke.jpg'],
  dachstuhl: ['/menu/dachstuhl.jpg'],
  unterdach: ['/menu/unterdach.jpg'],
  eindeckung: ['/menu/eindeckung.jpg'],
  dach: ['/landing/haus-fertig-1200.jpg', '42% center'], // ältere Exporte: Decke und Dach in einem Abschnitt
  huelle: ['/landing/haus-fertig-1200.jpg', '75% center'],
  leitungen: ['/menu/leitungen.jpg'],
  leitungen_iw: ['/menu/leitungen.jpg'],
  daemmung_aw: ['/menu/daemmung.jpg'],
  luftdicht: ['/menu/luftdicht.jpg'],
  installationsebene: ['/menu/install.jpg'],
  gk_seite1: ['/menu/gk1.jpg'],
  daemmung_innen: ['/menu/daemmungiw.jpg'],
  schliessen: ['/menu/schliessen.jpg'],
  schliessen_aw: ['/menu/schliessen.jpg'],
  vorwand_bad: ['/menu/leitungen.jpg', '30% center'],
  schliessen_aw: ['/menu/schliessen.jpg'],
  'plan-boden': ['/menu/install.jpg'],
  'plan-oberflaechen': ['/menu/gk1.jpg'],
  boden: ['/menu/leitungen.jpg', '30% center'],
  fertigstellung: ['/menu/schliessen.jpg'],
}

/** Kartenbild je von Hand gepflegtem Modul (id) */
const MODUL_BILD = {
  w4: ['/images/w4_holzstaenderwand_eg.png', 'center', 'contain'],
  d1: ['/landing/haus-fertig-1200.jpg', '20% center'],
  r1: ['/landing/haus-fertig-1200.jpg', '70% 30%'],
  vw1: ['/menu/leitungen.jpg', '30% center'],
}

export function modulBild(mod) {
  const b = (mod.ablaufId && ABSCHNITT_BILD[mod.ablaufId]) || MODUL_BILD[mod.id] || ['/menu/holzfaser.jpg']
  return { imageUrl: asset(b[0]), imagePosition: b[1] || 'center', imageFit: b[2] }
}
