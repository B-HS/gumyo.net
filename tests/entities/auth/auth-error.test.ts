import { describe, expect, test } from 'bun:test'
import { AUTH_ERROR_KEYS, getAuthErrorKey, getSocialAuthErrorKey } from '@entities/auth/auth-error'

const getKey = (status: number, code?: string) => getAuthErrorKey({ kind: 'response', status, code })

describe('가입과 로그인 오류 안내', () => {
    test('허용 출처 실패를 계정 확인 오류와 구분한다', () => {
        expect(getKey(403, 'INVALID_ORIGIN')).toBe('auth.errors.INVALID_ORIGIN')
        expect(getKey(403, 'MISSING_OR_NULL_ORIGIN')).toBe('auth.errors.INVALID_ORIGIN')
    })

    test('돌아올 절대 주소를 서버가 거절한 것도 출처 문제로 안내한다', () => {
        expect(getKey(403, 'INVALID_CALLBACK_URL')).toBe('auth.errors.INVALID_ORIGIN')
        expect(getKey(403, 'INVALID_ERROR_CALLBACK_URL')).toBe('auth.errors.INVALID_ORIGIN')
    })

    test('중복 이메일, 입력, 로그인 실패를 구분한다', () => {
        expect(getKey(422, 'USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL')).toBe('auth.errors.USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL')
        expect(getKey(400, 'PASSWORD_TOO_SHORT')).toBe('auth.errors.PASSWORD_TOO_SHORT')
        expect(getKey(401, 'INVALID_EMAIL_OR_PASSWORD')).toBe('auth.errors.INVALID_EMAIL_OR_PASSWORD')
        expect(getKey(401, 'INVALID_USERNAME_OR_PASSWORD')).toBe('auth.errors.INVALID_USERNAME_OR_PASSWORD')
    })

    test.each([
        'USER_ALREADY_EXISTS',
        'USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL',
        'USER_NOT_FOUND',
        'INVALID_EMAIL',
        'INVALID_EMAIL_OR_PASSWORD',
        'INVALID_USERNAME_OR_PASSWORD',
        'INVALID_PASSWORD',
        'INVALID_USER',
        'PASSWORD_TOO_SHORT',
        'PASSWORD_TOO_LONG',
        'USERNAME_IS_ALREADY_TAKEN',
        'USERNAME_TOO_SHORT',
        'USERNAME_TOO_LONG',
        'INVALID_USERNAME',
        'INVALID_DISPLAY_USERNAME',
        'USERNAME_IS_IMMUTABLE',
        'CREDENTIAL_ACCOUNT_NOT_FOUND',
        'EMAIL_NOT_VERIFIED',
        'VERIFICATION_EMAIL_NOT_ENABLED',
        'CONSENT_VERSION_MISMATCH',
        'CONSENT_SAVE_FAILED',
        'SESSION_EXPIRED',
        'FAILED_TO_CREATE_USER',
        'FAILED_TO_CREATE_SESSION',
        'VALIDATION_ERROR',
        'MISSING_FIELD',
    ] as const)('%s 는 같은 이름의 문구다', (code) => {
        expect(getKey(400, code)).toBe(`auth.errors.${code}`)
    })

    test('오류 코드가 없어도 제한과 서버 오류를 안내한다', () => {
        expect(getKey(429)).toBe('auth.errors.RATE_LIMITED')
        expect(getKey(500)).toBe('auth.errors.SERVICE_UNAVAILABLE')
        expect(getKey(503)).toBe('auth.errors.SERVICE_UNAVAILABLE')
        expect(getKey(499)).toBe('auth.errors.fallback')
        expect(getKey(400)).toBe('auth.errors.fallback')
    })

    test('네트워크 실패는 서버의 거절과 다른 문구다', () => {
        expect(getAuthErrorKey({ kind: 'network' })).toBe('auth.errors.NETWORK_ERROR')
    })

    test('429, 아는 코드, 500 이상 순서로 확인한다', () => {
        expect(getKey(429, 'INVALID_EMAIL_OR_PASSWORD')).toBe('auth.errors.RATE_LIMITED')
        expect(getKey(500, 'CONSENT_SAVE_FAILED')).toBe('auth.errors.CONSENT_SAVE_FAILED')
        expect(getKey(500, 'UNEXPECTED_ERROR')).toBe('auth.errors.fallback')
        expect(getKey(503, 'SERVICE_UNAVAILABLE')).toBe('auth.errors.SERVICE_UNAVAILABLE')
    })

    test.each(['UNEXPECTED_ERROR', 'PROVIDER_NOT_FOUND', 'constructor', ''])('문구가 없는 코드 %p 는 일반 오류다', (code) => {
        expect(getKey(400, code)).toBe('auth.errors.fallback')
    })
})

describe('외부 로그인 오류 안내', () => {
    test.each([
        ['account_not_linked', 'auth.errors.SOCIAL_ACCOUNT_NOT_LINKED'],
        ['unable_to_link_account', 'auth.errors.SOCIAL_ACCOUNT_NOT_LINKED'],
        ['account_already_linked_to_different_user', 'auth.errors.SOCIAL_ACCOUNT_NOT_LINKED'],
        ['email_does_not_match', 'auth.errors.SOCIAL_ACCOUNT_NOT_LINKED'],
        ['access_denied', 'auth.errors.SOCIAL_CANCELLED'],
        ['email_not_found', 'auth.errors.SOCIAL_EMAIL_MISSING'],
        ['email_not_verified', 'auth.errors.SOCIAL_EMAIL_MISSING'],
    ] as const)('%s 는 %s 다', (code, key) => {
        expect(getSocialAuthErrorKey(code)).toBe(key)
    })

    test.each(['state_mismatch', 'toString', ''])('알 수 없는 코드 %p 는 일반 오류로 안내한다', (code) => {
        expect(getSocialAuthErrorKey(code)).toBe('auth.errors.SOCIAL_ERROR')
    })
})

test('문구 파일을 확인할 키 목록에 두 함수가 돌려주는 키가 겹치지 않고 모두 있다', () => {
    const returnedKeys = [
        getAuthErrorKey({ kind: 'network' }),
        getKey(429),
        getKey(500),
        getKey(400),
        getKey(403, 'INVALID_ORIGIN'),
        getKey(500, 'CONSENT_SAVE_FAILED'),
        getSocialAuthErrorKey('account_not_linked'),
        getSocialAuthErrorKey('access_denied'),
        getSocialAuthErrorKey('email_not_found'),
        getSocialAuthErrorKey(''),
    ]

    expect(returnedKeys.filter((key) => !AUTH_ERROR_KEYS.includes(key))).toEqual([])
    expect(new Set(AUTH_ERROR_KEYS).size).toBe(AUTH_ERROR_KEYS.length)
    expect(AUTH_ERROR_KEYS.filter((key) => !key.startsWith('auth.errors.'))).toEqual([])
})
