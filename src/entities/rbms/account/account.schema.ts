import { z } from 'zod'

export const linkedAccountSchema = z.object({
    id: z.string(),
    name: z.string(),
    linked_at: z.number().int().nullable(),
    has_password: z.boolean(),
})

/**
 * Who is signed in. `hub` is `null` for a visitor who came in with the password of the game, and its email is masked.
 * `mark` tells the users of the hub apart. It goes back with a change of the account, so nobody changes the account of somebody else.
 */
export const accountConnectionSchema = z.object({
    hub: z.object({ name: z.string(), email: z.string(), mark: z.string() }).nullable(),
    account: linkedAccountSchema.nullable(),
})

export type LinkedAccount = z.infer<typeof linkedAccountSchema>
export type AccountConnection = z.infer<typeof accountConnectionSchema>
export type NewAccountInput = { id: string; password: string; name: string | null }
export type NewPasswordInput = { password: string; revoke_others?: boolean }
