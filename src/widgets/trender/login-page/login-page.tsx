import type { FC } from 'react'
import { SocialLoginPanel, type SocialLoginPanelProps } from '@widgets/login/social-login-panel'

export type LoginPageProps = Pick<SocialLoginPanelProps, 'user' | 'nextPath' | 'errorMessage'>

const PROVIDER = 'github'
const DESCRIPTION = '북마크와 읽음 기록을 남기려면 GitHub 계정으로 로그인하세요.'
const FEATURES = [
    { title: '북마크', description: '기사와 리포트를 북마크하고, 북마크한 기사를 한곳에서 봅니다.' },
    { title: '읽음 표시', description: '읽은 기사를 목록에서 구분합니다.' },
] as const

export const LoginPage: FC<LoginPageProps> = ({ user, nextPath, errorMessage }) => (
    <SocialLoginPanel
        locale='ko'
        user={user}
        nextPath={nextPath}
        providers={[PROVIDER]}
        errorMessage={errorMessage}
        failedProvider={errorMessage === null ? null : PROVIDER}
        description={DESCRIPTION}
        featureTitle='로그인하면'
        features={FEATURES}
    />
)
