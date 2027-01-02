/**
 * Beschriftung über der 3D-Ansicht: Maße (Linie mit Endstrichen und Zahl) und Hinweisfahnen (Punkt, Linie, Text).
 * Alles hängt an echten Punkten im Modell (Revit-mm) und wird je Bild neu projiziert, bleibt also beim Drehen richtig.
 * Größen in Bildschirm-Pixeln, damit der Text in Nah- und Gesamtansicht gleich gut lesbar ist.
 */
import * as THREE from 'three'
import { R } from './teileGeo'

const NS = 'http://www.w3.org/2000/svg'
const el = (name, attrs) => { const e = document.createElementNS(NS, name); for (const k in attrs) e.setAttribute(k, attrs[k]); return e }

/** zeit (optional): Sekunden seit Beginn des Handgriffs, dann wachsen Maßlinien ab ihrem Beginn (m.ab) heraus */
export function createOverlay(container, camera, zeit) {
  const root = document.createElement('div')
  root.className = 'sa-over'
  const svg = el('svg', { width: '100%', height: '100%' })
  root.appendChild(svg)
  container.appendChild(root)
  let items = [], key = null
  const v = new THREE.Vector3()

  function punkt(p) {
    v.copy(p).applyMatrix4(camera.matrixWorldInverse)
    if (v.z > -0.02) return null // hinter der Kamera
    v.applyMatrix4(camera.projectionMatrix)
    return [(v.x * 0.5 + 0.5) * container.clientWidth, (-v.y * 0.5 + 0.5) * container.clientHeight]
  }
  /**
   * @param {string} k  Kennung des Inhalts (nur bei Änderung neu aufbauen)
   * @param {{ masse?: {a:number[], b:number[], text:string}[], fahnen?: {an:number[], text:string, dx?:number, dy?:number, chip?:string}[] }} inhalt
   */
  function set(k, inhalt) {
    if (k === key) return
    key = k
    items = []
    svg.replaceChildren()
    for (const d of root.querySelectorAll('.sa-fahne, .sa-mass')) d.remove()
    for (const m of (inhalt && inhalt.masse) || []) {
      const g = el('g', { class: 'sa-mline' })
      const parts = [el('line', { class: 'bg' }), el('line', {}), el('line', {}), el('line', {})]
      g.append(...parts); svg.appendChild(g)
      const t = document.createElement('div'); t.className = 'sa-mass'; t.textContent = m.text; root.appendChild(t)
      items.push({ art: 'mass', a: R(m.a), b: R(m.b), parts, g, t, dx: m.dx || 0, dy: m.dy || 0, ab: m.ab || 0, fest: m.fest })
    }
    for (const f of (inhalt && inhalt.fahnen) || []) {
      const g = el('g', { class: 'sa-fline' })
      const line = el('line', {}), dot = el('circle', { r: 4 })
      g.append(line, dot); svg.appendChild(g)
      const t = document.createElement('div'); t.className = 'sa-fahne'
      if (f.chip) { const c = document.createElement('span'); c.className = 'sa-chip'; c.textContent = f.chip; t.appendChild(c) }
      t.appendChild(document.createTextNode(f.text)); root.appendChild(t)
      items.push({ art: 'fahne', p: R(f.an), dx: f.dx ?? 60, dy: f.dy ?? -50, line, dot, g, t })
    }
  }
  function render() {
    if (!items.length) return
    const W = container.clientWidth, H = container.clientHeight
    const k = Math.min(1, Math.max(0.55, W / 900)) // Fahnen auf schmalen Schirmen näher am Punkt
    for (const it of items) {
      const show = (on) => { it.g.style.display = it.t.style.display = on ? '' : 'none' }
      if (it.art === 'mass') {
        const a = punkt(it.a), ende = punkt(it.b)
        if (!a || !ende) { show(false); continue }
        show(true)
        const q = zeit && !it.fest ? Math.min(1, Math.max(0, (zeit() - it.ab) / 0.5)) : 1
        const b = q < 1 ? [a[0] + (ende[0] - a[0]) * q, a[1] + (ende[1] - a[1]) * q] : ende
        if (zeit) it.t.style.opacity = q > 0.55 ? 1 : 0
        const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1
        const nx = (-dy / l) * 7, ny = (dx / l) * 7
        const set4 = (e, x1, y1, x2, y2) => { e.setAttribute('x1', x1); e.setAttribute('y1', y1); e.setAttribute('x2', x2); e.setAttribute('y2', y2) }
        set4(it.parts[0], a[0], a[1], b[0], b[1]); set4(it.parts[1], a[0], a[1], b[0], b[1])
        set4(it.parts[2], a[0] - nx, a[1] - ny, a[0] + nx, a[1] + ny); set4(it.parts[3], b[0] - nx, b[1] - ny, b[0] + nx, b[1] + ny)
        it.t.style.transform = `translate(-50%, -50%) translate(${(a[0] + ende[0]) / 2 + it.dx}px, ${Math.min(H - 100, (a[1] + ende[1]) / 2 + it.dy)}px)`
      } else {
        const p = punkt(it.p)
        if (!p || p[0] < 0 || p[0] > W || p[1] < 0 || p[1] > H) { show(false); continue }
        show(true)
        const w = it.t.offsetWidth, h = it.t.offsetHeight
        const x = Math.min(W - w / 2 - 8, Math.max(w / 2 + 8, p[0] + it.dx * k)), y = Math.min(H - h - 90, Math.max(h / 2 + 8, p[1] + it.dy * k))
        it.line.setAttribute('x1', p[0]); it.line.setAttribute('y1', p[1]); it.line.setAttribute('x2', x); it.line.setAttribute('y2', y)
        it.dot.setAttribute('cx', p[0]); it.dot.setAttribute('cy', p[1])
        it.t.style.transform = `translate(-50%, -50%) translate(${x}px, ${y}px)`
      }
    }
  }
  return { set, render, dispose() { root.remove() } }
}
