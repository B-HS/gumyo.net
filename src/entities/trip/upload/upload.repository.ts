import 'server-only'
import { and, count, eq, gte } from 'drizzle-orm'
import { storeUploadedImage } from '@entities/upload/store-uploaded-image.server'
import { getKstYear } from '@shared/lib/date'
import { IMAGE_EXTENSION_BY_MIME, type ImageMime } from '@shared/lib/image-file'
import type { ObjectStorage } from '@shared/server/object-storage'
import { UPLOAD_HOURLY_LIMIT, UPLOAD_RULE, type UploadKind } from '@shared/trip/constants/upload'
import { getDb } from '@shared/trip/server/db/client'
import { tripUpload } from '@shared/trip/server/db/schema/auth'
import { toPublicUrl } from '@shared/trip/server/storage'

type ImageUpload = { ownerId: string; kind: UploadKind; file: File; storage: ObjectStorage }

const HOUR_MS = 60 * 60 * 1000

const createUploadKey = (kind: UploadKind, mime: ImageMime) =>
    `uploads/${kind}/${getKstYear()}/${crypto.randomUUID()}.${IMAGE_EXTENSION_BY_MIME[mime]}`

const hasReachedHourlyLimit = async (ownerId: string) => {
    const [row] = await getDb()
        .select({ value: count() })
        .from(tripUpload)
        .where(and(eq(tripUpload.ownerId, ownerId), gte(tripUpload.createdAt, new Date(Date.now() - HOUR_MS))))
    return (row?.value ?? 0) >= UPLOAD_HOURLY_LIMIT
}

/** Checks, stores and records one image. A refused file comes back as a reason, which `UPLOAD_FAILURE` turns into an answer. */
export const saveUploadedImage = ({ ownerId, kind, file, storage }: ImageUpload) =>
    storeUploadedImage({
        file,
        rule: UPLOAD_RULE,
        storage,
        shouldMatchDeclaredType: true,
        createKey: (mime) => createUploadKey(kind, mime),
        isRateLimited: () => hasReachedHourlyLimit(ownerId),
        insertRecord: async ({ key, mime, size }) => {
            const [id, url] = [crypto.randomUUID(), toPublicUrl(key)]
            await getDb().insert(tripUpload).values({ id, ownerId, kind, key, url, mime, size })
            return { id, url }
        },
    })
