'use client'

import { type FC, type PropsWithChildren, useState } from 'react'
import type { MemoPerson } from '@entities/memo/access/access.schema'
import { createBrowserMemoStore } from '@entities/memo/sync/create-browser-memo-store'
import type { MemoFileState } from '@entities/memo/sync/file-store'
import { INITIAL_MEMO_STATE, type MemoState, type MemoStore } from '@entities/memo/sync/memo-store'
import { MemoStoreContext } from '@features/memo/memo-store/use-memo-store'
import { PeopleContext } from '@features/memo/people/people-context'
import { VisitorContext } from '@features/memo/visitor/visitor-context'
import { createPublicFileUrl } from '@shared/memo/lib/public-address'

type VisitorState = Pick<MemoState, 'pages' | 'sources' | 'views'>
type VisitorStoreProviderProps = PropsWithChildren<{ slug: string; state: VisitorState; people: readonly MemoPerson[] }>

const VISITOR = 'visitor'

/** A store that only has what somebody has published. It is never started, so it stores and sends nothing. */
const createVisitorStore = (slug: string, visible: VisitorState): MemoStore => {
    const store = createBrowserMemoStore(VISITOR)
    const state: MemoState = { ...INITIAL_MEMO_STATE, status: 'ready', isComplete: true, ...visible }
    const known = new Map<string, MemoFileState>()

    /** The hub leads to the content by itself, so nothing has to be read before. */
    const getFile = (id: string) => {
        const url = createPublicFileUrl(slug, id)
        const file: MemoFileState = known.get(id) ?? { status: 'ready', info: null, thumbnail: url, url, percent: 0, refusal: null }
        known.set(id, file)
        return file
    }

    return {
        ...store,
        getState: () => state,
        subscribe: () => () => undefined,
        change: () => undefined,
        files: { ...store.files, getFile, subscribe: () => () => undefined },
    }
}

/** Lets the views of the app draw what somebody has published. What it gets first stays, so give it a `key`. */
export const VisitorStoreProvider: FC<VisitorStoreProviderProps> = ({ slug, state, people, children }) => {
    const [store] = useState(() => createVisitorStore(slug, state))

    return (
        <VisitorContext value>
            <MemoStoreContext value={store}>
                <PeopleContext value={people}>{children}</PeopleContext>
            </MemoStoreContext>
        </VisitorContext>
    )
}
