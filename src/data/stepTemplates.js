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

/* ── Wand, Abfolge v4 (steps.json 4.0, Felix 15.12.2026): pro Gewerk übers ganze Haus ──
   Erst alle Wände als nackte Rahmen stellen und sichern, dann Gewerk für Gewerk. Gleiche Nummer = gleiches Gewerk.
   'wand.vormontage', 'wand.befestigen', 'wand.wetterschutz', 'wand.installationsebene', 'wand.schliessen' wie oben,
   Texte hier überschrieben, wo sich die Bauweise geändert hat. */
export const stepTemplatesV4 = {
  'wand.vormontage': {
    focus: 'Rahmen',
    time: '30 min bei 2 Personen',
    text:
      'Schwelle, {n:Ständer} Ständer und Rähm werden liegend auf der Bodenplatte ausgelegt und verschraubt. Halte das Achsmaß von {raster} ein und prüfe die Diagonalen: Sind beide gleich lang, ist der Rahmen rechtwinklig. Der Rahmen bleibt nackt, beplankt wird erst, wenn alle Wände stehen.',
    notes: [
      'Diagonalen messen, bevor die letzte Schraube sitzt.',
      'Nackte Rahmen sind leicht, aber nicht steif: nicht an einer Ecke anheben.',
    ],
  },
  'wand.aufrichten': {
    focus: 'Aufrichten',
    time: '15 min bei 2–3 Personen',
    text:
      'Zuerst wird die untere Schwelle auf der Abdichtung gesetzt. Dann wird der Rahmen über ihre Außenkante aufgerichtet, lotrecht ausgerichtet und mit zwei Schrägstützen gesichert. Zum Schluss kommt innen eine Latte schräg über den Rahmen (Montagediagonale): Sie hält ihn rechtwinklig, bis die OSB-Platten drauf sind.',
    notes: [
      'Querwände halten die Wand nur gegen Umkippen, nicht gegen Verschieben in ihrer Ebene. Darum braucht jede Wand ihre Diagonale.',
      'Innenwand an Außenwand: vorher einen OSB-Streifen an den Anschluss auf den Außenwandrahmen schrauben. Daran wird später die OSB innen luftdicht angeschlossen.',
      'Die Diagonale kommt auf die Seite, die zuletzt beplankt wird (Außenwand innen).',
    ],
  },
  'wand.befestigen': {
    focus: 'Sicherung',
    time: '15 min bei 2 Personen',
    text:
      'Die Wand wird mit der unteren Schwelle, den Nachbarwänden und an den Elementstößen verschraubt. [[Danach wird die Zugverankerung am Endständer befestigt.{?Zugverankerung}]] Die Stützen bleiben stehen, bis die Querwände stehen und das Kopfband liegt. Die Montagediagonale bleibt bis zur OSB.',
    notes: ['Lot nach dem Verschrauben erneut prüfen.'],
  },
  'wand.wetterschutz': {
    focus: 'Wetterschutz',
    time: '30 min bei 2 Personen',
    text:
      'Wenn alle Wände stehen, wird jede Außenwand außen mit {n:Beplankung} Holzfaserplatten beplankt. Sie schützen das Gefach vor Regen. Aussteifend sind sie nicht, darum bleibt die Montagediagonale innen dran.',
    notes: ['Nut und Feder oben, damit Wasser abläuft.', 'Vor dem Dach fertig sein, damit Decke und Dach auf eine geschlossene Hülle kommen.'],
  },
  'wand.leitungen': {
    focus: 'Leitungen',
    time: 'Fachbetrieb',
    text:
      'Jetzt, solange beide Seiten offen sind, werden in den Innenwänden Elektro und dünne Rohre verlegt. Dicke Abwasserrohre (DN 90/100) gehören nicht hierhin, sondern in die Vorwand im Bad und in die Bodenplatte.',
    notes: ['In 100-mm-Ständer passen Elektro und DN 50, kein DN 90.', 'Leitungslage fotografieren (mit Maßband).'],
  },
  'wand.daemmung_klemmfilz': {
    focus: 'Dämmung',
    time: '30 min bei 2 Personen',
    text:
      'Erst wenn Dach und Fenster dicht sind, wird von innen Mineralwolle-Klemmfilz ins Gefach gesetzt: pro Feld ein Stück, etwa 1 cm breiter als der Abstand zwischen den Ständern, damit er von selbst klemmt.',
    notes: ['Fugenlos und ohne Stauchung einsetzen.', 'Handschuhe, langärmelig und Atemschutz tragen.', 'Die Außenwand hat keine Leitungen im Gefach.'],
  },
  'wand.osb_innen': {
    focus: 'Aussteifung + Luftdichtung',
    time: '30 min bei 2 Personen',
    text:
      'Innen kommen {n:Beplankung} OSB-Platten auf den Rahmen. Sie steifen die Wand dauerhaft aus und sind die luftdichte Ebene: alle Stöße und Anschlüsse (Boden, Decke, OSB-Streifen an den Innenwänden) werden verklebt. Erst wenn die ersten Platten verschraubt sind, wird die Montagediagonale abgenommen.',
    notes: ['Die OSB wird danach nicht mehr durchbohrt, Leitungen laufen in der Installationsebene davor.', 'Klebeband für OSB-Stöße (luftdicht) verwenden.'],
  },
  'wand.installationsebene': {
    focus: 'Installationen',
    time: 'Fachbetrieb',
    text: 'Vor die OSB kommt eine Lattung (40 mm). In diesem Zwischenraum laufen Elektro und dünne Rohre, ohne die luftdichte OSB zu verletzen.',
    notes: ['Dosen nur in der Lattungsebene setzen.', 'Danach Rohinstallation fotografieren und abnehmen lassen.'],
  },
  'wand.gk_seite1': {
    focus: 'Innenausbau',
    time: '30 min bei 2 Personen',
    text: 'Nach der Abnahme der Leitungen wird die erste Seite der Innenwand mit {n:Beplankung} Gipskartonplatten geschlossen.',
    notes: ['Die Montagediagonale sitzt auf der anderen Seite und bleibt noch.'],
  },
  'wand.daemmung_hohlraum': {
    focus: 'Schallschutz',
    time: '20 min bei 1 Person',
    text: 'Von der offenen Seite wird Mineralwolle in den Hohlraum gesetzt, um die Leitungen herum.',
    notes: ['Dosen und Leitungen nicht eindrücken.'],
  },
  'wand.schliessen': {
    focus: 'Abschluss',
    time: '30 min bei 2 Personen',
    text: 'Zum Schluss wird die Wand mit {n:Beplankung} Gipskarton geschlossen. Bei Innenwänden vorher die Montagediagonale abnehmen.',
    notes: ['Nur nach abgenommener Rohinstallation.'],
  },
}

/** Vorlage passend zur Regelversion des Exports (steps.json ≥ 4 → Gewerke-Ablauf) */
export function templateFor(vorlage, stepsVersion) {
  const v4 = parseFloat(stepsVersion || '0') >= 4
  return (v4 && stepTemplatesV4[vorlage]) || stepTemplates[vorlage] || stepTemplatesV4[vorlage] || null
}

export const fallbackTemplate = { focus: 'Montage', time: '–', text: '', notes: [] }
