import type { FC } from 'react'
import { SocialLoginPanel, type SocialLoginLabels, type SocialLoginPanelProps } from '@widgets/login/social-login-panel'

export type LoginPageProps = Pick<SocialLoginPanelProps, 'user' | 'nextPath'> & { hasFailed: boolean }

const PROVIDER = 'github'
const RETURN_FAILED = 'GitHub 인증을 마치지 못했습니다. 잠시 뒤 다시 시도해 주세요.'
const LABELS = {
    eyebrow: 'AUTH',
    accountLabel: 'GitHub 계정',
    title: '로그인',
    description: '북마크와 읽음 기록을 남기려면 GitHub 계정으로 로그인하세요.',
    providers: { [PROVIDER]: 'GitHub로 계속하기' },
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
} as const satisfies SocialLoginLabels
const FEATURES = [
    { title: '북마크', description: '기사와 리포트를 북마크하고, 북마크한 기사를 한곳에서 봅니다.' },
    { title: '읽음 표시', description: '읽은 기사를 목록에서 구분합니다.' },
] as const

export const LoginPage: FC<LoginPageProps> = ({ user, nextPath, hasFailed }) => (
    <SocialLoginPanel
        user={user}
        nextPath={nextPath}
        providers={[PROVIDER]}
        errorMessage={hasFailed ? RETURN_FAILED : null}
        failedProvider={hasFailed ? PROVIDER : null}
        labels={LABELS}
        featureTitle='로그인하면'
        features={FEATURES}
    />
)
