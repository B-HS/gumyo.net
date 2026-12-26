'use client'

import { useTranslations } from 'next-intl'
import type { AuthFailure } from '@entities/auth/auth-error'
import { isApiError } from '@shared/api/api-error'
import { getRetryWait } from '@shared/api/retry-wait'
import { HTTP_STATUS } from '@shared/constants/http-status'
import { useApiErrorMessage } from '@shared/rbms/hooks/use-api-error-message'

const TOO_MANY_WRONG_PASSWORDS = 'account_attempts'

const KEY_BY_RETURNED_CODE = new Map(
    Object.entries({
        BANNED_USER: 'signInBanned',
        cookies_blocked: 'cookiesBlocked',
        state_mismatch: 'cookiesBlocked',
        access_denied: 'socialCancelled',
        account_not_linked: 'socialNotLinked',
        unable_to_link_account: 'socialNotLinked',
        account_already_linked_to_different_user: 'socialNotLinked',
        email_does_not_match: 'socialNotLinked',
        email_not_found: 'socialEmailMissing',
        email_not_verified: 'socialEmailMissing',
    } as const),
)

/**
 * Returns the functions that word why somebody could not sign in, in the language on screen.
 * `getRequestMessage` is for a request with an id and a password, and `getSignInMessage` for the one that signs in, which a suspended user is refused.
 * `getStartMessage` is for GitHub or Google that did not open,
 * and `getReturnedMessage` for the `error` value that the hub adds to the address of the login page. An unknown value is never shown itself.
 */
export const useSignInErrorMessage = () => {
    const t = useTranslations('pages.auth')
    const getApiErrorMessage = useApiErrorMessage()

    const getRequestMessage = (error: unknown) => {
        if (isApiError(error)) {
            const { status, details } = error
            if (status === HTTP_STATUS.UNAUTHORIZED) return t('signInFailed')
            if (details?.reason === TOO_MANY_WRONG_PASSWORDS) return t('tooManyAttempts', getRetryWait(details))
        }
        return getApiErrorMessage(error) ?? t('networkError')
    }

    const getSignInMessage = (error: unknown) =>
        isApiError(error) && error.status === HTTP_STATUS.FORBIDDEN ? t('signInBanned') : getRequestMessage(error)

    const getStartMessage = (failure: AuthFailure) => t(failure.kind === 'network' ? 'networkError' : 'socialUnavailable')

    const getReturnedMessage = (code: string) => t(KEY_BY_RETURNED_CODE.get(code) ?? 'socialFailed')

    return { getRequestMessage, getSignInMessage, getStartMessage, getReturnedMessage }
}
