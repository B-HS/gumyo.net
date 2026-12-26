'use client'

import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import { z } from 'zod'
import { LoginForm, type LoginFormProps } from '@features/auth/login-form'
import { LOGIN_ID_MAX_LENGTH } from '@features/rbms/auth/account-limit.constant'
import { PASSWORD_MAX_LENGTH, PASSWORD_MIN_LENGTH } from '@shared/constants/auth'

type AccountLoginFormProps = Pick<LoginFormProps, 'errorMessage' | 'isPending' | 'isLocked'> & {
    submitLabel: string
    pendingLabel: string
    failureTitle: string
    onSubmit: (input: { id: string; password: string }) => void
}

/** Asks for the id and the password of a game account, to sign in with it or to link it. */
export const AccountLoginForm: FC<AccountLoginFormProps> = ({ submitLabel, pendingLabel, failureTitle, onSubmit, ...props }) => {
    const t = useTranslations('browse.auth')
    const schema = z.object({
        identifier: z
            .string()
            .min(1, t('errors.idRequired'))
            .max(LOGIN_ID_MAX_LENGTH, t('errors.idMax', { max: LOGIN_ID_MAX_LENGTH })),
        password: z
            .string()
            .min(PASSWORD_MIN_LENGTH, t('errors.passwordMin', { min: PASSWORD_MIN_LENGTH }))
            .max(PASSWORD_MAX_LENGTH, t('errors.passwordMax', { max: PASSWORD_MAX_LENGTH })),
    })

    return (
        <LoginForm
            {...props}
            schema={schema}
            identifierType='text'
            labels={{
                identifier: t('fields.id'),
                password: t('fields.password'),
                showPassword: t('showPassword'),
                hidePassword: t('hidePassword'),
                submit: submitLabel,
                submitting: pendingLabel,
                signInFailed: failureTitle,
            }}
            onSubmit={({ identifier, password }) => onSubmit({ id: identifier, password })}
        />
    )
}
