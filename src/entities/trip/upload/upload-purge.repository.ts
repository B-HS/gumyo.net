import 'server-only'
import { and, eq, inArray, lt } from 'drizzle-orm'
import { isUnreferencedUpload } from '@entities/trip/upload/upload-reference'
import { isApiError, toLoggableError } from '@shared/api/api-error'
import type { ObjectStorage } from '@shared/server/object-storage'
import { getDb } from '@shared/trip/server/db/client'
import { tripUpload } from '@shared/trip/server/db/schema/auth'
import { getTripStorage } from '@shared/trip/server/storage'

const ORPHANED_UPLOAD_AGE_MS = 24 * 60 * 60 * 1000
const PURGE_BATCH_SIZE = 100

const purgeUploadObject = (storage: ObjectStorage, key: string) =>
    getDb().transaction(async (tx) => {
        const uploads = await tx.select({ id: tripUpload.id }).from(tripUpload).where(eq(tripUpload.key, key)).for('update')
        if (uploads.length === 0) return
        const unreferenced = await tx
            .select({ id: tripUpload.id })
            .from(tripUpload)
            .where(and(eq(tripUpload.key, key), isUnreferencedUpload(tx)))
        if (unreferenced.length < uploads.length) return
        await storage.delete(key)
        await tx.delete(tripUpload).where(
            inArray(
                tripUpload.id,
                uploads.map((upload) => upload.id),
            ),
        )
    })

/**
 * Deletes only uploads that are no longer referenced by a booking, profile or post. Call it after the save has been committed.
 * The object deletion runs while the upload row is locked so a concurrent attachment that stores the upload id cannot race the purge.
 * A failed deletion keeps the row, so that the maintenance job can retry it, and never fails the save that came before.
 */
export const purgeTripUploadObjects = async (keys: readonly string[]) => {
    if (keys.length === 0) return
    const storage = getTripStorage()
    if (storage === null) return

    for (const key of new Set(keys)) {
        try {
            await purgeUploadObject(storage, key)
        } catch (error) {
            if (!isApiError(error)) console.error('[trip-upload] 쓰지 않는 파일을 정리하지 못함', toLoggableError(error))
        }
    }
}

/** Retries old rows left by a post-commit deletion or an interrupted upload flow. */
export const purgeOrphanedUploads = async (limit = PURGE_BATCH_SIZE) => {
    if (getTripStorage() === null) return { scanned: 0 }
    const db = getDb()
    const candidates = await db
        .select({ key: tripUpload.key })
        .from(tripUpload)
        .where(and(lt(tripUpload.createdAt, new Date(Date.now() - ORPHANED_UPLOAD_AGE_MS)), isUnreferencedUpload(db)))
        .limit(limit)
    await purgeTripUploadObjects(candidates.map((row) => row.key))
    return { scanned: candidates.length }
}
