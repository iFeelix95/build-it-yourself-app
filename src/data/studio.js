/** Gartenstudio: eigenes Projekt neben dem Haus, mit eigenem Export und eigenem Fortschritt (vorsatz). Pilot: nur die Rückwand */
export const studioModule = [{
  id: 'gs-w1',
  kurz: 'Studio',
  title: 'Rückwand',
  projektTitel: 'Gartenstudio',
  duration: 'ca. 2 h zu zweit',
  locked: false,
  description: 'Rahmen liegend bauen, aufrichten und am Studioboden festschrauben',
  export: { datei: '/data/gartenstudio/biy-export.json', modul: 'W1' },
  vorsatz: 'GS:',
  tools: [], steps: [], materials: [],
  material: { AQ: { name: 'Ständer 60/160' }, DN: { hinweis: 'Kurze Brettreste, die Holzart ist egal. Ihr braucht sie nur beim Aufrichten.' }, DM: { hinweis: 'Dachlatte 4 m. Ihr braucht sie nur, bis die Innenplatten dran sind.' } },
}]
