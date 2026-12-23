# Detail-Ansicht

Ersetzt im Reiter „3D-Animation“ die einfache Animation, aber nur bei Schritten, die man ohne Nahaufnahme leicht falsch macht: viele verschiedene Teile auf
engem Raum, Reihenfolge oder Dichtheit entscheidet, später unsichtbar. Alle anderen Schritte bleiben, wie sie sind.

- Welche Schritte ein Detail haben, steht in `src/data/details.js`. `src/components/StepDetail.jsx` lädt die Daten erst beim Öffnen.
- `src/anim/detailScene.js` zeigt das Detail im Haus aus `biy-export.json` (Wände, Dämmung, Fenster, Bodenplatte) mit dem Look aus
  `look.js`. Decke und Dach fehlen, Wände zwischen Kamera und Einbau blenden sich aus.
- `src/anim/ruhebild.js`: Sobald nichts mehr in Bewegung ist (Pause, Ende eines Handgriffs, Kamera losgelassen), werden bis zu 128
  Einzelbilder mit leicht verändertem Licht gemittelt. So entstehen weiche Schatten, glatte Kanten und leichte Tiefenschärfe. Bei
  Bewegung läuft das normale Echtzeitbild. Danach wird nichts mehr gezeichnet (Akku).
- `public/data/details/*.json` wird erzeugt, nicht von Hand geschrieben: Revit-Export → 3D Builds (prüft Kollision und Einbauweg) →
  JSON mit Formen (`geo`), Lagen (`teile`), Schrauben und Handgriffen (`schritte`: Text, Bewegung, Kamera, Fahnen).
- `annahme: 1` heißt: Das Teil oder Maß steht so noch nicht im Revit-Modell. Der Schalter „≈ Annahmen“ färbt diese Teile orange.
- Ein Detail geht erst live, wenn das Revit-Modell dieselben Teile hat. Sonst widersprechen sich „Maße“ und „3D-Animation“.

Koordinaten der Datei: 3D-Builds-Achsen in mm (x = t entlang der Wand, y = −Tiefe in den Raum, z = Höhe). `haus` legt fest, an welcher
Wand das Detail steht. Kameras und Fahnen stehen als (t, Tiefe, Höhe).

Test: `node scripts/test-detail.mjs`
