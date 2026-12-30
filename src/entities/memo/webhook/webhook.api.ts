import { z } from 'zod'
import {
    type DeliveryFilter,
    type WebhookChanges,
    webhookDeliverySchema,
    type WebhookDraft,
    webhookSchema,
} from '@entities/memo/webhook/webhook.schema'
import { createApiDataSchema } from '@shared/api/api-envelope'
import { clientFetch } from '@shared/api/client-fetch'
import { createHubUrl } from '@shared/api/hub-url'

const WEBHOOKS_PATH = '/api/memo/webhooks'
const PAGE_SIZE = 50

const listSchema = createApiDataSchema(z.array(webhookSchema))
const oneSchema = createApiDataSchema(webhookSchema)
/** Nobody can read the secret again. */
const withSecretSchema = createApiDataSchema(webhookSchema.extend({ secret: z.string() }))
const deliverySchema = createApiDataSchema(webhookDeliverySchema)
const deliveriesSchema = createApiDataSchema(z.object({ items: z.array(webhookDeliverySchema), nextCursor: z.string().nullable() }))

const createUrl = (id: string, part = '') => createHubUrl(`${WEBHOOKS_PATH}/${encodeURIComponent(id)}${part}`)

export const webhookApi = {
    list: (signal?: AbortSignal) => clientFetch(createHubUrl(WEBHOOKS_PATH), listSchema, { signal }),
    add: (draft: WebhookDraft) => clientFetch(createHubUrl(WEBHOOKS_PATH), withSecretSchema, { method: 'POST', body: draft }),
    change: (id: string, changes: WebhookChanges) => clientFetch(createUrl(id), oneSchema, { method: 'PATCH', body: changes }),
    remove: (id: string) => clientFetch(createUrl(id), z.unknown(), { method: 'DELETE' }),
    renewSecret: (id: string) => clientFetch(createUrl(id, '/secret'), withSecretSchema, { method: 'POST' }),
    /** Sends something that means nothing and waits for the answer. */
    test: (id: string) => clientFetch(createUrl(id, '/test'), deliverySchema, { method: 'POST' }),
    listDeliveries: (id: string, filter: DeliveryFilter, cursor: string, signal?: AbortSignal) =>
        clientFetch(
            createHubUrl(`${WEBHOOKS_PATH}/${encodeURIComponent(id)}/deliveries`, {
                status: filter === 'all' ? undefined : filter,
                cursor: cursor || undefined,
                limit: PAGE_SIZE,
            }),
            deliveriesSchema,
            { signal },
        ),
    sendAgain: (deliveryId: string) =>
        clientFetch(createHubUrl(`/api/memo/webhook-deliveries/${encodeURIComponent(deliveryId)}/redeliver`), deliverySchema, { method: 'POST' }),
}
