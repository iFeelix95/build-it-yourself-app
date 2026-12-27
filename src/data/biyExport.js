/**
 * Liest den Revit-Export `biy-export.json` (Schema biy-export/1, docs/data-contract.md in biy-revit-tools)
 * und baut daraus das Modul-Objekt, das GuidePage anzeigt (Materialien, Schritte, 3D-Animation).
 *
 * Mengen, Buchstaben, Schritte und Reihenfolge kommen ausschließlich aus dem Export.
 * Aus der App kommen nur: Katalog je Buchstabe (Bild, Preis) und Schrittvorlagen (Texte, Hinweise).
 */
import { BLATT_HUELLE } from '../anim/huellePlaene.js'
import { BLATT_DRAUSSEN } from '../anim/draussenPlaene.js'
import { BLATT_TERRASSE } from '../anim/terrassePlaene.js'
import { normExport } from './exportNorm.js'
import { grundFuer, raeumeAblaufAuf, schrittStaende } from './baustand.js'
import { toolsForStep, toolsFromText, toolList } from './tools'
import { useEffect, useState } from 'react'
import { asset } from '../utils/asset'
import { catalog, fallbackIcon, formatEuro, formatMaterial } from './catalog'
import { preise } from './preise'
import { fallbackTemplate, templateFor } from './stepTemplates'
import { dachSchritte, szeneVon } from '../anim/roofPlan'
import { hatWandRegie } from '../anim/wandRegie'

/**
 * Bauabschnitte, die die gemeinsame Dach-/Hüllen-Szene (roofScene) zeigen. Seit steps.json 4.15 ist „Decke und Dach“
 * geteilt: Decke, Dachstuhl, Unterdach, Eindeckung. 'dach' = ältere Exporte mit einem gemeinsamen Abschnitt.
 */
export const SZENE_DACH = ['decke', 'dachstuhl', 'unterdach', 'eindeckung', 'dach', 'huelle']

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
        return raeumeAblaufAuf(normExport(exp))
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

/**
 * Grundriss aus allen Wandmodulen des Exports (Revit-Koordinaten, mm).
 * Kern je Wand = Achse ± Rahmentiefe; bei Außenwänden wird die Lage des Kerns zur Achse aus einer Wand
 * mit Bauteilen übernommen (Revit-Achse liegt nicht immer in Kernmitte), sonst mittig.
 * @returns {{ min: number[], max: number[], waende: { id: string, art: string, ecken: number[][] }[] } | null}
 */
export function buildingFootprint(exp) {
  const walls = exp.module.filter((m) => m.typ === 'wand' && m.achse && m.achse.start && m.achse.ende)
  if (!walls.length) return null
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
  // Versatz Kern ↔ Achse (in Richtung außen) aus einer Außenwand mit Bauteilen
  let versatz = null
  for (const m of walls.filter((w) => w.art !== 'IW')) {
    const holz = exp.bauteile.filter((b) => b.modul === m.id && b.lage && ['Ständer', 'Schwelle/Rähm'].includes(b.bauteilart))
    if (!holz.length) continue
    const ws = holz.flatMap((b) => [0, b.h].flatMap((d) => [0, b.b].map((c) =>
      dot([0, 1, 2].map((i) => b.lage.ursprung[i] + b.lage.y[i] * c + b.lage.z[i] * d - m.achse.start[i]), m.aussen))))
    versatz = [Math.min(...ws), Math.max(...ws)]
    break
  }
  const waende = walls.map((m) => {
    const s = m.achse.start, e = m.achse.ende
    const out = m.aussen || [0, 0, 0], t = m.rahmentiefe || 160
    const [w0, w1] = m.art !== 'IW' && versatz ? versatz : [-t / 2, t / 2]
    const p = (pt, w) => [pt[0] + out[0] * w, pt[1] + out[1] * w]
    return { id: m.id, art: m.art, ecken: [p(s, w0), p(e, w0), p(e, w1), p(s, w1)] }
  })
  const aw = waende.filter((w) => w.art !== 'IW')
  const pts = (aw.length ? aw : waende).flatMap((w) => w.ecken)
  const fp = {
    min: [Math.min(...pts.map((q) => q[0])), Math.min(...pts.map((q) => q[1]))],
    max: [Math.max(...pts.map((q) => q[0])), Math.max(...pts.map((q) => q[1]))],
    waende,
    platte: null,
  }
  // Echte Bodenplatte aus Revit (decken[], seit hsb-export 1.1) hat Vorrang vor dem abgeleiteten Umriss
  const bp = bodenplatte(exp)
  if (bp) {
    fp.platte = bp
    fp.min = [Math.min(...bp.kontur.map((q) => q[0])), Math.min(...bp.kontur.map((q) => q[1]))]
    fp.max = [Math.max(...bp.kontur.map((q) => q[0])), Math.max(...bp.kontur.map((q) => q[1]))]
  }
  return fp
}

/** Bodenplatte aus `decken[]` (unterste Decke), oder null */
export function bodenplatte(exp) {
  const d = (exp.decken || []).filter((x) => x.kontur && x.kontur.length >= 3)
  return d.find((x) => x.art === 'bodenplatte') || null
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

/** Wände mit Reiter „Maße“: erst W1 (Felix 16.12.), seit 21.12.2026 alle Wände (alle 89 Wandschritte offline geprüft) */
export const MASSE_WAENDE = /^W\d+$/

const fmtCm = (mm) => (mm / 10).toLocaleString('de-DE', { maximumFractionDigits: 1 }) + ' cm'

/**
 * Werte einer Vorwand (Modul typ 'vorwand') für die Schritttexte ({v:…}), alles aus dem Export.
 * Lage „ab linkem Ende“ = vom Raum aus gesehen (module.links_rechts: +1 → t wächst nach rechts).
 */
export function vorwandVars(exp, modul) {
  const m = exp.module.find((x) => x.id === modul)
  if (!m || m.typ !== 'vorwand' || !m.vorwand) return {}
  const vw = m.vorwand, lr = (m.links_rechts ?? 1) >= 0 ? 1 : -1
  const vonLinks = (t) => (lr > 0 ? t - vw.t0 : vw.t1 - t)
  const teile = exp.bauteile.filter((b) => b.modul === modul)
  const v = {}
  if (m.rohwand && vw.vorderkante_d != null) v.tiefe = fmtCm(vw.vorderkante_d - m.rohwand.raumseite_d)
  if (vw.hoehe) v.hoehe = fmtCm(vw.hoehe)
  v.laenge = fmtCm(vw.t1 - vw.t0)
  const ax = m.achsen || {}
  if (ax.wc != null) v.wc = fmtCm(vonLinks(ax.wc))
  if (ax.wt != null) v.wt = fmtCm(vonLinks(ax.wt))
  if (ax.wc != null && ax.wt != null) v.achsabstand = fmtCm(Math.abs(ax.wc - ax.wt))
  // Lücken zwischen den Schwellenstücken (dort stehen die Installationselemente)
  const sw = teile.filter((b) => b.rolle === 'BP' && b.box).map((b) => b.box).sort((a, c) => a.t0 - c.t0)
  const gaps = sw.slice(1).map((b, i) => b.t0 - sw[i].t1).filter((g) => g > 5)
  if (gaps.length) {
    const same = gaps.every((g) => Math.abs(g - gaps[0]) < 1)
    v.schwelle_luecken = `${gaps.length} ${gaps.length === 1 ? 'Lücke' : 'Lücken'} ${same ? `je ${fmtCm(gaps[0])}` : gaps.map(fmtCm).join(' und ')}`
  } else v.schwelle_luecken = 'keine Lücken'
  const au = m.ausschnitte || []
  v.ausschnitte = String(au.length)
  v.rund = String(au.filter((a) => a.art === 'rund').length)
  v.rechteck = String(au.filter((a) => a.art !== 'rund').length)
  // Gefälle der längsten waagerechten Abwasserleitung; Höhen der Trinkwasserleitungen
  const rohre = teile.filter((b) => b.rohr)
  const waag = (r) => Math.abs(r.rohr.b[2] - r.rohr.a[2]) < 0.1 * Math.hypot(r.rohr.b[0] - r.rohr.a[0], r.rohr.b[1] - r.rohr.a[1])
  const laengste = (rolle) => rohre.filter((r) => r.rolle === rolle && waag(r)).sort((a, c) => c.laenge - a.laenge)[0]
  const aw = laengste('abwasser')
  if (aw) {
    const run = Math.hypot(aw.rohr.b[0] - aw.rohr.a[0], aw.rohr.b[1] - aw.rohr.a[1]) || 1
    v.gefaelle = (Math.round((Math.abs(aw.rohr.b[2] - aw.rohr.a[2]) / run) * 1000) / 10).toLocaleString('de-DE') + ' %'
  }
  for (const [k, rolle] of [['tw_kalt', 'kalt'], ['tw_warm', 'warm']]) {
    const r = laengste(rolle)
    if (r) v[k] = fmtCm((r.rohr.a[2] + r.rohr.b[2]) / 2)
  }
  return v
}

/** Platzhalter im Vorlagentext ersetzen */
export function fillText(text, { teile, raster, modul, vars = {} }) {
  const count = (key) => teile.filter((b) => b.rolle === key || b.buchstabe === key || b.bauteilart === key).reduce((s, b) => s + (b.menge || 1), 0)
  return (text || '')
    // [[…]] = Satz nur zeigen, wenn alle {n:X} / {?X} darin mindestens 1 ergeben
    .replace(/\[\[([^\]]*)\]\]/g, (_, part) => ([...part.matchAll(/\{(?:n:|\?)([^}]+)\}/g)].every((m) => count(m[1]) > 0) ? part : ''))
    .replace(/\{\?[^}]+\}/g, '')
    .replace(/\{n:([^}]+)\}/g, (_, key) => String(count(key)))
    .replace(/\{raster\}/g, raster ? fmtCm(raster) : 'dem Raster')
    .replace(/\{modul\}/g, modul)
    .replace(/\{v:([^}]+)\}/g, (_, key) => (vars[key] != null ? vars[key] : '–'))
    .replace(/\s{2,}/g, ' ')
    .trim()
}

function zuschnittText(p) {
  if (!p.zuschnitte || !p.zuschnitte.length || /^(KSL|DOS)-/.test(p.material || '')) return null // Schellen und Dosen werden nicht zugeschnitten
  const mm = (v) => String(Math.round(v))
  return p.zuschnitte.map((z) => `${z.stueck} × ${mm(z.laenge)}${z.b ? ` × ${mm(z.b)}` : ''} mm`).join(', ')
}

/** Dämmfläche in m²: Volumen durch Dicke, weil b und h im Export je nach Lage vertauscht sind */
function daemmFlaeche(exp, p) {
  const dicke = Number(/^DAE-MW-(\d+)$/.exec(p.material || '')?.[1]), ids = new Set(p.bauteile || [])
  // Bodenplatten und Estrichfelder mit Ausklinkungen: Fläche aus der Kontur der Familie
  if (/^(EPS-DEO|UPO-TECTO-30|CAF|KATJA-125)/.test(p.material || '')) {
    const mm2 = exp.bauteile.reduce((n, b) => {
      const k = ids.has(b.id) && exp.familien?.[b.familie?.typ]?.koerper[0].kontur
      return k ? n + Math.abs(k.reduce((s, a, i) => { const c = k[(i + 1) % k.length]; return s + a[0] * c[1] - c[0] * a[1] }, 0)) / 2 : n
    }, 0)
    return mm2 ? Math.round(mm2 / 1e4) / 100 : null
  }
  if (!dicke) return null
  const v = exp.bauteile.reduce((n, b) => (ids.has(b.id) ? n + b.laenge * b.b * b.h * (b.menge || 1) : n), 0)
  return Math.round(v / dicke / 1e4) / 100
}

/** Material-Eintrag der Liste (Katalog je Buchstabe + Mengen) */
function materialEntry(exp, p) {
  const kat = catalog[p.buchstabe] || {}
  // Marktpreis (preise.js) vor Platzhalter (catalog.js)
  const markt = preise[p.material] || null
  const preis = markt ? (markt.preis == null ? null : markt.preis / markt.inhalt) : kat.preis ?? null
  const einheit = markt ? markt.einheit : kat.einheit
  const m2 = daemmFlaeche(exp, p) ?? p.m2
  const basis = einheit === 'lfm' ? p.lfm : einheit === 'm2' ? m2 : p.stueck
  const total = preis == null || basis == null ? null : Math.round(preis * basis * 100) / 100
  const je = einheit === 'lfm' ? ' / lfm' : einheit === 'm2' ? ' / m²' : ''
  const preisStufe = markt ? markt.stufe : preis ? 'platzhalter' : preis === 0 ? 'enthalten' : 'offen'
  const ungefaehr = !['passend', 'enthalten', 'vorhanden', 'offen'].includes(preisStufe)
  // Statt eines leeren Strichs immer sagen, warum kein Betrag dasteht
  const ohneBetrag = { enthalten: 'enthalten', vorhanden: 'kein Kauf', offen: 'offen' }[preisStufe] || (preis == null ? 'auf Anfrage' : null)
  return {
    key: p.buchstabe,
    name: kat.name || p.name || p.bauteilart || 'Bauteil',
    dimension: formatMaterial(p.material),
    detail: zuschnittText(p) || formatMaterial(p.material),
    material: p.material,
    icon: kat.icon || fallbackIcon,
    qty: p.stueck,
    lfm: p.lfm,
    m2,
    price: ohneBetrag || (ungefaehr && preis != null ? '≈ ' : '') + formatEuro(preis) + (preis != null ? je : ''),
    total: ohneBetrag ? '–' : (ungefaehr && total != null ? '≈ ' : '') + formatEuro(total),
    // Herkunft des Preises, Stufen siehe data/preise.js, dazu 'platzhalter' (catalog.js) und 'offen'
    preisStufe,
    angebot: markt,
    totalValue: total || 0,
    unmapped: !catalog[p.buchstabe],
    // Beispielbauteil für das gerenderte Materialbild (Maße aus Revit)
    sample: (() => {
      const ids = new Set(p.bauteile || [])
      const pool = exp.bauteile.filter((x) => ids.has(x.id))
      // größtes Stück zeigen (bei Platten sonst evtl. ein schmaler Reststreifen)
      const b = pool.reduce((m, x) => (!m || (x.laenge || 0) * (x.b || 0) > (m.laenge || 0) * (m.b || 0) ? x : m), null)
      return b ? {
        bauteilart: b.bauteilart, material: b.material, laenge: b.laenge, b: b.b, h: b.h,
        mesh: b.mesh, d: b.rohr ? b.rohr.d : b.formteil ? b.formteil.d : undefined, winkel: b.formteil ? b.formteil.winkel : undefined,
        // Haus-Bauteile: echte Form (Einzelteile, Profil, Bauteilfamilie), damit das Bild das Teil aus der Animation zeigt
        teile: b.teile, profil: b.profil, rolle: b.rolle, familie: b.familie && exp.familien ? { typ: b.familie.typ, ...exp.familien[b.familie.typ] } : undefined,
      } : null
    })(),
  }
}

const byLetter = (a, b) => a.buchstabe.length - b.buchstabe.length || a.buchstabe.localeCompare(b.buchstabe)

/** Positionen (wie `positionen[]` im Export) für beliebige Bauteile, z. B. alle eines Bauabschnitts */
export function positionsOf(teile) {
  const groups = new Map()
  for (const b of teile) {
    if (!b.buchstabe) continue
    if (!groups.has(b.buchstabe)) groups.set(b.buchstabe, [])
    groups.get(b.buchstabe).push(b)
  }
  return [...groups.entries()].map(([buchstabe, list]) => {
    const art = list[0].bauteilart
    const how = ['Beplankung', 'Bahn'].includes(art) ? 'm2' : ['Verbindungsmittel', 'Zugverankerung', 'Winkelverbinder'].includes(art) ? 'stk' : 'lfm'
    // Plattenbreite: Wandplatten tragen die Breite in b, Dachplatten (Profil) in h, die Dicke im jeweils anderen Maß
    const breite = (b) => Math.max(b.b || 0, b.h || 0)
    const cuts = new Map()
    for (const b of list) {
      const k = how === 'm2' ? `${b.laenge}|${breite(b)}` : how === 'lfm' ? `${b.laenge}` : null
      if (k) cuts.set(k, (cuts.get(k) || 0) + (b.menge || 1))
    }
    const zuschnitte = [...cuts.entries()].map(([k, stueck]) => {
      const [laenge, bb] = k.split('|').map(Number)
      return how === 'm2' ? { laenge, b: bb, stueck } : { laenge, stueck }
    }).sort((a, c) => c.laenge - a.laenge)
    const r2 = (v) => Math.round(v * 100) / 100
    return {
      buchstabe, material: list[0].material, bauteilart: art, name: list[0].name,
      stueck: list.reduce((n, b) => n + (b.menge || 1), 0),
      // laenge ist im Export schon die Summe aller Einzelstücke (hsb_export.py), menge darf hier nicht noch einmal rein
      lfm: how === 'lfm' ? r2(list.reduce((n, b) => n + (b.laenge || 0), 0) / 1000) : null,
      m2: how === 'm2' ? r2(list.reduce((n, b) => n + (b.laenge || 0) * breite(b) * (b.menge || 1), 0) / 1e6) : null,
      zuschnitte, bauteile: list.map((b) => b.id),
    }
  }).sort(byLetter)
}

/** Montagehinweise eines Modulschritts (steps.json 4.3 `montage`, Ausführung mit 2 Personen) */
export function montageNotes(m) {
  const out = []
  if (m.personen || m.stand) out.push(`${m.personen === 1 ? '1 Person' : `${m.personen || 2} Personen`}${m.stand ? ` · Standfläche: ${m.stand}` : ''}`)
  if (m.hebehilfe) out.push(`Hebehilfe: ${m.hebehilfe}${m.gewicht_kg ? ` (Rahmen ≈ ${m.gewicht_kg} kg)` : ''}`)
  else if (m.gewicht_kg) out.push(`Rahmen ≈ ${m.gewicht_kg} kg: zu zweit ohne Hebehilfe`)
  if (m.hinweis && !(m.handgriffe && m.handgriffe.length)) out.push(m.hinweis)
  return out
}

/** Schritttext für Decke/Dach aus den Bauteilen (Anzahl je Bauteil, Zuschnitt steht unter „Material“) */
function dachText(s, teile) {
  if (!teile.length) return `${s.titel}. Für diesen Schritt gibt es noch keine Bauteile im Revit-Modell.`
  const n = new Map(), kurz = new Set(teile.map((b) => b.buchstabe)).size > 5 // viele Teile: nur was es ist, Maße stehen in der Liste
  for (const b of teile) {
    // Verbinder: was es ist (Rillennagel 2,8x60) und wofür (Nagelbild Firstlasche)
    const k = b.teile && !kurz ? `${b.name} für ${b.rolle_name || ''} (${b.buchstabe})` : `${b.rolle_name || b.name} (${b.buchstabe})`
    n.set(k, (n.get(k) || 0) + (b.menge || 1))
  }
  return `${s.titel}: ${[...n.entries()].map(([k, c]) => `${c} × ${k}`).join(', ')}.`
}

/** Bauabschnitt (Phase aus `ablauf[]`) eines Schritts: { id, nr, titel } */
function phaseIndex(exp) {
  const idx = new Map()
  ;(exp.ablauf || []).forEach((ph, i) => ph.schritte.forEach((sid) => idx.set(sid, { id: ph.id, nr: i + 1, titel: ph.titel })))
  return idx
}

/** Schritte (Export) → Anleitungsschritte der GuidePage. Szene je Wand nur einmal (gleiches source-Objekt). */
function guideSteps(meta, exp, schritte, { mitWand = false } = {}) {
  const v4 = parseFloat(exp.projekt?.regeln?.steps || '0') >= 4
  const phasen = phaseIndex(exp)
  const staende = schrittStaende(exp)
  const sources = new Map()
  const sourceOf = (modul) => { if (!sources.has(modul)) sources.set(modul, { exp, modul }); return sources.get(modul) }
  // Decke und Dach (Bauabschnitt „dach“): eine gemeinsame Szene für alle Dachmodule
  // M3: Hülle (Fenster, Fassade, Fallrohre) läuft in derselben Szene weiter
  // Haus-Szene: Bodenplatte, Aussteifung, Decke/Dach, Hülle (dieselbe Liste wie Szene und Zeichnung)
  const dachIds = new Set(dachSchritte(exp))
  const boIds = new Set(exp.schritte.filter((s) => s.modul === 'BO').map((s) => s.id))
  const huelleIds = new Set(((exp.ablauf || []).find((p) => p.id === 'huelle') || { schritte: [] }).schritte)
  const teileVon = (id) => exp.bauteile.filter((b) => b.schritt === id).sort((a, b) => a.reihenfolge - b.reihenfolge)
  const wand = (modul) => exp.module.find((m) => m.id === modul)
  return schritte.map((s, i) => {
    const tpl = templateFor(s.vorlage, exp.projekt?.regeln?.steps) || fallbackTemplate
    const teile = teileVon(s.id)
    const letters = [...new Set(teile.map((b) => b.buchstabe).filter(Boolean))].sort()
    const tools = toolsForStep(s.vorlage, teile)
    if (v4 && s.vorlage === 'wand.aufrichten' && !tools.includes('diagonale')) tools.push('diagonale')
    for (const id of toolsFromText(s.montage && s.montage.werkzeug)) if (!tools.includes(id) && !(id === 'txt:Bleistift' && tools.includes('winkel'))) tools.push(id)
    const ph = phasen.get(s.id)
    const w = wand(s.modul)
    const istWand = w && w.typ === 'wand'
    const istVorwand = w && w.typ === 'vorwand'
    const istDach = !istWand && !istVorwand && dachIds.has(s.id)
    const szene = szeneVon(s, exp), istModul = !!szene
    const montage = s.montage ? montageNotes(s.montage) : []
    // Unfertiger Schritt: sagen, was fehlt. Ohne Bauteile keine Zeichnung und keine Animation (sie zeigten nur die alte Wand)
    const stand = v4 && !istVorwand ? staende.get(s.id) : 'fertig'
    const ohneBild = (stand !== 'fertig' || s.ohneBauteile) && !teile.length
    const tplText = ohneBild && /\{n:/.test(tpl.text) ? '' : tpl.text // sonst stünde dort „0 Platten“
    return {
      id: s.id,
      no: String(mitWand ? i + 1 : s.nr).padStart(2, '0'),
      // Giebeldreieck West/Ost haben gleiche Schritttitel -> Modul voranstellen
      title: mitWand && istWand ? `${s.modul} · ${s.titel}`
        : istDach && /^Giebeldreieck/.test(w?.titel || '') ? `${w.titel}: ${s.titel}` : s.titel,
      vorlage: s.vorlage,
      stand,
      fehlt: stand === 'fertig' ? null : grundFuer(s.id).text,
      modul: s.modul,
      phase: ph || null,
      time: s.montage && s.montage.zeit_min ? `${s.montage.zeit_min} min ${s.montage.personen === 1 ? 'für 1 Person' : `bei ${s.montage.personen || 2} Personen`}` : tpl.time,
      focus: tpl.focus,
      image: meta.photos?.[s.id] ? asset(meta.photos[s.id]) : undefined,
      // Wände mit Drehbuch laufen in derselben Szene wie das Dach, alle anderen Wandschritte in der Wand-Szene
      animation: ohneBild ? undefined : istWand && hatWandRegie(exp, s) ? { scene: 'dach', steps: [s.id], source: sourceOf(s.modul) } : istWand || istVorwand ? { scene: istVorwand ? 'vorwand' : 'wand', steps: [s.nr], source: sourceOf(s.modul) }
        : istDach || istModul ? { scene: 'dach', steps: [s.id], source: sourceOf(istModul ? szene : 'DACH') } : undefined,
      // Maßzeichnung (Reiter „Maße“, src/components/StepPlan.jsx) aus derselben Wand-Geometrie
      plan: ohneBild ? undefined : (istWand && MASSE_WAENDE.test(s.modul)) || istVorwand ? { source: sourceOf(s.modul), typ: istVorwand ? 'vorwand' : 'wand' }
        : istDach ? { source: sourceOf('DACH'), typ: boIds.has(s.id) || s.modul === 'WR' ? 'anriss' : huelleIds.has(s.id) && !BLATT_HUELLE[s.id] && !BLATT_DRAUSSEN[s.id] && !BLATT_TERRASSE[s.id] ? 'fassade' : 'dach' } : istModul ? { source: sourceOf(szene), typ: 'modul' } : undefined,
      // Handgriffe und Werkzeug aus steps.json `montage` (Dach, R17): nummerierte Arbeitsanweisung unter dem Text
      // Wandschritte (steps.json 4.10): Platzhalter {n:X}, {raster}, [[…]] wie im Schritttext füllen, leere Sätze weglassen
      handgriffe: ((s.montage && s.montage.handgriffe) || [])
        .map((h) => (istWand ? fillText(h, { teile, raster: rasterOf(exp, s.modul), modul: s.modul }) : h)).filter(Boolean),
      werkzeug: (s.montage && s.montage.werkzeug) || [],
      materials: letters,
      tools: toolList(tools),
      text: fillText(tplText, { teile, raster: istWand ? rasterOf(exp, s.modul) : null, modul: s.modul, vars: istVorwand ? vorwandVars(exp, s.modul) : {} }) || (istModul ? `${s.titel}. ${(s.montage && s.montage.hinweis) || ''}`.trim() : istDach ? dachText(s, teile) : ''),
      notes: [...montage, ...(tpl.notes || [])],
      missingTemplate: !templateFor(s.vorlage, exp.projekt?.regeln?.steps),
    }
  })
}

/**
 * Baut das GuidePage-Modul aus Meta-Daten (modules.js / useModules.js) und Export.
 * `export.modul`: eine Wand (Schritte nach Nummer).
 * `export.phase`:  ein Bauabschnitt aus `ablauf[]` (steps.json v4): Schritte aller Wände in Bau-Reihenfolge.
 * @param {object} meta  Eintrag mit `export: { datei, modul }` oder `export: { datei, phase, waende? }`
 * @param {object} exp   geladener Export
 */
export function buildGuideModule(meta, exp) {
  let schritte, materials, meldungen
  if (meta.export.phase) {
    const ph = (exp.ablauf || []).find((p) => p.id === meta.export.phase)
    if (!ph) throw new Error(`Bauabschnitt ${meta.export.phase} fehlt im Export.`)
    const nur = meta.export.waende ? new Set(meta.export.waende) : null
    const byId = new Map(exp.schritte.map((s) => [s.id, s]))
    // export.module: Modulschritte ohne Wand (z. B. WR); fehlt es, sind alle dabei
    const nurModule = meta.export.module ? new Set(meta.export.module) : null
    schritte = ph.schritte.map((id) => byId.get(id)).filter((s) => s && (/^W\d+$/.test(s.modul)
      ? !nur || nur.has(s.modul)
      : !nurModule || nurModule.has(s.modul)))
    const ids = new Set(schritte.map((s) => s.id))
    materials = positionsOf(exp.bauteile.filter((b) => ids.has(b.schritt))).map((p) => materialEntry(exp, p))
    const mods = new Set(schritte.map((s) => s.modul))
    meldungen = (exp.meldungen || []).filter((m) => !m.bauteil || mods.has(m.bauteil.split('-')[0]))
  } else {
    const modul = meta.export.modul
    if (!exp.module.some((m) => m.id === modul)) throw new Error(`Modul ${modul} fehlt im Export.`)
    materials = exp.positionen.filter((p) => p.modul === modul).sort(byLetter).map((p) => materialEntry(exp, p))
    schritte = exp.schritte.filter((s) => s.modul === modul).sort((a, b) => a.nr - b.nr)
    meldungen = (exp.meldungen || []).filter((m) => !m.bauteil || m.bauteil.startsWith(modul + '-'))
  }
  const steps = guideSteps(meta, exp, schritte, { mitWand: !!meta.export.phase })
  const tools = toolList(steps.flatMap((st) => st.tools.map((t) => t.id)))
  return { ...meta, materials, steps, tools, meldungen, projekt: exp.projekt }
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
      ? Promise.resolve(meta.export.inline).then((exp) => { validateExport(exp); return normExport(exp) })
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
