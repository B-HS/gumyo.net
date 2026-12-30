'use client'

import { useTranslations } from 'next-intl'
import { type FC, type MouseEvent, useRef, useState } from 'react'
import { toast } from 'sonner'
import { useSetAccountPassword, useUnlinkAccount } from '@entities/rbms/account/account.query'
import type { LinkedAccount, NewPasswordInput } from '@entities/rbms/account/account.schema'
import { isViewerChanged } from '@entities/rbms/auth/require-same-user'
import { isApiError } from '@shared/api/api-error'
import { SESSION_NOT_FRESH_ERROR_CODE } from '@shared/constants/hub-viewer'
import { useRouter } from '@shared/i18n/navigation'
import { useMutationErrorMessage } from '@shared/rbms/hooks/use-api-error-message'
import { BarButton } from '@shared/ui/bar-button'
import { ConfirmDialog } from '@shared/ui/confirm-dialog'
import { SubmitDialog } from '@shared/ui/submit-dialog'
import { GamePasswordForm } from '@widgets/rbms/settings/game-password-form'
import { RecentSignInDialog } from '@widgets/rbms/settings/recent-sign-in-dialog'

type GameAccountActionsProps = { userId: string; hubMark: string; account: LinkedAccount }

const SETTINGS_GATE_SELECTOR = '[data-slot=settings-gate]'

const isSignInExpired = (error: unknown) => isApiError(error) && error.code === SESSION_NOT_FRESH_ERROR_CODE

/**
 * Changes the password of the game account, or unlinks it. An account without a password cannot be unlinked, because nobody could sign in to it.
 * When the last sign-in with GitHub or Google is too old for the change, it asks to go through it again.
 */
export const GameAccountActions: FC<GameAccountActionsProps> = ({ userId, hubMark, account }) => {
    const passwordInputRef = useRef<HTMLInputElement>(null)
    const pressedButtonRef = useRef<HTMLButtonElement>(null)
    const gateRef = useRef<HTMLElement>(null)
    const [isPasswordOpen, setIsPasswordOpen] = useState(false)
    const [isUnlinkOpen, setIsUnlinkOpen] = useState(false)
    const [needsRecentSignIn, setNeedsRecentSignIn] = useState(false)

    const t = useTranslations('settings.gameAccount')
    const tShared = useTranslations('pages.shared')
    const router = useRouter()
    const getErrorMessage = useMutationErrorMessage()
    const setPassword = useSetAccountPassword({ userId, mark: hubMark })
    const unlinkAccount = useUnlinkAccount({ userId, mark: hubMark })

    const passwordLabel = t(account.has_password ? 'passwordChange' : 'passwordSet')

    const rememberButton = (button: HTMLButtonElement) => {
        pressedButtonRef.current = button
        gateRef.current = button.closest<HTMLElement>(SETTINGS_GATE_SELECTOR)
    }

    const returnFocus = (event: Event) => {
        event.preventDefault()
        const button = pressedButtonRef.current
        ;(button?.isConnected ? button : gateRef.current)?.focus()
    }

    const openPassword = ({ currentTarget }: MouseEvent<HTMLButtonElement>) => {
        rememberButton(currentTarget)
        setPassword.reset()
        setIsPasswordOpen(true)
    }

    const openUnlink = ({ currentTarget }: MouseEvent<HTMLButtonElement>) => {
        rememberButton(currentTarget)
        setIsUnlinkOpen(true)
    }

    const savePassword = async (input: NewPasswordInput) => {
        try {
            await setPassword.mutateAsync(input)
            setPassword.reset()
            toast.success(t('passwordChanged'))
            return true
        } catch (error) {
            if (!isSignInExpired(error)) return false
            setPassword.reset()
            setNeedsRecentSignIn(true)
            return true
        }
    }

    const unlink = async () => {
        try {
            await unlinkAccount.mutateAsync()
            toast.success(t('unlinked'))
            router.refresh()
        } catch (error) {
            if (isViewerChanged(error)) return router.refresh()
            if (isSignInExpired(error)) setNeedsRecentSignIn(true)
            else toast.error(getErrorMessage(error))
        }
    }

    return (
        <>
            <BarButton label={passwordLabel} onClick={openPassword} />
            {account.has_password && <BarButton label={t('unlink')} onClick={openUnlink} />}
            <SubmitDialog
                slot='game-password-dialog'
                open={isPasswordOpen}
                title={passwordLabel}
                description={t('passwordDescription')}
                initialFocusRef={passwordInputRef}
                onOpenChange={setIsPasswordOpen}>
                {({ isPending, submit }) => (
                    <GamePasswordForm
                        inputRef={passwordInputRef}
                        loginId={account.id}
                        errorMessage={setPassword.error && getErrorMessage(setPassword.error)}
                        isPending={isPending}
                        onSubmit={(input) => submit(savePassword(input))}
                    />
                )}
            </SubmitDialog>
            <ConfirmDialog
                open={isUnlinkOpen}
                title={t('unlinkTitle')}
                description={t('unlinkDescription', { id: account.id })}
                cancelLabel={tShared('cancel')}
                confirmLabel={t('unlink')}
                pendingLabel={t('unlinking')}
                onConfirm={unlink}
                onOpenChange={setIsUnlinkOpen}
                onCloseAutoFocus={returnFocus}
            />
            <RecentSignInDialog open={needsRecentSignIn} onOpenChange={setNeedsRecentSignIn} onCloseAutoFocus={returnFocus} />
        </>
    )
}
