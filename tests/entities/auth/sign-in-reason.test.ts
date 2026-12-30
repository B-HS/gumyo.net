import { describe, expect, test } from 'bun:test'
import { getSignInReasonMessage } from '@entities/auth/sign-in-reason'
import { type Locale, LOCALES } from '@shared/i18n/locale'

const readMessage = (error: string | string[] | null | undefined, locale: Locale = 'ko'): string | null => getSignInReasonMessage(error, locale)

const BANNED = '이용이 정지된 계정입니다.'
const COOKIES_BLOCKED = '브라우저가 쿠키를 막았거나 로그인하는 데 너무 오래 걸렸습니다. 쿠키를 허용한 뒤 다시 시도해 주세요.'
const NOT_LINKED = '다른 방법으로 이미 쓰고 있는 이메일입니다. 처음에 쓴 방법으로 로그인해 주세요.'
const EMAIL_MISSING = '인증된 이메일을 확인하지 못했습니다. 이메일 제공에 동의했는지 확인해 주세요.'
const FAILED = '로그인을 끝내지 못했습니다. 잠시 뒤 다시 시도해 주세요.'

describe('로그인하지 못하고 돌아온 이유', () => {
    test.each([
        ['BANNED_USER', BANNED],
        ['cookies_blocked', COOKIES_BLOCKED],
        ['state_mismatch', COOKIES_BLOCKED],
        ['state_not_found', COOKIES_BLOCKED],
        ['no_code', COOKIES_BLOCKED],
        ['invalid_code', COOKIES_BLOCKED],
        ['access_denied', '로그인을 취소했습니다.'],
        ['account_not_linked', NOT_LINKED],
        ['unable_to_link_account', NOT_LINKED],
        ['account_already_linked_to_different_user', NOT_LINKED],
        ['email_does_not_match', NOT_LINKED],
        ['email_not_found', EMAIL_MISSING],
        ['email_not_verified', EMAIL_MISSING],
        ['too_many_requests', '로그인을 너무 자주 시도했습니다. 잠시 뒤 다시 시도해 주세요.'],
        ['internal_error', '지금은 로그인할 수 없습니다. 잠시 뒤 다시 시도해 주세요.'],
    ])('%s', (code, message) => {
        expect(readMessage(code)).toBe(message)
    })

    test.each(['toString', '여기로 전화하세요', ' '])('모르는 값 %p 는 그대로 보이지 않는다', (code) => {
        expect(readMessage(code)).toBe(FAILED)
    })

    test('값이 여럿이면 첫 값을 보고, 없으면 이유도 없다', () => {
        expect(readMessage(['BANNED_USER', 'access_denied'])).toBe(BANNED)
        for (const error of [undefined, null, '', []]) expect(readMessage(error)).toBeNull()
    })

    test('언어마다 문장이 다르다', () => {
        expect(new Set(LOCALES.map((locale) => getSignInReasonMessage('BANNED_USER', locale))).size).toBe(LOCALES.length)
    })
})
