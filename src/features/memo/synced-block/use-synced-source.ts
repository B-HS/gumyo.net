'use client'

import { useSyncExternalStore } from 'react'
import type { Doc } from 'yjs'
import { BODY_FIELD } from '@entities/memo/body/body-document'
import { findSyncedBlock } from '@entities/memo/body/synced-block'
import { useMemoBody } from '@features/memo/memo-store/use-memo-body'

const subscribeTo = (document: Doc | null) => (onChange: () => void) => {
    const fragment = document?.getXmlFragment(BODY_FIELD)
    fragment?.observeDeep(onChange)
    return () => fragment?.unobserveDeep(onChange)
}

/** The original of a copy, in the memo where it stands. It stays open and up to date as long as the copy is shown. */
export const useSyncedSource = (pageId: string, blockId: string) => {
    const { status, document, refusal } = useMemoBody(pageId)
    const block = useSyncExternalStore(
        subscribeTo(document),
        () => (document === null ? null : findSyncedBlock(document, blockId)),
        () => null,
    )
    return { status, block, isRefused: refusal !== null }
}
