'use client'

import { FolderInput, PencilLine, Plus, Trash2, Undo2 } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { type FC, useState } from 'react'
import { Button } from '@sharpening/core/components/button'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@sharpening/core/components/dialog'
import type { MemoSource, MemoView } from '@entities/memo/database/database.schema'
import { listRows, listSources, listTrashedSources } from '@entities/memo/database/database-parts'
import { listPages } from '@entities/memo/page/page-list'
import type { MemoPage } from '@entities/memo/page/page.schema'
import { useStructureCommands } from '@features/memo/database/use-structure-commands'
import { useOpenFolders } from '@features/memo/folder-tree/use-open-folders'
import { useMemoCommands } from '@features/memo/memo-commands/use-memo-commands'
import { openHref } from '@features/memo/memo-link/open-href'
import { useMemoState } from '@features/memo/memo-store/use-memo-store'
import { usePageName } from '@features/memo/memo-store/use-page-name'
import { NameDialog } from '@features/name-dialog/name-dialog'
import { TITLE_MAX_LENGTH } from '@shared/memo/constants/site'
import { createDatabaseHref } from '@shared/memo/lib/memo-route'
import { ConfirmDialog } from '@shared/ui/confirm-dialog'
import { ScrollFrame } from '@shared/ui/scroll-frame.client'
import { MoveSourceDialog } from '@widgets/memo/memo-dialogs/move-source-dialog.client'

type DialogProps = { onOpenChange: (isOpen: boolean) => void }

const VIEW_NAME_MAX_LENGTH = 100

export const CreateDatabaseDialog: FC<DialogProps & { parentId: string | null }> = ({ parentId, onOpenChange }) => {
    const t = useTranslations('memo')
    const { createDatabase } = useMemoCommands()
    const { open } = useOpenFolders()

    const handleSubmit = async (name: string) => {
        if (parentId !== null) open(parentId)
        openHref(createDatabaseHref(createDatabase(parentId, name)))
        return true
    }

    return (
        <NameDialog
            open
            title={t('database.create')}
            description={t('database.createDescription')}
            label={t('database.name')}
            maxLength={TITLE_MAX_LENGTH}
            submitLabel={t('createFolderSubmit')}
            cancelLabel={t('cancel')}
            onSubmit={handleSubmit}
            onOpenChange={onOpenChange}
        />
    )
}

export const ConvertFolderDialog: FC<DialogProps & { folder: MemoPage }> = ({ folder, onOpenChange }) => {
    const t = useTranslations('memo')
    const { pages } = useMemoState()
    const { convertFolder } = useStructureCommands()
    const getName = usePageName()

    const handleConfirm = async () => {
        if ((await convertFolder(folder.id)) === null) return false
        openHref(createDatabaseHref(folder.id))
        return true
    }

    return (
        <ConfirmDialog
            open
            title={t('database.convertTitle', { name: getName(folder) })}
            description={t('database.convertDescription', { count: listPages(pages, { type: 'folder', folderId: folder.id }).length })}
            cancelLabel={t('cancel')}
            confirmLabel={t('database.convertSubmit')}
            isDestructive={false}
            onConfirm={handleConfirm}
            onOpenChange={onOpenChange}
        />
    )
}

export const RenameViewDialog: FC<DialogProps & { view: MemoView; name: string }> = ({ view, name, onOpenChange }) => {
    const t = useTranslations('memo')
    const { changeView } = useStructureCommands()

    const handleSubmit = async (next: string) => {
        if (next !== name) changeView(view, { name: next })
        return true
    }

    return (
        <NameDialog
            open
            title={t('database.viewRename')}
            label={t('database.viewName')}
            initialName={name}
            maxLength={VIEW_NAME_MAX_LENGTH}
            isEmptyAllowed
            shouldSelectText
            submitLabel={t('renameSubmit')}
            cancelLabel={t('cancel')}
            onSubmit={handleSubmit}
            onOpenChange={onOpenChange}
        />
    )
}

/** The tables behind a database. Each has properties and rows of its own, and a view shows one of them. */
export const SourcesDialog: FC<DialogProps & { database: MemoPage }> = ({ database, onOpenChange }) => {
    const [named, setNamed] = useState<MemoSource | 'new' | null>(null)
    const [moved, setMoved] = useState<MemoSource | null>(null)

    const t = useTranslations('memo')
    const { pages, sources } = useMemoState()
    const { addSource, renameSource, trashSource, restoreSource, addView } = useStructureCommands()

    const shown = listSources(sources, database.id)
    const trashed = listTrashedSources(sources, database.id)

    const getSourceName = ({ title }: MemoSource) => title.trim() || t('database.sourceNameless')

    const handleName = async (name: string) => {
        if (named === null) return false
        if (named !== 'new') return (await renameSource(named.id, name)) !== null

        const added = await addSource(database.id, name)
        if (added === null) return false
        const view = await addView({ pageId: database.id, sourceId: added.id, name, type: 'table' })
        if (view !== null) openHref(createDatabaseHref(database.id, view.id))
        onOpenChange(false)
        return true
    }

    if (moved !== null)
        return (
            <MoveSourceDialog
                source={moved}
                name={getSourceName(moved)}
                database={database}
                onOpenChange={(isOpen) => {
                    if (!isOpen) setMoved(null)
                }}
            />
        )

    if (named !== null)
        return (
            <NameDialog
                open
                title={t(named === 'new' ? 'database.sourceAdd' : 'database.sourceRename')}
                label={t('database.sourceName')}
                initialName={named === 'new' ? '' : named.title}
                maxLength={TITLE_MAX_LENGTH}
                shouldSelectText={named !== 'new'}
                submitLabel={t(named === 'new' ? 'createFolderSubmit' : 'renameSubmit')}
                cancelLabel={t('cancel')}
                onSubmit={handleName}
                onOpenChange={(isOpen) => {
                    if (!isOpen) setNamed(null)
                }}
            />
        )

    return (
        <Dialog open onOpenChange={onOpenChange}>
            <DialogContent data-slot='sources-dialog'>
                <DialogHeader>
                    <DialogTitle>{t('database.sources')}</DialogTitle>
                    <DialogDescription>{t('database.sourcesDescription')}</DialogDescription>
                </DialogHeader>
                <ScrollFrame>
                    <ul aria-label={t('database.sources')}>
                        {shown.map((source) => (
                            <li key={source.id} className='flex h-11 items-center gap-1 border-b border-border ps-4 pe-2'>
                                <span className='min-w-0 flex-1 truncate text-xs leading-normal'>{getSourceName(source)}</span>
                                <span className='px-2 text-2xs text-muted-foreground tabular-nums'>
                                    {t('database.rowCount', { count: listRows(pages, source.id).length })}
                                </span>
                                <Button
                                    type='button'
                                    variant='ghost'
                                    size='icon-sm'
                                    aria-label={t('database.sourceRenameOf', { name: getSourceName(source) })}
                                    onClick={() => setNamed(source)}>
                                    <PencilLine aria-hidden='true' />
                                </Button>
                                <Button
                                    type='button'
                                    variant='ghost'
                                    size='icon-sm'
                                    disabled={shown.length === 1}
                                    aria-label={t('database.sourceMoveOf', { name: getSourceName(source) })}
                                    onClick={() => setMoved(source)}>
                                    <FolderInput aria-hidden='true' />
                                </Button>
                                <Button
                                    type='button'
                                    variant='ghost'
                                    size='icon-sm'
                                    disabled={shown.length === 1}
                                    aria-label={t('database.sourceRemove', { name: getSourceName(source) })}
                                    onClick={() => void trashSource(source.id)}>
                                    <Trash2 aria-hidden='true' />
                                </Button>
                            </li>
                        ))}
                        {trashed.map((source) => (
                            <li key={source.id} className='flex h-11 items-center gap-1 border-b border-border ps-4 pe-2 text-muted-foreground'>
                                <span className='min-w-0 flex-1 truncate text-xs leading-normal'>{getSourceName(source)}</span>
                                <span className='px-2 text-2xs'>{t('trash')}</span>
                                <Button
                                    type='button'
                                    variant='ghost'
                                    size='icon-sm'
                                    aria-label={t('database.sourceRestore', { name: getSourceName(source) })}
                                    onClick={() => void restoreSource(source.id)}>
                                    <Undo2 aria-hidden='true' />
                                </Button>
                            </li>
                        ))}
                    </ul>
                </ScrollFrame>
                <Button type='button' variant='ghost' size='bar-sm' onClick={() => setNamed('new')} className='h-10 shrink-0 justify-start px-4'>
                    <Plus aria-hidden='true' />
                    {t('database.sourceAdd')}
                </Button>
            </DialogContent>
        </Dialog>
    )
}
