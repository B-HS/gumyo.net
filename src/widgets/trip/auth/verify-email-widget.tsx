'use client'

import { useLocale, useTranslations } from 'next-intl'
import { useState, type FC } from 'react'
import { type AuthFailure, getAuthErrorKey } from '@entities/auth/auth-error'
import { authClient } from '@entities/trip/auth/auth-client'
import { VerifyEmailPanel } from '@features/trip/auth/verify-email-panel'
import { VERIFY_EMAIL_DONE_PATH } from '@features/trip/auth/verify-email-path.constant'
import { getPathname } from '@shared/i18n/navigation'
import { toSameOriginUrl } from '@shared/lib/login-path'

const sendMail = async (email: string, callbackURL: string): Promise<AuthFailure | null> => {
    try {
        const { error } = await authClient.sendVerificationEmail({ email, callbackURL })
        return error ? { kind: 'response', code: error.code, status: error.status } : null
    } catch {
        return { kind: 'network' }
    }
}

export const VerifyEmailWidget: FC = () => {
    const [isPending, setIsPending] = useState(false)
    const [isSent, setIsSent] = useState(false)
    const [failure, setFailure] = useState<AuthFailure | null>(null)
    const t = useTranslations()
    const locale = useLocale()

    const handleSubmit = async (email: string) => {
        setIsPending(true)
        const result = await sendMail(email, toSameOriginUrl(getPathname({ href: VERIFY_EMAIL_DONE_PATH, locale })))
        setFailure(result)
        setIsSent(result === null)
        setIsPending(false)
    }

    return <VerifyEmailPanel errorMessage={failure && t(getAuthErrorKey(failure))} isPending={isPending} isSent={isSent} onSubmit={handleSubmit} />
}
