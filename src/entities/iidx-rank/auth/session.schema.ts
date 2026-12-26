import { z } from 'zod'

const sessionUserSchema = z.object({ id: z.uuid(), name: z.string(), email: z.string(), role: z.string() })

export const sessionSchema = z.object({ user: sessionUserSchema }).nullable()
