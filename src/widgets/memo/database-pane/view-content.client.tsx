'use client'

import { CalendarX2, Columns3, ListFilter } from 'lucide-react'
import dynamic from 'next/dynamic'
import { useTranslations } from 'next-intl'
import { type FC, Fragment, type ReactNode, useState } from 'react'
import { cn } from '@sharpening/core/lib/cn'
import { VirtualScroll } from '@sharpening/core/components/virtual-scroll'
import { listVisibleProperties } from '@entities/memo/database/database-parts'
import type { MemoGroupKey, MemoProperty, MemoSource, MemoView, SortDirection } from '@entities/memo/database/database.schema'
import type { RowContext } from '@entities/memo/database/row-filter'
import { canGroup, createGroupValue } from '@entities/memo/database/row-group'
import { createBlockerReader } from '@entities/memo/database/row-dependencies'
import { canMoveBars, findDateSource } from '@entities/memo/database/row-bars'
import type { RowGroup } from '@entities/memo/database/row-group'
import { isWritten } from '@entities/memo/database/row-value'
import { createRowLines, findParentProperty } from '@entities/memo/database/row-tree'
import type { MemoValueChanges } from '@entities/memo/database/value.schema'
import { createColorFinder, getSorts, type ViewGrouping, type ViewRows } from '@entities/memo/database/view-rows'
import type { MemoPage } from '@entities/memo/page/page.schema'
import { useFoldedRows } from '@features/memo/database-view/use-folded-rows'
import { useGroupName } from '@features/memo/database-view/use-group-name'
import { useViewChoice } from '@features/memo/database-view/use-view-choice'
import { useStructureCommands } from '@features/memo/database/use-structure-commands'
import type { MemoAction } from '@features/memo/memo-action/memo-action.type'
import { EmptyState } from '@shared/ui/empty-state'
import { DatabaseBoard } from '@widgets/memo/database-pane/database-board.client'
import { DatabaseCalendar } from '@widgets/memo/database-pane/database-calendar.client'
import { DatabaseTimeline } from '@widgets/memo/database-pane/database-timeline.client'
import { DatabaseGallery } from '@widgets/memo/database-pane/database-gallery'
import { DatabaseList } from '@widgets/memo/database-pane/database-list'
import { DatabaseTable } from '@widgets/memo/database-pane/database-table.client'
import { GroupHead } from '@widgets/memo/database-pane/group-head'
import { MoreRowsButton } from '@widgets/memo/database-pane/more-rows-button'
import type { MemoDialog } from '@widgets/memo/memo-dialogs/memo-dialog.type'

type ViewContentProps = {
    source: MemoSource
    view: MemoView
    shown: ViewRows
    /** Whether there are rows that the conditions leave out. */
    isFiltered: boolean
    grouping: ViewGrouping | null
    context: RowContext
    isLocked: boolean
    isReadOnly: boolean
    openedRowId: string | null
    chosenRowIds: ReadonlySet<string>
    getRowHref: (rowId: string) => string
    listRowActions: (row: MemoPage) => readonly MemoAction[]
    /** Whether new rows begin with more than their properties. */
    hasDefaultTemplate: boolean
    /** Adds a row that shows up in the view, and returns its id. */
    onRowCreate: (values?: MemoValueChanges, title?: string) => string
    /** Opens a new row that begins as the source says. */
    onRowStart: (values?: MemoValueChanges) => void
    onRowOpen: (rowId: string) => void
    onRowsChoose: (rowIds: ReadonlySet<string>) => void
    onFilter: (propertyId: string) => void
    onDialogOpen: (dialog: MemoDialog) => void
    className?: string
}

/** Most views are none of these, so the code that draws them only comes when it is wanted. */
const DatabaseChart = dynamic(() => import('@widgets/memo/database-pane/database-chart.client').then((module) => module.DatabaseChart))

const DatabaseMap = dynamic(() => import('@widgets/memo/database-pane/database-map.client').then((module) => module.DatabaseMap))
const DatabaseFeed = dynamic(() => import('@widgets/memo/database-pane/database-feed.client').then((module) => module.DatabaseFeed))

const ROWS_STEP = 100
/** The rows of a feed are long. */
const FEED_STEP = 20
const EVERYTHING = 'everything'

/** The rows of a view in the way that it wants them: as a table, a board, a list or cards. */
export const ViewContent: FC<ViewContentProps> = ({
    source,
    view,
    shown,
    isFiltered,
    grouping,
    context,
    isLocked,
    isReadOnly,
    openedRowId,
    chosenRowIds,
    getRowHref,
    listRowActions,
    hasDefaultTemplate,
    onRowCreate,
    onRowStart,
    onRowOpen,
    onRowsChoose,
    onFilter,
    onDialogOpen,
    className,
}) => {
    const [folded, setFolded] = useState<readonly MemoGroupKey[]>([])
    const [limits, setLimits] = useState<ReadonlyMap<MemoGroupKey, number>>(new Map())

    const t = useTranslations('memo')
    const getGroupName = useGroupName()
    const { changeSorts } = useViewChoice()
    const { changeViewConfig } = useStructureCommands()
    const { foldedIds, toggle } = useFoldedRows()

    const label = t(`database.viewType.${view.type}`)
    const isTable = view.type === 'table'
    const dates = findDateSource(source, view)
    const parentProperty = findParentProperty(source)
    const properties = listVisibleProperties(source, view).flatMap(({ property }) => (property.type === 'title' ? [] : [property]))
    const findColor = createColorFinder(view, context)

    /** `undefined` when no row can be put into the group. */
    const createValues = (key: MemoGroupKey): MemoValueChanges | undefined => {
        if (grouping === null || !isWritten(grouping.property)) return undefined
        const value = createGroupValue(grouping.property, grouping.grouping, key)
        return value === undefined ? undefined : { [grouping.property.id]: value }
    }

    const sort = (propertyId: string, direction: SortDirection) =>
        changeSorts(view, [
            { propertyId, direction },
            ...getSorts(view).filter((other) => !('propertyId' in other) || other.propertyId !== propertyId),
        ])

    const getGroupAction = (property: MemoProperty) =>
        canGroup(property) ? () => changeViewConfig(view, { group: { propertyId: property.id, by: 'value', direction: 'asc' } }) : undefined

    const renderCards = (rows: readonly MemoPage[], name: string, key: MemoGroupKey) => {
        const isFeed = view.type === 'feed'
        const isGallery = view.type === 'gallery'
        const step = isFeed ? FEED_STEP : ROWS_STEP
        const limit = limits.get(key) ?? step
        const lines = createRowLines(rows, isGallery || isFeed ? null : parentProperty, foldedIds)
        const parts = { label: name, properties, openedRowId, getRowHref, listRowActions, findColor }
        return (
            <>
                {isGallery ? <DatabaseGallery {...parts} rows={rows.slice(0, limit)} card={view.config.card} /> : null}
                {isFeed ? <DatabaseFeed {...parts} rows={rows.slice(0, limit)} /> : null}
                {isGallery || isFeed ? null : (
                    <DatabaseList {...parts} lines={lines.slice(0, limit)} isTree={parentProperty !== null} onRowToggle={toggle} />
                )}
                <MoreRowsButton count={lines.length - limit} onPress={() => setLimits(new Map([...limits, [key, limit + step]]))} />
            </>
        )
    }

    const renderRows = (rows: readonly MemoPage[], name: string, key: MemoGroupKey, values: MemoValueChanges = {}): ReactNode => {
        if (!isTable) return renderCards(rows, name, key)
        return (
            <DatabaseTable
                label={name}
                source={source}
                view={view}
                lines={createRowLines(rows, parentProperty, foldedIds)}
                countedRows={rows}
                isTree={parentProperty !== null}
                isLocked={isLocked}
                isReadOnly={isReadOnly}
                openedRowId={openedRowId}
                chosenRowIds={chosenRowIds}
                getRowHref={getRowHref}
                listRowActions={listRowActions}
                findColor={findColor}
                onRowCreate={(own, title) => onRowCreate({ ...values, ...own }, title)}
                onRowStart={hasDefaultTemplate ? () => onRowStart(values) : null}
                onRowOpen={onRowOpen}
                onRowsChoose={onRowsChoose}
                onRowToggle={toggle}
                onSort={sort}
                onFilter={onFilter}
                getGroupAction={getGroupAction}
                onDialogOpen={onDialogOpen}
            />
        )
    }

    const renderGroupHead = ({ key, rows }: RowGroup) => {
        const isOpen = !folded.includes(key)
        const values = createValues(key)
        const head =
            grouping === null ? null : (
                <GroupHead
                    groupKey={key}
                    view={grouping}
                    count={rows.length}
                    isOpen={isOpen}
                    onToggle={() => setFolded(isOpen ? [...folded, key] : folded.filter((other) => other !== key))}
                    onCreate={isReadOnly || values === undefined ? null : () => onRowStart(values)}
                />
            )
        return { head, isOpen }
    }

    const renderDates = () => {
        if (dates === null)
            return <EmptyState title={t('database.noDateTitle')} description={t('database.noDateDescription')} icon={<CalendarX2 />} />
        const parts = {
            label,
            rows: shown.rows,
            dates,
            properties: properties.filter(({ id }) => id !== dates.start.id && id !== dates.end?.id),
            isReadOnly,
            openedRowId,
            getRowHref,
            listRowActions,
            findColor,
        }
        if (view.type === 'timeline')
            return (
                <DatabaseTimeline
                    {...parts}
                    readBlockers={createBlockerReader(source)}
                    groups={shown.groups}
                    renderGroupHead={renderGroupHead}
                    scale={view.config.scale}
                    hasTitles={view.config.hasTable !== false}
                />
            )
        const create = (day: string) => onRowStart({ [dates.start.id]: { date: { from: day, to: null, timeZone: null } } })
        return <DatabaseCalendar {...parts} onRowCreate={!isReadOnly && canMoveBars(dates) ? create : null} />
    }

    const renderContent = () => {
        if (view.type === 'board') {
            if (grouping === null || shown.groups === null)
                return <EmptyState title={t('database.boardEmptyTitle')} description={t('database.boardEmptyDescription')} icon={<Columns3 />} />
            return (
                <DatabaseBoard
                    source={source}
                    view={view}
                    grouping={grouping}
                    groups={shown.groups}
                    properties={properties}
                    isSorted={getSorts(view).length > 0}
                    isLocked={isLocked}
                    isReadOnly={isReadOnly}
                    openedRowId={openedRowId}
                    getRowHref={getRowHref}
                    listRowActions={listRowActions}
                    findColor={findColor}
                    onRowCreate={(key) => onRowStart(createValues(key))}
                />
            )
        }
        if (view.type === 'calendar' || view.type === 'timeline') return renderDates()
        if (isFiltered && shown.rows.length === 0)
            return <EmptyState title={t('database.nothingFitsTitle')} description={t('database.nothingFitsDescription')} icon={<ListFilter />} />
        if (view.type === 'chart') return <DatabaseChart source={source} view={view} shown={shown} grouping={grouping} getRowHref={getRowHref} />
        if (view.type === 'map')
            return (
                <DatabaseMap source={source} view={view} rows={shown.rows} openedRowId={openedRowId} getRowHref={getRowHref} findColor={findColor} />
            )
        if (grouping === null || shown.groups === null) return renderRows(shown.rows, label, EVERYTHING)
        return shown.groups.map((group) => {
            const { head, isOpen } = renderGroupHead(group)
            const { key, rows } = group
            return (
                <Fragment key={JSON.stringify(key)}>
                    {head}
                    {isOpen ? renderRows(rows, `${label}, ${getGroupName(key, grouping)}`, key, createValues(key)) : null}
                </Fragment>
            )
        })
    }

    return (
        <VirtualScroll
            orientation='both'
            enableDragSwipe={false}
            enableWheelHorizontal={false}
            className={cn('isolate flex min-w-0 flex-1 flex-col md:min-h-0', className)}
            viewportClassName={cn('relative flex flex-1 flex-col focus-visible:-outline-offset-1 md:min-h-0', className)}>
            {renderContent()}
        </VirtualScroll>
    )
}
