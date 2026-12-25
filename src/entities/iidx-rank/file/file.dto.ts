import { z } from 'zod'
import { BYTES_PER_KILOBYTE, BYTES_PER_MEGABYTE } from '@shared/constants/file-size'
import { FILE_PURPOSES } from '@shared/iidx-rank/constants/file'
import { IMAGE_EXTENSION_BY_MIME, type ImageFileRule } from '@shared/lib/image-file'

const AVATAR_MAX_BYTES = 2 * BYTES_PER_MEGABYTE
const BOARD_MAX_BYTES = 4 * BYTES_PER_MEGABYTE
const MULTIPART_OVERHEAD_BYTES = 64 * BYTES_PER_KILOBYTE
const AVATAR_MIME_TYPES = ['image/jpeg', 'image/png', 'image/webp'] as const
const BOARD_MIME_TYPES = [...AVATAR_MIME_TYPES, 'image/gif'] as const
const ALLOWED_EXTENSIONS = BOARD_MIME_TYPES.map((mime) => IMAGE_EXTENSION_BY_MIME[mime])

export const FILE_URL_PREFIX = '/api/files/'

export const FilePurposeSchema = z.enum(FILE_PURPOSES)
export type FilePurpose = z.infer<typeof FilePurposeSchema>

export const FILE_KEY_PATTERN = new RegExp(`^(${FILE_PURPOSES.join('|')})/[0-9a-f-]{36}\\.(${ALLOWED_EXTENSIONS.join('|')})$`)

export const FileKeySchema = z.string().regex(FILE_KEY_PATTERN)
export const ImageExtensionSchema = z.enum(ALLOWED_EXTENSIONS)

export const FILE_UPLOAD_RULES = {
    avatar: { maxBytes: AVATAR_MAX_BYTES, mimeTypes: AVATAR_MIME_TYPES },
    board: { maxBytes: BOARD_MAX_BYTES, mimeTypes: BOARD_MIME_TYPES },
} as const satisfies Record<FilePurpose, ImageFileRule>

export const MAX_UPLOAD_REQUEST_BYTES = Math.max(...Object.values(FILE_UPLOAD_RULES).map((rule) => rule.maxBytes)) + MULTIPART_OVERHEAD_BYTES

export const getFileUrl = (key: string) => `${FILE_URL_PREFIX}${key}`

export const UploadResponseSchema = z.object({ id: FileKeySchema, url: z.string().startsWith(FILE_URL_PREFIX) })
export type UploadResponse = z.infer<typeof UploadResponseSchema>
