/** Gartenstudio: eigenes Projekt neben dem Haus, mit eigenem Export und eigenem Fortschritt (vorsatz). Ein Eintrag je Bauabschnitt */
const modul = (id, modulId, title, duration, description, texte = {}, material = {}) => ({
  id, kurz: 'Studio', title, projektTitel: 'Gartenstudio', duration, locked: false, description,
  export: { datei: '/data/gartenstudio/biy-export.json', modul: modulId }, vorsatz: 'GS:',
  tools: [], steps: [], materials: [], texte,
  material: {
    AQ: { name: 'Ständer 60/160' }, K: { name: 'Holzfaserplatte 60 (Wand außen)' }, CP: { name: 'Fugenband für Fenster und Türen' },
    SK: { hinweis: 'Liegen im Paket. Ihr braucht sie nur zum Abstecken.' }, SW: { hinweis: 'Fertig verschraubt im Paket. Ihr könnt sie nach dem Ausschalen für Beete nutzen.' },
    DN: { name: 'Anschlagbrett 24×200, 30 cm', hinweis: 'Liegen im Paket. Dieselben zwei Bretter braucht ihr an allen vier Wänden.' },
    DM: { hinweis: 'Liegt im Paket. Bleibt dran, bis die Platten innen sitzen.' }, ...material,
  },
})

export const studioModule = [
  modul('gs-gb', 'GB', 'Fundamente und Boden', 'ca. 3 bis 4 Tage zu zweit, dazu 1 Woche Wartezeit', 'Abstecken, acht Betonfundamente, Balken, Leerrohr, Dämmung und OSB-Boden', {
    'GB.01': 'Ihr spannt vier Schnüre, die sich genau über den vier Eckfundamenten kreuzen. Daran messt ihr die acht Stellen für die Fundamente ab. Nehmt euch dafür Zeit: Was hier schief ist, bleibt im ganzen Studio schief.',
    'GB.02': 'Acht Betonfundamente tragen das Studio. Ihr hebt zusammen rund 1 m³ Erde aus und mischt 15 Säcke Zement mit gut 2 Tonnen Kies. Den Kies holt ihr lose im Kieswerk, dafür braucht ihr einen Anhänger (etwa 4 Fahrten mit 750 kg). Das ist die anstrengendste Arbeit am ganzen Bau und spart über 1.000 € gegenüber Schraubfundamenten.',
    'GB.03': 'Zwei Randbalken liegen direkt auf dem Beton, neun Bodenbalken hängen dazwischen in Balkenschuhen. So bleibt der Boden niedrig, und alle Balken liegen oben auf einer Höhe.',
    'GB.04': 'Das Stromkabel kommt durch ein Rohr von unten ins Studio. Das Rohr muss liegen, bevor der Boden zugeht. Den restlichen Graben bis zum Haus könnt ihr auch später ausheben.',
    'GB.05': 'Unter dem Studio könnt ihr später nicht mehr arbeiten. Deshalb kommen Mäuseschutz, winddichte Bahn und Dämmung jetzt von oben in die Felder.',
    'GB.06': 'Die Platten schließen den Boden und machen ihn steif. Ab jetzt habt ihr eine ebene Werkbank für alle vier Wände.',
  }),
  modul('gs-w1', 'W1', 'Rückwand', 'ca. 2 h zu zweit', 'Rahmen liegend bauen, aufrichten und am Studioboden festschrauben'),
  modul('gs-w2', 'W2', 'Vorderwand', 'ca. 4 h zu zweit', 'Rahmen mit zwei Türöffnungen bauen und aufrichten', {
    'W2.01': 'Die Vorderwand trägt das Dach auf der hohen Seite und bekommt zwei Glastüren. Ihr baut sie liegend wie die Rückwand, die Teile für die Türöffnungen kommen erst hinein, wenn sie steht. So bleibt sie leicht genug für zwei.',
    'W2.02': 'Aufrichten wie bei der Rückwand, nur nach vorn. Ohne die Türstürze ist sie sogar leichter als die Rückwand.',
    'W2.03': 'Zwei Rahmen aus dicken Ständern und einem Sturz tragen das Dach über den Türen. Ihr baut sie am Boden zusammen und schiebt sie in die stehende Wand.',
  }),
  modul('gs-w3', 'W3', 'Linke Seitenwand', 'ca. 2 h zu zweit', 'Rahmen mit schrägem Rähm bauen und zwischen die langen Wände setzen', {
    'W3.01': 'Diese Wand ist vorn höher als hinten. Alle Ständer sind schon auf ihre Länge und mit der richtigen Schräge gesägt, ihr müsst nur auf die Nummern achten.',
    'W3.02': 'Die Seitenwand verbindet Vorder- und Rückwand. Danach hält sich das Studio an dieser Ecke selbst.',
  }),
  modul('gs-w4', 'W4', 'Rechte Seitenwand', 'ca. 2 h zu zweit', 'Spiegelbild der linken Wand, mit Fensteröffnung', {
    'W4.01': 'Wie die linke Seitenwand, gespiegelt und mit einer Öffnung für das Fenster, 103 × 103 cm.',
    'W4.02': 'Mit dieser Wand ist der Rahmen geschlossen. Alle vier Ecken sind dann verschraubt.',
  }),
  modul('gs-gi', 'GI', 'Platten innen', 'ca. 5 h zu zweit', 'OSB-Platten annageln, sie machen das Studio steif und luftdicht', {
    'GI.01': 'Die OSB-Platten halten das Studio gegen Wind und bleiben innen als Wandfläche sichtbar. Alle Ausschnitte für Türen und Fenster sind schon gesägt.',
  }),
  modul('gs-gd', 'GD', 'Dach', 'ca. 2 bis 3 Tage zu zweit', 'Sparren, Dachplatten, Dämmung und Dachfolie mit Rinne', {
    'GD.01': 'Das Pultdach fällt nach hinten. Die Sparren bleiben innen sichtbar, deshalb hier besonders sauber arbeiten.',
    'GD.02': 'Die Dachplatten machen das Dach steif und sind innen die fertige Decke.',
    'GD.03': 'Die ganze Dämmung liegt über den Sparren. Darunter schützt die Dampfsperre sie vor feuchter Raumluft.',
    'GD.04': 'Eine einzige Folie ohne Naht macht das Dach dicht. Randbleche und Rinne führen das Wasser weg.',
  }, { AZ: { hinweis: 'Als Aufkantung an drei Seiten des Daches.' } }),
  modul('gs-gh', 'GH', 'Dämmung, Türen und Fenster', 'ca. 2 Tage zu zweit', 'Wände dämmen, Holzfaser außen, Glastüren und Fenster einbauen', {
    'GH.01': 'Erst kommen Zuglaschen an die Ecken, damit der Sturm das Studio nicht anhebt. Danach füllt ihr die Wände von außen mit Dämmung.',
    'GH.02': 'Die Holzfaserplatten machen die Wände winddicht und dämmen zusätzlich. Sie tragen später die Fassade.',
    'GH.03': 'Eine Glastür, eine Eingangstür mit Schloss und ein Fenster, alle fertig mit Glas. Danach ist das Studio geschlossen und abschließbar.',
  }),
  modul('gs-gf', 'GF', 'Fassade', 'ca. 3 Tage zu zweit', 'Latten, Lärchenbretter, Ecken und Bleche', {
    'GF.01': 'Senkrechte Latten schaffen den Luftspalt hinter der Fassade. Er hält die Wand dauerhaft trocken.',
    'GF.02': 'Rund 150 Lärchenbretter, alle fertig gesägt und nummeriert. Arbeitet euch von unten nach oben.',
    'GF.03': 'Ecken, Tür- und Fensterlaibungen schließen die offenen Kanten der Fassade.',
  }, { AZ: { hinweis: 'Senkrecht vor jeden Ständer.' } }),
  modul('gs-ga', 'GA', 'Fertig machen', 'ca. 3 Tage zu zweit', 'Innen abkleben, Boden, Strom und Licht, Kies und Stufen', {
    'GA.01': 'Die Platten sind luftdicht, ihre Fugen noch nicht. Mit dem Klebeband schließt ihr jede Lücke, durch die feuchte Luft in die Wand ziehen könnte.',
    'GA.02': 'Laminat auf einer dünnen Holzfaser-Unterlage. Es liegt lose und wird nur ineinandergeklickt.',
    'GA.03': 'Der Sockelkanal ersetzt die Sockelleiste und führt zugleich die Kabel. Ihr schraubt alles an und legt die Kabel ein, angeschlossen wird es von der Elektrofachkraft.',
    'GA.04': 'Der Kiesstreifen schützt die Fassade vor Spritzwasser, zwei Stufen aus Gehwegplatten führen zu den Türen.',
  }),
]
