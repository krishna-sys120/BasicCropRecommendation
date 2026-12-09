/* CropSense service worker. Generated at build time by scripts/build-sw.mjs. */
const VERSION = '__VERSION__'
const CACHE_NAME = `cropsense-${VERSION}`
const PRECACHE_URLS = __PRECACHE__

const INDEX_URL = '/index.html'
const OFFLINE_URL = '/offline.html'
const FONT_HOSTS = ['fonts.googleapis.com', 'fonts.gstatic.com']

self.addEventListener('install', (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(CACHE_NAME)
      // One missing file must not block the whole install.
      await Promise.allSettled(
        PRECACHE_URLS.map((url) => cache.add(new Request(url, { cache: 'reload' }))),
      )
      await self.skipWaiting()
    })(),
  )
})

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      const names = await caches.keys()
      await Promise.all(
        names
          .filter((name) => name.startsWith('cropsense-') && name !== CACHE_NAME)
          .map((name) => caches.delete(name)),
      )
      await self.clients.claim()
    })(),
  )
})

async function networkFirstDocument(request) {
  const cache = await caches.open(CACHE_NAME)
  try {
    const response = await fetch(request)
    if (response && response.ok && !response.redirected) {
      // Every route renders from the same app shell, so one copy is enough.
      cache.put(INDEX_URL, response.clone())
    }
    return response
  } catch {
    const cached =
      (await cache.match(request, { ignoreSearch: true })) ||
      (await cache.match(INDEX_URL))
    if (cached) return cached

    const offline = await cache.match(OFFLINE_URL)
    if (offline) return offline

    return new Response('Offline', {
      status: 503,
      headers: { 'Content-Type': 'text/plain; charset=utf-8' },
    })
  }
}

async function cacheFirst(request) {
  const cache = await caches.open(CACHE_NAME)
  const cached = await cache.match(request, { ignoreSearch: true })
  if (cached) return cached

  try {
    const response = await fetch(request)
    if (response.ok && !response.redirected) cache.put(request, response.clone())
    return response
  } catch {
    return new Response('Offline', {
      status: 504,
      headers: { 'Content-Type': 'text/plain; charset=utf-8' },
    })
  }
}

async function staleWhileRevalidate(request) {
  const cache = await caches.open(CACHE_NAME)
  const cached = await cache.match(request)

  const network = fetch(request)
    .then((response) => {
      if (response && (response.ok || response.type === 'opaque')) {
        cache.put(request, response.clone())
      }
      return response
    })
    .catch(() => null)

  if (cached) return cached

  const response = await network
  if (response) return response

  return new Response('', { status: 504, statusText: 'Offline' })
}

self.addEventListener('fetch', (event) => {
  const { request } = event
  if (request.method !== 'GET') return

  const url = new URL(request.url)
  const sameOrigin = url.origin === self.location.origin

  // Live data, not an asset: never cache it and never answer it from cache. The
  // deployment serves /api from this same origin, so this must come first.
  if (sameOrigin && (url.pathname === '/api' || url.pathname.startsWith('/api/'))) return

  if (sameOrigin) {
    if (request.mode === 'navigate') {
      event.respondWith(networkFirstDocument(request))
      return
    }
    // Built assets, icons, manifests and the offline page.
    event.respondWith(cacheFirst(request))
    return
  }

  // Web fonts stay available offline so the Indic scripts keep rendering.
  if (FONT_HOSTS.includes(url.hostname)) {
    event.respondWith(staleWhileRevalidate(request))
  }
})
