import 'server-only'
import { and, eq, like, notExists, or, sql } from 'drizzle-orm'
import type { Database } from '@shared/trip/server/db/client'
import { tripUpload, user } from '@shared/trip/server/db/schema/auth'
import { tripPost } from '@shared/trip/server/db/schema/community'
import { tripBookingAttachment } from '@shared/trip/server/db/schema/trip'

const uploadFileNamePattern = sql`concat('%', substring_index(${tripUpload.key}, '/', -1), '%')`

/**
 * Matches `trip_upload` rows that nothing points to. Every column that is rendered as an
 * uploaded image must be listed here, because the purge deletes whatever this matches.
 * URLs are matched by file name: an image dragged from a page into the editor is stored as a
 * percent-encoded `/_next/image?url=` address, so the full key or URL would not be found.
 * Soft-deleted posts count as references: administrators can restore them.
 */
export const isUnreferencedUpload = (db: Pick<Database, 'select'>) =>
    and(
        notExists(
            db
                .select({ id: tripBookingAttachment.id })
                .from(tripBookingAttachment)
                .where(or(eq(tripBookingAttachment.uploadId, tripUpload.id), like(tripBookingAttachment.url, uploadFileNamePattern))),
        ),
        notExists(
            db
                .select({ id: user.id })
                .from(user)
                .where(
                    or(eq(user.bannerUploadId, tripUpload.id), like(user.bannerUrl, uploadFileNamePattern), like(user.image, uploadFileNamePattern)),
                ),
        ),
        notExists(
            db
                .select({ id: tripPost.id })
                .from(tripPost)
                .where(sql`json_search(${tripPost.body}, 'one', ${uploadFileNamePattern}) is not null`),
        ),
    )
