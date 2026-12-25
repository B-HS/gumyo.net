'use client'

import { useTranslations } from 'next-intl'
import { useEffect, useState, type FC, type SubmitEvent } from 'react'
import { toast } from 'sonner'
import { Button } from '@sharpening/core/components/button'
import { Input } from '@sharpening/core/components/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@sharpening/core/components/select'
import { cn } from '@sharpening/core/lib/cn'
import type { EmailAddress, MailboxAccount } from '@entities/mailbox/mailbox.schema'
import type { SendMailParams } from '@entities/mailbox/mailbox.type'
import { MAX_ATTACHMENT_BYTES } from '@features/mail/attachment/attachment'
import { ComposeActionBar } from '@features/mail/compose-fields/compose-action-bar'
import { ComposeFieldRow } from '@features/mail/compose-fields/compose-field-row'
import { UploadList } from '@features/mail/compose-fields/upload-list'
import { MailEditor } from '@features/mail/mail-editor/mail-editor'
import { RecipientInput } from '@features/mail/recipient-input/recipient-input'
import { usePendingRecipientText } from '@features/mail/recipient-input/use-pending-recipient-text'
import { renderEmailHtml } from '@shared/mail/lib/email-html'
import { useAttachments } from '@widgets/mail/compose-form/use-attachments'
import { useContactSuggestions } from '@widgets/mail/compose-form/use-contact-suggestions'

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
    const [to, setTo] = useState<EmailAddress[]>(defaultValues?.to ?? [])
    const [cc, setCc] = useState<EmailAddress[]>(defaultValues?.cc ?? [])
    const [bcc, setBcc] = useState<EmailAddress[]>(defaultValues?.bcc ?? [])
    const [showBcc, setShowBcc] = useState((defaultValues?.bcc?.length ?? 0) > 0)
    const [subject, setSubject] = useState(defaultValues?.subject ?? '')
    const [bodyHtml, setBodyHtml] = useState(defaultValues?.body ?? '')
    const [replacementBody, setReplacementBody] = useState<string | undefined>(undefined)
    const { attachments, isUploading, uploadAttachment, uploadInlineImage, removeAttachment, getAllUploadIds, cleanup } = useAttachments()
    const { hasPendingRecipientText, handlePendingTextChange } = usePendingRecipientText()
    const suggestions = useContactSuggestions()
    const t = useTranslations()

    const draftStatusLabel = draftStatus && draftStatus !== 'idle' ? t(DRAFT_STATUS_MESSAGE_KEYS[draftStatus]) : undefined

    const handleAccountChange = (value: string) => {
        const nextAccountId = Number(value)
        setSelectedAccountId(nextAccountId)
        if (!resolveSignatureHtml || bodyHtml !== resolveSignatureHtml(selectedAccountId)) return
        const nextSignatureHtml = resolveSignatureHtml(nextAccountId)
        setBodyHtml(nextSignatureHtml)
        setReplacementBody(nextSignatureHtml)
    }

    const handleImageUpload = async (file: File) => {
        const result = await uploadInlineImage(file)
        return result?.url ?? null
    }

    const handleAttachmentSelect = (files: File[]) =>
        files.forEach((file) => {
            if (file.size > MAX_ATTACHMENT_BYTES) {
                toast.error(t('mail.attachmentTooLarge'))
                return
            }
            uploadAttachment(file)
        })

    const handleSubmit = (event: SubmitEvent<HTMLFormElement>) => {
        event.preventDefault()
        if (event.target !== event.currentTarget) return
        if (isSubmitting || isUploading || to.length === 0) return
        if (hasPendingRecipientText) {
            toast.error(t('mail.invalidRecipients'))
            return
        }
        const uploadIds = getAllUploadIds(bodyHtml)
        onSubmit({
            accountId: selectedAccountId,
            to,
            cc: cc.length > 0 ? cc : undefined,
            bcc: bcc.length > 0 ? bcc : undefined,
            subject,
            bodyHtml: renderEmailHtml(bodyHtml),
            attachmentIds: uploadIds.length > 0 ? uploadIds : undefined,
        })
    }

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
            <ComposeFieldRow label={t('mail.to')} htmlFor='to'>
                <RecipientInput
                    id='to'
                    placeholder='recipient@example.com'
                    value={to}
                    onChange={setTo}
                    suggestions={suggestions}
                    onPendingTextChange={handlePendingTextChange('to')}
                />
            </ComposeFieldRow>
            <ComposeFieldRow
                label={t('mail.cc')}
                htmlFor='cc'
                trailing={
                    !showBcc && (
                        <Button
                            type='button'
                            variant='ghost'
                            size='bar-sm'
                            className='border-s border-border text-muted-foreground hover:text-foreground'
                            onClick={() => setShowBcc(true)}>
                            {t('mail.addBcc')}
                        </Button>
                    )
                }>
                <RecipientInput
                    id='cc'
                    placeholder='cc@example.com'
                    value={cc}
                    onChange={setCc}
                    suggestions={suggestions}
                    onPendingTextChange={handlePendingTextChange('cc')}
                />
            </ComposeFieldRow>
            {showBcc && (
                <ComposeFieldRow label={t('mail.bcc')} htmlFor='bcc'>
                    <RecipientInput
                        id='bcc'
                        placeholder='bcc@example.com'
                        value={bcc}
                        onChange={setBcc}
                        suggestions={suggestions}
                        onPendingTextChange={handlePendingTextChange('bcc')}
                    />
                </ComposeFieldRow>
            )}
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
            <UploadList attachments={attachments} isUploading={isUploading} onRemove={removeAttachment} />
            <ComposeActionBar
                statusLabel={draftStatusLabel}
                submitLabel={isSubmitting ? t('common.sending') : t('mail.send')}
                isSubmitDisabled={!!isSubmitting || isUploading || to.length === 0}
                onAttachmentSelect={handleAttachmentSelect}
            />
        </form>
    )
}
