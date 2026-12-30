import { z } from 'zod'

/** Fields that name the user a record belongs to. */
export const ownerShape = { userId: z.string(), userEmail: z.string() }
