import { afterEach, expect, mock, spyOn, test } from 'bun:test'
import { QueryClient } from '@tanstack/react-query'
import { TRIP_QUERY_KEY } from '@shared/trip/query/query-key'
import { createDataResponse, createErrorResponse, stubHub } from '@tests/support/stub-hub'
import { createHubTrip, HUB_TRIP_CARD, HUB_TRIP_SUMMARY, TRIP_ID } from '@tests/support/trip/hub-trip'
import { withoutDom } from '@tests/support/without-dom'

await withoutDom()

const LOGIN_COOKIE = 'better-auth.session_token=token'
const VISITOR_ADDRESS = '203.0.113.7'
const MEMBERS = { members: [], invites: [] }
const LIKE = { count: 1, liked: true }
const USER_STATE = { scheduleCheckedIds: [], bookingCheckedIds: [], memos: { day: '메모' } }
const PAGE = { items: [HUB_TRIP_CARD], page: 1, pageSize: 20, total: 1, pageCount: 1 }

void mock.module('next/headers', () => ({ headers: async () => new Headers({ 'Cookie': LOGIN_COOKIE, 'X-Forwarded-For': VISITOR_ADDRESS }) }))

const trips = await import('@entities/trip/trip/trip.server')
const explore = await import('@entities/trip/trip/trip-explore.server')
const { getTripCapabilities } = await import('@entities/trip/capabilities/capabilities.server')
const { readTripUserState } = await import('@entities/trip/user-state/user-state.server')
const prefetch = await import('@entities/trip/trip/trip.prefetch')

type ReadCase = [name: string, read: () => Promise<unknown>, path: string, answer: unknown]

const VIEWER_READS: ReadCase[] = [
    ['내 여행', trips.readTripSummaries, '/trips', [HUB_TRIP_SUMMARY]],
    ['즐겨찾기', trips.readFavoriteTrips, '/trips/favorites', [HUB_TRIP_SUMMARY]],
    ['여행', () => trips.getTripDetail(TRIP_ID), `/trips/${TRIP_ID}`, createHubTrip({ viewerRole: 'viewer' })],
    ['구성원', () => trips.readTripMembers(TRIP_ID), `/trips/${TRIP_ID}/members`, MEMBERS],
    ['좋아요', () => trips.readTripLike(TRIP_ID), `/trips/${TRIP_ID}/like`, LIKE],
    ['체크와 메모', () => readTripUserState(TRIP_ID), `/trips/${TRIP_ID}/user-state`, USER_STATE],
]
const PUBLIC_READS: ReadCase[] = [
    ['공유한 여행', () => explore.getPublicTrip('osaka'), '/shared/osaka', createHubTrip()],
    ['탐색', () => explore.readPublicTripPage({ sort: 'popular', page: 2 }), '/explore?sort=popular&page=2', PAGE],
    ['서버의 설정', getTripCapabilities, '/capabilities', { uploads: true, ai: true, storageBaseUrl: 'https://files.example.test' }],
]

afterEach(() => {
    mock.restore()
})

test.each(VIEWER_READS)('%s: 보는 사람의 쿠키와 주소로 읽고 저장하지 않는다', async (_name, read, path, answer) => {
    const calls = stubHub(() => createDataResponse(answer))

    expect(await read()).toEqual(answer)
    expect(calls).toMatchObject([{ method: 'GET', path: `/api/trip${path}`, init: { cache: 'no-store' } }])
    expect([calls[0]?.headers.get('Cookie'), calls[0]?.headers.get('X-Forwarded-For')]).toEqual([LOGIN_COOKIE, VISITOR_ADDRESS])
})

test.each(PUBLIC_READS)('%s: 쿠키 없이 방문자의 주소로 읽고 저장하지 않는다', async (_name, read, path, answer) => {
    const calls = stubHub(() => createDataResponse(answer))
    await read()

    expect(calls).toMatchObject([{ method: 'GET', path: `/api/trip${path}`, init: { cache: 'no-store' } }])
    expect([calls[0]?.headers.get('Cookie'), calls[0]?.headers.get('X-Forwarded-For')]).toEqual([null, VISITOR_ADDRESS])
})

test('llms.txt 의 여행만 한 시간 저장한다', async () => {
    const calls = stubHub(() => createDataResponse(PAGE))

    expect(await explore.readTripsForLlms()).toEqual([HUB_TRIP_CARD])
    expect(calls).toMatchObject([{ path: '/api/trip/explore?sort=recent', init: { next: { revalidate: 3600 } } }])
    expect(calls[0]?.headers.has('Cookie')).toBe(false)
})

test('없는 여행은 null 이고 모양이 틀린 주소는 묻지 않는다', async () => {
    const calls = stubHub(() => createErrorResponse(404, 'NOT_FOUND', 'error.tripNotFound'))

    expect([await trips.getTripDetail(TRIP_ID), await explore.getPublicTrip('osaka')]).toEqual([null, null])
    expect(calls).toHaveLength(2)
    expect([await trips.getTripDetail('..'), await trips.getTripDetail('trip-1'), await explore.getPublicTrip('..')]).toEqual([null, null, null])
    expect(calls).toHaveLength(2)
})

test.each([...VIEWER_READS, ...PUBLIC_READS])('%s: hub 의 실패를 없는 자료나 빈 자료로 바꾸지 않는다', async (_name, read) => {
    for (const status of [429, 503]) {
        stubHub(() => createErrorResponse(status, 'FAILED', 'error.internal'))
        await expect(read()).rejects.toMatchObject({ status })
    }
    stubHub(() => Promise.reject(new TypeError('fetch failed')))
    await expect(read()).rejects.toMatchObject({ code: 'NETWORK' })
})

test('hub 가 제때 답하지 않으면 연결 실패로 다룬다', async () => {
    const createTimeout = spyOn(AbortSignal, 'timeout').mockReturnValue(AbortSignal.abort(new DOMException('timeout', 'TimeoutError')))
    stubHub(({ init }) => Promise.reject(init.signal?.reason))

    const logError = spyOn(console, 'error').mockImplementation(() => undefined)
    await expect(trips.readTripSummaries()).rejects.toMatchObject({ code: 'NETWORK' })
    await trips.acceptInvites()
    expect(logError.mock.calls.flat()).toEqual([
        expect.stringContaining('GET /api/trip/trips '),
        expect.stringContaining('POST /api/trip/me/invites/accept '),
        '[trip] 초대를 받지 못했다: NETWORK',
    ])
    expect(createTimeout.mock.calls).toEqual([[10_000], [10_000]])
})

test('미리 읽지 못한 이유를 화면에 남긴다', async () => {
    const queryClient = new QueryClient()
    stubHub(() => createErrorResponse(404, 'NOT_FOUND', 'error.tripNotFound'))
    await prefetch.prefetchTripDetail(queryClient, TRIP_ID)
    stubHub(() => createErrorResponse(503, 'SERVICE_UNAVAILABLE', 'error.internal'))
    await prefetch.prefetchTripList(queryClient)

    expect(queryClient.getQueryState(TRIP_QUERY_KEY.TRIP.DETAIL(TRIP_ID))?.error).toMatchObject({ code: 'NOT_FOUND', message: 'error.tripNotFound' })
    expect(queryClient.getQueryState(TRIP_QUERY_KEY.TRIP.LIST)).toMatchObject({ data: undefined, error: { status: 503 } })
})

test('초대를 받고, 받지 못해도 화면을 막지 않는다', async () => {
    const calls = stubHub(() => createDataResponse({ accepted: 1 }))
    await trips.acceptInvites()
    expect(calls).toMatchObject([{ method: 'POST', path: '/api/trip/me/invites/accept' }])

    const logError = spyOn(console, 'error').mockImplementation(() => undefined)
    stubHub(() => createErrorResponse(503, 'SERVICE_UNAVAILABLE', 'error.internal'))
    await trips.acceptInvites()
    expect(logError).toHaveBeenCalledTimes(1)
})

test('이메일을 확인하기를 기다리는 초대가 있는지 묻는다', async () => {
    const calls = stubHub(() => createDataResponse({ isWaiting: true }))

    expect(await trips.hasWaitingInvite()).toBe(true)
    expect(calls[0]?.path).toBe('/api/trip/me/invites/waiting')
})
