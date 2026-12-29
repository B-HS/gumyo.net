import { describe, expect, test } from 'bun:test'
import { join } from 'node:path'
import { OPEN_MESSAGE_TYPE, PUSH_CACHE_NAME, PUSH_CONFIG_PATH, SHELL_CACHE_NAME } from '@shared/memo/constants/offline'
import { NOTIFICATION_KINDS } from '@entities/memo/notification/notification.schema'
import { createServer, createStorage, startServiceWorker } from '@tests/support/fake-service-worker'

const TEMPLATE = join(import.meta.dir, '../../../scripts/memo/sw-template.js')
const EDITOR = '/_next/static/chunks/editor.js'
const ICON = '/icons/icon-192.png'

type InstallOptions = {
    version?: string
    assets?: string[]
    caches?: ReturnType<typeof createStorage>
    server?: ReturnType<typeof createServer>
    pages?: { url: string }[]
}

const install = async ({
    version = 'v1',
    assets = [EDITOR, ICON],
    caches = createStorage(),
    server = createServer(assets, version),
    pages = [],
}: InstallOptions = {}) => {
    const worker = await startServiceWorker({
        template: TEMPLATE,
        values: {
            __VERSION__: version,
            __SHELL_CACHE__: SHELL_CACHE_NAME,
            __PUSH_CACHE__: PUSH_CACHE_NAME,
            __PUSH_CONFIG_PATH__: PUSH_CONFIG_PATH,
            __OPEN_MESSAGE_TYPE__: OPEN_MESSAGE_TYPE,
        },
        caches,
        server,
        pages,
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

const TEXTS = {
    app: '메모',
    nameless: '제목 없음',
    complete: '완료',
    snooze: '10분 뒤에 다시',
    failed: '처리하지 못했습니다',
    kinds: { ...Object.fromEntries(NOTIFICATION_KINDS.map((kind) => [kind, `종류 ${kind}`])), test: '시험', other: '새 소식' },
}
const REMINDER = {
    kind: 'reminder',
    notificationId: 7,
    scheduleId: 's-1',
    pageId: 'week',
    title: '주간 회의',
    data: { at: '2027-02-03T00:00:00.000Z' },
}
const COMMENT = { kind: 'comment', notificationId: 8, scheduleId: null, pageId: 'trip', title: '여행', data: { text: '표를 샀어요' } }

const installWithPush = async (options: InstallOptions = {}) => {
    const installed = await install(options)
    await (await installed.caches.open(PUSH_CACHE_NAME)).put(PUSH_CONFIG_PATH, Response.json({ hubUrl: 'https://hub.example.test', texts: TEXTS }))
    return installed
}

describe('앱이 닫혀 있을 때 온 알림', () => {
    test('무슨 일인지 보이고, 리마인더에는 끝내기와 미루기가 있다', async () => {
        const { worker } = await installWithPush()
        const reminder = await worker.push(REMINDER)
        expect(reminder).toMatchObject({ title: '주간 회의', tag: 's-1' })
        expect(reminder.body).toMatch(/^종류 reminder: 2027-02-0\d \d\d:00$/)
        expect(reminder.actions?.map(({ title }) => title)).toEqual(['완료', '10분 뒤에 다시'])

        const comment = await worker.push(COMMENT)
        expect(comment).toMatchObject({ title: '여행', body: '종류 comment: 표를 샀어요', tag: '8', actions: [] })
    })

    test('숨긴 제목은 앱의 이름으로, 빈 제목은 제목 없음으로, 모르는 종류는 새 소식으로 보인다', async () => {
        const { worker } = await installWithPush()
        expect((await worker.push({ ...COMMENT, title: null, data: {} })).title).toBe('메모')
        expect((await worker.push({ ...COMMENT, title: '' })).title).toBe('제목 없음')
        expect((await worker.push({ ...COMMENT, kind: 'later', data: null })).body).toBe('새 소식')
    })

    test('앱이 남긴 것이 없어도 알림은 보인다', async () => {
        const { worker } = await install()
        expect(await worker.push(REMINDER)).toMatchObject({ title: '주간 회의', actions: [] })
    })

    test('끝내기와 미루기를 hub 로 보내고, 안 되면 다시 알린다', async () => {
        const { server, worker } = await installWithPush()
        const reminder = await worker.push(REMINDER)
        const before = Date.now()
        await worker.press(reminder, 'complete')
        await worker.press(reminder, 'snooze')
        expect(server.sent.map(({ path }) => path)).toEqual(['/api/memo/schedules/s-1/complete', '/api/memo/schedules/s-1/snooze'])
        const { until } = server.sent[1]?.body as { until: string }
        expect(Date.parse(until) - before).toBeGreaterThanOrEqual(600_000)
        expect(worker.shown).toHaveLength(1)
        expect(worker.opened).toEqual([])

        server.broken.set('/api/memo/schedules/s-1/complete', 'offline')
        await worker.press(reminder, 'complete')
        expect(worker.shown.at(-1)).toMatchObject({ title: '주간 회의', body: '처리하지 못했습니다', tag: 's-1' })
    })

    test('누르면 그 메모를 새 창에 열고 읽은 것으로 한다', async () => {
        const { server, worker } = await installWithPush({ pages: [{ url: '/login' }] })
        await worker.press(await worker.push(COMMENT))
        expect(worker.opened).toEqual(['/app/p/trip?in=inbox'])
        expect(server.sent).toEqual([{ path: '/api/memo/notifications/read', body: { ids: [8], value: true } }])
    })

    test('열려 있는 앱이 있으면 거기서 열고, 초대는 받은 알림에서 연다', async () => {
        const { worker } = await installWithPush({ pages: [{ url: '/app/p/week' }] })
        await worker.press(await worker.push({ ...COMMENT, kind: 'invite' }))
        expect(worker.opened).toEqual([])
        expect(worker.told).toEqual([{ type: OPEN_MESSAGE_TYPE, href: '/app/inbox' }])
    })
})
