import type { SocialLoginLabels } from '@widgets/login/social-login-panel'

/** Korean words of a sign-in page that offers only GitHub. The site adds a `description`, which says what the account is for. */
export const GITHUB_LOGIN_LABEL = {
    eyebrow: 'AUTH',
    accountLabel: 'GitHub 계정',
    title: '로그인',
    providers: { github: 'GitHub로 계속하기' },
    pending: 'GitHub로 이동하는 중',
    signInFailed: '로그인하지 못했습니다',
    networkFailed: '서버에 연결하지 못했습니다. 잠시 뒤 다시 시도해 주세요.',
    tryAgainLater: '잠시 뒤 다시 시도해 주세요.',
    retry: '다시 시도',
    signedIn: '{name}(으)로 로그인되어 있습니다',
    signedInHint: '돌아가거나 로그아웃할 수 있습니다.',
    back: '돌아가기',
    signOut: '로그아웃',
    signingOut: '로그아웃하는 중',
    signOutFailed: '로그아웃하지 못했습니다',
} as const satisfies Omit<SocialLoginLabels, 'description'>
