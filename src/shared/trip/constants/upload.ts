import { BYTES_PER_MEGABYTE } from '@shared/constants/file-size'
import type { ImageFileRule } from '@shared/lib/image-file'

const UPLOAD_MAX_MEGABYTES = 3

export const UPLOAD_RULE = {
    maxBytes: UPLOAD_MAX_MEGABYTES * BYTES_PER_MEGABYTE,
    mimeTypes: ['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/avif'],
    maxPixels: 50_000_000,
} as const satisfies ImageFileRule

export const UPLOAD_HOURLY_LIMIT = 30

export const UPLOAD_IMAGE_ACCEPT = UPLOAD_RULE.mimeTypes.join(',')

export const UPLOAD_KINDS = ['booking', 'avatar', 'banner', 'post'] as const
export type UploadKind = (typeof UPLOAD_KINDS)[number]

export const UPLOAD_ATTACHMENT_KINDS = ['image', 'link'] as const
export type UploadAttachmentKind = (typeof UPLOAD_ATTACHMENT_KINDS)[number]
