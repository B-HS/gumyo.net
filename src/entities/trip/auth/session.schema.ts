import { z } from 'zod'

/** The `role` is the one for this site. Somebody without a profile, or whose consent is older than the documents, may only look around. */
export const tripSessionSchema = z
    .object({
        user: z.object({
            id: z.string(),
            name: z.string(),
            email: z.string(),
            username: z.string().nullable(),
            image: z.string().nullable(),
            role: z.string(),
            hasProfile: z.boolean(),
            hasAgreed: z.boolean(),
        }),
    })
    .nullable()
