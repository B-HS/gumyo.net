import { z } from 'zod'
import { countSchema, createApiDataSchema } from '@shared/api/api-envelope'
import { clientFetch } from '@shared/api/client-fetch'
import { createHubUrl } from '@shared/api/hub-url'
import { toBase64 } from '@shared/memo/lib/base64'

const heardSchema = createApiDataSchema(z.object({ heardBy: countSchema }))
const TIMEOUT_MS = 10_000

/** Tells the others on a page that this tab is there, or with `null` that it has left. Answers how many have heard it. */
export const sendPresence = async (clientId: string, pageId: string, state: Uint8Array | null) => {
    const { heardBy } = await clientFetch(createHubUrl('/api/memo/presence'), heardSchema, {
        method: 'POST',
        body: { clientId, pageId, state: state === null ? null : toBase64(state) },
        keepalive: true,
        signal: AbortSignal.timeout(TIMEOUT_MS),
    })
    return heardBy
}

export type SendPresence = typeof sendPresence
