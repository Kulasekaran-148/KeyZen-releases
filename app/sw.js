// KeyZen's service worker (web only). Filled in at build time by vite.config.ts.
// - Install: caches every file of this build, so the app opens offline.
// - Pages: from the network when online (a reload picks up a new version), else from the cache.
// - Other files: from the cache; their names change with every build.
// Only the app's own files are touched: Google sign-in and Drive requests pass straight through.
const VERSION = 'ddaf7ab0920a126b'
const FILES = ["apple-touch-icon.png","assets/Fill-CyEo8Fq2.js","assets/figtree-latin-ext-wght-normal-DCwSJGxG.woff2","assets/figtree-latin-wght-normal-D_ZTVpCC.woff2","assets/index-DdfNVRid.css","assets/index-ZgYvwzlL.js","assets/kdf.worker-YAlgVan4.js","assets/logo-k1KU3K3k.png","assets/montserrat-cyrillic-ext-wght-normal-CO5hGrJv.woff2","assets/montserrat-cyrillic-wght-normal-EAA9jha_.woff2","assets/montserrat-latin-ext-wght-normal-BsZE-iaG.woff2","assets/montserrat-latin-wght-normal-l_AIctKy.woff2","assets/montserrat-vietnamese-wght-normal-k7S-YeeD.woff2","assets/selftest-BVZ5-CCV.js","assets/web-zcb5gXES.js","favicon.png","icon-192.png","icon-512.png","index.html","manifest.webmanifest"]
const CACHE = `keyzen-${VERSION}`

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE)
      .then((c) => c.addAll(['./', ...FILES]))
      .then(() => self.skipWaiting()),
  )
})

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith('keyzen-') && k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  )
})

/** Fonts for PDFs aren't in the install list; each is kept once it has been used. */
async function fetchAndKeep(req) {
  const res = await fetch(req)
  if (res.ok && req.url.endsWith('.ttf')) await (await caches.open(CACHE)).put(req, res.clone())
  return res
}

self.addEventListener('fetch', (event) => {
  const req = event.request
  if (req.method !== 'GET' || new URL(req.url).origin !== self.location.origin) return
  if (req.mode === 'navigate') {
    event.respondWith(
      fetch(req, { cache: 'no-cache' })
        .then((res) => {
          if (res.ok) {
            const copy = res.clone()
            void caches.open(CACHE).then((c) => c.put('./', copy))
          }
          return res
        })
        .catch(() => caches.match('./', { cacheName: CACHE }).then((r) => r ?? Response.error())),
    )
    return
  }
  event.respondWith(caches.match(req, { ignoreSearch: true }).then((hit) => hit ?? fetchAndKeep(req)))
})
