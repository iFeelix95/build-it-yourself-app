/* Vorlage für den Service Worker, wird von scripts/offline-plugin.mjs gefüllt. Nicht direkt ausliefern. */
/* global self, caches, fetch, Response, URL */
const BASE = __BASE__
const LISTE = __LISTE__ // Pfad -> [Prüfsumme, Gruppe, Bytes]
const SPEICHER = 'biy-dateien'

// Jede Datei liegt unter Pfad + Prüfsumme im Speicher: Unverändertes überlebt eine neue Version, Geändertes wird neu geladen
const schluessel = (pfad) => `${pfad}?rev=${LISTE[pfad][0]}`
const gruppe = (g) => Object.keys(LISTE).filter((p) => LISTE[p][1] === g)

async function hole(pfad, cache) {
  const key = schluessel(pfad)
  if (await cache.match(key)) return
  const res = await fetch(pfad, { cache: 'no-cache' })
  if (!res.ok) throw new Error(`${pfad}: ${res.status}`)
  await cache.put(key, res)
}

async function holeAlle(pfade, cache, melde) {
  const offen = [...pfade]
  let fertig = 0
  await Promise.all(Array.from({ length: 4 }, async () => {
    while (offen.length) {
      await hole(offen.shift(), cache)
      fertig += 1
      if (melde) melde(fertig / pfade.length)
    }
  }))
}

const fehlende = async () => {
  const cache = await caches.open(SPEICHER)
  const da = await Promise.all(gruppe('szene').map((p) => cache.match(schluessel(p))))
  return gruppe('szene').filter((_, i) => !da[i])
}

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(SPEICHER).then((c) => holeAlle(gruppe('kern'), c)))
})

self.addEventListener('activate', (e) => {
  e.waitUntil((async () => {
    const cache = await caches.open(SPEICHER)
    const gueltig = new Set(Object.keys(LISTE).map((p) => new URL(schluessel(p), self.location.origin).href))
    for (const req of await cache.keys()) if (!gueltig.has(req.url)) await cache.delete(req)
    await self.clients.claim()
  })())
})

self.addEventListener('message', (e) => {
  const { art } = e.data || {}
  if (art === 'uebernehmen') { self.skipWaiting(); return }
  const antwort = (d) => e.ports[0] && e.ports[0].postMessage(d)
  if (art === 'stand') {
    e.waitUntil(fehlende().then((f) => antwort({ fehlt: f.length, mb: f.reduce((n, p) => n + LISTE[p][2], 0) / 1e6 })))
  }
  if (art === 'laden') {
    e.waitUntil(caches.open(SPEICHER)
      .then((c) => holeAlle(gruppe('szene'), c, (anteil) => antwort({ anteil })))
      .then(() => antwort({ fertig: true }), () => antwort({ fehler: true })))
  }
})

self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url)
  if (e.request.method !== 'GET' || url.origin !== self.location.origin) return
  const pfad = url.pathname === BASE ? `${BASE}index.html` : url.pathname
  if (!LISTE[pfad]) return
  e.respondWith((async () => {
    const cache = await caches.open(SPEICHER)
    const treffer = await cache.match(schluessel(pfad))
    if (treffer) return treffer
    try {
      const res = await fetch(e.request)
      if (res.ok && res.status === 200) e.waitUntil(cache.put(schluessel(pfad), res.clone()).catch(() => {}))
      return res
    } catch (err) {
      // Ohne Netz: statt der großen Textur die gespeicherte kleine
      const klein = pfad.replace('_2k.jpg', '_1k.jpg').replace('_8k.jpg', '_4k.jpg')
      const ersatz = klein !== pfad && LISTE[klein] && await cache.match(schluessel(klein))
      if (ersatz) return ersatz
      throw err
    }
  })())
})
