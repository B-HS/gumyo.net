'use client'

import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useTranslations } from 'next-intl'
import { useRouter } from 'next/navigation'
import type { FC } from 'react'
import { welcomeAction } from '@entities/trip/auth/welcome.action'
import type { WelcomeFormValues } from '@entities/trip/auth/welcome.validate'
import { WelcomeForm } from '@features/trip/auth/welcome-form'
import { runServerAction, unwrapActionResult } from '@shared/api/action-result'
import { PRIVACY_VERSION, TERMS_VERSION } from '@shared/trip/constants/legal'
import { translateError } from '@shared/trip/lib/translate-error'

export type WelcomeWidgetProps = {
    /** Public path with its locale prefix, already checked with `resolveNextPath`. */
    nextPath: string
}

export const WelcomeWidget: FC<WelcomeWidgetProps> = ({ nextPath }) => {
    const t = useTranslations()
    const router = useRouter()
    const queryClient = useQueryClient()
    const { error, isPending, isSuccess, mutate } = useMutation({
        networkMode: 'always',
        mutationFn: async ({ username }: WelcomeFormValues) =>
            unwrapActionResult(
                await runServerAction(() => welcomeAction({ username, termsVersion: TERMS_VERSION, privacyVersion: PRIVACY_VERSION })),
            ),
        onSuccess: () => {
            void queryClient.invalidateQueries()
            router.push(nextPath)
            router.refresh()
        },
    })

    return <WelcomeForm errorMessage={error && translateError(t, error)} isPending={isPending || isSuccess} onSubmit={(values) => mutate(values)} />
}
