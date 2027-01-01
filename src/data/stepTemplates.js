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
  /* ── Bad-Vorwand (Modul VW1, sanitaer.json „anleitung“, Felix 16.12.2026) ──
     {v:…} = Werte aus dem Export (biyExport.js vorwandVars): tiefe, hoehe, laenge, wc, wt, achsabstand,
     schwelle_luecken, ausschnitte, rund, rechteck, gefaelle, abwasser_ecke, tw_kalt, tw_warm */
  'vorwand.schwelle': {
    focus: 'Anreißen',
    time: '45 min bei 1 Person',
    text:
      'Zuerst wird die Vorwand auf dem Boden angerissen: Vorderkante {v:tiefe} vor der Wand, Länge {v:laenge}. Markiere die WC-Achse bei {v:wc} und die Waschtisch-Achse bei {v:wt} (ab linkem Ende, vom Raum aus gesehen) und übertrage beide mit dem Laser senkrecht an die Wand. Dann werden die {n:Schwelle/Rähm} Schwellenstücke an der Rückseite der Vorwand auf den Boden geschraubt. An den Installationselementen bleibt die Schwelle offen ({v:schwelle_luecken}), dort stehen später deren Füße.',
    notes: [
      'Alle Höhen gelten ab Oberkante Fertigfußboden (OKFF), nicht ab Rohboden.',
      'Prüfe vorher, wo die Abwasser-Grundleitung aus der Bodenplatte kommt: Sie muss an der Ecke unter der Vorwand liegen.',
      'Befestigung der Schwelle (Schrauben/Dübel) steht noch nicht im Revit-Modell. Vor dem Bohren auf Leitungen in der Bodenplatte achten.',
    ],
  },
  'vorwand.gestelle': {
    focus: 'Installationselemente',
    time: '60 min bei 2 Personen',
    text:
      'Die beiden Installationselemente (WC und Waschtisch) werden auf ihre Achse gestellt, die Füße auf OKFF eingestellt und das Element lot- und waagerecht ausgerichtet. Abstand der Achsen: {v:achsabstand}. Dann werden die Füße im Boden und das Element oben an der Wand dahinter befestigt, so wie es die Geberit-Montageanleitung vorgibt.',
    notes: [
      'Ein Wand-WC hängt nur am Element: Befestigung genau nach Herstelleranleitung, alle Schrauben fest.',
      'Schutzkappen auf Spülkasten und Anschlüssen drauf lassen, bis die Vorwand zu ist.',
      'Der WC-Abgangsbogen ist im Modell zur Seite gedreht, damit die Sammelleitung in der Vorwand zur Ecke laufen kann.',
    ],
  },
  'vorwand.staender': {
    focus: 'Holzrahmen',
    time: '45 min bei 2 Personen',
    text:
      'Jetzt kommen {n:Ständer} Ständer auf die Schwelle: an beiden Enden, direkt neben jedem Installationselement und dazwischen im Raster. Oben verbindet der Rähm alle Ständer, seine Oberkante liegt auf {v:hoehe} über OKFF. Ständer lotrecht ausrichten und mit Schwelle und Rähm verschrauben.',
    notes: [
      'Die Ständer neben den Elementen müssen genau an den Rahmen der Elemente sitzen, dort wird der Gipskarton befestigt.',
      'Verbindungsmittel der Vorwand stehen noch nicht im Revit-Modell.',
    ],
  },
  'vorwand.sims': {
    focus: 'Sims',
    time: '30 min bei 1 Person',
    text:
      'Über jedem Ständer wird ein kurzer Riegel von der Wand bis zum Rähm gesetzt ({n:Sturz/Riegel} Stück). Er verbindet die Vorwand mit der Wand dahinter und trägt später die Ablage (Sims) oben auf der Vorwand.',
    notes: [
      'Riegel nur in die Ständer der Wand dahinter schrauben. Die luftdichte OSB der Außenwand darf nicht durchbohrt werden. Ob die Befestigung so passt, muss noch geklärt werden.',
      'Oberkante Riegel = Oberkante Rähm, sonst liegt die Ablage nicht eben.',
    ],
  },
  'vorwand.abwasser': {
    focus: 'Abwasser',
    time: '60 min bei 1 Person',
    text:
      'Das Abwasser läuft in der Vorwand hinter den Ständern: vom seitlich gedrehten WC-Bogen mit {v:gefaelle} Gefälle zur Ecke, unterwegs kommt der Waschtisch über einen Abzweig dazu. An der Ecke geht die Leitung senkrecht nach unten in die Grundleitung der Bodenplatte. Rohre auf Maß ablängen, Enden anfasen, Dichtungen mit Gleitmittel einstreichen und zusammenstecken.',
    notes: [
      'Muffen zeigen gegen die Fließrichtung, das Spitzende steckt also immer in Fließrichtung.',
      'Einstecktiefe vor dem Zusammenstecken anzeichnen. Ob das Rohr danach wieder etwas herausgezogen wird (Längenausgleich), steht in der Geberit-Montageanleitung.',
      'Rohrschellen und Schallschutzeinlagen stehen noch nicht im Revit-Modell. Rohr nirgends starr an Holz anlegen.',
    ],
  },
  'vorwand.trinkwasser': {
    focus: 'Trinkwasser',
    time: '60 min + Prüfung',
    text:
      'Kalt- und Warmwasser laufen von den Anschlüssen des Waschtisch-Elements nach unten und in der Vorwand waagerecht zur Ecke (kalt auf {v:tw_kalt}, warm auf {v:tw_warm} über OKFF), dort weiter in die Installationsebene der Nachbarwand. Rohr ablängen, Pressverbinder aufschieben und verpressen. Danach kommt die Dichtheitsprüfung, erst dann darf die Vorwand zu.',
    notes: [
      'Anschluss an die Hausinstallation, Druckprüfung und Inbetriebnahme nur durch einen beim Wasserversorger eingetragenen Installateur (AVBWasserV § 12). Ohne Prüfprotokoll die Vorwand nicht schließen.',
      'Dämmung der Trinkwasserleitungen (warm gegen Wärmeverlust, kalt gegen Erwärmung und Tauwasser) steht noch nicht im Revit-Modell.',
      'Die Warmwasserquelle fehlt im Showcase noch. Die Leitungen enden an der Ecke.',
    ],
  },
  'vorwand.gk_lage1': {
    focus: 'Gipskarton',
    time: '60 min bei 2 Personen',
    text:
      'Die erste Lage Gipskarton ({n:Beplankung} Platten, vorne stehend und oben auf dem Sims liegend) wird auf die Holzständer geschraubt. Vorher werden die {v:ausschnitte} Ausschnitte angezeichnet und geschnitten: {v:rund} runde Bohrungen für Anschlüsse und Befestigungsbolzen und {v:rechteck} Rechteck für die Betätigungsplatte. Die Maße stehen im Reiter „Maße“.',
    notes: [
      'Im Revit-Modell steht GKB. Im Bad sind imprägnierte Platten (GKBI, H2) üblich. Das bitte vor dem Kauf klären.',
      'Ausschnitte lieber knapp schneiden und nachschleifen. Zu große Löcher lassen sich schlecht schließen.',
    ],
  },
  'vorwand.gk_lage2': {
    focus: 'Gipskarton',
    time: '60 min bei 2 Personen',
    text:
      'Die zweite Lage ({n:Beplankung} Platten) wird mit um eine halbe Plattenbreite versetzten Stößen auf die erste geschraubt. So liegt kein Stoß der zweiten Lage über einem Stoß der ersten. Ausschnitte wie in der ersten Lage, danach Fugen und Schraubenköpfe verspachteln.',
    notes: [
      'Schraubabstände nach DIN 18181: erste Lage weiter, zweite (sichtbare) Lage enger.',
      'Danach folgen Abdichtung und Fliesen. Beides steht noch nicht im Revit-Modell.',
    ],
  },
  'vorwand.keramik': {
    focus: 'Fertigmontage',
    time: '45 min bei 2 Personen',
    text:
      'Nach Abdichtung und Fliesen werden WC und Waschtisch an die Befestigungsbolzen der Elemente gehängt, ausgerichtet und angeschlossen. Die Fuge zur Wand wird mit Sanitär-Silikon geschlossen.',
    notes: [
      'Muttern nur handfest plus nach Herstellerangabe anziehen. Keramik bricht bei zu viel Kraft.',
      'Betätigungsplatte, Armatur und Siphon kommen erst jetzt drauf.',
    ],
  },
}

/* ── Wand, Abfolge v4 (steps.json 4.0, Felix 15.12.2026): pro Gewerk übers ganze Haus ──
   Erst alle Wände als nackte Rahmen stellen und sichern, dann Gewerk für Gewerk. Gleiche Nummer = gleiches Gewerk.
   'wand.vormontage', 'wand.befestigen', 'wand.wetterschutz', 'wand.installationsebene', 'wand.schliessen' wie oben,
   Texte hier überschrieben, wo sich die Bauweise geändert hat. */
export const stepTemplatesV4 = {
  /* ── Gartenstudio, Pilot Rückwand (Planung 01.01.2027) ── */
  'studio.rahmen': {
    focus: 'Montage',
    time: '60 min bei 2 Personen',
    text: 'Ihr baut die Rückwand liegend auf dem fertigen Studioboden, direkt vor ihrem Platz. {n:Ständer} Ständer kommen zwischen Schwelle und Rähm, im Raster von {raster}. Danach müsst ihr den Rahmen nur noch hochkippen.',
    notes: ['Oben und unten an jedem Ständer 2 Schrauben, zusammen {n:AO} Stück.'],
  },
  'studio.tuersturz': {
    focus: 'Montage',
    time: '60 min bei 2 Personen',
    text: 'Die Vorderwand steht. Jetzt kommen die dicken Ständer und Stürze in die beiden Türöffnungen.',
    notes: ['Ohne diese Teile darf noch kein Dach auf die Wand.'],
  },
  'studio.aufrichten': {
    focus: 'Aufrichten',
    time: '45 min bei 2 Personen',
    text: 'Der Rahmen wird hochgekippt, bis er an zwei Anschlagbrettern steht. Zwei Stützen hinter dem Studio halten ihn. Dann kommen {n:SF} Schrauben durch die Schwelle in den Randbalken.',
    notes: ['Die Stützen bleiben stehen, bis innen die Platten sitzen.', 'Die Zuglaschen an den Ecken kommen später von außen.'],
  },
  'wand.vormontage': {
    focus: 'Rahmen',
    time: '30 min bei 2 Personen',
    text:
      'Schwelle, Ständer und Rähm werden liegend auf der Bodenplatte ausgelegt und verschraubt. Danach die Diagonalen messen: Sind beide gleich lang, ist der Rahmen rechtwinklig. Der Rahmen bleibt nackt, beplankt wird erst, wenn alle Wände stehen.',
    notes: [
      'Diagonalen messen, bevor die letzte Schraube sitzt.',
      'Nackte Rahmen sind leicht, aber nicht steif: nicht an einer Ecke anheben.',
    ],
  },
  'wand.aufrichten': {
    focus: 'Aufrichten',
    time: '15 min bei 2–3 Personen',
    text:
      'Zuerst wird die untere Schwelle auf der Abdichtung gesetzt. Dann wird der Rahmen über ihre Kante aufgerichtet, lotrecht ausgerichtet und mit zwei Richtstützen gesichert. Zum Schluss kommt eine Latte schräg über den Rahmen (Montagediagonale): Sie hält ihn rechtwinklig, bis die OSB-Platten drauf sind.',
    notes: [
      'Querwände halten die Wand nur gegen Umkippen, nicht gegen Verschieben in ihrer Ebene. Darum braucht jede Wand ihre Diagonale.',
      'Die Diagonale kommt auf die Seite, die zuletzt beplankt wird (Außenwand innen).',
    ],
  },
  'wand.befestigen': {
    focus: 'Sicherung',
    time: '15 min bei 2 Personen',
    text:
      'Die Wand wird mit der unteren Schwelle, den Nachbarwänden und an den Elementstößen verschraubt. [[Danach wird die Zugverankerung am Endständer befestigt.{?Zugverankerung}]] Die Stützen bleiben stehen, bis die Querwände stehen und die Stöße oben mit Lochblechen verbunden sind. Die Montagediagonale bleibt bis zur OSB.',
    notes: ['Lot nach dem Verschrauben erneut prüfen.'],
  },
  'wand.wetterschutz': {
    focus: 'Wetterschutz',
    time: '30 min bei 2 Personen',
    text:
      'Wenn alle Wände stehen, wird jede Außenwand außen mit {n:Beplankung} Holzfaserplatten beplankt. Sie schützen das Gefach vor Regen. Aussteifend sind sie nicht, darum bleibt die Montagediagonale innen dran.',
    notes: ['Vor dem Dach fertig sein, damit Decke und Dach auf eine geschlossene Hülle kommen.'],
  },
  'wand.leitungen': {
    focus: 'Leitungen',
    time: 'Fachbetrieb',
    text:
      'Eine Seite der Innenwände ist schon beplankt, die zweite noch offen. Von dort werden jetzt Elektro und dünne Rohre verlegt. Dicke Abwasserrohre (DN 90/100) gehören nicht hierhin, sondern in die Vorwand im Bad und in die Bodenplatte.',
    notes: ['In 100-mm-Ständer passen Elektro und DN 50, kein DN 90.', 'Leitungslage fotografieren (mit Maßband).'],
  },
  'wand.ohne_leitungen': {
    focus: 'Leitungen',
    time: 'nichts zu tun',
    text: 'In dieser Wand liegen weder Kabel noch Rohre. Hier gibt es nichts zu verlegen, weiter geht es mit der Dämmung.',
    notes: [],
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
      'Innen kommen {n:Beplankung} OSB-Platten auf den Rahmen. Sie steifen die Wand dauerhaft aus und sind die luftdichte Ebene: alle Stöße und Anschlüsse (Boden, Decke, OSB-Streifen an den Innenwänden) werden verklebt. Erst wenn die ersten Platten genagelt sind, wird die Montagediagonale abgenommen.',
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
    text: 'Die erste Seite der Innenwand bekommt {n:Beplankung} stehende Gipskartonplatten. Die andere Seite bleibt offen, von dort kommen Leitungen und Dämmung hinein.',
    notes: ['Platten flach und trocken lagern, nicht an die Wand lehnen.', 'Keine Schraube ins Rähm: Die Decke biegt sich später ein wenig durch.'],
  },
  'wand.daemmung_hohlraum': {
    focus: 'Schallschutz',
    time: '20 min bei 1 Person',
    text: 'Wenn die Leitungen abgenommen sind, wird von der offenen Seite Mineralwolle in den Hohlraum geklemmt. Sie dämmt den Schall zwischen den Räumen.',
    notes: ['Dosen und Leitungen nicht eindrücken.'],
  },
  'wand.schliessen': {
    focus: 'Abschluss',
    time: '30 min bei 2 Personen',
    text: 'Zum Schluss wird die Wand mit {n:Beplankung} Gipskartonplatten geschlossen.',
    notes: ['Nur nach abgenommener Rohinstallation.', 'Gespachtelt wird erst, wenn der Estrich trocken ist.'],
  },
}

/** Vorlage passend zur Regelversion des Exports (steps.json ≥ 4 → Gewerke-Ablauf) */
export function templateFor(vorlage, stepsVersion) {
  const v4 = parseFloat(stepsVersion || '0') >= 4
  return (v4 && stepTemplatesV4[vorlage]) || stepTemplates[vorlage] || stepTemplatesV4[vorlage] || null
}

export const fallbackTemplate = { focus: 'Montage', time: '–', text: '', notes: [] }
