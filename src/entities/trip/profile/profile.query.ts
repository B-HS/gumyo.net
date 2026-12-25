'use client'

import { useTranslations } from 'next-intl'
import { changeUsernameAction, updateProfileAction } from '@entities/trip/profile/profile.action'
import type { ProfileUpdateInput, UsernameChangeInput } from '@entities/trip/profile/profile.validate'
import { runServerAction, unwrapActionResult } from '@shared/api/action-result'
import { useToastMutation } from '@shared/hooks/use-toast-mutation'
import { translateError } from '@shared/trip/lib/translate-error'

export const useUpdateProfile = () => {
    const t = useTranslations()

    return useToastMutation({
        mutationFn: async (input: ProfileUpdateInput) => unwrapActionResult(await runServerAction(() => updateProfileAction(input))),
        successMessage: t('profile.toast.saved'),
        toErrorMessage: (error) => translateError(t, error),
    })
}

export const useChangeUsername = () => {
    const t = useTranslations()

    return useToastMutation({
        mutationFn: async (input: UsernameChangeInput) => unwrapActionResult(await runServerAction(() => changeUsernameAction(input))),
        successMessage: t('profile.toast.usernameChanged'),
        toErrorMessage: (error) => translateError(t, error),
    })
}
