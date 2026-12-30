'use client'

import { useQuery } from '@tanstack/react-query'
import { useTranslations } from 'next-intl'
import { useState, type SubmitEvent } from 'react'
import { toast } from 'sonner'
import { uploadLimitsQueryOptions } from '@entities/drive/drive.query'
import { hasBlockedExtension } from '@entities/drive/drive.upload'
import type { EmailAddress } from '@entities/mailbox/mailbox.schema'
import { MAX_ATTACHMENT_BYTES } from '@features/mail/attachment/attachment'
import type { RecipientField, Recipients } from '@features/mail/compose-fields/recipient-rows'
import { usePendingRecipientText } from '@features/mail/recipient-input/use-pending-recipient-text'
import { useAttachments } from '@widgets/mail/compose-form/use-attachments'
import { useContactSuggestions } from '@widgets/mail/compose-form/use-contact-suggestions'

type MailComposerOptions = { defaultRecipients: Partial<Recipients>; defaultBody?: string; isSubmitting?: boolean }

type ComposedMail = { to: EmailAddress[]; cc?: EmailAddress[]; bcc?: EmailAddress[]; attachmentIds?: number[] }

const withoutEmpty = <Item>(items: Item[]) => (items.length > 0 ? items : undefined)

/** What a new mail and a reply have in common: who gets it, its text, its files, and the checks before it goes out. */
export const useMailComposer = ({ defaultRecipients, defaultBody = '', isSubmitting = false }: MailComposerOptions) => {
    const [recipients, setRecipients] = useState<Recipients>({ to: [], cc: [], bcc: [], ...defaultRecipients })
    const [bodyHtml, setBodyHtml] = useState(defaultBody)

    const t = useTranslations('mail')
    const { attachments, isUploading, uploadAttachment, uploadInlineImage, removeAttachment, getAllUploadIds, cleanup } = useAttachments()
    const { hasPendingRecipientText, handlePendingTextChange } = usePendingRecipientText()
    const suggestions = useContactSuggestions()
    const { data: limits } = useQuery(uploadLimitsQueryOptions())

    const isSubmitDisabled = isSubmitting || isUploading || recipients.to.length === 0

    const handleImageUpload = async (file: File) => {
        const upload = await uploadInlineImage(file)
        return upload?.url ?? null
    }

    const handleAttachmentSelect = (files: File[]) =>
        files.forEach((file) => {
            if (file.size > MAX_ATTACHMENT_BYTES) {
                toast.error(t('attachmentTooLarge'))
                return
            }
            if (hasBlockedExtension(file.name, limits?.blockedExtensions ?? [])) {
                toast.error(t('attachmentBlocked', { name: file.name }))
                return
            }
            uploadAttachment(file)
        })

    /** Calls `send` only when nothing is left to fix. A submit of a form inside the editor is left out. */
    const submitMail = (event: SubmitEvent<HTMLFormElement>, send: (mail: ComposedMail) => void) => {
        event.preventDefault()
        if (event.target !== event.currentTarget || isSubmitDisabled) return
        if (hasPendingRecipientText) {
            toast.error(t('invalidRecipients'))
            return
        }
        send({
            to: recipients.to,
            cc: withoutEmpty(recipients.cc),
            bcc: withoutEmpty(recipients.bcc),
            attachmentIds: withoutEmpty(getAllUploadIds(bodyHtml)),
        })
    }

    return {
        recipients,
        bodyHtml,
        setBodyHtml,
        isSubmitDisabled,
        submitMail,
        cleanup,
        recipientProps: {
            recipients,
            suggestions,
            onChange: (field: RecipientField, addresses: EmailAddress[]) => setRecipients((current) => ({ ...current, [field]: addresses })),
            onPendingTextChange: handlePendingTextChange,
        },
        uploadProps: { attachments, isUploading, onRemove: removeAttachment },
        handleImageUpload,
        handleAttachmentSelect,
    }
}
