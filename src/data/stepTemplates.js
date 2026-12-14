/**
 * Schrittvorlagen der App, Schlüssel = `vorlage` aus dem Export (schritte[].vorlage, rules/steps.json).
 *
 * Hier stehen nur Texte für Laien, Hinweise, Zeitansatz. Titel, Bauteile und Mengen kommen aus dem Export.
 * Platzhalter im Text:
 *   {n:X}     Anzahl Bauteile in diesem Schritt mit Rolle, Buchstabe oder Bauteilart X  (z. B. {n:Ständer}, {n:SB}, {n:D})
 *   {raster}  häufigstes Achsmaß der Ständer im Modul, z. B. „62,5 cm“
 *   {modul}   Modul-ID, z. B. „W4“
 *   {?X}      wie {n:X}, zeigt aber nichts an (nur Bedingung für [[…]])
 *   [[…]]     Satz nur anzeigen, wenn jedes {n:X} / {?X} darin mindestens 1 ergibt
 */
export const stepTemplates = {
  /* ── Wand, Abfolge v1/v2 (heutige App-W4) ── */
  'wand.vormontage': {
    focus: 'Montage',
    time: '20 min bei 2 Personen',
    text:
      'Die {n:Ständer} Ständer werden zwischen Schwelle und Rähm liegend ausgerichtet. Halte das Achsmaß von {raster} ein, richte alle Ständer rechtwinklig aus und setze pro Verbindungspunkt eine Schraube mittig in den Ständer.',
    notes: [
      'Abstände vor dem Verschrauben mit Zollstock oder Richtschnur prüfen.',
      'Schrauben leicht vorbohren oder sauber anreißen.',
      'Arbeitsfläche bei Bedarf mit Zwingen fixieren.',
    ],
  },
  'wand.beplankung_aussen': {
    focus: 'Beplankung',
    time: '20 min bei 2 Personen',
    text:
      'Die vorbereitete Wand wird mit {n:Beplankung} OSB-Platten beplankt. Die Platten liegen stoßfrei nebeneinander, jeder Stoß liegt mittig auf einem Ständer. Die Verschraubung erfolgt im gleichmäßigen Raster.',
    notes: [
      'Mindestens 13 mm Randabstand zur Plattenkante einhalten.',
      'Platten bündig zur Unterkante der Schwelle ausrichten.',
      'Ständerlage vorzeichnen, damit jede Schraube sauber sitzt.',
    ],
  },
  'wand.aufrichten': {
    focus: 'Positionierung',
    time: '10 min bei 2 Personen',
    text:
      'Die vormontierte Wand wird aufgerichtet, lotrecht an der Außenkante des Bodens ausgerichtet und zunächst provisorisch gesichert.',
    notes: [
      'Mit Wasserwaage oder Laser lotrecht ausrichten.',
      'Mit Helfer, Zwinge oder temporärer Sicherung gegen Verrutschen stabilisieren.',
    ],
  },
  'wand.befestigen': {
    focus: 'Sicherung',
    time: '15 min bei 2 Personen',
    text:
      'Die Wand wird mit dem Boden verbunden. [[Dazu werden {n:SB} Schrauben mittig durch die Schwelle in den Boden gesetzt.]] [[Danach wird die Zugverankerung am Endständer und zusätzlich schräg im Boden befestigt.{?Zugverankerung}]]',
    notes: [
      'Zugverankerung möglichst nah an der Ecke montieren.',
      'Sitz und Lot nach dem Verschrauben erneut prüfen.',
    ],
  },
  'wand.daemmung': {
    focus: 'Ausbau',
    time: '20 min bei 2 Personen',
    text:
      'Die Hohlräume zwischen den Ständern werden [[mit {n:Dämmung} Dämmplatten]] spannungsfrei, aber formschlüssig ausgefüllt. Gleichzeitig bleibt Raum für Elektro, Wasser oder Heizungsinstallationen.',
    notes: ['Ohne Hohlräume oder Fugen arbeiten.', 'Installationen frühzeitig mitdenken.'],
  },
  'wand.beplankung_innen': {
    focus: 'Abschluss',
    time: '20 min bei 2 Personen',
    text:
      'Zum Abschluss wird die Rückseite analog zur Vorderseite mit {n:Beplankung} OSB-Platten beplankt. Wenn die Wand noch freisteht, muss sie temporär abgestützt werden.',
    notes: [
      'Schrägstützen oder eine temporäre Aussteifung vorsehen.',
      'Bis zur vollständigen Verbindung mit angrenzenden Bauteilen sichern.',
    ],
  },

  /* ── Wand, Abfolge v3 (steps.json 3.0) – Texte vorläufig, bis die Bauweise freigegeben ist ── */
  'wand.aussteifung': {
    focus: 'Beplankung',
    time: '20 min bei 2 Personen',
    text:
      'Die liegende Wand wird mit {n:Beplankung} OSB-Platten beplankt. Die Platten steifen die Wand aus und bilden später die luftdichte Ebene. Jeder Stoß liegt mittig auf einem Ständer.',
    notes: ['Platten bündig zur Unterkante der Schwelle ausrichten.', 'Die OSB wird später nicht durchbohrt.'],
  },
  'wand.wetterschutz': {
    focus: 'Wetterschutz',
    time: '20 min bei 2 Personen',
    text: 'Direkt nach dem Aufrichten wird die Außenseite mit {n:Beplankung} Holzfaserplatten als Wetterschutz beplankt.',
    notes: ['Bei Regen nicht offen stehen lassen.'],
  },
  'wand.installationsebene': {
    focus: 'Ausbau',
    time: 'folgt',
    text: 'Innen wird die Lattung für die Installationsebene montiert.',
    notes: ['Installationen laufen nur in dieser Ebene.'],
  },
  'wand.schliessen': {
    focus: 'Abschluss',
    time: 'folgt',
    text: 'Erst nach der Abnahme der Rohinstallation wird die Wand mit Gipskarton geschlossen.',
    notes: ['Vorher Rohinstallation fotografieren und abnehmen lassen.'],
  },
}

export const fallbackTemplate = { focus: 'Montage', time: '–', text: '', notes: [] }
