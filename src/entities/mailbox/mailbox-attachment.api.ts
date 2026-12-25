import { z } from 'zod'
import { createMailboxUrl } from '@entities/mailbox/mailbox-request'
import { toNetworkError } from '@shared/api/api-error'
import { sendBrowserRequest } from '@shared/api/client-fetch'
import { parseApiResponse } from '@shared/api/parse-api-response'

type MailboxAttachmentTarget = { messageId: number; attachmentId: number }

export const createMailboxAttachmentUrl = ({ messageId, attachmentId }: MailboxAttachmentTarget) =>
    createMailboxUrl(`/messages/${messageId}/attachments/${attachmentId}`)

/** Reads an attachment with the cookies of the visitor. A large file may take long, so only the given `signal` stops it. */
export const fetchMailboxAttachment = async (target: MailboxAttachmentTarget, signal?: AbortSignal) => {
    const response = await sendBrowserRequest(createMailboxAttachmentUrl(target), { signal })
    if (!response.ok) return parseApiResponse(response, z.never())

    try {
        return await response.blob()
    } catch (error) {
        throw toNetworkError(error)
    }
}
