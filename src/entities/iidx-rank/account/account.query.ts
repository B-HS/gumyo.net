'use client'

import { queryOptions, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { changePassword, createAccount, fetchConnection, linkAccount, unlinkAccount } from '@entities/iidx-rank/account/account.api'
import type { AccountCredentials, NewPassword } from '@entities/iidx-rank/account/account.dto'
import { IIDX_QUERY_KEY } from '@shared/iidx-rank/query/query-key'

const connectionQueryOptions = () => queryOptions({ queryKey: IIDX_QUERY_KEY.ACCOUNT.CONNECTION, queryFn: fetchConnection })

/** Reads how the signed-in user gets into their account. */
export const useConnection = () => useQuery(connectionQueryOptions())

/**
 * The caller has to load the next page as a document, because the session belongs to an account from then on.
 * @param hubMark - the `mark` of whom the page shows. The change is refused when somebody else has signed in since.
 */
export const useCreateAccount = (hubMark: string) =>
    useMutation({ mutationFn: (name: string) => createAccount(hubMark, name), networkMode: 'always' })

/**
 * The caller has to load the next page as a document, because the session belongs to another account from then on.
 * The password is forgotten once the form is gone.
 * @param hubMark - the `mark` of whom the page shows. The change is refused when somebody else has signed in since.
 */
export const useLinkAccount = (hubMark: string) =>
    useMutation({ mutationFn: (credentials: AccountCredentials) => linkAccount(hubMark, credentials), networkMode: 'always', gcTime: 0 })

/**
 * The change is refused when somebody else has signed in since the page was shown.
 * @param viewerId - whose account the page shows.
 * @param hubMark - the `mark` of the user of the hub whom the page shows.
 */
export const useUnlinkAccount = (viewerId: string, hubMark: string) =>
    useMutation({ mutationFn: () => unlinkAccount(viewerId, hubMark), networkMode: 'always' })

/**
 * The change is refused when somebody else has signed in since the page was shown.
 * The password is forgotten when the caller resets the finished request, or once the form is gone.
 * @param viewerId - whose account the page shows.
 * @param hubMark - the `mark` of the user of the hub whom the page shows. It is `null` for a sign-in with a password, which the hub refuses.
 */
export const useChangePassword = (viewerId: string, hubMark: string | null) => {
    const queryClient = useQueryClient()

    return useMutation({
        mutationFn: (input: NewPassword) => changePassword(viewerId, hubMark, input),
        networkMode: 'always',
        gcTime: 0,
        onSuccess: (connection) => queryClient.setQueryData(connectionQueryOptions().queryKey, connection),
    })
}
