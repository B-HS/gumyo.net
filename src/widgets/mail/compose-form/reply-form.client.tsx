'use client'

import { useTranslations } from 'next-intl'
import { useEffect, useRef, type FC, type SubmitEvent } from 'react'
import type { EmailAddress } from '@entities/mailbox/mailbox.schema'
import type { ReplyMailParams } from '@entities/mailbox/mailbox.type'
import { ComposeActionBar } from '@features/mail/compose-fields/compose-action-bar'
import { RecipientRows } from '@features/mail/compose-fields/recipient-rows'
import { UploadList } from '@features/mail/compose-fields/upload-list'
import { MailEditor } from '@features/mail/mail-editor/mail-editor'
import { renderEmailHtml } from '@shared/mail/lib/email-html'
import { ScrollFrame } from '@shared/ui/scroll-frame.client'
import { useMailComposer } from '@widgets/mail/compose-form/use-mail-composer'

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

    const t = useTranslations('mail')
    const tc = useTranslations('common')
    const { bodyHtml, setBodyHtml, isSubmitDisabled, submitMail, cleanup, recipientProps, uploadProps, handleImageUpload, handleAttachmentSelect } =
        useMailComposer({ defaultRecipients: { to: defaultTo ?? [], cc: defaultCc ?? [] }, defaultBody, isSubmitting })
    const cleanupRef = useRef(cleanup)

    const modeLabel = mode === 'reply' ? t('reply') : t('forward')
    const submitLabel = isSubmitting ? tc('sending') : modeLabel

    const handleCancel = () => {
        cleanup()
        onCancel()
    }

    const handleSubmit = (event: SubmitEvent<HTMLFormElement>) =>
        submitMail(event, (mail) => {
            sentRef.current = true
            const composed = quotedHtml ? `${bodyHtml}${quotedHtml}` : bodyHtml
            onSubmit({ ...mail, bodyHtml: mode === 'forward' ? composed : renderEmailHtml(composed) })
        })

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
            <ScrollFrame className='flex-1' contentClassName='flex flex-col'>
                <RecipientRows idPrefix='reply-' {...recipientProps} />
                <div className='flex min-h-64 flex-col'>
                    <MailEditor
                        defaultValue={defaultBody}
                        onChange={setBodyHtml}
                        placeholder={mode === 'reply' ? t('writeReply') : t('addComment')}
                        onImageUpload={handleImageUpload}
                    />
                </div>
                <UploadList {...uploadProps} />
            </ScrollFrame>
            <ComposeActionBar
                submitLabel={submitLabel}
                isSubmitDisabled={isSubmitDisabled}
                onAttachmentSelect={handleAttachmentSelect}
                onCancel={handleCancel}
            />
        </form>
    )
}
