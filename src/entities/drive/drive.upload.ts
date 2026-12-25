import { z } from 'zod'
import { DRIVE_API_PATH } from '@entities/drive/drive.constant'
import type { DRIVE_ERROR_MESSAGE_KEY } from '@entities/drive/drive.error'
import { driveAssetSchema } from '@entities/drive/drive.type'
import { sendToUploadServer, toUploadError } from '@entities/upload/send-to-upload-server'
import { createApiDataSchema } from '@shared/api/api-envelope'
import { clientFetch } from '@shared/api/client-fetch'
import { createHubUrl, getHubUploadUrl } from '@shared/api/hub-url'

type UploadIssue = Extract<keyof typeof DRIVE_ERROR_MESSAGE_KEY, 'DRIVE_FILE_TOO_LARGE' | 'DRIVE_FILE_EMPTY' | 'DRIVE_BLOCKED_EXTENSION'>

type DriveUpload = { file: File; folderId: string | null; onProgress?: (percent: number) => void }

const UNKNOWN_MIME_TYPE = 'application/octet-stream'
const HASH_ALGORITHM = 'SHA-256'
const HEX_RADIX = 16
const HEX_BYTE_LENGTH = 2
const FILE_EXTENSION_PATTERN = /\.[^.]+$/

const BLOCKED_EXTENSIONS = [
    '.exe',
    '.bat',
    '.cmd',
    '.scr',
    '.msi',
    '.pif',
    '.vbs',
    '.js',
    '.ps1',
    '.sh',
    '.com',
    '.jar',
    '.dll',
    '.wsf',
    '.hta',
    '.cpl',
    '.reg',
]

const uploadTicketApiSchema = createApiDataSchema(z.object({ assetId: driveAssetSchema.shape.id, s3Key: z.string(), uploadToken: z.string() }))

/**
 * Checks a file before anything is sent and returns the code of the first problem.
 * @param maxBytes - upload limit of the site, which must not be larger than the limit of the upload server
 */
export const validateBeforeUpload = ({ name, size }: Pick<File, 'name' | 'size'>, maxBytes: number): UploadIssue | null => {
    if (size > maxBytes) return 'DRIVE_FILE_TOO_LARGE'
    if (size === 0) return 'DRIVE_FILE_EMPTY'

    const extension = FILE_EXTENSION_PATTERN.exec(name)?.[0].toLowerCase()
    return extension !== undefined && BLOCKED_EXTENSIONS.includes(extension) ? 'DRIVE_BLOCKED_EXTENSION' : null
}

const createFileHash = async (file: File) => {
    const digest = await crypto.subtle.digest(HASH_ALGORITHM, await file.arrayBuffer())
    return Array.from(new Uint8Array(digest), (byte) => byte.toString(HEX_RADIX).padStart(HEX_BYTE_LENGTH, '0')).join('')
}

/** Registers the file in the drive with its hash, so the hub can refuse a duplicate, and then sends it to the upload server. */
export const uploadDriveFile = async ({ file, folderId, onProgress }: DriveUpload) => {
    const ticket = await clientFetch(createHubUrl(DRIVE_API_PATH.ASSET_PREPARE), uploadTicketApiSchema, {
        method: 'POST',
        body: {
            originalName: file.name,
            mimeType: file.type || UNKNOWN_MIME_TYPE,
            sizeBytes: file.size,
            folderId,
            fileHash: await createFileHash(file),
        },
    })

    const result = await sendToUploadServer({ uploadUrl: `${getHubUploadUrl()}/upload`, ticket, file, onProgress })
    if (!result.ok) throw toUploadError(result)

    return { assetId: ticket.assetId }
}
