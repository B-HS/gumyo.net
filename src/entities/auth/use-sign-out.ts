'use client'

import { type QueryKey, useMutation, useQueryClient } from '@tanstack/react-query'
import type { authClient } from '@entities/auth/auth-client'
import { sessionQueryOptions } from '@entities/auth/session.query'
import { ApiError } from '@shared/api/api-error'
import { requestLeave } from '@shared/ui/request-leave'

type SignOutOptions = {
    client: Pick<typeof authClient, 'signOut'>
    viewerQueryKeys: readonly QueryKey[]
    onSignedOut: () => void
    onError: () => void
}

/**
 * Signs out, then forgets the session and every query under `viewerQueryKeys` before calling `onSignedOut`.
 * While the screen has unsaved input, its `UnsavedChangesGuard` asks first.
 * When the request is rejected or cannot be sent, the cache stays as it is and only `onError` is called.
 */
export const useSignOut = ({ client, viewerQueryKeys, onSignedOut, onError }: SignOutOptions) => {
    const queryClient = useQueryClient()

    const { isPending, mutateAsync } = useMutation({
        networkMode: 'always',
        mutationFn: async () => {
            const { error } = await client.signOut()
            if (error) throw new ApiError('INTERNAL_ERROR', error.message, { status: error.status })
        },
        onSuccess: async () => {
            const { queryKey: sessionQueryKey } = sessionQueryOptions()
            await queryClient.cancelQueries({ queryKey: sessionQueryKey })
            queryClient.setQueryData(sessionQueryKey, null)
            viewerQueryKeys.forEach((queryKey) => queryClient.removeQueries({ queryKey }))
            onSignedOut()
        },
        onError: () => onError(),
    })

    const leave = async () => {
        try {
            await mutateAsync()
        } catch {
            return
        }
    }

    return { isPending, signOut: () => requestLeave(leave) }
}
