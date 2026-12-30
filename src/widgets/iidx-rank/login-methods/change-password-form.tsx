'use client'

import { useTranslations } from 'next-intl'
import type { ComponentProps, FC } from 'react'
import type { NewPassword } from '@entities/iidx-rank/account/account.dto'
import { NewPasswordForm } from '@features/auth/new-password-form'
import { createPasswordSchema } from '@features/iidx-rank/auth/create-password-schema'

type ChangePasswordFormProps = Pick<ComponentProps<typeof NewPasswordForm>, 'inputRef' | 'errorMessage' | 'isPending'> & {
    onSubmit: (input: NewPassword) => void
}

export const ChangePasswordForm: FC<ChangePasswordFormProps> = ({ onSubmit, ...props }) => {
    const t = useTranslations()
    const schema = createPasswordSchema({ tooShort: t('auth.passwordTooShort'), tooLong: t('auth.passwordTooLong') })

    return (
        <NewPasswordForm
            {...props}
            labels={{
                password: t('account.newPasswordLabel'),
                showPassword: t('auth.showPassword'),
                hidePassword: t('auth.hidePassword'),
                revokeOthers: t('account.revokeOthersLabel'),
                revokeOthersDescription: t('account.revokeOthersDescription'),
                submit: t('account.passwordSubmit'),
                submitting: t('common.saving'),
                cancel: t('ui.cancel'),
                failed: t('account.passwordFailed'),
            }}
            findPasswordError={(password) => schema.safeParse(password).error?.issues[0]?.message}
            onSubmit={({ password, shouldRevokeOthers }) => onSubmit({ password, revokeOthers: shouldRevokeOthers })}
        />
    )
}
