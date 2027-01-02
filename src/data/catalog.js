import { asset } from '../utils/asset'

/**
 * App-Katalog, Schlüssel = Bauteilbuchstabe (docs/data-contract.md §7 in biy-revit-tools).
 *
 * Hier steht nur, was Revit nicht weiß: Bild, Anzeigename für Laien, Preis (Platzhalter). Marktpreise und Kauflinks: preise.js.
 * `einheit` 'lfm' / 'm2': Preis je laufendem Meter bzw. Quadratmeter (sonst je Stück).
 * `richtpreis`: grob geschätzt (brutto, Stand 12/2026). Gilt nur, solange preise.js nichts zum Material sagt.
 * Welcher Buchstabe welches Material ist und wie viele Stück gebraucht werden, kommt aus dem Export.
 * Fehlt ein Buchstabe hier, zeigt die App einen neutralen Platzhalter.
 */
export const catalog = {
  A: { name: 'Schraube', icon: asset('/icons/schraube_80_160.png'), preis: 0.7 },
  // Wände (codes.json): KVH C24 ≈ 660 €/m³ brutto → Preis je lfm nach Querschnitt (wie Dach, Stand 12/2026)
  B: { name: 'Ständer 80/160', icon: asset('/icons/stuetze.png'), preis: 8.5, einheit: 'lfm', richtpreis: true },
  C: {
    name: 'Schwelle / Rähm 80/160',
    icon: asset('/icons/balken.png'),
    preis: 8.5,
    einheit: 'lfm',
    richtpreis: true,
  },
  D: { name: 'OSB/3-Platte 15', icon: asset('/icons/osb.png'), preis: 9.0, einheit: 'm2', richtpreis: true },
  E: { name: 'Schraube', icon: asset('/icons/schraube_35_40.png'), preis: 0.04 },
  F: { name: 'Zuganker Vplus 90×65×3 mit Nägeln + Betonschraube', icon: asset('/icons/zugverankerung.png'), preis: 10.0, richtpreis: true },
  G: { name: 'Dämmplatte 160 (Außenwand)', icon: asset('/icons/daemmplatte.png'), preis: null },
  M: { name: 'Dämmplatte 100 (Innenwand)', icon: asset('/icons/daemmplatte.png'), preis: null },
  H: { name: 'Ständer', icon: asset('/icons/stuetze.png'), preis: null },
  I: { name: 'Brüstungsriegel 45/160', icon: asset('/icons/balken.png'), preis: 5.0, einheit: 'lfm', richtpreis: true },
  J: { name: 'Brüstungsriegel 80/160', icon: asset('/icons/balken.png'), preis: 8.5, einheit: 'lfm', richtpreis: true },
  K: { name: 'Holzfaserplatte 60 (Wand außen, Traufstreifen)', icon: asset('/icons/daemmplatte.png'), preis: 24.0, einheit: 'm2', richtpreis: true },
  L: { name: 'Anschlussständer 100/160', icon: asset('/icons/stuetze.png'), preis: 10.5, einheit: 'lfm', richtpreis: true },
  O: { name: 'Ständer 60/100 (Innenwand)', icon: asset('/icons/stuetze.png'), preis: 4.2, einheit: 'lfm', richtpreis: true },
  P: { name: 'Anschlussständer 100/100 (Innenwand)', icon: asset('/icons/stuetze.png'), preis: 6.8, einheit: 'lfm', richtpreis: true },
  T: { name: 'Schwelle / Rähm 80/100 (Innenwand)', icon: asset('/icons/balken.png'), preis: 5.4, einheit: 'lfm', richtpreis: true },
  U: { name: 'Sturz 45/100 (Innenwand)', icon: asset('/icons/balken.png'), preis: 3.2, einheit: 'lfm', richtpreis: true },
  X: { name: 'Schraube VG 8×200 (Wand an Wand)', preis: 1.05, richtpreis: true },
  Y: { name: 'Betonschraube 10×160 (Schwelle an Bodenplatte)', preis: 1.9, richtpreis: true },
  // Bad-Vorwand (codes.json 1.5): Bild rendert die App aus der Revit-Geometrie (partThumb)
  N: { name: 'Gipskartonplatte 12,5', preis: 3.5, einheit: 'm2', richtpreis: true },
  Z: { name: 'Schwelle / Rähm 60/80 (Vorwand)', preis: 3.4, einheit: 'lfm', richtpreis: true },
  AA: { name: 'Ständer 60/80 (Vorwand)', preis: 3.4, einheit: 'lfm', richtpreis: true },
  AB: { name: 'Sims-Riegel 60/80', preis: 3.4, einheit: 'lfm', richtpreis: true },
  AC: { name: 'Installationselement WC', preis: 260.0, richtpreis: true },
  AD: { name: 'Installationselement Waschtisch', preis: 140.0, richtpreis: true },
  AE: { name: 'Wand-WC', preis: 280.0, richtpreis: true },
  AF: { name: 'Waschtisch', preis: 160.0, richtpreis: true },
  // Rohre und Formteile (Buchstaben hat „Vorwand anleiten“ am 16.12. in codes.json vergeben)
  AG: { name: 'FlowFit Bogen 90° (Trinkwasser)', preis: 9.5, richtpreis: true },
  AH: { name: 'Silent-PP Bogen d 90', preis: 6.0, richtpreis: true },
  AI: { name: 'Silent-PP Bogen d 50', preis: 3.5, richtpreis: true },
  AJ: { name: 'Systemrohr ML d 20 (Trinkwasser)', preis: 3.2, einheit: 'lfm', richtpreis: true },
  AK: { name: 'Silent-PP Rohr d 90 (Abwasser)', preis: 9.0, einheit: 'lfm', richtpreis: true },
  AL: { name: 'Silent-PP Rohr d 50 (Abwasser)', preis: 5.5, einheit: 'lfm', richtpreis: true },
  // Wand-Statik (codes.json 1.6) und Decke/Dach (codes.json 1.7, M2): Bild aus der Revit-Geometrie
  AM: { name: 'Sturz 160/120', preis: 12.5, einheit: 'lfm', richtpreis: true },
  AN: { name: 'Sturz 160/200', preis: 21.0, einheit: 'lfm', richtpreis: true },
  AO: { name: 'Schraube VG 6×140', preis: 0.35, richtpreis: true },
  AQ: { name: 'Laibungsständer 60/160', preis: 6.5, einheit: 'lfm', richtpreis: true },
  AR: { name: 'Deckenbalken 80/280', preis: 15.0, einheit: 'lfm', richtpreis: true },
  AS: { name: 'Sparren 80/160', preis: 8.5, einheit: 'lfm', richtpreis: true },
  AT: { name: 'Kehlbalkenzange 60/160', preis: 6.5, einheit: 'lfm', richtpreis: true },
  AU: { name: 'Firstlasche OSB 22', preis: 1.8, richtpreis: true },
  AV: { name: 'Leitersprosse', preis: null },
  AX: { name: 'Stirnbrett 24/200', preis: 3.2, einheit: 'lfm', richtpreis: true },
  AY: { name: 'Rauspund 24 mm', preis: null },
  AZ: { name: 'Dachlatte 30/50', preis: 0.85, einheit: 'lfm', richtpreis: true },
  BA: { name: 'Unterdeckbahn', preis: null },
  BB: { name: 'Windrispenband 40×2', preis: 1.3, einheit: 'lfm', richtpreis: true },
  BC: { name: 'OSB-Verlegeplatte 22 N+F', preis: 14.5, einheit: 'm2', richtpreis: true },
  BD: { name: 'Holzfaser-Unterdeckplatte 22', preis: 13.5, einheit: 'm2', richtpreis: true },
  BE: { name: 'Sparren 80/180', preis: 9.5, einheit: 'lfm', richtpreis: true },
  // Verbindungsmittel und Metallteile Dach (codes.json 2.0, R17): Preis je Stück
  AP: { name: 'Rillennagel 2,8×60', preis: 0.02, richtpreis: true },
  V: { name: 'Schraube VG 8×160', preis: 0.75, richtpreis: true },
  W: { name: 'Schraube VG 8×140', preis: 0.65, richtpreis: true },
  BF: { name: 'Schraube VG 8×300 (Sparrenfuß)', preis: 1.6, richtpreis: true },
  BG: { name: 'Winkelverbinder 105×105×90', preis: 1.4, richtpreis: true },
  BH: { name: 'Breitrückenklammer 50', preis: 0.01, richtpreis: true },
  BI: { name: 'Tellerkopfschraube 6×120', preis: 0.28, richtpreis: true },
  BJ: { name: 'Rillennagel 3,1×90', preis: 0.03, richtpreis: true },
  BK: { name: 'Holzbauschraube 5×80', preis: 0.07, richtpreis: true },
  BL: { name: 'Schraube VG 8×240', preis: 1.3, richtpreis: true },
  // Dachhaut (codes.json 2.1, M3): Preis je Stück bzw. je lfm
  BM: { name: 'Dachstein Frankfurter Pfanne', preis: 2.19, richtpreis: true },
  BN: { name: 'Ortgangstein links/rechts', preis: 7.5, richtpreis: true },
  BO: { name: 'Firststein', preis: 4.2, richtpreis: true },
  BP: { name: 'Firstendscheibe', preis: 9.0, richtpreis: true },
  BQ: { name: 'Lüftungskamm Traufe (1 m)', preis: 2.9, richtpreis: true },
  BR: { name: 'Lüftungsgitter Traufe (Insektenschutz)', preis: 3.5, richtpreis: true },
  BS: { name: 'Lüftungsfirstrolle 300 (5 m)', preis: 29.0, richtpreis: true },
  BT: { name: 'Traufblech (2 m)', preis: 14.0, richtpreis: true },
  BU: { name: 'Dachrinne halbrund NW 125 (3 m)', preis: 26.0, richtpreis: true },
  BV: { name: 'Rinnenverbinder', preis: 6.5, richtpreis: true },
  BW: { name: 'Rinnenendstück', preis: 4.5, richtpreis: true },
  BX: { name: 'Rinnenstutzen', preis: 12.0, richtpreis: true },
  BY: { name: 'Fallrohr DN 100 mit Bögen', preis: 45.0, richtpreis: true },
  BZ: { name: 'Rinnenhalter', preis: 3.8, richtpreis: true },
  CA: { name: 'Firstlattenhalter', preis: 2.2, richtpreis: true },
  CB: { name: 'Fallrohrschelle mit Stockschraube', preis: 5.5, richtpreis: true },
  CC: { name: 'Edelstahlschraube 4,5×60 mit Dichtscheibe', preis: 0.12, richtpreis: true },
  CD: { name: 'Sturmklammer', preis: 0.25, richtpreis: true },
  CE: { name: 'Firstklammer', preis: 0.35, richtpreis: true },
  // Fenster und Außentüren (codes.json 2.2, M3): generisch, Glas kommt mit dem Element (Preis 0)
  CF: { name: 'Fenster 3-fach 103×136', preis: 420.0, richtpreis: true },
  CG: { name: 'Fenster 3-fach 40×74', preis: 190.0, richtpreis: true },
  CH: { name: 'Fenster 3-fach 103×99', preis: 360.0, richtpreis: true },
  CI: { name: 'Isolierglas (im Fenster)', preis: 0, richtpreis: true },
  CJ: { name: 'Isolierglas (im Fenster)', preis: 0, richtpreis: true },
  CK: { name: 'Isolierglas (im Fenster)', preis: 0, richtpreis: true },
  CL: { name: 'Hebeschiebetür 3-fach 228×225', preis: 3900.0, richtpreis: true },
  CM: { name: 'Hebeschiebetür-Flügel (mit der Tür)', preis: 0, richtpreis: true },
  CN: { name: 'Isolierglas (mit der Tür)', preis: 0, richtpreis: true },
  CO: { name: 'Haustür gedämmt 103×212, komplett', preis: 1900.0, richtpreis: true },
  CP: { name: 'Multifunktionsband 3E', preis: 3.2, einheit: 'lfm', richtpreis: true },
  CQ: { name: 'Fensterbank-Anschlussband', preis: 4.5, einheit: 'lfm', richtpreis: true },
  CR: { name: 'Butyl-Abdichtungsband 300', preis: 5.0, einheit: 'lfm', richtpreis: true },
  CS: { name: 'Fensterrahmenschraube 7,5×132', preis: 0.32, richtpreis: true },
  CT: { name: 'Tragklotz', preis: 0.15, richtpreis: true },
  CU: { name: 'Alu-Fensterbank 195', preis: 22.0, einheit: 'lfm', richtpreis: true },
  CV: { name: 'Bodeneinstandsprofil 190', preis: 38.0, einheit: 'lfm', richtpreis: true },
  // Holzfassade Stülpschalung (codes.json 2.3, M3)
  CW: { name: 'Douglasie 19×146 (Stülpschalung)', preis: 3.6, einheit: 'lfm', richtpreis: true },
  CX: { name: 'Eckbrett Douglasie 45×195', preis: 11.0, einheit: 'lfm', richtpreis: true },
  CY: { name: 'Eckbrett Douglasie 45×145', preis: 8.5, einheit: 'lfm', richtpreis: true },
  CZ: { name: 'Lüftungsprofil Alu gelocht 30', preis: 2.4, einheit: 'lfm', richtpreis: true },
  DA: { name: 'Holzbauschraube 6×140', preis: 0.18, richtpreis: true },
  DB: { name: 'Edelstahl-Fassadenschraube 4,5×70', preis: 0.11, richtpreis: true },
  DC: { name: 'Edelstahl-Fassadenschraube 4,5×50', preis: 0.08, richtpreis: true },
  // Gerüst (codes.json 2.5): Miete samt Auf- und Abbau, kein Kaufteil
  DG: { name: 'Fassadengerüst 73 cm (Miete)', preis: null },
  DH: { name: 'Dachfang mit Schutzwand 2 m (Miete)', preis: null },
  DI: { name: 'Gerüstleiter (Miete)', preis: null },
  // 21.12.2026: Bodenplatte (Sperrbahn) und Aussteifung der Wände (Lochblech über den Elementstoß)
  DD: { name: 'Mauersperrbahn R 500, 19 cm (Außenwand)', preis: 3.2, einheit: 'm2', richtpreis: true },
  DE: { name: 'Mauersperrbahn R 500, 14 cm (Innenwand)', preis: 3.2, einheit: 'm2', richtpreis: true },
  // 22.12.2026 (codes.json 2.6): Wände im Detailgrad der Dachschritte. Hilfsmittel: Miete bzw. Verschnitt, kein Kaufteil
  DJ: { name: 'Ausgleichsklötze Kunststoff 70×70', preis: 0.35, richtpreis: true },
  DK: { name: 'Quellmörtel zum Unterstopfen', preis: null },
  DL: { name: 'Richtstütze bis 2,60 m (Miete)', preis: null },
  DM: { name: 'Dachlatte 30/50, Montagehilfe (mehrfach nutzen)', preis: null },
  DN: { name: 'Anschlagbrett 24×200, 30 cm (Verschnitt)', preis: null },
  DP: { name: 'Unterleghölzer 8 cm (Verschnitt)', preis: null },
  DS: { name: 'Futterstreifen OSB 12', preis: null },
  DT: { name: 'Klappbock bis 1,30 m', preis: null },
  DU: { name: 'Erdnagel 80 cm', preis: null },
  // Gartenstudio (Buchstaben SA–SZ, biy-revit-tools rules/studio/codes.json)
  SA: { name: 'Schwelle / Rähm 60/160', preis: 7.85, einheit: 'lfm', richtpreis: true },
  SB: { name: 'Bodenbalken 60/200', preis: 11.32, einheit: 'lfm', richtpreis: true },
  SC: { name: 'Schraubfundament 76 × 1400', preis: 113, richtpreis: true }, // seit 01.01.2027 ersetzt durch SL
  SD: { name: 'Sparren 60/160', preis: 7.85, einheit: 'lfm', richtpreis: true },
  SE: { name: 'Sturz, Riegel und Füllholz 60/160', preis: 7.85, einheit: 'lfm', richtpreis: true },
  SF: { name: 'Schraube VG 8×220', preis: 1.1, richtpreis: true },
  SG: { name: 'Dampfsperre selbstklebend', preis: 7, einheit: 'm2', richtpreis: true },
  SH: { name: 'Randholz Dach 60/120', preis: 5.89, einheit: 'lfm', richtpreis: true },
  SI: { name: 'PIR-Dämmplatte 120', preis: 39.67, einheit: 'm2', richtpreis: true },
  SJ: { name: 'EPDM-Dachfolie mit Kleber, ein Stück', preis: 622, richtpreis: true },
  SK: { name: 'Holzpflock 40×40, 50 cm', preis: 0.8, richtpreis: true },
  SL: { name: 'Betonfundament, selbst gemischt: je 2 Säcke Zement, 270 kg Kies', preis: 23, richtpreis: true },
  SM: { name: 'Balkenschuh 60×130', preis: 5, richtpreis: true },
  SN: { name: 'Balkenschuh 60×130, Lappen innen', preis: 6, richtpreis: true },
  SO: { name: 'Kammnagel 4×40', preis: 0.03, richtpreis: true },
  SP: { name: 'Winkel 105 mit Schrauben und Betonschraube', preis: 3.5, richtpreis: true },
  SQ: { name: 'Nagergitter 13 mm', preis: 6, einheit: 'm2', richtpreis: true },
  SR: { name: 'Dämmplatte 200 (Boden)', preis: 14.55, einheit: 'm2', richtpreis: true },
  SS: { name: 'Holzbauschraube 5×60', preis: 0.05, richtpreis: true },
  ST: { name: 'Elastomerstreifen 60×5', preis: 1.5, richtpreis: true },
  SU: { name: 'Fassadenprofil Lärche 19×146', preis: 3.5, einheit: 'lfm', richtpreis: true },
  SV: { name: 'Eckbrett Lärche 24×150', preis: 3.75, einheit: 'lfm', richtpreis: true },
  SW: { name: 'Schalrahmen 30×30, 20 cm hoch', preis: 6, richtpreis: true },
  SX: { name: 'Dachrandblech Alu, je Seite', preis: 42, richtpreis: true },
  SY: { name: 'Traufblech Alu, 5,30 m', preis: 37, richtpreis: true },
  SZ: { name: 'Dachrinnen-Set 6 m, halbrund 100', preis: 209.9, richtpreis: true },
  TA: { name: 'Rinnenhalter (im Set)', preis: 0, richtpreis: true },
  TB: { name: 'Fallrohr (im Set)', preis: 0, richtpreis: true },
  TC: { name: 'Fenster 100×100, 3-fach', preis: 165, richtpreis: true },
  TD: { name: 'Fensterflügel (im Fenster)', preis: 0, richtpreis: true },
  TE: { name: 'Glas (im Fenster)', preis: 0, richtpreis: true },
  TF: { name: 'Glastür 100×200, 3-fach', preis: 270, richtpreis: true },
  TG: { name: 'Türflügel (mit der Tür)', preis: 0, richtpreis: true },
  TH: { name: 'Glas (mit der Tür)', preis: 0, richtpreis: true },
  TI: { name: 'Fensterbank / Schwellenblech Alu 150', preis: 16, einheit: 'lfm', richtpreis: true },
  TJ: { name: 'Laminat 8 mm mit Holzfaser-Unterlage', preis: 13.5, einheit: 'm2', richtpreis: true },
  TK: { name: 'Kies 16/32 auf Vlies, je Seite', preis: 18, richtpreis: true },
  TL: { name: 'Stufe aus 6 Gehwegplatten 50×50×5', preis: 22, richtpreis: true },
  TM: { name: 'Edelstahlschraube 4,5×50 (Fassade)', preis: 0.12, richtpreis: true },
  TN: { name: 'Edelstahlschraube 4,5×70 (Eckbretter)', preis: 0.18, richtpreis: true },
  TO: { name: 'Leerrohr DN 50 für die Erde, mit Zugband', preis: 1.5, einheit: 'lfm', richtpreis: true },
  TP: { name: 'Warnband Kabel', preis: 0.15, einheit: 'lfm', richtpreis: true },
  TQ: { name: 'Erdkabel NYY-J 3×2,5', preis: 1.9, einheit: 'lfm', richtpreis: true },
  TR: { name: 'Mantelleitung NYM-J 3×2,5', preis: 1.2, einheit: 'lfm', richtpreis: true },
  TT: { name: 'Sockelkanal 20×55 mit Ecken und Schrauben', preis: 10, einheit: 'lfm', richtpreis: true },
  TU: { name: 'Kabelkanal 60×60', preis: 8, einheit: 'lfm', richtpreis: true },
  TV: { name: 'Kabelkanal 15×30', preis: 2, einheit: 'lfm', richtpreis: true },
  TW: { name: 'Kleinverteiler mit FI und 2 Sicherungen', preis: 80, richtpreis: true },
  TX: { name: 'Steckdose zweifach, Aufputz', preis: 9, richtpreis: true },
  TY: { name: 'Lichtschalter, Aufputz', preis: 6, richtpreis: true },
  TZ: { name: 'LED-Leuchte 120 cm', preis: 25, richtpreis: true },
  UA: { name: 'Wandheizgerät 1.500 W mit Stecker', preis: 90, richtpreis: true },
  UB: { name: 'Eingangstür mit Schloss 100×200', preis: 770, richtpreis: true },
  DQ: { name: 'Luftdicht-Klebeband 60 mm', preis: 0.9, einheit: 'lfm', richtpreis: true },
  DR: { name: 'Luftdicht-Anschlussband 150 mm', preis: 2.6, einheit: 'lfm', richtpreis: true },
  DV: { name: 'Fensterflügel mit Glas (im Fenster 103×136)', preis: 0, richtpreis: true },
  DW: { name: 'Fensterflügel mit Glas (im Fenster 40×74)', preis: 0, richtpreis: true },
  DX: { name: 'Fensterflügel mit Glas (im Fenster 103×99)', preis: 0, richtpreis: true },
  DY: { name: 'KG-Rohr DN 100', preis: 6.5, einheit: 'lfm', richtpreis: true },
  DZ: { name: 'KG-Bogen DN 100, 45°', preis: 3.0, richtpreis: true },
  EA: { name: 'KG-Abzweig DN 100/100, 45°', preis: 6.0, richtpreis: true },
  EB: { name: 'Schutzrohr Wärmepumpe DN 200', preis: 18.0, einheit: 'lfm', richtpreis: true },
  EC: { name: 'Schutzrohr-Bogen DN 200, 45°', preis: 14.0, richtpreis: true },
  ED: { name: 'Mehrspartenhauseinführung', preis: 450.0, richtpreis: true },
  EE: { name: 'Entlüftungsrohr DN 70', preis: 12.0, einheit: 'lfm', richtpreis: true },
  EF: { name: 'Durchgangspfanne DN 125', preis: 95.0, richtpreis: true },
  EG: { name: 'Anschlussring Unterdach (im Bausatz)', preis: 0, richtpreis: true },
  EH: { name: 'Anschlussschlauch (im Bausatz)', preis: 0, richtpreis: true },
  EI: { name: 'Luftdichte Rohrmanschette', preis: 9.0, richtpreis: true },
  EJ: { name: 'WC-Anschlussstück DN 90 gerade', preis: 18.0, richtpreis: true },
  // Abwasser Bad und Technik (Modul AB)
  ER: { name: 'Abwasserrohr DN 100', preis: 16.0, einheit: 'lfm', richtpreis: true },
  ES: { name: 'Bogen DN 90, 45°', preis: 7.0, richtpreis: true },
  ET: { name: 'Bogen DN 50, 45°', preis: 3.0, richtpreis: true },
  EU: { name: 'Abzweig DN 100/50 (für die Dusche)', preis: 13.0, richtpreis: true },
  EV: { name: 'Bogenabzweig DN 100/90 (für das WC)', preis: 22.0, richtpreis: true },
  EW: { name: 'Abzweig DN 90/50, 45° (für den Waschtisch)', preis: 12.0, richtpreis: true },
  EX: { name: 'Reduktion DN 100/70', preis: 8.0, richtpreis: true },
  EY: { name: 'Muffenstopfen DN 50', preis: 2.0, richtpreis: true },
  EZ: { name: 'Rohrschelle DN 50 mit Stockschraube', preis: 4.0, richtpreis: true },
  FA: { name: 'Rohrschelle DN 70 für die Montageschiene', preis: 5.0, richtpreis: true },
  FB: { name: 'Montageschiene mit 2 Schrauben', preis: 8.0, richtpreis: true },
  FE: { name: 'Gipskartonplatte 12,5 imprägniert (Bad)', preis: 6.2, einheit: 'm2', richtpreis: true },
  FF: { name: 'Schnellbauschraube 3,9×35 Grobgewinde', preis: 0.014, richtpreis: true },
  FC: { name: 'Rohrschelle DN 90 für die Montageschiene', preis: 6.0, richtpreis: true },
  FD: { name: 'Rohrschelle DN 50 für die Montageschiene', preis: 4.0, richtpreis: true },
  // Trinkwasser Bad (Modul TW)
  FG: { name: 'Querholz 60/100 für die Wandwinkel', preis: 4.5, einheit: 'lfm', richtpreis: true },
  FH: { name: 'Systemrohr d 16', preis: 2.5, einheit: 'lfm', richtpreis: true },
  FI: { name: 'T-Stück d 20/16/20', preis: 14.0, richtpreis: true },
  FJ: { name: 'Wandwinkel d 20 mit Gewinde 1/2″', preis: 16.0, richtpreis: true },
  FK: { name: 'Kupplung d 20', preis: 8.0, richtpreis: true },
  FL: { name: 'Verschlusskappe d 20', preis: 6.0, richtpreis: true },
  FM: { name: 'Verschlusskappe d 16', preis: 5.0, richtpreis: true },
  FN: { name: 'Rohrschelle d 20 mit Stockschraube', preis: 2.5, richtpreis: true },
  FO: { name: 'Dämmschlauch 4 mm rot (warm)', preis: 1.2, einheit: 'lfm', richtpreis: true },
  FP: { name: 'Dämmschlauch 4 mm blau (kalt)', preis: 1.2, einheit: 'lfm', richtpreis: true },
  FQ: { name: 'Holzbauschraube 6×100', preis: 0.25, richtpreis: true },
  FR: { name: 'Winkelschraube 5×40', preis: 0.08, richtpreis: true },
  // Vorwand Bad (Modul VO)
  FS: { name: 'Sechskantschraube 8×50', preis: 0.2, richtpreis: true },
  FT: { name: 'Schnellbauschraube 3,9×45 Grobgewinde', preis: 0.016, richtpreis: true },
  FU: { name: 'Übergang d 16 auf Gewinde 1/2″', preis: 9.0, richtpreis: true },
  FV: { name: 'Übergangswinkel d 16 auf Gewinde 1/2″', preis: 12.0, richtpreis: true },
  // Elektro in den Wänden
  FW: { name: 'Mantelleitung NYM-J 5×1,5', preis: 1.2, einheit: 'lfm', richtpreis: true },
  FX: { name: 'Mantelleitung NYM-J 3×1,5', preis: 0.75, einheit: 'lfm', richtpreis: true },
  FY: { name: 'Kabelschelle 8–12 mm mit Schraube 3,5×25', preis: 0.35, richtpreis: true },
  FZ: { name: 'Gerätedose für Hohlwand, tief', preis: 1.6, richtpreis: true },
  GA: { name: 'Mantelleitung NYM-J 5×2,5', preis: 1.9, einheit: 'lfm', richtpreis: true },
  GB: { name: 'Netzwerkkabel Cat 7', preis: 1.0, einheit: 'lfm', richtpreis: true },
  // Wasseranschluss Küche (Modul KW)
  GC: { name: 'Montageblech 62,5 × 12 cm, 2 mm, gelocht', preis: 12, richtpreis: true },
  GD: { name: 'Wandwinkel d 16 mit Gewinde 1/2″', preis: 14, richtpreis: true },
  GE: { name: 'Baustopfen 1/2″', preis: 0.6, richtpreis: true },
  GF: { name: 'Dämmschlauch 9 mm blau (kalt)', preis: 1.5, einheit: 'lfm', richtpreis: true },
  GG: { name: 'Dämmschlauch 9 mm rot (warm)', preis: 1.5, einheit: 'lfm', richtpreis: true },
  GH: { name: 'Winkelschraube 5×50', preis: 0.1, richtpreis: true },
  GJ: { name: 'Bohrschraube 4,8×16', preis: 0.06, richtpreis: true },
  // Technikraum (Modul TE)
  GK: { name: 'Latte 40×60', preis: 1.6, einheit: 'lfm', richtpreis: true },
  GL: { name: 'Montageplatte OSB 22 mm, 75 × 130 cm', preis: 14, richtpreis: true },
  GM: { name: 'Frostsicherer Außenhahn für die Wand', preis: 95, richtpreis: true },
  GN: { name: 'Luftdichte Manschette für den Außenhahn', preis: 9, richtpreis: true },
  GO: { name: 'Mehrschichtrohr d 25', preis: 5.5, einheit: 'lfm', richtpreis: true },
  GP: { name: 'Pressbogen d 25, 90°', preis: 14, richtpreis: true },
  GQ: { name: 'T-Stück d 25/20/25', preis: 19, richtpreis: true },
  GR: { name: 'T-Stück d 25/16/25', preis: 19, richtpreis: true },
  GS: { name: 'T-Stück d 20/20/16', preis: 15, richtpreis: true },
  GT: { name: 'T-Stück d 16', preis: 13, richtpreis: true },
  GU: { name: 'Absperrhahn d 16', preis: 28, richtpreis: true },
  GV: { name: 'Absperrhahn d 20', preis: 32, richtpreis: true },
  GW: { name: 'Absperrhahn d 25', preis: 40, richtpreis: true },
  GX: { name: 'Übergang d 25 mit Überwurfmutter', preis: 13, richtpreis: true },
  GY: { name: 'Verschlusskappe d 25', preis: 8, richtpreis: true },
  GZ: { name: 'Pressbogen 15 mm für den Außenhahn', preis: 6, richtpreis: true },
  HA: { name: 'Übergang d 16 auf 15 mm', preis: 9, richtpreis: true },
  HB: { name: 'Rohrschelle d 16 mit langer Schraube', preis: 2.2, richtpreis: true },
  HC: { name: 'Rohrschelle d 25 mit langer Schraube', preis: 2.6, richtpreis: true },
  HD: { name: 'Dämmschlauch blau für Rohr d 25', preis: 1.8, einheit: 'lfm', richtpreis: true },
  HE: { name: 'Wasserzähler (setzt der Wasserversorger)', preis: 0, richtpreis: true },
  HF: { name: 'Geräteventil für die Waschmaschine', preis: 18, richtpreis: true },
  HG: { name: 'Geruchsverschluss für die Waschmaschine', preis: 24, richtpreis: true },
  HH: { name: 'Ablauftrichter mit Geruchsverschluss', preis: 32, richtpreis: true },
  HJ: { name: 'Abzweig DN 50/50', preis: 7, richtpreis: true },
  HK: { name: 'Abzweig DN 70/50', preis: 9, richtpreis: true },
  HL: { name: 'Reduktion DN 50/40', preis: 4, richtpreis: true },
  HM: { name: 'Rohrschelle DN 50 mit langer Schraube', preis: 3, richtpreis: true },
  EP: { name: 'Türblatt mit Beschlag (in der Haustür)', preis: 0, richtpreis: true },
  EQ: { name: 'Winkel 105 mit 2 Schrauben und Betonschraube', preis: 3.2, richtpreis: true },
  EO: { name: 'Brett 30/100 für die Hausecke', preis: 2, einheit: 'lfm', richtpreis: true },
  DF: { name: 'Lochblech 60×2, 40 cm, mit 16 Kammnägeln', preis: 4.5, richtpreis: true },
}

export const fallbackIcon = asset('/icons/biy_icon.png')

/** Materialcode lesbar machen: KVH-C24-80x160 → „KVH C24 80 × 160 mm“ */
export function formatMaterial(code) {
  if (!code) return ''
  const [gruppe, typ, mass] = code.split('-')
  const m = (mass || '').replace(/x/g, ' × ').replace('.', ',')
  switch (gruppe) {
    case 'KVH': return `KVH ${typ} ${m} mm`
    case 'OSB': return `OSB/${typ} ${m} mm${code.endsWith('-NF') ? ' Nut und Feder' : ''}`
    case 'SCH': return `${{ VG: 'Vollgewinde', TG: 'Teilgewinde', SP: 'Holzschraube', TK: 'Tellerkopf', HB: 'Holzbauschraube', WK: 'Winkelschraube', FA: 'Edelstahl-Fassadenschraube', FR: 'Fensterrahmenschraube', ED: 'Edelstahlschraube', GK: 'Schnellbauschraube', SK: 'Sechskantschraube' }[typ] || 'Schraube'} ${m} mm`
    case 'HFU': return `Holzfaserplatte ${typ}${m ? ' ' + m : ''} mm`.replace('  ', ' ')
    case 'DAE': return `${typ === 'MW' ? 'Mineralwolle' : 'Dämmung'} ${m} mm`
    case 'ZUG': return 'Zuganker verzinkt'
    case 'SPB': return `Mauersperrbahn ${typ} · ${Number(mass) / 10} cm`
    case 'LB': return `Lochblech ${m} mm, verzinkt`
    case 'WV': return `Winkelverbinder ${code.slice(3).replace(/x/g, ' × ').replace('.', ',')} mm, verzinkt`
    case 'NAG': return `Rillennagel ${m} mm`
    case 'KLA': return `Breitrückenklammer ${m} mm`
    case 'RSP': return `Rauspund Fichte ${typ} mm`
    case 'LAT': return `Dachlatte ${typ} ${m} mm`
    case 'DOU': return code.split('-').length > 2 ? `Douglasie ${m} mm${typ === 'STP' ? ' (Stülpschalung)' : ''}` : `Douglasie ${typ.replace(/x/g, ' × ')} mm gehobelt`
    case 'GER': return 'Miete, stellt der Gerüstbauer'
    case 'BRE': return `Brett ${typ} ${m} mm`
    case 'AGK': return 'Ausgleichsklötze, Stärken 1 bis 10 mm'
    case 'QM': return 'Quellmörtel, Sackware'
    case 'RST': return 'Stahl, ausziehbar'
    case 'MDG': return 'Dachlatte S10 30 × 50 mm'
    case 'ANB': return `Brett ${code.slice(4).replace(/x/g, ' × ')} mm`
    case 'UNTERLAGE': return 'KVH-Reste 80 × 160 mm, 30 cm lang'
    case 'KLB': return `Klebeband ${typ} mm`
    case 'UDB': return 'Unterdeckbahn diffusionsoffen'
    case 'WRB': return `Windrispenband ${m} mm`
    case 'GKB': case 'GKBI': return `Gipskarton ${code.split('-')[0]} ${typ.replace('.', ',')} mm`
    case 'NYM': return `NYM-J ${code.split('-').pop().replace('x', ' × ').replace('.', ',')} mm²`
    case 'CAT': return 'Cat 7, geschirmt, halogenfrei'
    case 'KSL': return `Kunststoff halogenfrei, für Kabel ${typ} bis ${mass} mm`
    case 'DOS': return `Loch ${mass} mm, ${code.split('-')[3]} mm tief`
    case 'ISO': return `Dämmschlauch ${mass} mm für Rohr d ${typ}, ${code.endsWith('ROT') ? 'rot' : 'blau'}`
    case 'FF': return `FlowFit ${{ T: 'T-Stück', K: 'Kupplung', KAP: 'Verschlusskappe', WW: 'Anschlusswinkel' }[typ] || typ} d ${code.split('-').slice(2).filter((q) => /^\d/.test(q)).join('/')}${typ === 'WW' ? ' · Rp 1/2' : ''}`
    case 'MSC': return `Montageschiene ${typ}/21, verzinkt`
    case 'RSC': return `Rohrschelle für d ${typ} mit Gummieinlage`
    case 'GEB': if (typ === 'WC' && mass === 'AS') return `Geberit Anschlussstück d ${code.split('-')[3]}, ${Number(code.split('-')[4]) / 10} cm`.replace('.', ',')
      return `Geberit ${code.split('-').slice(1).join(' ').replace(/(\d+)$/, '$1 cm')}`
    case 'PP': if (/^PP-SILENT-\d+-[A-Z]/.test(code)) return silentTeil(code)
      return code.includes('-BOGEN-') || code.includes('-ABZW-') ? silentFt(code) : `Silent-PP ${code.split('-')[2].replace('d', 'd ')} mm`
    case 'ML': return /-(BOGEN|ABZW)-/.test(code) ? `FlowFit ${code.split('-')[1] === 'BOGEN' ? 'Bogen' : 'T-Stück'} ${code.split('-')[2].replace('d', 'd ')}${code.split('-')[3] ? ' · ' + code.split('-')[3] + '°' : ''}` : `Systemrohr ML ${code.split('-')[1].replace('d', 'd ')} mm`
    default: return code
  }
}

/** Formteile aus rules/codes.json (Modul AB): PP-SILENT-110-A50 = Abzweig d 110/50 */
function silentTeil(code) {
  const [, , d, teil] = code.split('-'), [, art, zahl] = teil.match(/^([A-Z]+)(\d*)$/) || [, teil, '']
  const name = { A: 'Abzweig', BA: 'Bogenabzweig', B: 'Bogen', R: 'Reduktion', ST: 'Muffenstopfen' }[art] || 'Formteil'
  return `Silent-PP ${name} d ${d}${art === 'B' ? ` · ${zahl}°` : zahl ? `/${zahl}` : ''}`
}

function silentFt(code) {
  const [, , art, d, w] = code.split('-')
  return `Silent-PP ${art === 'BOGEN' ? 'Bogen' : 'Abzweig'} ${d.replace('d', 'd ').replace('x', '/')}${w ? ' · ' + w.replace('.', ',') + '°' : ''}`
}

export function formatEuro(v) {
  return v == null ? '–' : v.toFixed(2).replace('.', ',') + ' €'
}
