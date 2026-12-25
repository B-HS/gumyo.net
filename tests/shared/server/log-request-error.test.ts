import { afterAll, afterEach, expect, spyOn, test } from 'bun:test'
import { logRequestError } from '@shared/server/log-request-error'

const consoleError = spyOn(console, 'error').mockImplementation(() => {})
const REQUEST = {
    path: '/ko/trips/1?token=hidden-token',
    method: 'POST',
    headers: { host: 'trip.localhost:3000', cookie: 'session=hidden-cookie' },
}
const CONTEXT = {
    routerKind: 'App Router',
    routePath: '/sites/trip/[locale]/trips/[tripId]',
    routeType: 'render',
    revalidateReason: undefined,
} as const

const readLog = () => String(consoleError.mock.lastCall?.[0])

afterEach(() => consoleError.mockClear())
afterAll(() => consoleError.mockRestore())

test('사이트와 주소를 알 수 있는 JSON 한 줄을 남긴다', () => {
    logRequestError(Object.assign(new Error('fetch failed'), { digest: '3227098399' }), REQUEST, CONTEXT)

    expect(consoleError).toHaveBeenCalledTimes(1)
    expect(readLog()).not.toContain('\n')
    expect(JSON.parse(readLog())).toEqual({
        time: expect.stringMatching(/^\d{4}-\d{2}-\d{2}T.+Z$/),
        host: 'trip.localhost:3000',
        method: 'POST',
        path: '/ko/trips/1',
        route: '/sites/trip/[locale]/trips/[tripId]',
        digest: '3227098399',
    })
})

test('쿼리와 쿠키를 남기지 않는다', () => {
    logRequestError(new Error('failed'), REQUEST, CONTEXT)

    expect(readLog()).not.toContain('hidden')
})

test.each([['문자열'], [null], [undefined]])('Error 가 아닌 %p 도 남긴다', (error) => {
    logRequestError(error, REQUEST, CONTEXT)

    expect(JSON.parse(readLog())).not.toHaveProperty('digest')
})
