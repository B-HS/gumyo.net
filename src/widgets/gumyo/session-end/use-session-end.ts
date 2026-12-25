'use client'

import { useQueryClient } from '@tanstack/react-query'
import { useEffect } from 'react'
import { isApiError } from '@shared/api/api-error'
import type { ConsoleSection } from '@shared/gumyo/constants/site'
import { leaveForLogin } from '@widgets/gumyo/session-end/leave-for-login'

const SIGNED_OUT_CODE = 'UNAUTHORIZED'

/**
 * Watches every query and mutation, and leaves for the login screen when one fails because the session has ended.
 * It looks at the code and not at the status, because wrong credentials of an AI provider also answer with 401.
 */
export const useSessionEnd = (section: ConsoleSection) => {
    const queryClient = useQueryClient()

    useEffect(() => {
        const handleError = (error: unknown) => {
            if (isApiError(error) && error.code === SIGNED_OUT_CODE) void leaveForLogin(section)
        }

        const stopQueries = queryClient.getQueryCache().subscribe((event) => {
            if (event.type === 'updated' && event.action.type === 'error') handleError(event.action.error)
        })
        const stopMutations = queryClient.getMutationCache().subscribe((event) => {
            if (event.type === 'updated' && event.action.type === 'error') handleError(event.action.error)
        })

        return () => {
            stopQueries()
            stopMutations()
        }
    }, [queryClient, section])
}
