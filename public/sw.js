/*
 * Pixel Dungeon Web: the service worker, so the game plays offline once it
 * has been loaded. Web addition (PORTING.md, "Divergences").
 *
 * Pages are fetched network-first, so an update shows on the next load and
 * the cached copy serves offline. Everything else (scripts, art, sound) is
 * served from the cache at once and refreshed behind, so a new build's files
 * arrive by the load after.
 */

// Renamed for each build (vite.config.ts, sw-version), so an update drops
// the last build's files.
const CACHE = 'pixel-dungeon-v1'

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE).then((cache) => cache.add('./')))
  self.skipWaiting()
})

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  )
})

self.addEventListener('fetch', (event) => {
  const request = event.request
  if (request.method !== 'GET' || new URL(request.url).origin !== self.location.origin) {
    return
  }

  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request)
        .then((response) => {
          const copy = response.clone()
          void caches.open(CACHE).then((cache) => cache.put('./', copy))
          return response
        })
        .catch(() => caches.match('./').then((r) => r ?? Response.error())),
    )
    return
  }

  event.respondWith(
    caches.open(CACHE).then((cache) =>
      cache.match(request).then((cached) => {
        const fresh = fetch(request).then((response) => {
          if (response.ok) {
            void cache.put(request, response.clone())
          }
          return response
        })
        if (cached !== undefined) {
          fresh.catch(() => undefined)
          return cached
        }
        return fresh
      }),
    ),
  )
})
