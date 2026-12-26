'use client'

import { useTranslations } from 'next-intl'
import { type FC, useEffect } from 'react'
import { toast } from 'sonner'
import { SIGNED_UP_NAME_STORAGE_KEY } from '@features/rbms/auth/signed-up-name.constant'
import { readStoredValue, removeStoredValue } from '@shared/hooks/use-stored-value'

/** Says once who has signed up. The sign-up opens the next page as a new document, which would take a toast of its own page away. */
export const SignedUpNotice: FC = () => {
    const t = useTranslations('browse.auth')

    useEffect(() => {
        const timer = setTimeout(() => {
            const name = readStoredValue(SIGNED_UP_NAME_STORAGE_KEY)
            if (name === null) return
            removeStoredValue(SIGNED_UP_NAME_STORAGE_KEY)
            toast.success(t('signedUp', { name }))
        })

        return () => clearTimeout(timer)
    }, [t])

    return null
}
