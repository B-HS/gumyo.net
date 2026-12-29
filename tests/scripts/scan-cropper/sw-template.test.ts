import { describe, expect, test } from 'bun:test'
import { join } from 'node:path'
import { createServer, createStorage, startServiceWorker } from '@tests/support/fake-service-worker'

const TEMPLATE = join(import.meta.dir, '../../../scripts/scan-cropper/sw-template.js')
const CORE_PAGES = ['/', '/ko', '/ja', '/pwa', '/ko/pwa', '/ja/pwa']
const DECODER = '/_next/static/chunks/heic.js'

const startWorker = (version: string, caches: ReturnType<typeof createStorage>, server: ReturnType<typeof createServer>) =>
    startServiceWorker({ template: TEMPLATE, values: { __VERSION__: version }, caches, server })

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
