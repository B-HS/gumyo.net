'use client'

import { ArchiveRestore, FolderInput, FolderPlus, PencilLine, Pin, PinOff, SlidersHorizontal, Star, StarOff, Trash2 } from 'lucide-react'
import { useTranslations } from 'next-intl'
import type { MemoPage } from '@entities/memo/page/page.schema'
import { isNotesFolder } from '@entities/memo/page/page-tree'
import type { MemoAction } from '@features/memo/memo-action/memo-action.type'
import { useMemoCommands } from '@features/memo/memo-commands/use-memo-commands'
import type { MemoDialog } from '@widgets/memo/memo-dialogs/memo-dialog.type'

/** What a row of the list or the tree offers for its page. */
export const usePageActions = (onDialogOpen: (dialog: MemoDialog) => void) => {
    const t = useTranslations('memo')
    const { togglePin, toggleFavorite, remove, restore } = useMemoCommands()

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

    /** The three of the swipe. The first is short, since its cell is 56px wide. */
    const listMemoActions = (page: MemoPage): readonly MemoAction[] => [
        { key: 'pin', label: t(page.isPinned ? 'unpin' : 'pin'), icon: page.isPinned ? <PinOff /> : <Pin />, onSelect: () => togglePin(page) },
        createMoveAction(page),
        createRemoveAction(page),
    ]

    const listFolderActions = (folder: MemoPage): readonly MemoAction[] => {
        const common: readonly MemoAction[] = [
            {
                key: 'create-folder',
                label: t('createFolderInside'),
                icon: <FolderPlus />,
                onSelect: () => onDialogOpen({ type: 'create-folder', parentId: folder.id }),
            },
            createFavoriteAction(folder),
        ]
        if (isNotesFolder(folder)) return common

        return [
            ...common,
            { key: 'rename', label: t('rename'), icon: <PencilLine />, onSelect: () => onDialogOpen({ type: 'rename-folder', folder }) },
            createMoveAction(folder),
            createRemoveAction(folder),
        ]
    }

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
    ]

    const listTagActions = (name: string): readonly MemoAction[] => [
        { key: 'rename', label: t('rename'), icon: <PencilLine />, onSelect: () => onDialogOpen({ type: 'rename-tag', name }) },
        { key: 'remove', label: t('remove'), icon: <Trash2 />, isDestructive: true, onSelect: () => onDialogOpen({ type: 'remove-tag', name }) },
    ]

    return { listTagActions, createFavoriteAction, listMemoActions, listFolderActions, listSmartFolderActions, listTrashActions }
}
