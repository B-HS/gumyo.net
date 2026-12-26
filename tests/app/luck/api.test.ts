import { afterAll, beforeAll, beforeEach, expect, spyOn, test } from 'bun:test'
import { createLottoResult } from '@tests/support/luck/create-lotto-result'
import { stubLuckHub, VISITOR_ADDRESS } from '@tests/support/luck/stub-luck-hub'
import { createDataResponse, createErrorResponse } from '@tests/support/stub-hub'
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

const originalOrigin = process.env.LUCK_ALLOWED_ORIGIN
const hub = stubLuckHub(LATEST_EPISODE)
const consoleError = spyOn(console, 'error').mockImplementation(() => {})

beforeAll(() => {
    delete process.env.LUCK_ALLOWED_ORIGIN
    hub.setEpisodes(Array.from({ length: EPISODE_COUNT }, (_, index) => ({ id: LATEST_EPISODE - index, drawDate: '20260101', isDrawn: true })))
    hub.saveResult(createLottoResult({ id: 1, episodeId: PAST_EPISODE }))
    hub.saveResult(createLottoResult({ id: 2, episodeId: LATEST_EPISODE }))
})

beforeEach(() => {
    hub.requests.length = 0
    hub.setFailure(null)
})

afterAll(() => {
    hub.restore()
    consoleError.mockRestore()
    if (originalOrigin === undefined) delete process.env.LUCK_ALLOWED_ORIGIN
    else process.env.LUCK_ALLOWED_ORIGIN = originalOrigin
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
})

test('hub 가 키를 다른 순서로 주어도 공개 순서를 지킨다', async () => {
    const result = createLottoResult({ id: 3, episodeId: 1241, winType0: null, gameSeqNo: null })
    const reversed = Object.fromEntries(Object.entries(result).toReversed())
    hub.setFailure(() => Response.json({ success: true, data: { recentResults: [], result: reversed, latestEpisode: LATEST_EPISODE } }))

    expect(await (await getLotto('1241')).text()).toBe(JSON.stringify(result))
})

test('hub 에는 숫자로 바꾼 회차와 방문자의 주소만 보내고 최근 회차를 찾게 하지 않는다', async () => {
    const responses = await Promise.all(['01240', '1.24e3', '0x4d8', ' 1240'].map(getLotto))

    expect(responses.map(({ status }) => status)).toEqual([200, 200, 200, 200])
    expect(hub.requests.map(({ path }) => path)).toEqual(Array.from({ length: 4 }, () => '/api/luck/results/1240'))
    expect(hub.requests[0]?.headers.get('X-Forwarded-For')).toBe(VISITOR_ADDRESS)
    expect(hub.requests[0]?.headers.get('Cookie')).toBeNull()
})

test.each(['0', '-1', '10000', 'abc', '1.5'])('회차가 %s 이면 400 이다', async (episode) => {
    const response = await getLotto(episode)

    expect(readHead(response)).toEqual([400, 'no-store', ORIGIN])
    expect(await response.json()).toEqual({ error: '유효하지 않은 회차' })
    expect(hub.requests).toEqual([])
})

test('결과가 없는 회차는 404 다', async () => {
    const responses = await Promise.all([getLotto('3'), getLotto('1300')])

    expect(responses.map(readHead)).toEqual([
        [404, 'no-store', ORIGIN],
        [404, 'no-store', ORIGIN],
    ])
    expect(await responses[0]?.json()).toEqual({ error: '결과를 찾을 수 없습니다' })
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

test.each([
    ['조회 실패', () => createErrorResponse(500, 'INTERNAL_ERROR', '거절')],
    ['꺼진 도메인', () => createErrorResponse(503, 'SERVICE_UNAVAILABLE', '거절')],
    ['없는 주소', () => createErrorResponse(404, 'NOT_FOUND', '거절')],
    ['다른 모양의 응답', () => Response.json({ success: true, data: null })],
    [
        '끊긴 연결',
        () => {
            throw new TypeError('fetch failed')
        },
    ],
])('hub 의 %s 는 404 가 아니라 500 이다', async (_name, respond) => {
    hub.setFailure(respond)
    const responses = await Promise.all([getLotto('1239'), getEpisodes()])

    expect(responses.map(readHead)).toEqual([
        [500, 'no-store', ORIGIN],
        [500, 'no-store', ORIGIN],
    ])
    expect(await Promise.all(responses.map((response) => response.json()))).toEqual([SERVER_ERROR_BODY, SERVER_ERROR_BODY])
})

test('hub 의 한도를 넘으면 nginx 의 거절과 같은 429 다', async () => {
    hub.setFailure(() => createErrorResponse(429, 'RATE_LIMIT_EXCEEDED', '거절'))
    const responses = await Promise.all([getLotto('1240'), getEpisodes()])

    expect(responses.map(readHead)).toEqual([
        [429, 'no-store', ORIGIN],
        [429, 'no-store', ORIGIN],
    ])
    expect(responses.map(({ headers }) => headers.get('Retry-After'))).toEqual(['60', '60'])
    expect(await Promise.all(responses.map((response) => response.text()))).toEqual(Array.from({ length: 2 }, () => '{"error":"Too many requests"}'))
})

test('hub 의 한도 머리글은 방문자의 응답에 넣지 않는다', async () => {
    const result = createLottoResult({ id: 1, episodeId: PAST_EPISODE })
    hub.setFailure(() => {
        const response = createDataResponse({ latestEpisode: LATEST_EPISODE, result, recentResults: [] })
        response.headers.set('x-ratelimit-remaining', '119')
        return response
    })
    const response = await getLotto(String(PAST_EPISODE))

    expect(response.status).toBe(200)
    expect([...response.headers.keys()].filter((name) => name.startsWith('x-ratelimit'))).toEqual([])
})
