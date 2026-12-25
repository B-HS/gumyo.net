'use client'

import { useMutation } from '@tanstack/react-query'
import { requestMailbox } from '@entities/mailbox/mailbox-request'
import { mailboxAcknowledgementSchema, mailboxUploadSchema } from '@entities/mailbox/mailbox.schema'

type MailFile = { file: File; isInline: boolean }

const INLINE_FIELD_NAMES = ['inline', 'isInline']

const createUploadForm = ({ file, isInline }: MailFile) => {
    const form = new FormData()
    form.append('file', file)
    INLINE_FIELD_NAMES.forEach((name) => form.append(name, String(isInline)))
    return form
}

/** Uploads a file for a message that is being written. `isInline` marks a picture of the body, sent under the field names of both hub versions. */
export const useUploadMailFile = () =>
    useMutation({
        mutationFn: (mailFile: MailFile) => requestMailbox('/uploads', mailboxUploadSchema, { method: 'POST', body: createUploadForm(mailFile) }),
    })

export const useDeleteMailUpload = () =>
    useMutation({
        mutationFn: (uploadId: number) => requestMailbox(`/uploads/${uploadId}`, mailboxAcknowledgementSchema, { method: 'DELETE' }),
    })
