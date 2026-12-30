'use client'

import { useTranslations } from 'next-intl'
import { useEffect, useState, type FC, type SubmitEvent } from 'react'
import { Input } from '@sharpening/core/components/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@sharpening/core/components/select'
import { cn } from '@sharpening/core/lib/cn'
import type { EmailAddress, MailboxAccount } from '@entities/mailbox/mailbox.schema'
import type { SendMailParams } from '@entities/mailbox/mailbox.type'
import { ComposeActionBar } from '@features/mail/compose-fields/compose-action-bar'
import { ComposeFieldRow } from '@features/mail/compose-fields/compose-field-row'
import { RecipientRows } from '@features/mail/compose-fields/recipient-rows'
import { UploadList } from '@features/mail/compose-fields/upload-list'
import { MailEditor } from '@features/mail/mail-editor/mail-editor'
import { renderEmailHtml } from '@shared/mail/lib/email-html'
import { useMailComposer } from '@widgets/mail/compose-form/use-mail-composer'

export type ComposeDraftValues = {
    accountId: number
    to: EmailAddress[]
    cc: EmailAddress[]
    bcc: EmailAddress[]
    subject: string
    bodyHtml: string
}

export type DraftStatus = 'idle' | 'saving' | 'saved' | 'error'

const DRAFT_STATUS_MESSAGE_KEYS = {
    saving: 'mail.draftSaving',
    saved: 'mail.draftSaved',
    error: 'mail.draftSaveFailed',
} as const

export type ComposeFormProps = {
    onSubmit: (params: SendMailParams) => void
    accounts: MailboxAccount[]
    defaultAccountId: number
    isSubmitting?: boolean
    className?: string
    defaultValues?: {
        to?: EmailAddress[]
        cc?: EmailAddress[]
        bcc?: EmailAddress[]
        subject?: string
        body?: string
    }
    draftStatus?: DraftStatus
    onDraftValuesChange?: (values: ComposeDraftValues) => void
    /** Hands over what deletes the uploads of a message that is not sent. The pictures of the body stay unless `hasDraft` is false, which means that no draft can hold them. */
    onCleanup?: (cleanup: (options?: { hasDraft?: boolean }) => void) => void
    resolveSignatureHtml?: (accountId: number) => string
}

export const ComposeForm: FC<ComposeFormProps> = ({
    onSubmit,
    accounts,
    defaultAccountId,
    isSubmitting,
    className,
    defaultValues,
    draftStatus,
    onDraftValuesChange,
    onCleanup,
    resolveSignatureHtml,
}) => {
    const [selectedAccountId, setSelectedAccountId] = useState(defaultAccountId)
    const [subject, setSubject] = useState(defaultValues?.subject ?? '')
    const [replacementBody, setReplacementBody] = useState<string | undefined>(undefined)
    const {
        recipients,
        bodyHtml,
        setBodyHtml,
        isSubmitDisabled,
        submitMail,
        cleanup,
        recipientProps,
        uploadProps,
        handleImageUpload,
        handleAttachmentSelect,
    } = useMailComposer({
        defaultRecipients: { to: defaultValues?.to ?? [], cc: defaultValues?.cc ?? [], bcc: defaultValues?.bcc ?? [] },
        defaultBody: defaultValues?.body,
        isSubmitting,
    })
    const t = useTranslations()
    const { to, cc, bcc } = recipients

    const draftStatusLabel = draftStatus && draftStatus !== 'idle' ? t(DRAFT_STATUS_MESSAGE_KEYS[draftStatus]) : undefined

    const handleAccountChange = (value: string) => {
        const nextAccountId = Number(value)
        setSelectedAccountId(nextAccountId)
        if (!resolveSignatureHtml || bodyHtml !== resolveSignatureHtml(selectedAccountId)) return
        const nextSignatureHtml = resolveSignatureHtml(nextAccountId)
        setBodyHtml(nextSignatureHtml)
        setReplacementBody(nextSignatureHtml)
    }

    const handleSubmit = (event: SubmitEvent<HTMLFormElement>) =>
        submitMail(event, (mail) => onSubmit({ ...mail, accountId: selectedAccountId, subject, bodyHtml: renderEmailHtml(bodyHtml) }))

    useEffect(() => {
        onCleanup?.(({ hasDraft = true } = {}) => cleanup(hasDraft ? { keepInlineUsedIn: bodyHtml } : undefined))
    }, [onCleanup, cleanup, bodyHtml])

    useEffect(() => {
        onDraftValuesChange?.({ accountId: selectedAccountId, to, cc, bcc, subject, bodyHtml })
    }, [onDraftValuesChange, selectedAccountId, to, cc, bcc, subject, bodyHtml])

    return (
        <form onSubmit={handleSubmit} className={cn('flex flex-col', className)}>
            <ComposeFieldRow label={t('mail.from')} htmlFor='compose-from'>
                <Select value={String(selectedAccountId)} onValueChange={handleAccountChange} disabled={accounts.length <= 1}>
                    <SelectTrigger id='compose-from' className='h-9 rounded-none border-0 bg-transparent px-0 pe-4 text-sm shadow-none'>
                        <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                        {accounts.map((account) => (
                            <SelectItem key={account.id} value={String(account.id)}>
                                {account.displayName ? `${account.displayName} <${account.email}>` : account.email}
                            </SelectItem>
                        ))}
                    </SelectContent>
                </Select>
            </ComposeFieldRow>
            <RecipientRows {...recipientProps} />
            <ComposeFieldRow label={t('mail.subject')} htmlFor='subject'>
                <Input
                    id='subject'
                    value={subject}
                    onChange={(event) => setSubject(event.target.value)}
                    required
                    className='h-9 rounded-none border-0 bg-transparent px-0 pe-4 text-sm shadow-none'
                />
            </ComposeFieldRow>
            <MailEditor
                defaultValue={defaultValues?.body}
                replacementContent={replacementBody}
                onChange={setBodyHtml}
                placeholder={t('mail.writeMessage')}
                onImageUpload={handleImageUpload}
            />
            <UploadList {...uploadProps} />
            <ComposeActionBar
                statusLabel={draftStatusLabel}
                submitLabel={isSubmitting ? t('common.sending') : t('mail.send')}
                isSubmitDisabled={isSubmitDisabled}
                onAttachmentSelect={handleAttachmentSelect}
            />
        </form>
    )
}
