'use client'

import { useLocale, useTranslations } from 'next-intl'
import type { FC } from 'react'
import { Button } from '@sharpening/core/components/button'
import { useSignUp } from '@entities/rbms/auth/auth.query'
import { useSignInErrorMessage } from '@entities/rbms/auth/use-sign-in-error-message'
import { NewAccountForm, type NewAccountValues } from '@features/rbms/auth/new-account-form'
import { SIGNED_UP_NAME_STORAGE_KEY } from '@features/rbms/auth/signed-up-name.constant'
import { writeStoredValue } from '@shared/hooks/use-stored-value'
import { getPathname, Link } from '@shared/i18n/navigation'
import { LOGIN_PATH, SETTINGS_PATH } from '@shared/rbms/constants/route'

export const Signup: FC = () => {
    const t = useTranslations('browse.auth')
    const locale = useLocale()
    const signUp = useSignUp()
    const { getRequestMessage } = useSignInErrorMessage()

    const handleSignUp = ({ id, password, email, name }: NewAccountValues) =>
        signUp.mutate(
            { id, password, email, name },
            {
                onSuccess: ({ user }) => {
                    writeStoredValue(SIGNED_UP_NAME_STORAGE_KEY, user.name)
                    window.location.replace(getPathname({ href: SETTINGS_PATH, locale }))
                },
            },
        )

    return (
        <div className='flex flex-col gap-4'>
            <NewAccountForm
                hasEmail
                submitLabel={t('signup')}
                errorMessage={signUp.error && getRequestMessage(signUp.error)}
                isPending={signUp.isPending || signUp.isSuccess}
                onSubmit={handleSignUp}
            />
            <Button asChild variant='ghost' size='lg'>
                <Link href={LOGIN_PATH}>{t('toLogin')}</Link>
            </Button>
        </div>
    )
}
