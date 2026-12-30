'use client'

import { ArchiveRestore, Ellipsis, FileDown, FileUp, Star } from 'lucide-react'
import dynamic from 'next/dynamic'
import { useTranslations } from 'next-intl'
import { type FC, useState } from 'react'
import { cn } from '@sharpening/core/lib/cn'
import { canEdit, hasRole } from '@entities/memo/access/page-rights'
import { listRows, listViews } from '@entities/memo/database/database-parts'
import { createScopeFilter, createScopeValues, findSprintParts, readSprintRun, type SprintScope } from '@entities/memo/database/sprints'
import { listWayUp } from '@entities/memo/page/page-tree'
import type { MemoPage } from '@entities/memo/page/page.schema'
import { ShareNotice } from '@features/memo/access/share-notice'
import { useCsv } from '@features/memo/database/use-csv'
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
import { PageBar } from '@shared/ui/page-bar'
import { PageBarBack } from '@shared/ui/page-bar-back'
import { PageBarTrail } from '@shared/ui/page-bar-trail'
import { SprintBar } from '@widgets/memo/database-pane/sprint-bar'
import { useShownView } from '@widgets/memo/database-pane/use-shown-view'
import { ViewBody } from '@widgets/memo/database-pane/view-body'
import { ViewFoot } from '@widgets/memo/database-pane/view-foot'
import { ViewToolbar } from '@widgets/memo/database-pane/view-toolbar'
import type { MemoDialog } from '@widgets/memo/memo-dialogs/memo-dialog.type'
import { usePageActions } from '@widgets/memo/memo-dialogs/use-page-actions'

type DatabasePaneProps = {
    database: MemoPage
    viewId: string | null
    /** The row that is open beside it. */
    rowId: string | null
    onDialogOpen: (dialog: MemoDialog) => void
}

/** Few databases have one, so its code only comes when it is wanted. */
const DashboardPane = dynamic(() => import('@widgets/memo/database-pane/dashboard-pane.client').then((module) => module.DashboardPane))

/** A database with its views. A row opens beside it. */
export const DatabasePane: FC<DatabasePaneProps> = ({ database, viewId, rowId, onDialogOpen }) => {
    const [scope, setScope] = useState<SprintScope>('all')

    const t = useTranslations('memo')
    const { pages, sources, views: allViews } = useMemoState()
    const { rename, toggleFavorite, restore, toggleReadOnly } = useMemoCommands()
    const { downloadCsv } = useCsv()
    const { listDatabaseActions, listTrashActions } = usePageActions(onDialogOpen)
    const getName = usePageName()

    const isTrashed = database.trashedAt !== null
    const isLocked = isTrashed || database.isReadOnly || !canEdit(database)
    const isReadOnly = isTrashed || !hasRole(database, 'content_editor')
    const isFavorite = database.favoritePosition !== null

    const views = listViews(allViews, sources, database.id)
    const view = views.find(({ id }) => id === viewId) ?? views[0]
    const leaveRow = () => openHref(createDatabaseHref(database.id, view?.id ?? null), 'replaceState')
    const tasks = view?.sourceId ? sources.get(view.sourceId) : undefined
    const sprints = tasks === undefined ? null : findSprintParts(tasks, sources)
    const run = sprints === null ? null : readSprintRun(pages, sprints)
    const isScopeThere = scope === 'backlog' || (scope !== 'all' && run !== null && run[scope] !== null)
    const shownScope = isScopeThere ? scope : 'all'
    const state = useShownView({
        view,
        isLocked,
        isReadOnly,
        rowId,
        getRowHref: (id) => createDatabaseHref(database.id, view?.id ?? null, id),
        also: sprints === null || run === null ? null : createScopeFilter(shownScope, run, sprints.relation),
        starts: sprints === null || run === null ? undefined : createScopeValues(shownScope, run, sprints.relation),
        onRowLeave: leaveRow,
    })
    const { stored } = state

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
                  ...(canEdit(database)
                      ? [
                            {
                                key: 'import-csv',
                                label: t('database.csvImport'),
                                icon: <FileUp />,
                                onSelect: () => onDialogOpen({ type: 'import-csv', source: stored }),
                            },
                        ]
                      : []),
              ]

    const crumbs = isTrashed
        ? [{ label: t('trash'), href: createListHref({ type: 'trash' }) }]
        : listWayUp(pages, database.parentId)
              .toReversed()
              .map((folder) => ({ label: getName(folder), href: createListHref({ type: 'folder', folderId: folder.id }) }))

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
                            {database.isReadOnly && canEdit(database) ? (
                                <BarButton label={t('database.unlock')} onClick={() => toggleReadOnly(database)} />
                            ) : null}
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
                                items={listDatabaseActions(database, listCsvActions()).slice(1)}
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
                {isTrashed ? null : <ShareNotice page={database} onOpen={() => onDialogOpen({ type: 'share', page: database, tab: 'people' })} />}
                {isTrashed ? <p className='text-2xs leading-normal text-muted-foreground'>{t('trashNotice')}</p> : null}
                {database.isReadOnly && !isTrashed ? (
                    <p className='text-2xs leading-normal text-muted-foreground'>{t('database.lockedNotice')}</p>
                ) : null}
            </header>
            {view?.type === 'dashboard' ? (
                <DashboardPane
                    key={view.id}
                    dashboard={view}
                    views={views}
                    isLocked={isLocked}
                    isReadOnly={isReadOnly}
                    rowId={rowId}
                    onRowLeave={leaveRow}
                    onDialogOpen={onDialogOpen}
                />
            ) : (
                <>
                    <ViewToolbar state={state} views={views} onDialogOpen={onDialogOpen} />
                    {sprints === null || run === null || tasks === undefined || view?.type === 'form' ? null : (
                        <SprintBar
                            source={tasks}
                            parts={sprints}
                            run={run}
                            rows={listRows(pages, tasks.id)}
                            scope={shownScope}
                            isReadOnly={isReadOnly}
                            onScopeChange={setScope}
                            onDialogOpen={onDialogOpen}
                        />
                    )}
                    <ViewBody state={state} onDialogOpen={onDialogOpen} />
                    <ViewFoot state={state} onDialogOpen={onDialogOpen} className='max-md:sticky max-md:bottom-0 max-md:z-20' />
                </>
            )}
        </section>
    )
}
