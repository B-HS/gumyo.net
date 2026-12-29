import { z } from 'zod'
import type { ConnectLive, LiveEvent } from '@entities/memo/live/live.type'
import { countSchema } from '@shared/api/api-envelope'
import { createHubUrl } from '@shared/api/hub-url'
import { fromBase64 } from '@shared/memo/lib/base64'

const changedSchema = z.object({ seq: countSchema }).transform(({ seq }): LiveEvent => ({ type: 'changed', seq }))
const documentSchema = z
    .object({ pageId: z.string(), revision: countSchema, schemaVersion: countSchema.nullish(), update: z.string().transform(fromBase64) })
    .transform(({ schemaVersion = null, ...document }): LiveEvent => ({ type: 'document', schemaVersion, ...document }))

const notificationSchema = z.unknown().transform((): LiveEvent => ({ type: 'notification' }))
const sharedSchema = z.unknown().transform((): LiveEvent => ({ type: 'shared' }))
const calendarSchema = z.unknown().transform((): LiveEvent => ({ type: 'calendar' }))
const connectedSchema = z.object({ pageId: z.string() }).transform(({ pageId }): LiveEvent => ({ type: 'connected', pageId }))

const threadSchema = z
    .object({ pageId: z.string(), threadId: z.string() })
    .transform(({ pageId, threadId }): LiveEvent => ({ type: 'thread', pageId, threadId }))

const presenceSchema = z
    .object({ userId: z.string(), clientId: z.string(), pageId: z.string(), state: z.string().transform(fromBase64).nullable() })
    .transform((presence): LiveEvent => ({ type: 'presence', ...presence }))

const EVENT_SCHEMAS = {
    calendar: calendarSchema,
    changed: changedSchema,
    connected: connectedSchema,
    document: documentSchema,
    notification: notificationSchema,
    presence: presenceSchema,
    shared: sharedSchema,
    thread: threadSchema,
} as const
const END_EVENTS = ['bye', 'error'] as const

/** Listens to the hub. It never connects again by itself, because a browser would do so every few seconds while the hub is down. */
export const connectLive: ConnectLive = (pageIds, { onEvent, onEnd }, clientId) => {
    const source = new EventSource(createHubUrl('/api/memo/events', { pages: pageIds.join(',') || undefined, clientId }), { withCredentials: true })

    Object.entries(EVENT_SCHEMAS).forEach(([name, schema]) =>
        source.addEventListener(name, ({ data }: MessageEvent<string>) => {
            const event = schema.safeParse(JSON.parse(data))
            if (event.success) onEvent(event.data)
            else console.error('[memo] 모르는 실시간 알림이 왔다', name, event.error)
        }),
    )
    END_EVENTS.forEach((name) =>
        source.addEventListener(name, () => {
            source.close()
            onEnd()
        }),
    )

    return () => source.close()
}
