import { z } from 'zod'
import { memoPageSchema } from '@entities/memo/page/page.schema'
import { createApiDataSchema } from '@shared/api/api-envelope'
import { clientFetch } from '@shared/api/client-fetch'
import { createHubUrl } from '@shared/api/hub-url'

export type NewQuickNote = {
    /** Sending the same one again writes nothing twice. */
    id: string
    text: string
    url?: string
    /** What the page at `url` is called. */
    title?: string
}

const TIMEOUT_MS = 30_000

const quickNoteSchema = createApiDataSchema(z.object({ page: memoPageSchema, isNew: z.boolean() }))

const foundSchema = createApiDataSchema(z.array(memoPageSchema))

export const quickNoteApi = {
    /** Writes something down in the folder for quick notes, below the last one or as a new one, as in the settings. */
    write: (note: NewQuickNote) =>
        clientFetch(createHubUrl('/api/memo/quick-notes'), quickNoteSchema, {
            method: 'POST',
            body: note,
            signal: AbortSignal.timeout(TIMEOUT_MS),
        }),
    /** The quick notes that have this address in their text. */
    findAbout: (url: string, signal?: AbortSignal) =>
        clientFetch(createHubUrl(`/api/memo/quick-notes/lookup?${new URLSearchParams({ url }).toString()}`), foundSchema, { signal }),
}
