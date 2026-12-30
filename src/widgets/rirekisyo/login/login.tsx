import type { FC } from 'react'
import { SOCIAL_PROVIDERS } from '@shared/constants/auth'
import { SITES } from '@shared/constants/site'
import { RIREKISYO_MESSAGES } from '@shared/rirekisyo/messages/ja'
import { SocialLoginPanel, type SocialLoginPanelProps } from '@widgets/login/social-login-panel'

type LoginProps = Pick<SocialLoginPanelProps, 'user' | 'errorMessage' | 'failedProvider'>

const HOME_PATH = '/'

/** Signing in always ends on the home page. */
export const Login: FC<LoginProps> = ({ user, ...props }) => (
    <SocialLoginPanel
        {...props}
        {...RIREKISYO_MESSAGES.login}
        locale='ja'
        title={SITES.rirekisyo.name}
        user={user}
        nextPath={HOME_PATH}
        backPath={user ? HOME_PATH : null}
        providers={SOCIAL_PROVIDERS}
    />
)
