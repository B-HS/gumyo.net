import { afterAll, beforeEach, expect, mock, spyOn, test } from 'bun:test'
import { respondFromFixtures } from '@tests/support/iidx-rank/catalog-source'
import { FIXED_ENV, setFixedEnv } from '@tests/support/iidx-rank/fixed-env'
import { withoutDom } from '@tests/support/without-dom'

await withoutDom()

const { createTestDb } = await import('@tests/support/iidx-rank/create-test-db')
const { db, url, close } = await createTestDb()
setFixedEnv({ IIDX_DATABASE_URL: url })

type Session = { user: { id: string; role: string } }

const getSession = mock<() => Promise<Session | null>>(async () => null)
const revalidateTag = mock<(tag: string, profile: { expire: number }) => void>(() => {})
mock.module('@entities/iidx-rank/auth/auth.server', () => ({ getSession }))
mock.module('next/cache', () => ({ revalidateTag, unstable_cache: (load: () => Promise<unknown>) => load }))
mock.module('next/server', () => ({ connection: async () => {} }))

const { GET: readCatalogRoute } = await import('@app/sites/iidx-rank/api/catalog/route')
const { GET, POST } = await import('@app/sites/iidx-rank/api/catalog/sync/route')
const { catalogCharts, catalogSource } = await import('@shared/iidx-rank/server/db/catalog-schema')

const ORIGIN = FIXED_ENV.IIDX_BETTER_AUTH_URL
const SYNC_URL = `${ORIGIN}/api/catalog/sync`
const CRON_AUTHORIZATION = `Bearer ${FIXED_ENV.IIDX_CRON_SECRET}`

const originalFetch = globalThis.fetch
const fetchSource = mock<(url: string, init?: RequestInit) => Promise<Response>>(respondFromFixtures)
globalThis.fetch = Object.assign((input: string | URL | Request, init?: RequestInit) => fetchSource(String(input), init), {
    preconnect: originalFetch.preconnect,
})
const consoleError = spyOn(console, 'error').mockImplementation(() => {})

const signInAs = (role: string) => getSession.mockResolvedValue({ user: { id: 'user-1', role } })
const syncByCron = (headers: Record<string, string>) => GET(new Request(SYNC_URL, { headers }))
const syncByHand = (headers: Record<string, string> = { Origin: ORIGIN }) => POST(new Request(SYNC_URL, { method: 'POST', headers }))
const readResult = async (response: Response) => {
    const body: { data?: { source: { chartCount: number } }; error?: { code: string } } = await response.json()
    return [response.status, body.error?.code ?? body.data?.source.chartCount]
}

beforeEach(async () => {
    fetchSource.mockReset()
    fetchSource.mockImplementation(respondFromFixtures)
    getSession.mockReset()
    getSession.mockResolvedValue(null)
    revalidateTag.mockClear()
    consoleError.mockClear()
    await db.delete(catalogCharts)
    await db.delete(catalogSource)
})
afterAll(() => {
    globalThis.fetch = originalFetch
    consoleError.mockRestore()
    close()
})

test.each<Record<string, string>>([{}, { Authorization: 'Bearer wrong' }, { Authorization: FIXED_ENV.IIDX_CRON_SECRET }])(
    '비밀 값이 없거나 틀린 정기 동기화 %p 는 401 이다',
    async (headers) => {
        expect(await readResult(await syncByCron(headers))).toEqual([401, 'AUTH_REQUIRED'])
        expect(fetchSource).not.toHaveBeenCalled()
    },
)

test('정기 동기화는 하루에 한 번만 수집하고 캐시를 만료한다', async () => {
    expect(await readResult(await syncByCron({ Authorization: CRON_AUTHORIZATION }))).toEqual([200, 666])
    expect(await readResult(await syncByCron({ Authorization: CRON_AUTHORIZATION }))).toEqual([200, 666])

    expect(fetchSource).toHaveBeenCalledTimes(3)
    expect(revalidateTag.mock.calls).toEqual([['catalog:list', { expire: 0 }]])
})

test('다른 출처, 비로그인, 회원의 동기화를 수집하기 전에 거절한다', async () => {
    const denied = [await readResult(await syncByHand({ Origin: 'https://evil.example' })), await readResult(await syncByHand())]
    signInAs('user')
    denied.push(await readResult(await syncByHand()))

    expect(denied).toEqual([
        [403, 'ORIGIN_NOT_ALLOWED'],
        [401, 'AUTH_REQUIRED'],
        [403, 'ADMIN_REQUIRED'],
    ])
    expect(fetchSource).not.toHaveBeenCalled()
})

test('관리자의 동기화 뒤에 곡 목록이 새 값이고 60초 안의 두 번째는 429 다', async () => {
    signInAs('admin')
    expect(await readResult(await readCatalogRoute())).toEqual([200, 0])
    expect(await readResult(await syncByHand())).toEqual([200, 666])

    const catalog = await readCatalogRoute()
    expect(catalog.headers.get('Cache-Control')).toBe('private, no-store')
    expect(await readResult(catalog)).toEqual([200, 666])
    expect(await readResult(await syncByHand())).toEqual([429, 'SYNC_COOLDOWN'])
    expect(consoleError).not.toHaveBeenCalled()
})

test('세션 조회와 원본의 실패는 각자의 503 이고 이유를 한 번 기록한다', async () => {
    getSession.mockRejectedValueOnce(new Error('database is down'))
    expect(await readResult(await syncByHand())).toEqual([503, 'AUTH_UNAVAILABLE'])
    expect(consoleError).toHaveBeenCalledTimes(1)

    fetchSource.mockImplementation(async () => new Response(null, { status: 500 }))
    expect(await readResult(await syncByCron({ Authorization: CRON_AUTHORIZATION }))).toEqual([503, 'SYNC_FAILED'])
    expect(consoleError).toHaveBeenCalledTimes(2)
    expect(revalidateTag).not.toHaveBeenCalled()
})
