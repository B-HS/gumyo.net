import { describe, expect, test } from 'bun:test'
import { join } from 'node:path'

type Answer = Response | Promise<Response>
type WorkerEvent = { request?: Request; waitUntil: (work: Promise<unknown>) => void; respondWith: (answer: Answer) => void }

const ORIGIN = 'https://photo.example.test'
const TEMPLATE = join(import.meta.dir, '../../../scripts/scan-cropper/sw-template.js')
const CORE_PAGES = ['/', '/ko', '/ja', '/pwa', '/ko/pwa', '/ja/pwa']
const DECODER = '/_next/static/chunks/heic.js'

const toUrl = (input: string | Request) => new URL(typeof input === 'string' ? input : input.url, ORIGIN)

const createCache = () => {
    const entries = new Map<string, Response>()
    return {
        keys: async () => [...entries.keys()].map((url) => ({ url })),
        put: async (input: string | Request, response: Response) => void entries.set(toUrl(input).href, response),
        match: async (input: string | Request, { ignoreSearch = false } = {}) => {
            const { href, pathname } = toUrl(input)
            const key = [...entries.keys()].find((url) => (ignoreSearch ? new URL(url).pathname === pathname : url === href))
            return key === undefined ? undefined : entries.get(key)?.clone()
        },
    }
}

const createStorage = () => {
    const stores = new Map<string, ReturnType<typeof createCache>>()
    const open = async (name: string) => stores.get(name) ?? stores.set(name, createCache()).get(name)!
    return {
        open,
        keys: async () => [...stores.keys()],
        delete: async (name: string) => stores.delete(name),
        match: async (input: string | Request, options: { ignoreSearch?: boolean }) => {
            for (const store of stores.values()) {
                const found = await store.match(input, options)
                if (found) return found
            }
        },
    }
}

const createServer = (assets: string[], version = 'v1') => {
    const broken = new Map<string, number | 'offline'>()
    const requests: string[] = []
    const answer = async (input: string | Request) => {
        const { pathname } = toUrl(input)
        requests.push(pathname)
        const failure = broken.get('*') ?? broken.get(pathname)
        if (failure === 'offline') throw new TypeError('offline')
        if (failure !== undefined) return new Response('broken', { status: failure })
        return pathname === '/sw-assets.json' ? Response.json({ version, assets }) : new Response(`server ${pathname}`)
    }
    return { answer, broken, requests }
}

const startWorker = async (version: string, caches: ReturnType<typeof createStorage>, server: ReturnType<typeof createServer>) => {
    const listeners = new Map<string, (event: WorkerEvent) => void>()
    const self = {
        location: { origin: ORIGIN },
        clients: { claim: async () => undefined },
        skipWaiting: async () => undefined,
        addEventListener: (type: string, listener: (event: WorkerEvent) => void) => listeners.set(type, listener),
    }
    const code = (await Bun.file(TEMPLATE).text()).replaceAll('__VERSION__', version)
    new Function('self', 'caches', 'fetch', code)(self, caches, server.answer)

    const dispatch = async (type: string, request?: Request) => {
        const works: Promise<unknown>[] = []
        let answer: Answer | undefined
        listeners.get(type)?.({ request, waitUntil: (work) => void works.push(work), respondWith: (value) => void (answer = value) })
        await Promise.all(works)
        return answer
    }
    const open = async (path: string, mode = 'cors') => {
        const request = new Request(new URL(path, ORIGIN))
        Object.defineProperty(request, 'mode', { value: mode })
        return dispatch('fetch', request)
    }

    return {
        install: () => dispatch('install'),
        activate: () => dispatch('activate'),
        openPage: async (path: string) => (await open(path, 'navigate'))?.text(),
        openAsset: async (path: string) => (await open(path))?.text(),
        open,
    }
}

const fillStorage = async (caches: ReturnType<typeof createStorage>, names: string[]) => {
    for (const name of names)
        (await caches.open(name)).put = async () => {
            throw new DOMException('full', 'QuotaExceededError')
        }
}

const installWorker = async (version = 'v1', assets = [DECODER]) => {
    const caches = createStorage()
    const server = createServer(assets, version)
    const worker = await startWorker(version, caches, server)
    await worker.install()
    await worker.activate()
    return { caches, server, worker }
}

describe('설치', () => {
    test('목록의 파일과 여섯 화면을 저장해 오프라인에서 답한다', async () => {
        const { server, worker } = await installWorker()
        server.broken.set('*', 'offline')

        for (const path of CORE_PAGES) expect(await worker.openPage(path)).toBe(`server ${path}`)
        expect(await worker.openAsset(`${DECODER}?dpl=2`)).toBe(`server ${DECODER}`)
    })

    test.each([DECODER, '/sw-assets.json', '/ko/pwa'])('%s 를 받지 못하면 설치가 실패하고 이전 버전이 남는다', async (path) => {
        const { caches, server, worker } = await installWorker()
        const nextServer = createServer([DECODER], 'v2')
        const next = await startWorker('v2', caches, nextServer)
        nextServer.broken.set(path, 500)

        await expect(next.install()).rejects.toThrow(path)
        server.broken.set('*', 'offline')
        expect(await worker.openPage('/ko/pwa')).toBe('server /ko/pwa')
    })

    test('다른 버전의 목록을 받으면 아무것도 저장하지 않고 설치가 실패한다', async () => {
        const caches = createStorage()
        const worker = await startWorker('v2', caches, createServer([DECODER], 'v1'))

        await expect(worker.install()).rejects.toThrow('/sw-assets.json')
        expect(await caches.keys()).toEqual([])
    })

    test('저장 공간이 모자라면 설치가 실패한다', async () => {
        const caches = createStorage()
        const worker = await startWorker('v1', caches, createServer([DECODER]))
        await fillStorage(caches, ['photo-scanner-static-v1'])

        await expect(worker.install()).rejects.toThrow('full')
    })

    test('끊긴 설치를 다시 하면 받은 파일은 건너뛴다', async () => {
        const caches = createStorage()
        const server = createServer([DECODER, '/icon.svg'])
        const worker = await startWorker('v1', caches, server)
        server.broken.set('/', 503)
        await expect(worker.install()).rejects.toThrow()

        server.broken.clear()
        server.requests.length = 0
        await worker.install()
        expect(server.requests).not.toContain(DECODER)
    })
})

describe('버전이 바뀔 때', () => {
    test('바로 앞 버전의 코드만 남기고 지운다', async () => {
        const { caches, server } = await installWorker('v1')
        for (const version of ['v2', 'v3']) {
            const worker = await startWorker(version, caches, createServer([`/_next/static/chunks/${version}.js`], version))
            await worker.install()
            await worker.activate()
            server.broken.set('*', 'offline')
        }

        expect(await caches.keys()).toEqual(['photo-scanner-static-v2', 'photo-scanner-static-v3', 'photo-scanner-html-v3'])
    })

    test.each(['/_next/static/chunks/two.js', '/ko/pwa'])('%s 를 받지 못해 설치에 실패한 버전은 앞 버전으로 세지 않는다', async (path) => {
        const { caches } = await installWorker('v1')
        const failedServer = createServer(['/icon.svg', '/_next/static/chunks/two.js'], 'v2')
        failedServer.broken.set(path, 500)
        await expect((await startWorker('v2', caches, failedServer)).install()).rejects.toThrow()

        const server = createServer(['/_next/static/chunks/three.js'], 'v3')
        const worker = await startWorker('v3', caches, server)
        await worker.install()
        await worker.activate()
        server.broken.set(DECODER, 404)

        expect(await caches.keys()).toEqual(['photo-scanner-static-v1', 'photo-scanner-static-v3', 'photo-scanner-html-v3'])
        expect(await worker.openAsset(DECODER)).toBe(`server ${DECODER}`)
    })

    test('옛 앱의 캐시에서도 쓰던 버전을 남긴다', async () => {
        const caches = createStorage()
        await (await caches.open('photo-scanner-static-build')).put(DECODER, new Response('old decoder'))
        await caches.open('photo-scanner-html-build')
        const failedServer = createServer([DECODER], 'v1')
        failedServer.broken.set('/ja', 500)
        await expect((await startWorker('v1', caches, failedServer)).install()).rejects.toThrow()

        const worker = await startWorker('v2', caches, createServer([], 'v2'))
        await worker.install()
        await worker.activate()

        expect(await worker.openAsset(DECODER)).toBe('old decoder')
    })

    test('편집하던 이전 화면이 부르는 코드를 앞 버전에서 찾는다', async () => {
        const { caches } = await installWorker('v1')
        const server = createServer(['/_next/static/chunks/new.js'], 'v2')
        const worker = await startWorker('v2', caches, server)
        await worker.install()
        await worker.activate()
        server.broken.set('*', 'offline')

        expect(await worker.openAsset(DECODER)).toBe(`server ${DECODER}`)
    })
})

describe('화면', () => {
    test('저장 공간이 모자라도 받은 응답을 그대로 보인다', async () => {
        const { caches, worker } = await installWorker()
        await fillStorage(caches, await caches.keys())

        expect(await worker.openPage('/ko/unknown')).toBe('server /ko/unknown')
        expect(await worker.openAsset('/_next/static/chunks/new.js')).toBe('server /_next/static/chunks/new.js')
    })

    test('쿼리가 달라도 한 번만 저장한다', async () => {
        const { caches, server, worker } = await installWorker()
        for (const path of ['/?a=1', '/?a=2']) await worker.openPage(path)
        expect(await (await caches.open('photo-scanner-html-v1')).keys()).toHaveLength(CORE_PAGES.length)

        server.broken.set('*', 'offline')
        expect(await worker.openPage('/?a=3')).toBe('server /')
    })

    test('서버가 5xx 면 저장한 화면을, 404 면 받은 응답을 보인다', async () => {
        const { server, worker } = await installWorker()
        server.broken.set('*', 502)
        expect(await worker.openPage('/ko')).toBe('server /ko')

        server.broken.set('*', 404)
        expect(await worker.openPage('/ko')).toBe('broken')
    })

    test('저장하지 않은 주소는 오프라인에서 홈을 보인다', async () => {
        const { server, worker } = await installWorker()
        server.broken.set('*', 'offline')
        expect(await worker.openPage('/nope')).toBe('server /')
    })
})

test('다른 출처와 목록 밖의 요청은 건드리지 않는다', async () => {
    const { worker } = await installWorker()
    expect(await worker.open('https://other.example.test/icon.svg')).toBeUndefined()
    expect(await worker.open('/api/health')).toBeUndefined()
})
