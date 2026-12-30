'use client'

import { useTranslations } from 'next-intl'
import { type FC, useRef, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@sharpening/core/components/button'
import { getAccountErrorMessage, isSessionNotFresh, isViewerChanged } from '@entities/iidx-rank/account/account-error'
import type { NewPassword } from '@entities/iidx-rank/account/account.dto'
import { useChangePassword } from '@entities/iidx-rank/account/account.query'
import { LoginMethodRow } from '@features/iidx-rank/login-method-row/login-method-row'
import { SubmitDialog } from '@shared/ui/submit-dialog'
import { ChangePasswordForm } from '@widgets/iidx-rank/login-methods/change-password-form'
import { RecentSignInDialog } from '@widgets/iidx-rank/login-methods/recent-sign-in-dialog'

type PasswordMethodProps = {
    viewerId: string
    email: string | null
    hasPassword: boolean
    /** The `mark` of somebody who came from GitHub or Google. Only they can set another password. */
    hubMark: string | null
}

export const PasswordMethod: FC<PasswordMethodProps> = ({ viewerId, email, hasPassword, hubMark }) => {
    const inputRef = useRef<HTMLInputElement>(null)
    const [isOpen, setIsOpen] = useState(false)
    const [needsRecentSignIn, setNeedsRecentSignIn] = useState(false)

    const t = useTranslations()
    const changePassword = useChangePassword(viewerId, hubMark)

    const failure = changePassword.error && getAccountErrorMessage(changePassword.error)
    const label = t(hasPassword ? 'account.passwordChange' : 'account.passwordSet')

    const openForm = () => {
        changePassword.reset()
        setIsOpen(true)
    }

    const save = async (input: NewPassword) => {
        try {
            await changePassword.mutateAsync(input)
            changePassword.reset()
            toast.success(t('account.passwordSuccess'))
            return true
        } catch (error) {
            if (isViewerChanged(error)) {
                toast.error(t('auth.viewerChanged'))
                return true
            }
            if (!isSessionNotFresh(error)) return false
            setNeedsRecentSignIn(true)
            return true
        }
    }

    return (
        <LoginMethodRow
            title={t('account.passwordMethod')}
            value={email ?? t('account.methodUnused')}
            description={email !== null && !hasPassword ? t('account.passwordMissing') : undefined}>
            {hubMark !== null && email !== null ? (
                <Button type='button' variant='outline' size='sm' onClick={openForm}>
                    {label}
                </Button>
            ) : null}
            <SubmitDialog
                slot='change-password-dialog'
                open={isOpen}
                title={label}
                description={t('account.passwordDescription')}
                initialFocusRef={inputRef}
                onOpenChange={setIsOpen}>
                {({ isPending, submit }) => (
                    <ChangePasswordForm
                        inputRef={inputRef}
                        errorMessage={failure && t(failure.key, failure.values)}
                        isPending={isPending}
                        onSubmit={(input) => submit(save(input))}
                    />
                )}
            </SubmitDialog>
            <RecentSignInDialog open={needsRecentSignIn} onOpenChange={setNeedsRecentSignIn} />
        </LoginMethodRow>
    )
}
