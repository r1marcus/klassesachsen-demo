/* Service Worker: hält den Demonstrator vollständig offline verfügbar.
   VERSION und ASSETS setzt scripts/build.mjs beim Bauen ein. */
const VERSION = '__VERSION__'
const ASSETS = __ASSETS__
const BASE = '/demo/klassesachsen/'
const SHELL = '/demo/klassesachsen'
const CACHE = `klassesachsen-${VERSION}`

async function cleanCopy(res) {
  // Antworten nach Weiterleitung dürfen nicht für Navigationen genutzt werden → neu verpacken.
  const body = await res.blob()
  return new Response(body, { status: 200, headers: { 'Content-Type': res.headers.get('Content-Type') || 'text/html; charset=utf-8' } })
}

self.addEventListener('install', (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(CACHE)
      await cache.addAll(ASSETS.map((a) => BASE + a))
      let res = await fetch(SHELL, { cache: 'reload' })
      if (!res.ok) res = await fetch(BASE + 'index.html', { cache: 'reload' })
      await cache.put(SHELL, await cleanCopy(res))
      await self.skipWaiting()
    })(),
  )
})

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      for (const key of await caches.keys()) if (key.startsWith('klassesachsen-') && key !== CACHE) await caches.delete(key)
      await self.clients.claim()
    })(),
  )
})

self.addEventListener('fetch', (event) => {
  const req = event.request
  if (req.method !== 'GET') return
  const url = new URL(req.url)
  if (url.origin !== self.location.origin) return
  if (req.mode === 'navigate' && (url.pathname === SHELL || url.pathname.startsWith(BASE))) {
    event.respondWith(
      (async () => {
        const cached = await caches.match(SHELL)
        if (cached) return cached
        return fetch(req)
      })(),
    )
    return
  }
  if (!url.pathname.startsWith(BASE)) return
  event.respondWith(
    (async () => {
      const cached = await caches.match(url.pathname)
      if (cached) return cached
      const res = await fetch(req)
      if (res.ok && !res.redirected) {
        const cache = await caches.open(CACHE)
        cache.put(url.pathname, res.clone())
      }
      return res
    })(),
  )
})
