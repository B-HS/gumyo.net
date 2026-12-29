'use client'

import { useTranslations } from 'next-intl'
import { toast } from 'sonner'
import type { MemoPage } from '@entities/memo/page/page.schema'
import { createLastFavoritePosition, createLastPosition, findNotesFolder, isFolder } from '@entities/memo/page/page-tree'
import { useMemoStore } from '@features/memo/memo-store/use-memo-store'

const UNDO_DURATION_MS = 5000

/** What the user can do with memos and folders. Everything shows at once and reaches the hub later. */
export const useMemoCommands = () => {
    const store = useMemoStore()
    const t = useTranslations('memo')

    const createPage = (kind: 'page' | 'folder', parentId: string | null, title: string) => {
        const id = crypto.randomUUID()
        store.change({ type: 'page.create', page: { id, kind, parentId, position: createLastPosition(store.getState().pages, parentId), title } })
        return id
    }

    /** Without `folderId` the memo goes to the default folder. Returns the id of the new memo. */
    const createMemo = (folderId: string | null, title = '') => {
        const parentId = folderId ?? findNotesFolder(store.getState().pages)?.id
        if (parentId !== undefined) return createPage('page', parentId, title)

        const id = crypto.randomUUID()
        store.change({ type: 'page.create', page: { id, kind: 'page', title } })
        return id
    }

    const createFolder = (parentId: string | null, name: string) => createPage('folder', parentId, name)

    const rename = ({ id: pageId }: MemoPage, title: string) => store.change({ type: 'page.update', pageId, changes: { title } })

    const togglePin = ({ id: pageId, isPinned }: MemoPage) => store.change({ type: 'page.update', pageId, changes: { isPinned: !isPinned } })

    const toggleFavorite = ({ id: pageId, favoritePosition }: MemoPage) =>
        store.change({
            type: 'page.favorite',
            pageId,
            position: favoritePosition === null ? createLastFavoritePosition(store.getState().pages) : null,
        })

    const move = ({ id: pageId }: MemoPage, parentId: string | null) =>
        store.change({ type: 'page.move', pageId, parentId, position: createLastPosition(store.getState().pages, parentId) })

    const restore = ({ id: pageId }: MemoPage) => {
        store.change({ type: 'page.restore', pageId })
        toast.success(t('restored'))
    }

    const remove = (page: MemoPage) => {
        store.change({ type: 'page.trash', pageId: page.id })
        toast(t(isFolder(page) ? 'deletedFolder' : 'deletedMemo'), {
            duration: UNDO_DURATION_MS,
            action: { label: t('undo'), onClick: () => store.change({ type: 'page.restore', pageId: page.id }) },
        })
    }

    return { createMemo, createFolder, rename, togglePin, toggleFavorite, move, remove, restore }
}
