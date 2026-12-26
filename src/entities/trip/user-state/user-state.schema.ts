import { z } from 'zod'

export const tripUserStateSchema = z.object({
    scheduleCheckedIds: z.array(z.string()),
    bookingCheckedIds: z.array(z.string()),
    memos: z.record(z.string(), z.string()),
})

export const savedCheckSchema = z.object({ id: z.string(), checked: z.boolean() })

export const savedMemoSchema = z.object({ id: z.string(), content: z.string() })
