'use client'

import {
    Archive,
    ArchiveRestore,
    Bookmark,
    Copy,
    Download,
    Globe,
    History,
    Printer,
    FolderInput,
    FolderPlus,
    PencilLine,
    Pin,
    PinOff,
    SlidersHorizontal,
    Star,
    StarOff,
    Database,
    Lock,
    LockOpen,
    Table2,
    Trash2,
    FolderDown,
} from 'lucide-react'
import { useTranslations } from 'next-intl'
import { toast } from 'sonner'
import type { MemoPage } from '@entities/memo/page/page.schema'
import { isNotesFolder } from '@entities/memo/page/page-tree'
import { useLockCommands } from '@features/memo/lock/use-lock-commands'
import { useMemoState } from '@features/memo/memo-store/use-memo-store'
import type { MemoAction } from '@features/memo/memo-action/memo-action.type'
import { useMemoExport } from '@features/memo/memo-export/use-memo-export'
import { openHref } from '@features/memo/memo-link/open-href'
import { useMemoCommands } from '@features/memo/memo-commands/use-memo-commands'
import { createPageHref, type MemoListView } from '@shared/memo/lib/memo-route'
import type { MemoDialog } from '@widgets/memo/memo-dialogs/memo-dialog.type'

/** What a row of the list or the tree offers for its page. */
export const usePageActions = (onDialogOpen: (dialog: MemoDialog) => void) => {
    const t = useTranslations('memo')
    const { togglePin, toggleFavorite, toggleReadOnly, remove, restore, archive, unarchive } = useMemoCommands()
    const { openIds } = useMemoState().vault
    const { findObstacle } = useLockCommands()
    const { copyMarkdown, downloadMarkdown } = useMemoExport()

    const createFavoriteAction = (page: MemoPage): MemoAction => {
        const isFavorite = page.favoritePosition !== null
        return {
            key: 'favorite',
            label: t(isFavorite ? 'favoriteRemove' : 'favoriteAdd'),
            icon: isFavorite ? <StarOff /> : <Star />,
            onSelect: () => toggleFavorite(page),
        }
    }

    const createMoveAction = (page: MemoPage): MemoAction => ({
        key: 'move',
        label: t('move'),
        icon: <FolderInput />,
        onSelect: () => onDialogOpen({ type: 'move', page }),
    })

    const createRemoveAction = (page: MemoPage): MemoAction => ({
        key: 'remove',
        label: t('remove'),
        icon: <Trash2 />,
        isDestructive: true,
        onSelect: () => remove(page),
    })

    const createArchiveAction = (page: MemoPage): MemoAction => ({
        key: 'archive',
        label: t(page.archivedAt === null ? 'archivePut' : 'archiveTake'),
        icon: page.archivedAt === null ? <Archive /> : <ArchiveRestore />,
        onSelect: () => (page.archivedAt === null ? archive(page) : unarchive(page)),
    })

    const createPublishAction = (page: MemoPage): MemoAction => ({
        key: 'publish',
        label: t('publish'),
        icon: <Globe />,
        onSelect: () => onDialogOpen({ type: 'publish', page }),
    })

    const createExportAction = (root: MemoPage): MemoAction => ({
        key: 'export',
        label: t('transfer.export'),
        icon: <FolderDown />,
        onSelect: () => onDialogOpen({ type: 'export', root }),
    })

    const createLockAction = (page: MemoPage): MemoAction => {
        const isLocked = page.encryption !== null
        const handleSelect = () => {
            const obstacle = isLocked ? null : findObstacle(page)
            if (obstacle === null) onDialogOpen({ type: isLocked ? 'remove-lock' : 'lock', page })
            else toast.error(obstacle)
        }
        return { key: 'lock', label: t(isLocked ? 'lock.remove' : 'lock.put'), icon: isLocked ? <LockOpen /> : <Lock />, onSelect: handleSelect }
    }

    const createRemoveForGoodAction = (page: MemoPage): MemoAction => ({
        key: 'remove-for-good',
        label: t('purge'),
        icon: <Trash2 />,
        isDestructive: true,
        onSelect: () => onDialogOpen({ type: 'remove-for-good', page }),
    })

    /** The three of the swipe. The first is short, since its cell is 56px wide. */
    const listMemoActions = (page: MemoPage): readonly MemoAction[] => [
        { key: 'pin', label: t(page.isPinned ? 'unpin' : 'pin'), icon: page.isPinned ? <PinOff /> : <Pin />, onSelect: () => togglePin(page) },
        createMoveAction(page),
        createRemoveAction(page),
    ]

    const listRowMenuActions = (page: MemoPage): readonly MemoAction[] => {
        const actions = listMemoActions(page)
        return [...actions.slice(0, -1), createArchiveAction(page), ...actions.slice(-1)]
    }

    /** Everything that can be done with the memo that is open. */
    const listBodyActions = (page: MemoPage, view: MemoListView): readonly MemoAction[] => {
        const actions = listRowMenuActions(page)
        const printAction: MemoAction = { key: 'print', label: t('print'), icon: <Printer />, onSelect: () => window.print() }
        /** The hub knows neither the text nor versions of a locked memo, and nobody can take its lock away without opening it. */
        if (page.encryption !== null)
            return [
                ...actions.slice(0, -1),
                ...(openIds.has(page.encryption.keyId) ? [createLockAction(page), printAction] : []),
                ...actions.slice(-1),
            ]
        return [
            ...actions.slice(0, -1),
            createPublishAction(page),
            createLockAction(page),
            {
                key: 'history',
                label: t('history'),
                icon: <History />,
                onSelect: () => openHref(createPageHref(page.id, view, '')),
            },
            {
                key: 'keep-version',
                label: t('versionKeep'),
                icon: <Bookmark />,
                onSelect: () => onDialogOpen({ type: 'keep-version', pageId: page.id }),
            },
            { key: 'copy-markdown', label: t('markdownCopy'), icon: <Copy />, onSelect: () => void copyMarkdown(page) },
            { key: 'download-markdown', label: t('markdownDownload'), icon: <Download />, onSelect: () => void downloadMarkdown(page) },
            printAction,
            ...actions.slice(-1),
        ]
    }

    const listArchiveActions = (page: MemoPage): readonly MemoAction[] => [createArchiveAction(page), createRemoveAction(page)]

    const listFolderActions = (folder: MemoPage): readonly MemoAction[] => {
        const common: readonly MemoAction[] = [
            {
                key: 'create-folder',
                label: t('createFolderInside'),
                icon: <FolderPlus />,
                onSelect: () => onDialogOpen({ type: 'create-folder', parentId: folder.id }),
            },
            {
                key: 'create-database',
                label: t('database.createInside'),
                icon: <Table2 />,
                onSelect: () => onDialogOpen({ type: 'create-database', parentId: folder.id }),
            },
            createFavoriteAction(folder),
            createExportAction(folder),
        ]
        if (isNotesFolder(folder)) return common

        return [
            ...common,
            { key: 'rename', label: t('rename'), icon: <PencilLine />, onSelect: () => onDialogOpen({ type: 'rename-folder', folder }) },
            createMoveAction(folder),
            createPublishAction(folder),
            {
                key: 'convert',
                label: t('database.convert'),
                icon: <Database />,
                onSelect: () => onDialogOpen({ type: 'convert-folder', folder }),
            },
            createArchiveAction(folder),
            createRemoveAction(folder),
        ]
    }

    const listDatabaseActions = (database: MemoPage): readonly MemoAction[] => [
        createFavoriteAction(database),
        { key: 'rename', label: t('rename'), icon: <PencilLine />, onSelect: () => onDialogOpen({ type: 'rename-folder', folder: database }) },
        createMoveAction(database),
        { key: 'sources', label: t('database.sources'), icon: <Database />, onSelect: () => onDialogOpen({ type: 'sources', database }) },
        {
            key: 'lock',
            label: t(database.isReadOnly ? 'database.unlock' : 'database.lock'),
            icon: database.isReadOnly ? <LockOpen /> : <Lock />,
            onSelect: () => toggleReadOnly(database),
        },
        createExportAction(database),
        createArchiveAction(database),
        createRemoveAction(database),
    ]

    const listSmartFolderActions = (folder: MemoPage): readonly MemoAction[] => [
        createFavoriteAction(folder),
        {
            key: 'edit',
            label: t('smartFolderEdit'),
            icon: <SlidersHorizontal />,
            onSelect: () =>
                onDialogOpen({
                    type: 'smart-folder',
                    folder,
                    draft: { name: folder.title, filter: folder.filter ?? { match: 'all', conditions: [] } },
                }),
        },
        createRemoveAction(folder),
    ]

    const listTrashActions = (page: MemoPage): readonly MemoAction[] => [
        { key: 'restore', label: t('restore'), icon: <ArchiveRestore />, onSelect: () => restore(page) },
        createRemoveForGoodAction(page),
    ]

    const listTagActions = (name: string): readonly MemoAction[] => [
        { key: 'rename', label: t('rename'), icon: <PencilLine />, onSelect: () => onDialogOpen({ type: 'rename-tag', name }) },
        { key: 'remove', label: t('remove'), icon: <Trash2 />, isDestructive: true, onSelect: () => onDialogOpen({ type: 'remove-tag', name }) },
    ]

    return {
        createPublishAction,
        listRowMenuActions,
        listBodyActions,
        listArchiveActions,
        listTagActions,
        createFavoriteAction,
        listMemoActions,
        listFolderActions,
        listDatabaseActions,
        listSmartFolderActions,
        listTrashActions,
    }
}
