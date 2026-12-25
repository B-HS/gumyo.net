'use client'

import { queryOptions } from '@tanstack/react-query'
import { useTranslations } from 'next-intl'
import { fetchApiTokens, issueApiToken, revokeApiToken } from '@entities/trip/developer-api/token.api'
import type { ApiTokenFormValues } from '@entities/trip/developer-api/token.validate'
import { useToastMutation } from '@shared/hooks/use-toast-mutation'
import { translateError } from '@shared/trip/lib/translate-error'
import { TRIP_QUERY_KEY } from '@shared/trip/query/query-key'

export const apiTokensQueryOptions = (userId: string) => queryOptions({ queryKey: TRIP_QUERY_KEY.API_TOKEN.LIST(userId), queryFn: fetchApiTokens })

/** Hands the new token to `onIssued` before the list is read again. The token is not the result of the mutation, so no cache keeps it. */
export const useIssueApiToken = (userId: string, onIssued: (token: string) => void) =>
    useToastMutation({
        mutationFn: async (values: ApiTokenFormValues) => {
            const { token } = await issueApiToken(values)
            onIssued(token)
        },
        invalidate: [TRIP_QUERY_KEY.API_TOKEN.LIST(userId)],
    })

export const useRevokeApiToken = (userId: string) => {
    const t = useTranslations()
    return useToastMutation({
        mutationFn: revokeApiToken,
        toErrorMessage: (error) => translateError(t, error),
        invalidate: [TRIP_QUERY_KEY.API_TOKEN.LIST(userId)],
    })
}
