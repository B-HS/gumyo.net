import 'server-only'
import { eq, sql } from 'drizzle-orm'
import type { TripTransaction } from '@entities/trip/trip/touch-trip'
import type { ShareSettings } from '@entities/trip/trip/trip.type'
import type { ShareSettingsValues } from '@entities/trip/trip/trip.validate'
import { ApiError } from '@shared/api/api-error'
import { getDb } from '@shared/trip/server/db/client'
import { isDuplicateEntry } from '@shared/trip/server/db/is-duplicate-entry'
import { trip } from '@shared/trip/server/db/schema/trip'

const SHARE_SLUG_SUFFIX_LENGTH = 8
const SHARE_SLUG_ATTEMPTS = 5
const SHARE_SLUG_MAX_LENGTH = 64
const SHARE_SLUG_BASE_MAX_LENGTH = SHARE_SLUG_MAX_LENGTH - SHARE_SLUG_SUFFIX_LENGTH - '-'.length
const BASE36_RADIX = 36
const FALLBACK_SLUG_BASE = 'trip'

const slugifyDestination = (destination: string) => {
    const ascii = destination
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .slice(0, SHARE_SLUG_BASE_MAX_LENGTH)
        .replace(/^-+|-+$/g, '')
    return ascii.length > 0 ? ascii : FALLBACK_SLUG_BASE
}

const randomSlugSuffix = () =>
    Array.from(crypto.getRandomValues(new Uint8Array(SHARE_SLUG_SUFFIX_LENGTH)), (byte) => (byte % BASE36_RADIX).toString(BASE36_RADIX)).join('')

const saveShareSettings = async (tx: TripTransaction, tripId: string, { slug, isPublic }: ShareSettings) => {
    try {
        await tx
            .update(trip)
            .set({ shareSlug: slug, isPublic, updatedAt: new Date(), revision: sql`${trip.revision} + 1` })
            .where(eq(trip.id, tripId))
        return true
    } catch (error) {
        if (isDuplicateEntry(error)) return false
        throw error
    }
}

/** The unique key of the address decides who gets it, so two trips that ask for the same one at the same time cannot both have it. */
export const updateShareSettings = async (tripId: string, { slug: requestedSlug, isPublic }: ShareSettingsValues): Promise<ShareSettings> =>
    getDb().transaction(async (tx) => {
        const [current] = await tx
            .select({ shareSlug: trip.shareSlug, destination: trip.destination })
            .from(trip)
            .where(eq(trip.id, tripId))
            .for('update')
        if (!current) throw new ApiError('NOT_FOUND', 'error.tripNotFound')

        const knownSlug = requestedSlug ?? current.shareSlug
        if (knownSlug !== null) {
            const settings = { slug: knownSlug, isPublic }
            if (await saveShareSettings(tx, tripId, settings)) return settings
            throw new ApiError('VALIDATION_ERROR', 'error.slugTaken')
        }

        const base = slugifyDestination(current.destination)
        for (let attempt = 0; attempt < SHARE_SLUG_ATTEMPTS; attempt += 1) {
            const settings = { slug: `${base}-${randomSlugSuffix()}`, isPublic }
            if (await saveShareSettings(tx, tripId, settings)) return settings
        }
        throw new ApiError('INTERNAL_ERROR', 'error.slugGenerateFailed')
    })

export const findTripShareSlug = async (tripId: string) => {
    const [row] = await getDb().select({ shareSlug: trip.shareSlug }).from(trip).where(eq(trip.id, tripId))
    return row?.shareSlug ?? null
}
