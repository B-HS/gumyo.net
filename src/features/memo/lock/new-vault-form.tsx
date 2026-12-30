'use client'

import { useTranslations } from 'next-intl'
import { type FC, type ReactNode, type RefObject, useId, useState } from 'react'
import { Button } from '@sharpening/core/components/button'
import { HINT_MAX_LENGTH, PASSWORD_MIN_LENGTH } from '@entities/memo/vault/vault.schema'
import { copyText } from '@shared/lib/copy-text'
import { downloadBlob } from '@shared/lib/download-blob'
import { CheckboxField } from '@shared/ui/checkbox-field'
import { DialogForm } from '@shared/ui/dialog-form'
import { FormField } from '@shared/ui/form-field'
import { Input } from '@sharpening/core/components/input'
import { PasswordInput } from '@shared/ui/password-input'
import { ScrollFrame } from '@shared/ui/scroll-frame.client'

export type NewPassword = { password: string; hint: string }

type NewPasswordFieldsProps = {
    firstRef?: RefObject<HTMLInputElement | null>
    value: NewPassword & { again: string }
    onChange: (value: NewPassword & { again: string }) => void
}

export const EMPTY_PASSWORD = { password: '', again: '', hint: '' }

export const isPasswordReady = ({ password, again, hint }: typeof EMPTY_PASSWORD) =>
    password.length >= PASSWORD_MIN_LENGTH && password === again && !hint.includes(password)

/** A password that was typed twice, and a hint that must not give it away. */
export const NewPasswordFields: FC<NewPasswordFieldsProps> = ({ firstRef, value, onChange }) => {
    const id = useId()
    const t = useTranslations('memo')

    const { password, again, hint } = value
    const labels = { showLabel: t('lock.showPassword'), hideLabel: t('lock.hidePassword') }
    const isShort = again !== '' && password.length < PASSWORD_MIN_LENGTH
    const isOther = again !== '' && !password.startsWith(again)
    const isGivenAway = password !== '' && hint.includes(password)

    return (
        <>
            <FormField
                label={t('lock.newPassword')}
                htmlFor={`${id}-password`}
                hint={t('lock.passwordRule', { count: PASSWORD_MIN_LENGTH })}
                error={isShort ? t('lock.passwordShort', { count: PASSWORD_MIN_LENGTH }) : undefined}>
                <PasswordInput
                    {...labels}
                    ref={firstRef}
                    id={`${id}-password`}
                    autoComplete='new-password'
                    aria-describedby={isShort ? `${id}-password-hint ${id}-password-error` : `${id}-password-hint`}
                    aria-invalid={isShort ? true : undefined}
                    value={password}
                    onChange={(event) => onChange({ ...value, password: event.target.value })}
                />
            </FormField>
            <FormField label={t('lock.passwordAgain')} htmlFor={`${id}-again`} error={isOther ? t('lock.passwordOther') : undefined}>
                <PasswordInput
                    {...labels}
                    id={`${id}-again`}
                    autoComplete='new-password'
                    aria-describedby={isOther ? `${id}-again-error` : undefined}
                    aria-invalid={isOther ? true : undefined}
                    value={again}
                    onChange={(event) => onChange({ ...value, again: event.target.value })}
                />
            </FormField>
            <FormField
                label={t('lock.hint')}
                htmlFor={`${id}-hint`}
                hint={t('lock.hintRule')}
                error={isGivenAway ? t('lock.hintIsPassword') : undefined}>
                <Input
                    id={`${id}-hint`}
                    autoComplete='off'
                    maxLength={HINT_MAX_LENGTH}
                    aria-describedby={`${id}-hint-hint`}
                    aria-invalid={isGivenAway ? true : undefined}
                    value={hint}
                    onChange={(event) => onChange({ ...value, hint: event.target.value })}
                />
            </FormField>
        </>
    )
}

type NewVaultFormProps = {
    firstRef: RefObject<HTMLInputElement | null>
    /** What the user should know before. */
    notices: ReactNode
    isPending: boolean
    prepare: (password: string, hint: string) => Promise<{ recoveryCode: string; commit: () => Promise<void> }>
    onSubmit: (request: Promise<boolean>) => void
    /** Keeps the new password with the hub and does what comes after. Resolves to whether the dialog may close. */
    onReady: (commit: () => Promise<void>) => Promise<boolean>
}

/** Asks for a new password and then shows the recovery key. Nothing is locked before the user says that the key is in a safe place. */
export const NewVaultForm: FC<NewVaultFormProps> = ({ firstRef, notices, isPending, prepare, onSubmit, onReady }) => {
    const [value, setValue] = useState(EMPTY_PASSWORD)
    const [prepared, setPrepared] = useState<Awaited<ReturnType<typeof prepare>> | null>(null)
    const [isKept, setIsKept] = useState(false)

    const t = useTranslations('memo')

    const handlePrepare = async () => {
        setPrepared(await prepare(value.password, value.hint.trim()))
        return false
    }

    if (prepared === null)
        return (
            <DialogForm
                submitLabel={t('lock.next')}
                cancelLabel={t('cancel')}
                busyLabel={t('lock.preparing')}
                canSubmit={isPasswordReady(value)}
                isPending={isPending}
                onSubmit={() => onSubmit(handlePrepare())}>
                <ScrollFrame contentClassName='flex flex-col gap-5 p-4'>
                    {notices}
                    <NewPasswordFields firstRef={firstRef} value={value} onChange={setValue} />
                </ScrollFrame>
            </DialogForm>
        )

    const { recoveryCode, commit } = prepared

    return (
        <DialogForm
            submitLabel={t('lock.finish')}
            cancelLabel={t('cancel')}
            busyLabel={t('lock.working')}
            canSubmit={isKept}
            isPending={isPending}
            onSubmit={() => onSubmit(onReady(commit))}>
            <ScrollFrame contentClassName='flex flex-col gap-4 p-4'>
                <p className='text-xs leading-relaxed'>{t('lock.recoveryDescription')}</p>
                <code
                    translate='no'
                    aria-label={t('lock.recoveryCode')}
                    className='block border border-border bg-muted/40 px-2.5 py-2 font-mono text-xs leading-5 wrap-anywhere select-all'>
                    {recoveryCode}
                </code>
                <div className='flex flex-wrap gap-2'>
                    <Button
                        type='button'
                        variant='outline'
                        size='sm'
                        onClick={() => void copyText(recoveryCode, { success: t('lock.codeCopied'), error: t('lock.codeCopyFailed') })}>
                        {t('lock.codeCopy')}
                    </Button>
                    <Button
                        type='button'
                        variant='outline'
                        size='sm'
                        onClick={() => downloadBlob(new Blob([`${recoveryCode}\n`], { type: 'text/plain' }), `${t('lock.recoveryCode')}.txt`)}>
                        {t('lock.codeDownload')}
                    </Button>
                </div>
                <CheckboxField label={t('lock.codeKept')} checked={isKept} disabled={isPending} onCheckedChange={setIsKept} />
            </ScrollFrame>
        </DialogForm>
    )
}
