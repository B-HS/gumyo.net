import type { Locale } from '@shared/i18n/locale'
import { readFirstParam } from '@shared/lib/search-params'

type SignInReason = ReturnType<typeof getSignInReason>

const REASON_BY_CODE = new Map(
    Object.entries({
        BANNED_USER: 'BANNED',
        cookies_blocked: 'COOKIES_BLOCKED',
        state_mismatch: 'COOKIES_BLOCKED',
        state_not_found: 'COOKIES_BLOCKED',
        no_code: 'COOKIES_BLOCKED',
        invalid_code: 'COOKIES_BLOCKED',
        access_denied: 'CANCELLED',
        account_not_linked: 'ACCOUNT_NOT_LINKED',
        unable_to_link_account: 'ACCOUNT_NOT_LINKED',
        account_already_linked_to_different_user: 'ACCOUNT_NOT_LINKED',
        email_does_not_match: 'ACCOUNT_NOT_LINKED',
        email_not_found: 'EMAIL_MISSING',
        email_not_verified: 'EMAIL_MISSING',
        too_many_requests: 'RATE_LIMITED',
        internal_error: 'UNAVAILABLE',
    } as const),
)

const getSignInReason = (code: string) => REASON_BY_CODE.get(code) ?? 'FAILED'

const MESSAGE = {
    ko: {
        BANNED: '이용이 정지된 계정입니다.',
        COOKIES_BLOCKED: '브라우저가 쿠키를 막았거나 로그인하는 데 너무 오래 걸렸습니다. 쿠키를 허용한 뒤 다시 시도해 주세요.',
        CANCELLED: '로그인을 취소했습니다.',
        ACCOUNT_NOT_LINKED: '다른 방법으로 이미 쓰고 있는 이메일입니다. 처음에 쓴 방법으로 로그인해 주세요.',
        EMAIL_MISSING: '인증된 이메일을 확인하지 못했습니다. 이메일 제공에 동의했는지 확인해 주세요.',
        RATE_LIMITED: '로그인을 너무 자주 시도했습니다. 잠시 뒤 다시 시도해 주세요.',
        UNAVAILABLE: '지금은 로그인할 수 없습니다. 잠시 뒤 다시 시도해 주세요.',
        FAILED: '로그인을 끝내지 못했습니다. 잠시 뒤 다시 시도해 주세요.',
    },
    en: {
        BANNED: 'This account has been suspended.',
        COOKIES_BLOCKED: 'Your browser blocked cookies, or signing in took too long. Allow cookies and try again.',
        CANCELLED: 'You cancelled signing in.',
        ACCOUNT_NOT_LINKED: 'This email is already in use through another method. Sign in the way you did the first time.',
        EMAIL_MISSING: 'Could not get a verified email. Check that you agreed to share your email.',
        RATE_LIMITED: 'Too many sign-in attempts. Please try again in a moment.',
        UNAVAILABLE: 'Signing in is not available right now. Please try again in a moment.',
        FAILED: 'Could not finish signing in. Please try again in a moment.',
    },
    ja: {
        BANNED: '利用が停止されたアカウントです。',
        COOKIES_BLOCKED: 'ブラウザがCookieをブロックしたか、ログインに時間がかかりすぎました。Cookieを許可してからもう一度お試しください。',
        CANCELLED: 'ログインをキャンセルしました。',
        ACCOUNT_NOT_LINKED: '別の方法ですでに使われているメールアドレスです。最初に使った方法でログインしてください。',
        EMAIL_MISSING: '確認済みのメールアドレスを取得できませんでした。メールアドレスの提供に同意しているか確認してください。',
        RATE_LIMITED: 'ログインの試行回数が多すぎます。しばらくしてからもう一度お試しください。',
        UNAVAILABLE: '現在ログインできません。しばらくしてからもう一度お試しください。',
        FAILED: 'ログインを完了できませんでした。しばらくしてからもう一度お試しください。',
    },
} as const satisfies Record<Locale, Record<SignInReason, string>>

/**
 * Words the `error` value that the hub adds to the address when a sign-in fails, or returns `null` when there is none.
 * The value itself is never shown, because anybody can write it into a link.
 */
export const getSignInReasonMessage = (error: string | string[] | null | undefined, locale: Locale) => {
    const code = readFirstParam(error ?? undefined)
    return code ? MESSAGE[locale][getSignInReason(code)] : null
}
