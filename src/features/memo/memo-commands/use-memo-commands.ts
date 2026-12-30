'use client'

import { useTranslations } from 'next-intl'
import { toast } from 'sonner'
import type { MemoFilter } from '@entities/memo/filter/filter.schema'
import type { PagePlacement } from '@entities/memo/page/page-placement'
import { createPositionAfter } from '@entities/memo/page/page-position'
import type { MemoCover, MemoIcon, MemoPage, MemoPageStyle } from '@entities/memo/page/page.schema'
import { createLastFavoritePosition, createLastPosition, findNotesFolder } from '@entities/memo/page/page-tree'
import { useMemoStore } from '@features/memo/memo-store/use-memo-store'

const UNDO_DURATION_MS = 5000

const getKindKey = ({ kind }: MemoPage, act: 'deleted' | 'archived') => {
    if (kind === 'database') return `${act}Database` as const
    return kind === 'page' ? (`${act}Memo` as const) : (`${act}Folder` as const)
}

/** What the user can do with memos and folders. Everything shows at once and reaches the hub later. */
export const useMemoCommands = () => {
    const store = useMemoStore()
    const t = useTranslations('memo')

    const createPage = (kind: 'page' | 'folder' | 'database', parentId: string | null, title: string) => {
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

    const createDatabase = (parentId: string | null, name: string) => createPage('database', parentId, name)

    const createSmartFolder = (name: string, filter: MemoFilter) => {
        const id = crypto.randomUUID()
        const position = createLastPosition(store.getState().pages, null)
        store.change({ type: 'page.create', page: { id, kind: 'smart_folder', parentId: null, position, title: name, filter } })
        return id
    }

    const changeSmartFolder = ({ id: pageId }: MemoPage, title: string, filter: MemoFilter) =>
        store.change({ type: 'page.update', pageId, changes: { title, filter } })

    /** The hub replaces the whole style, so what does not change goes along. */
    const changeStyle = ({ id: pageId, style }: MemoPage, changes: Partial<MemoPageStyle>) =>
        store.change({ type: 'page.update', pageId, changes: { style: { ...style, ...changes } } })

    const changeIcon = ({ id: pageId }: MemoPage, icon: MemoIcon | null) => store.change({ type: 'page.update', pageId, changes: { icon } })

    const changeCover = ({ id: pageId }: MemoPage, cover: MemoCover | null) => store.change({ type: 'page.update', pageId, changes: { cover } })

    const rename = ({ id: pageId }: MemoPage, title: string) => store.change({ type: 'page.update', pageId, changes: { title } })

    const togglePin = ({ id: pageId, isPinned }: MemoPage) => store.change({ type: 'page.update', pageId, changes: { isPinned: !isPinned } })

    /** Nobody changes a page that is locked, and of a database only how it is made. */
    const toggleReadOnly = ({ id: pageId, isReadOnly }: MemoPage) =>
        store.change({ type: 'page.update', pageId, changes: { isReadOnly: !isReadOnly } })

    /** What does not change is left out, because the hub writes down anew who has checked a memo. */
    const changeCheck = ({ id: pageId }: MemoPage, changes: { ownerId: string | null; verification?: { until: string | null } | null }) =>
        store.change({ type: 'page.update', pageId, changes })

    const toggleFavorite = ({ id: pageId, favoritePosition }: MemoPage) =>
        store.change({
            type: 'page.favorite',
            pageId,
            position: favoritePosition === null ? createLastFavoritePosition(store.getState().pages) : null,
        })

    const move = ({ id: pageId }: MemoPage, parentId: string | null) =>
        store.change({ type: 'page.move', pageId, parentId, position: createLastPosition(store.getState().pages, parentId) })

    /** Puts pages at the end of a folder, in the order they are given in. */
    const moveMany = (moved: readonly MemoPage[], parentId: string | null) => {
        const positions = moved.reduce<readonly string[]>(
            (made, _page, index) => [
                ...made,
                index === 0 ? createLastPosition(store.getState().pages, parentId) : createPositionAfter(made[index - 1] ?? null),
            ],
            [],
        )
        store.change(
            ...moved.map(({ id: pageId }, index) => ({
                type: 'page.move' as const,
                pageId,
                parentId,
                position: positions[index] ?? createPositionAfter(null),
            })),
        )
    }

    const place = ({ page: { id: pageId }, parentId, position }: PagePlacement) => store.change({ type: 'page.move', pageId, parentId, position })

    const pinMany = (chosen: readonly MemoPage[], isPinned: boolean) =>
        store.change(...chosen.map(({ id: pageId }) => ({ type: 'page.update' as const, pageId, changes: { isPinned } })))

    const restore = ({ id: pageId }: MemoPage) => {
        store.change({ type: 'page.restore', pageId })
        toast.success(t('restored'))
    }

    const remove = (page: MemoPage) => {
        store.change({ type: 'page.trash', pageId: page.id })
        toast(t(getKindKey(page, 'deleted')), {
            duration: UNDO_DURATION_MS,
            action: { label: t('undo'), onClick: () => store.change({ type: 'page.restore', pageId: page.id }) },
        })
    }

    const removeMany = (chosen: readonly MemoPage[]) => {
        store.change(...chosen.map(({ id: pageId }) => ({ type: 'page.trash' as const, pageId })))
        toast(t('choice.removed', { count: chosen.length }), {
            duration: UNDO_DURATION_MS,
            action: {
                label: t('undo'),
                onClick: () => store.change(...chosen.map(({ id: pageId }) => ({ type: 'page.restore' as const, pageId }))),
            },
        })
    }

    const archive = (page: MemoPage) => {
        store.change({ type: 'page.archive', pageId: page.id })
        toast(t(getKindKey(page, 'archived')), {
            duration: UNDO_DURATION_MS,
            action: { label: t('undo'), onClick: () => store.change({ type: 'page.unarchive', pageId: page.id }) },
        })
    }

    const unarchive = ({ id: pageId }: MemoPage) => {
        store.change({ type: 'page.unarchive', pageId })
        toast.success(t('unarchived'))
    }

    return {
        archive,
        unarchive,
        createMemo,
        createFolder,
        createDatabase,
        toggleReadOnly,
        createSmartFolder,
        changeSmartFolder,
        changeStyle,
        changeIcon,
        changeCover,
        changeCheck,
        rename,
        togglePin,
        toggleFavorite,
        move,
        moveMany,
        place,
        pinMany,
        remove,
        removeMany,
        restore,
    }
}
