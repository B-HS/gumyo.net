import { afterEach, expect, spyOn, test } from 'bun:test'
import { notFound } from 'next/navigation'
import { withoutDom } from '@tests/support/without-dom'

await withoutDom()

const { createJsonError, createPublicRoute, respondNotFound, respondPreflight } = await import('@shared/luck/server/public-route')

const ORIGIN = 'https://luck.example.test'
const REQUEST = new Request('https://luck.test/api/lotto/1')
const SERVER_ERROR_BODY = { error: '서버 오류가 발생했습니다' }

const consoleError = spyOn(console, 'error').mockImplementation(() => {})

afterEach(() => {
    consoleError.mockClear()
})

const readCors = ({ headers }: Response) => headers.get('Access-Control-Allow-Origin')

test('환경변수가 없으면 CORS 머리글 없이 500 이고, 있으면 정한 출처를 붙인다', async () => {
    delete process.env.LUCK_TURSO_DATABASE_URL
    const failed = await respondNotFound(REQUEST, undefined)
    expect(failed.status).toBe(500)
    expect(readCors(failed)).toBeNull()
    expect(await failed.json()).toEqual(SERVER_ERROR_BODY)

    Object.assign(process.env, { LUCK_TURSO_DATABASE_URL: 'file:luck.db', LUCK_ALLOWED_ORIGIN: `${ORIGIN}/` })
    expect(readCors(await respondNotFound(REQUEST, undefined))).toBe(ORIGIN)
})

test('정상 응답과 400 응답의 상태, 머리글, 본문을 지킨다', async () => {
    const succeed = createPublicRoute(async () => Response.json({ id: 1 }, { headers: { 'Cache-Control': 'public, max-age=0' } }))
    const reject = createPublicRoute(async () => createJsonError('유효하지 않은 회차', 400))
    const [success, failure] = await Promise.all([succeed(REQUEST, undefined), reject(REQUEST, undefined)])

    expect([success.status, readCors(success), success.headers.get('Cache-Control')]).toEqual([200, ORIGIN, 'public, max-age=0'])
    expect(await success.json()).toEqual({ id: 1 })
    expect([failure.status, readCors(failure), failure.headers.get('Cache-Control')]).toEqual([400, ORIGIN, 'no-store'])
    expect(await failure.json()).toEqual({ error: '유효하지 않은 회차' })
})

test('잡은 오류는 원인을 숨긴 500 이고, 기록은 한 줄 200자까지다', async () => {
    const response = await createPublicRoute(async () => {
        throw new Error(`첫 줄\r\n${'가'.repeat(300)}`)
    })(REQUEST, undefined)

    expect([response.status, readCors(response), response.headers.get('Cache-Control')]).toEqual([500, ORIGIN, 'no-store'])
    expect(await response.json()).toEqual(SERVER_ERROR_BODY)

    const message = String(consoleError.mock.calls[0]?.[1])
    expect(message).toStartWith('Error: 첫 줄 가')
    expect(message).toHaveLength(200)
})

test('감싼 오류는 원인을 기록한다', async () => {
    await createPublicRoute(async () => {
        throw new Error('Failed query', { cause: new Error('SQLITE_CORRUPT') })
    })(REQUEST, undefined)

    expect(consoleError.mock.calls).toEqual([['[luck]', 'Error: SQLITE_CORRUPT']])
})

test('Next 의 이동과 404 신호는 잡지 않는다', async () => {
    const route = createPublicRoute(async () => notFound())

    await expect(route(REQUEST, undefined)).rejects.toThrow('NEXT_HTTP_ERROR_FALLBACK;404')
})

test('OPTIONS 는 204 와 CORS 머리글 두 개다', async () => {
    const response = await respondPreflight(REQUEST, undefined)

    expect([response.status, readCors(response), response.headers.get('Access-Control-Allow-Methods')]).toEqual([204, ORIGIN, 'GET'])
    expect(await response.text()).toBe('')
})

test('없는 주소는 보관하지 않는 404 JSON 이다', async () => {
    const response = await respondNotFound(REQUEST, undefined)

    expect([response.status, response.headers.get('Cache-Control')]).toEqual([404, 'no-store'])
    expect(await response.json()).toEqual({ error: 'Not Found' })
})
