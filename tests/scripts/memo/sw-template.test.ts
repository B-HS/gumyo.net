import { describe, expect, test } from 'bun:test'
import { join } from 'node:path'
import { SHELL_CACHE_NAME } from '@shared/memo/constants/offline'
import { createServer, createStorage, startServiceWorker } from '@tests/support/fake-service-worker'

const TEMPLATE = join(import.meta.dir, '../../../scripts/memo/sw-template.js')
const EDITOR = '/_next/static/chunks/editor.js'
const ICON = '/icons/icon-192.png'

const install = async ({ version = 'v1', assets = [EDITOR, ICON], caches = createStorage(), server = createServer(assets, version) } = {}) => {
    const worker = await startServiceWorker({
        template: TEMPLATE,
        values: { __VERSION__: version, __SHELL_CACHE__: SHELL_CACHE_NAME },
        caches,
        server,
    })
    await worker.install()
    await worker.activate()
    return { caches, server, worker }
}

describe('연결이 끊겼을 때', () => {
    test('어느 메모의 주소로 열어도 저장한 앱의 화면을 준다', async () => {
        const { server, worker } = await install()
        server.broken.set('*', 'offline')
        expect(await worker.openPage('/app/p/plan?in=work')).toBe('server /app')
        expect(await worker.openAsset(EDITOR)).toBe(`server ${EDITOR}`)
    })

    test('hub 를 고치는 동안에도 저장한 화면을 준다', async () => {
        const { server, worker } = await install()
        server.broken.set('/app', 502)
        expect(await worker.openPage('/app')).toBe('server /app')
    })

    test('로그인하지 않아 다른 곳으로 보낸 답은 앱의 화면으로 저장하지 않는다', async () => {
        const server = createServer([], 'v1')
        server.redirected.add('/app')
        const { caches, worker } = await install({ server })
        expect(await (await caches.open(SHELL_CACHE_NAME)).keys()).toEqual([])
        server.broken.set('*', 'offline')
        expect((await worker.open('/app', 'navigate'))?.status).toBe(503)
    })
})

test('다른 앱이 나눈 글은 서버의 주소에 남기지 않는다', async () => {
    const { server, worker } = await install()
    expect(await worker.openPage('/app/quick?text=secret')).toBe('server /app/quick')
    expect(server.queries).toEqual([])
})

test('앱이 아닌 주소와 API 는 건드리지 않는다', async () => {
    const { worker } = await install()
    expect(await worker.open('/login', 'navigate')).toBeUndefined()
    expect(await worker.open('/api/health')).toBeUndefined()
})

describe('버전이 바뀔 때', () => {
    test('이름에 내용이 든 파일은 다시 받지 않고, 바로 앞 버전만 남긴다', async () => {
        const { caches } = await install()
        const { server } = await install({ version: 'v2', caches })
        expect(server.requests).not.toContain(EDITOR)
        expect(server.requests).toContain(ICON)

        await install({ version: 'v3', caches })
        expect((await caches.keys()).filter((name) => name !== SHELL_CACHE_NAME)).toEqual(['memo-static-v2', 'memo-static-v3'])
    })

    test('파일 하나를 받지 못하면 설치가 실패하고 앞 버전이 남는다', async () => {
        const { caches, server, worker } = await install()
        const next = createServer([EDITOR, ICON], 'v2')
        next.broken.set(ICON, 500)
        await expect(install({ version: 'v2', caches, server: next })).rejects.toThrow(ICON)

        expect(await caches.keys()).toEqual(['memo-static-v1', SHELL_CACHE_NAME])
        server.broken.set('*', 'offline')
        expect(await worker.openPage('/app')).toBe('server /app')
    })
})
