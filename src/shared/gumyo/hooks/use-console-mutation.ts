'use client'

import { useQueryClient } from '@tanstack/react-query'
import { isNotFoundError } from '@shared/api/api-error'
import { useToastMutation } from '@shared/hooks/use-toast-mutation'

type ConsoleMutationOptions<Input, Output> = Parameters<typeof useToastMutation<Input, Output>>[0]

/** Options of a mutation hook that a screen may replace. An explicit `undefined` message turns that toast off. */
export type ConsoleMutationFeedback<Input, Output> = Partial<
    Pick<ConsoleMutationOptions<Input, Output>, 'successMessage' | 'toErrorMessage' | 'onSuccess'>
>

/** `useToastMutation` that also reads `invalidate` again when the target turns out to be gone, so the stale row leaves the list. */
export const useConsoleMutation = <Input = void, Output = unknown>({
    mutationFn,
    invalidate = [],
    ...options
}: ConsoleMutationOptions<Input, Output>) => {
    const queryClient = useQueryClient()

    return useToastMutation<Input, Output>({
        ...options,
        invalidate,
        mutationFn: async (input) => {
            try {
                return await mutationFn(input)
            } catch (error) {
                if (isNotFoundError(error)) void Promise.all(invalidate.map((queryKey) => queryClient.invalidateQueries({ queryKey })))
                throw error
            }
        },
    })
}
