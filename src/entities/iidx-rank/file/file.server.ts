import 'server-only'
import { and, count, eq, gte } from 'drizzle-orm'
import { FILE_UPLOAD_RULES, FileKeySchema, getFileUrl, type FilePurpose } from '@entities/iidx-rank/file/file.dto'
import { storeUploadedImage } from '@entities/upload/store-uploaded-image.server'
import { uploadedFile } from '@shared/iidx-rank/server/db/file-schema'
import { getDb } from '@shared/iidx-rank/server/db/get-db'
import { FILE_CACHE_CONTROL, getIidxStorage } from '@shared/iidx-rank/server/storage'
import { IMAGE_EXTENSION_BY_MIME } from '@shared/lib/image-file'
import type { ObjectStorage } from '@shared/server/object-storage'

const UPLOAD_RATE_LIMIT_WINDOW_MS = 60 * 60 * 1000
const UPLOAD_RATE_LIMIT_MAX_FILES = 30

type SaveUploadedImageInput = { userId: string; purpose: FilePurpose; file: File; storage: ObjectStorage }

const isUploadRateLimited = async (userId: string) => {
    const windowStart = new Date(Date.now() - UPLOAD_RATE_LIMIT_WINDOW_MS).toISOString()
    const [recent] = await getDb()
        .select({ total: count() })
        .from(uploadedFile)
        .where(and(eq(uploadedFile.ownerId, userId), gte(uploadedFile.createdAt, windowStart)))
    return (recent?.total ?? 0) >= UPLOAD_RATE_LIMIT_MAX_FILES
}

export const saveUploadedImage = ({ userId, purpose, file, storage }: SaveUploadedImageInput) =>
    storeUploadedImage({
        file,
        rule: FILE_UPLOAD_RULES[purpose],
        storage,
        cacheControl: FILE_CACHE_CONTROL,
        createKey: (mime) => `${purpose}/${crypto.randomUUID()}.${IMAGE_EXTENSION_BY_MIME[mime]}`,
        isRateLimited: () => isUploadRateLimited(userId),
        insertRecord: async ({ key, mime, size }) => {
            await getDb().insert(uploadedFile).values({ key, ownerId: userId, purpose, contentType: mime, size, createdAt: new Date().toISOString() })
            return { id: key, url: getFileUrl(key) }
        },
    })

export const isOwnedFile = async (ownerId: string, key: string, purpose: FilePurpose) => {
    if (!FileKeySchema.safeParse(key).success) return false

    const rows = await getDb()
        .select({ key: uploadedFile.key })
        .from(uploadedFile)
        .where(and(eq(uploadedFile.key, key), eq(uploadedFile.ownerId, ownerId), eq(uploadedFile.purpose, purpose)))
        .limit(1)
    return rows.length > 0
}

const tryDeleteStoredFile = async (key: string) => {
    try {
        const storage = getIidxStorage()
        await storage?.delete(key)
        return storage !== null
    } catch {
        return false
    }
}

/** Deletes a file of the user. The record stays when the storage fails, so the file can be deleted later. */
export const deleteUploadedFile = async (ownerId: string, key: string) => {
    if (!FileKeySchema.safeParse(key).success) return 'NOT_FOUND' as const

    const database = getDb()
    const ownership = and(eq(uploadedFile.key, key), eq(uploadedFile.ownerId, ownerId))
    const rows = await database.select({ key: uploadedFile.key }).from(uploadedFile).where(ownership).limit(1)
    if (rows.length === 0) return 'NOT_FOUND' as const
    if (!(await tryDeleteStoredFile(key))) return 'STORAGE_UNAVAILABLE' as const

    await database.delete(uploadedFile).where(ownership)
    return 'DELETED' as const
}
