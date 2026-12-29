import { z } from 'zod'
import type { MemoDevice } from '@entities/memo/device/device.schema'
import { createDataResponse, createErrorResponse } from '@tests/support/stub-hub'

const NOTED_AT = '2026-12-29T00:00:00.000Z'
const WEB_PUSH_KEY = 'BAUG'

const stateSchema = z.object({ platform: z.literal('web'), name: z.string(), subscription: z.object({ endpoint: z.string() }) })

/** Plays how the hub knows the browsers of the user. */
export const createFakeMemoDevices = (first: readonly MemoDevice[]) => {
    const state = { items: first, webPushKey: WEB_PUSH_KEY as string | null, tested: [] as string[] }
    /** Ids that belong to somebody else. */
    const taken = new Set<string>()

    const note = (id: string, body: unknown) => {
        if (taken.has(id)) return createErrorResponse(409, 'MEMO_ID_TAKEN', id)
        const { name } = stateSchema.parse(body)
        state.items = [{ id, name, isReachable: true, lastUsedAt: NOTED_AT }, ...state.items.filter((device) => device.id !== id)]
        return createDataResponse(null)
    }

    const remove = (id: string) => {
        if (!state.items.some((device) => device.id === id)) return createErrorResponse(404, 'MEMO_DEVICE_NOT_FOUND', id)
        state.items = state.items.filter((device) => device.id !== id)
        return createDataResponse(null)
    }

    return {
        state,
        taken,
        answer: (path: string, method: string, body: unknown): Response => {
            const [id = '', part] = path.split('/')
            if (id === '') return createDataResponse({ items: state.items, webPushKey: state.webPushKey })
            if (part === 'test') {
                state.tested.push(id)
                return createDataResponse({ isDelivered: state.items.some((device) => device.id === id && device.isReachable) })
            }
            return method === 'DELETE' ? remove(id) : note(id, body)
        },
    }
}
