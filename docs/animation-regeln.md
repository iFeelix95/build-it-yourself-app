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

- **Aussteifung im Bauzustand (seit steps.json v4, Felix 15.12.2026):** Ein stehender Rahmen ist in seiner Ebene ein Gelenkviereck. Jede Wand braucht ab dem Aufrichten bis zur aussteifenden OSB eine **Montagediagonale** (oder eine schon montierte OSB) und bis zum Befestigen **Stützen**. Geprüft wird das an jedem Schrittende und bei jedem Abnehmen (`bracingCheck`).

## 1. Lage und Untergrund
- Die Wand steht an ihrer **echten Revit-Lage**. Gerechnet wird in Wandkoordinaten (x entlang der Wand ab dem ersten Bauteil, y nach oben, z nach außen). Bodenplatte und Nachbarwände werden in dieses System umgerechnet, nicht umgekehrt.
- **Bodenplatte:** Kontur, Aussparungen, Dicke und Oberkante kommen aus `decken[]` (Revit-Geschossdecke, unterste = `art: bodenplatte`).
  Fehlt sie, gilt der Umriss aus der Außenkante des Kerns aller Außenwände (mindestens 3 Außenwände). Antippen zeigt dann „abgeleitet, nicht im Revit-Modell“.
  Ohne Grundriss (z. B. Demo-W4) gibt es eine Platte unter der Wand.
- Die Wandlagen aller Module sind auf der Platte angerissen, die aktuelle Wand in Orange.
- Startbild: Die Kamera zeigt die **ganze Bodenplatte**.

## 2. Liegend vormontieren
- Oben liegt die Seite, die **vor dem Aufrichten beplankt** wird (v3: OSB innen → Innenseite oben, Drehpunkt an der Außenkante).
  **v4 (Gewerke-Ablauf):** Der Rahmen bleibt nackt, also liegt die Außenseite oben, das Element liegt auf der Platte und kippt über die **Innenkante** der unteren Schwelle. Außen halten Anschlagklötze an der Schwelle es auf, damit es nicht über die Kante hinauskippt (im Text genannt, nicht im Modell).
- Liegt das Element dadurch außerhalb der Platte, tragen es **Unterleghölzer** auf Plattenhöhe. Nach dem Aufrichten werden sie ausgeblendet.
  Offene Frage an Felix: Wo genau soll in der Praxis vormontiert werden (neben der Platte, auf der Platte und dann drehen)?
- **Liegeplatz (Felix 15.12.2026, „Erst Reihenfolge reparieren“):** Die liegende Wand (nur der Rahmen, so breit wie die Wand hoch) darf nie dort liegen, wo schon eine Wand steht. An Ecken steht die durchlaufende Wand zuerst (Revit: Button „Reihenfolge prüfen“, `hsb_sequence.relabel_walls`). Die App wählt die Seite selbst: innen, sonst die andere Seite (nur nackte Rahmen). Geht beides nicht, liegt die Wand versetzt an der nächsten freien Stelle (auch über der eigenen Schwelle, auf Unterleghölzern), wird dort aufgekippt und stehend an ihre Stelle gerückt; der **Tragweg** muss frei sein, sonst Prüfungsfehler. Bungalow: W19 liegt 1 m versetzt und wird seitlich eingerückt.
- Platten eines Schritts kommen **zusammen in einem Teilschritt**, zügig gestaffelt (nicht Platte für Platte).
- Steht eine Platte unten über den schon montierten Rahmen hinaus (OSB reicht bis Unterkante der unteren Schwelle), wird der Überstand **im Text erklärt**. Er ist modellgetreu, kein Fehler.

## 3. Aufrichten (Vorlage `wand.aufrichten`)
1. Bauteile des Schritts (untere Schwelle) werden **zuerst** auf die Platte gesetzt und bleiben fest.
2. Das Element liegt schon beim Vormontieren auf Höhe des späteren Auflagers (Unterleghölzer), mit der Kippkante an der Außenkante der Schwelle.
3. Gekippt wird über diese Kante. Ein Plattenüberstand an der oberen Seite schwenkt dabei innen an der Schwelle vorbei und fasst am Ende über sie.
   Nur wenn die Prüfung (§0) eine Kollision findet, wird zusätzlich angehoben und danach in einem eigenen Teilschritt **abgesetzt**.
4. **Zwei Schrägstützen** von innen (Hilfsmittel, nicht im Modell, als solches gekennzeichnet). v3: bleiben bis zum Schluss. v4: kommen im ersten Schritt nach dem Befestigen ab (dann stehen alle Wände und das Kopfband liegt).
5. **v4: Montagediagonalen** (Latten 24/100, Hilfsmittel, nicht im Modell): zwei gegenläufig in den Endfeldern auf der Innenseite, bei wenigen Ständern eine über die ganze Wand. Beim OSB-Schritt kommen zuerst Platten, die keine Diagonale stören; eine Diagonale wird erst abgenommen, wenn eine Platte sie stört und noch etwas anderes aussteift. Bei Innenwänden kommen sie vor der zweiten Gipskartonseite ab.

## 4. Schritte ohne Bauteile im Modell
| Vorlage | Darstellung |
|---|---|
| `wand.befestigen` | Fuge Rahmen-Schwelle/untere Schwelle markiert (dünnes Band, nicht als Block). Anschlüsse nur an Wände, die zu diesem Zeitpunkt schon stehen, an der echten Berührstelle der Rahmen; ohne stehende Nachbarwand ein Hinweis statt Markierung |
| `wand.installationsebene` | Markierte Ebene innen vor der OSB (40 mm). **Keine Lattung zeichnen**, solange sie nicht im Modell ist |
| `wand.daemmung` (ohne Dämmteile) | Gefache aus Ständern, Riegeln und Öffnungen berechnet, Füllung wächst von unten nach oben, Platten durchsichtig. Text nennt das Volumen und „nicht im Revit-Modell“ |
| `wand.schliessen` | Markierte Gipskarton-Ebene innen (12,5 mm) |
| `wand.daemmung_klemmfilz` (v4) | Gefache berechnet, Füllung von innen, keine durchsichtigen Platten nötig (OSB innen kommt erst danach) |
| `wand.leitungen` (v4, Innenwand) | Markierter Bereich im Gefach |
| `wand.gk_seite1` / `wand.daemmung_hohlraum` (v4, Innenwand) | Markierte Gipskarton-Ebene Seite 1 bzw. berechnete Füllung |

Markierungen sind orange bzw. weiß, halbtransparent und verschwinden nach ihrem Teilschritt. Der Text sagt immer: „Dafür gibt es im Revit-Modell noch keine Bauteile.“
Sobald die Teile im Modell und im Export sind, zeigt die Animation automatisch die echten Bauteile.

## 4b. Feedback Felix 15.12.2026 (Regeln)
- **Nichts erscheint aus dem Nichts:** Hilfsmittel (Unterleghölzer, Stützen, Diagonalen) werden in einem eigenen Teilschritt sichtbar ausgelegt und benannt, nach Gebrauch weggeräumt.
- **Untere Schwelle** wird flach von der freien Seite eingeschoben, nicht von oben eingeflogen; danach Verankerungsfuge markiert (Anker noch nicht im Modell).
- **Stehende Wände bleiben stehen:** Andere Wände erscheinen ab ihrem Aufrichten (laufende Nummer `lfd` im Gewerke-Ablauf), mit ihren Stützen bis zum Schritt nach dem Befestigen und ihren Diagonalen bis OSB innen/Gipskarton.
- **Stützen brauchen einen Fußpunkt:** oben Lasche am Ständer, unten Fußklotz mit Betonschrauben **auf der Bodenplatte** (Punkt-in-Kontur-Prüfung); sonst andere Seite, steiler, oder Prüfungsfehler.
- **Prüfung Vormontage:** Liegt die Wand zum Vormontieren dort, wo eine andere Wand schon steht → Fehler.
- **Maße und Details:** Maßkette der Ständerachsen (Werte aus Revit, cm) nach dem Auslegen; Nahaufnahme einer Schraube mit Typ und Einbaurichtung vor dem Verschrauben.
- **Vollbild** für die 3D-Ansicht.

## 5. Werkzeuge (`src/data/tools.js`)
Je Schritt per Regel: Grundausstattung nach Vorlage, dazu was die Bauteile verlangen (Schrauben ab 6 mm → Akku-Schlagschrauber, kleinere → Akkuschrauber, Nägel/Klammern → Nagelgerät, Zugverankerung → Bohrhammer, Platten ohne Befestigungsmittel im Modell → Akkuschrauber). Die Modulliste ist die Vereinigung aller Schritte.
