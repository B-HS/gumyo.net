'use client'

import { ArchiveRestore, CornerDownRight, CornerLeftUp, Database, Ellipsis, FileDown, FileUp, PanelRight, Star, Trash2 } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { type FC, useState } from 'react'
import { cn } from '@sharpening/core/lib/cn'
import { listRows, listTemplates, listViews } from '@entities/memo/database/database-parts'
import { findDateSource } from '@entities/memo/database/row-bars'
import { findParentProperty, readParentId } from '@entities/memo/database/row-tree'
import type { MemoValueChanges } from '@entities/memo/database/value.schema'
import { createFittingValues, findGrouping, listViewRows } from '@entities/memo/database/view-rows'
import { listWayUp } from '@entities/memo/page/page-tree'
import type { MemoPage } from '@entities/memo/page/page.schema'
import { useFoldedRows } from '@features/memo/database-view/use-folded-rows'
import { useRowContext } from '@features/memo/database-view/use-row-context'
import { useRowCommands } from '@features/memo/database/use-row-commands'
import { useCsv } from '@features/memo/database/use-csv'
import { useSeenSource } from '@features/memo/database/use-seen-source'
import { useTemplateCommands } from '@features/memo/database/use-template-commands'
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
import { FilterMenu } from '@widgets/memo/database-pane/filter-menu.client'
import { NewRowButton } from '@widgets/memo/database-pane/new-row-button'
import { PropertiesMenu } from '@widgets/memo/database-pane/properties-menu.client'
import { SortMenu } from '@widgets/memo/database-pane/sort-menu.client'
import { ViewChoiceBar } from '@widgets/memo/database-pane/view-choice-bar'
import { ViewContent } from '@widgets/memo/database-pane/view-content.client'
import { ViewSettingsMenu } from '@widgets/memo/database-pane/view-settings-menu.client'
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

const NO_PAGES: readonly MemoPage[] = []
const NO_ROWS: ReadonlySet<string> = new Set()

/** A database with its views. A row opens beside it. */
export const DatabasePane: FC<DatabasePaneProps> = ({ database, viewId, rowId, onDialogOpen }) => {
    const [chosenIds, setChosenIds] = useState(NO_ROWS)
    /** New rows stay until the user goes to another view, also when they do not fit its conditions yet. */
    const [added, setAdded] = useState<{ viewId: string | null; rowIds: ReadonlySet<string> }>({ viewId: null, rowIds: NO_ROWS })
    const [isCopying, setIsCopying] = useState(false)
    const [filterOpened, setFilterOpened] = useState<string | null | undefined>(undefined)

    const t = useTranslations('memo')
    const { pages, sources, views: allViews, connection } = useMemoState()
    const { rename, toggleFavorite, restore, toggleReadOnly } = useMemoCommands()
    const { createRow, changeCell, removeRows } = useRowCommands()
    const { unfold } = useFoldedRows()
    const { createRowOf } = useTemplateCommands()
    const { downloadCsv } = useCsv()
    const { listDatabaseActions, listTrashActions } = usePageActions(onDialogOpen)
    const getName = usePageName()

    const views = listViews(allViews, sources, database.id)
    const view = views.find(({ id }) => id === viewId) ?? views[0]
    const stored = view?.sourceId ? sources.get(view.sourceId) : undefined
    const { source, rows } = useSeenSource(stored, stored === undefined ? NO_PAGES : listRows(pages, stored.id))
    const context = useRowContext(source)
    const keptIds = added.viewId === view?.id ? added.rowIds : NO_ROWS
    const shown = source === undefined || view === undefined ? { rows, groups: null } : listViewRows(rows, source, view, context, keptIds)
    const grouping = source === undefined || view === undefined ? null : findGrouping(source, view)
    const chosenRows = shown.rows.filter(({ id }) => chosenIds.has(id))

    const templates = stored === undefined ? NO_PAGES : listTemplates(pages, stored.id)

    const isTrashed = database.trashedAt !== null
    const isLocked = isTrashed || database.isReadOnly
    const isFavorite = database.favoritePosition !== null

    const getRowHref = (id: string) => createDatabaseHref(database.id, view?.id ?? null, id)
    const openRow = (id: string) => openHref(getRowHref(id))

    const keepRow = (keptIn: string, id: string) =>
        setAdded((former) => ({ viewId: keptIn, rowIds: new Set([...(former.viewId === keptIn ? former.rowIds : NO_ROWS), id]) }))

    const addRow = (values: MemoValueChanges = {}, title = '') => {
        if (source === undefined || view === undefined) return ''
        const id = createRow(source, { ...createFittingValues(source, view), ...values }, title)
        keepRow(view.id, id)
        return id
    }

    const addRowOf = async (template: MemoPage | null) => {
        if (template === null || stored === undefined || view === undefined) return openRow(addRow())
        setIsCopying(true)
        const id = await createRowOf(stored, template, createFittingValues(stored, view), () => openRow(addRow()))
        setIsCopying(false)
        if (id === null) return
        keepRow(view.id, id)
        openRow(id)
    }

    const handleRemove = (gone: readonly MemoPage[]) => {
        removeRows(gone)
        setChosenIds(NO_ROWS)
        if (gone.some(({ id }) => id === rowId)) openHref(createDatabaseHref(database.id, view?.id ?? null), 'replaceState')
    }

    const listPartActions = (row: MemoPage): readonly MemoAction[] => {
        const parentProperty = source === undefined ? null : findParentProperty(source)
        if (parentProperty === null) return []
        const hasParent = readParentId(row, parentProperty) !== null
        return [
            {
                key: 'add-part',
                label: t('database.partAdd'),
                icon: <CornerDownRight />,
                onSelect: () => {
                    const id = addRow({ [parentProperty.id]: { relation: [row.id] } })
                    unfold(row.id)
                    openRow(id)
                },
            },
            ...(hasParent
                ? [
                      {
                          key: 'leave-parent',
                          label: t('database.partLeave'),
                          icon: <CornerLeftUp />,
                          onSelect: () => changeCell(row, parentProperty, null),
                      },
                  ]
                : []),
        ]
    }

    const listRowActions = (row: MemoPage): readonly MemoAction[] => [
        { key: 'open', label: t('database.openRow'), icon: <PanelRight />, onSelect: () => openRow(row.id) },
        ...(isTrashed
            ? []
            : [
                  ...listPartActions(row),
                  {
                      key: 'remove',
                      label: t('remove'),
                      icon: <Trash2 />,
                      isDestructive: true,
                      onSelect: () => handleRemove(chosenIds.has(row.id) ? chosenRows : [row]),
                  },
              ]),
    ]

    const listCsvActions = (): readonly MemoAction[] =>
        stored === undefined || view === undefined
            ? []
            : [
                  {
                      key: 'export-csv',
                      label: t('database.csvExport'),
                      icon: <FileDown />,
                      onSelect: () => void downloadCsv(stored.id, view.id, getName(database)),
                  },
                  {
                      key: 'import-csv',
                      label: t('database.csvImport'),
                      icon: <FileUp />,
                      onSelect: () => onDialogOpen({ type: 'import-csv', source: stored }),
                  },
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
            <ViewContent
                key={`${view.id} ${view.type}`}
                source={source}
                view={view}
                shown={shown}
                isFiltered={shown.rows.length < rows.length}
                grouping={grouping}
                context={context}
                isLocked={isLocked}
                isReadOnly={isTrashed}
                openedRowId={rowId}
                chosenRowIds={new Set(chosenRows.map(({ id }) => id))}
                getRowHref={getRowHref}
                listRowActions={listRowActions}
                onRowCreate={addRow}
                onRowOpen={openRow}
                onRowsChoose={setChosenIds}
                onFilter={setFilterOpened}
                onDialogOpen={onDialogOpen}
            />
        )
    }

    const renderStatus = () => {
        if (chosenRows.length > 0)
            return <span className='text-2xs leading-normal tabular-nums'>{t('database.chosenRows', { count: chosenRows.length })}</span>
        if (connection !== 'online') return <ConnectionStatus />
        if (source === undefined) return null
        return (
            <span className='text-2xs leading-normal text-muted-foreground tabular-nums'>
                {shown.rows.length < rows.length
                    ? t('database.rowCountShown', { count: shown.rows.length, total: rows.length })
                    : t('database.rowCount', { count: rows.length })}
            </span>
        )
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
            <NewRowButton
                templates={templates}
                defaultTemplate={templates.find(({ id }) => id === source.settings.defaultTemplateId)}
                isBusy={isCopying}
                onCreate={(template) => void addRowOf(template)}
                onManage={() => view !== undefined && onDialogOpen({ type: 'templates', source, viewId: view.id })}
            />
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
                                items={[
                                    ...listDatabaseActions(database).slice(1, -2),
                                    ...listCsvActions(),
                                    ...listDatabaseActions(database).slice(-2),
                                ]}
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
                <>
                    <div className='flex h-9 shrink-0 items-stretch border-y border-border bg-muted/35'>
                        <ViewTabs views={views} selected={view} isLocked={isLocked} onDialogOpen={onDialogOpen} />
                        <FilterMenu view={view} context={context} opened={filterOpened} onOpenedChange={setFilterOpened} />
                        <SortMenu view={view} properties={context.properties} />
                        {isLocked ? null : (
                            <>
                                <ViewSettingsMenu
                                    source={source}
                                    view={view}
                                    properties={context.properties}
                                    grouping={grouping}
                                    dates={findDateSource(source, view)}
                                    onDialogOpen={onDialogOpen}
                                />
                                <PropertiesMenu source={source} view={view} onDialogOpen={onDialogOpen} />
                            </>
                        )}
                    </div>
                    <ViewChoiceBar view={view} properties={context.properties} isLocked={isLocked} />
                </>
            )}
            {renderContent()}
            <BottomBar status={renderStatus()} actions={renderActions()} className='max-md:sticky max-md:bottom-0 max-md:z-20' />
        </section>
    )
}
