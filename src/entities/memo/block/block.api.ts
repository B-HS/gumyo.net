import { z } from 'zod'
import { createApiDataSchema } from '@shared/api/api-envelope'
import { clientFetch } from '@shared/api/client-fetch'
import { createHubUrl } from '@shared/api/hub-url'

/** The hub moves no more of them at once. */
export const MOVED_BLOCK_LIMIT = 100

const receiptSchema = createApiDataSchema(z.object({ blockIds: z.array(z.string()) }).partial())

export const blockApi = {
    /** Puts blocks at the end of another memo. They keep their ids, and with them what points to them. */
    move: (pageId: string, blockIds: readonly string[], targetId: string) =>
        clientFetch(createHubUrl(`/api/memo/pages/${encodeURIComponent(pageId)}/blocks/move`), receiptSchema, {
            method: 'POST',
            body: { blockIds, pageId: targetId, position: 'end' },
        }),
}
