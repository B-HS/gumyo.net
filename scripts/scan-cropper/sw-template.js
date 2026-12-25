const VERSION = '__VERSION__'
const CACHE_PREFIX = 'photo-scanner-'
const STATIC_PREFIX = `${CACHE_PREFIX}static-`
const HTML_PREFIX = `${CACHE_PREFIX}html-`
const STATIC_CACHE = `${STATIC_PREFIX}${VERSION}`
const HTML_CACHE = `${HTML_PREFIX}${VERSION}`
const ASSET_LIST_PATH = '/sw-assets.json'
const HOME_PATH = '/'
const CORE_PAGES = [HOME_PATH, '/ko', '/ja', '/pwa', '/ko/pwa', '/ja/pwa']
const STATIC_PATH = /^\/(?:_next\/static|icons|og|screenshots)\/|^\/(?:icon\.svg|manifest\.webmanifest|apple-touch-icon\.png)$/
const DOWNLOAD_CONCURRENCY = 6
const SERVER_ERROR = 500

const createOfflineResponse = () => new Response('Offline', { status: 503 })

const download = async (path, cacheMode) => {
    const response = await fetch(path, { cache: cacheMode })
    if (response.ok) return response

    await response.body?.cancel()
    throw new Error(`${path}: ${response.status}`)
}

const storeAll = async (cache, paths) => {
    const queue = [...paths]

    const storeNext = async () => {
        for (let path = queue.shift(); path !== undefined; path = queue.shift()) await cache.put(path, await download(path, 'reload'))
    }

    await Promise.all(Array.from({ length: DOWNLOAD_CONCURRENCY }, storeNext))
}

const install = async () => {
    const { version, assets } = await (await download(ASSET_LIST_PATH, 'no-store')).json()
    if (version !== VERSION) throw new Error(`${ASSET_LIST_PATH}: ${version}`)

    const staticCache = await caches.open(STATIC_CACHE)
    const storedPaths = new Set((await staticCache.keys()).map(({ url }) => new URL(url).pathname))

    await storeAll(
        staticCache,
        assets.filter((path) => !storedPaths.has(path)),
    )
    await storeAll(await caches.open(HTML_CACHE), CORE_PAGES)
    await self.skipWaiting()
}

const activate = async () => {
    const names = (await caches.keys()).filter((name) => name.startsWith(CACHE_PREFIX))
    const previousHtmlCache = names.find((name) => name.startsWith(HTML_PREFIX) && name !== HTML_CACHE)
    const keptNames = [STATIC_CACHE, HTML_CACHE, previousHtmlCache?.replace(HTML_PREFIX, STATIC_PREFIX)]

    await Promise.all(names.filter((name) => !keptNames.includes(name)).map((name) => caches.delete(name)))
    await self.clients.claim()
}

const findPage = async (pathname) => {
    const cache = await caches.open(HTML_CACHE)
    return (await cache.match(pathname)) ?? (await cache.match(HOME_PATH))
}

const receive = async (request) => {
    try {
        return await fetch(request)
    } catch {
        return undefined
    }
}

const keepCopy = async (cacheName, pathname, response) => {
    try {
        await (await caches.open(cacheName)).put(pathname, response.clone())
    } catch {
        return
    }
}

const answerPage = async (request, pathname) => {
    const response = await receive(request)
    if (response === undefined || response.status >= SERVER_ERROR) return (await findPage(pathname)) ?? response ?? createOfflineResponse()

    if (response.ok) await keepCopy(HTML_CACHE, pathname, response)
    return response
}

const answerAsset = async (request, pathname) => {
    const cache = await caches.open(STATIC_CACHE)
    const cached = (await cache.match(pathname)) ?? (await caches.match(request, { ignoreSearch: true, ignoreVary: true }))
    if (cached) return cached

    const response = await receive(request)
    if (response?.ok) await keepCopy(STATIC_CACHE, pathname, response)
    return response ?? createOfflineResponse()
}

self.addEventListener('install', (event) => event.waitUntil(install()))

self.addEventListener('activate', (event) => event.waitUntil(activate()))

self.addEventListener('fetch', (event) => {
    const { request } = event
    const { origin, pathname } = new URL(request.url)
    if (request.method !== 'GET' || origin !== self.location.origin) return

    if (request.mode === 'navigate') event.respondWith(answerPage(request, pathname))
    else if (STATIC_PATH.test(pathname)) event.respondWith(answerAsset(request, pathname))
})
