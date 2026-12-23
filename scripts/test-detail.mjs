// Prüft die Detaildaten: jede Bewegung und Hervorhebung meint ein vorhandenes Teil, jedes Teil hat eine Form, das Detail liegt im Raum.
import fs from 'node:fs'
import { DETAILS } from '../src/data/details.js'

let fehler = 0
const pruefe = (ok, text) => { if (!ok) { fehler++; console.log('FEHLER', text) } }
for (const [modul, cfg] of Object.entries(DETAILS)) {
  const d = JSON.parse(fs.readFileSync('public' + cfg.datei, 'utf8'))
  const haus = JSON.parse(fs.readFileSync('public/data/project-automation/biy-export.json', 'utf8'))
  const ids = new Set(d.teile.map((t) => t.id)), arten = new Set(d.schrauben.map((s) => s[7]))
  pruefe(d.modul === modul, `${modul}: Datei gehört zu ${d.modul}`)
  pruefe(ids.size === d.teile.length, `${modul}: doppelte Teil-IDs`)
  for (const t of d.teile) pruefe(t.quader || t.platte || d.geo[t.geo], `${t.id}: keine Form`)
  const bewegt = []
  for (const s of d.schritte) {
    pruefe(cfg.schritte.includes(s.nr), `${s.titel}: Schritt ${s.nr} hat keinen Reiter`)
    for (const b of s.bewegungen) for (const id of b.teile) { pruefe(ids.has(id), `${s.titel}: ${id} fehlt`); bewegt.push(id) }
    for (const id of s.zeigen) pruefe(ids.has(id), `${s.titel}: ${id} fehlt`)
    for (const a of s.schrauben || []) pruefe(arten.has(a), `${s.titel}: Schraubenart ${a} fehlt`)
  }
  pruefe(new Set(bewegt).size === bewegt.length, `${modul}: ein Teil wird zweimal eingebaut`)
  const gezeigt = new Set(d.schritte.flatMap((s) => s.schrauben || []))
  for (const a of arten) pruefe(gezeigt.has(a), `${modul}: Schrauben ${a} werden nie gezeigt`)
  pruefe(haus.module.some((m) => m.id === d.haus.wand), `${modul}: Wand ${d.haus.wand} fehlt im Haus`)
  const [[x0, y0], [x1, y1]] = d.haus.raum
  for (const t of d.teile) {
    const [a, y] = t.o, X = d.haus.ursprung[0] + d.haus.t[0] * a + d.haus.d[0] * -y, Y = d.haus.ursprung[1] + d.haus.t[1] * a + d.haus.d[1] * -y
    // Stockschrauben stecken in der Wand dahinter, Anschlussbögen und Platten sind in Weltlage gezeichnet (Ursprung 0)
    if (!/^(stock|bogen_w[ct]$)/.test(t.id) && !t.platte) pruefe(X >= x0 - 1 && X <= x1 + 1 && Y >= y0 - 1 && Y <= y1 + 1, `${t.id}: liegt außerhalb des Raums (${X.toFixed(0)}, ${Y.toFixed(0)})`)
  }
  console.log(`${modul}: ${d.teile.length} Teile, ${d.schrauben.length} Schrauben, ${d.schritte.length} Handgriffe`)
}
console.log('Fehler:', fehler)
process.exit(fehler ? 1 : 0)
