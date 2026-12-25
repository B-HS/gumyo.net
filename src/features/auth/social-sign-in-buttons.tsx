'use client'

import type { FC, ReactNode } from 'react'
import { GoogleIcon } from '@features/auth/google-icon'
import { LOGIN_ACTION_ROW_CLASS } from '@features/auth/login-action-row-class.constant'
import { NaverIcon } from '@features/auth/naver-icon'
import type { SocialProvider } from '@shared/constants/auth'
import { BusyButton } from '@shared/ui/busy-button'
import { GithubIcon } from '@shared/ui/github-icon'

export type SocialSignInLabels = { providers: Partial<Record<SocialProvider, string>>; pending: string }
export type SocialSignInButtonsProps = {
    providers: readonly SocialProvider[]
    pendingProvider: SocialProvider | null
    labels: SocialSignInLabels
    emphasis: 'default' | 'outline'
    layout?: 'row' | 'columns'
    isLocked?: boolean
    children?: ReactNode
    onSignIn: (provider: SocialProvider) => void
}

const PROVIDER_ICON = {
    github: <GithubIcon aria-hidden='true' />,
    google: <GoogleIcon />,
    naver: <NaverIcon />,
} as const satisfies Record<SocialProvider, ReactNode>

const LAYOUT_CLASS = {
    row: LOGIN_ACTION_ROW_CLASS,
    columns: 'grid gap-2 sm:grid-cols-2 sm:*:last:odd:col-span-2',
} as const satisfies Record<NonNullable<SocialSignInButtonsProps['layout']>, string>

/**
 * Sign-in buttons. While one provider is pending it shows the spinner and every button is locked. `children` share the row with the buttons.
 * Pass `isLocked` while another way to sign in, such as a form on the same page, is in progress.
 */
export const SocialSignInButtons: FC<SocialSignInButtonsProps> = ({
    providers,
    pendingProvider,
    labels,
    emphasis,
    layout = 'row',
    isLocked = false,
    children,
    onSignIn,
}) => {
    if (providers.length === 0 && !children) return null

    return (
        <div data-slot='social-sign-in-buttons' className={LAYOUT_CLASS[layout]}>
            {providers.map((provider) => (
                <BusyButton
                    key={provider}
                    type='button'
                    variant={emphasis}
                    size='lg'
                    isBusy={pendingProvider === provider}
                    busyLabel={labels.pending}
                    icon={PROVIDER_ICON[provider]}
                    disabled={pendingProvider !== provider && (isLocked || pendingProvider !== null)}
                    onClick={() => onSignIn(provider)}>
                    {labels.providers[provider] ?? provider}
                </BusyButton>
            ))}
            {children}
        </div>
    )
}
