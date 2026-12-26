import { z } from 'zod'
import { HandleSchema } from '@entities/iidx-rank/profile/user-summary.dto'

/**
 * Who is signed in. `hub` is missing for those who signed in with a password, and its email is masked. `account` is missing until one is chosen.
 * `mark` tells the users of the hub apart. It goes back with a change of the account, so nobody changes the account of somebody else.
 */
export const ConnectionSchema = z.object({
    hub: z.object({ name: z.string(), email: z.string(), mark: z.string() }).nullable(),
    account: z
        .object({
            handle: HandleSchema,
            email: z.string().nullable(),
            hasPassword: z.boolean(),
            linkedAt: z.iso.datetime().nullable(),
            isEmpty: z.boolean(),
        })
        .nullable(),
})
export type Connection = z.infer<typeof ConnectionSchema>
export type HubIdentity = NonNullable<Connection['hub']>
export type LinkedAccount = NonNullable<Connection['account']>

export type AccountCredentials = { email: string; password: string }
export type NewPassword = { password: string; revokeOthers: boolean }
