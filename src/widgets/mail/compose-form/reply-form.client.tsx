'use client'

import { useTranslations } from 'next-intl'
import { useEffect, useRef, useState, type FC, type SubmitEvent } from 'react'
import { toast } from 'sonner'
import { Button } from '@sharpening/core/components/button'
import type { EmailAddress } from '@entities/mailbox/mailbox.schema'
import type { ReplyMailParams } from '@entities/mailbox/mailbox.type'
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

export type ReplyFormProps = {
    mode: 'reply' | 'forward'
    defaultTo?: EmailAddress[]
    defaultCc?: EmailAddress[]
    defaultBody?: string
    quotedHtml?: string
    isSubmitting?: boolean
    onSubmit: (params: ReplyMailParams) => void
    onCancel: () => void
}

export const ReplyForm: FC<ReplyFormProps> = ({ mode, defaultTo, defaultCc, defaultBody, quotedHtml, isSubmitting, onSubmit, onCancel }) => {
    const sentRef = useRef(false)

    const [to, setTo] = useState<EmailAddress[]>(defaultTo ?? [])
    const [cc, setCc] = useState<EmailAddress[]>(defaultCc ?? [])
    const [bcc, setBcc] = useState<EmailAddress[]>([])
    const [showBcc, setShowBcc] = useState(false)
    const [bodyHtml, setBodyHtml] = useState(defaultBody ?? '')

    const t = useTranslations('mail')
    const tc = useTranslations('common')
    const { attachments, isUploading, uploadAttachment, uploadInlineImage, removeAttachment, getAllUploadIds, cleanup } = useAttachments()
    const { hasPendingRecipientText, handlePendingTextChange } = usePendingRecipientText()
    const suggestions = useContactSuggestions()
    const cleanupRef = useRef(cleanup)

    const modeLabel = mode === 'reply' ? t('reply') : t('forward')
    const submitLabel = isSubmitting ? tc('sending') : modeLabel

    const handleImageUpload = async (file: File) => {
        const result = await uploadInlineImage(file)
        return result?.url ?? null
    }

    const handleAttachmentSelect = (files: File[]) =>
        files.forEach((file) => {
            if (file.size > MAX_ATTACHMENT_BYTES) {
                toast.error(t('attachmentTooLarge'))
                return
            }
            uploadAttachment(file)
        })

    const handleCancel = () => {
        cleanup()
        onCancel()
    }

    const handleSubmit = (event: SubmitEvent<HTMLFormElement>) => {
        event.preventDefault()
        if (event.target !== event.currentTarget) return
        if (isSubmitting || isUploading || to.length === 0) return
        if (hasPendingRecipientText) {
            toast.error(t('invalidRecipients'))
            return
        }
        sentRef.current = true
        const uploadIds = getAllUploadIds(bodyHtml)
        const composed = quotedHtml ? `${bodyHtml}${quotedHtml}` : bodyHtml
        onSubmit({
            bodyHtml: mode === 'forward' ? composed : renderEmailHtml(composed),
            to: to.length > 0 ? to : undefined,
            cc: cc.length > 0 ? cc : undefined,
            bcc: bcc.length > 0 ? bcc : undefined,
            attachmentIds: uploadIds.length > 0 ? uploadIds : undefined,
        })
    }

    useEffect(() => {
        cleanupRef.current = cleanup
    }, [cleanup])

    useEffect(() => {
        return () => {
            if (!sentRef.current) cleanupRef.current()
        }
    }, [])

    return (
        <form onSubmit={handleSubmit} className='flex max-h-[75dvh] shrink-0 flex-col border-t border-border bg-card'>
            <div className='flex min-h-0 flex-1 flex-col overflow-y-auto'>
                <ComposeFieldRow label={t('to')} htmlFor='reply-to'>
                    <RecipientInput
                        id='reply-to'
                        placeholder='recipient@example.com'
                        value={to}
                        onChange={setTo}
                        suggestions={suggestions}
                        onPendingTextChange={handlePendingTextChange('to')}
                    />
                </ComposeFieldRow>
                <ComposeFieldRow
                    label={t('cc')}
                    htmlFor='reply-cc'
                    trailing={
                        !showBcc && (
                            <Button
                                type='button'
                                variant='ghost'
                                size='bar-sm'
                                className='border-s border-border text-muted-foreground hover:text-foreground'
                                onClick={() => setShowBcc(true)}>
                                {t('addBcc')}
                            </Button>
                        )
                    }>
                    <RecipientInput
                        id='reply-cc'
                        placeholder='cc@example.com'
                        value={cc}
                        onChange={setCc}
                        suggestions={suggestions}
                        onPendingTextChange={handlePendingTextChange('cc')}
                    />
                </ComposeFieldRow>
                {showBcc && (
                    <ComposeFieldRow label={t('bcc')} htmlFor='reply-bcc'>
                        <RecipientInput
                            id='reply-bcc'
                            placeholder='bcc@example.com'
                            value={bcc}
                            onChange={setBcc}
                            suggestions={suggestions}
                            onPendingTextChange={handlePendingTextChange('bcc')}
                        />
                    </ComposeFieldRow>
                )}
                <div className='flex min-h-64 flex-col'>
                    <MailEditor
                        defaultValue={defaultBody}
                        onChange={setBodyHtml}
                        placeholder={mode === 'reply' ? t('writeReply') : t('addComment')}
                        onImageUpload={handleImageUpload}
                    />
                </div>
                <UploadList attachments={attachments} isUploading={isUploading} onRemove={removeAttachment} />
            </div>
            <ComposeActionBar
                submitLabel={submitLabel}
                isSubmitDisabled={!!isSubmitting || isUploading || to.length === 0}
                onAttachmentSelect={handleAttachmentSelect}
                onCancel={handleCancel}
            />
        </form>
    )
}
