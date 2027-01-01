/**
 * Werkzeuge je Arbeitsschritt – per Regel aus Vorlage und Bauteilen des Schritts (nicht von Hand je Modul).
 * Icons: eigene Fotos (public/icons) oder Linien-Icons aus Tabler Icons (MIT, public/icons/werkzeug/LICENSE-tabler.txt).
 */
import { asset } from '../utils/asset'

const svg = (n) => asset(`/icons/werkzeug/${n}.svg`)

export const WERKZEUGE = {
  massband:        { name: 'Maßband / Zollstock', zweck: 'Längen, Achsmaße und Diagonalen prüfen.', icon: svg('ruler-measure') },
  winkel:          { name: 'Zimmermannswinkel + Bleistift', zweck: 'Ständerlage anreißen, rechte Winkel prüfen.', icon: svg('pencil-ruler') },
  zwingen:         { name: 'Schraubzwingen', zweck: 'Hölzer beim Verschrauben fixieren.', icon: svg('tool') },
  akkuschrauber:   { name: 'Akkuschrauber', zweck: 'Schrauben setzen, mit passenden TX-Bits.', icon: svg('tool') },
  schlagschrauber: { name: 'Akku-Schlagschrauber', zweck: 'Lange Vollgewindeschrauben (ab 6 mm) eindrehen.', icon: svg('tool') },
  nagler:          { name: 'Nagel- / Klammergerät', zweck: 'Platten schnell und gleichmäßig befestigen.', icon: asset('/icons/nagelpistole.jpg') },
  kreidschnur:     { name: 'Schlagschnur', zweck: 'Ständerachsen auf die Platte übertragen, damit jede Schraube trifft.', icon: svg('pencil-ruler') },
  handkreissaege:  { name: 'Handkreissäge mit Führungsschiene', zweck: 'Platten auf Maß schneiden.', icon: svg('tool') },
  kappsaege:       { name: 'Kappsäge', zweck: 'Latten und Hölzer winklig ablängen.', icon: svg('tool') },
  wasserwaage:     { name: 'Wasserwaage (2 m)', zweck: 'Wand lot- und waagerecht ausrichten.', icon: asset('/icons/wasserwaage.jpg') },
  hammer:          { name: 'Fäustel / Hammer', zweck: 'Element ausrichten, Keile treiben.', icon: svg('hammer') },
  keile:           { name: 'Montagekeile', zweck: 'Wand beim Ausrichten unterfüttern.', icon: svg('tool') },
  stuetzen:        { name: 'Schrägstützen (2 Stück)', zweck: 'Wand sichern, bis sie befestigt ist.', icon: svg('tool') },
  diagonale:       { name: 'Latte für Montagediagonale', zweck: 'Rahmen rechtwinklig halten, bis die OSB drauf ist.', icon: svg('ruler-measure') },
  bohrhammer:      { name: 'Bohrhammer', zweck: 'Löcher in die Bodenplatte für die Verankerung.', icon: svg('hammer-drill') },
  leiter:          { name: 'Leiter / Gerüstbock', zweck: 'Sicher oben an der Wand arbeiten.', icon: asset('/icons/leiter.jpg') },
  lochsaege:       { name: 'Bohrmaschine mit Lochsäge', zweck: 'Einblasöffnungen in die Platte bohren.', icon: svg('hammer-drill') },
  einblas:         { name: 'Einblasmaschine (Miete)', zweck: 'Dämmung dicht ins Gefach blasen.', icon: svg('wind') },
  cutter:          { name: 'Cutter- / Dämmstoffmesser', zweck: 'Dämmung und Gipskarton zuschneiden.', icon: svg('cut') },
  plattenheber:    { name: 'Plattenheber', zweck: 'Gipskarton beim Anschrauben halten.', icon: svg('tool') },
  spachtel:        { name: 'Spachtel + Fugenmasse', zweck: 'Fugen und Schraubenköpfe verspachteln.', icon: svg('trowel') },
  psa:             { name: 'Schutzausrüstung', zweck: 'Helm, Handschuhe, Schutzbrille, Gehörschutz.', icon: svg('helmet') },
  // Bad / Vorwand
  laser:           { name: 'Kreuzlinienlaser', zweck: 'Achsen und Höhen an Boden und Wand übertragen.', icon: svg('crosshair') },
  ratsche:         { name: 'Ring-/Maulschlüssel', zweck: 'Füße des Installationselements einstellen, Befestigung anziehen.', icon: svg('tools') },
  rohrsaege:       { name: 'Feinsäge + Anfaswerkzeug', zweck: 'Abwasserrohr rechtwinklig ablängen, Ende anfasen und entgraten.', icon: svg('cut') },
  gleitmittel:     { name: 'Gleitmittel', zweck: 'Steckmuffen des Abwasserrohrs zusammenschieben, ohne die Dichtung zu verschieben.', icon: svg('droplet') },
  rohrschere:      { name: 'Rohrschere / Rohrabschneider', zweck: 'Trinkwasserrohr ablängen.', icon: svg('scissors') },
  pressmaschine:   { name: 'Pressmaschine mit passenden Backen (Miete)', zweck: 'Pressverbinder am Trinkwasserrohr verpressen.', icon: svg('pipeline') },
  pruefpumpe:      { name: 'Druckprüfpumpe mit Manometer', zweck: 'Dichtheitsprüfung der Trinkwasserleitung (Installateur, mit Protokoll).', icon: svg('gauge') },
  lochsaege_gk:    { name: 'Bohrmaschine mit Lochsäge', zweck: 'Runde Ausschnitte für Anschlüsse und Befestigungsbolzen in den Gipskarton bohren.', icon: svg('hammer-drill') },
  multischneider:  { name: 'Multischneider (oszillierende Säge)', zweck: 'Kerben für Kabel genau und flach einsägen.', icon: svg('cut') },
  stechbeitel:     { name: 'Stechbeitel und Hammer', zweck: 'Holz zwischen zwei Sägeschnitten sauber herausschlagen.', icon: svg('hammer') },
  schraubendreher: { name: 'Kreuzschraubendreher', zweck: 'Krallen der Hohlwanddosen von Hand festziehen.', icon: svg('tool') },
  seitenschneider: { name: 'Seitenschneider', zweck: 'Kabel gerade abschneiden.', icon: svg('scissors') },
  stichsaege:      { name: 'Stichsäge / Gipskartonsäge', zweck: 'Rechteckigen Ausschnitt für die Betätigungsplatte schneiden.', icon: svg('cut') },
  silikon:         { name: 'Silikon (sanitär) + Kartuschenpistole', zweck: 'Fuge zwischen Keramik und Wand abdichten.', icon: svg('droplet') },
}

/** Grundausstattung je Vorlage (steps.json v1 und v3) */
const NACH_VORLAGE = {
  'wand.vormontage':        ['massband', 'winkel', 'zwingen'],
  'studio.rahmen':          ['massband', 'winkel', 'zwingen'],
  'studio.aufrichten':      ['wasserwaage', 'hammer', 'stuetzen', 'akkuschrauber', 'psa'],
  'studio.tuersturz':       ['hammer', 'wasserwaage', 'massband', 'leiter', 'psa'],
  'wand.aussteifung':       ['kreidschnur', 'massband', 'handkreissaege'],
  'wand.beplankung_aussen':        ['kreidschnur', 'massband', 'handkreissaege'],
  'wand.aufrichten':        ['wasserwaage', 'hammer', 'keile', 'stuetzen', 'psa'],
  'wand.befestigen':        ['bohrhammer', 'akkuschrauber', 'wasserwaage', 'leiter'],
  'wand.wetterschutz':      ['leiter', 'massband', 'handkreissaege'],
  'wand.installationsebene': ['kappsaege', 'akkuschrauber', 'wasserwaage', 'massband', 'leiter'],
  'wand.daemmung':          ['lochsaege', 'einblas', 'psa'],
  'wand.schliessen':        ['plattenheber', 'cutter', 'akkuschrauber', 'spachtel', 'leiter'],
  'wand.beplankung_innen':         ['kreidschnur', 'massband', 'handkreissaege', 'leiter'],
  'wand.leitungen':         ['multischneider', 'stechbeitel', 'akkuschrauber', 'massband', 'seitenschneider', 'leiter'],
  'wand.daemmung_klemmfilz': ['cutter', 'massband', 'psa'],
  'wand.osb_innen':         ['kreidschnur', 'massband', 'handkreissaege', 'nagler', 'leiter'],
  'wand.gk_seite1':         ['plattenheber', 'cutter', 'akkuschrauber', 'leiter'],
  'wand.daemmung_hohlraum': ['cutter', 'psa'],
  // Bad-Vorwand (Modul VW1, sanitaer.json anleitung)
  'vorwand.schwelle':       ['laser', 'massband', 'winkel', 'kappsaege', 'bohrhammer', 'akkuschrauber'],
  'vorwand.gestelle':       ['laser', 'wasserwaage', 'massband', 'ratsche', 'bohrhammer', 'akkuschrauber'],
  'vorwand.staender':       ['massband', 'winkel', 'kappsaege', 'wasserwaage', 'akkuschrauber'],
  'vorwand.sims':           ['massband', 'kappsaege', 'wasserwaage', 'akkuschrauber'],
  'vorwand.abwasser':       ['massband', 'wasserwaage', 'rohrsaege', 'gleitmittel', 'akkuschrauber'],
  'vorwand.trinkwasser':    ['massband', 'rohrschere', 'pressmaschine', 'akkuschrauber', 'pruefpumpe'],
  'vorwand.gk_lage1':       ['massband', 'cutter', 'lochsaege_gk', 'stichsaege', 'akkuschrauber', 'plattenheber'],
  'vorwand.gk_lage2':       ['massband', 'cutter', 'lochsaege_gk', 'stichsaege', 'akkuschrauber', 'spachtel'],
  'vorwand.keramik':        ['wasserwaage', 'ratsche', 'silikon'],
}

/** Werkzeug-IDs für einen Schritt: Vorlage + was die Bauteile des Schritts verlangen */
export function toolsForStep(vorlage, teile = []) {
  // Dämmung als Platten (Bauteile im Schritt) statt eingeblasen
  const platten = vorlage === 'wand.daemmung' && teile.some((b) => b.bauteilart === 'Dämmung')
  const out = [...(platten ? ['cutter', 'massband', 'psa'] : NACH_VORLAGE[vorlage] || [])]
  const add = (id) => { if (!out.includes(id)) out.push(id) }
  const vm = teile.filter((b) => b.bauteilart === 'Verbindungsmittel' || b.bauteilart === 'Zugverankerung')
  for (const b of vm) {
    const m = b.material || ''
    if (/^(NAG|KLA)/.test(m)) add('nagler')
    else if (b.bauteilart === 'Verbindungsmittel' && (b.b || 0) >= 6) add('schlagschrauber')
    else add('akkuschrauber')
  }
  if (teile.some((b) => b.bauteilart === 'Zugverankerung')) add('bohrhammer')
  if (teile.some((b) => b.rolle === 'ELD')) { add('lochsaege_gk'); add('schraubendreher') }
  // Platten ohne Befestigungsmittel im Modell: befestigt werden sie trotzdem
  if (teile.some((b) => b.bauteilart === 'Beplankung') && !vm.length) add('akkuschrauber')
  return out
}

/**
 * Werkzeug aus dem Revit-Export (`montage.werkzeug`, Freitext aus steps.json) auf bekannte Werkzeuge abbilden.
 * Unbekannte Einträge bleiben als eigenes Werkzeug mit dem Text aus Revit stehen (nichts erfinden, nichts verlieren).
 */
const TEXT_ZU_ID = [
  [/schlag-?schrauber/i, 'schlagschrauber'],
  [/akkuschrauber/i, 'akkuschrauber'],
  [/bohrhammer/i, 'bohrhammer'],
  [/kappsäge/i, 'kappsaege'],
  [/handkreissäge/i, 'handkreissaege'],
  [/wasserwaage/i, 'wasserwaage'],
  [/linienlaser/i, 'laser'],
  [/^(steh|bock)leiter$/i, 'leiter'],
  [/schlagschnur/i, 'kreidschnur'],
  [/maßband|zollstock/i, 'massband'],
  [/zimmermannswinkel/i, 'winkel'],
  [/schraubzwinge/i, 'zwingen'],
  [/^hammer$/i, 'hammer'],
  [/^keile$/i, 'keile'],
  [/schrägstützen|richtstütze/i, 'stuetzen'],
  [/klammergerät|tacker|nagler/i, 'nagler'],
  [/cutter/i, 'cutter'],
  [/handschuhe/i, 'psa'],
  [/multischneider/i, 'multischneider'],
  [/stechbeitel/i, 'stechbeitel'],
  [/seitenschneider/i, 'seitenschneider'],
  [/lochsäge 68/i, 'lochsaege_gk'],
]
const ICON_TEXT = [[/leiter|gerüst|aufzug/i, 'ladder'], [/säge|schere|schleifer|messer/i, 'cut'], [/schnur|lehre|maß|kreide|bleistift|winkel/i, 'pencil-ruler'], [/hammer|schlagholz/i, 'hammer']]
const EXTRA = new Map()
/** Werkzeug-IDs aus Freitext; unbekannte werden als `txt:<Text>` angelegt */
export function toolsFromText(list = []) {
  const out = []
  for (const raw of list) {
    const t = String(raw).trim()
    if (!t) continue
    const hit = TEXT_ZU_ID.find(([re]) => re.test(t))
    if (hit) { out.push(hit[1]); continue }
    const id = `txt:${t}`
    if (!EXTRA.has(id)) {
      const ic = ICON_TEXT.find(([re]) => re.test(t))
      EXTRA.set(id, { name: t, zweck: 'Wird in diesen Schritten gebraucht.', icon: svg(ic ? ic[1] : 'tool') })
    }
    out.push(id)
  }
  return out
}

/** Werkzeugliste eines Moduls (Vereinigung aller Schritte, in Reihenfolge des ersten Gebrauchs) */
export function toolList(ids) {
  return [...new Set(ids)].filter((id) => WERKZEUGE[id] || EXTRA.has(id)).map((id) => ({ id, ...(WERKZEUGE[id] || EXTRA.get(id)) }))
}
