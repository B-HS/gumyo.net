'use client'

import { useQuery } from '@tanstack/react-query'
import { FolderPlus, Plus } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { type FC, useRef, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@sharpening/core/components/button'
import { useCreateFolder, useDeleteFolder, useReorderFolders, useUpdateFolder } from '@entities/rbms/folder/folder.query'
import { foldersQueryOptions } from '@entities/rbms/folder/folder.query-options'
import { FOLDER_LIMIT, type FolderMetaInput, type FolderSummary } from '@entities/rbms/folder/folder.schema'
import { useFolderErrorMessage } from '@entities/rbms/folder/use-folder-error-message'
import { PageFrame } from '@features/app-shell/page-frame'
import { ShellSidebarPortal } from '@features/app-shell/shell-sidebar-portal'
import { FolderGuidePanel } from '@features/rbms/folder/folder-guide-panel'
import { FolderListItem, type FolderMove } from '@features/rbms/folder/folder-list-item'
import { FolderMetaDialog } from '@features/rbms/folder/folder-meta-dialog'
import { RbmsLoadError } from '@features/rbms/load-error/rbms-load-error'
import { Link, useRouter } from '@shared/i18n/navigation'
import { getFolderPath, getTablePath } from '@shared/rbms/constants/route'
import { BarButton } from '@shared/ui/bar-button'
import { ConfirmDialog } from '@shared/ui/confirm-dialog'
import { EmptyState } from '@shared/ui/empty-state'
import { ListSkeleton } from '@shared/ui/list-skeleton'
import { RatioText } from '@shared/ui/ratio-text'
import { RowList } from '@shared/ui/row-list'
import { FOLDER_TABLE_ID } from '@widgets/rbms/folder/folder-table.constant'

const EMPTY_META: FolderMetaInput = { name: '', description: '' }
const SKELETON_COUNT = 3

export const FolderListPanel: FC = () => {
    const createButtonRef = useRef<HTMLButtonElement>(null)

    const [isCreateOpen, setIsCreateOpen] = useState(false)
    const [editTarget, setEditTarget] = useState<FolderSummary | null>(null)
    const [deleteTarget, setDeleteTarget] = useState<FolderSummary | null>(null)

    const router = useRouter()
    const t = useTranslations('browse.folder')
    const tShared = useTranslations('pages.shared')
    const getFolderErrorMessage = useFolderErrorMessage()
    const { data: folders, isLoadingError, refetch } = useQuery(foldersQueryOptions())
    const createFolder = useCreateFolder()
    const updateFolder = useUpdateFolder()
    const deleteFolder = useDeleteFolder()
    const reorderFolders = useReorderFolders()

    const folderCount = folders?.length ?? 0
    const isAtLimit = folderCount >= FOLDER_LIMIT.FOLDERS_PER_USER

    const openCreate = () => {
        createFolder.reset()
        setIsCreateOpen(true)
    }

    const openEdit = (folder: FolderSummary) => {
        updateFolder.reset()
        setEditTarget(folder)
    }

    const handleCreate = async (input: FolderMetaInput) => {
        const [created] = await Promise.allSettled([createFolder.mutateAsync(input)])
        if (created.status === 'rejected') return false

        toast.success(t('list.created', { name: created.value.name }))
        router.push(getFolderPath(created.value.id))
        return true
    }

    const handleUpdate = async (input: FolderMetaInput) => {
        if (editTarget === null) return true

        const [updated] = await Promise.allSettled([updateFolder.mutateAsync({ folderId: editTarget.id, input })])
        if (updated.status === 'rejected') return false

        toast.success(t('list.updated'))
        return true
    }

    const handleDelete = async () => {
        if (deleteTarget === null) return true

        const [removed] = await Promise.allSettled([deleteFolder.mutateAsync(deleteTarget.id)])
        if (removed.status === 'rejected') return false

        toast.success(t('deleted', { name: deleteTarget.name }))
        return true
    }

    const handleMove = (index: number, move: FolderMove) => {
        if (reorderFolders.isPending || folders === undefined) return

        const ids = folders.map(({ id }) => id)
        const moving = ids.slice(index, index + 1)
        const reordered = ids.toSpliced(index, 1).toSpliced(move === 'up' ? index - 1 : index + 1, 0, ...moving)
        reorderFolders.mutate(reordered, {
            onSuccess: () =>
                requestAnimationFrame(() => document.querySelector<HTMLElement>(`[data-folder-id="${moving[0]}"][data-action="${move}"]`)?.focus()),
        })
    }

    const handleDeleteCloseAutoFocus = (event: Event) => {
        if (folders?.some(({ id }) => id === deleteTarget?.id)) return

        event.preventDefault()
        createButtonRef.current?.focus()
    }

    return (
        <PageFrame
            title={t('list.pageTitle')}
            description={t('list.pageDescription')}
            count={
                folders === undefined ? undefined : (
                    <RatioText
                        value={folderCount}
                        total={FOLDER_LIMIT.FOLDERS_PER_USER}
                        className={isAtLimit ? 'text-destructive **:text-destructive' : undefined}
                    />
                )
            }
            end={
                <BarButton
                    ref={createButtonRef}
                    isCollapsible
                    icon={<Plus />}
                    label={t('list.newFolder')}
                    disabled={isAtLimit}
                    onClick={openCreate}
                />
            }>
            <ShellSidebarPortal>
                <FolderGuidePanel />
            </ShellSidebarPortal>
            {folders === undefined && !isLoadingError ? (
                <ListSkeleton variant='double' count={SKELETON_COUNT} hasTrailing label={t('list.loading')} />
            ) : null}
            {isLoadingError ? <RbmsLoadError variant='page' title={t('loadError')} onRetry={refetch} /> : null}
            {folders !== undefined && folderCount === 0 ? (
                <EmptyState
                    title={t('noFolders')}
                    description={t('list.emptyDescription')}
                    action={
                        <div className='flex flex-wrap justify-center gap-2'>
                            <Button type='button' size='sm' onClick={openCreate}>
                                <FolderPlus aria-hidden='true' />
                                {t('list.createFirst')}
                            </Button>
                            <Button asChild variant='outline' size='sm'>
                                <Link href={getTablePath(FOLDER_TABLE_ID)}>{t('list.viewInsaneTable')}</Link>
                            </Button>
                        </div>
                    }
                />
            ) : null}
            {folders !== undefined && folderCount > 0 ? (
                <div aria-busy={reorderFolders.isPending || undefined}>
                    <RowList label={t('list.listLabel')}>
                        {folders.map((folder, index) => (
                            <FolderListItem
                                key={folder.id}
                                folder={folder}
                                href={getFolderPath(folder.id)}
                                isFirst={index === 0}
                                isLast={index === folderCount - 1}
                                onMove={(move) => handleMove(index, move)}
                                onEdit={() => openEdit(folder)}
                                onDelete={() => setDeleteTarget(folder)}
                            />
                        ))}
                    </RowList>
                </div>
            ) : null}
            <FolderMetaDialog
                open={isCreateOpen}
                title={t('list.newFolder')}
                description={t('list.createDescription')}
                submitLabel={t('list.create')}
                initialValue={EMPTY_META}
                serverError={createFolder.error ? getFolderErrorMessage(createFolder.error) : undefined}
                onSubmit={handleCreate}
                onOpenChange={setIsCreateOpen}
            />
            <FolderMetaDialog
                open={editTarget !== null}
                title={t('editor.editMeta')}
                submitLabel={t('list.edit')}
                initialValue={{ name: editTarget?.name ?? '', description: editTarget?.description ?? '' }}
                serverError={updateFolder.error ? getFolderErrorMessage(updateFolder.error) : undefined}
                onSubmit={handleUpdate}
                onOpenChange={(isOpen) => !isOpen && setEditTarget(null)}
            />
            <ConfirmDialog
                open={deleteTarget !== null}
                title={t('deleteConfirmTitle')}
                description={t('deleteConfirmDescription', { name: deleteTarget?.name ?? '', count: deleteTarget?.item_count ?? 0 })}
                confirmLabel={t('deleteConfirm')}
                cancelLabel={tShared('cancel')}
                onConfirm={handleDelete}
                onOpenChange={(isOpen) => !isOpen && setDeleteTarget(null)}
                onCloseAutoFocus={handleDeleteCloseAutoFocus}
            />
        </PageFrame>
    )
}
