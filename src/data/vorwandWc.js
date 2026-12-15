/**
 * Prototyp-Modul „Vorwand-WC“ (Trinkwasser/Sanitär), von Hand gepflegt.
 *
 * WICHTIG: Nichts davon steht schon im Revit-Modell. Material, Mengen und Schritte sind ein BEISPIEL
 * und als solches markiert (`beispiel: true`, Hinweis in der Übersicht und in jedem Schritt).
 * Sobald Vorwand und Leitungen in Revit modelliert sind, kommt das Modul wie die Wände aus dem Export.
 *
 * Reihenfolge im Bauablauf (steps.json v4): nach Dach/Fenster bei „Leitungen Innen-/Vorwände“,
 * vor Klemmfilz, OSB innen und Gipskarton der Wände. Leitungen laufen in der Vorwand, nicht in der
 * Dämmebene der Außenwand, und die OSB (Luftdichtheit) wird nicht durchbohrt.
 */
import { WERKZEUGE } from './tools'
import { asset } from '../utils/asset'

const svg = (n) => asset(`/icons/werkzeug/${n}.svg`)

const W = (id) => ({ id, ...WERKZEUGE[id] })
const NEU = {
  pressbacke: { id: 'pressbacke', name: 'Pressmaschine mit Backen (Miete)', zweck: 'Pressfittings am Verbundrohr verpressen.', icon: svg('tool') },
  rohrschneider: { id: 'rohrschneider', name: 'Rohrschneider + Entgrater', zweck: 'Verbundrohr rechtwinklig ablängen und kalibrieren.', icon: svg('cut') },
  lochsaege: { id: 'lochsaege', name: 'Bohrmaschine mit Lochsäge', zweck: 'Aussparungen für Anschlüsse in die Beplankung bohren.', icon: svg('hammer-drill') },
}

const BEISPIEL = 'Beispiel: noch nicht im Revit-Modell. Maße und Mengen nach eigener Planung prüfen.'

/** Material ohne Preis (folgt) – Mengen sind Beispielwerte, nicht aus Revit */
const mat = (key, name, dimension, qty) => ({
  key, name, dimension, qty, detail: dimension, price: 'folgt', total: 'folgt', totalValue: 0, icon: asset('/icons/biy_icon.png'),
})

const materials = [
  mat('S1', 'Vorwand-Installationselement WC', 'mit Unterputz-Spülkasten, Bauhöhe ca. 112 cm', '1 Stk'),
  mat('S2', 'Befestigungsset Element', 'Bodenanker + Wandwinkel, Schrauben/Dübel', '1 Set'),
  mat('S3', 'Mehrschichtverbundrohr 16×2', 'mit Dämmschlauch', 'nach Aufmaß'),
  mat('S4', 'Pressfittings 16', 'Winkel, Wandscheibe, ggf. T-Stück', 'nach Aufmaß'),
  mat('S5', 'WC-Abwasseranschluss DN 90/100', 'schallgedämmtes PP-Abwasserrohr, Bogen + Muffe an Grundleitung', '1 Satz'),
  mat('S6', 'Vorwand-Unterkonstruktion', 'Holz oder Profilsystem, nach Planung', 'nach Aufmaß'),
  mat('S7', 'Gipskarton imprägniert (GKBI) 12,5', '2 Lagen, Fugen versetzt', 'nach Aufmaß'),
]

const step = (no, focus, title, time, text, mats, tools, notes) => ({
  no, focus, title, time, text, materials: mats, tools, notes: [...notes, BEISPIEL],
})

const steps = [
  step('01', 'Planung', 'Lage anreißen und Anschlüsse prüfen', 'ca. 30 min',
    'WC-Achse und Elementbreite an Boden und Wand anreißen. Meterriss (1 m über Oberkante Fertigfußboden) übertragen. Prüfen, ob die Abwasser-Grundleitung aus der Bodenplatte an der richtigen Stelle steht und wo die Ständer der dahinterliegenden Wand sitzen.',
    ['S1'], [W('massband'), W('winkel'), W('wasserwaage')],
    ['Höhen immer ab Oberkante Fertigfußboden (Estrich + Belag) einstellen, nicht ab Rohboden.', 'Wandwinkel nur in Ständer schrauben, nie nur in die Beplankung.']),
  step('02', 'Element', 'Installationselement setzen und ausrichten', 'ca. 30 min',
    'Element vor die Wand stellen, Füße auf die Höhe nach Herstellerangabe einstellen und lot- und waagerecht ausrichten. Spülkasten-Schutzkappen und Abdeckungen drauf lassen, bis die Vorwand geschlossen ist.',
    ['S1'], [W('wasserwaage'), W('massband')],
    ['Höhe der WC-Befestigungsbolzen nach Herstellerangabe (meist ca. 40 cm über Fertigfußboden).']),
  step('03', 'Element', 'Element befestigen', 'ca. 30 min',
    'Füße mit Bodenankern in der Bodenplatte verdübeln. Oben das Element mit den Wandwinkeln an die Ständer der Wand schrauben. Danach Lot und Höhe noch einmal prüfen.',
    ['S2'], [W('bohrhammer'), W('akkuschrauber'), W('wasserwaage')],
    ['Ein Wand-WC hängt am Element: Befestigung genau nach Herstellerangabe ausführen.', 'Liegt kein Ständer an der Stelle, braucht es ein zusätzliches Querholz – das fehlt im Revit-Modell noch und muss mit dem Tragwerksplaner abgestimmt werden.']),
  step('04', 'Abwasser', 'Abwasser anschließen', 'ca. 30 min',
    'Anschlussbogen DN 90/100 des Elements auf die Grundleitung aus der Bodenplatte stecken, Lippendichtung prüfen. Gefälle der Leitung einhalten, Bogen gegen Verrutschen sichern.',
    ['S5'], [W('massband'), W('wasserwaage')],
    ['Schallentkoppelt einbauen: keine starre Verbindung zwischen Rohr und Holzständern.']),
  step('05', 'Trinkwasser', 'Trinkwasserleitung durch die Vorwand ziehen', 'ca. 60 min',
    'Verbundrohr vom Verteiler bzw. der Steigleitung in der Vorwandebene bis zum Anschluss am Spülkasten verlegen. Rohr ablängen, kalibrieren, Fittings verpressen. Leitung mit Dämmschlauch gegen Tauwasser und Erwärmung schützen und mit Rohrschellen befestigen.',
    ['S3', 'S4'], [NEU.rohrschneider, NEU.pressbacke, W('akkuschrauber')],
    ['Leitungen laufen in der Vorwand bzw. Installationsebene, nicht in der Dämmebene der Außenwand. Die OSB (luftdichte Ebene) wird nicht durchbohrt.', 'Anschluss an die Hausinstallation, Druckprüfung und Inbetriebnahme macht ein beim Wasserversorger eingetragener Installateur (AVBWasserV § 12). Selbst verlegen geht nur in Absprache mit ihm.']),
  step('06', 'Trinkwasser', 'Dichtheitsprüfung vor dem Schließen', 'ca. 30 min + Prüfzeit',
    'Bevor die Vorwand zu ist: Dichtheitsprüfung der Trinkwasserleitung durch den Installateur, mit Protokoll. Alle Verbindungen sichtprüfen, Abwasseranschluss auf Dichtheit prüfen.',
    ['S3', 'S4'], [W('psa')],
    ['Ohne Prüfprotokoll die Vorwand nicht schließen – danach kommt man nur noch mit Aufschneiden an die Leitung.']),
  step('07', 'Ausbau', 'Vorwand schließen', 'ca. 90 min',
    'Unterkonstruktion seitlich und oben ergänzen. Imprägnierte Gipskartonplatten in zwei Lagen mit versetzten Fugen aufschrauben. Aussparungen für Betätigungsplatte (Revisionsöffnung), WC-Bolzen, Ab- und Zulauf bohren bzw. schneiden. Fugen verspachteln.',
    ['S6', 'S7'], [W('handkreissaege'), W('cutter'), NEU.lochsaege, W('akkuschrauber'), W('spachtel')],
    ['Die Revisionsöffnung hinter der Betätigungsplatte bleibt frei – darüber wird der Spülkasten gewartet.']),
]

export const vorwandWcModul = {
  id: 'vw1',
  beispiel: true,
  title: 'Vorwand-WC mit Unterputz-Spülkasten (Beispiel)',
  shortTitle: 'VW1 – Vorwand-WC (Beispiel)',
  category: 'Sanitär',
  duration: 'ca. 5 h + Prüfung',
  completed: false,
  locked: false,
  price: '89',
  phase: 'ausbau',
  description: 'Beispielmodul, noch nicht im Revit-Modell: Installationselement setzen und befestigen, Abwasser und Trinkwasser anschließen, Vorwand schließen.',
  tools: [W('massband'), W('wasserwaage'), W('bohrhammer'), W('akkuschrauber'), NEU.pressbacke, NEU.rohrschneider, W('handkreissaege'), W('spachtel')],
  meldungen: [
    { stufe: 'warnung', text: 'Beispielmodul: Vorwand, Leitungen und Befestigung sind noch nicht im Revit-Modell. Material, Mengen und Maße sind nicht aus Revit.' },
    { stufe: 'warnung', text: 'Trinkwasser: Anschluss, Druckprüfung und Inbetriebnahme nur durch einen beim Wasserversorger eingetragenen Installateur.' },
  ],
  materials,
  steps,
}
