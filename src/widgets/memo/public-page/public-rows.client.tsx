'use client'

import { useQuery } from '@tanstack/react-query'
import { ArrowUpRight } from 'lucide-react'
import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import { findGrouping, listViewRows } from '@entities/memo/database/view-rows'
import { listRows } from '@entities/memo/database/database-parts'
import type { MemoSource, MemoView } from '@entities/memo/database/database.schema'
import type { MemoPage } from '@entities/memo/page/page.schema'
import type { PublicSource, PublicView } from '@entities/memo/publication/public-database.schema'
import { publicRowsQueryOptions } from '@entities/memo/publication/public-rows.query'
import { createVisitorPages, listVisitorPeople, toVisitorSource, toVisitorView } from '@entities/memo/publication/visitor-state'
import { useRowContext } from '@features/memo/database-view/use-row-context'
import { useMemoState } from '@features/memo/memo-store/use-memo-store'
import type { MemoAction } from '@features/memo/memo-action/memo-action.type'
import { VisitorStoreProvider } from '@features/memo/visitor/visitor-store-provider'
import { createPublicHref } from '@shared/memo/lib/public-address'
import { ListSkeleton } from '@shared/ui/list-skeleton'
import { LoadError } from '@shared/ui/load-error'
import { ViewContent } from '@widgets/memo/database-pane/view-content.client'

type PublicRowsProps = { slug: string; view: PublicView; source: PublicSource }

const NOTHING_CHOSEN: ReadonlySet<string> = new Set()
const NO_VIEWS: ReadonlyMap<string, MemoView> = new Map()

/** Inside of another site only the page that it shows can be there, so everything else gets a tab of its own. */
const openPage = (href: string) => {
    if (window.self === window.top) window.location.assign(href)
    else window.open(href, '_blank', 'noopener')
}

/** Visitors have none of these, and nothing on the screen calls them. */
const doNothing = () => undefined
const createNothing = () => ''

const RowsOfView: FC<{ slug: string; view: MemoView; source: MemoSource }> = ({ slug, view, source }) => {
    const t = useTranslations('memo')
    const { pages } = useMemoState()
    const context = useRowContext(source)

    const rows = listRows(pages, source.id)
    const getRowHref = (rowId: string) => createPublicHref(slug, rowId)
    const listRowActions = (row: MemoPage): readonly MemoAction[] => [
        { key: 'open', label: t('publishOpen'), icon: <ArrowUpRight />, onSelect: () => openPage(getRowHref(row.id)) },
    ]

    return (
        <ViewContent
            source={source}
            view={view}
            shown={listViewRows(rows, source, view, context)}
            isFiltered={false}
            grouping={findGrouping(source, view)}
            context={context}
            isLocked
            isReadOnly
            openedRowId={null}
            chosenRowIds={NOTHING_CHOSEN}
            getRowHref={getRowHref}
            listRowActions={listRowActions}
            hasDefaultTemplate={false}
            onRowCreate={createNothing}
            onRowStart={doNothing}
            onRowOpen={(rowId) => openPage(getRowHref(rowId))}
            onRowsChoose={doNothing}
            onFilter={doNothing}
            onDialogOpen={doNothing}
            className='min-h-0'
        />
    )
}

/** The rows of a published view, drawn as the app draws them. */
export const PublicRows: FC<PublicRowsProps> = ({ slug, view, source }) => {
    const t = useTranslations('memo')
    const { data, isError, refetch } = useQuery(publicRowsQueryOptions(slug, view.id))

    if (isError)
        return (
            <LoadError
                title={t('publicRowsFailed')}
                description={t('publicRowsFailedDescription')}
                retryLabel={t('retry')}
                onRetry={() => void refetch()}
            />
        )
    if (data === undefined) return <ListSkeleton label={t('database.table')} />

    const known = toVisitorSource(source)
    return (
        <VisitorStoreProvider
            slug={slug}
            state={{ pages: createVisitorPages(data.rows, source.id), sources: new Map([[source.id, known]]), views: NO_VIEWS }}
            people={listVisitorPeople(data.rows)}>
            <RowsOfView slug={slug} view={toVisitorView(view)} source={known} />
            {data.isCut ? (
                <p className='shrink-0 border-t border-border px-4 py-2 text-xs leading-normal text-muted-foreground'>
                    {t('publicRowsCut', { count: data.rows.length })}
                </p>
            ) : null}
        </VisitorStoreProvider>
    )
}
