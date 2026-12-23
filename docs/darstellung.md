# Darstellungsstandard der Anleitung

Verbindlich für alle Module (Felix, 21.12.2026). Maßstab ist: Nach dem Schritt bleibt kein Zweifel, was zu tun ist.

## Reihenfolge der Arbeit

1. **Bauteilliste**: jedes Bauteil mit echtem Produkt und Herkunft der Revit-Familie, zur Freigabe an Felix.
2. **Echte Familien**: Hersteller-BIM oder eigene parametrische Familie (`biy-revit-tools` `rules/familien.json`). Keine Klötze.
3. **Export** übergibt die Form (`familien`, `bauteil.familie`, `profil`, `teile`), die App zeigt genau diese Form.
4. **Darstellung** nach den Regeln unten.
5. **Pilot** an ein bis zwei Schritten, Abnahme durch Felix, erst dann die übrigen Schritte.

## Animation (`src/anim/dachRegie.js`)

- Feste Kapitel: Überblick, Vorbereiten, erstes Teil langsam mit Nahaufnahme, der Rest, Kontrolle.
- Ein Handgriff je Kapitel. Die Kamera wechselt nur zwischen Kapiteln.
- Umgebung ist immer zu sehen (Wände, Gerüst). Was schon steht, ist grau, der aktuelle Schritt farbig.
- Jeder Verbinder wird einmal groß gezeigt und benannt, bevor er in Serie geht.
- Maße und Fahnen kommen aus dem Modell. Codes stehen in der Fahne, wie in der Materialliste.
- Personen zeigen, von wo aus zu zweit gearbeitet wird.
- Kapitelfelder über `bewegungen` und `fahnen` hinaus: `glas` macht Teile durchsichtig (Schraube im Holz sehen), `grau` nimmt
  Teilen dieses Schritts die Farbe, `ohne` blendet Gerüstseiten aus, `schnur`, `risse`, `leitern`, `stapel`, `personen`.

## Zeichnung (`src/anim/dachPlaene.js`)

- Aufbau eines Blatts: Plan, Zuschnitt, Verbindung, Prüfliste. Alle Bilder kommen aus `src/anim/bauBild.js`: Es schneidet und
  projiziert die Bauteile des Exports, nichts wird von Hand nachgezeichnet. Hilfen (Maße, Fahnen, Tabellen) in `zeichnen.js`.
- Ein Schnitt, der falsch aussieht, ist meist ein Modellfehler: erst das Modell prüfen, dann die Zeichnung.
- Bild 1 ist immer der Plan: nummerierte Teile, Startecke, Richtung, Wände als Orientierung.
- Danach Details in großem Maßstab: jedes Teil beschriftet, Abstände vermaßt, Nägel und Schrauben an ihrem Platz.
- Alle Maße beziehen sich auf die Außenkante der Wandrahmen.

## Wände (`src/anim/wandRegie.js`, `src/anim/wandPlaene.js`)

- Welche Wände das neue Drehbuch zeigen, steht in `WAND_REGIE` (seit 23.12.2026 alle). Ausbauschritte ohne Drehbuch behalten Wand-Szene und Maßblatt.
- Beide Dateien rechnen in Wandkoordinaten aus `regieHilfe.wandLokal`: `u` von links nach rechts (von innen gesehen), `s` von der
  Außenkante des Rahmens nach innen, `z` über Unterkante Schwelle. `P(u, s, z)` = stehende Wand, `L(u, s, z)` = liegender Rahmen.
  Keine Maße einer bestimmten Wand in den Code schreiben.
- Zusätzliche Kapitelfelder: `kippen` (Rahmen dreht sich um eine Kante), `farbig` (Teile früherer Schritte behalten ihre Farbe),
  `waende` (nur diese Wände zeigen). Zusätzlich je Bewegung: `kippId` (Teil gehört zum liegenden Rahmen). Personen: `mitKippen` (geht beim Aufrichten mit).

Test: `node scripts/test-dach-regie.mjs [export.json]`. Schritte ohne Drehbuch behalten die alte Darstellung.
