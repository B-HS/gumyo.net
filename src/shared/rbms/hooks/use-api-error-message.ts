'use client'

import { useMessages, useTranslations } from 'next-intl'
import { getServerMessage, isApiError } from '@shared/api/api-error'
import { getRetryWait } from '@shared/api/retry-wait'

/**
 * Returns a function that turns a failed request into a sentence in the language on screen. The code picks the sentence, because the server always writes its own in Korean.
 * A code without a sentence keeps the one of the server, and a response without a body names its status.
 * A failed connection and anything that is not an `ApiError` give `null`, so the caller shows its own sentence.
 */
export const useApiErrorMessage = () => {
    const t = useTranslations('server')
    const { error: messageByCode } = useMessages().server
    const isKnownCode = (code: string): code is keyof typeof messageByCode => Object.hasOwn(messageByCode, code)

    return (error: unknown) => {
        if (!isApiError(error) || error.code === 'NETWORK') return null
        if (isKnownCode(error.code)) return t(`error.${error.code}`, getRetryWait(error.details))
        return getServerMessage(error) ?? t('httpError', { status: error.status })
    }
}

/** Returns the sentence that a toast shows after a failed change. Every change that does not show its failure on the screen passes it as `toErrorMessage`. */
export const useMutationErrorMessage = () => {
    const t = useTranslations('pages.errors')
    const getApiErrorMessage = useApiErrorMessage()

    return (error: unknown) => getApiErrorMessage(error) ?? t('unknown')
}
