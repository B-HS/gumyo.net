'use client'

import { useLocale, useTranslations } from 'next-intl'
import { useRef } from 'react'
import { toast } from 'sonner'
import { type CommonErrorCode, isApiError, isSessionEnded } from '@shared/api/api-error'
import { useMailErrorMessage } from '@shared/mail/hooks/use-mail-error-message'
import { endSession } from '@shared/mail/lib/end-session'
import { useRequestErrors } from '@shared/query/use-request-errors'

const VALIDATION_ERROR_CODE: CommonErrorCode = 'VALIDATION_ERROR'

/** Ends the session once when any request reports that it expired, and shows a toast for a failed mutation without `meta.suppressErrorToast`. */
export const useRequestFailures = () => {
    const isSessionEnding = useRef(false)

    const locale = useLocale()
    const t = useTranslations('common')
    const getMailErrorMessage = useMailErrorMessage()

    const showFailure = (error: unknown) => {
        const reason = isApiError(error) ? getMailErrorMessage(error) : null
        if (isApiError(error) && error.code === VALIDATION_ERROR_CODE) {
            toast.error(t('validationError'), { description: reason ?? undefined })
            return
        }
        toast.error(reason ?? t('error'))
    }

    useRequestErrors((error, mutation) => {
        if (!isSessionEnded(error)) {
            if (mutation && !mutation.meta?.suppressErrorToast) showFailure(error)
            return
        }
        if (isSessionEnding.current) return

        isSessionEnding.current = true
        endSession(locale)
    })
}
