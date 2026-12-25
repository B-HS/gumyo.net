import type { AttachmentImage } from '@features/attachment-images/attachment-images'

export type LogEntry = {
    id: string
    authorName: string
    avatarUrl: string | null
    createdAt: string
    body: string
    images: AttachmentImage[]
}
