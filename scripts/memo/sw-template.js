const VERSION = '__VERSION__'
const SHELL_CACHE = '__SHELL_CACHE__'
const STATIC_PREFIX = 'memo-static-'
const STATIC_CACHE = `${STATIC_PREFIX}${VERSION}`
const ASSET_LIST_PATH = '/sw-assets.json'
const APP_PATH = '/app'
/** Its address carries what another app has shared. That must not end up in the logs of the server. */
const QUICK_NOTE_PATH = '/app/quick'
const STATIC_PATH = /^\/(?:_next\/static|icons)\//
const BUILD_PREFIX = '/_next/static/'
const DOWNLOAD_CONCURRENCY = 4
const SHELL_WAIT_MS = 4000
const SERVER_ERROR = 500

const createOfflineResponse = () => new Response('Offline', { status: 503 })

const isAppPath = (pathname) => pathname === APP_PATH || pathname.startsWith(`${APP_PATH}/`)

const isShell = (response) => response.ok && !response.redirected && (response.headers.get('Content-Type') ?? '').startsWith('text/html')

/** The name of a file of the build carries its content, so an older copy is as good. */
const findCopy = (path) => (path.startsWith(BUILD_PREFIX) ? caches.match(path) : undefined)

const download = async (path, cacheMode) => {
    const response = await fetch(path, { cache: cacheMode })
    if (response.ok) return response

    await response.body?.cancel()
    throw new Error(`${path}: ${response.status}`)
}

const storeAll = async (cache, paths) => {
    const queue = [...paths]

    const storeNext = async () => {
        for (let path = queue.shift(); path !== undefined; path = queue.shift())
            await cache.put(path, (await findCopy(path)) ?? (await download(path, path.startsWith(BUILD_PREFIX) ? 'default' : 'no-cache')))
    }

    await Promise.all(Array.from({ length: DOWNLOAD_CONCURRENCY }, storeNext))
}

const keepShell = async (response) => {
    if (!isShell(response)) return
    await (await caches.open(SHELL_CACHE)).put(APP_PATH, response)
}

const install = async () => {
    const { version, assets } = await (await download(ASSET_LIST_PATH, 'no-store')).json()
    if (version !== VERSION) throw new Error(`${ASSET_LIST_PATH}: ${version}`)

    try {
        await storeAll(await caches.open(STATIC_CACHE), assets)
    } catch (error) {
        await caches.delete(STATIC_CACHE)
        throw error
    }
    await keepShell(await fetch(APP_PATH, { cache: 'no-store' }))
    await self.skipWaiting()
}

const activate = async () => {
    const names = (await caches.keys()).filter((name) => name.startsWith(STATIC_PREFIX) && name !== STATIC_CACHE)
    await Promise.all(names.slice(0, -1).map((name) => caches.delete(name)))
    await self.clients.claim()
}

const fetchPage = (request) => (new URL(request.url).pathname === QUICK_NOTE_PATH ? fetch(QUICK_NOTE_PATH, { redirect: 'manual' }) : fetch(request))

const answerApp = async (event) => {
    const cached = await (await caches.open(SHELL_CACHE)).match(APP_PATH)
    const answer = fetchPage(event.request).then(
        (response) => {
            event.waitUntil(keepShell(response.clone()).catch(() => undefined))
            return response
        },
        () => undefined,
    )
    if (cached === undefined) return (await answer) ?? createOfflineResponse()

    const waited = new Promise((resolve) => setTimeout(() => resolve(undefined), SHELL_WAIT_MS))
    event.waitUntil(answer)
    const response = await Promise.race([answer, waited])
    return response === undefined || response.status >= SERVER_ERROR ? cached : response
}

const answerAsset = async (request, pathname) => {
    const cached = await caches.match(pathname, { ignoreVary: true })
    if (cached) return cached

    try {
        const response = await fetch(request)
        if (response.ok) await (await caches.open(STATIC_CACHE)).put(pathname, response.clone()).catch(() => undefined)
        return response
    } catch {
        return createOfflineResponse()
    }
}

self.addEventListener('install', (event) => event.waitUntil(install()))

self.addEventListener('activate', (event) => event.waitUntil(activate()))

self.addEventListener('fetch', (event) => {
    const { request } = event
    const { origin, pathname } = new URL(request.url)
    if (request.method !== 'GET' || origin !== self.location.origin) return

    if (request.mode === 'navigate' && isAppPath(pathname)) event.respondWith(answerApp(event))
    else if (STATIC_PATH.test(pathname)) event.respondWith(answerAsset(request, pathname))
})
