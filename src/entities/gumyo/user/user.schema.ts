import { z } from 'zod'
import { countSchema, createApiDataSchema, createApiPageSchema, isoDateStringSchema } from '@shared/api/api-envelope'
import { booleanParam, createEnumParam, pageParam, SORT_ORDERS, textParam } from '@shared/gumyo/lib/list-query'

export const USER_ROLES = ['admin', 'editor', 'operator', 'user'] as const

export type UserRole = (typeof USER_ROLES)[number]

export const USER_SORTS = ['createdAt', 'email', 'name', 'storageUsed'] as const

export type UserSort = (typeof USER_SORTS)[number]

const DEFAULT_BAN_REASON = 'No reason'
const EMPTY_BAN_REASON_TEXT = '사유 없음'

export const userListQuerySchema = z.object({
    q: textParam,
    role: createEnumParam(USER_ROLES),
    banned: booleanParam,
    sort: createEnumParam(USER_SORTS),
    order: createEnumParam(SORT_ORDERS),
    page: pageParam,
})

export type UserListQuery = Partial<z.infer<typeof userListQuerySchema>> & { limit?: number }

const userSchema = z.object({
    id: z.string(),
    email: z.string(),
    name: z.string(),
    image: z.string().nullable(),
    roles: z.array(z.string()),
    banned: z.boolean(),
    banReason: z.string().nullable(),
    banExpires: isoDateStringSchema.nullable(),
    timezone: z.string(),
    storageQuotaBytes: countSchema,
    storageUsedBytes: countSchema,
    lastSessionAt: isoDateStringSchema.nullable(),
    createdAt: isoDateStringSchema,
})

export type User = z.infer<typeof userSchema>

const userRecordSchema = userSchema.extend({ emailVerified: z.boolean(), updatedAt: isoDateStringSchema })

const userDetailSchema = z.object({
    user: userRecordSchema,
    accounts: z.array(z.object({ id: z.string(), providerId: z.string(), accountId: z.string(), createdAt: isoDateStringSchema })),
    usage: z.object({
        storageUsedBytes: countSchema,
        mailAccounts: countSchema,
        events: countSchema,
        assets: countSchema,
        comments: countSchema,
    }),
})

export type UserDetail = z.infer<typeof userDetailSchema>

export const userListApiSchema = createApiPageSchema(userSchema)
export const userDetailApiSchema = createApiDataSchema(userDetailSchema)
export const userRecordApiSchema = createApiDataSchema(userRecordSchema)

export const userQuotaInputSchema = z.object({ userId: z.string().min(1), storageQuotaBytes: countSchema })

export type UserQuotaInput = z.infer<typeof userQuotaInputSchema>

export const userRolesInputSchema = z.object({ userId: z.string().min(1), role: z.array(z.string().min(1)).min(1) })

export type UserRolesInput = z.infer<typeof userRolesInputSchema>

/** `banExpiresIn` is in whole seconds. The hub reads 0 as a ban without an end, so only a missing value may mean that. */
export const userBanInputSchema = z.object({
    userId: z.string().min(1),
    banReason: z.string().trim().optional(),
    banExpiresIn: z.number().int().positive().optional(),
})

export type UserBanInput = z.infer<typeof userBanInputSchema>

/** Reason of a ban for the screen. The hub stores an English default when none was given. */
export const getBanReasonText = (reason: string | null) => {
    const text = reason?.trim() ?? ''
    return text === '' || text === DEFAULT_BAN_REASON ? EMPTY_BAN_REASON_TEXT : text
}
