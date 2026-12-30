'use client'

import { useTranslations } from 'next-intl'
import type { ComponentProps, FC } from 'react'
import type { NewPasswordInput } from '@entities/rbms/account/account.schema'
import { NewPasswordForm } from '@features/auth/new-password-form'
import { PASSWORD_MAX_LENGTH, PASSWORD_MIN_LENGTH } from '@shared/constants/auth'

type GamePasswordFormProps = Pick<ComponentProps<typeof NewPasswordForm>, 'inputRef' | 'errorMessage' | 'isPending'> & {
    loginId: string
    onSubmit: (input: NewPasswordInput) => void
}

export const GamePasswordForm: FC<GamePasswordFormProps> = ({ loginId, onSubmit, ...props }) => {
    const t = useTranslations('settings.gameAccount')
    const tShared = useTranslations('pages.shared')

    const findPasswordError = (password: string) => {
        if ([...password].length < PASSWORD_MIN_LENGTH) return t('passwordTooShort', { min: PASSWORD_MIN_LENGTH })
        if (password.length > PASSWORD_MAX_LENGTH) return t('passwordTooLong', { max: PASSWORD_MAX_LENGTH })
        return undefined
    }

    return (
        <NewPasswordForm
            {...props}
            username={loginId}
            labels={{
                password: t('newPassword'),
                showPassword: t('showPassword'),
                hidePassword: t('hidePassword'),
                revokeOthers: t('revokeOthers'),
                revokeOthersDescription: t('revokeOthersDescription'),
                submit: t('passwordSubmit'),
                submitting: t('passwordSaving'),
                cancel: tShared('cancel'),
                failed: t('passwordFailed'),
            }}
            findPasswordError={findPasswordError}
            onSubmit={({ password, shouldRevokeOthers }) => onSubmit({ password, revoke_others: shouldRevokeOthers })}
        />
    )
}
