import { z } from 'zod'

export const sessionUserSchema = z.object({
    id: z.string(),
    name: z.string(),
    email: z.string(),
    image: z.string().nullish(),
    role: z.string().nullish(),
})

export type SessionUser = z.infer<typeof sessionUserSchema>

export const sessionSchema = z
    .object({
        user: sessionUserSchema,
        timezone: z.string().optional().catch(undefined),
        permissions: z.record(z.string(), z.array(z.string())).default({}),
    })
    .nullable()

export const parseSessionOrNull = (value: unknown) => {
    const parsed = sessionSchema.safeParse(value)
    if (parsed.success) return parsed.data

    console.error(`[auth] 세션 응답이 계약과 다르다\n${z.prettifyError(parsed.error)}`)
    return null
}
