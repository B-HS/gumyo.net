'use client'

import { useTranslations } from 'next-intl'
import { WEBHOOK_EVENTS, type WebhookEvent } from '@entities/memo/webhook/webhook.schema'

const PING = 'ping'

/** The keys of the messages cannot have dots. */
const MESSAGE_KEYS = {
    'page.created': 'created',
    'page.updated': 'updated',
    'page.moved': 'moved',
    'page.trashed': 'trashed',
    'page.restored': 'restored',
    'page.published': 'published',
    'page.unpublished': 'unpublished',
    'comment.created': 'commented',
    'reminder.due': 'reminded',
} as const satisfies Record<WebhookEvent, string>

/** Names an event, or shows it as it is when the app does not know it. */
export const useEventName = () => {
    const t = useTranslations('memo')

    return (event: string) => {
        if (event === PING) return t('webhookEvent.ping')
        const known = WEBHOOK_EVENTS.find((other) => other === event)
        return known === undefined ? event : t(`webhookEvent.${MESSAGE_KEYS[known]}`)
    }
}
