import { z } from 'zod'
import { DRIVE_API_PATH } from '@entities/drive/drive.constant'
import type { DRIVE_ERROR_MESSAGE_KEY } from '@entities/drive/drive.error'
import { driveAssetSchema, type DriveUploadLimits } from '@entities/drive/drive.type'
import { sendToUploadServer, toUploadError } from '@entities/upload/send-to-upload-server'
import { createApiDataSchema } from '@shared/api/api-envelope'
import { ApiError } from '@shared/api/api-error'
import { clientFetch } from '@shared/api/client-fetch'
import { createHubUrl, getHubUploadUrl } from '@shared/api/hub-url'
import { BYTES_PER_GIGABYTE } from '@shared/constants/file-size'
import { createSha256 } from '@shared/lib/create-sha256'

type UploadIssue = Extract<keyof typeof DRIVE_ERROR_MESSAGE_KEY, 'DRIVE_FILE_TOO_LARGE' | 'DRIVE_FILE_EMPTY' | 'DRIVE_BLOCKED_EXTENSION'>

type DriveUpload = { file: File; folderId: string | null; onProgress?: (percent: number) => void }

const UNKNOWN_MIME_TYPE = 'application/octet-stream'
const FILE_EXTENSION_PATTERN = /\.([^.]+)$/
const MAX_HASHED_BYTES = BYTES_PER_GIGABYTE
const NO_HASH = ''

const uploadTicketApiSchema = createApiDataSchema(z.object({ assetId: driveAssetSchema.shape.id, s3Key: z.string(), uploadToken: z.string() }))

/** @param extensions - without the dot, as the hub lists them */
export const hasBlockedExtension = (name: string, extensions: readonly string[]) => {
    const extension = FILE_EXTENSION_PATTERN.exec(name)?.[1]?.toLowerCase()
    return extension !== undefined && extensions.includes(extension)
}

/**
 * Checks a file before anything is sent and returns the code of the first problem.
 * @param limits - `limits` of the quota from the hub, whose extensions have no dot
 */
export const validateBeforeUpload = ({ name, size }: Pick<File, 'name' | 'size'>, limits: DriveUploadLimits): UploadIssue | null => {
    if (size > limits.maxFileBytes) return 'DRIVE_FILE_TOO_LARGE'
    if (size === 0) return 'DRIVE_FILE_EMPTY'
    return hasBlockedExtension(name, limits.blockedExtensions) ? 'DRIVE_BLOCKED_EXTENSION' : null
}

const readFile = async (file: File) => {
    try {
        return await file.arrayBuffer()
    } catch {
        throw new ApiError('DRIVE_FILE_UNREADABLE')
    }
}

const createFileHash = async (file: File) => {
    if (file.size > MAX_HASHED_BYTES) return NO_HASH

    return createSha256(await readFile(file))
}

/**
 * Registers the file in the drive with its hash, so the hub can refuse a duplicate, and then sends it to the upload server.
 * A file over 1 GB is sent without a hash, because browsers cannot hold much larger files in memory. The hub finds its duplicate after the upload.
 */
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
    if (!result.ok) {
        if (result.reason === 'rejected') console.error(`[drive] 업로드 서버가 파일을 거절했다 (${result.status}): ${result.message ?? ''}`)
        throw toUploadError(result)
    }

    return { assetId: ticket.assetId }
}
