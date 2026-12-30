'use client'

import { useTranslations } from 'next-intl'
import { type FC, useId, useRef, useState } from 'react'
import { toast } from 'sonner'
import { Input } from '@sharpening/core/components/input'
import { Button } from '@sharpening/core/components/button'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@sharpening/core/components/dialog'
import type { MemoPage } from '@entities/memo/page/page.schema'
import { listClosedMemos } from '@entities/memo/vault/closed-memos'
import type { VaultKey } from '@entities/memo/vault/vault.schema'
import { EMPTY_PASSWORD, isPasswordReady, NewPasswordFields, NewVaultForm } from '@features/memo/lock/new-vault-form'
import { UnlockForm } from '@features/memo/lock/unlock-form'
import { useLockCommands } from '@features/memo/lock/use-lock-commands'
import { useVaultKeys } from '@features/memo/lock/use-vault-keys'
import { useMemoCommands } from '@features/memo/memo-commands/use-memo-commands'
import { useMemoState, useMemoStore } from '@features/memo/memo-store/use-memo-store'
import { usePageName } from '@features/memo/memo-store/use-page-name'
import { getErrorMessage } from '@shared/api/api-error'
import { BodyNotice } from '@features/memo/body-notice/body-notice'
import { DialogForm } from '@shared/ui/dialog-form'
import { FormField } from '@shared/ui/form-field'
import { LabeledProgress } from '@shared/ui/labeled-progress'
import { ListSkeleton } from '@shared/ui/list-skeleton'
import { LoadError } from '@shared/ui/load-error'
import { PasswordInput } from '@shared/ui/password-input'
import { SegmentedControl } from '@shared/ui/segmented-control'
import { SubmitDialog } from '@shared/ui/submit-dialog'
import type { MemoDialog } from '@widgets/memo/memo-dialogs/memo-dialog.type'

type LockDialogProps = { onOpenChange: (isOpen: boolean) => void }
type PageDialogProps = LockDialogProps & { page: MemoPage }

const LOSSES = ['history', 'search', 'backup'] as const

const findCurrent = (keys: readonly VaultKey[] | null) => keys?.find(({ isCurrent }) => isCurrent) ?? null

const useVaultErrors = () => {
    const t = useTranslations('memo')
    return (error: unknown) =>
        toast.error(
            getErrorMessage(
                error,
                {
                    NETWORK: t('lock.needsConnection'),
                    MEMO_SIGN_IN_AGAIN: t('lock.signInAgain'),
                    MEMO_VAULT_EXISTS: t('lock.changedElsewhere'),
                    MEMO_VAULT_NOT_FOUND: t('lock.changedElsewhere'),
                    MEMO_CONFLICT: t('lock.changedElsewhere'),
                },
                t('lock.passwordFailed'),
            ),
        )
}

/** What is lost when a memo is locked, said before it happens. */
const LockNotices: FC = () => {
    const t = useTranslations('memo')
    return (
        <ul className='flex list-disc flex-col gap-1.5 ps-4 text-xs leading-relaxed marker:text-muted-foreground'>
            {LOSSES.map((loss) => (
                <li key={loss}>{t(`lock.loses.${loss}`)}</li>
            ))}
        </ul>
    )
}

/** Locks a memo. The first time it asks for a password, and later only when the locked memos are closed. */
export const LockDialog: FC<PageDialogProps> = ({ page, onOpenChange }) => {
    const id = useId()
    const firstRef = useRef<HTMLInputElement>(null)
    const [password, setPassword] = useState('')
    const [isWrong, setIsWrong] = useState(false)
    const [percent, setPercent] = useState<number | null>(null)
    /** Stays when the new password is there, because the memo is locked in the same step. */
    const [isFirst, setIsFirst] = useState(false)

    const t = useTranslations('memo')
    const { vault } = useMemoStore()
    const { openIds } = useMemoState().vault
    const { lock } = useLockCommands()
    const { keys, isFailed, retry } = useVaultKeys()
    const getName = usePageName()
    const showError = useVaultErrors()

    const current = findCurrent(keys)
    const isOpen = current !== null && openIds.has(current.id)

    const handlePrepare = (newPassword: string, hint: string) => {
        setIsFirst(true)
        return vault.create(newPassword, hint)
    }

    const handleReady = async (commit: () => Promise<void>) => {
        try {
            await commit()
        } catch (error) {
            showError(error)
            return false
        }
        await lock(page, setPercent)
        return true
    }

    const handleLock = async () => {
        if (!isOpen) await vault.open(password)
        if (current !== null && !vault.isOpen(current.id)) {
            setIsWrong(true)
            return false
        }
        return lock(page, setPercent)
    }

    return (
        <SubmitDialog
            slot='lock-dialog'
            open
            title={t('lock.put')}
            description={getName(page)}
            initialFocusRef={firstRef}
            onOpenChange={onOpenChange}>
            {({ isPending, submit }) => {
                if (isFailed)
                    return (
                        <LoadError
                            title={t('lock.keysMissingTitle')}
                            description={t('lock.keysMissingDescription')}
                            retryLabel={t('retry')}
                            onRetry={retry}
                        />
                    )
                if (keys === null) return <ListSkeleton label={t('lock.put')} count={2} />
                if (current === null || isFirst)
                    return (
                        <NewVaultForm
                            firstRef={firstRef}
                            notices={<LockNotices />}
                            isPending={isPending}
                            prepare={handlePrepare}
                            onSubmit={submit}
                            onReady={handleReady}
                        />
                    )
                return (
                    <DialogForm
                        submitLabel={t('lock.submit')}
                        cancelLabel={t('cancel')}
                        busyLabel={t('lock.working')}
                        canSubmit={isOpen || password !== ''}
                        isPending={isPending}
                        onSubmit={() => submit(handleLock())}>
                        <div className='flex min-h-0 flex-col gap-5 overflow-y-auto p-4'>
                            <LockNotices />
                            {isOpen ? null : (
                                <FormField
                                    label={t('lock.password')}
                                    htmlFor={`${id}-password`}
                                    hint={isWrong && current?.hint ? t('lock.hintIs', { hint: current.hint }) : undefined}
                                    error={isWrong ? t('lock.wrongPassword') : undefined}>
                                    <PasswordInput
                                        ref={firstRef}
                                        id={`${id}-password`}
                                        autoComplete='current-password'
                                        showLabel={t('lock.showPassword')}
                                        hideLabel={t('lock.hidePassword')}
                                        aria-invalid={isWrong ? true : undefined}
                                        aria-describedby={isWrong ? `${id}-password-error` : undefined}
                                        value={password}
                                        onChange={(event) => {
                                            setPassword(event.target.value)
                                            setIsWrong(false)
                                        }}
                                    />
                                </FormField>
                            )}
                            {percent === null ? null : <LabeledProgress label={t('lock.encryptingFiles')} value={percent} />}
                        </div>
                    </DialogForm>
                )
            }}
        </SubmitDialog>
    )
}

/** Makes a locked memo one that the hub can read again. The memo is open when this is asked. */
export const RemoveLockDialog: FC<PageDialogProps> = ({ page, onOpenChange }) => {
    const firstRef = useRef<HTMLElement>(null)
    const [percent, setPercent] = useState<number | null>(null)

    const t = useTranslations('memo')
    const { removeLock } = useLockCommands()
    const getName = usePageName()

    return (
        <SubmitDialog
            slot='remove-lock-dialog'
            open
            title={t('lock.removeTitle', { name: getName(page) })}
            description={t('lock.removeDescription')}
            initialFocusRef={firstRef}
            onOpenChange={onOpenChange}>
            {({ isPending, submit }) => (
                <DialogForm
                    submitLabel={t('lock.remove')}
                    cancelLabel={t('cancel')}
                    busyLabel={t('lock.working')}
                    canSubmit
                    isPending={isPending}
                    onSubmit={() => submit(removeLock(page, setPercent))}>
                    {percent === null ? null : (
                        <div className='p-4'>
                            <LabeledProgress label={t('lock.decryptingFiles')} value={percent} />
                        </div>
                    )}
                </DialogForm>
            )}
        </SubmitDialog>
    )
}

/** Changes the password of all locked memos at once, for whoever has the old one or the recovery key. */
export const ChangeLockPasswordDialog: FC<LockDialogProps> = ({ onOpenChange }) => {
    const id = useId()
    const firstRef = useRef<HTMLInputElement>(null)
    const [proof, setProof] = useState<'password' | 'code'>('password')
    const [secret, setSecret] = useState('')
    const [isWrong, setIsWrong] = useState(false)
    const [value, setValue] = useState(EMPTY_PASSWORD)

    const t = useTranslations('memo')
    const { vault } = useMemoStore()
    const showError = useVaultErrors()

    const isCode = proof === 'code'

    const handleSubmit = async () => {
        try {
            const isDone = await vault.changePassword(isCode ? { recoveryCode: secret } : { password: secret }, value.password, value.hint.trim())
            setIsWrong(!isDone)
            if (isDone) toast.success(t('lock.passwordChanged'))
            return isDone
        } catch (error) {
            showError(error)
            return false
        }
    }

    const fieldProps = {
        'ref': firstRef,
        'id': `${id}-secret`,
        'value': secret,
        'aria-invalid': isWrong ? true : undefined,
        'aria-describedby': isWrong ? `${id}-secret-error` : undefined,
        'onChange': (event: { target: { value: string } }) => {
            setSecret(event.target.value)
            setIsWrong(false)
        },
    }

    return (
        <SubmitDialog
            slot='change-lock-password'
            open
            title={t('lock.change')}
            description={t('lock.changeDescription')}
            initialFocusRef={firstRef}
            onOpenChange={onOpenChange}>
            {({ isPending, submit }) => (
                <DialogForm
                    submitLabel={t('lock.changeSubmit')}
                    cancelLabel={t('cancel')}
                    busyLabel={t('lock.working')}
                    canSubmit={secret !== '' && isPasswordReady(value)}
                    isPending={isPending}
                    onSubmit={() => submit(handleSubmit())}>
                    <div className='flex min-h-0 flex-col gap-5 overflow-y-auto p-4'>
                        <SegmentedControl
                            aria-label={t('lock.proof')}
                            options={[
                                { value: 'password', label: t('lock.nowPassword') },
                                { value: 'code', label: t('lock.recoveryCode') },
                            ]}
                            value={proof}
                            onChange={(next) => {
                                setProof(next)
                                setSecret('')
                                setIsWrong(false)
                            }}
                            isFullWidth
                        />
                        <FormField
                            label={t(isCode ? 'lock.recoveryCode' : 'lock.nowPassword')}
                            htmlFor={`${id}-secret`}
                            error={isWrong ? t(isCode ? 'lock.wrongCode' : 'lock.wrongPassword') : undefined}>
                            {isCode ? (
                                <Input key='code' {...fieldProps} autoComplete='off' spellCheck={false} className='font-mono' />
                            ) : (
                                <PasswordInput
                                    key='password'
                                    {...fieldProps}
                                    autoComplete='current-password'
                                    showLabel={t('lock.showPassword')}
                                    hideLabel={t('lock.hidePassword')}
                                />
                            )}
                        </FormField>
                        <NewPasswordFields value={value} onChange={setValue} />
                    </div>
                </DialogForm>
            )}
        </SubmitDialog>
    )
}

/** Begins with another password when the old one and the recovery key are gone. What is locked already stays with the old one. */
export const ResetLockDialog: FC<LockDialogProps> = ({ onOpenChange }) => {
    const firstRef = useRef<HTMLInputElement>(null)

    const t = useTranslations('memo')
    const { vault } = useMemoStore()
    const showError = useVaultErrors()

    const handleReady = async (commit: () => Promise<void>) => {
        try {
            await commit()
            toast.success(t('lock.passwordChanged'))
            return true
        } catch (error) {
            showError(error)
            return false
        }
    }

    return (
        <SubmitDialog
            slot='reset-lock'
            open
            title={t('lock.reset')}
            description={t('lock.resetDescription')}
            initialFocusRef={firstRef}
            onOpenChange={onOpenChange}>
            {({ isPending, submit }) => (
                <NewVaultForm
                    firstRef={firstRef}
                    notices={<BodyNotice text={t('lock.resetNotice')} />}
                    isPending={isPending}
                    prepare={vault.reset}
                    onSubmit={submit}
                    onReady={handleReady}
                />
            )}
        </SubmitDialog>
    )
}

/** What the user can do with the password of the locked memos. */
export const LockSettingsDialog: FC<LockDialogProps & { onDialogOpen: (dialog: MemoDialog) => void }> = ({ onOpenChange, onDialogOpen }) => {
    const t = useTranslations('memo')
    const { pages } = useMemoState()
    const { keys, isFailed, retry } = useVaultKeys()

    const count = [...pages.values()].filter(({ encryption }) => encryption !== null).length

    const renderContent = () => {
        if (isFailed)
            return (
                <LoadError
                    title={t('lock.keysMissingTitle')}
                    description={t('lock.keysMissingDescription')}
                    retryLabel={t('retry')}
                    onRetry={retry}
                />
            )
        if (keys === null) return <ListSkeleton label={t('lock.settings')} count={2} />
        if (findCurrent(keys) === null) return <p className='p-4 text-xs leading-relaxed'>{t('lock.none')}</p>
        return (
            <div className='flex min-h-0 flex-col gap-5 overflow-y-auto p-4'>
                <p className='text-xs leading-relaxed text-muted-foreground'>{t('lock.count', { count })}</p>
                {(['change', 'reset'] as const).map((act) => (
                    <div key={act} className='flex items-center justify-between gap-4'>
                        <div className='flex min-w-0 flex-col gap-1'>
                            <p className='text-xs leading-4 font-medium'>{t(`lock.${act}`)}</p>
                            <p className='text-xs leading-relaxed text-muted-foreground'>{t(`lock.${act}Hint`)}</p>
                        </div>
                        <Button
                            type='button'
                            variant='outline'
                            size='sm'
                            aria-label={`${t(`lock.${act}`)}: ${t('settingsWebhooksOpen')}`}
                            onClick={() => onDialogOpen({ type: act === 'change' ? 'change-lock-password' : 'reset-lock' })}
                            className='shrink-0'>
                            {t('settingsWebhooksOpen')}
                        </Button>
                    </div>
                ))}
            </div>
        )
    }

    return (
        <Dialog open onOpenChange={onOpenChange}>
            <DialogContent data-slot='lock-settings'>
                <DialogHeader>
                    <DialogTitle>{t('lock.settings')}</DialogTitle>
                    <DialogDescription>{t('lock.settingsDescription')}</DialogDescription>
                </DialogHeader>
                {renderContent()}
            </DialogContent>
        </Dialog>
    )
}

/** Deletes locked memos for whoever can open them. */
export const RemoveLockedDialog: FC<LockDialogProps & { chosen: readonly MemoPage[] }> = ({ chosen, onOpenChange }) => {
    const t = useTranslations('memo')
    const { getState } = useMemoStore()
    const {
        pages,
        vault: { openIds },
    } = useMemoState()
    const { remove, removeMany } = useMemoCommands()
    const getName = usePageName()
    const closed = listClosedMemos(pages, chosen, openIds)[0]

    /** Some may have been locked with an earlier password, which is asked for next. */
    const handleOpen = () => {
        const { pages: current, vault } = getState()
        if (listClosedMemos(current, chosen, vault.openIds).length > 0) return
        const [first] = chosen
        if (chosen.length === 1 && first !== undefined) remove(first)
        else removeMany(chosen)
        onOpenChange(false)
    }

    return (
        <Dialog open onOpenChange={onOpenChange}>
            <DialogContent data-slot='remove-locked-dialog'>
                <DialogHeader>
                    <DialogTitle>{t('lock.deleteTitle')}</DialogTitle>
                    <DialogDescription>
                        {closed === undefined ? '' : `${getName(closed)} · `}
                        {t('lock.deleteDescription')}
                    </DialogDescription>
                </DialogHeader>
                <div className='p-4'>
                    {closed?.encryption ? <UnlockForm key={closed.encryption.keyId} encryption={closed.encryption} onOpen={handleOpen} /> : null}
                </div>
            </DialogContent>
        </Dialog>
    )
}
