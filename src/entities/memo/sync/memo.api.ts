import { z } from 'zod'
import { receivedSpaceSchema } from '@entities/memo/access/access.schema'
import { memoSourceSchema, memoViewSchema } from '@entities/memo/database/database.schema'
import { memoValuesSchema } from '@entities/memo/database/value.schema'
import { memoPageSchema } from '@entities/memo/page/page.schema'
import { type MemoSettings, memoSettingsSchema } from '@entities/memo/settings/settings.schema'
import type { QueuedOperation } from '@entities/memo/sync/operation.type'
import { createApiDataSchema } from '@shared/api/api-envelope'
import { clientFetch } from '@shared/api/client-fetch'
import { createHubUrl } from '@shared/api/hub-url'

const CHANGES_LIMIT = 500
const TIMEOUT_MS = 30_000

const overviewSchema = createApiDataSchema(z.object({ folders: z.array(memoPageSchema), recentPages: z.array(memoPageSchema) }))

const changedPartsSchema = z.object({
    pages: z.array(memoPageSchema),
    /** What the rows among them have in their properties, by the id of the page. */
    values: z.record(z.string(), memoValuesSchema).default({}),
    sources: z.array(memoSourceSchema).default([]),
    views: z.array(memoViewSchema).default([]),
})

const receivedSchema = receivedSpaceSchema.extend(changedPartsSchema.shape)

const changesSchema = createApiDataSchema(
    changedPartsSchema.extend({
        deleted: z.array(z.object({ entity: z.string(), id: z.string() })),
        /** All of them, when one has changed. */
        settings: memoSettingsSchema.nullish(),
        /** What has changed on the pages of others, and the spaces where the user may not see anything anymore. */
        received: z.array(receivedSchema).default([]),
        leftSpaceIds: z.array(z.string()).default([]),
        nextCursor: z.string(),
        hasMore: z.boolean(),
    }),
)

const outcomesSchema = createApiDataSchema(
    z.object({
        results: z.array(
            z.discriminatedUnion('status', [
                z.object({ id: z.string(), status: z.literal('applied') }),
                z.object({ id: z.string(), status: z.literal('rejected'), error: z.object({ code: z.string() }) }),
            ]),
        ),
    }),
)

export type ReceivedSpace = z.output<typeof receivedSchema>
export type MemoOutcome = z.output<typeof outcomesSchema>['results'][number]

const createSignal = () => AbortSignal.timeout(TIMEOUT_MS)

export const memoApi = {
    /** The folders and the pages edited last, for the first screen of a new device. It makes the default folder of a new user. */
    readOverview: () => clientFetch(createHubUrl('/api/memo/bootstrap'), overviewSchema, { signal: createSignal() }),
    /** What has changed after `cursor`, or everything from the beginning without one. */
    readChanges: (cursor: string | null) =>
        clientFetch(createHubUrl('/api/memo/changes', { cursor: cursor ?? undefined, limit: CHANGES_LIMIT }), changesSchema, {
            signal: createSignal(),
        }),
    send: async (queue: readonly QueuedOperation[]) => {
        const { results } = await clientFetch(createHubUrl('/api/memo/mutations'), outcomesSchema, {
            method: 'POST',
            body: { mutations: queue.map(({ id, operation }) => ({ id, ...operation })) },
            signal: createSignal(),
        })
        return results
    },
    changeSettings: (changes: Partial<MemoSettings>) =>
        clientFetch(createHubUrl('/api/memo/settings'), createApiDataSchema(memoSettingsSchema), {
            method: 'PATCH',
            body: changes,
            signal: createSignal(),
        }),
}

export type MemoApi = typeof memoApi
