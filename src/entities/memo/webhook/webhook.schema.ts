import { z } from 'zod'
import { countSchema, isoDateStringSchema } from '@shared/api/api-envelope'

/** What a webhook can hear of. */
export const WEBHOOK_EVENTS = [
    'page.created',
    'page.updated',
    'page.moved',
    'page.trashed',
    'page.restored',
    'page.published',
    'page.unpublished',
    'comment.created',
    'reminder.due',
] as const

export type WebhookEvent = (typeof WEBHOOK_EVENTS)[number]

export const DELIVERY_STATUSES = ['waiting', 'sending', 'delivered', 'failed'] as const
export const DELIVERY_FILTERS = ['all', 'delivered', 'waiting', 'failed'] as const

export type DeliveryFilter = (typeof DELIVERY_FILTERS)[number]
export type DeliveryStatus = (typeof DELIVERY_STATUSES)[number]

export const webhookSchema = z.object({
    id: z.string(),
    name: z.string(),
    url: z.string(),
    /** Those that the app does not know stay as they are. */
    events: z.array(z.string()),
    /** Only what happens to this page and those below it. */
    pageId: z.string().nullable(),
    /** The hub turns it off by itself when nothing arrives for days. */
    isActive: z.boolean(),
    failingSince: isoDateStringSchema.nullable(),
    createdAt: isoDateStringSchema,
})

export const webhookDeliverySchema = z.object({
    id: z.string(),
    event: z.string(),
    payload: z.unknown(),
    status: z.enum(DELIVERY_STATUSES),
    attempts: countSchema,
    nextAt: isoDateStringSchema.nullable(),
    responseStatus: countSchema.nullable(),
    /** Why there was no answer. */
    failure: z.string().nullable(),
    durationMs: countSchema.nullable(),
    createdAt: isoDateStringSchema,
})

export type Webhook = z.output<typeof webhookSchema>
export type WebhookDelivery = z.output<typeof webhookDeliverySchema>
export type WebhookDraft = Pick<Webhook, 'name' | 'url' | 'events' | 'pageId'>
export type WebhookChanges = Partial<Pick<Webhook, 'name' | 'url' | 'events' | 'isActive'>>
