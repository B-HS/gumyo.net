import { postAuthAdmin } from '@entities/gumyo/user/post-auth-admin'
import {
    type UserBanInput,
    userBanInputSchema,
    userDetailApiSchema,
    userListApiSchema,
    type UserListQuery,
    type UserQuotaInput,
    userQuotaInputSchema,
    userRecordApiSchema,
    type UserRolesInput,
    userRolesInputSchema,
} from '@entities/gumyo/user/user.schema'
import { createPathIdSchema } from '@shared/api/api-envelope'
import { ApiError } from '@shared/api/api-error'
import { clientFetch, fetchHub } from '@shared/api/client-fetch'
import { createHubUrl } from '@shared/api/hub-url'

const USER_PATH = '/api/admin/users'
const USER_ID_MAX_LENGTH = 255

const userIdSchema = createPathIdSchema(USER_ID_MAX_LENGTH)

const createUserPath = (id: string) => {
    const parsed = userIdSchema.safeParse(id)
    if (!parsed.success) throw new ApiError('NOT_FOUND')
    return `${USER_PATH}/${encodeURIComponent(parsed.data)}`
}

export const getUserList = async (query: UserListQuery, request = fetchHub) => request(USER_PATH, userListApiSchema, query)

/** Reads one user. An ID that no user can have fails with `NOT_FOUND`, like the ID of a user who is gone. */
export const getUserDetail = async (id: string, request = fetchHub) => request(createUserPath(id), userDetailApiSchema)

export const updateUserQuota = async (input: UserQuotaInput) => {
    const { userId, storageQuotaBytes } = userQuotaInputSchema.parse(input)
    return clientFetch(createHubUrl(createUserPath(userId)), userRecordApiSchema, { method: 'PATCH', body: { storageQuotaBytes } })
}

export const setUserRoles = async (input: UserRolesInput) => postAuthAdmin('set-role', userRolesInputSchema.parse(input))

/** Bans a user and ends all of their sessions. */
export const banUser = async (input: UserBanInput) => postAuthAdmin('ban-user', userBanInputSchema.parse(input))

export const unbanUser = async (userId: string) => postAuthAdmin('unban-user', { userId })
