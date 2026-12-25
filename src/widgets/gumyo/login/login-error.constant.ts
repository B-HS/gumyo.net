import { getSocialAuthErrorKey } from '@entities/auth/auth-error'

const EXPIRED_REQUEST = '로그인 요청이 만료됐습니다. 다시 시도하세요.'

const MESSAGE_BY_HUB_CODE = new Map([
    ['BANNED_USER', '이용이 정지된 계정입니다.'],
    ['state_not_found', EXPIRED_REQUEST],
    ['state_mismatch', EXPIRED_REQUEST],
    ['no_code', EXPIRED_REQUEST],
    ['invalid_code', EXPIRED_REQUEST],
])

const MESSAGE_BY_SOCIAL_KEY = {
    'auth.errors.SOCIAL_ACCOUNT_NOT_LINKED': '이미 다른 방법으로 가입한 이메일입니다. 처음 쓴 방법으로 로그인하세요.',
    'auth.errors.SOCIAL_CANCELLED': '로그인을 취소했습니다.',
    'auth.errors.SOCIAL_EMAIL_MISSING': '이메일을 확인할 수 없는 계정입니다.',
    'auth.errors.SOCIAL_ERROR': '잠시 뒤 다시 시도하세요.',
} as const satisfies Record<ReturnType<typeof getSocialAuthErrorKey>, string>

/** Turns the `error` code that the hub adds to the address into a sentence. The code itself is never shown. */
export const getLoginErrorMessage = (code: string) => MESSAGE_BY_HUB_CODE.get(code) ?? MESSAGE_BY_SOCIAL_KEY[getSocialAuthErrorKey(code)]
