'use client'

import { type Mutation, useQueryClient } from '@tanstack/react-query'
import { useEffect, useEffectEvent } from 'react'

/**
 * Hears of every query and mutation that fails on this screen.
 * @param onError - gets the mutation too when the failure is one of a mutation
 */
export const useRequestErrors = (onError: (error: unknown, mutation?: Mutation<unknown, unknown, unknown, unknown>) => void) => {
    const queryClient = useQueryClient()

    const handleError = useEffectEvent(onError)

    useEffect(() => {
        const stopQueries = queryClient.getQueryCache().subscribe((event) => {
            if (event.type === 'updated' && event.action.type === 'error') handleError(event.action.error)
        })
        const stopMutations = queryClient.getMutationCache().subscribe((event) => {
            if (event.type === 'updated' && event.action.type === 'error') handleError(event.action.error, event.mutation)
        })

        return () => {
            stopQueries()
            stopMutations()
        }
    }, [queryClient])
}
