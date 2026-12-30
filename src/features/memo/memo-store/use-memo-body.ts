'use client'

import { useSyncExternalStore } from 'react'
import { INITIAL_BODY } from '@entities/memo/sync/body-sessions'
import { useMemoStore } from '@features/memo/memo-store/use-memo-store'

/** The body of a memo. It stays open as long as a component uses it. */
export const useMemoBody = (pageId: string) => {
    const { bodies } = useMemoStore()
    return useSyncExternalStore(
        (onChange) => bodies.subscribe(pageId, onChange),
        () => bodies.getBody(pageId),
        () => INITIAL_BODY,
    )
}
