import 'server-only'
import { and, desc, eq, inArray, isNotNull, sum } from 'drizzle-orm'
import type { ProfileSettings, PublicProfile } from '@entities/trip/profile/profile.type'
import type { ProfileUpdateValues } from '@entities/trip/profile/profile.validate'
import type { TripTransaction } from '@entities/trip/trip/touch-trip'
import { findPublicTripCardPage, publicTripCondition } from '@entities/trip/trip/trip-explore.repository'
import { purgeTripUploadObjects } from '@entities/trip/upload/upload-purge.repository'
import { ApiError } from '@shared/api/api-error'
import { SITEMAP_ENTITY_LIMIT } from '@shared/constants/sitemap'
import type { UploadKind } from '@shared/trip/constants/upload'
import type { MessageKey } from '@shared/trip/lib/message-key'
import { getDb } from '@shared/trip/server/db/client'
import { isDuplicateEntry } from '@shared/trip/server/db/is-duplicate-entry'
import { readForRender } from '@shared/trip/server/db/read-for-render'
import { tripUpload, user } from '@shared/trip/server/db/schema/auth'
import { tripPointLedger } from '@shared/trip/server/db/schema/community'
import { trip, tripLike } from '@shared/trip/server/db/schema/trip'

const NO_POINTS = 0
const ISSUE = {
    PROFILE_NOT_FOUND: 'error.profileNotFound',
    UPLOAD_NOT_FOUND: 'error.uploadNotFound',
    USERNAME_TAKEN: 'error.usernameTaken',
} as const satisfies Record<string, MessageKey>

const profileSettingsColumns = { name: user.name, username: user.username, image: user.image, bannerUrl: user.bannerUrl, bio: user.bio }

const findPoints = async (userId: string) => {
    const [row] = await getDb()
        .select({ value: sum(tripPointLedger.delta) })
        .from(tripPointLedger)
        .where(eq(tripPointLedger.userId, userId))
    return Number(row?.value ?? NO_POINTS)
}

export const findProfileByUsername = (username: string) =>
    readForRender(async () => {
        const [row] = await getDb()
            .select({ id: user.id, ...profileSettingsColumns, createdAt: user.createdAt })
            .from(user)
            .where(eq(user.username, username))
            .limit(1)
        if (!row) return null
        const { createdAt, ...rest } = row
        return { ...rest, points: await findPoints(row.id), createdAt: createdAt.toISOString() } satisfies PublicProfile
    })

/** For administrators only. The public profile does not say whether the user is banned. */
export const findIsUserBanned = (userId: string) =>
    readForRender(async () => {
        const [row] = await getDb().select({ banned: user.banned }).from(user).where(eq(user.id, userId)).limit(1)
        return row?.banned ?? false
    })

export const findProfileSettings = (userId: string) =>
    readForRender(async () => {
        const [row] = await getDb().select(profileSettingsColumns).from(user).where(eq(user.id, userId)).limit(1)
        return row === undefined ? null : (row satisfies ProfileSettings)
    })

const readSavedSettings = async (userId: string) => {
    const settings = await findProfileSettings(userId)
    if (settings === null) throw new ApiError('NOT_FOUND', ISSUE.PROFILE_NOT_FOUND)
    return settings
}

const lockUploadUrl = async (tx: TripTransaction, uploadId: string | null, ownerId: string, kind: UploadKind) => {
    if (uploadId === null) return null
    const [row] = await tx
        .select({ url: tripUpload.url })
        .from(tripUpload)
        .where(and(eq(tripUpload.id, uploadId), eq(tripUpload.ownerId, ownerId), eq(tripUpload.kind, kind)))
        .limit(1)
        .for('update')
    if (!row) throw new ApiError('VALIDATION_ERROR', ISSUE.UPLOAD_NOT_FOUND)
    return row.url
}

const findUploadKeys = async (tx: TripTransaction, ownerId: string, urls: readonly (string | null)[]) => {
    const uploadUrls = urls.filter((url) => url !== null)
    if (uploadUrls.length === 0) return []
    const rows = await tx
        .select({ key: tripUpload.key })
        .from(tripUpload)
        .where(and(eq(tripUpload.ownerId, ownerId), inArray(tripUpload.url, uploadUrls)))
    return rows.map((row) => row.key)
}

const saveProfile = (userId: string, { name, bio, avatarUploadId, bannerUploadId }: ProfileUpdateValues) =>
    getDb().transaction(async (tx) => {
        const [previous] = await tx
            .select({ image: user.image, bannerUrl: user.bannerUrl })
            .from(user)
            .where(eq(user.id, userId))
            .limit(1)
            .for('update')
        if (!previous) throw new ApiError('NOT_FOUND', ISSUE.PROFILE_NOT_FOUND)

        const image = avatarUploadId === undefined ? previous.image : await lockUploadUrl(tx, avatarUploadId, userId, 'avatar')
        const bannerUrl = bannerUploadId === undefined ? previous.bannerUrl : await lockUploadUrl(tx, bannerUploadId, userId, 'banner')
        await tx.update(user).set({ name, bio, image, bannerUrl, bannerUploadId }).where(eq(user.id, userId))

        const replacedUrls = [previous.image === image ? null : previous.image, previous.bannerUrl === bannerUrl ? null : previous.bannerUrl]
        return findUploadKeys(tx, userId, replacedUrls)
    })

/**
 * Saves the profile, then deletes the pictures that it replaced. An id that is `undefined` keeps the picture and `null` removes it.
 * The new uploads stay locked until the commit, so that the purge of unused files cannot delete them in between.
 */
export const updateProfile = async (userId: string, values: ProfileUpdateValues) => {
    await purgeTripUploadObjects(await saveProfile(userId, values))
    return readSavedSettings(userId)
}

/** The unique key decides, so two people who pick the same name at the same time cannot both get it. */
export const changeUsername = async (userId: string, username: string) => {
    try {
        await getDb().update(user).set({ username }).where(eq(user.id, userId))
    } catch (error) {
        if (isDuplicateEntry(error)) throw new ApiError('VALIDATION_ERROR', ISSUE.USERNAME_TAKEN)
        throw error
    }
    return readSavedSettings(userId)
}

export const findPublicTripsByOwner = (userId: string, page: number) =>
    findPublicTripCardPage(and(publicTripCondition(), eq(trip.ownerId, userId)), page)

export const findLikedTrips = (userId: string, page: number) =>
    findPublicTripCardPage(
        and(publicTripCondition(), inArray(trip.id, getDb().select({ tripId: tripLike.tripId }).from(tripLike).where(eq(tripLike.userId, userId)))),
        page,
    )

/** Lists the most recently updated profiles for the sitemap. Banned users and users without a username are left out. */
export const findPublicProfilesForSitemap = () =>
    readForRender(() =>
        getDb()
            .select({ username: user.username, updatedAt: user.updatedAt })
            .from(user)
            .where(and(isNotNull(user.username), eq(user.banned, false)))
            .orderBy(desc(user.updatedAt))
            .limit(SITEMAP_ENTITY_LIMIT),
    )
