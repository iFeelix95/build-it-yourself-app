# Durchgang mit Design-Prüfung (23.12.2026)

Geprüft: Übersicht, Wandauswahl, Werkzeuge, Materialien, Arbeitsschritt, 3D, Produkt- und Servicefenster
bei 360, 390, 820, 1180 und 1440 px Breite (Chromium, dazu axe-core für WCAG 2.1 AA). Ein echtes iPhone/iPad fehlt noch.

## Regeln, die seitdem gelten
- Antippflächen mindestens 44 px. Ausnahme: Die Teilschritt-Balken der Animation sind 44 px hoch, aber schmaler.
- Fenster (`role="dialog"`) nutzen `src/utils/useDialog.js`: Escape schließt, Tab bleibt im Fenster, der Fokus kehrt zurück.
- Begriffe: „Übersicht“, „Etappe“, „Abschnitt“ und „Schritt“. „Modul“ steht nur noch im Code.
- Auf dem Handy steht der Schritttitel über der Zeichnung, und die 3D-Bedienung passt über die Knopfleiste.
- Die App wirbt nicht mit „geprüft“, solange die Statik als vorläufig markiert ist.
