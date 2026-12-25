import { afterAll, beforeAll, beforeEach, expect, mock, setSystemTime, spyOn, test } from 'bun:test'
import { migrate } from 'drizzle-orm/libsql/migrator'
import { createLottoRepository } from '@entities/luck/lotto-repository'
import { getLuckDb } from '@shared/luck/server/db/get-db'
import { episodes } from '@shared/luck/server/db/schema'
import { createLottoResult } from '@tests/support/luck/create-lotto-result'
import { withoutDom } from '@tests/support/without-dom'

await withoutDom()

const episodesRoute = await import('@app/sites/luck/api/episodes/route')
const lottoRoute = await import('@app/sites/luck/api/lotto/[episode]/route')
const restRoute = await import('@app/sites/luck/api/[[...rest]]/route')

const ORIGIN = 'https://luck.gumyo.net'
const LATEST_EPISODE = 1255
const PAST_EPISODE = 1240
const EPISODE_COUNT = 120
const FRESH = 'public, max-age=0, s-maxage=300, stale-while-revalidate=60'
const PAST = 'public, max-age=86400, s-maxage=604800'
const SERVER_ERROR_BODY = { error: '서버 오류가 발생했습니다' }

const originalFetch = globalThis.fetch
const originalUrl = process.env.LUCK_TURSO_DATABASE_URL
const originalOrigin = process.env.LUCK_ALLOWED_ORIGIN
const failFetch = mock(async () => {
    throw new Error('외부 연결 실패')
})
const consoleError = spyOn(console, 'error').mockImplementation(() => {})

const restoreEnv = (name: string, value: string | undefined) => {
    if (value === undefined) delete process.env[name]
    else process.env[name] = value
}

beforeAll(async () => {
    process.env.LUCK_TURSO_DATABASE_URL = 'file::memory:'
    delete process.env.LUCK_ALLOWED_ORIGIN
    globalThis.fetch = Object.assign(failFetch, { preconnect: originalFetch.preconnect })
    setSystemTime(new Date('2026-12-25T12:00:00+09:00'))

    const db = getLuckDb()
    await migrate(db, { migrationsFolder: 'drizzle/luck' })
    await db
        .insert(episodes)
        .values(Array.from({ length: EPISODE_COUNT }, (_, index) => ({ id: LATEST_EPISODE - index, drawDate: '20260101', isDrawn: true })))
        .onConflictDoNothing()
    const repository = createLottoRepository(db)
    await repository.saveResult(createLottoResult({ id: 1, episodeId: PAST_EPISODE }))
    await repository.saveResult(createLottoResult({ id: 2, episodeId: LATEST_EPISODE }))
})

beforeEach(() => {
    failFetch.mockClear()
})

afterAll(() => {
    setSystemTime()
    globalThis.fetch = originalFetch
    consoleError.mockRestore()
    restoreEnv('LUCK_TURSO_DATABASE_URL', originalUrl)
    restoreEnv('LUCK_ALLOWED_ORIGIN', originalOrigin)
})

const createRequest = (path: string, method = 'GET') => new Request(`https://luck.test${path}`, { method })

const getLotto = (episode: string) => lottoRoute.GET(createRequest(`/api/lotto/${episode}`), { params: Promise.resolve({ episode }) })

const getEpisodes = (search = '') => episodesRoute.GET(createRequest(`/api/episodes${search}`), undefined)

const readHead = ({ status, headers }: Response) => [status, headers.get('Cache-Control'), headers.get('Access-Control-Allow-Origin')]

test('회차 결과를 옛 앱과 같은 키 순서와 캐시 머리글로 준다', async () => {
    const past = await getLotto(String(PAST_EPISODE))
    expect(readHead(past)).toEqual([200, PAST, ORIGIN])
    expect(await past.text()).toBe(JSON.stringify(createLottoResult({ id: 1, episodeId: PAST_EPISODE })))

    expect(readHead(await getLotto(String(LATEST_EPISODE)))).toEqual([200, FRESH, ORIGIN])
    expect(failFetch).not.toHaveBeenCalled()
})

test.each(['0', '-1', '10000', 'abc', '1.5'])('회차가 %s 이면 400 이다', async (episode) => {
    const response = await getLotto(episode)

    expect(readHead(response)).toEqual([400, 'no-store', ORIGIN])
    expect(await response.json()).toEqual({ error: '유효하지 않은 회차' })
})

test('외부 호출이 실패하면 함께 기다린 두 요청이 모두 404 다', async () => {
    const responses = await Promise.all([getLotto('3'), getLotto('3')])

    expect(responses.map(readHead)).toEqual([
        [404, 'no-store', ORIGIN],
        [404, 'no-store', ORIGIN],
    ])
    expect(await responses[0]?.json()).toEqual({ error: '결과를 찾을 수 없습니다' })
    expect(failFetch).toHaveBeenCalledTimes(1)
})

test('추첨하지 않은 회차는 외부를 부르지 않고 404 다', async () => {
    expect((await getLotto('1300')).status).toBe(404)
    expect(failFetch).not.toHaveBeenCalled()
})

test('회차 목록은 최신부터 20개다', async () => {
    const response = await getEpisodes()
    const list = await response.json()

    expect(readHead(response)).toEqual([200, FRESH, ORIGIN])
    expect(list).toHaveLength(20)
    expect(Object.keys(list[0])).toEqual(['id', 'drawDate', 'isDrawn'])
    expect([list[0].id, list[19].id]).toEqual([LATEST_EPISODE, LATEST_EPISODE - 19])
})

test.each([
    ['?limit=0', 1, LATEST_EPISODE],
    ['?limit=-3', 1, LATEST_EPISODE],
    ['?limit=999', 100, LATEST_EPISODE],
    ['?limit=abc', 20, LATEST_EPISODE],
    ['?limit=', 20, LATEST_EPISODE],
    ['?limit=1.5', 1, LATEST_EPISODE],
    ['?offset=0.5', 20, LATEST_EPISODE],
    ['?limit=2&offset=3', 2, LATEST_EPISODE - 3],
    ['?offset=99999', 0, undefined],
])('회차 목록의 %s 는 %d개다', async (search, count, firstId) => {
    const response = await getEpisodes(search)
    const list = await response.json()

    expect(response.status).toBe(200)
    expect(list).toHaveLength(count)
    expect(list[0]?.id).toBe(firstId)
})

test('GET 이 아닌 요청과 없는 주소의 응답을 지킨다', async () => {
    for (const { OPTIONS, POST, PUT, PATCH, DELETE } of [lottoRoute, episodesRoute, restRoute]) {
        const preflight = await OPTIONS(createRequest('/api', 'OPTIONS'), undefined)
        expect(readHead(preflight)).toEqual([204, null, ORIGIN])
        expect(preflight.headers.get('Access-Control-Allow-Methods')).toBe('GET')

        const responses = await Promise.all([POST, PUT, PATCH, DELETE].map((respond) => respond(createRequest('/api', 'POST'), undefined)))
        expect(responses.map(({ status }) => status)).toEqual([404, 404, 404, 404])
        expect(await responses[0]?.json()).toEqual({ error: 'Not Found' })
    }

    const missing = await restRoute.GET(createRequest('/api/nope'), undefined)
    expect(readHead(missing)).toEqual([404, 'no-store', ORIGIN])
    expect(await missing.json()).toEqual({ error: 'Not Found' })
})

test('DB 조회가 실패하면 404 가 아니라 500 이다', async () => {
    const db = getLuckDb()
    const fail = () => {
        throw new Error('DB 연결 실패')
    }
    const findFirst = spyOn(db.query.lottoResults, 'findFirst').mockImplementation(fail)
    const findMany = spyOn(db.query.episodes, 'findMany').mockImplementation(fail)

    const responses = await Promise.all([getLotto('1239'), getEpisodes()])
    findFirst.mockRestore()
    findMany.mockRestore()

    expect(responses.map(readHead)).toEqual([
        [500, 'no-store', ORIGIN],
        [500, 'no-store', ORIGIN],
    ])
    expect(await Promise.all(responses.map((response) => response.json()))).toEqual([SERVER_ERROR_BODY, SERVER_ERROR_BODY])
    expect(failFetch).not.toHaveBeenCalled()
})
