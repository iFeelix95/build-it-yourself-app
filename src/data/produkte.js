/**
 * Produktauswahl (Startseite der App): nur Projekte, für die es eine Anleitung gibt.
 * Abschnitte und Baustand zählt die Seite aus den Daten, hier stehen nur Texte, die kein Export liefert.
 */
import { asset } from '../utils/asset'

export const PRODUKTE = [
  {
    id: 'studio', ziel: 'studio', name: 'Gartenstudio', art: 'Ein Raum im Garten', groesse: '15,8 m² innen',
    satz: 'Gedämmt, mit Strom und Heizung. Rund 14 Arbeitstage zu zweit.',
    bild: asset('/menu/gartenstudio.jpg'), bildPos: '50% 40%',
  },
  {
    id: 'haus', ziel: 'haus', name: 'Bungalow', art: 'Einfamilienhaus', groesse: '11,25 × 7,50 m',
    satz: 'Alles auf einer Ebene, vom Rohbau bis zum Ausbau.',
    bild: asset('/menu/bungalow.jpg'), bildPos: '50% 40%',
  },
]

/** Kopf der Studio-Übersicht: Herkunft der Zahlen siehe docs/gartenstudio im Revit-Repo */
export const STUDIO_FAKTEN = [
  ['Größe', '5,23 × 3,98 m außen, innen 15,8 m²'],
  ['Bauzeit', 'rund 14 Arbeitstage zu zweit, dazu 1 Woche Wartezeit'],
  ['Material', 'rund 11.500 €, ohne Graben, Elektrofachkraft und Kleinmaterial'],
]
