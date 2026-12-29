'use client'

import { createContext, use, useSyncExternalStore } from 'react'
import { INITIAL_MEMO_STATE, type MemoStore } from '@entities/memo/sync/memo-store'

export const MemoStoreContext = createContext<MemoStore | null>(null)

export const useMemoStore = () => {
    const store = use(MemoStoreContext)
    if (store === null) throw new Error('useMemoStore must be used inside MemoStoreProvider')
    return store
}

/** The memos with everything that the user has changed, whether or not the hub has it. */
export const useMemoState = () => {
    const { subscribe, getState } = useMemoStore()
    return useSyncExternalStore(subscribe, getState, () => INITIAL_MEMO_STATE)
}
