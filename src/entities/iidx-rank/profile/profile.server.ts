import 'server-only'
import { unstable_rethrow } from 'next/navigation'
import { z } from 'zod'
import { deleteUploadedFile, isOwnedFile } from '@entities/iidx-rank/file/file.server'
import {
    MyProfileSchema,
    ProfileUpdateInputSchema,
    USER_LIST_PAGE_SIZE,
    UserListSchema,
    type ProfileUpdateInput,
    type UserList,
} from '@entities/iidx-rank/profile/profile.dto'
import {
    countListedUsers,
    deleteFollow,
    insertFollow,
    readListedUsers,
    readMyProfile,
    readProfile,
    readProfileRecords,
    readSitemapProfileRows,
    readVisibleProfileOwner,
    writeMyProfile,
} from '@entities/iidx-rank/profile/profile.storage'
import { HANDLE_PATTERN, HandleSchema } from '@entities/iidx-rank/profile/user-summary.dto'
import { createDefaultHandle, ensureUserProfile } from '@entities/iidx-rank/profile/user-summary.server'
import { toApiError, toLoggableError } from '@shared/api/api-error'
import { SITEMAP_ENTITY_LIMIT, SITEMAP_REVALIDATE_SECONDS } from '@shared/constants/sitemap'
import { RECENT_USERS_TAG } from '@shared/iidx-rank/server/cache-tags'
import { createCachedQuery } from '@shared/iidx-rank/server/create-cached-query'
import { createPagination } from '@shared/lib/pagination'

const USER_LIST_REVALIDATE_SECONDS = 60

const runProfileQuery = async <Data>(load: () => Promise<Data>) => {
    try {
        return await load()
    } catch (error) {
        unstable_rethrow(error)
        throw error instanceof z.ZodError ? error : toApiError(error)
    }
}

const ensureOwnDefaultProfile = async (handle: string, viewerId: string | null) => {
    if (viewerId !== null && handle === createDefaultHandle(viewerId)) await ensureUserProfile(viewerId)
}

const deletePreviousAvatar = async (userId: string, avatarKey: string) => {
    try {
        await deleteUploadedFile(userId, avatarKey)
    } catch (error) {
        console.error('[iidx-rank] 이전 프로필 사진을 지우지 못했습니다.', toLoggableError(error))
    }
}

export const getMyProfile = async (userId: string) => {
    const validatedUserId = MyProfileSchema.shape.userId.parse(userId)

    return await runProfileQuery(async () => {
        await ensureUserProfile(validatedUserId)

        return await readMyProfile(validatedUserId)
    })
}

export const updateMyProfile = async (userId: string, input: ProfileUpdateInput) => {
    const validatedUserId = MyProfileSchema.shape.userId.parse(userId)
    const validatedInput = ProfileUpdateInputSchema.parse(input)

    await ensureUserProfile(validatedUserId)

    if (validatedInput.avatarKey !== null && !(await isOwnedFile(validatedUserId, validatedInput.avatarKey, 'avatar'))) {
        return { status: 'AVATAR_NOT_OWNED' as const }
    }

    const result = await writeMyProfile(validatedUserId, validatedInput)

    if (result.status !== 'UPDATED') return { status: result.status }

    if (result.previousAvatarKey !== null && result.previousAvatarKey !== validatedInput.avatarKey) {
        await deletePreviousAvatar(validatedUserId, result.previousAvatarKey)
    }

    const profile = await readMyProfile(validatedUserId)

    if (!profile) return { status: 'PROFILE_MISSING' as const }

    return { status: 'UPDATED' as const, profile }
}

export const getProfile = async (handle: string, viewerId: string | null) => {
    const validatedHandle = HandleSchema.parse(handle)

    return await runProfileQuery(async () => {
        await ensureOwnDefaultProfile(validatedHandle, viewerId)

        return await readProfile(validatedHandle, viewerId)
    })
}

export const getProfileRecords = async (handle: string, viewerId: string | null) => {
    const validatedHandle = HandleSchema.parse(handle)

    return await runProfileQuery(async () => {
        await ensureOwnDefaultProfile(validatedHandle, viewerId)

        return await readProfileRecords(validatedHandle, viewerId)
    })
}

export const setProfileFollow = async (viewerId: string, handle: string, shouldFollow: boolean) => {
    const validatedHandle = HandleSchema.parse(handle)
    const target = await readVisibleProfileOwner(validatedHandle, viewerId)

    if (!target) return { status: 'NOT_FOUND' as const }
    if (target.userId === viewerId) return { status: 'SELF' as const }

    await (shouldFollow ? insertFollow : deleteFollow)(viewerId, target.userId)

    const profile = await readProfile(validatedHandle, viewerId)

    if (!profile) return { status: 'NOT_FOUND' as const }

    return { status: 'UPDATED' as const, profile }
}

const readUserList = async (page: number) => {
    const [users, total] = await Promise.all([readListedUsers(page), countListedUsers()])

    return UserListSchema.parse({ users, pagination: createPagination({ page, limit: USER_LIST_PAGE_SIZE, total }) })
}

const readCachedUserList = createCachedQuery<[page: number], UserList>('user-list', readUserList, {
    revalidate: USER_LIST_REVALIDATE_SECONDS,
    tags: () => [RECENT_USERS_TAG],
})

export const getUserList = (page: number) => runProfileQuery(() => readCachedUserList(page))

const readSitemapProfiles = async () => {
    const rows = await readSitemapProfileRows(SITEMAP_ENTITY_LIMIT)

    return rows
        .filter((row) => HANDLE_PATTERN.test(row.handle))
        .map(({ handle, updatedAt, recordsUpdatedAt }) => ({
            handle,
            updatedAt: recordsUpdatedAt !== null && Date.parse(recordsUpdatedAt) > Date.parse(updatedAt) ? recordsUpdatedAt : updatedAt,
        }))
}

const readCachedSitemapProfiles = createCachedQuery('sitemap-profiles', readSitemapProfiles, { revalidate: SITEMAP_REVALIDATE_SECONDS })

export const getSitemapProfiles = () => runProfileQuery(readCachedSitemapProfiles)
