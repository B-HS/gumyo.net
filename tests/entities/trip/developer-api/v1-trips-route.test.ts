import { beforeEach, describe, expect, mock, test } from 'bun:test'
import { hashApiToken, type AuthenticatedDeveloperToken } from '@entities/trip/developer-api/token'
import type { MemberRole } from '@shared/trip/constants/trip'
import { developerApiIdempotency } from '@shared/trip/server/db/schema/developer-api'
import { withoutDom } from '@tests/support/without-dom'

await withoutDom()

type TripRow = { ownerId: string; revision: number; shareSlug: string | null; members: { role: MemberRole }[] }

const TOKEN = 'trip_pat_route-test'
const TOKEN_ROW: AuthenticatedDeveloperToken['token'] = {
    id: 'token-1',
    userId: 'user-1',
    tokenHash: hashApiToken(TOKEN),
    tokenPrefix: 'trip_pat_',
    tokenLast4: 'test',
    label: 'CI',
    scopes: ['trips:read', 'trips:write'],
    expiresAt: null,
    lastUsedAt: null,
    revokedAt: null,
    createdAt: new Date(0),
}
const OWNED_TRIP: TripRow = { ownerId: 'user-1', revision: 3, shareSlug: 'kyoto', members: [{ role: 'owner' }] }
const TRIP_INPUT = {
    title: 'Kyoto',
    destination: 'Kyoto',
    startDate: '2026-12-25',
    endDate: '2026-12-27',
    destinations: [{ countryCode: 'JP', city: 'Kyoto' }],
}

const store: { trip: TripRow | undefined; claim: Record<string, unknown> | null; events: string[] } = { trip: OWNED_TRIP, claim: null, events: [] }

const createRows = (table: unknown) => {
    const rows = table === developerApiIdempotency ? [store.claim] : [{ revision: store.trip?.revision }]
    return Object.assign(Promise.resolve(rows), { for: async () => rows })
}

const tx = {
    query: { trip: { findFirst: async () => store.trip } },
    insert: () => ({
        values: (values: Record<string, unknown>) => ({
            onDuplicateKeyUpdate: async () => {
                store.claim ??= values
            },
        }),
    }),
    select: () => ({ from: (table: unknown) => ({ where: () => ({ limit: () => createRows(table) }) }) }),
    update: () => ({
        set: (values: Record<string, unknown>) => ({
            where: async () => {
                store.claim = { ...store.claim, ...values }
            },
        }),
    }),
}

const transaction = async <Result>(run: (transaction: typeof tx) => Promise<Result>) => {
    const claim = store.claim
    try {
        const result = await run(tx)
        store.events.push('commit')
        return result
    } catch (error) {
        store.claim = claim
        throw error
    }
}

const readOutsideTransaction = mock(async () => null)
const createTrip = mock<(...input: unknown[]) => Promise<{ id: string }>>(async () => ({ id: 'basic' }))
const createTripFromTemplate = mock(async () => ({ id: 'template' }))
const findTripSummaries = mock<(...input: unknown[]) => Promise<never[]>>(async () => [])
const deleteTrip = mock(async () => {
    store.trip = undefined
    return ['uploads/a.png']
})
const replaceTrip = mock(async (_tx: unknown, id: string) => {
    store.trip = { ...OWNED_TRIP, revision: OWNED_TRIP.revision + 1 }
    return { id, removedUploadKeys: ['uploads/a.png'] }
})

void mock.module('@shared/trip/server/db/client', () => ({
    getDb: () => ({
        transaction,
        query: {
            developerApiToken: { findFirst: async () => ({ ...TOKEN_ROW, user: { banned: false } }) },
            trip: { findFirst: readOutsideTransaction },
        },
        update: () => ({ set: () => ({ where: async () => undefined }) }),
    }),
}))
void mock.module('@entities/trip/developer-api/rate-limit', () => ({
    checkDeveloperApiRateLimit: async () => ({ limit: 20, remaining: 19, reset: 1_800_000_000 }),
}))
void mock.module('@entities/trip/trip/trip.repository', () => ({
    countOwnedTripsForUser: async () => 0,
    createTripInTransaction: createTrip,
    deleteTripIfRevisionUnchangedInTransaction: deleteTrip,
    findTripDetail: readOutsideTransaction,
    findTripSummariesForUser: findTripSummaries,
}))
void mock.module('@entities/trip/trip/trip-template.repository', () => ({
    createTripFromTemplateInTransaction: createTripFromTemplate,
    replaceTripFromTemplateIfRevisionUnchangedInTransaction: replaceTrip,
}))
void mock.module('@entities/trip/trip/expire-trip.server', () => ({ expireShare: (slug: string | null) => store.events.push(`expire ${slug}`) }))
void mock.module('@entities/trip/upload/upload-purge.repository', () => ({
    purgeTripUploadObjects: async (keys: string[]) => store.events.push(`purge ${keys.join()}`),
}))

const { etagForRevision } = await import('@entities/trip/developer-api/handler')
const { GET, POST } = await import('@app/sites/trip/api/v1/trips/route')
const { DELETE, PUT } = await import('@app/sites/trip/api/v1/trips/[tripId]/route')

const API_URL = 'https://trip.test/api/v1/trips'
const ETAG = etagForRevision(OWNED_TRIP.revision)

const createRequest = (method: string, { path = '', body, headers }: { path?: string; body?: object; headers?: Record<string, string> } = {}) =>
    new Request(`${API_URL}${path}`, {
        method,
        headers: { 'authorization': `Bearer ${TOKEN}`, 'idempotency-key': 'key', ...headers },
        body: body && JSON.stringify(body),
    })

const context = { params: Promise.resolve({ tripId: 'trip-1' }) }
const remove = (headers: Record<string, string> = {}) =>
    DELETE(createRequest('DELETE', { path: '/trip-1', headers: { 'x-trip-confirm': 'delete', 'if-match': ETAG, ...headers } }), context)
const replace = (body: object = TRIP_INPUT, headers: Record<string, string> = {}) =>
    PUT(createRequest('PUT', { path: '/trip-1', body, headers: { 'x-trip-confirm': 'replace', 'if-match': ETAG, ...headers } }), context)

beforeEach(() => {
    Object.assign(store, { trip: OWNED_TRIP, claim: null, events: [] })
    for (const item of [readOutsideTransaction, createTrip, createTripFromTemplate, deleteTrip, replaceTrip, findTripSummaries]) item.mockClear()
})

describe('여행 목록과 만들기', () => {
    test('여행이 없어도 쪽 수는 1이고 범위를 넘은 쪽은 마지막 쪽이다', async () => {
        const response = await GET(createRequest('GET', { path: '?page=9&page_size=10' }))

        expect(await response.json()).toEqual({ success: true, data: { items: [], page: 1, pageSize: 10, total: 0, pageCount: 1, offset: 0 } })
        expect(findTripSummaries).toHaveBeenCalledWith('user-1', true, { page: 1, pageSize: 10 })
        expect(response.headers.get('X-RateLimit-Remaining')).toBe('19')
    })

    test('일정이 있으면 양식으로, 없으면 기본 정보로 만든다', async () => {
        const basic = await POST(createRequest('POST', { body: TRIP_INPUT }))
        store.claim = null
        const template = await POST(createRequest('POST', { body: { ...TRIP_INPUT, days: [] } }))

        expect([basic.status, await basic.json()]).toEqual([201, { success: true, data: { id: 'basic' } }])
        expect(createTrip.mock.calls[0]?.[4]).toBe('en')
        expect([template.status, await template.json()]).toEqual([201, { success: true, data: { id: 'template' } }])
    })

    test('같은 키로 다시 보내면 만들지 않고 처음 응답을 준다', async () => {
        await POST(createRequest('POST', { body: TRIP_INPUT }))
        const replay = await POST(createRequest('POST', { body: TRIP_INPUT }))

        expect([replay.status, await replay.json()]).toEqual([201, { success: true, data: { id: 'basic' } }])
        expect(createTrip).toHaveBeenCalledTimes(1)
    })

    test('양식에 목적지가 없으면 거절한다', async () => {
        const response = await POST(createRequest('POST', { body: { ...TRIP_INPUT, destinations: [], days: [] } }))

        expect([response.status, await response.json()]).toMatchObject([400, { error: { message: 'error.invalidInput' } }])
        expect(createTripFromTemplate).not.toHaveBeenCalled()
    })
})

describe('여행 교체와 삭제', () => {
    test('교체하면 새 ETag 를 주고, 저장이 끝난 뒤 공유 화면과 파일을 비운다', async () => {
        const response = await replace()

        expect([response.status, response.headers.get('ETag'), await response.json()]).toEqual([
            200,
            etagForRevision(OWNED_TRIP.revision + 1),
            { success: true, data: { id: 'trip-1' } },
        ])
        expect(store.events).toEqual(['commit', 'expire kyoto', 'purge uploads/a.png'])
    })

    test('삭제한 뒤 같은 키로 다시 보내면 처음 응답을 주고 뒤처리를 되풀이하지 않는다', async () => {
        const responses = [await remove(), await remove()]

        for (const response of responses) {
            expect([response.status, await response.json()]).toEqual([200, { success: true, data: { id: 'trip-1', deleted: true } }])
        }
        expect(deleteTrip).toHaveBeenCalledTimes(1)
        expect(store.events).toEqual(['commit', 'expire kyoto', 'purge uploads/a.png', 'commit'])
    })

    test('트랜잭션 안에서 다른 연결로 조회하지 않는다', async () => {
        await replace()
        store.claim = null
        store.trip = OWNED_TRIP
        await remove()

        expect(readOutsideTransaction).not.toHaveBeenCalled()
    })

    test.each<[string, TripRow | undefined, Record<string, string>, number, string]>([
        ['없는 여행', undefined, {}, 404, 'error.tripNotFound'],
        ['남의 여행', { ...OWNED_TRIP, ownerId: 'user-2', members: [] }, {}, 404, 'error.tripNotFound'],
        ['편집자인 여행', { ...OWNED_TRIP, ownerId: 'user-2', members: [{ role: 'editor' }] }, {}, 403, 'error.forbidden'],
        ['확인 머리글이 다른 요청', OWNED_TRIP, { 'x-trip-confirm': 'yes' }, 400, 'error.confirmationRequired'],
        ['If-Match 가 없는 요청', OWNED_TRIP, { 'if-match': '' }, 428, 'error.ifMatchRequired'],
        ['지난 ETag', OWNED_TRIP, { 'if-match': etagForRevision(1) }, 412, 'error.staleResource'],
    ])('%s 은 바꾸지 않고 거절한다', async (_name, trip, headers, status, message) => {
        store.trip = trip
        for (const response of [await replace(TRIP_INPUT, headers), await remove(headers)]) {
            expect([response.status, await response.json()]).toMatchObject([status, { error: { message } }])
        }
        expect(replaceTrip).not.toHaveBeenCalled()
        expect(deleteTrip).not.toHaveBeenCalled()
        expect(store.events).toEqual([])
    })
})
