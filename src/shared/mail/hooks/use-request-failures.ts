'use client'

import { useQueryClient } from '@tanstack/react-query'
import { useLocale, useTranslations } from 'next-intl'
import { useEffect, useEffectEvent, useRef } from 'react'
import { toast } from 'sonner'
import { type CommonErrorCode, isApiError } from '@shared/api/api-error'
import { HTTP_STATUS } from '@shared/constants/http-status'
import { useMailErrorMessage } from '@shared/mail/hooks/use-mail-error-message'
import { endSession } from '@shared/mail/lib/end-session'

const SESSION_REQUIRED_CODE: CommonErrorCode = 'UNAUTHORIZED'
const VALIDATION_ERROR_CODE: CommonErrorCode = 'VALIDATION_ERROR'

const isSessionExpiredError = (error: unknown) =>
    isApiError(error) && error.status === HTTP_STATUS.UNAUTHORIZED && error.code === SESSION_REQUIRED_CODE

/** Ends the session once when any request reports that it expired, and shows a toast for a failed mutation without `meta.suppressErrorToast`. */
export const useRequestFailures = () => {
    const isSessionEnding = useRef(false)

    const queryClient = useQueryClient()
    const locale = useLocale()
    const t = useTranslations('common')
    const getMailErrorMessage = useMailErrorMessage()

    const showFailure = useEffectEvent((error: unknown) => {
        const reason = isApiError(error) ? getMailErrorMessage(error) : null
        if (isApiError(error) && error.code === VALIDATION_ERROR_CODE) {
            toast.error(t('validationError'), { description: reason ?? undefined })
            return
        }
        toast.error(reason ?? t('error'))
    })

    useEffect(() => {
        const handleSessionExpired = () => {
            if (isSessionEnding.current) return
            isSessionEnding.current = true
            endSession(locale)
        }

        const unsubscribeQueries = queryClient.getQueryCache().subscribe((event) => {
            if (event.type !== 'updated' || event.action.type !== 'error') return
            if (isSessionExpiredError(event.action.error)) handleSessionExpired()
        })

        const unsubscribeMutations = queryClient.getMutationCache().subscribe((event) => {
            if (event.type !== 'updated' || event.action.type !== 'error') return
            const { error } = event.action
            if (isSessionExpiredError(error)) handleSessionExpired()
            else if (!event.mutation.meta?.suppressErrorToast) showFailure(error)
        })

        return () => {
            unsubscribeQueries()
            unsubscribeMutations()
        }
    }, [queryClient, locale])
}
