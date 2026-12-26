import { afterAll, beforeAll, beforeEach, expect, mock, spyOn, test } from 'bun:test'
import type { OgDrawCardProps } from '@features/luck/og/og-draw-card'
import { createLottoResult } from '@tests/support/luck/create-lotto-result'
import { stubLuckHub } from '@tests/support/luck/stub-luck-hub'
import { createErrorResponse } from '@tests/support/stub-hub'
import { withoutDom } from '@tests/support/without-dom'

await withoutDom()

const images = new Map<string, string>()
const draws = mock()

const rememberImage =
    (draw: (props: OgDrawCardProps) => Promise<string>, keyParts: string[], options: { revalidate: number }) => async (props: OgDrawCardProps) => {
        const key = JSON.stringify([keyParts, props])
        const stored = images.get(key)
        if (stored !== undefined) return stored

        const requestCount = hub.requests.length
        const image = await draw(props)
        expect(hub.requests).toHaveLength(requestCount)
        draws(props.episode, options.revalidate)
        images.set(key, image)
        return image
    }

const originalCache = { ...(await import('next/cache')) }
mock.module('next/cache', () => ({ ...originalCache, unstable_cache: rememberImage }))

const { DELETE, GET, OPTIONS, PATCH, POST, PUT } = await import('@app/sites/luck/og/[episode]/route')

const ORIGIN = 'https://luck.gumyo.net'
const CACHE = 'public, max-age=86400, s-maxage=604800, stale-while-revalidate=86400'
const REVALIDATE_SECONDS = 604_800
const DRAWN_EPISODE = 1240
const LATE_EPISODE = 1239
const FAILED_EPISODE = 1238
const CORRECTED_EPISODE = 1237
const PNG_WIDTH_OFFSET = 16
const PNG_HEIGHT_OFFSET = 20

const originalOrigin = process.env.LUCK_ALLOWED_ORIGIN
const hub = stubLuckHub(1255)
const consoleError = spyOn(console, 'error').mockImplementation(() => {})

const createRequest = (method = 'GET') => new Request('https://luck.test/og/1240', { method })

const getImage = (episode: number | string) => GET(createRequest(), { params: Promise.resolve({ episode: String(episode) }) })

const saveResult = (episodeId: number) => hub.saveResult(createLottoResult({ id: episodeId, episodeId }))

const readHead = ({ status, headers }: Response) => [
    status,
    headers.get('Content-Type')?.split(';', 1)[0],
    headers.get('Cache-Control'),
    headers.get('Access-Control-Allow-Origin'),
]

beforeAll(() => {
    delete process.env.LUCK_ALLOWED_ORIGIN
    saveResult(DRAWN_EPISODE)
})

beforeEach(() => {
    draws.mockClear()
    hub.requests.length = 0
    hub.setFailure(null)
})

afterAll(() => {
    hub.restore()
    consoleError.mockRestore()
    mock.module('next/cache', () => originalCache)
    if (originalOrigin === undefined) delete process.env.LUCK_ALLOWED_ORIGIN
    else process.env.LUCK_ALLOWED_ORIGIN = originalOrigin
})

test('1200 x 630 PNG 를 옛 앱과 같은 캐시 머리글로 주고 같은 회차는 한 번만 그린다', async () => {
    const response = await getImage(DRAWN_EPISODE)
    expect(readHead(response)).toEqual([200, 'image/png', CACHE, ORIGIN])

    const image = Buffer.from(await response.arrayBuffer())
    expect([image.readUInt32BE(PNG_WIDTH_OFFSET), image.readUInt32BE(PNG_HEIGHT_OFFSET)]).toEqual([1200, 630])

    const again = await getImage(`0${DRAWN_EPISODE}`)
    expect(readHead(again)).toEqual([200, 'image/png', CACHE, ORIGIN])
    expect(Buffer.from(await again.arrayBuffer()).equals(image)).toBe(true)
    expect(draws.mock.calls).toEqual([[DRAWN_EPISODE, REVALIDATE_SECONDS]])
    expect(hub.requests.map(({ path }) => path)).toEqual(['/api/luck/results/1240', '/api/luck/results/1240'])
})

test.each(['0', '-1', '10000', 'abc', '1.5'])('회차가 %s 이면 보관하지 않는 404 다', async (episode) => {
    const response = await getImage(episode)

    expect(readHead(response)).toEqual([404, 'text/plain', 'no-store', ORIGIN])
    expect(await response.text()).toBe('Not Found')
    expect(hub.requests).toEqual([])
})

test('결과가 없어 404 를 준 회차도 결과가 생기면 그림을 준다', async () => {
    const missing = await getImage(LATE_EPISODE)
    expect(readHead(missing)).toEqual([404, 'text/plain', 'no-store', ORIGIN])
    expect(await missing.text()).toBe('Not Found')

    saveResult(LATE_EPISODE)
    expect(readHead(await getImage(LATE_EPISODE))).toEqual([200, 'image/png', CACHE, ORIGIN])
})

test('번호를 고친 회차는 그림을 새로 그린다', async () => {
    hub.saveResult(createLottoResult({ episodeId: CORRECTED_EPISODE }))
    const image = Buffer.from(await (await getImage(CORRECTED_EPISODE)).arrayBuffer())

    hub.saveResult(createLottoResult({ episodeId: CORRECTED_EPISODE, bonusNum: 45 }))
    expect(Buffer.from(await (await getImage(CORRECTED_EPISODE)).arrayBuffer()).equals(image)).toBe(false)
    expect(draws).toHaveBeenCalledTimes(2)
})

test('hub 가 실패하면 404 가 아니라 500 이고 저장하지 않는다', async () => {
    saveResult(FAILED_EPISODE)
    hub.setFailure(() => createErrorResponse(500, 'INTERNAL_ERROR', '거절'))
    const failed = await getImage(FAILED_EPISODE)
    hub.setFailure(null)

    expect(readHead(failed)).toEqual([500, 'application/json', 'no-store', ORIGIN])
    expect(await failed.json()).toEqual({ error: '서버 오류가 발생했습니다' })
    expect((await getImage(FAILED_EPISODE)).status).toBe(200)
})

test('GET 이 아닌 요청의 응답을 지킨다', async () => {
    const preflight = await OPTIONS(createRequest('OPTIONS'), undefined)
    expect([preflight.status, await preflight.text()]).toEqual([204, ''])
    expect(preflight.headers.get('Access-Control-Allow-Origin')).toBe(ORIGIN)
    expect(preflight.headers.get('Access-Control-Allow-Methods')).toBe('GET')

    const responses = await Promise.all([POST, PUT, PATCH, DELETE].map((respond) => respond(createRequest('POST'), undefined)))
    expect(responses.map(({ status }) => status)).toEqual([404, 404, 404, 404])
    expect(await responses[0]?.json()).toEqual({ error: 'Not Found' })
})
