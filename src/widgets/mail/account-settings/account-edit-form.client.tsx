'use client'
'use no memo'

import { useTranslations } from 'next-intl'
import { type FC, useId } from 'react'
import { Controller, useForm } from 'react-hook-form'
import { Button } from '@sharpening/core/components/button'
import { DialogFooter } from '@sharpening/core/components/dialog'
import { Input } from '@sharpening/core/components/input'
import { Textarea } from '@sharpening/core/components/textarea'
import type { MailboxAccount } from '@entities/mailbox/mailbox.schema'
import type { UpdateMailboxAccountParams } from '@entities/mailbox/mailbox.type'
import { FormField } from '@shared/ui/form-field'
import { ScrollFrame } from '@shared/ui/scroll-frame.client'
import { SwitchField } from '@shared/ui/switch-field'

const DISPLAY_NAME_MAX_LENGTH = 100
const SIGNATURE_MAX_LENGTH = 10000
const SIGNATURE_ROWS = 4

type AccountEditFormProps = {
    account: MailboxAccount
    onSubmit: (params: UpdateMailboxAccountParams) => void
    isSubmitting: boolean
}

const toNullable = (value: string) => (value.trim() ? value : null)

export const AccountEditForm: FC<AccountEditFormProps> = ({ account, onSubmit, isSubmitting }) => {
    const formId = useId()
    const t = useTranslations()
    const { control, handleSubmit, register } = useForm({
        defaultValues: { displayName: account.displayName ?? '', signature: account.signature ?? '', isActive: account.isActive },
    })

    const submitAccount = handleSubmit(({ displayName, signature, isActive }) =>
        onSubmit({ displayName: toNullable(displayName), signature: toNullable(signature), isActive }),
    )

    return (
        <>
            <form id={formId} onSubmit={submitAccount} className='flex min-h-0 flex-col'>
                <ScrollFrame contentClassName='flex flex-col gap-4 p-4'>
                    <FormField label={t('settings.accountId')} htmlFor='edit-accountId'>
                        <Input id='edit-accountId' value={account.email} disabled />
                    </FormField>
                    <FormField label={t('settings.displayName')} htmlFor='edit-displayName'>
                        <Input {...register('displayName')} id='edit-displayName' maxLength={DISPLAY_NAME_MAX_LENGTH} />
                    </FormField>
                    <FormField label={t('settings.signature')} htmlFor='edit-signature' hint={t('settings.signatureDesc')}>
                        <Textarea
                            {...register('signature')}
                            id='edit-signature'
                            rows={SIGNATURE_ROWS}
                            maxLength={SIGNATURE_MAX_LENGTH}
                            placeholder={t('settings.signaturePlaceholder')}
                            aria-describedby='edit-signature-hint'
                        />
                    </FormField>
                    <Controller
                        control={control}
                        name='isActive'
                        render={({ field: { value, onChange, ...field } }) => (
                            <SwitchField
                                {...field}
                                id='edit-isActive'
                                label={t('settings.isActive')}
                                description={t('settings.isActiveDesc')}
                                checked={value}
                                onCheckedChange={onChange}
                            />
                        )}
                    />
                </ScrollFrame>
            </form>
            <DialogFooter>
                <Button type='submit' size='sm' form={formId} disabled={isSubmitting}>
                    {isSubmitting ? t('common.saving') : t('ui.save')}
                </Button>
            </DialogFooter>
        </>
    )
}
