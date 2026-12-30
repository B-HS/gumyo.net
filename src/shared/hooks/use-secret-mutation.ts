'use client'

import { type QueryKey, useMutation, useQueryClient } from '@tanstack/react-query'

type SecretMutationOptions<Input, Output> = { mutationFn: (input: Input) => Promise<Output>; invalidate?: readonly QueryKey[] }

/**
 * Sends a password or a token and forgets it when the request ends, so it does not stay in the mutation cache.
 * The result and the error are forgotten too: `submit` resolves with the one and rejects with the other, and the form shows them.
 * On success `invalidate` is refetched before `submit` resolves.
 */
export const useSecretMutation = <Input, Output>({ mutationFn, invalidate = [] }: SecretMutationOptions<Input, Output>) => {
    const queryClient = useQueryClient()
    const { mutateAsync, reset, isPending } = useMutation({
        mutationFn: (input: Input) => mutationFn(input),
        networkMode: 'always',
        meta: { suppressErrorToast: true },
        gcTime: 0,
        onSuccess: () => Promise.all(invalidate.map((queryKey) => queryClient.invalidateQueries({ queryKey }))),
    })

    const submit = async (input: Input) => {
        try {
            return await mutateAsync(input)
        } finally {
            reset()
        }
    }

    return { submit, isPending }
}
