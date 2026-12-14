/**
 * Liest den Revit-Export `biy-export.json` (Schema biy-export/1, docs/data-contract.md in biy-revit-tools)
 * und baut daraus das Modul-Objekt, das GuidePage anzeigt (Materialien, Schritte, 3D-Animation).
 *
 * Mengen, Buchstaben, Schritte und Reihenfolge kommen ausschließlich aus dem Export.
 * Aus der App kommen nur: Katalog je Buchstabe (Bild, Preis) und Schrittvorlagen (Texte, Hinweise).
 */
import { useEffect, useState } from 'react'
import { asset } from '../utils/asset'
import { catalog, fallbackIcon, formatEuro, formatMaterial } from './catalog'
import { fallbackTemplate, stepTemplates } from './stepTemplates'

export const SCHEMA = 'biy-export/1'

const cache = new Map()

/** Lädt einen Export (einmal je URL) und prüft das Schema. */
export function loadExport(path) {
  const url = asset(path)
  if (!cache.has(url)) {
    const p = fetch(url)
      .then((res) => {
        if (!res.ok) throw new Error(`Export nicht gefunden (${res.status}): ${path}`)
        return res.json()
      })
      .then((exp) => {
        validateExport(exp)
        return exp
      })
    p.catch(() => cache.delete(url))
    cache.set(url, p)
  }
  return cache.get(url)
}

export function validateExport(exp) {
  if (!exp || typeof exp !== 'object') throw new Error('Export ist kein JSON-Objekt.')
  if (exp.schema !== SCHEMA) {
    throw new Error(`Unbekannte Export-Version „${exp.schema}“ – die App kennt nur ${SCHEMA}.`)
  }
  for (const k of ['module', 'schritte', 'bauteile', 'positionen']) {
    if (!Array.isArray(exp[k])) throw new Error(`Export unvollständig: „${k}“ fehlt.`)
  }
}

/* ── Hilfen ── */

/**
 * Wandachse eines Moduls: aus module[] (achse, aussen, laenge, hoehe) oder – wenn der Export sie nicht
 * mitliefert – aus den Bauteilen abgeleitet (Richtung der Schwelle, Außenseite = Seite der Außenbeplankung).
 * @returns {{ start: number[], dir: number[], out: number[], laenge: number, hoehe: number, rahmentiefe: number|null }}
 */
export function wallGeometry(exp, modul) {
  const mod = exp.module.find((m) => m.id === modul) || {}
  const teile = exp.bauteile.filter((b) => b.modul === modul && b.lage)
  const center = (b) => [0, 1, 2].map((i) => b.lage.ursprung[i] + (b.lage.x[i] * b.laenge + b.lage.y[i] * b.b + b.lage.z[i] * b.h) / 2)
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
  const corners = (b) => {
    const out = []
    for (const a of [0, b.laenge]) for (const c of [0, b.b]) for (const d of [0, b.h]) {
      out.push([0, 1, 2].map((i) => b.lage.ursprung[i] + b.lage.x[i] * a + b.lage.y[i] * c + b.lage.z[i] * d))
    }
    return out
  }

  if (mod.achse && mod.achse.start && mod.achse.ende) {
    const s = mod.achse.start, e = mod.achse.ende
    const len = Math.hypot(e[0] - s[0], e[1] - s[1]) || 1
    const dir = [(e[0] - s[0]) / len, (e[1] - s[1]) / len, 0]
    return { start: s, dir, out: mod.aussen || [dir[1], -dir[0], 0], laenge: mod.laenge || len, hoehe: mod.hoehe || 2500, rahmentiefe: mod.rahmentiefe || null, abgeleitet: false }
  }

  // Richtung: liegendes Holz (Schwelle/Rähm), sonst längste waagerechte Plattenkante
  const liegend = teile.find((b) => b.bauteilart === 'Schwelle/Rähm' && Math.abs(b.lage.x[2]) < 0.1)
  let dir = liegend ? liegend.lage.x.slice() : [1, 0, 0]
  dir[2] = 0
  const dl = Math.hypot(dir[0], dir[1]) || 1
  dir = dir.map((v) => v / dl)
  let out = [dir[1], -dir[0], 0]
  // Außenseite: Kern = Hölzer, außen liegt die Beplankung „PA“ (sonst gegenüber von „PI“)
  const holz = teile.filter((b) => ['Ständer', 'Schwelle/Rähm', 'Sturz/Riegel'].includes(b.bauteilart))
  if (holz.length) {
    const core = holz.map(center).reduce((a, c) => a + dot(c, out), 0) / holz.length
    const pa = teile.filter((b) => b.rolle === 'PA'), pi = teile.filter((b) => b.rolle === 'PI')
    const side = pa.length ? pa.map(center).reduce((a, c) => a + dot(c, out), 0) / pa.length - core
      : pi.length ? core - pi.map(center).reduce((a, c) => a + dot(c, out), 0) / pi.length : 1
    if (side < 0) out = out.map((v) => -v)
  }
  const all = teile.flatMap(corners)
  if (!all.length) return { start: [0, 0, 0], dir, out, laenge: 2500, hoehe: 2500, rahmentiefe: null, abgeleitet: true }
  const us = all.map((p) => dot(p, dir)), zs = all.map((p) => p[2]), ws = all.map((p) => dot(p, out))
  const u0 = Math.min(...us), u1 = Math.max(...us), z0 = Math.min(...zs), z1 = Math.max(...zs)
  // Start auf der Kernmitte, damit „außen“ positiv ist
  const hw = holz.length ? holz.flatMap(corners).map((p) => dot(p, out)) : ws
  const wm = (Math.min(...hw) + Math.max(...hw)) / 2
  const start = [0, 1, 2].map((i) => dir[i] * u0 + out[i] * wm + (i === 2 ? z0 : 0))
  return { start, dir, out, laenge: u1 - u0, hoehe: z1 - z0, rahmentiefe: Math.max(...hw) - Math.min(...hw), abgeleitet: true }
}

/** Häufigstes Achsmaß der Ständer (mm) aus ihren Lagen, für {raster} */
export function rasterOf(exp, modul) {
  const g = wallGeometry(exp, modul)
  const us = exp.bauteile
    .filter((b) => b.modul === modul && b.bauteilart === 'Ständer' && b.lage)
    .map((b) => {
      const { ursprung: o, x, y, z } = b.lage
      const c = [0, 1, 2].map((i) => o[i] + (x[i] * b.laenge + y[i] * b.b + z[i] * b.h) / 2)
      return (c[0] - g.start[0]) * g.dir[0] + (c[1] - g.start[1]) * g.dir[1]
    })
    .sort((a, b) => a - b)
  if (us.length < 2) return null
  const count = new Map()
  for (let i = 1; i < us.length; i++) {
    const d = Math.round(us[i] - us[i - 1])
    if (d > 1) count.set(d, (count.get(d) || 0) + 1)
  }
  let best = null, n = 0
  for (const [d, c] of count) if (c > n || (c === n && d > best)) { best = d; n = c }
  return best
}

const fmtCm = (mm) => (mm / 10).toLocaleString('de-DE', { maximumFractionDigits: 1 }) + ' cm'

/** Platzhalter im Vorlagentext ersetzen */
export function fillText(text, { teile, raster, modul }) {
  const count = (key) => teile.filter((b) => b.rolle === key || b.buchstabe === key || b.bauteilart === key).reduce((s, b) => s + (b.menge || 1), 0)
  return (text || '')
    // [[…]] = Satz nur zeigen, wenn alle {n:X} / {?X} darin mindestens 1 ergeben
    .replace(/\[\[([^\]]*)\]\]/g, (_, part) => ([...part.matchAll(/\{(?:n:|\?)([^}]+)\}/g)].every((m) => count(m[1]) > 0) ? part : ''))
    .replace(/\{\?[^}]+\}/g, '')
    .replace(/\{n:([^}]+)\}/g, (_, key) => String(count(key)))
    .replace(/\{raster\}/g, raster ? fmtCm(raster) : 'dem Raster')
    .replace(/\{modul\}/g, modul)
    .replace(/\s{2,}/g, ' ')
    .trim()
}

function zuschnittText(p) {
  if (!p.zuschnitte || !p.zuschnitte.length) return null
  return p.zuschnitte.map((z) => `${z.stueck} × ${z.laenge}${z.b ? ` × ${z.b}` : ''} mm`).join(', ')
}

/**
 * Baut das GuidePage-Modul aus Meta-Daten (modules.js) und Export.
 * @param {object} meta  Eintrag aus modules.js mit `export: { datei, modul }`
 * @param {object} exp   geladener Export
 */
export function buildGuideModule(meta, exp) {
  const modul = meta.export.modul
  if (!exp.module.some((m) => m.id === modul)) throw new Error(`Modul ${modul} fehlt im Export.`)

  const materials = exp.positionen
    .filter((p) => p.modul === modul)
    .sort((a, b) => a.buchstabe.length - b.buchstabe.length || a.buchstabe.localeCompare(b.buchstabe))
    .map((p) => {
      const kat = catalog[p.buchstabe] || {}
      const preis = kat.preis ?? null
      const total = preis == null ? null : Math.round(preis * p.stueck * 100) / 100
      return {
        key: p.buchstabe,
        name: kat.name || p.name || p.bauteilart || 'Bauteil',
        dimension: formatMaterial(p.material),
        detail: zuschnittText(p) || formatMaterial(p.material),
        material: p.material,
        icon: kat.icon || fallbackIcon,
        qty: p.stueck,
        lfm: p.lfm,
        m2: p.m2,
        price: formatEuro(preis),
        total: formatEuro(total),
        totalValue: total || 0,
        shopUrl: kat.shopUrl,
        unmapped: !catalog[p.buchstabe],
      }
    })

  const raster = rasterOf(exp, modul)
  const teileVon = (id) => exp.bauteile.filter((b) => b.schritt === id).sort((a, b) => a.reihenfolge - b.reihenfolge)
  const schritte = exp.schritte.filter((s) => s.modul === modul).sort((a, b) => a.nr - b.nr)

  const source = { exp, modul } // ein Objekt für alle Schritte → die 3D-Szene wird nur einmal gebaut
  const steps = schritte.map((s) => {
    const tpl = stepTemplates[s.vorlage] || fallbackTemplate
    const teile = teileVon(s.id)
    const letters = [...new Set(teile.map((b) => b.buchstabe).filter(Boolean))].sort()
    return {
      id: s.id,
      no: String(s.nr).padStart(2, '0'),
      title: s.titel,
      vorlage: s.vorlage,
      time: tpl.time,
      focus: tpl.focus,
      image: meta.photos?.[s.id] ? asset(meta.photos[s.id]) : undefined,
      animation: { scene: 'wand', steps: [s.nr], source },
      materials: letters,
      text: fillText(tpl.text, { teile, raster, modul }),
      notes: tpl.notes,
      missingTemplate: !stepTemplates[s.vorlage],
    }
  })

  const meldungen = (exp.meldungen || []).filter(
    (m) => !m.bauteil || m.bauteil.startsWith(modul + '-'),
  )

  return { ...meta, materials, steps, meldungen, projekt: exp.projekt }
}

/**
 * Hook: Modul mit Export-Daten. Module ohne `export` (Platzhalter) gehen unverändert durch.
 * @returns {{ module: object|null, status: 'ready'|'loading'|'error', error?: string }}
 */
export function useGuideModule(meta) {
  const needs = !!(meta && meta.export)
  const [state, setState] = useState({ key: null, module: null, error: null })
  const key = needs ? meta.id + '|' + meta.export.datei : null

  useEffect(() => {
    if (!needs) return undefined
    let alive = true
    // Export direkt im Speicher (vom Nutzer gewählte Datei) oder per URL laden
    const src = meta.export.inline
      ? Promise.resolve(meta.export.inline).then((exp) => { validateExport(exp); return exp })
      : loadExport(meta.export.datei)
    src
      .then((exp) => { if (alive) setState({ key, module: buildGuideModule(meta, exp), error: null }) })
      .catch((e) => { if (alive) setState({ key, module: null, error: e.message || String(e) }) })
    return () => { alive = false }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key])

  if (!needs) return { module: meta, status: 'ready' }
  if (state.key !== key) return { module: null, status: 'loading' }
  if (state.error) return { module: null, status: 'error', error: state.error }
  return { module: state.module, status: 'ready' }
}
