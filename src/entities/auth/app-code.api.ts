import { z } from 'zod'
import { clientFetch, REQUEST_TIMEOUT_MS } from '@shared/api/client-fetch'
import { createHubUrl } from '@shared/api/hub-url'

const START_PATH = '/api/auth/app/start'

const appCodeSchema = z.object({ code: z.string() })

/** Asks for the code that signs an app in to the account of this browser. Only the app that has made the challenge can use it, once and within a minute. */
export const createAppCode = (challenge: string) =>
    clientFetch(createHubUrl(START_PATH), appCodeSchema, { method: 'POST', body: { challenge }, timeoutMs: REQUEST_TIMEOUT_MS })
