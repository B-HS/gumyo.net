import { z } from 'zod'
import { type BrowserState, memoDeviceListSchema, memoDeviceTrialSchema } from '@entities/memo/device/device.schema'
import { createApiDataSchema } from '@shared/api/api-envelope'
import { clientFetch } from '@shared/api/client-fetch'
import { createHubUrl } from '@shared/api/hub-url'

const DEVICES_PATH = '/api/memo/devices'

const listSchema = createApiDataSchema(memoDeviceListSchema)
const trialSchema = createApiDataSchema(memoDeviceTrialSchema)

const createUrl = (id: string, part = '') => createHubUrl(`${DEVICES_PATH}/${encodeURIComponent(id)}${part}`)

export const deviceApi = {
    list: (signal?: AbortSignal) => clientFetch(createHubUrl(DEVICES_PATH), listSchema, { signal }),
    /** Says how this browser is now. The id is its own. */
    note: (id: string, state: BrowserState) => clientFetch(createUrl(id), z.unknown(), { method: 'PUT', body: { platform: 'web', ...state } }),
    remove: (id: string) => clientFetch(createUrl(id), z.unknown(), { method: 'DELETE' }),
    /** Lets a device show something, so that the user sees whether it arrives. */
    test: (id: string) => clientFetch(createUrl(id, '/test'), trialSchema, { method: 'POST' }),
}
