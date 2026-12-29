import type { DeliveryStatus, WebhookDelivery } from '@entities/memo/webhook/webhook.schema'

export type DeliveryFilter = 'all' | 'delivered' | 'waiting' | 'failed'

const STATUSES: Readonly<Record<Exclude<DeliveryFilter, 'all'>, readonly DeliveryStatus[]>> = {
    delivered: ['delivered'],
    waiting: ['waiting', 'sending'],
    failed: ['failed'],
}

export const fitsFilter = ({ status }: Pick<WebhookDelivery, 'status'>, filter: DeliveryFilter) =>
    filter === 'all' || STATUSES[filter].includes(status)

/** Whether the hub takes an address. It alone knows whether that leads into its own network. */
export const isWebhookAddress = (value: string) => {
    if (!URL.canParse(value)) return false
    const { protocol, username, password } = new URL(value)
    return protocol === 'https:' && username === '' && password === ''
}
