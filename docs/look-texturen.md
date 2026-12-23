# Realistischer Look der 3D-Animation (ab W1, 18.12.2026)

Code: `src/anim/look.js`, eingebunden in `src/anim/wallScene.js`. Aktiv für die Wände in `LOOK_WAENDE` (erst `['W1']`).
Geometrie bleibt 1:1 aus dem Revit-Export, nur Licht und Oberflächen ändern sich (docs/animation-regeln.md).

## Schalter
- Qualität automatisch: Handy/Tablet oder ≤ 4 Kerne → `normal`, sonst `hoch`. Knopf „HD/SD“ oben rechts in der Animation (merkt sich die Wahl im Browser).
- URL `?q=hoch|normal` erzwingt die Stufe, `?look=alt` oder `#look-alt` zeigt den alten Look.

| | Hoch | Normal |
|---|---|---|
| Texturen Holz/OSB/Beton | 2k | 1k |
| Hintergrund | 8k (wenn die Grafikkarte es kann, sonst 4k) | 4k |
| Schattenkarte | 4096 | 2048 |
| Kontaktschatten (GTAO) | ja | nein |
| Pixeldichte max. | 2 | 1,5 |

## Quellen (alle CC0, Poly Haven)
| Datei | Quelle | Bearbeitung |
|---|---|---|
| `public/env/meadow_2_*.jpg` | HDRI „Meadow 2“ (Sergej Majboroda) | linear/4 als sRGB-JPG (`scripts/look/bg.py`); Lichtversion: Boden entsättigt, Weißabgleich (`envfix.py`) |
| `kvh_*` | „Kitchen Wood“ (Rob Tuytel) | auf Fichtenfarbe umgefärbt |
| `osb_*` | „Oriented Strand Board“ (Dimitrios Savva) | – |
| `beton_*` | „Concrete Floor 02“ (Rob Tuytel) | heller, entsättigt |
| `rasen_*` | „Leafy Grass“ (Charlotte Baglioni) | grüner |
| `kies_*` | „Gravelly Sand“ (Dario Barresi) | – |
| `hfu_*`, `wolle_*` | prozedural (`scripts/look/mktex.py`) | Holzfaser, Klemmfilz |

Rauheitskarten sind auf matte Werte angehoben (Bauholz, Rohbeton glänzen nicht).
Die Texturen liegen im echten Maßstab auf den Bauteilen (`boxUV`: Meter / Kachelgröße), Maserung entlang der längsten Kante.

## Gelände
Der Hintergrund ist die HDRI auf einer Kugel um die Kamera (keine Bodenprojektion, die verschmiert die Wiese am Horizont). Rasen (300 m Radius, Kachelmuster per Mischung zweier Maßstäbe gebrochen) blendet zum Horizont hin in die Wiese der HDRI über. Um die Platte liegt ein Kies-/Sandstreifen (3 m, Baustelle). Beides ist Umgebung, kein Bauteil.

## Dach (21.12.2026)

- Decke und Dach (`src/anim/roofScene.js`) nutzen denselben Look (`LOOK_SZENEN` in `look.js`), `?look=alt` zeigt den alten.
- Profil-Bauteile (Sparren, Latten, Platten aus Revit-Zuschnittprofil): UVs in Metern, Maserung entlang der längsten Profilkante.
- Holzfaser-Unterdeckplatte neu: `scripts/look/mktex_hfu.py` (feiner, gleichmäßiger Faserfilz; die alte Fassung wirkte auf großen Dachflächen fleckig). Gilt auch für die HFU-Außenbeplankung der Wände.
- Metall und Dachhaut je Rolle (`ROLLE_OBERFLAECHE` in `roofScene.js`): verzinkt, Edelstahl, Alu, Stahl beschichtet anthrazit, Kunststoff schwarz, Betondachstein ziegelrot.

## Fotografisches Licht (23.12.2026)

`look.foto({ mitte, umkreis, fenster, draussen, abstand })` schaltet in jeder Szene dasselbe Licht ein: Raumlicht mit echtem Schatten
und das Ruhebild (`src/anim/ruhebild.js`). Steht das Bild, werden 128 (Handy: 72) Einzelbilder mit leicht verändertem Licht gemittelt,
danach wird nichts mehr gezeichnet. Ob sich etwas bewegt, erkennt `look.render()` selbst.

- innen (Vorwand, Detail): AgX-Farben, Licht von der Fensterseite
- `draussen: true` (Wände, Decke, Dach, Hülle): Sonne und Himmel führen, Farben wie bisher

### Bildrate und einfachere Stufen (`src/anim/bildrate.js`)

Handy und Tablet (auch iPad mit Trackpad) starten in SD: 1k-Texturen, höchstens 1,5-fache Pixeldichte, keine Kontaktschatten. Bewegt sich
etwas, werden Sonnen- und Raumlichtschatten dort nie im selben Bild neu gerechnet, die Zahl der Zeichenaufrufe bleibt so wie vor dem neuen Licht.
Liegt die Bildrate in Bewegung unter etwa 42 Bildern je Sekunde, vereinfacht die App von selbst, auch in HD:

1. Pixeldichte höchstens 1,25, keine Kontaktschatten
2. Pixeldichte 1, Sonnenschatten nur jedes zweite Bild
3. ohne Raumlicht und Ruhebild

Ist das Gerät selbst auf 30 Bilder begrenzt (Stromsparmodus), kehrt sie zur schöneren Stufe zurück. Die gelernte Stufe gilt bis zum Neuladen.
Anzeige: `#fps` oder `?fps` · Stufe festhalten: `?stufe=0` bis `?stufe=3` · Test: `node scripts/test-bildrate.mjs`
