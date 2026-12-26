'use client'

import type { FC } from 'react'
import { authClient } from '@entities/auth/auth-client'
import { getSocialAuthErrorKey } from '@entities/auth/auth-error'
import { toAuthRefusal } from '@entities/auth/to-auth-refusal'
import { useSocialSignIn } from '@entities/auth/use-social-sign-in'
import { LoginCard } from '@features/rirekisyo/login-card/login-card'
import { SITES } from '@shared/constants/site'
import { getRetryMessage } from '@shared/rirekisyo/lib/get-retry-message'
import { RIREKISYO_MESSAGES } from '@shared/rirekisyo/messages/ja'

type LoginProps = {
    /** The `error` value that the hub adds to the address when a sign-in fails. */
    returnErrorCode: string | null
}

const { networkFailed, tryAgain, cancelled, accountNotLinked, emailMissing } = RIREKISYO_MESSAGES.login
const HOME_PATH = '/'
const LOGIN_PATH = '/login'
const RETURN_ERROR_MESSAGE = {
    'auth.errors.SOCIAL_ACCOUNT_NOT_LINKED': accountNotLinked,
    'auth.errors.SOCIAL_CANCELLED': cancelled,
    'auth.errors.SOCIAL_EMAIL_MISSING': emailMissing,
    'auth.errors.SOCIAL_ERROR': tryAgain,
} as const satisfies Record<ReturnType<typeof getSocialAuthErrorKey>, string>

/** Signing in always ends on the home page. */
export const Login: FC<LoginProps> = ({ returnErrorCode }) => {
    const { pendingProvider, failure, signIn } = useSocialSignIn({
        client: authClient,
        getCallbackPath: () => HOME_PATH,
        getErrorPath: () => LOGIN_PATH,
    })

    const returnError = returnErrorCode === null ? null : RETURN_ERROR_MESSAGE[getSocialAuthErrorKey(returnErrorCode)]
    const refusal = toAuthRefusal(failure)
    const answerError = (refusal && getRetryMessage(refusal)) ?? tryAgain
    const requestError = failure?.kind === 'network' ? networkFailed : answerError

    return (
        <LoginCard
            title={SITES.rirekisyo.name}
            pendingProvider={pendingProvider}
            errorMessage={failure === null ? returnError : requestError}
            onSignIn={(provider) => void signIn(provider)}
        />
    )
}
