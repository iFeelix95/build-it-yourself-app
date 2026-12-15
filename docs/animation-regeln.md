# Regeln der Wand-Animation (`src/anim/wallScene.js`)

Stand 15.12.2026, nach Felix' Durchsicht von W1. Diese Regeln gelten für **jede** Wand aus `biy-export.json`.
Grundsatz: **Revit ist die Wahrheit.** Was nicht im Modell ist, wird nicht erfunden. Es wird höchstens als Arbeitsbereich markiert oder aus Modelldaten berechnet und dann klar so gekennzeichnet.

## 0. Plausibilität: kein unmöglicher Bauzustand (Felix, 15.12.2026)
Jeder gezeigte Zwischenzustand muss physikalisch möglich sein. Das prüft die App **automatisch** beim Aufbau jeder Animation (`src/anim/plausi.js`, Test: `node scripts/test-plausi.mjs`). Felix soll solche Fehler nicht selbst finden müssen.
- **Auflager:** Ein abgesetztes Element steht mit seinen tragenden Hölzern auf etwas (untere Schwelle oder Bodenplatte), nie auf einem Plattenrand in der Luft.
  Beispiel W1: Die OSB steht 80 mm über den Rahmen. Deshalb muss die untere Schwelle **vor** dem Aufrichten auf der Platte liegen. Kommt sie später, meldet die Prüfung „Bauzustand nicht möglich“.
- **Keine Durchdringung beim Aufrichten:** Das Kippen wird in 1°-Schritten gegen alle schon liegenden Teile und die Bodenplatte geprüft. Gekippt wird über die **Kippkante = Unterkante des Rahmens auf dem Auflager** (nicht über einen Punkt in der Luft).
  Kollidiert etwas, sucht die Prüfung die kleinste nötige Anhebung (in 5-mm-Schritten). Erst dann zeigt die Animation „anheben, kippen, absetzen“. Ohne Kollision wird direkt gekippt.
- **Fertiger Zustand:** Keine zwei Bauteile (außer Verbindungsmitteln) dürfen sich durchdringen.
- Fehler stehen im Text des betroffenen Teilschritts („Achtung, Bauzustand nicht möglich: …“) und in der Browser-Konsole (`[BIY Prüfung W1]`).
- Neue Bauzustände (Decken, Dach) bekommen dieselbe Prüfung, bevor sie animiert werden.

## 1. Lage und Untergrund
- Die Wand steht an ihrer **echten Revit-Lage**. Gerechnet wird in Wandkoordinaten (x entlang der Wand ab dem ersten Bauteil, y nach oben, z nach außen). Bodenplatte und Nachbarwände werden in dieses System umgerechnet, nicht umgekehrt.
- **Bodenplatte:** Kontur, Aussparungen, Dicke und Oberkante kommen aus `decken[]` (Revit-Geschossdecke, unterste = `art: bodenplatte`).
  Fehlt sie, gilt der Umriss aus der Außenkante des Kerns aller Außenwände (mindestens 3 Außenwände). Antippen zeigt dann „abgeleitet, nicht im Revit-Modell“.
  Ohne Grundriss (z. B. Demo-W4) gibt es eine Platte unter der Wand.
- Die Wandlagen aller Module sind auf der Platte angerissen, die aktuelle Wand in Orange.
- Startbild: Die Kamera zeigt die **ganze Bodenplatte**.

## 2. Liegend vormontieren
- Oben liegt die Seite, die **vor dem Aufrichten beplankt** wird (v3: OSB innen → Innenseite oben, Drehpunkt an der Außenkante).
- Liegt das Element dadurch außerhalb der Platte, tragen es **Unterleghölzer** auf Plattenhöhe. Nach dem Aufrichten werden sie ausgeblendet.
  Offene Frage an Felix: Wo genau soll in der Praxis vormontiert werden (neben der Platte, auf der Platte und dann drehen)?
- Platten eines Schritts kommen **zusammen in einem Teilschritt**, zügig gestaffelt (nicht Platte für Platte).
- Steht eine Platte unten über den schon montierten Rahmen hinaus (OSB reicht bis Unterkante der unteren Schwelle), wird der Überstand **im Text erklärt**. Er ist modellgetreu, kein Fehler.

## 3. Aufrichten (Vorlage `wand.aufrichten`)
1. Bauteile des Schritts (untere Schwelle) werden **zuerst** auf die Platte gesetzt und bleiben fest.
2. Das Element liegt schon beim Vormontieren auf Höhe des späteren Auflagers (Unterleghölzer), mit der Kippkante an der Außenkante der Schwelle.
3. Gekippt wird über diese Kante. Ein Plattenüberstand an der oberen Seite schwenkt dabei innen an der Schwelle vorbei und fasst am Ende über sie.
   Nur wenn die Prüfung (§0) eine Kollision findet, wird zusätzlich angehoben und danach in einem eigenen Teilschritt **abgesetzt**.
4. **Zwei Schrägstützen** von innen (Hilfsmittel, nicht im Modell, als solches gekennzeichnet) bleiben bis zum Schluss stehen.

## 4. Schritte ohne Bauteile im Modell
| Vorlage | Darstellung |
|---|---|
| `wand.befestigen` | Markierter Bereich am Wandfuß, danach an beiden Wandenden (Elementstoß, Zugverankerung) |
| `wand.installationsebene` | Markierte Ebene innen vor der OSB (40 mm). **Keine Lattung zeichnen**, solange sie nicht im Modell ist |
| `wand.daemmung` (ohne Dämmteile) | Gefache aus Ständern, Riegeln und Öffnungen berechnet, Füllung wächst von unten nach oben, Platten durchsichtig. Text nennt das Volumen und „nicht im Revit-Modell“ |
| `wand.schliessen` | Markierte Gipskarton-Ebene innen (12,5 mm) |

Markierungen sind orange bzw. weiß, halbtransparent und verschwinden nach ihrem Teilschritt. Der Text sagt immer: „Dafür gibt es im Revit-Modell noch keine Bauteile.“
Sobald die Teile im Modell und im Export sind, zeigt die Animation automatisch die echten Bauteile.

## 5. Werkzeuge (`src/data/tools.js`)
Je Schritt per Regel: Grundausstattung nach Vorlage, dazu was die Bauteile verlangen (Schrauben ab 6 mm → Akku-Schlagschrauber, kleinere → Akkuschrauber, Nägel/Klammern → Nagelgerät, Zugverankerung → Bohrhammer, Platten ohne Befestigungsmittel im Modell → Akkuschrauber). Die Modulliste ist die Vereinigung aller Schritte.
