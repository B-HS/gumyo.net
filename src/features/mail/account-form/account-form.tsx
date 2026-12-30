'use client'
'use no memo'

import { zodResolver } from '@hookform/resolvers/zod'
import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import { Controller, useForm } from 'react-hook-form'
import { z } from 'zod'
import { Button } from '@sharpening/core/components/button'
import { Input } from '@sharpening/core/components/input'
import { NativeSelect } from '@sharpening/core/components/native-select'
import type { MailboxAccount } from '@entities/mailbox/mailbox.schema'
import type { CreateImapAccountParams } from '@entities/mailbox/mailbox.type'
import { FormField } from '@shared/ui/form-field'
import { getFormControlProps } from '@shared/ui/get-form-control-props'
import { SwitchField } from '@shared/ui/switch-field'

const IMAP_PROVIDERS = ['imap', 'naver', 'daum'] as const
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const PORT_MIN = 1
const PORT_MAX = 65535
const DISPLAY_NAME_MAX_LENGTH = 100
const HOST_PORT_GRID_CLASS = 'grid grid-cols-1 gap-4 sm:grid-cols-[1fr_7rem]'

const PROVIDER_PRESETS = {
    imap: { imapHost: '', imapPort: '993', smtpHost: '', smtpPort: '587', imapTls: true, smtpTls: true },
    naver: { imapHost: 'imap.naver.com', imapPort: '993', smtpHost: 'smtp.naver.com', smtpPort: '587', imapTls: true, smtpTls: true },
    daum: { imapHost: 'imap.daum.net', imapPort: '993', smtpHost: 'smtp.daum.net', smtpPort: '465', imapTls: true, smtpTls: true },
}

const providerSchema = z.enum(IMAP_PROVIDERS)

const isValidPort = (value: string) => {
    const port = Number(value)
    return Number.isInteger(port) && port >= PORT_MIN && port <= PORT_MAX
}

const createAccountSchema = ({ invalidEmail, hostRequired, invalidPort }: Record<'invalidEmail' | 'hostRequired' | 'invalidPort', string>) =>
    z
        .object({
            provider: providerSchema,
            email: z.string().trim().regex(EMAIL_REGEX, invalidEmail),
            username: z.string(),
            displayName: z.string(),
            password: z.string(),
            imapHost: z.string().trim(),
            imapPort: z.string().refine(isValidPort, invalidPort),
            imapTls: z.boolean(),
            smtpHost: z.string().trim(),
            smtpPort: z.string().refine(isValidPort, invalidPort),
            smtpTls: z.boolean(),
        })
        .refine(({ provider, imapHost }) => provider !== 'imap' || imapHost !== '', { path: ['imapHost'], message: hostRequired })
        .refine(({ provider, smtpHost }) => provider !== 'imap' || smtpHost !== '', { path: ['smtpHost'], message: hostRequired })

type AccountValues = z.infer<ReturnType<typeof createAccountSchema>>

type AccountFormProps = {
    onSubmit: (params: CreateImapAccountParams) => void
    account?: MailboxAccount
    isSubmitting?: boolean
    id?: string
    hasSubmitButton?: boolean
}

export const AccountForm: FC<AccountFormProps> = ({ onSubmit, account, isSubmitting = false, id, hasSubmitButton = true }) => {
    const t = useTranslations()
    const initialProvider = providerSchema.catch('imap').parse(account?.provider)
    const { control, formState, handleSubmit, register, setValue } = useForm({
        resolver: zodResolver(
            createAccountSchema({
                invalidEmail: t('settings.invalidEmail'),
                hostRequired: t('settings.hostRequired'),
                invalidPort: t('settings.invalidPort'),
            }),
        ),
        defaultValues: {
            provider: initialProvider,
            email: account?.email ?? '',
            username: '',
            displayName: account?.displayName ?? '',
            password: '',
            ...PROVIDER_PRESETS[initialProvider],
        },
        reValidateMode: 'onSubmit',
    })
    const { errors } = formState

    const applyProvider = (value: string) => {
        const { data: provider } = providerSchema.safeParse(value)
        if (provider === undefined) return

        const preset = PROVIDER_PRESETS[provider]
        setValue('imapHost', preset.imapHost)
        setValue('imapPort', preset.imapPort)
        setValue('imapTls', preset.imapTls)
        setValue('smtpHost', preset.smtpHost)
        setValue('smtpPort', preset.smtpPort)
        setValue('smtpTls', preset.smtpTls)
    }

    const submitAccount = ({ username, password, displayName, imapHost, imapPort, smtpHost, smtpPort, ...values }: AccountValues) =>
        onSubmit({
            ...values,
            displayName: displayName || undefined,
            credentials: { username: username || undefined, password },
            imapHost: imapHost || undefined,
            imapPort: Number(imapPort),
            smtpHost: smtpHost || undefined,
            smtpPort: Number(smtpPort),
        })

    const getSubmitLabel = () => {
        if (isSubmitting) return t('common.saving')
        if (account) return t('settings.editAccount')
        return t('settings.addAccount')
    }

    return (
        <form id={id} onSubmit={handleSubmit(submitAccount)} className='flex flex-col gap-4'>
            <FormField label={t('settings.provider')} htmlFor='provider'>
                <NativeSelect {...register('provider', { onChange: ({ target }) => applyProvider(target.value) })} id='provider'>
                    <option value='imap'>{t('settings.customImap')}</option>
                    <option value='naver'>{t('settings.providerNaver')}</option>
                    <option value='daum'>{t('settings.providerDaum')}</option>
                </NativeSelect>
            </FormField>

            <FormField label={t('settings.accountId')} htmlFor='email' error={errors.email?.message}>
                <Input
                    {...register('email')}
                    {...getFormControlProps({ id: 'email', error: errors.email })}
                    type='text'
                    placeholder={t('settings.accountIdPlaceholder')}
                />
            </FormField>

            <FormField label={t('settings.username')} htmlFor='username'>
                <Input {...register('username')} id='username' type='text' placeholder={t('settings.usernamePlaceholder')} />
            </FormField>

            <FormField label={t('settings.displayName')} htmlFor='displayName'>
                <Input {...register('displayName')} id='displayName' maxLength={DISPLAY_NAME_MAX_LENGTH} />
            </FormField>

            <FormField label={t('mail.appPassword')} htmlFor='password'>
                <Input {...register('password')} id='password' type='password' required />
            </FormField>

            <div className={HOST_PORT_GRID_CLASS}>
                <FormField label={t('settings.imapHost')} htmlFor='imapHost' error={errors.imapHost?.message}>
                    <Input {...register('imapHost')} {...getFormControlProps({ id: 'imapHost', error: errors.imapHost })} />
                </FormField>
                <FormField label={t('settings.imapPort')} htmlFor='imapPort' error={errors.imapPort?.message}>
                    <Input
                        {...register('imapPort')}
                        {...getFormControlProps({ id: 'imapPort', error: errors.imapPort })}
                        inputMode='numeric'
                        className='tabular-nums'
                    />
                </FormField>
            </div>
            <Controller
                control={control}
                name='imapTls'
                render={({ field: { value, onChange, ...field } }) => (
                    <SwitchField {...field} id='imapTls' label={t('settings.imapTls')} checked={value} onCheckedChange={onChange} />
                )}
            />

            <div className={HOST_PORT_GRID_CLASS}>
                <FormField label={t('settings.smtpHost')} htmlFor='smtpHost' error={errors.smtpHost?.message}>
                    <Input {...register('smtpHost')} {...getFormControlProps({ id: 'smtpHost', error: errors.smtpHost })} />
                </FormField>
                <FormField label={t('settings.smtpPort')} htmlFor='smtpPort' error={errors.smtpPort?.message}>
                    <Input
                        {...register('smtpPort')}
                        {...getFormControlProps({ id: 'smtpPort', error: errors.smtpPort })}
                        inputMode='numeric'
                        className='tabular-nums'
                    />
                </FormField>
            </div>
            <Controller
                control={control}
                name='smtpTls'
                render={({ field: { value, onChange, ...field } }) => (
                    <SwitchField {...field} id='smtpTls' label={t('settings.smtpTls')} checked={value} onCheckedChange={onChange} />
                )}
            />

            {hasSubmitButton ? (
                <div className='flex justify-end'>
                    <Button type='submit' disabled={isSubmitting}>
                        {getSubmitLabel()}
                    </Button>
                </div>
            ) : null}
        </form>
    )
}
