# Baustand der Anleitung

Die Seite `app.html#baustand` und die Etiketten auf den Karten zeigen, welche Bauabschnitte fertig ausgearbeitet sind.
Das ist nicht der Baufortschritt des Kunden (`src/utils/fortschritt.js`, Etikett „Gebaut“).

Der Stand wird in `src/data/baustand.js` aus dem Revit-Export gerechnet:

| Stand | Bedingung je Schritt |
|---|---|
| Anleitung fertig | Handgriffe, Zeichnung/Animation und Bauteile sind da (reine Handlungen ohne Bauteile sind erlaubt, nicht bei Wänden) |
| In Arbeit | nur ein Teil davon |
| Folgt | weder Bauteile noch Handgriffe |

Mit einem neuen Export ändern sich die Etiketten von selbst. Von Hand gepflegt sind:

- `GRUENDE`: was an einem unfertigen Schritt fehlt und in welchem Paket es kommt (verschwindet, sobald der Schritt fertig ist)
- `GEPLANT`: Abschnitte, die im Export noch fehlen (verschwinden, sobald die Module `FB` bzw. `OF` im Export sind)
- `PUNKTE`: offene Punkte in sonst fertigen Abschnitten; **nach dem Erledigen von Hand löschen**
- `TITEL`: überholte Schritttitel aus `steps.json` (v4.24/4.25); wirkungslos, sobald sie dort geändert sind
