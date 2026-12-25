'use client'

import { useQueryClient } from '@tanstack/react-query'
import { useLocale, useTranslations } from 'next-intl'
import { useState, type FC } from 'react'
import { z } from 'zod'
import { type AuthFailure, getAuthErrorKey } from '@entities/auth/auth-error'
import type { SignupFormValues } from '@entities/trip/auth/auth.validate'
import { SignupForm } from '@features/trip/auth/signup-form'
import { VERIFY_EMAIL_DONE_PATH, VERIFY_EMAIL_SENT_PATH } from '@features/trip/auth/verify-email-path.constant'
import { sendBrowserRequest } from '@shared/api/client-fetch'
import { createRequestInit } from '@shared/api/create-request-init'
import { getPathname, useRouter } from '@shared/i18n/navigation'
import { toSameOriginUrl } from '@shared/lib/login-path'
import { PRIVACY_VERSION, TERMS_VERSION } from '@shared/trip/constants/legal'
import { HOME_PATH } from '@shared/trip/constants/route'

type SignUpResult = { failure: AuthFailure } | { failure: null; verificationRequired: boolean }

const SIGN_UP_URL = '/api/auth/sign-up'

const responseSchema = z.object({ code: z.string().optional(), verificationRequired: z.boolean().default(false) })

const signUp = async ({ username, email, password }: SignupFormValues, callbackURL: string): Promise<SignUpResult> => {
    try {
        const response = await sendBrowserRequest(
            SIGN_UP_URL,
            createRequestInit({
                method: 'POST',
                body: {
                    email,
                    password,
                    username,
                    displayUsername: username,
                    callbackURL,
                    termsVersion: TERMS_VERSION,
                    privacyVersion: PRIVACY_VERSION,
                },
            }),
        )
        const { data } = responseSchema.safeParse(await response.json().catch(() => null))
        if (!response.ok || !data) return { failure: { kind: 'response', code: data?.code, status: response.status } }

        return { failure: null, verificationRequired: data.verificationRequired }
    } catch {
        return { failure: { kind: 'network' } }
    }
}

export const SignupWidget: FC = () => {
    const [isPending, setIsPending] = useState(false)
    const [failure, setFailure] = useState<AuthFailure | null>(null)
    const t = useTranslations()
    const locale = useLocale()
    const router = useRouter()
    const queryClient = useQueryClient()

    const handleSubmit = async (values: SignupFormValues) => {
        setFailure(null)
        setIsPending(true)

        const result = await signUp(values, toSameOriginUrl(getPathname({ href: VERIFY_EMAIL_DONE_PATH, locale })))
        if (result.failure) {
            setFailure(result.failure)
            setIsPending(false)
            return
        }

        void queryClient.invalidateQueries()
        router.push(result.verificationRequired ? VERIFY_EMAIL_SENT_PATH : HOME_PATH)
        router.refresh()
    }

    return <SignupForm errorMessage={failure && t(getAuthErrorKey(failure))} isPending={isPending} onSubmit={handleSubmit} />
}
