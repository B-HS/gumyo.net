import type { FC } from 'react'
import { GITHUB_LOGIN_LABEL } from '@widgets/login/github-login-label.constant'
import { GITHUB_RETURN_FAILED } from '@widgets/login/github-return-failed.constant'
import { SocialLoginPanel, type SocialLoginLabels, type SocialLoginPanelProps } from '@widgets/login/social-login-panel'

export type LoginPageProps = Pick<SocialLoginPanelProps, 'user' | 'nextPath'> & { hasFailed: boolean }

const PROVIDER = 'github'
const LABELS = {
    ...GITHUB_LOGIN_LABEL,
    description: '북마크와 읽음 기록을 남기려면 GitHub 계정으로 로그인하세요.',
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
        errorMessage={hasFailed ? GITHUB_RETURN_FAILED : null}
        failedProvider={hasFailed ? PROVIDER : null}
        labels={LABELS}
        featureTitle='로그인하면'
        features={FEATURES}
    />
)
