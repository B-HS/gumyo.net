import { expect, test } from 'bun:test'
import { isCronAuthorized } from '@shared/server/cron-auth'
import { withoutDom } from '@tests/support/without-dom'

await withoutDom()

const SECRET = 'cron-secret-for-tests-0123456789abcdef'

const createRequest = (authorization?: string) =>
    new Request('https://trip.test/api/cron', { headers: authorization === undefined ? {} : { authorization } })

test('비밀 값이 정확히 같을 때만 통과한다', () => {
    expect(isCronAuthorized(createRequest(`Bearer ${SECRET}`), SECRET)).toBe(true)
})

test.each([
    ['머리글이 없음', undefined],
    ['비밀 값만 있음', SECRET],
    ['방식의 대소문자가 다름', `bearer ${SECRET}`],
    ['길이가 같고 값이 다름', `Bearer ${SECRET.slice(0, -1)}x`],
    ['앞부분만 같음', `Bearer ${SECRET.slice(0, -1)}`],
    ['뒤에 글자가 더 있음', `Bearer ${SECRET}0`],
    ['바이트 길이가 다른 글자', `Bearer ${'é'.repeat(SECRET.length)}`],
])('%s: 거절한다', (_name, authorization) => {
    expect(isCronAuthorized(createRequest(authorization), SECRET)).toBe(false)
})

test.each([undefined, ''])('비밀 값이 %p 이면 모두 거절한다', (secret) => {
    expect(isCronAuthorized(createRequest('Bearer '), secret)).toBe(false)
    expect(isCronAuthorized(createRequest('Bearer undefined'), secret)).toBe(false)
    expect(isCronAuthorized(createRequest(), secret)).toBe(false)
})
