import { expect, test } from 'bun:test'
import { withoutDom } from '@tests/support/without-dom'

await withoutDom()

const { getAuthCapabilities } = await import('@entities/trip/auth/auth-capabilities')

const EMPTY_ENV = {
    GITHUB_CLIENT_ID: undefined,
    GITHUB_CLIENT_SECRET: undefined,
    NAVER_CLIENT_ID: undefined,
    NAVER_CLIENT_SECRET: undefined,
    EMAIL_WORKER_URL: undefined,
    EMAIL_WORKER_TOKEN: undefined,
    EMAIL_FROM: undefined,
}
const SOCIAL_ENV = { GITHUB_CLIENT_ID: 'id', GITHUB_CLIENT_SECRET: 'secret', NAVER_CLIENT_ID: 'id', NAVER_CLIENT_SECRET: 'secret' }
const EMAIL_ENV = { EMAIL_WORKER_URL: 'https://mail.example.com', EMAIL_WORKER_TOKEN: 'token', EMAIL_FROM: 'noreply@example.com' }

test('설정이 없으면 모두 끄고, 아이디와 비밀 값이 모두 있는 제공자만 켠다', () => {
    expect(getAuthCapabilities(EMPTY_ENV)).toEqual({ socialProviders: [], emailVerification: false })
    expect(getAuthCapabilities({ ...EMPTY_ENV, ...SOCIAL_ENV }).socialProviders).toEqual(['github', 'naver'])
    expect(getAuthCapabilities({ ...EMPTY_ENV, ...SOCIAL_ENV, GITHUB_CLIENT_SECRET: undefined }).socialProviders).toEqual(['naver'])
})

test.each(Object.keys(EMAIL_ENV))('메일 설정 가운데 %s 이 없으면 메일 확인을 끈다', (name) => {
    expect(getAuthCapabilities({ ...EMPTY_ENV, ...EMAIL_ENV }).emailVerification).toBe(true)
    expect(getAuthCapabilities({ ...EMPTY_ENV, ...EMAIL_ENV, [name]: undefined }).emailVerification).toBe(false)
})
