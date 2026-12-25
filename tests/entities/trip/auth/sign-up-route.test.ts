import { afterEach, beforeEach, expect, mock, setSystemTime, spyOn, test } from 'bun:test'
import { inspect } from 'node:util'
import { APIError } from 'better-auth/api'
import { DrizzleQueryError } from 'drizzle-orm'
import { withoutDom } from '@tests/support/without-dom'

await withoutDom()

const ORIGIN = 'https://trip.test'
const EMAIL = 'visitor@example.com'
const PASSWORD_HASH = 'PASSWORD-HASH'
const COOKIES = ['trip.session_token=a; Path=/; Expires=Fri, 25 Dec 2026 00:00:00 GMT', 'trip.session_data=b; Path=/']

const signUpEmail = mock<(input: { body: object }) => Promise<Response>>()
const saveConsent = mock(async () => {})
void mock.module('@shared/trip/server/env', () => ({ getEnv: () => ({ BETTER_AUTH_URL: ORIGIN }) }))
void mock.module('@entities/trip/auth/auth.server', () => ({ getAuth: () => ({ api: { signUpEmail } }) }))
void mock.module('@shared/trip/server/db/client', () => ({
    getDb: () => ({
        select: () => ({ from: () => ({ where: () => ({ limit: async () => [{ id: 'user-1' }] }) }) }),
        insert: () => ({ values: () => ({ onDuplicateKeyUpdate: saveConsent }) }),
    }),
}))

const { POST } = await import('@app/sites/trip/api/auth/sign-up/route')
const { PRIVACY_VERSION, TERMS_VERSION } = await import('@shared/trip/constants/legal')

const INPUT = {
    email: EMAIL,
    password: 'password1',
    username: 'visitor',
    displayUsername: 'visitor',
    termsVersion: TERMS_VERSION,
    privacyVersion: PRIVACY_VERSION,
}

const consoleError = spyOn(console, 'error').mockImplementation(() => {})
const readLog = () => inspect(consoleError.mock.calls, { depth: null })

let visitorNumber = 0

const createVisitorHeaders = () => {
    visitorNumber += 1
    return { 'origin': ORIGIN, 'x-forwarded-for': `203.0.113.${visitorNumber}` }
}

const signUp = (body: BodyInit, headers: HeadersInit = createVisitorHeaders()) =>
    POST(new Request(`${ORIGIN}/api/auth/sign-up`, { method: 'POST', headers, body }))

const createQueryError = () => new DrizzleQueryError('insert into trip_account', [EMAIL, PASSWORD_HASH], new Error('connection lost'))

afterEach(() => {
    setSystemTime()
})

beforeEach(() => {
    consoleError.mockClear()
    signUpEmail.mockClear()
    signUpEmail.mockImplementation(async () => {
        const response = Response.json({ token: 'a', user: { id: 'user-1', role: null } })
        COOKIES.forEach((cookie) => response.headers.append('set-cookie', cookie))
        return response
    })
})

test('가입하면 쿠키를 하나씩 모두 보내고, 만들지 않은 계정과 구별되지 않게 답한다', async () => {
    const response = await signUp(JSON.stringify(INPUT))

    expect(response.headers.getSetCookie()).toEqual(COOKIES)
    expect(response.headers.get('cache-control')).toBe('private, no-store')
    expect(await response.json()).toEqual({ token: 'a', user: { id: 'user-1', role: 'user' }, verificationRequired: false })
    expect(signUpEmail.mock.calls[0]?.[0].body).not.toHaveProperty('termsVersion')
})

test.each([
    ['다른 출처', JSON.stringify(INPUT), { origin: 'https://other.test' }, 403, 'ORIGIN_NOT_ALLOWED'],
    ['출처 없음', JSON.stringify(INPUT), {}, 403, 'ORIGIN_NOT_ALLOWED'],
    ['큰 본문', JSON.stringify({ ...INPUT, password: 'a'.repeat(20_000) }), { origin: ORIGIN }, 413, 'PAYLOAD_TOO_LARGE'],
    ['JSON 이 아닌 본문', '{', { origin: ORIGIN }, 400, 'VALIDATION_ERROR'],
    ['빠진 칸', '{}', { origin: ORIGIN }, 400, 'VALIDATION_ERROR'],
    ['지난 약관', JSON.stringify({ ...INPUT, termsVersion: '2026-01-01' }), { origin: ORIGIN }, 400, 'CONSENT_VERSION_MISMATCH'],
])('%s 은 계정을 만들지 않고 거절한다', async (_name, body, headers, status, code) => {
    const response = await signUp(body, headers)

    expect([response.status, await response.json()]).toMatchObject([status, { code }])
    expect(signUpEmail).not.toHaveBeenCalled()
})

test('한 주소에서 10초에 세 번을 넘으면 계정을 만들지 않고 429 로 답한다', async () => {
    setSystemTime(new Date('2026-12-25T00:00:00Z'))
    const headers = createVisitorHeaders()
    const body = JSON.stringify(INPUT)
    for (let count = 0; count < 3; count += 1) expect((await signUp(body, headers)).status).toBe(200)

    const limited = await signUp(body, headers)
    expect([limited.status, limited.headers.get('retry-after'), await limited.json()]).toEqual([429, '10', { code: 'RATE_LIMITED' }])
    expect(signUpEmail).toHaveBeenCalledTimes(3)
    expect((await signUp(body)).status).toBe(200)

    setSystemTime(new Date('2026-12-25T00:00:10Z'))
    expect((await signUp(body, headers)).status).toBe(200)
})

test('메일에 들어가는 이름은 보낸 값 대신 사용자명을 쓴다', async () => {
    await signUp(JSON.stringify({ ...INPUT, name: '보낸 글' }))

    expect(signUpEmail.mock.calls[0]?.[0].body).toMatchObject({ name: INPUT.username, username: INPUT.username })
})

test('이미 쓰는 사용자명이면 better-auth 의 상태와 코드로 답한다', async () => {
    signUpEmail.mockRejectedValue(new APIError('BAD_REQUEST', { code: 'USERNAME_IS_ALREADY_TAKEN', message: 'taken' }))
    const response = await signUp(JSON.stringify(INPUT))

    expect([response.status, await response.json()]).toMatchObject([400, { code: 'USERNAME_IS_ALREADY_TAKEN' }])
    expect(consoleError).not.toHaveBeenCalled()
})

test('가입의 쿼리가 실패하면 503 이고 이메일과 해시를 기록하지 않는다', async () => {
    signUpEmail.mockRejectedValue(createQueryError())
    const response = await signUp(JSON.stringify(INPUT))

    expect([response.status, await response.json()]).toEqual([503, { code: 'SERVICE_UNAVAILABLE' }])
    expect(readLog()).toContain('insert into trip_account')
    expect(readLog()).not.toMatch(/visitor@|PASSWORD-HASH/)
})

test('동의를 저장하지 못하면 500 이고 줄인 오류만 기록한다', async () => {
    saveConsent.mockRejectedValueOnce(createQueryError())
    const response = await signUp(JSON.stringify(INPUT))

    expect([response.status, await response.json()]).toEqual([500, { code: 'CONSENT_SAVE_FAILED' }])
    expect(readLog()).toContain('insert into trip_account')
    expect(readLog()).not.toMatch(/visitor@|PASSWORD-HASH/)
})
