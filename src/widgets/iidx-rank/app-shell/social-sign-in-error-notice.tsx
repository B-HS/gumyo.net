'use client'

import { useTranslations } from 'next-intl'
import { useSearchParams } from 'next/navigation'
import { type FC, useEffect } from 'react'
import { toast } from 'sonner'
import { getReturnErrorKey } from '@entities/iidx-rank/auth/sign-in-failure'
import { SIGN_IN_ERROR_PARAM } from '@shared/iidx-rank/constants/auth'
import { updateSearchParams } from '@shared/lib/search-params'

const ERROR_TOAST_ID = 'social-sign-in-error'

/**
 * Tells why a sign-in with GitHub or Google came back without a session. The code in the address is never shown itself.
 */
export const SocialSignInErrorNotice: FC = () => {
    const t = useTranslations()
    const errorCode = useSearchParams().get(SIGN_IN_ERROR_PARAM)

    useEffect(() => {
        if (!errorCode) return

        toast.error(t(getReturnErrorKey(errorCode)), { id: ERROR_TOAST_ID })
        updateSearchParams({ [SIGN_IN_ERROR_PARAM]: null })
    }, [errorCode, t])

    return null
}
