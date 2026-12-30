'use client'

import { useMutation } from '@tanstack/react-query'
import { requestMailbox } from '@entities/mailbox/mailbox-request'
import { mailboxAcknowledgementSchema, mailboxUploadSchema } from '@entities/mailbox/mailbox.schema'

type MailFile = { file: File; isInline: boolean }

const createUploadForm = ({ file, isInline }: MailFile) => {
    const form = new FormData()
    form.append('file', file)
    form.append('inline', String(isInline))
    return form
}

/** Uploads a file for a message that is being written. `isInline` marks a picture of the body. */
export const useUploadMailFile = () =>
    useMutation({
        mutationFn: (mailFile: MailFile) => requestMailbox('/uploads', mailboxUploadSchema, { method: 'POST', body: createUploadForm(mailFile) }),
    })

export const useDeleteMailUpload = () =>
    useMutation({
        mutationFn: (uploadId: number) => requestMailbox(`/uploads/${uploadId}`, mailboxAcknowledgementSchema, { method: 'DELETE' }),
    })
