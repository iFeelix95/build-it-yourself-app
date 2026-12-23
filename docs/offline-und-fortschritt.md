# Offline-Betrieb und Fortschritt

## Fortschritt (`src/utils/fortschritt.js`)
- Liegt nur auf dem Gerät (localStorage, `biy-fortschritt-v1`). Ein Abgleich zwischen Geräten braucht später ein Konto.
- Haken hängen an der Schrittkennung aus dem Revit-Export (`W1.02`). **Ändert ein neuer Export die Nummerierung, gehören alte Haken zu anderen Schritten.** Kennungen deshalb stabil halten.
- Die Adresse merkt sich die offene Anleitung (`app.html#anleitung/ba02-w1`), Neuladen und Zurück-Taste funktionieren.

## Offline (`scripts/offline-plugin.mjs`, `scripts/sw-vorlage.js`, `src/utils/offline.js`)
- `vite build` schreibt `dist/sw.js` mit allen Dateien und Prüfsummen. Neue Dateien in `public/` sind automatisch dabei.
- Beim ersten Besuch werden Seiten, Skripte, Bilder und der Export gespeichert. Die 3D-Texturen in Handy-Auflösung kommen erst auf Knopfdruck in der Übersicht dazu.
- Alles kommt zuerst aus dem Speicher. Eine neue Version meldet sich mit „Jetzt laden“; vorher sieht man weiter den alten Stand. Beim Testen nach einem Deploy daran denken.
- `npm run dev` läuft ohne Service Worker, zum Testen `npm run build && npm run preview`.

`#import-test` ist nicht mehr im Menü, die Adresse funktioniert weiter.
