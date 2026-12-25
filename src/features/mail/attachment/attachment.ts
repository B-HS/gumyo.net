import type { MailboxAttachment } from '@entities/mailbox/mailbox.schema'

export const MAX_ATTACHMENT_BYTES = 25 * 1024 * 1024

const SVG_IMAGE_TYPE = 'image/svg+xml'
const RASTER_IMAGE_TYPES = [
    'image/png',
    'image/apng',
    'image/jpeg',
    'image/jpg',
    'image/pjpeg',
    'image/gif',
    'image/webp',
    'image/avif',
    'image/bmp',
    'image/tiff',
    'image/heic',
    'image/heif',
    'image/x-icon',
    'image/vnd.microsoft.icon',
]
const UNKNOWN_FILE_TYPE = 'application/octet-stream'

const CID_URL_PREFIX_PATTERN = /^cid:/i
const CID_REFERENCE_PATTERN = /\bcid:([^\s"'<>)]+)/gi
const CONTENT_ID_BRACKET_PATTERN = /[<>]/g

const decodeSafely = (value: string) => {
    try {
        return decodeURIComponent(value)
    } catch {
        return value
    }
}

export const normalizeContentId = (value: string | null | undefined) => {
    const normalized = decodeSafely(value?.trim() ?? '')
        .replace(CONTENT_ID_BRACKET_PATTERN, '')
        .trim()
        .toLowerCase()
    return normalized || null
}

export const parseCidUrl = (url: string | null) => {
    const trimmed = url?.trim() ?? ''
    if (!CID_URL_PREFIX_PATTERN.test(trimmed)) return null
    return normalizeContentId(trimmed.replace(CID_URL_PREFIX_PATTERN, ''))
}

export const isImageAttachment = (attachment: MailboxAttachment) => !!attachment.mimeType?.startsWith('image/')

const readAsDataUrl = (blob: Blob) =>
    new Promise<string>((resolve, reject) => {
        const reader = new FileReader()
        reader.onload = () => resolve(String(reader.result))
        reader.onerror = () => reject(reader.error)
        reader.readAsDataURL(blob)
    })

export const createImageUrl = async (blob: Blob) => {
    const type = blob.type.split(';')[0].trim().toLowerCase()
    if (type === SVG_IMAGE_TYPE) return readAsDataUrl(blob)
    return URL.createObjectURL(RASTER_IMAGE_TYPES.includes(type) ? blob : blob.slice(0, blob.size, UNKNOWN_FILE_TYPE))
}

const extractCidReferences = (html: string | null) => {
    const references = new Set<string>()
    for (const match of html?.matchAll(CID_REFERENCE_PATTERN) ?? []) {
        const contentId = normalizeContentId(match[1])
        if (contentId) references.add(contentId)
    }
    return references
}

export const getVisibleAttachments = (attachments: MailboxAttachment[], html: string | null) => {
    const cidReferences = extractCidReferences(html)
    return attachments.filter((attachment) => {
        const contentId = normalizeContentId(attachment.contentId)
        return !(attachment.isInline && isImageAttachment(attachment) && contentId && cidReferences.has(contentId))
    })
}
