'use client'

import { useMemoStore } from '@features/memo/memo-store/use-memo-store'

/** Sends what this device has written, for what only the hub can do. Fails when the hub cannot be reached. */
export const useSendEverything = () => {
    const store = useMemoStore()

    return async () => {
        await store.sync()
        if (store.getState().connection !== 'online') throw new Error('the hub cannot be reached')
    }
}
