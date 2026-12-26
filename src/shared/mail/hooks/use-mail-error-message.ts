'use client'

import { useMessages, useTranslations } from 'next-intl'
import type { ApiErrorDetails } from '@shared/api/api-error'
import { getRetryWait } from '@shared/api/retry-wait'

/** What the sentence is chosen by. An `ApiError` has this shape. */
export type MailFailure = { code: string; message: string | null; details?: ApiErrorDetails }

/**
 * Returns a function that turns a refused request into a sentence in the language on screen, because the hub always writes its own in Korean.
 * A code without a sentence keeps the one of the hub. It is `null` when there is none either, so the caller shows its own sentence.
 */
export const useMailErrorMessage = () => {
    const t = useTranslations('requestErrors')
    const { requestErrors: messageByCode } = useMessages()
    const isKnownCode = (code: string): code is keyof typeof messageByCode => Object.hasOwn(messageByCode, code)

    return ({ code, message, details }: MailFailure) => {
        if (isKnownCode(code)) return t(code, getRetryWait(details))
        return message === code ? null : message
    }
}
