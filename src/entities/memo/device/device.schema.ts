import { z } from 'zod'
import { isoDateStringSchema } from '@shared/api/api-envelope'

/** A browser or an app that the hub knows of. */
export const memoDeviceSchema = z.object({
    id: z.string(),
    name: z.string(),
    /** Whether the hub can tell it something while it is closed. */
    isReachable: z.boolean(),
    lastUsedAt: isoDateStringSchema,
})

export const memoDeviceListSchema = z.object({
    items: z.array(memoDeviceSchema),
    /** What browsers subscribe with. `null` when the hub sends nothing to them. */
    webPushKey: z.string().nullable(),
})

export const memoDeviceTrialSchema = z.object({ isDelivered: z.boolean() })

export type MemoDevice = z.output<typeof memoDeviceSchema>

/** How a browser is now. */
export type BrowserState = { name: string; subscription: PushSubscriptionJSON }
