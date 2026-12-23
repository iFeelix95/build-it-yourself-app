/**
 * Vite-Plugin: schreibt nach dem Build dist/sw.js mit der Liste aller Dateien und ihrer Prüfsumme.
 *
 * - kern: wird beim ersten Besuch gespeichert (Seiten, Skripte, Bilder, Revit-Export)
 * - szene: Texturen und Himmel der 3D-Ansicht in Handy-/iPad-Auflösung, erst auf Knopfdruck
 * - rest: große Auflösungen, nur wenn sie ohnehin geladen werden
 * Videos und das alte GLB bleiben ganz draußen.
 */
import { createHash } from 'node:crypto'
import { readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs'
import { join, relative, sep } from 'node:path'

const dateien = (dir) => readdirSync(dir, { withFileTypes: true })
  .flatMap((e) => (e.isDirectory() ? dateien(join(dir, e.name)) : [join(dir, e.name)]))

const gruppe = (p) => {
  if (/\.(mp4|glb|map|txt)$/.test(p) || p === 'sw.js' || p === 'landing.html') return null
  if (/_(2k|8k)\.jpg$/.test(p)) return 'rest'
  if (/^(textures|env)\//.test(p)) return 'szene'
  return 'kern'
}

export default function offline() {
  let out, base
  return {
    name: 'biy-offline',
    apply: 'build',
    configResolved(c) { out = join(c.root, c.build.outDir); base = c.base },
    closeBundle() {
      const liste = {}
      for (const f of dateien(out)) {
        const p = relative(out, f).split(sep).join('/')
        const g = gruppe(p)
        if (!g) continue
        liste[base + p] = [createHash('sha256').update(readFileSync(f)).digest('hex').slice(0, 10), g, statSync(f).size]
      }
      const vorlage = readFileSync(new URL('./sw-vorlage.js', import.meta.url), 'utf8')
      writeFileSync(join(out, 'sw.js'), vorlage.replace('__BASE__', () => JSON.stringify(base)).replace('__LISTE__', () => JSON.stringify(liste)))
    },
  }
}
