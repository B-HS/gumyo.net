'use client'

import { useTranslations } from 'next-intl'
import { changeUsernameAction, updateProfileAction } from '@entities/trip/profile/profile.action'
import type { ProfileUpdateInput, UsernameChangeInput } from '@entities/trip/profile/profile.validate'
import { callServerAction } from '@shared/api/action-result'
import { useToastMutation } from '@shared/hooks/use-toast-mutation'
import { translateError } from '@shared/trip/lib/translate-error'

export const useUpdateProfile = () => {
    const t = useTranslations()

    return useToastMutation({
        mutationFn: (input: ProfileUpdateInput) => callServerAction(() => updateProfileAction(input)),
        successMessage: t('profile.toast.saved'),
        toErrorMessage: (error) => translateError(t, error),
    })
}

export const useChangeUsername = () => {
    const t = useTranslations()

    return useToastMutation({
        mutationFn: (input: UsernameChangeInput) => callServerAction(() => changeUsernameAction(input)),
        successMessage: t('profile.toast.usernameChanged'),
        toErrorMessage: (error) => translateError(t, error),
    })
}
