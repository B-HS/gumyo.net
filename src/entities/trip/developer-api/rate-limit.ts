import 'server-only'
import { and, eq, sql } from 'drizzle-orm'
import { ApiError } from '@shared/api/api-error'
import { API_RATE_LIMIT_READ_LIMIT, API_RATE_LIMIT_WINDOW_SECONDS, API_RATE_LIMIT_WRITE_LIMIT } from '@shared/trip/constants/developer-api'
import { getDb } from '@shared/trip/server/db/client'
import { developerApiRateLimit } from '@shared/trip/server/db/schema/developer-api'

const MILLISECONDS_PER_SECOND = 1000
const WINDOW_MS = API_RATE_LIMIT_WINDOW_SECONDS * MILLISECONDS_PER_SECOND
const READ_METHODS = ['GET', 'HEAD']

type RateLimitBucket = (typeof developerApiRateLimit.$inferSelect)['bucket']

export type DeveloperApiRate = { limit: number; remaining: number; reset: number }

export const rateLimitBucket = (method: string): RateLimitBucket => (READ_METHODS.includes(method) ? 'read' : 'write')

export const rateLimitValue = (bucket: RateLimitBucket) => (bucket === 'read' ? API_RATE_LIMIT_READ_LIMIT : API_RATE_LIMIT_WRITE_LIMIT)

const toResetSeconds = (windowStartedAt: Date) => Math.ceil((windowStartedAt.getTime() + WINDOW_MS) / MILLISECONDS_PER_SECOND)

/**
 * Counts one request of a token and throws `RATE_LIMITED` over the limit.
 * The row is created by a no-op upsert and then locked, so the count is shared by every app process and concurrent first requests cannot reset it.
 */
export const checkDeveloperApiRateLimit = async (tokenId: string, method: string): Promise<DeveloperApiRate> => {
    const bucket = rateLimitBucket(method)
    const limit = rateLimitValue(bucket)
    const now = new Date()

    return getDb().transaction(async (tx) => {
        const isCounter = and(eq(developerApiRateLimit.tokenId, tokenId), eq(developerApiRateLimit.bucket, bucket))
        await tx
            .insert(developerApiRateLimit)
            .values({ tokenId, bucket, windowStartedAt: now, requestCount: 0 })
            .onDuplicateKeyUpdate({ set: { windowStartedAt: sql`${developerApiRateLimit.windowStartedAt}` } })
        const [row] = await tx.select().from(developerApiRateLimit).where(isCounter).limit(1).for('update')
        if (!row) throw new ApiError('INTERNAL_ERROR')

        const isWindowOver = now.getTime() - row.windowStartedAt.getTime() >= WINDOW_MS
        const windowStartedAt = isWindowOver ? now : row.windowStartedAt
        const usedCount = isWindowOver ? 0 : row.requestCount
        const reset = toResetSeconds(windowStartedAt)

        if (usedCount >= limit) {
            const retryAfter = Math.max(1, Math.ceil((windowStartedAt.getTime() + WINDOW_MS - now.getTime()) / MILLISECONDS_PER_SECOND))
            throw new ApiError('RATE_LIMITED', 'error.rateLimited', { details: { retryAfter, limit, reset } })
        }

        await tx
            .update(developerApiRateLimit)
            .set({ windowStartedAt, requestCount: usedCount + 1, updatedAt: now })
            .where(isCounter)
        return { limit, remaining: limit - usedCount - 1, reset }
    })
}
