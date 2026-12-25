import type { fetchMailboxAttachment } from '@entities/mailbox/mailbox-attachment.api'
import type { MailboxAttachment } from '@entities/mailbox/mailbox.schema'
import { createImageUrl, isImageAttachment, normalizeContentId, parseCidUrl } from '@features/mail/attachment/attachment'
import { CID_SOURCE_ATTRIBUTE } from '@shared/mail/lib/mail-document'

type LoadInlineImagesOptions = {
    messageId: number
    attachments: MailboxAttachment[]
    fetchAttachment: typeof fetchMailboxAttachment
    onImageLoad: () => void
}

/** Fills the `cid:` images of a written message with its image attachments. The returned function stops the requests and frees the images. */
export const loadInlineImages = (doc: Document, { messageId, attachments, fetchAttachment, onImageLoad }: LoadInlineImagesOptions) => {
    const controller = new AbortController()
    const imageUrls: string[] = []
    const pendingImageUrls = new Map<number, Promise<string>>()
    const imageAttachmentsByContentId = new Map(
        attachments.filter(isImageAttachment).map((attachment) => [normalizeContentId(attachment.contentId), attachment]),
    )

    const fetchImageUrl = async (attachmentId: number) => {
        const blob = await fetchAttachment({ messageId, attachmentId }, controller.signal)
        controller.signal.throwIfAborted()
        const imageUrl = await createImageUrl(blob)
        if (controller.signal.aborted) URL.revokeObjectURL(imageUrl)
        imageUrls.push(imageUrl)
        return imageUrl
    }

    const showImage = async (img: HTMLImageElement, imageUrl: Promise<string>) => {
        try {
            const url = await imageUrl
            if (controller.signal.aborted) return
            img.addEventListener('load', onImageLoad, { once: true })
            img.src = url
        } catch {
            return
        }
    }

    doc.querySelectorAll<HTMLImageElement>(`img[${CID_SOURCE_ATTRIBUTE}]`).forEach((img) => {
        const contentId = parseCidUrl(img.getAttribute(CID_SOURCE_ATTRIBUTE))
        const attachment = contentId ? imageAttachmentsByContentId.get(contentId) : undefined
        if (!attachment) return
        const imageUrl = pendingImageUrls.get(attachment.id) ?? fetchImageUrl(attachment.id)
        pendingImageUrls.set(attachment.id, imageUrl)
        void showImage(img, imageUrl)
    })

    return () => {
        controller.abort()
        imageUrls.forEach((url) => URL.revokeObjectURL(url))
    }
}
