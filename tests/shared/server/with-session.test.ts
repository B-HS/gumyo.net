import { describe, expect, mock, test } from 'bun:test'
import { ApiError } from '@shared/api/api-error'
import { createWithSession } from '@shared/server/with-session'
import { withoutDom } from '@tests/support/without-dom'

await withoutDom()

const REQUEST = new Request('https://trip.test/api/trips')
const SESSION = { user: { id: 'user-1' } }

const createUnauthorizedResponse = () => Response.json({ code: 'AUTH_REQUIRED' }, { status: 401 })

describe('세션이 있는 요청', () => {
    test('요청, 경로 값, 세션을 처리 함수에 넘긴다', async () => {
        const withSession = createWithSession({ getSession: async () => SESSION, onUnauthorized: createUnauthorizedResponse })
        const handler = withSession(async (request, { params }: { params: Promise<{ tripId: string }> }, { user }) =>
            Response.json({ url: request.url, tripId: (await params).tripId, userId: user.id }),
        )
        const response = await handler(REQUEST, { params: Promise.resolve({ tripId: 'trip-1' }) })

        expect(await response.json()).toEqual({ url: REQUEST.url, tripId: 'trip-1', userId: 'user-1' })
    })
})

describe('세션이 없는 요청', () => {
    test('사이트가 정한 응답을 보내고 처리 함수를 부르지 않는다', async () => {
        const handler = mock(async () => new Response())
        const response = await createWithSession({ getSession: async () => null, onUnauthorized: createUnauthorizedResponse })(handler)(REQUEST, {})

        expect([response.status, await response.json()]).toEqual([401, { code: 'AUTH_REQUIRED' }])
        expect(handler).not.toHaveBeenCalled()
    })

    test('응답 대신 오류를 던질 수 있다', async () => {
        const withSession = createWithSession({
            getSession: async () => null,
            onUnauthorized: () => {
                throw new ApiError('UNAUTHORIZED')
            },
        })

        await expect(withSession(async () => new Response())(REQUEST, {})).rejects.toMatchObject({ code: 'UNAUTHORIZED', status: 401 })
    })

    test('세션을 읽지 못한 것은 비로그인으로 바꾸지 않는다', async () => {
        const failure = new TypeError('database is down')
        const onUnauthorized = mock(createUnauthorizedResponse)
        const withSession = createWithSession({ getSession: () => Promise.reject(failure), onUnauthorized })

        await expect(withSession(async () => new Response())(REQUEST, {})).rejects.toBe(failure)
        expect(onUnauthorized).not.toHaveBeenCalled()
    })
})
