'use client'

import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useTranslations } from 'next-intl'
import { useRouter } from 'next/navigation'
import { type ActionResult, runServerAction, unwrapActionResult } from '@shared/api/action-result'
import { translateError } from '@shared/trip/lib/translate-error'

type WelcomeMutationOptions<Values> = {
    /** Public path with its locale prefix, already checked with `resolveNextPath`. */
    nextPath: string
    action: (values: Values) => Promise<ActionResult<unknown>>
}

/** Sends a form of the welcome page and goes on to `nextPath`. It stays pending until that screen is there. */
export const useWelcomeMutation = <Values = void>({ nextPath, action }: WelcomeMutationOptions<Values>) => {
    const t = useTranslations()
    const router = useRouter()
    const queryClient = useQueryClient()
    const { error, isPending, isSuccess, mutate } = useMutation({
        networkMode: 'always',
        mutationFn: async (values: Values) => unwrapActionResult(await runServerAction(() => action(values))),
        onSuccess: () => {
            void queryClient.invalidateQueries()
            router.push(nextPath)
            router.refresh()
        },
    })

    return { errorMessage: error && translateError(t, error), isPending: isPending || isSuccess, send: mutate }
}
