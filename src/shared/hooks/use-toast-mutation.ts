'use client'

import { type QueryKey, useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'

type ToastMutationOptions<Input, Output> = {
    mutationFn: (input: Input) => Promise<Output>
    successMessage?: string | ((output: Output) => string)
    toErrorMessage?: (error: Error) => string | undefined
    invalidate?: readonly QueryKey[]
    refetchType?: 'active' | 'none'
    scope?: { id: string }
    /** Pass 0 when the input or the answer is a secret, so that the cache drops it as soon as the caller resets the finished request. */
    gcTime?: number
    onSuccess?: (output: Output, input: Input) => void | Promise<void>
}

/**
 * Runs the request, then refetches `invalidate`, then `onSuccess`, then shows the success toast, each after the previous one ends.
 * While offline the request fails at once instead of waiting for the connection.
 * Without `successMessage` a success shows no toast.
 * Without `toErrorMessage`, or when it returns `undefined`, a failure shows no toast, so the caller has to show it in the form.
 */
export const useToastMutation = <Input = void, Output = unknown>({
    mutationFn,
    successMessage,
    toErrorMessage,
    invalidate = [],
    refetchType = 'active',
    scope,
    gcTime,
    onSuccess,
}: ToastMutationOptions<Input, Output>) => {
    const queryClient = useQueryClient()

    return useMutation({
        mutationFn: (input: Input) => mutationFn(input),
        networkMode: 'always',
        scope,
        gcTime,
        onSuccess: async (output, input) => {
            await Promise.all(invalidate.map((queryKey) => queryClient.invalidateQueries({ queryKey, refetchType })))
            await onSuccess?.(output, input)
            if (successMessage === undefined) return
            toast.success(typeof successMessage === 'function' ? successMessage(output) : successMessage)
        },
        onError: (error) => {
            const message = toErrorMessage?.(error)
            if (message !== undefined) toast.error(message)
        },
    })
}
