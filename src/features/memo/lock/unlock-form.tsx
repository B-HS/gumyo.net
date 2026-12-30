'use client'

import { Lock } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { type FC, type SubmitEvent, useId, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@sharpening/core/components/button'
import { Input } from '@sharpening/core/components/input'
import type { MemoEncryption } from '@entities/memo/vault/vault.schema'
import { useVaultKeys } from '@features/memo/lock/use-vault-keys'
import { useMemoStore } from '@features/memo/memo-store/use-memo-store'
import { BusyButton } from '@shared/ui/busy-button'
import { FormField } from '@shared/ui/form-field'
import { ListSkeleton } from '@shared/ui/list-skeleton'
import { LoadError } from '@shared/ui/load-error'
import { PasswordInput } from '@shared/ui/password-input'
import { preventComposingEnter } from '@shared/ui/prevent-composing-enter'

type UnlockFormProps = {
    encryption: MemoEncryption
    /** Runs once the memo is open. */
    onOpen?: () => void
}

/** Stands in the place of a locked text. The password, or the recovery key, opens all locked memos of this tab. */
export const UnlockForm: FC<UnlockFormProps> = ({ encryption: { keyId }, onOpen }) => {
    const id = useId()
    const [secret, setSecret] = useState('')
    const [error, setError] = useState<string>()
    const [isRecovery, setIsRecovery] = useState(false)
    const [isPending, setIsPending] = useState(false)

    const t = useTranslations('memo')
    const { vault, getState } = useMemoStore()
    const { keys, isMissing, isFailed, retry } = useVaultKeys(keyId)

    if (isFailed)
        return (
            <LoadError
                title={t('lock.keysMissingTitle')}
                description={t('lock.keysMissingDescription')}
                retryLabel={t('retry')}
                onRetry={retry}
                className='p-0'
            />
        )
    if (isMissing) return <ListSkeleton label={t('bodyLabel')} count={1} />

    const key = keys?.find((found) => found.id === keyId)
    const isFormer = key?.isCurrent === false

    const switchWay = () => {
        setIsRecovery(!isRecovery)
        setSecret('')
        setError(undefined)
    }

    const findError = (isOpen: boolean) => {
        if (isOpen) return t('lock.otherPassword')
        return t(isRecovery ? 'lock.wrongCode' : 'lock.wrongPassword')
    }

    const handleSubmit = async (event: SubmitEvent<HTMLFormElement>) => {
        event.preventDefault()
        if (secret === '' || isPending) return
        setIsPending(true)
        const isOpen = await (isRecovery ? vault.recover(secret) : vault.open(secret))
        setIsPending(false)
        if (!getState().vault.openIds.has(keyId)) setError(findError(isOpen))
        else {
            if (isRecovery) toast(t('lock.recovered'))
            onOpen?.()
        }
    }

    const fieldProps = {
        'id': `${id}-secret`,
        'value': secret,
        'aria-invalid': error === undefined ? undefined : true,
        'aria-describedby': error === undefined ? undefined : `${id}-secret-error`,
        'onChange': ({ target: { value } }: { target: { value: string } }) => {
            setSecret(value)
            setError(undefined)
        },
    }

    return (
        <form
            noValidate
            data-slot='unlock-form'
            aria-label={t('lock.title')}
            onSubmit={(event) => void handleSubmit(event)}
            onKeyDown={preventComposingEnter}
            className='flex max-w-md flex-col gap-4 border border-border bg-card p-4'>
            <div className='flex items-start gap-2.5'>
                <Lock aria-hidden='true' className='mt-0.5 size-4 shrink-0 text-muted-foreground' />
                <div className='flex min-w-0 flex-col gap-1'>
                    <h2 className='text-sm leading-5 font-semibold'>{t('lock.title')}</h2>
                    <p className='text-xs leading-relaxed text-muted-foreground'>{t(isFormer ? 'lock.formerDescription' : 'lock.description')}</p>
                </div>
            </div>
            <FormField
                label={t(isRecovery ? 'lock.recoveryCode' : 'lock.password')}
                htmlFor={`${id}-secret`}
                hint={isRecovery ? t('lock.recoveryHint') : undefined}
                error={error}>
                {isRecovery ? (
                    <Input key='code' {...fieldProps} autoComplete='off' autoCapitalize='characters' spellCheck={false} className='font-mono' />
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
            {!isRecovery && error !== undefined && key?.hint ? (
                <p className='text-xs leading-relaxed wrap-anywhere text-muted-foreground'>{t('lock.hintIs', { hint: key.hint })}</p>
            ) : null}
            <div className='flex flex-wrap items-center justify-between gap-2'>
                <Button type='button' variant='ghost' size='sm' disabled={isPending} onClick={switchWay}>
                    {t(isRecovery ? 'lock.withPassword' : 'lock.withCode')}
                </Button>
                <BusyButton type='submit' disabled={secret === ''} isBusy={isPending} busyLabel={t('lock.opening')}>
                    {t('lock.open')}
                </BusyButton>
            </div>
        </form>
    )
}
