'use client'

import { ArrowLeft, LogOut, RotateCw, TriangleAlert } from 'lucide-react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { type FC, type ReactNode, useEffect, useEffectEvent, useRef, useState, useTransition } from 'react'
import { Button } from '@sharpening/core/components/button'
import { cn } from '@sharpening/core/lib/cn'
import { formatLabel } from '@sharpening/core/lib/labels'
import { authClient } from '@entities/auth/auth-client'
import type { AuthFailure } from '@entities/auth/auth-error'
import { toAuthRefusal } from '@entities/auth/to-auth-refusal'
import { useSignOut } from '@entities/auth/use-sign-out'
import { useSocialSignIn } from '@entities/auth/use-social-sign-in'
import { LOGIN_ACTION_ROW_CLASS } from '@features/auth/login-action-row-class.constant'
import { LoginLayout, type LoginColumnProps } from '@features/auth/login-layout'
import { SocialSignInButtons } from '@features/auth/social-sign-in-buttons'
import { findErrorMessage } from '@shared/api/api-error'
import type { SocialProvider } from '@shared/constants/auth'
import type { Locale } from '@shared/i18n/locale'
import { NEXT_PATH_PARAM } from '@shared/lib/login-path'
import { createSearch } from '@shared/lib/search-params'
import { HUB_VIEWER_QUERY_KEYS } from '@shared/query/hub-viewer-query-keys.constant'
import { ActionAlert } from '@shared/ui/action-alert'
import { BusyButton } from '@shared/ui/busy-button'
import { LOGIN_PROVIDER_PARAM } from '@widgets/login/login-provider-param.constant'
import { SOCIAL_LOGIN_TEXT } from '@widgets/login/social-login-text.constant'

export type SocialLoginPanelProps = LoginColumnProps & {
    locale: Locale
    user: { name: string } | null
    nextPath: string
    /** Address of the back link. Pass a public one when `nextPath` needs a session or a role, or the link leads back to this page. `null` leaves the link out for a guest, on a site without a public page. */
    backPath?: string | null
    providers: readonly SocialProvider[]
    errorMessage: string | null
    failedProvider?: SocialProvider | null
    /** What the account is for. */
    description: string
    /** Each of these takes the place of the common words. */
    title?: string
    backLabel?: string
    signedInHint?: string
    /** Starts to sign in with this one as soon as the page opens, for a visitor who has chosen it elsewhere. */
    initialProvider?: SocialProvider | null
    /** Takes the place of the back link once the visitor is signed in. */
    signedInAction?: ReactNode
}

const EYEBROW = 'AUTH'
const PROVIDER_NAME = { github: 'GitHub', google: 'Google' } as const satisfies Record<SocialProvider, string>
const ALERT_CLASS = 'max-w-md px-4 py-3.5'

/** Sign-in page that every site with a hub login shares, in one of the three languages. */
export const SocialLoginPanel: FC<SocialLoginPanelProps> = ({
    locale,
    user,
    nextPath,
    backPath = nextPath,
    providers,
    errorMessage,
    failedProvider = null,
    description,
    title,
    backLabel,
    signedInHint,
    initialProvider = null,
    signedInAction,
    ...columnProps
}) => {
    const labels = SOCIAL_LOGIN_TEXT[locale]
    const requestedProviderRef = useRef(failedProvider ?? initialProvider)
    const [previousFailure, setPreviousFailure] = useState<AuthFailure | null>(null)
    const [hasSignOutFailed, setHasSignOutFailed] = useState(false)
    const [isRefreshing, startRefresh] = useTransition()
    const router = useRouter()

    const { pendingProvider, failure, signIn } = useSocialSignIn({
        client: authClient,
        getCallbackPath: () => nextPath,
        getErrorPath: () =>
            `${window.location.pathname}${createSearch({ [NEXT_PATH_PARAM]: nextPath, [LOGIN_PROVIDER_PARAM]: requestedProviderRef.current })}`,
    })
    const { isPending: isSigningOut, signOut } = useSignOut({
        client: authClient,
        viewerQueryKeys: HUB_VIEWER_QUERY_KEYS,
        onSignedOut: () => startRefresh(() => router.refresh()),
        onError: () => setHasSignOutFailed(true),
    })

    const shownFailure = failure ?? previousFailure
    const hasSignInFailed = shownFailure !== null || errorMessage !== null
    const canRetry = !user && (shownFailure !== null || failedProvider !== null)
    const refusal = toAuthRefusal(shownFailure)
    const answerError = (refusal && findErrorMessage(refusal, labels.refusal)) ?? labels.tryAgainLater
    const requestError = shownFailure?.kind === 'network' ? labels.networkFailed : answerError
    const signInError = shownFailure === null ? errorMessage : requestError

    const startSignIn = (provider: SocialProvider) => {
        requestedProviderRef.current = provider
        setPreviousFailure(shownFailure)
        void signIn(provider)
    }

    const retrySignIn = () => {
        if (requestedProviderRef.current) startSignIn(requestedProviderRef.current)
    }

    const startSignOut = () => {
        setHasSignOutFailed(false)
        signOut()
    }

    const startInitialSignIn = useEffectEvent(() => {
        if (initialProvider && !user) void signIn(initialProvider)
    })

    useEffect(() => startInitialSignIn(), [])

    return (
        <LoginLayout
            variant='social'
            eyebrow={EYEBROW}
            accountLabel={labels.getAccountLabel(providers.map((provider) => PROVIDER_NAME[provider]).join(', '))}
            title={title ?? labels.title}
            description={description}
            {...columnProps}>
            {hasSignInFailed && !hasSignOutFailed ? (
                <ActionAlert
                    variant='destructive'
                    icon={<TriangleAlert />}
                    title={labels.signInFailed}
                    description={signInError}
                    actions={
                        canRetry ? (
                            <BusyButton
                                type='button'
                                variant='outline'
                                isBusy={pendingProvider !== null}
                                icon={<RotateCw aria-hidden='true' />}
                                onClick={retrySignIn}>
                                {labels.retry}
                            </BusyButton>
                        ) : null
                    }
                    className={cn('items-start', ALERT_CLASS)}
                />
            ) : null}
            {hasSignOutFailed ? (
                <ActionAlert
                    variant='destructive'
                    icon={<TriangleAlert />}
                    title={labels.signOutFailed}
                    description={labels.tryAgainLater}
                    className={ALERT_CLASS}
                />
            ) : null}
            {user ? (
                <>
                    <ActionAlert
                        variant='default'
                        title={formatLabel(labels.signedIn, { name: user.name })}
                        description={signedInHint ?? labels.signedInHint}
                        className={ALERT_CLASS}
                    />
                    <div className={LOGIN_ACTION_ROW_CLASS}>
                        {signedInAction ?? (
                            <Button asChild size='lg'>
                                <Link href={backPath ?? nextPath}>
                                    <ArrowLeft aria-hidden='true' />
                                    {backLabel ?? labels.back}
                                </Link>
                            </Button>
                        )}
                        <BusyButton
                            type='button'
                            variant='outline'
                            size='lg'
                            isBusy={isSigningOut || isRefreshing}
                            busyLabel={labels.signingOut}
                            icon={<LogOut aria-hidden='true' />}
                            onClick={startSignOut}>
                            {labels.signOut}
                        </BusyButton>
                    </div>
                </>
            ) : (
                <SocialSignInButtons
                    providers={providers}
                    pendingProvider={pendingProvider}
                    labels={labels}
                    emphasis='default'
                    onSignIn={startSignIn}>
                    {backPath === null ? null : (
                        <Button asChild variant='outline' size='lg'>
                            <Link href={backPath}>
                                <ArrowLeft aria-hidden='true' />
                                {backLabel ?? labels.back}
                            </Link>
                        </Button>
                    )}
                </SocialSignInButtons>
            )}
        </LoginLayout>
    )
}
