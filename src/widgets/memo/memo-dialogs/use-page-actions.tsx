'use client'

import {
    AppWindow,
    Archive,
    ArrowDown,
    ArrowUp,
    BadgeCheck,
    CirclePlay,
    CopyPlus,
    HardDriveDownload,
    HardDriveUpload,
    LayoutTemplate,
    PanelRight,
    SquareArrowOutUpRight,
    SquarePen,
    FileText,
    Fingerprint,
    PenLine,
    PenOff,
    ArchiveRestore,
    Bookmark,
    Copy,
    Download,
    Globe,
    History,
    Link2,
    Newspaper,
    Presentation,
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
    Smile,
    Lock,
    LockOpen,
    Table2,
    Trash2,
    FolderDown,
    LogOut,
    Users,
} from 'lucide-react'
import { useTranslations } from 'next-intl'
import { toast } from 'sonner'
import { useViewer } from '@entities/auth/session.query'
import { canEdit, canLeavePlace, canShare, canTakePages, isInvitedPage } from '@entities/memo/access/page-rights'
import type { MemoPage } from '@entities/memo/page/page.schema'
import { getPageHref } from '@entities/memo/page/page-href'
import { findStep, placeBeside } from '@entities/memo/page/page-placement'
import { groupPlacesByParent, isMemo, isNotesFolder, isOwn } from '@entities/memo/page/page-tree'
import { listClosedMemos } from '@entities/memo/vault/closed-memos'
import { useLockCommands } from '@features/memo/lock/use-lock-commands'
import { useMemoState } from '@features/memo/memo-store/use-memo-store'
import type { MemoAction } from '@features/memo/memo-action/memo-action.type'
import { useMemoExport } from '@features/memo/memo-export/use-memo-export'
import { openHref } from '@features/memo/memo-link/open-href'
import { openPeek } from '@features/memo/memo-link/open-peek'
import { useKeptPages } from '@features/memo/memo-store/use-kept-pages'
import { useMemoTemplates } from '@features/memo/memo-commands/use-memo-templates'
import { useCopyPage } from '@features/memo/memo-commands/use-copy-page'
import { useMemoCommands } from '@features/memo/memo-commands/use-memo-commands'
import { createPageHref, type MemoListView } from '@shared/memo/lib/memo-route'
import type { MemoDialog } from '@widgets/memo/memo-dialogs/memo-dialog.type'

/** What a row of the list or the tree offers for its page. */
export const usePageActions = (onDialogOpen: (dialog: MemoDialog) => void) => {
    const t = useTranslations('memo')
    const { togglePin, toggleFavorite, toggleReadOnly, remove, removeMany, restore, archive, unarchive, place } = useMemoCommands()
    const copyPage = useCopyPage()
    const { keptIds, keep, release } = useKeptPages()
    const { saveAsTemplate, createFrom, turnBack } = useMemoTemplates()
    const {
        pages,
        settings: { client },
        vault: { openIds },
    } = useMemoState()
    const { findObstacle } = useLockCommands()
    const { copyMarkdown, downloadMarkdown } = useMemoExport()
    const canWriteBlog = useViewer().status === 'admin'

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

    /** Whoever cannot open a locked memo cannot delete it either. */
    const removeChosen = (chosen: readonly MemoPage[]) => {
        const [first] = chosen
        if (listClosedMemos(pages, chosen, openIds).length > 0) return onDialogOpen({ type: 'remove-locked', pages: chosen })
        if (chosen.length === 1 && first !== undefined) remove(first)
        else removeMany(chosen)
    }

    const createRemoveAction = (page: MemoPage): MemoAction => ({
        key: 'remove',
        label: t('remove'),
        icon: <Trash2 />,
        isDestructive: true,
        onSelect: () => removeChosen([page]),
    })

    const createLeaveAction = (page: MemoPage): MemoAction => ({
        key: 'leave',
        label: t('share.leave'),
        icon: <LogOut />,
        isDestructive: true,
        onSelect: () => onDialogOpen({ type: 'leave-page', page }),
    })

    /** Whoever was invited to a page gives it up instead of deleting it. */
    const listGoingActions = (page: MemoPage): readonly MemoAction[] => {
        if (isInvitedPage(page)) return [createLeaveAction(page)]
        return canLeavePlace(pages, page) ? [createRemoveAction(page)] : []
    }

    const listShareActions = (page: MemoPage): readonly MemoAction[] =>
        canShare(page)
            ? [{ key: 'share', label: t('share.title'), icon: <Users />, onSelect: () => onDialogOpen({ type: 'share', page, tab: 'people' }) }]
            : []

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
        onSelect: () => onDialogOpen({ type: 'share', page, tab: 'web' }),
    })

    /** The buttons in the text of a memo. */
    const createButtonsAction = (page: MemoPage): MemoAction => ({
        key: 'buttons',
        label: t('automation.buttons'),
        icon: <CirclePlay />,
        onSelect: () => onDialogOpen({ type: 'automations', page }),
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
        ...(canEdit(page) && !page.isReadOnly
            ? [{ key: 'pin', label: t(page.isPinned ? 'unpin' : 'pin'), icon: page.isPinned ? <PinOff /> : <Pin />, onSelect: () => togglePin(page) }]
            : []),
        ...(canLeavePlace(pages, page) ? [createMoveAction(page)] : []),
        ...listGoingActions(page),
    ]

    /** Only where a page can be made beside the original. */
    const listCopyActions = (page: MemoPage): readonly MemoAction[] =>
        page.encryption === null && canLeavePlace(pages, page) && !isNotesFolder(page)
            ? [{ key: 'duplicate', label: t('copy.start'), icon: <CopyPlus />, onSelect: () => void copyPage(page) }]
            : []

    const copyId = async ({ id }: MemoPage) => {
        try {
            await navigator.clipboard.writeText(id)
            toast.success(t('pageId.done'))
        } catch {
            toast.error(t('pageId.failed'))
        }
    }

    const listIdActions = (page: MemoPage): readonly MemoAction[] =>
        client.copiesIds === true ? [{ key: 'copy-id', label: t('pageId.copy'), icon: <Fingerprint />, onSelect: () => void copyId(page) }] : []

    /** Does what the mouse does by dragging, for a finger and the keyboard. */
    const listOrderActions = (page: MemoPage): readonly MemoAction[] => {
        const siblings = [...groupPlacesByParent(pages).values()].find((group) => group.includes(page)) ?? []
        const createStep = (step: 1 | -1) => {
            const target = findStep(siblings, page, step)
            return target === null || target.parentId !== page.parentId ? null : placeBeside(pages, page, target, step === 1 ? 'after' : 'before')
        }
        const [up, down] = [createStep(-1), createStep(1)]
        return [
            ...(up === null ? [] : [{ key: 'up', label: t('folderUp'), icon: <ArrowUp />, onSelect: () => place(up) }]),
            ...(down === null ? [] : [{ key: 'down', label: t('folderDown'), icon: <ArrowDown />, onSelect: () => place(down) }]),
        ]
    }

    const listReadOnlyActions = (page: MemoPage): readonly MemoAction[] =>
        canEdit(page)
            ? [
                  {
                      key: 'read-only',
                      label: t(page.isReadOnly ? 'readOnly.take' : 'readOnly.put'),
                      icon: page.isReadOnly ? <PenLine /> : <PenOff />,
                      onSelect: () => toggleReadOnly(page),
                  },
              ]
            : []

    /** Other ways to open a memo than in the place of the one that is open. */
    const listOpenActions = (page: MemoPage): readonly MemoAction[] => [
        { key: 'open-side', label: t('peek.side'), icon: <PanelRight />, onSelect: () => openPeek({ pageId: page.id, place: 'side' }) },
        { key: 'open-middle', label: t('peek.middle'), icon: <AppWindow />, onSelect: () => openPeek({ pageId: page.id, place: 'middle' }) },
        {
            key: 'open-tab',
            label: t('peek.tab'),
            icon: <SquareArrowOutUpRight />,
            onSelect: () => void window.open(getPageHref(page), '_blank', 'noopener'),
        },
    ]

    const createKeepAction = (page: MemoPage): MemoAction => {
        const isKept = keptIds.includes(page.id)
        const start = () => {
            keep(page.id)
            toast.success(t('keep.done'))
        }
        return {
            key: 'keep',
            label: t(isKept ? 'keep.take' : 'keep.put'),
            icon: isKept ? <HardDriveUpload /> : <HardDriveDownload />,
            onSelect: () => (isKept ? release(page.id) : start()),
        }
    }

    /** The hub copies the text, so one that it cannot read is no template. */
    const listSaveAsTemplateActions = (page: MemoPage): readonly MemoAction[] =>
        isOwn(page) && isMemo(page) && !page.isTemplate && page.encryption === null
            ? [{ key: 'save-template', label: t('template.save'), icon: <LayoutTemplate />, onSelect: () => void saveAsTemplate(page) }]
            : []

    const createUseTemplateAction = (template: MemoPage): MemoAction => ({
        key: 'use-template',
        label: t('template.use'),
        icon: <SquarePen />,
        onSelect: () => void createFrom(template, null, { type: 'all' }),
    })

    const listTemplateActions = (template: MemoPage): readonly MemoAction[] => [
        createUseTemplateAction(template),
        { key: 'turn-back', label: t('template.turnBack'), icon: <FileText />, onSelect: () => turnBack(template) },
        ...listGoingActions(template),
    ]

    const listCheckActions = (page: MemoPage): readonly MemoAction[] =>
        canEdit(page) && !page.isTemplate
            ? [{ key: 'check', label: t('check.title'), icon: <BadgeCheck />, onSelect: () => onDialogOpen({ type: 'page-check', page }) }]
            : []

    const splitGoing = (actions: readonly MemoAction[]) => ({
        staying: actions.filter(({ isDestructive }) => !isDestructive),
        going: actions.filter(({ isDestructive }) => isDestructive),
    })

    const listRowMenuActions = (page: MemoPage): readonly MemoAction[] => {
        const { staying, going } = splitGoing(listMemoActions(page))
        return [
            ...staying,
            ...listCopyActions(page),
            ...(canLeavePlace(pages, page) ? [createArchiveAction(page)] : []),
            createKeepAction(page),
            ...listShareActions(page),
            ...listIdActions(page),
            ...going,
        ]
    }

    const createConnectAction = (page: MemoPage): MemoAction => ({
        key: 'connect',
        label: t('connection.add'),
        icon: <Link2 />,
        onSelect: () => onDialogOpen({ type: 'connect', page }),
    })

    /** Only those who write the blog can. */
    const listBlogActions = (page: MemoPage): readonly MemoAction[] =>
        canWriteBlog
            ? [
                  {
                      key: 'blog-draft',
                      label: t('connection.blog'),
                      icon: <Newspaper />,
                      onSelect: () => onDialogOpen({ type: 'blog-draft', page }),
                  },
              ]
            : []

    /** Everything that can be done with the memo that is open. */
    const listBodyActions = (page: MemoPage, view: MemoListView): readonly MemoAction[] => {
        if (isMemo(page) && page.isTemplate) return listTemplateActions(page)
        const { staying, going } = splitGoing(listRowMenuActions(page))
        const printAction: MemoAction = { key: 'print', label: t('print'), icon: <Printer />, onSelect: () => window.print() }
        const presentAction: MemoAction = {
            key: 'present',
            label: t('present.start'),
            icon: <Presentation />,
            onSelect: () => onDialogOpen({ type: 'present', page }),
        }
        /** The hub knows neither the text nor versions of a locked memo, and nobody can take its lock away without opening it. */
        if (page.encryption !== null)
            return [
                ...staying,
                createConnectAction(page),
                ...(openIds.has(page.encryption.keyId) ? [createLockAction(page), presentAction, printAction] : []),
                ...going,
            ]
        return [
            ...staying,
            createConnectAction(page),
            ...(isOwn(page) ? [createPublishAction(page), ...listBlogActions(page), createLockAction(page)] : []),
            ...(canEdit(page)
                ? [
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
                      createButtonsAction(page),
                  ]
                : []),
            ...listReadOnlyActions(page),
            ...listCheckActions(page),
            ...listSaveAsTemplateActions(page),
            { key: 'copy-markdown', label: t('markdownCopy'), icon: <Copy />, onSelect: () => void copyMarkdown(page) },
            { key: 'download-markdown', label: t('markdownDownload'), icon: <Download />, onSelect: () => void downloadMarkdown(page) },
            presentAction,
            printAction,
            ...going,
        ]
    }

    const listArchiveActions = (page: MemoPage): readonly MemoAction[] => [
        ...(canLeavePlace(pages, page) ? [createArchiveAction(page)] : []),
        ...listGoingActions(page),
    ]

    const listRenameActions = (folder: MemoPage): readonly MemoAction[] =>
        canEdit(folder)
            ? [
                  { key: 'rename', label: t('rename'), icon: <PencilLine />, onSelect: () => onDialogOpen({ type: 'rename-folder', folder }) },
                  { key: 'icon', label: t('icon.choose'), icon: <Smile />, onSelect: () => onDialogOpen({ type: 'page-icon', page: folder }) },
              ]
            : []

    const listFolderActions = (folder: MemoPage): readonly MemoAction[] => {
        const common: readonly MemoAction[] = [
            ...(canTakePages(folder)
                ? [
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
                  ]
                : []),
            createFavoriteAction(folder),
            createKeepAction(folder),
            createExportAction(folder),
        ]
        if (isNotesFolder(folder)) return common

        return [
            ...common,
            ...listRenameActions(folder),
            ...(canLeavePlace(pages, folder) ? [createMoveAction(folder)] : []),
            ...listOrderActions(folder),
            ...listCopyActions(folder),
            ...listShareActions(folder),
            ...(isOwn(folder)
                ? [
                      createPublishAction(folder),
                      {
                          key: 'convert',
                          label: t('database.convert'),
                          icon: <Database />,
                          onSelect: () => onDialogOpen({ type: 'convert-folder', folder }),
                      },
                  ]
                : []),
            ...(canLeavePlace(pages, folder) ? [createArchiveAction(folder)] : []),
            ...listIdActions(folder),
            ...listGoingActions(folder),
        ]
    }

    /** `more` is what only its own screen offers. */
    const listDatabaseActions = (database: MemoPage, more: readonly MemoAction[] = []): readonly MemoAction[] => [
        createFavoriteAction(database),
        ...listRenameActions(database),
        ...(canLeavePlace(pages, database) ? [createMoveAction(database)] : []),
        ...listOrderActions(database),
        ...listCopyActions(database),
        ...listShareActions(database),
        ...(canEdit(database)
            ? [
                  { key: 'sources', label: t('database.sources'), icon: <Database />, onSelect: () => onDialogOpen({ type: 'sources', database }) },
                  {
                      key: 'lock',
                      label: t(database.isReadOnly ? 'database.unlock' : 'database.lock'),
                      icon: database.isReadOnly ? <LockOpen /> : <Lock />,
                      onSelect: () => toggleReadOnly(database),
                  },
              ]
            : []),
        createKeepAction(database),
        createExportAction(database),
        ...listIdActions(database),
        ...more,
        ...(canLeavePlace(pages, database) ? [createArchiveAction(database)] : []),
        ...listGoingActions(database),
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
        removeChosen,
        createPublishAction,
        listShareActions,
        listGoingActions,
        listRowMenuActions,
        listOpenActions,
        listTemplateActions,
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
