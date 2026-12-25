'use client'

import { zodResolver } from '@hookform/resolvers/zod'
import { useQueryClient } from '@tanstack/react-query'
import { type FC, type SubmitEvent, useId, useState } from 'react'
import { createPortal } from 'react-dom'
import { useController, useForm, useFormState } from 'react-hook-form'
import { Input } from '@sharpening/core/components/input'
import { Textarea } from '@sharpening/core/components/textarea'
import { useUpdateMailAccount } from '@entities/gumyo/mail-account/mail-account.query'
import { MAIL_ACCOUNT_LIMIT, MAIL_ERROR_MESSAGE, type OwnMailAccount } from '@entities/gumyo/mail-account/mail-account.schema'
import { SAVE_BAR_LABELS, UNSAVED_CHANGES_LABELS } from '@shared/gumyo/constants/label'
import { getConsoleErrorMessage, isMissing } from '@shared/gumyo/lib/error-message'
import { CONSOLE_QUERY_KEY } from '@shared/gumyo/query/query-key'
import { formatKstTime } from '@shared/lib/date'
import { ActionAlert } from '@shared/ui/action-alert'
import { CharacterCount } from '@shared/ui/character-count'
import { FormField } from '@shared/ui/form-field'
import { preventComposingEnter } from '@shared/ui/prevent-composing-enter'
import { SaveBar, type SaveStatus } from '@shared/ui/save-bar'
import { Section } from '@shared/ui/section'
import { SwitchField } from '@shared/ui/switch-field'
import { UnsavedChangesGuard } from '@shared/ui/unsaved-changes-guard'
import {
    listAccountChanges,
    mailAccountSettingsSchema,
    type MailAccountSettingsValues,
    toShownAccountSettings,
} from '@widgets/gumyo/mail-account-detail/mail-account-settings-form.schema'

export type MailAccountSettingsFormProps = {
    account: Pick<OwnMailAccount, 'id' | 'displayName' | 'signature' | 'isActive'>
    /** Place of the save bar outside the scroll area. */
    bottomSlot: HTMLElement | null
}

const UNTOUCHED: MailAccountSettingsValues = { displayName: null, signature: null, isActive: null }
const FIELD_NAMES = ['displayName', 'signature', 'isActive'] as const

/** Name, signature and state of an own account. Only what changed is sent. Give it the account ID as `key`. */
export const MailAccountSettingsForm: FC<MailAccountSettingsFormProps> = ({ account, bottomSlot }) => {
    const [errorMessage, setErrorMessage] = useState<string | null>(null)
    const [savedTime, setSavedTime] = useState<string>()

    const id = useId()
    const queryClient = useQueryClient()
    const { control, getValues, handleSubmit, reset, setValue } = useForm<MailAccountSettingsValues>({
        resolver: zodResolver(mailAccountSettingsSchema),
        defaultValues: UNTOUCHED,
    })
    const { field: displayName } = useController({ control, name: 'displayName' })
    const { field: signature } = useController({ control, name: 'signature' })
    const { field: isActive } = useController({ control, name: 'isActive' })
    const { errors } = useFormState({ control })
    const { mutateAsync: updateAccount, isPending } = useUpdateMailAccount()

    const formId = `${id}-form`
    const nameId = `${id}-name`
    const signatureId = `${id}-signature`
    const values = { displayName: displayName.value, signature: signature.value, isActive: isActive.value }
    const shown = toShownAccountSettings(values, account)
    const isDirty = Object.values(listAccountChanges(values, account)).some((change) => change !== undefined)
    const isInvalid = Object.keys(errors).length > 0

    const clearResult = () => {
        setErrorMessage(null)
        setSavedTime(undefined)
    }

    const save = async (checked: MailAccountSettingsValues) => {
        const submitted = getValues()
        clearResult()
        try {
            await updateAccount({ id: account.id, changes: listAccountChanges(checked, account) })
            FIELD_NAMES.filter((name) => getValues(name) === submitted[name]).forEach((name) => setValue(name, null))
            setSavedTime(formatKstTime(new Date().toISOString()))
        } catch (error) {
            setErrorMessage(getConsoleErrorMessage(error, '저장하지 못했습니다. 잠시 뒤 다시 시도하세요.', MAIL_ERROR_MESSAGE))
            if (isMissing(error)) void queryClient.invalidateQueries({ queryKey: CONSOLE_QUERY_KEY.MAIL_ACCOUNTS.ALL })
        }
    }

    const handleFormSubmit = (event: SubmitEvent<HTMLFormElement>) => {
        event.preventDefault()
        if (!isPending && isDirty) void handleSubmit(save)()
    }

    const handleReset = () => {
        reset(UNTOUCHED)
        clearResult()
    }

    const getStatus = (): SaveStatus => {
        if (isPending) return 'saving'
        if (!isDirty) return savedTime ? 'saved' : 'clean'
        if (isInvalid) return 'invalid'

        return errorMessage === null ? 'dirty' : 'failed'
    }

    return (
        <Section title='계정 설정'>
            <form
                id={formId}
                noValidate
                onSubmit={handleFormSubmit}
                onChange={clearResult}
                onKeyDown={preventComposingEnter}
                className='flex min-w-0 flex-col gap-4 p-3.5'>
                <FormField label='이름' htmlFor={nameId} labelAside='선택' error={errors.displayName?.message}>
                    <Input
                        {...displayName}
                        id={nameId}
                        value={shown.displayName}
                        autoComplete='off'
                        aria-invalid={errors.displayName ? true : undefined}
                        aria-describedby={errors.displayName ? `${nameId}-error` : undefined}
                    />
                </FormField>
                <FormField
                    label='서명'
                    htmlFor={signatureId}
                    labelAside={<CharacterCount length={shown.signature.length} maxLength={MAIL_ACCOUNT_LIMIT.SIGNATURE} label='서명 글자 수' />}
                    error={errors.signature?.message}>
                    <Textarea
                        {...signature}
                        id={signatureId}
                        value={shown.signature}
                        rows={4}
                        aria-invalid={errors.signature ? true : undefined}
                        aria-describedby={errors.signature ? `${signatureId}-error` : undefined}
                        className='max-h-80'
                    />
                </FormField>
                <SwitchField
                    id={`${id}-active`}
                    label='계정 사용'
                    description='끄면 동기화와 발송이 멈춥니다.'
                    checked={shown.isActive}
                    onBlur={isActive.onBlur}
                    onCheckedChange={(nextIsActive) => {
                        isActive.onChange(nextIsActive)
                        clearResult()
                    }}
                />
                <div role='alert' className='empty:hidden'>
                    {errorMessage ? <ActionAlert variant='destructive' description={errorMessage} /> : null}
                </div>
            </form>
            {bottomSlot
                ? createPortal(
                      <SaveBar status={getStatus()} labels={SAVE_BAR_LABELS} savedTime={savedTime} formId={formId} onReset={handleReset} />,
                      bottomSlot,
                  )
                : null}
            <UnsavedChangesGuard isDirty={isDirty} labels={UNSAVED_CHANGES_LABELS} isHistoryGuarded />
        </Section>
    )
}
