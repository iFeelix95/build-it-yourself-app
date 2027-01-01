/**
 * Schutz fürs Haus: Gartenstudio und Bungalow teilen sich den Programmcode, aber keine Daten. Dieser Test vergleicht jedes
 * Drehbuch, jede Zeichnung und jede Anleitungsseite des Bungalows mit dem abgelegten Stand (scripts/haus-stand.json).
 * Aufruf:  node scripts/test-haus-unveraendert.mjs          prüfen
 *          node scripts/test-haus-unveraendert.mjs --neu    Stand neu ablegen, nur nach einer gewollten Änderung am Haus
 */
import crypto from 'node:crypto'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { createServer } from 'vite'

const ordner = process.env.BIY_APP || fileURLToPath(new URL('..', import.meta.url)), ablage = fileURLToPath(new URL('./haus-stand.json', import.meta.url))
const DATEN = '/data/project-automation/'
const server = await createServer({ root: ordner, configFile: false, appType: 'custom', logLevel: 'error', server: { middlewareMode: true, hmr: false, ws: false, watch: null }, optimizeDeps: { noDiscovery: true, include: [] }, cacheDir: path.join('/tmp', `biy-vite-${process.pid}`) })
const lade = (p) => server.ssrLoadModule(p)
const [{ normExport }, { regie }, { buildRoofPlan, bbox, MODUL_SZENE }, { dachBlatt }, { buildAnrissPlan }, { alsStab, hatWandRegie, wandRegie }, { wandBlatt }, { modulRegie }, { buildModulPlan }, { modulesFromExport, moduleForWall, moduleForZusatz }, { buildGuideModule }] = await Promise.all([
  'data/exportNorm.js', 'anim/dachRegie.js', 'anim/roofPlan.js', 'anim/dachPlaene.js', 'anim/anrissPlan.js', 'anim/wandRegie.js', 'anim/wandPlaene.js', 'anim/modulRegie.js', 'anim/modulPlaene.js', 'data/useModules.js', 'data/biyExport.js'].map((p) => lade(`/src/${p}`)))

const exp = normExport(JSON.parse(fs.readFileSync(path.join(ordner, 'public', DATEN, 'biy-export.json'), 'utf8')))
/** Bauteile nur als Kennung, sonst wird die Ausgabe riesig. Zufällige Nummern der Bildausschnitte zählen nicht */
const kurz = (wert) => crypto.createHash('sha1').update((JSON.stringify(wert, (k, v) => (v && typeof v === 'object' && !Array.isArray(v) && v.id && v.bauteilart ? `#${v.id}` : v)) ?? 'leer').replace(/\bbb\d+\b/g, 'bb')).digest('hex').slice(0, 12)
const stand = {}
const ecken = exp.bauteile.filter((b) => /^W\d+$/.test(b.modul) && b.lage && b.bauteilart === 'Schwelle/Rähm').flatMap((b) => {
  const { ursprung: o, x, y, z } = b.lage
  return [0, b.laenge].flatMap((p) => [0, b.b].flatMap((q) => [0, b.h].map((r) => [0, 1, 2].map((i) => o[i] + x[i] * p + y[i] * q + z[i] * r))))
})
const haus = bbox(ecken), DACH = /^(DE|DA|DH|HU|GW|GO|BO|WR)\./, alle = exp.bauteile.filter((b) => DACH.test(b.schritt || ''))
for (const s of exp.schritte) {
  let buch = null, blatt = null
  if (hatWandRegie(exp, s)) {
    const stab = new Map(), st = (b) => { if (!stab.has(b)) stab.set(b, alsStab(b)); return stab.get(b) }
    buch = wandRegie(s, exp, s.modul, st); blatt = wandBlatt(s, exp, s.modul)
  } else if (MODUL_SZENE.test(s.modul)) { buch = modulRegie(s, exp); const p = buildModulPlan(exp, s.id); blatt = p && dachBlatt(p, exp) }
  else if (DACH.test(s.id)) { buch = regie(s, alle.filter((b) => b.schritt === s.id), haus, alle, exp); blatt = dachBlatt((/^(BO|WR)\./.test(s.id) ? buildAnrissPlan : buildRoofPlan)(exp, s.id), exp) }
  stand[`Animation ${s.id}`] = kurz(buch); stand[`Zeichnung ${s.id}`] = kurz(blatt)
}
const module = modulesFromExport(exp, `${DATEN}biy-export.json`)
stand['Übersicht'] = kurz(module)
for (const m of module.filter((q) => q.export)) for (const q of [m, ...(m.wandAuswahl || []).map((w) => moduleForWall(m, w.id)), ...(m.zusatz || []).map((z) => moduleForZusatz(m, z.id))]) stand[`Anleitung ${q.id}`] = kurz(buildGuideModule(q, exp))
await server.close()

if (process.argv.includes('--neu')) { fs.writeFileSync(ablage, `${JSON.stringify(stand, null, 1)}\n`); console.log(`Haus-Stand abgelegt: ${Object.keys(stand).length} Einträge`); process.exit(0) }
const soll = JSON.parse(fs.readFileSync(ablage, 'utf8')), anders = [...new Set([...Object.keys(soll), ...Object.keys(stand)])].filter((k) => soll[k] !== stand[k])
for (const k of anders) console.error('GEÄNDERT', k)
console.log(anders.length ? `Haus: ${anders.length} von ${Object.keys(soll).length} Einträgen anders als der abgelegte Stand` : `Haus unverändert: ${Object.keys(soll).length} Einträge geprüft`)
process.exit(anders.length ? 1 : 0)
