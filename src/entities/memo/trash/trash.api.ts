import { z } from 'zod'
import { countSchema, createApiDataSchema } from '@shared/api/api-envelope'
import { clientFetch } from '@shared/api/client-fetch'
import { createHubUrl } from '@shared/api/hub-url'

const TIMEOUT_MS = 30_000

const deletionSchema = createApiDataSchema(z.object({ pageCount: countSchema }))

const remove = (path: string) => clientFetch(createHubUrl(path), deletionSchema, { method: 'DELETE', signal: AbortSignal.timeout(TIMEOUT_MS) })

/** Deletes for good. Nothing brings a memo back after that, so it waits for the hub and never in the queue. */
export const trashApi = {
    /** Only what was deleted itself, with everything that went to the trash together with it. */
    removePage: (pageId: string) => remove(`/api/memo/pages/${encodeURIComponent(pageId)}`),
    /** Also what has expired and is no longer in the list. */
    empty: () => remove('/api/memo/trash'),
}
