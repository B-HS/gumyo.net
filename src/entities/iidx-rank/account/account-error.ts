import { getSignInFailureMessage, toSignInFailure } from '@entities/iidx-rank/auth/sign-in-failure'
import { VIEWER_CHANGED_ERROR_CODE } from '@shared/iidx-rank/constants/viewer'
import { getApiErrorCode } from '@shared/iidx-rank/lib/get-api-error-code'

const SESSION_NOT_FRESH_CODE = 'SESSION_NOT_FRESH'
const SIGNED_OUT_CODES = ['AUTH_REQUIRED', 'HUB_SESSION_REQUIRED']

const KEY_BY_CODE = new Map(
    Object.entries({
        ACCOUNT_LINKED: 'account.errors.ACCOUNT_LINKED',
        AUTH_REQUIRED: 'account.errors.AUTH_REQUIRED',
        HUB_SESSION_REQUIRED: 'account.errors.AUTH_REQUIRED',
        ACCOUNT_REQUIRED: 'account.errors.OUTDATED',
        EMAIL_REQUIRED: 'account.errors.OUTDATED',
        PASSWORD_REQUIRED: 'account.errors.OUTDATED',
        INVALID_INPUT: 'auth.errors.VALIDATION_ERROR',
        [VIEWER_CHANGED_ERROR_CODE]: 'auth.viewerChanged',
    } as const),
)

/** Whether the change needs another visit to GitHub or Google, because the last one was more than a day ago. */
export const isSessionNotFresh = (error: unknown) => getApiErrorCode(error) === SESSION_NOT_FRESH_CODE

/** Whether nobody who came from GitHub or Google is signed in any more. */
export const isSignedOut = (error: unknown) => SIGNED_OUT_CODES.includes(getApiErrorCode(error))

/** Whether the page still shows somebody who is not signed in any more, because another account has signed in since. */
export const isViewerChanged = (error: unknown) => getApiErrorCode(error) === VIEWER_CHANGED_ERROR_CODE

/** Picks the message for a failed change of an account. Pass both values to the translator. */
export const getAccountErrorMessage = (error: unknown) => {
    const key = KEY_BY_CODE.get(getApiErrorCode(error))
    return key === undefined ? getSignInFailureMessage(toSignInFailure(error)) : { key, values: undefined }
}
