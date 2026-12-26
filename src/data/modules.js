import { asset } from '../utils/asset'

/**
 * Projekt-Export aus Revit (BIY Export). Jede Wand darin, der schon Arbeitsschritte zugewiesen sind,
 * erscheint automatisch als eigenes Modul (src/data/useModules.js). Neuen Export einfach hier ablegen.
 */
export const PROJEKT_EXPORT = '/data/project-automation/biy-export.json'

/** Werkzeuge für Wandmodule (bis sie aus Revit/Regeln kommen) */
export const wandWerkzeuge = [
  { name: 'Wasserwaage', icon: asset('/icons/wasserwaage.jpg') },
  { name: 'Leiter', icon: asset('/icons/leiter.jpg') },
  { name: 'Nagelpistole', icon: asset('/icons/nagelpistole.jpg') },
]

/**
 * Von Hand gepflegte Module. `platzhalter: 'W4'` = wird ausgeblendet, sobald der Projekt-Export
 * eine Wand W4 mit Arbeitsschritten enthält.
 */

export const modules = [
  {
    id: 'w4',
    platzhalter: 'W4',
    title: 'Bauteil W4 – Holzständerwand EG',
    shortTitle: 'W4 – Holzständerwand EG',
    category: 'Wände',
    duration: 'ca. 120 min',
    step: '01',
    completed: false,
    locked: false,
    price: '89',
    phase: 'tragwerk',
    description:
      'Eine geführte Schritt-für-Schritt-Anleitung für den Aufbau einer Holzständerwand inklusive Vormontage, Beplankung, Befestigung, Dämmung und Sicherung.',
    tools: [
      { name: 'Wasserwaage', icon: asset('/icons/wasserwaage.jpg') },
      { name: 'Leiter', icon: asset('/icons/leiter.jpg') },
      { name: 'Nagelpistole', icon: asset('/icons/nagelpistole.jpg') },
    ],
    // Materialien, Mengen und Schritte kommen aus dem Revit-Export (src/data/biyExport.js),
    // Texte aus src/data/stepTemplates.js, Bilder/Preise aus src/data/catalog.js.
    export: { datei: '/data/beispiel-biy/biy-export.json', modul: 'W4' },
    photos: {
      'W4.01': '/steps/w4_step_01.png',
      'W4.02': '/steps/w4_step_02.png',
      'W4.03': '/steps/w4_step_03_04.png',
      'W4.04': '/steps/w4_step_03_04.png',
      'W4.05': '/steps/w4_step_05.png',
      'W4.06': '/steps/w4_step_06.png',
    },
  },
  {
    id: 'd1',
    title: 'Bauteil D1 – Deckenmodul',
    shortTitle: 'D1 – Deckenmodul',
    category: 'Decken',
    duration: 'folgt',
    placeholder: true,
    step: '03',
    completed: false,
    locked: true,
    price: '89',
    phase: 'decken-dach',
    description: 'Platzhalter für weitere Module. Hier kann später das nächste Bauteil ergänzt werden.',
    steps: [],
    materials: [],
    tools: [],
  },
  {
    id: 'r1',
    title: 'Bauteil R1 – Dachelement',
    shortTitle: 'R1 – Dachelement',
    category: 'Dach',
    duration: 'folgt',
    placeholder: true,
    step: '04',
    completed: false,
    locked: true,
    price: '89',
    phase: 'decken-dach',
    description: 'Platzhalter für weitere Module. Die Struktur ist bereits vorbereitet.',
    steps: [],
    materials: [],
    tools: [],
  },
  // Showcase-Bad: Vorwand mit WC und Waschtisch, komplett aus Revit (HSB → Bad → Vorwand anleiten → exports/biy-bad-export.json)
  {
    id: 'vw1',
    // Übungsraum, abgelöst vom Bad im Bungalow (Abschnitt vorwand_bad); bleibt als Vorlage für die Endmontage, erscheint nicht in der Übersicht
    archiv: true,
    title: 'Vorwand Bad – WC und Waschtisch',
    shortTitle: 'VW1 – Vorwand Bad',
    category: 'Sanitär',
    duration: 'ca. 8 h + Prüfung',
    completed: false,
    locked: false,
    price: '89',
    phase: 'ausbau',
    description:
      'Holzvorwand mit Geberit-Installationselementen für Wand-WC und Waschtisch: anreißen, Elemente setzen, Holzrahmen und Sims, Abwasser und Trinkwasser verlegen, zweilagig Gipskarton mit Ausschnitten, Keramik montieren. Alle Teile, Maße und Mengen aus dem Revit-Modell.',
    export: { datei: '/data/project-automation/biy-bad-export.json', modul: 'VW1' },
  },
]
