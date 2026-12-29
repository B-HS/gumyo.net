'use client'

import { ArchiveRestore, Database, Ellipsis, PanelRight, Plus, Star, Trash2 } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { type FC, useState } from 'react'
import { cn } from '@sharpening/core/lib/cn'
import { listRows, listViews } from '@entities/memo/database/database-parts'
import { listWayUp } from '@entities/memo/page/page-tree'
import type { MemoPage } from '@entities/memo/page/page.schema'
import { useRowCommands } from '@features/memo/database/use-row-commands'
import type { MemoAction } from '@features/memo/memo-action/memo-action.type'
import { useMemoCommands } from '@features/memo/memo-commands/use-memo-commands'
import { MemoLink } from '@features/memo/memo-link/memo-link'
import { openHref } from '@features/memo/memo-link/open-href'
import { useMemoState } from '@features/memo/memo-store/use-memo-store'
import { usePageName } from '@features/memo/memo-store/use-page-name'
import { TitleField } from '@features/memo/title-field/title-field'
import { APP_PATH } from '@shared/memo/constants/site'
import { createDatabaseHref, createListHref } from '@shared/memo/lib/memo-route'
import { ActionMenu } from '@shared/ui/action-menu'
import { BarButton } from '@shared/ui/bar-button'
import { BarIconButton } from '@shared/ui/bar-icon-button'
import { BottomBar } from '@shared/ui/bottom-bar'
import { EmptyState } from '@shared/ui/empty-state'
import { ListSkeleton } from '@shared/ui/list-skeleton'
import { PageBar } from '@shared/ui/page-bar'
import { PageBarBack } from '@shared/ui/page-bar-back'
import { PageBarTrail } from '@shared/ui/page-bar-trail'
import { DatabaseTable } from '@widgets/memo/database-pane/database-table.client'
import { PropertiesMenu } from '@widgets/memo/database-pane/properties-menu.client'
import { ViewTabs } from '@widgets/memo/database-pane/view-tabs.client'
import { ConnectionStatus } from '@widgets/memo/list-pane/connection-status'
import type { MemoDialog } from '@widgets/memo/memo-dialogs/memo-dialog.type'
import { usePageActions } from '@widgets/memo/memo-dialogs/use-page-actions'

type DatabasePaneProps = {
    database: MemoPage
    viewId: string | null
    /** The row that is open beside it. */
    rowId: string | null
    onDialogOpen: (dialog: MemoDialog) => void
}

const NO_ROWS: ReadonlySet<string> = new Set()

/** A database with its views. A row opens beside it. */
export const DatabasePane: FC<DatabasePaneProps> = ({ database, viewId, rowId, onDialogOpen }) => {
    const [chosenIds, setChosenIds] = useState(NO_ROWS)

    const t = useTranslations('memo')
    const { pages, sources, views: allViews, connection } = useMemoState()
    const { rename, toggleFavorite, restore, toggleReadOnly } = useMemoCommands()
    const { createRow, removeRows } = useRowCommands()
    const { listDatabaseActions, listTrashActions } = usePageActions(onDialogOpen)
    const getName = usePageName()

    const views = listViews(allViews, sources, database.id)
    const view = views.find(({ id }) => id === viewId) ?? views[0]
    const source = view?.sourceId ? sources.get(view.sourceId) : undefined
    const rows = source === undefined ? [] : listRows(pages, source.id)
    const chosenRows = rows.filter(({ id }) => chosenIds.has(id))

    const isTrashed = database.trashedAt !== null
    const isLocked = isTrashed || database.isReadOnly
    const isFavorite = database.favoritePosition !== null

    const getRowHref = (id: string) => createDatabaseHref(database.id, view?.id ?? null, id)
    const openRow = (id: string) => openHref(getRowHref(id))

    const handleCreate = () => {
        if (source !== undefined) openRow(createRow(source))
    }

    const handleRemove = (gone: readonly MemoPage[]) => {
        removeRows(gone)
        setChosenIds(NO_ROWS)
        if (gone.some(({ id }) => id === rowId)) openHref(createDatabaseHref(database.id, view?.id ?? null), 'replaceState')
    }

    const listRowActions = (row: MemoPage): readonly MemoAction[] => [
        { key: 'open', label: t('database.openRow'), icon: <PanelRight />, onSelect: () => openRow(row.id) },
        ...(isTrashed
            ? []
            : [
                  {
                      key: 'remove',
                      label: t('remove'),
                      icon: <Trash2 />,
                      isDestructive: true,
                      onSelect: () => handleRemove(chosenIds.has(row.id) ? chosenRows : [row]),
                  },
              ]),
    ]

    const crumbs = isTrashed
        ? [{ label: t('trash'), href: createListHref({ type: 'trash' }) }]
        : listWayUp(pages, database.parentId)
              .toReversed()
              .map((folder) => ({ label: getName(folder), href: createListHref({ type: 'folder', folderId: folder.id }) }))

    const renderContent = () => {
        if (view === undefined || source === undefined) {
            if (connection === 'online') return <ListSkeleton label={t('database.table')} />
            return <EmptyState title={t('database.notHereTitle')} description={t('database.notHereDescription')} icon={<Database />} />
        }
        return (
            <DatabaseTable
                key={view.id}
                source={source}
                view={view}
                rows={rows}
                isLocked={isLocked}
                isReadOnly={isTrashed}
                openedRowId={rowId}
                chosenRowIds={new Set(chosenRows.map(({ id }) => id))}
                getRowHref={getRowHref}
                listRowActions={listRowActions}
                onRowOpen={openRow}
                onRowsChoose={setChosenIds}
                onDialogOpen={onDialogOpen}
            />
        )
    }

    const renderStatus = () => {
        if (chosenRows.length > 0)
            return <span className='text-2xs leading-normal tabular-nums'>{t('database.chosenRows', { count: chosenRows.length })}</span>
        if (connection !== 'online') return <ConnectionStatus />
        if (source === undefined) return null
        return <span className='text-2xs leading-normal text-muted-foreground tabular-nums'>{t('database.rowCount', { count: rows.length })}</span>
    }

    const renderActions = () => {
        if (isTrashed || source === undefined) return null
        if (chosenRows.length > 0)
            return (
                <>
                    <BarButton label={t('database.chooseNone')} onClick={() => setChosenIds(NO_ROWS)} />
                    <BarButton label={t('remove')} icon={<Trash2 />} onClick={() => handleRemove(chosenRows)} />
                </>
            )
        return (
            <BarButton tone='primary' line='none' label={t('database.addRow')} icon={<Plus />} className='max-md:min-w-28' onClick={handleCreate} />
        )
    }

    return (
        <section aria-label={t('database.label')} data-slot='database-pane' className='flex min-w-0 flex-1 flex-col bg-background md:min-h-0'>
            <PageBar
                isSticky
                isContentKept
                lead={
                    <div className='flex shrink-0 items-stretch md:hidden'>
                        <PageBarBack variant='icon' href={APP_PATH} label={t('backToFolders')} linkComponent={MemoLink} />
                    </div>
                }
                end={
                    isTrashed ? (
                        <>
                            <ActionMenu
                                trigger={
                                    <BarIconButton isWide label={t('more')}>
                                        <Ellipsis aria-hidden='true' />
                                    </BarIconButton>
                                }
                                items={listTrashActions(database).slice(1)}
                            />
                            <BarButton label={t('restore')} icon={<ArchiveRestore />} onClick={() => restore(database)} />
                        </>
                    ) : (
                        <>
                            {database.isReadOnly ? <BarButton label={t('database.unlock')} onClick={() => toggleReadOnly(database)} /> : null}
                            <BarIconButton
                                isWide
                                label={t(isFavorite ? 'favoriteRemove' : 'favoriteAdd')}
                                onClick={() => toggleFavorite(database)}
                                className={cn(isFavorite && 'text-foreground')}>
                                <Star aria-hidden='true' className={cn(isFavorite && 'fill-current')} />
                            </BarIconButton>
                            <ActionMenu
                                trigger={
                                    <BarIconButton isWide label={t('more')}>
                                        <Ellipsis aria-hidden='true' />
                                    </BarIconButton>
                                }
                                items={listDatabaseActions(database).slice(1)}
                            />
                        </>
                    )
                }>
                <PageBarTrail
                    label={t('database.label')}
                    items={[...crumbs, { label: getName(database) }]}
                    linkComponent={MemoLink}
                    className='max-md:flex'
                />
            </PageBar>
            <header className='flex shrink-0 flex-col gap-1 px-4 pt-5 pb-4 md:px-5'>
                {isLocked ? (
                    <h1 className='text-xl leading-snug font-semibold tracking-tight wrap-anywhere md:text-2xl'>{getName(database)}</h1>
                ) : (
                    <TitleField
                        key={database.id}
                        title={database.title}
                        label={t('titleLabel')}
                        placeholder={t('database.nameless')}
                        isNew={false}
                        onSave={(title) => rename(database, title)}
                        onEnter={() => undefined}
                    />
                )}
                {isTrashed ? <p className='text-2xs leading-normal text-muted-foreground'>{t('trashNotice')}</p> : null}
                {database.isReadOnly && !isTrashed ? (
                    <p className='text-2xs leading-normal text-muted-foreground'>{t('database.lockedNotice')}</p>
                ) : null}
            </header>
            {view === undefined || source === undefined ? null : (
                <div className='flex h-9 shrink-0 items-stretch border-y border-border bg-muted/35'>
                    <ViewTabs views={views} selected={view} isLocked={isLocked} onDialogOpen={onDialogOpen} />
                    {isLocked ? null : <PropertiesMenu source={source} view={view} onDialogOpen={onDialogOpen} />}
                </div>
            )}
            {renderContent()}
            <BottomBar status={renderStatus()} actions={renderActions()} className='max-md:sticky max-md:bottom-0 max-md:z-20' />
        </section>
    )
}
