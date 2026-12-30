import type { SocialSignInLabels } from '@features/auth/social-sign-in-buttons'
import type { ApiErrorDetails, ErrorMessageByCode } from '@shared/api/api-error'
import { getRetryWait } from '@shared/api/retry-wait'
import type { Locale } from '@shared/i18n/locale'

type SocialLoginText = SocialSignInLabels & {
    getAccountLabel: (providerNames: string) => string
    title: string
    signInFailed: string
    networkFailed: string
    tryAgainLater: string
    refusal: ErrorMessageByCode
    retry: string
    signedIn: string
    signedInHint: string
    back: string
    signOut: string
    signingOut: string
    signOutFailed: string
}

const createWaitReader = (locale: Locale, unknownWait: string, phraseWait: (wait: string) => string) => (details: ApiErrorDetails | undefined) => {
    const { unit, count } = getRetryWait(details)
    return unit === 'unknown' ? unknownWait : phraseWait(new Intl.NumberFormat(locale, { style: 'unit', unit, unitDisplay: 'long' }).format(count))
}

const readKoreanWait = createWaitReader('ko', '잠시 뒤', (wait) => `${wait} 뒤`)
const readEnglishWait = createWaitReader('en', 'in a moment', (wait) => `in ${wait}`)
const readJapaneseWait = createWaitReader('ja', 'しばらくしてから', (wait) => `${wait}後に`)

/** Words of the sign-in page that every site shares. A site adds only what the account is for. */
export const SOCIAL_LOGIN_TEXT = {
    ko: {
        getAccountLabel: (providerNames) => `${providerNames} 계정`,
        title: '로그인',
        providers: { github: 'GitHub로 계속하기', google: 'Google로 계속하기' },
        pending: '로그인 화면으로 이동하는 중',
        signInFailed: '로그인하지 못했습니다',
        networkFailed: '서버에 연결하지 못했습니다. 네트워크를 확인해 주세요.',
        tryAgainLater: '잠시 뒤 다시 시도해 주세요.',
        refusal: {
            RATE_LIMITED: (details) => `요청이 많습니다. ${readKoreanWait(details)} 다시 시도해 주세요.`,
            SERVICE_UNAVAILABLE: (details) => `지금은 사용할 수 없습니다. ${readKoreanWait(details)} 다시 시도해 주세요.`,
        },
        retry: '다시 시도',
        signedIn: '{name} 계정으로 로그인되어 있습니다',
        signedInHint: '돌아가거나 로그아웃할 수 있습니다.',
        back: '돌아가기',
        signOut: '로그아웃',
        signingOut: '로그아웃하는 중',
        signOutFailed: '로그아웃하지 못했습니다',
    },
    en: {
        getAccountLabel: (providerNames) => `${providerNames} account`,
        title: 'Sign in',
        providers: { github: 'Continue with GitHub', google: 'Continue with Google' },
        pending: 'Opening the sign-in page',
        signInFailed: 'Could not sign you in',
        networkFailed: 'Could not reach the server. Check your network connection.',
        tryAgainLater: 'Please try again in a moment.',
        refusal: {
            RATE_LIMITED: (details) => `Too many requests. Please try again ${readEnglishWait(details)}.`,
            SERVICE_UNAVAILABLE: (details) => `The service is not available right now. Please try again ${readEnglishWait(details)}.`,
        },
        retry: 'Try again',
        signedIn: 'Signed in as {name}',
        signedInHint: 'You can go back or sign out.',
        back: 'Go back',
        signOut: 'Sign out',
        signingOut: 'Signing out',
        signOutFailed: 'Could not sign you out',
    },
    ja: {
        getAccountLabel: (providerNames) => `${providerNames}アカウント`,
        title: 'ログイン',
        providers: { github: 'GitHubで続ける', google: 'Googleで続ける' },
        pending: 'ログイン画面へ移動中',
        signInFailed: 'ログインできませんでした',
        networkFailed: 'サーバーに接続できませんでした。ネットワーク接続を確認してください。',
        tryAgainLater: 'しばらくしてからもう一度お試しください。',
        refusal: {
            RATE_LIMITED: (details) => `リクエストが多すぎます。${readJapaneseWait(details)}もう一度お試しください。`,
            SERVICE_UNAVAILABLE: (details) => `現在ご利用いただけません。${readJapaneseWait(details)}もう一度お試しください。`,
        },
        retry: '再試行',
        signedIn: '{name} としてログインしています',
        signedInHint: '前の画面に戻るか、ログアウトできます。',
        back: '戻る',
        signOut: 'ログアウト',
        signingOut: 'ログアウト中',
        signOutFailed: 'ログアウトできませんでした',
    },
} as const satisfies Record<Locale, SocialLoginText>
