'use client'

import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useTranslations } from 'next-intl'
import { useRouter } from 'next/navigation'
import { toast } from 'sonner'
import { authClient } from '@entities/auth/auth-client'
import { sessionQueryOptions } from '@entities/auth/session.query'
import type { ProfileFormValues } from '@features/storage/profile-form/profile-form.schema'
import { ApiError, isApiError } from '@shared/api/api-error'
import { HTTP_STATUS } from '@shared/constants/http-status'
import { createLoginHref } from '@shared/lib/login-path'
import { MY_PAGE_PATH } from '@shared/storage/constants/site'

export const useSaveProfile = () => {
    const t = useTranslations()
    const router = useRouter()
    const queryClient = useQueryClient()

    const refreshSession = () => queryClient.invalidateQueries({ queryKey: sessionQueryOptions().queryKey })

    const { mutateAsync } = useMutation({
        networkMode: 'always',
        mutationFn: async ({ name }: ProfileFormValues) => {
            const { error } = await authClient.updateUser({ name })
            if (error) throw new ApiError('INTERNAL_ERROR', error.message, { status: error.status })
        },
        onSuccess: async () => {
            await refreshSession()
            toast.success(t('profileNameSaved'))
        },
        onError: (error) => {
            if (isApiError(error) && error.status === HTTP_STATUS.UNAUTHORIZED) {
                void refreshSession()
                router.replace(createLoginHref(MY_PAGE_PATH))
                return
            }
            toast.error(t('saveFailed'))
        },
    })

    return async (values: ProfileFormValues) => {
        try {
            await mutateAsync(values)
            return true
        } catch {
            return false
        }
    }
}
