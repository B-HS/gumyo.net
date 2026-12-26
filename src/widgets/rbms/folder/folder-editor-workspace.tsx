'use client'

import { Ellipsis, Import, Pencil, Plus, Save, Trash2, Undo2 } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { type FC, useId, useRef, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@sharpening/core/components/button'
import { useDeleteFolder, useReplaceFolderItems } from '@entities/rbms/folder/folder.query'
import { FOLDER_ERROR_CODE, FOLDER_LIMIT, type FolderDetail, type FolderItem } from '@entities/rbms/folder/folder.schema'
import { useFolderErrorMessage } from '@entities/rbms/folder/use-folder-error-message'
import type { TableSnapshotEntry } from '@entities/rbms/table-snapshot/table-snapshot.schema'
import { PageFrame } from '@features/app-shell/page-frame'
import { ShellSidebarPortal } from '@features/app-shell/shell-sidebar-portal'
import { FolderChartRow, type FolderChartMove } from '@features/rbms/folder/folder-chart-row'
import { FolderConflictNotice } from '@features/rbms/folder/folder-conflict-notice'
import { FolderGuidePanel } from '@features/rbms/folder/folder-guide-panel'
import { FolderMetaDialog } from '@features/rbms/folder/folder-meta-dialog'
import { FolderNoteDialog } from '@features/rbms/folder/folder-note-dialog'
import { FolderTableImportDialog } from '@features/rbms/folder/folder-table-import-dialog'
import { formatFolderTime } from '@features/rbms/folder/format-folder-time'
import { isApiError } from '@shared/api/api-error'
import { HTTP_STATUS } from '@shared/constants/http-status'
import { useKeyboardShortcut } from '@shared/hooks/use-keyboard-shortcut'
import { useRouter } from '@shared/i18n/navigation'
import { FOLDERS_PATH } from '@shared/rbms/constants/route'
import { ActionAlert } from '@shared/ui/action-alert'
import { ActionMenu } from '@shared/ui/action-menu'
import { BarButton } from '@shared/ui/bar-button'
import { BarIconButton } from '@shared/ui/bar-icon-button'
import { BarSheet } from '@shared/ui/bar-sheet'
import { ConfirmDialog } from '@shared/ui/confirm-dialog'
import { EmptyState } from '@shared/ui/empty-state'
import { OverlayBar } from '@shared/ui/overlay-bar'
import { RatioText } from '@shared/ui/ratio-text'
import { RowList } from '@shared/ui/row-list'
import { UnsavedChangesGuard } from '@shared/ui/unsaved-changes-guard'
import { FolderChartSearchPanel, type FoundChart } from '@widgets/rbms/folder/folder-chart-search-panel'
import {
    appendFolderItems,
    countFolderDraftChanges,
    createLevelLabels,
    describeFolderDraftChanges,
    type FolderBase,
    type FolderDraft,
    moveFolderItem,
    summariseFolderConflict,
    toFolderBase,
    toFolderDraft,
    toReplaceItems,
} from '@widgets/rbms/folder/folder-draft'
import type { FolderLevelLabels } from '@widgets/rbms/folder/pick-level-labels'
import { useFolderTable } from '@widgets/rbms/folder/use-folder-table'

type FolderEditorWorkspaceProps = {
    folder: FolderDetail
    levelLabels: FolderLevelLabels
    /** Reads the folder again. It rejects when that fails. */
    onReload: () => Promise<FolderDetail>
}

type FolderEdit = { base: FolderBase; draft: FolderDraft }
type EditorDialog = 'meta' | 'import' | 'delete'

const SAVE_KEY = 's'
const SAVE_KEY_SHORTCUTS = 'Meta+S Control+S'
const CONFIRM_DIALOG_SELECTOR = '[role=alertdialog]'
const DIALOG_SELECTOR = '[role=dialog]'
const REMOVE_BUTTON_SELECTOR = '[data-action=remove]'

const focusAfterRender = (find: () => HTMLElement | null | undefined) => requestAnimationFrame(() => find()?.focus())

/** Whether nothing has been changed since `edit` began and the server has a later folder, which then replaces it. */
const isOutdated = ({ base, draft }: FolderEdit, folder: FolderDetail) =>
    folder.updated_at > base.updated_at && countFolderDraftChanges(base, draft).total === 0

/**
 * Edits one folder. Nothing is sent before it is saved, and a save is refused when the folder was changed elsewhere in the meantime.
 * Without an edit the screen follows `folder`.
 */
export const FolderEditorWorkspace: FC<FolderEditorWorkspaceProps> = ({ folder, levelLabels, onReload }) => {
    const listRef = useRef<HTMLElement>(null)
    const importButtonRef = useRef<HTMLButtonElement>(null)
    const searchInputRef = useRef<HTMLInputElement>(null)

    const [edit, setEdit] = useState<FolderEdit | null>(null)
    const [conflict, setConflict] = useState<FolderDetail | null>(null)
    const [saveError, setSaveError] = useState<string | null>(null)
    const [isSaving, setIsSaving] = useState(false)
    const [dialog, setDialog] = useState<EditorDialog | null>(null)
    const [noteTarget, setNoteTarget] = useState<FolderItem | null>(null)
    const [isSearchSheetOpen, setIsSearchSheetOpen] = useState(false)

    const searchTitleId = useId()
    const router = useRouter()
    const t = useTranslations('browse.folder')
    const tChanges = useTranslations('browse.folder.changes')
    const tConflict = useTranslations('pages.folder.conflict')
    const tClose = useTranslations('ui')
    const getFolderErrorMessage = useFolderErrorMessage()
    const { mutateAsync: replaceItems } = useReplaceFolderItems()
    const { mutateAsync: deleteFolder } = useDeleteFolder()

    const { base, draft } =
        edit === null || (!isSaving && isOutdated(edit, folder)) ? { base: toFolderBase(folder), draft: toFolderDraft(folder) } : edit
    const changes = countFolderDraftChanges(base, draft)
    const isDirty = changes.total > 0
    const changeSummary = describeFolderDraftChanges(changes, tChanges)
    const itemCount = draft.items.length
    const itemCountLabel = t('itemCount', { count: itemCount })
    const capacity = Math.max(0, FOLDER_LIMIT.ITEMS_PER_FOLDER - itemCount)
    const isFull = capacity === 0
    const storedMd5s = new Set(base.items.map(({ md5 }) => md5))
    const presentMd5s = new Set(draft.items.map(({ md5 }) => md5))
    const downloadUrlByMd5 = new Map(folder.items.map((item) => [item.md5, item.download_url]))

    const isLevelUnknown = draft.items.some(({ md5 }) => !Object.hasOwn(levelLabels, md5))
    const table = useFolderTable(dialog === 'import' || isLevelUnknown)
    const tableLevelLabels = table.data === undefined ? null : createLevelLabels(table.data)

    const getLevelLabel = (md5: string) => tableLevelLabels?.get(md5) ?? levelLabels[md5] ?? undefined

    const changeDraft = (change: (draft: FolderDraft) => FolderDraft) => setEdit({ base, draft: change(draft) })

    const changeItems = (items: FolderItem[]) => changeDraft((current) => ({ ...current, items }))

    const showSaveError = (error: unknown) => {
        const message = getFolderErrorMessage(error)
        setSaveError(message)
        toast.error(message)
    }

    const handleSaveFailure = async (error: unknown) => {
        if (!isApiError(error) || error.code !== FOLDER_ERROR_CODE.CONFLICT) {
            showSaveError(error)
            return
        }

        const [latest] = await Promise.allSettled([onReload()])
        if (latest.status === 'fulfilled') {
            setConflict(latest.value)
            if (document.querySelector(DIALOG_SELECTOR) !== null) toast.error(tConflict('title'))
            return
        }

        const isGone = isApiError(latest.reason) && latest.reason.status === HTTP_STATUS.NOT_FOUND
        showSaveError(isGone ? latest.reason : error)
    }

    const save = async (target: FolderBase) => {
        const sent = draft
        setEdit({ base: target, draft: sent })
        setIsSaving(true)
        setSaveError(null)
        setConflict(null)

        const { name, description } = sent
        const meta = { ...(name !== target.name && { name }), ...(description !== target.description && { description }) }
        const [saved] = await Promise.allSettled([
            replaceItems({ folderId: folder.id, items: toReplaceItems(target, sent), baseUpdatedAt: target.updated_at, meta }),
        ])

        if (saved.status === 'rejected') {
            await handleSaveFailure(saved.reason)
            setIsSaving(false)
            return
        }

        const [latest] = await Promise.allSettled([onReload()])
        const nextBase = latest.status === 'fulfilled' ? toFolderBase(latest.value) : { ...sent, updated_at: saved.value.updated_at }
        setEdit((current) => {
            const isUntouched = current === null || current.draft === sent
            return { base: nextBase, draft: isUntouched ? toFolderDraft(nextBase) : current.draft }
        })
        setIsSaving(false)
        toast.success(t('editor.saved'))
    }

    const handleSave = () => {
        if (isDirty && !isSaving) void save(base)
    }

    const focusList = () => focusAfterRender(() => listRef.current ?? importButtonRef.current)

    const discardEdit = () => {
        setEdit(null)
        setConflict(null)
        setSaveError(null)
        focusList()
    }

    const handleMove = (index: number, move: FolderChartMove) => {
        const md5 = draft.items[index]?.md5
        changeItems(moveFolderItem(draft.items, index, move))
        if (move === 'up' || move === 'down')
            focusAfterRender(() => listRef.current?.querySelector<HTMLElement>(`[data-md5="${md5}"][data-action="${move}"]`))
    }

    const handleRemove = (index: number) => {
        changeItems(draft.items.toSpliced(index, 1))
        focusAfterRender(() => {
            const buttons = [...(listRef.current?.querySelectorAll<HTMLElement>(REMOVE_BUTTON_SELECTOR) ?? [])]
            return buttons[index] ?? buttons.at(-1) ?? importButtonRef.current
        })
    }

    const handleAdd = (chart: FoundChart) => changeItems(appendFolderItems(draft.items, [chart]).items)

    const handleImport = (entries: TableSnapshotEntry[]) => {
        const { items, added } = appendFolderItems(
            draft.items,
            entries.map(({ md5, title, artist }) => ({ md5, title, artist })),
        )
        changeItems(items)
        setDialog(null)
        toast.success(t('editor.imported', { count: added }))
    }

    const handleNoteSubmit = (note: string) => {
        changeItems(draft.items.map((item) => (item.md5 === noteTarget?.md5 ? { ...item, note } : item)))
        setNoteTarget(null)
    }

    const handleDelete = async () => {
        const [removed] = await Promise.allSettled([deleteFolder(folder.id)])
        if (removed.status === 'rejected') return false

        setEdit(null)
        toast.success(t('deleted', { name: base.name }))
        router.replace(FOLDERS_PATH)
        return true
    }

    useKeyboardShortcut([
        {
            key: SAVE_KEY,
            hasModifier: true,
            isAllowedInEditable: true,
            onTrigger: () => {
                if (dialog === null && noteTarget === null && document.querySelector(CONFIRM_DIALOG_SELECTOR) === null) handleSave()
            },
        },
    ])

    const addButton = (className: string) => (
        <Button type='button' variant='outline' size='sm' className={className} onClick={() => setIsSearchSheetOpen(true)}>
            <Plus aria-hidden='true' />
            {t('editor.addCharts')}
        </Button>
    )
    const searchPanelProps = { presentMd5s, isFull, getLevelLabel, onAdd: handleAdd }

    return (
        <div className='flex min-w-0 flex-1 md:min-h-0'>
            <ShellSidebarPortal>
                <FolderGuidePanel />
            </ShellSidebarPortal>
            <PageFrame
                title={draft.name}
                count={
                    <span className='max-w-1/2 shrink-0 truncate text-2xs leading-normal text-muted-foreground max-md:hidden'>
                        {isDirty
                            ? t('editor.headerDirty', { items: itemCountLabel, changes: changes.total })
                            : t('editor.headerClean', { items: itemCountLabel, updated: formatFolderTime(base.updated_at) })}
                    </span>
                }
                end={
                    <>
                        <BarButton
                            ref={importButtonRef}
                            isCollapsible
                            icon={<Import />}
                            label={t('editor.importFromTable')}
                            onClick={() => setDialog('import')}
                        />
                        <BarButton
                            isCollapsible
                            icon={<Plus />}
                            label={t('editor.addCharts')}
                            className='xl:hidden'
                            onClick={() => setIsSearchSheetOpen(true)}
                        />
                        <BarButton
                            tone='signal'
                            icon={<Save />}
                            label={isSaving ? t('editor.saving') : t('editor.save')}
                            isBusy={isSaving}
                            isBlocked={!isDirty}
                            aria-keyshortcuts={SAVE_KEY_SHORTCUTS}
                            onClick={handleSave}
                        />
                        <ActionMenu
                            trigger={
                                <BarIconButton label={t('editor.folderMenu')} hasTooltip={false}>
                                    <Ellipsis aria-hidden='true' />
                                </BarIconButton>
                            }
                            items={[
                                { key: 'meta', label: t('editor.editMeta'), icon: <Pencil />, onSelect: () => setDialog('meta') },
                                {
                                    key: 'revert',
                                    label: t('editor.revertChanges'),
                                    icon: <Undo2 />,
                                    isDisabled: !isDirty || isSaving,
                                    onSelect: discardEdit,
                                },
                                {
                                    key: 'delete',
                                    label: t('editor.deleteFolder'),
                                    icon: <Trash2 />,
                                    isDestructive: true,
                                    isDisabled: isSaving,
                                    onSelect: () => setDialog('delete'),
                                },
                            ]}
                        />
                    </>
                }
                toolbar={
                    <>
                        {conflict === null ? null : (
                            <div className='border-b border-border bg-card p-3.5'>
                                <FolderConflictNotice
                                    summary={summariseFolderConflict(draft, conflict)}
                                    isSaving={isSaving}
                                    onUseServer={discardEdit}
                                    onOverwrite={() => void save(toFolderBase(conflict))}
                                />
                            </div>
                        )}
                        {saveError === null ? null : (
                            <div className='border-b border-border bg-card p-3.5'>
                                <ActionAlert
                                    variant='destructive'
                                    title={t('editor.saveFailed')}
                                    headingTag='h2'
                                    description={t('editor.saveFailedDescription', { error: saveError })}
                                />
                            </div>
                        )}
                        <div className='flex h-9 shrink-0 items-stretch justify-between border-b border-border bg-card'>
                            <p className='flex min-w-0 items-center gap-2.5 px-3.5 text-2xs'>
                                <RatioText value={itemCount} total={FOLDER_LIMIT.ITEMS_PER_FOLDER} />
                                {isDirty ? (
                                    <span className='truncate leading-normal text-warning'>{t('editor.unsaved', { changes: changeSummary })}</span>
                                ) : null}
                            </p>
                            {isDirty ? <BarButton icon={<Undo2 />} label={t('editor.revert')} isBlocked={isSaving} onClick={discardEdit} /> : null}
                        </div>
                    </>
                }>
                {itemCount === 0 ? (
                    <EmptyState
                        title={t('editor.emptyTitle')}
                        description={t('editor.emptyDescription')}
                        action={
                            <div className='flex flex-wrap justify-center gap-2'>
                                <Button type='button' variant='outline' size='sm' onClick={() => setDialog('import')}>
                                    <Import aria-hidden='true' />
                                    {t('editor.importFromTable')}
                                </Button>
                                {addButton('xl:hidden')}
                            </div>
                        }
                    />
                ) : (
                    <section ref={listRef} tabIndex={-1} aria-label={t('editor.listLabel', { name: draft.name })} className='outline-none'>
                        <RowList>
                            {draft.items.map((item, index) => (
                                <FolderChartRow
                                    key={item.md5}
                                    item={{ ...item, download_url: downloadUrlByMd5.get(item.md5) }}
                                    position={index + 1}
                                    levelLabel={getLevelLabel(item.md5)}
                                    isNew={!storedMd5s.has(item.md5)}
                                    isFirst={index === 0}
                                    isLast={index === itemCount - 1}
                                    onMove={(move) => handleMove(index, move)}
                                    onEditNote={() => setNoteTarget(item)}
                                    onRemove={() => handleRemove(index)}
                                />
                            ))}
                        </RowList>
                    </section>
                )}
            </PageFrame>
            <aside
                aria-labelledby={searchTitleId}
                className='hidden w-context-panel shrink-0 flex-col border-s border-border bg-sidebar xl:flex xl:min-h-0'>
                <OverlayBar variant='sidebar' className='border-border' title={<h2 id={searchTitleId}>{t('editor.addCharts')}</h2>} />
                <FolderChartSearchPanel {...searchPanelProps} className='flex-1' />
            </aside>
            <BarSheet
                isOpen={isSearchSheetOpen}
                size='chat'
                title={t('editor.addCharts')}
                description={t('editor.sheetDescription')}
                closeLabel={tClose('close')}
                initialFocusRef={searchInputRef}
                onOpenChange={setIsSearchSheetOpen}>
                <p aria-hidden='true' className='border-b border-border px-3.5 py-2.5 text-2xs leading-relaxed text-muted-foreground'>
                    {t('editor.sheetDescription')}
                </p>
                <FolderChartSearchPanel {...searchPanelProps} inputRef={searchInputRef} className='flex-1' />
            </BarSheet>
            <FolderMetaDialog
                open={dialog === 'meta'}
                title={t('editor.editMeta')}
                description={t('editor.metaDescription')}
                submitLabel={t('editor.apply')}
                initialValue={{ name: draft.name, description: draft.description }}
                onSubmit={async (meta) => {
                    changeDraft((current) => ({ ...current, ...meta }))
                    return true
                }}
                onOpenChange={(isOpen) => setDialog(isOpen ? 'meta' : null)}
            />
            <FolderTableImportDialog
                open={dialog === 'import'}
                table={table.data}
                isFailed={table.isLoadingError}
                existingMd5s={presentMd5s}
                capacity={capacity}
                onImport={handleImport}
                onRetry={table.refetch}
                onOpenChange={(isOpen) => setDialog(isOpen ? 'import' : null)}
            />
            <FolderNoteDialog
                open={noteTarget !== null}
                chartTitle={noteTarget?.title ?? ''}
                initialNote={noteTarget?.note ?? ''}
                onSubmit={handleNoteSubmit}
                onOpenChange={(isOpen) => !isOpen && setNoteTarget(null)}
            />
            <ConfirmDialog
                open={dialog === 'delete'}
                title={t('deleteConfirmTitle')}
                description={t('deleteConfirmDescription', { name: base.name, count: base.items.length })}
                confirmLabel={t('deleteConfirm')}
                cancelLabel={tClose('cancel')}
                onConfirm={handleDelete}
                onOpenChange={(isOpen) => setDialog(isOpen ? 'delete' : null)}
            />
            <UnsavedChangesGuard
                isDirty={isDirty}
                isHistoryGuarded
                labels={{
                    title: t('editor.leaveTitle'),
                    description: t('editor.leaveDescription', { count: changes.total, summary: changeSummary }),
                    confirm: t('editor.leaveConfirm'),
                    cancel: t('editor.leaveCancel'),
                }}
            />
        </div>
    )
}
