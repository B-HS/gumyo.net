import { z } from 'zod'

const sessionUserSchema = z.object({
    id: z.string(),
    name: z.string(),
    email: z.string().nullable(),
    image: z.string().nullable(),
    role: z.string(),
    loginId: z.string().nullable(),
})

export const sessionSchema = z.object({ user: sessionUserSchema }).nullable()

/** The answer to signing in with the id and the password of the game. */
export const signedInPlayerSchema = z.object({
    user: z.object({ id: z.string(), login_id: z.string(), name: z.string(), role: z.string() }),
})

/** `loginId` is the id of the game account. It is `null` while a user who signed in with GitHub or Google has not linked one. */
export type SessionUser = z.infer<typeof sessionUserSchema>
export type Session = z.infer<typeof sessionSchema>
export type SignInInput = { id: string; password: string }
export type SignUpInput = SignInInput & { email: string; name: string }
