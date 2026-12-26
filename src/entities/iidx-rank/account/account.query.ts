'use client'

import { queryOptions, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { changePassword, createAccount, fetchConnection, linkAccount, unlinkAccount } from '@entities/iidx-rank/account/account.api'
import type { AccountCredentials, HubIdentity, NewPassword } from '@entities/iidx-rank/account/account.dto'
import { IIDX_QUERY_KEY } from '@shared/iidx-rank/query/query-key'

const connectionQueryOptions = () => queryOptions({ queryKey: IIDX_QUERY_KEY.ACCOUNT.CONNECTION, queryFn: fetchConnection })

/** Reads how the signed-in user gets into their account. */
export const useConnection = () => useQuery(connectionQueryOptions())

/**
 * The caller has to load the next page as a document, because the session belongs to an account from then on.
 * @param hub - whom the page shows. The change is refused when somebody else has signed in since.
 */
export const useCreateAccount = (hub: HubIdentity) => useMutation({ mutationFn: (name: string) => createAccount(hub, name), networkMode: 'always' })

/**
 * The caller has to load the next page as a document, because the session belongs to another account from then on.
 * @param hub - whom the page shows. The change is refused when somebody else has signed in since.
 */
export const useLinkAccount = (hub: HubIdentity) =>
    useMutation({ mutationFn: (credentials: AccountCredentials) => linkAccount(hub, credentials), networkMode: 'always' })

/** @param viewerId - whose account the page shows. The change is refused when another account has signed in since. */
export const useUnlinkAccount = (viewerId: string) => useMutation({ mutationFn: () => unlinkAccount(viewerId), networkMode: 'always' })

/** @param viewerId - whose account the page shows. The change is refused when another account has signed in since. */
export const useChangePassword = (viewerId: string) => {
    const queryClient = useQueryClient()

    return useMutation({
        mutationFn: (input: NewPassword) => changePassword(viewerId, input),
        networkMode: 'always',
        onSuccess: (connection) => queryClient.setQueryData(connectionQueryOptions().queryKey, connection),
    })
}
