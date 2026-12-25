'use client'

import { useTranslations } from 'next-intl'
import { useSearchParams } from 'next/navigation'
import { type FC, useEffect } from 'react'
import { toast } from 'sonner'
import { getSocialAuthErrorKey } from '@entities/auth/auth-error'
import { SOCIAL_SIGN_IN_ERROR } from '@shared/iidx-rank/constants/auth'
import { updateSearchParams } from '@shared/lib/search-params'

const ERROR_TOAST_ID = 'social-sign-in-error'

/**
 * Tells why a social sign-in came back without a session. Only an address marked by our own sign-in request counts.
 */
export const SocialSignInErrorNotice: FC = () => {
    const t = useTranslations()
    const searchParams = useSearchParams()

    const { MARK_PARAM, MARK, CODE_PARAM, DESCRIPTION_PARAM } = SOCIAL_SIGN_IN_ERROR
    const errorCode = searchParams.get(MARK_PARAM) === MARK ? searchParams.get(CODE_PARAM) : null

    useEffect(() => {
        if (!errorCode) return

        toast.error(t(getSocialAuthErrorKey(errorCode)), { id: ERROR_TOAST_ID })
        updateSearchParams({ [MARK_PARAM]: null, [CODE_PARAM]: null, [DESCRIPTION_PARAM]: null })
    }, [errorCode, t, MARK_PARAM, CODE_PARAM, DESCRIPTION_PARAM])

    return null
}
