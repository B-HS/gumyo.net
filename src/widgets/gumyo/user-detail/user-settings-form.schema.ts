import { z } from 'zod'
import { type User, USER_ROLES } from '@entities/gumyo/user/user.schema'
import { QUOTA_UNITS, readQuota, toQuotaValue } from '@features/gumyo/quota-input/quota-value'

const ADMIN_ROLE = 'admin'

const quotaValueSchema = z.object({ amount: z.string(), unit: z.enum(QUOTA_UNITS) }).superRefine((value, context) => {
    const { message } = readQuota(value)
    if (message !== null) context.addIssue({ code: 'custom', message })
})

/** `null` is a field that was not touched, so that it keeps following the value of the hub. */
export const userSettingsFormSchema = z.object({
    roles: z.array(z.string()).min(1, '역할을 하나 이상 고르세요.').nullable(),
    quota: quotaValueSchema.nullable(),
})

export type UserSettingsFormValues = z.infer<typeof userSettingsFormSchema>

type SavedSettings = Pick<User, 'roles' | 'storageQuotaBytes'>

const hasSameRoles = (left: readonly string[], right: readonly string[]) => left.length === right.length && left.every((role) => right.includes(role))

/** Every role to show. One that this app does not know yet is kept, because saving sends the whole list. */
export const listRoleChoices = (savedRoles: readonly string[]) => [...new Set<string>([...USER_ROLES, ...savedRoles])]

export const toggleRole = (roles: readonly string[], role: string, isChecked: boolean) =>
    isChecked ? [...roles, role] : roles.filter((name) => name !== role)

/** Values on the screen: what was typed, else what the hub has. */
export const toShownSettings = ({ roles, quota }: UserSettingsFormValues, saved: SavedSettings) => ({
    roles: roles ?? saved.roles,
    quota: quota ?? toQuotaValue(saved.storageQuotaBytes),
})

/** The typed values that differ from the hub. A quota that cannot be read counts as a change. */
export const listChangedSettings = ({ roles, quota }: UserSettingsFormValues, saved: SavedSettings) => ({
    roles: roles !== null && !hasSameRoles(roles, saved.roles) ? roles : null,
    quota: quota !== null && readQuota(quota).bytes !== saved.storageQuotaBytes ? quota : null,
})

export type AdminChange = 'grant' | 'revoke' | 'revoke-self'

export const findAdminChange = (savedRoles: readonly string[], roles: readonly string[] | null, isSelf: boolean): AdminChange | null => {
    if (roles === null || savedRoles.includes(ADMIN_ROLE) === roles.includes(ADMIN_ROLE)) return null
    if (roles.includes(ADMIN_ROLE)) return 'grant'

    return isSelf ? 'revoke-self' : 'revoke'
}
