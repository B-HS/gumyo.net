import 'server-only'
import { createHash } from 'node:crypto'
import { and, eq, lt, sql } from 'drizzle-orm'
import type { TripTransaction } from '@entities/trip/trip/touch-trip'
import { ApiError } from '@shared/api/api-error'
import { HTTP_STATUS } from '@shared/constants/http-status'
import { getSiteRoot } from '@shared/constants/site'
import { getDb } from '@shared/trip/server/db/client'
import { developerApiIdempotency } from '@shared/trip/server/db/schema/developer-api'

const PROCESSING_TTL_MS = 10 * 60 * 1000
const COMPLETED_RETENTION_MS = 30 * 24 * 60 * 60 * 1000
const INTERNAL_PATH_PREFIX = `${getSiteRoot('trip')}/`

export type IdempotencyReplay = { response: unknown; status: number; headers?: Record<string, string> }
export type IdempotencyClaim = { replay: IdempotencyReplay | null; claimNonce: string }
export type IdempotentMutationResult<T> = { response: T; status?: number; headers?: Record<string, string>; afterCommit?: () => Promise<void> }

const isKeyOf = (tokenId: string, key: string) => and(eq(developerApiIdempotency.tokenId, tokenId), eq(developerApiIdempotency.idempotencyKey, key))

const claimIdempotency = async (tx: TripTransaction, tokenId: string, key: string, requestHash: string): Promise<IdempotencyClaim> => {
    const claimNonce = crypto.randomUUID()
    await tx
        .insert(developerApiIdempotency)
        .values({ tokenId, idempotencyKey: key, requestHash, status: 'processing', claimNonce })
        .onDuplicateKeyUpdate({ set: { claimNonce: sql`${developerApiIdempotency.claimNonce}` } })
    const [row] = await tx.select().from(developerApiIdempotency).where(isKeyOf(tokenId, key)).limit(1).for('update')
    if (!row) throw new ApiError('INTERNAL_ERROR')
    if (row.claimNonce === claimNonce) return { replay: null, claimNonce }
    if (row.requestHash !== requestHash) throw new ApiError('VALIDATION_ERROR', 'error.idempotencyKeyConflict')
    if (row.status === 'completed') {
        return {
            replay: { response: row.response, status: row.responseStatus ?? HTTP_STATUS.OK, headers: row.responseHeaders ?? undefined },
            claimNonce: row.claimNonce,
        }
    }
    if (row.claimedAt.getTime() >= Date.now() - PROCESSING_TTL_MS) throw new ApiError('VALIDATION_ERROR', 'error.idempotencyInProgress')

    await tx.update(developerApiIdempotency).set({ claimedAt: new Date(), claimNonce }).where(isKeyOf(tokenId, key))
    return { replay: null, claimNonce }
}

const toPublicPath = (pathname: string) => (pathname.startsWith(INTERNAL_PATH_PREFIX) ? pathname.slice(INTERNAL_PATH_PREFIX.length - 1) : pathname)

/** Hashes the method, the public path and the body. Stored keys are kept for 30 days, so changing any part breaks their replay. */
export const requestFingerprint = (request: Request, body: unknown) =>
    createHash('sha256')
        .update(JSON.stringify({ method: request.method, path: toPublicPath(new URL(request.url).pathname), body }))
        .digest('hex')

/** Claims the key, runs the mutation and stores its response in one transaction. `afterCommit` runs only when the mutation was saved by this call. */
export const runIdempotentMutation = async <T>(
    tokenId: string,
    key: string,
    requestHash: string,
    mutation: (tx: TripTransaction, claimNonce: string) => Promise<IdempotentMutationResult<T>>,
) => {
    const { afterCommit, ...result } = await getDb().transaction(async (tx) => {
        const { replay, claimNonce } = await claimIdempotency(tx, tokenId, key, requestHash)
        if (replay !== null) return { ...replay, afterCommit: undefined }

        const { response, status = HTTP_STATUS.OK, headers, afterCommit } = await mutation(tx, claimNonce)
        await tx
            .update(developerApiIdempotency)
            .set({ status: 'completed', response, responseHeaders: headers ?? {}, responseStatus: status, completedAt: new Date() })
            .where(isKeyOf(tokenId, key))
        return { response, status, headers, afterCommit }
    })
    await afterCommit?.()
    return result
}

/** Deletes abandoned claims and the responses that are past the retention period. */
export const pruneExpiredIdempotency = async () => {
    const processingCutoff = new Date(Date.now() - PROCESSING_TTL_MS * 2)
    const completedCutoff = new Date(Date.now() - COMPLETED_RETENTION_MS)
    const db = getDb()
    const [abandoned] = await db
        .delete(developerApiIdempotency)
        .where(and(eq(developerApiIdempotency.status, 'processing'), lt(developerApiIdempotency.claimedAt, processingCutoff)))
    const [completed] = await db
        .delete(developerApiIdempotency)
        .where(and(eq(developerApiIdempotency.status, 'completed'), lt(developerApiIdempotency.completedAt, completedCutoff)))
    return { abandoned: abandoned.affectedRows, completed: completed.affectedRows }
}
