'use client'

import { ArrowLeft, LogOut, RotateCw, TriangleAlert } from 'lucide-react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useRef, useState, useTransition, type FC } from 'react'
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
import { SocialSignInButtons, type SocialSignInLabels } from '@features/auth/social-sign-in-buttons'
import { type ApiError, findErrorMessage, RETRY_LATER_ERROR_MESSAGE } from '@shared/api/api-error'
import type { SocialProvider } from '@shared/constants/auth'
import { NEXT_PATH_PARAM } from '@shared/lib/login-path'
import { createSearch } from '@shared/lib/search-params'
import { QUERY_KEY } from '@shared/query/query-key'
import { ActionAlert } from '@shared/ui/action-alert'
import { BusyButton } from '@shared/ui/busy-button'
import { LOGIN_PROVIDER_PARAM } from '@widgets/login/login-provider-param.constant'

export type SocialLoginLabels = SocialSignInLabels & {
    eyebrow: string
    accountLabel: string
    title: string
    description: string
    signInFailed: string
    networkFailed: string
    tryAgainLater?: string
    retry: string
    signedIn: string
    signedInHint?: string
    back: string
    signOut: string
    signingOut: string
    signOutFailed: string
}
export type SocialLoginPanelProps = LoginColumnProps & {
    user: { name: string } | null
    nextPath: string
    /** Address of the back link. Pass a public one when `nextPath` needs a session or a role, or the link leads back to this page. `null` leaves the link out for a guest, on a site without a public page. */
    backPath?: string | null
    providers: readonly SocialProvider[]
    errorMessage: string | null
    failedProvider?: SocialProvider | null
    labels: SocialLoginLabels
    /** Words a sign-in that the server refused for a while. The default is Korean, so a site with other languages passes its own. */
    getRefusalMessage?: (refusal: ApiError) => string | undefined
}

const HUB_VIEWER_QUERY_KEYS = [QUERY_KEY.VIEWER.ALL, QUERY_KEY.HUB_CALENDAR.ALL, QUERY_KEY.AI.ALL, QUERY_KEY.DRIVE.ALL]
const getKoreanRefusalMessage = (refusal: ApiError) => findErrorMessage(refusal, RETRY_LATER_ERROR_MESSAGE)
const ALERT_CLASS = 'max-w-md px-4 py-3.5'

export const SocialLoginPanel: FC<SocialLoginPanelProps> = ({
    user,
    nextPath,
    backPath = nextPath,
    providers,
    errorMessage,
    failedProvider = null,
    labels,
    getRefusalMessage = getKoreanRefusalMessage,
    ...columnProps
}) => {
    const requestedProviderRef = useRef(failedProvider)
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
    const answerError = (refusal && getRefusalMessage(refusal)) ?? labels.tryAgainLater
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

    return (
        <LoginLayout
            variant='social'
            eyebrow={labels.eyebrow}
            accountLabel={labels.accountLabel}
            title={labels.title}
            description={labels.description}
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
                        description={labels.signedInHint}
                        className={ALERT_CLASS}
                    />
                    <div className={LOGIN_ACTION_ROW_CLASS}>
                        <Button asChild size='lg'>
                            <Link href={backPath ?? nextPath}>
                                <ArrowLeft aria-hidden='true' />
                                {labels.back}
                            </Link>
                        </Button>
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
                                {labels.back}
                            </Link>
                        </Button>
                    )}
                </SocialSignInButtons>
            )}
        </LoginLayout>
    )
}
