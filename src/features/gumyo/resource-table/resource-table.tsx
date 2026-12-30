'use client'

import { PanelRight } from 'lucide-react'
import Link from 'next/link'
import { type ReactNode, useRef } from 'react'
import { Button } from '@sharpening/core/components/button'
import { Checkbox } from '@sharpening/core/components/checkbox'
import { TableBody, TableCell, TableHead, TableHeader, TableRow } from '@sharpening/core/components/table'
import { cn } from '@sharpening/core/lib/cn'
import { ResourceTableSkeleton } from '@features/gumyo/resource-table/resource-table-skeleton'
import type { ResourceTableColumn, ResourceTableSort } from '@features/gumyo/resource-table/resource-table.type'
import { SortHead } from '@features/gumyo/resource-table/sort-head'
import type { RowSelection } from '@features/gumyo/resource-table/use-row-selection'
import { LOAD_ERROR_LABELS } from '@shared/gumyo/constants/label'
import { createResetHref, hasListConditions, type ListAddress, SORT_ORDERS } from '@shared/gumyo/lib/list-query'
import { useIsMobile } from '@shared/hooks/use-media-query'
import { EmptyState, type EmptyStateProps } from '@shared/ui/empty-state'
import { LoadError } from '@shared/ui/load-error'
import { RefreshRegion } from '@shared/ui/refresh-region'
import { RowTable } from '@shared/ui/row-table'

export type ResourceTableProps<Row> = ListAddress & {
    /** Name of the list, such as `사용자 목록`. */
    label: string
    columns: readonly ResourceTableColumn<Row>[]
    /** `undefined` until the first result has arrived. */
    rows: readonly Row[] | undefined
    getRowId: (row: Row) => string
    /** Names a row for the checkbox and the quick view button. */
    getRowName: (row: Row) => string
    /** Order that the hub uses when the address names none. */
    defaultSort?: ResourceTableSort
    empty: Pick<EmptyStateProps, 'title' | 'description' | 'icon' | 'action'>
    hasFailed?: boolean
    isRefreshing?: boolean
    onRetry: () => void | Promise<unknown>
    selection?: RowSelection
    onQuickView?: (row: Row) => void
    skeletonRowCount?: number
}

type TableColumn<Row> = {
    key: string
    align?: 'start' | 'end'
    className?: string
    isPriority: boolean
    head: ReactNode
    renderCell: (row: Row) => ReactNode
}

const DEFAULT_SKELETON_ROW_COUNT = 15
const ICON_CELL_CLASS_NAME = 'w-10 px-0!'
const CHECKBOX_CELL_CLASS_NAME = 'relative w-10 pe-2.5!'
const CHECKBOX_CLASS_NAME = 'after:absolute after:inset-0'

const readSort = (query: ListAddress['query'], defaultSort: ResourceTableSort | undefined): ResourceTableSort | undefined => {
    if (typeof query.sort !== 'string') return defaultSort
    return { key: query.sort, order: SORT_ORDERS.find((order) => order === query.order) ?? 'desc' }
}

/**
 * Table of a list that the hub pages and sorts. It shows its own loading, failed, empty and no match states.
 * Earlier rows stay when a later request fails, so tell that failure in a toast.
 */
export const ResourceTable = <Row,>({
    pathname,
    query,
    label,
    columns,
    rows,
    getRowId,
    getRowName,
    defaultSort,
    empty,
    hasFailed = false,
    isRefreshing = false,
    onRetry,
    selection,
    onQuickView,
    skeletonRowCount = DEFAULT_SKELETON_ROW_COUNT,
}: ResourceTableProps<Row>) => {
    const listRef = useRef<HTMLDivElement>(null)

    const isMobile = useIsMobile()
    const sort = readSort(query, defaultSort)
    const isLoading = rows === undefined

    const selectionColumn: TableColumn<Row> | null = selection
        ? {
              key: 'selection',
              className: CHECKBOX_CELL_CLASS_NAME,
              isPriority: true,
              head: (
                  <TableHead key='selection' className={CHECKBOX_CELL_CLASS_NAME}>
                      <Checkbox
                          aria-label='이 페이지의 모든 항목 고르기'
                          checked={selection.selectedIds.length > 0 && !selection.isAllSelected ? 'indeterminate' : selection.isAllSelected}
                          disabled={isLoading}
                          onCheckedChange={(checked) => selection.toggleAll(checked === true)}
                          className={CHECKBOX_CLASS_NAME}
                      />
                  </TableHead>
              ),
              renderCell: (row) => (
                  <Checkbox
                      aria-label={`${getRowName(row)} 고르기`}
                      checked={selection.selectedIds.includes(getRowId(row))}
                      onCheckedChange={(checked) => selection.toggle(getRowId(row), checked === true)}
                      className={CHECKBOX_CLASS_NAME}
                  />
              ),
          }
        : null

    const quickViewColumn: TableColumn<Row> | null = onQuickView
        ? {
              key: 'quick-view',
              className: ICON_CELL_CLASS_NAME,
              isPriority: true,
              head: (
                  <TableHead key='quick-view' className={ICON_CELL_CLASS_NAME}>
                      <span className='sr-only'>빠른 보기</span>
                  </TableHead>
              ),
              renderCell: (row) => (
                  <Button
                      variant='ghost'
                      size='bar-icon'
                      aria-label={`${getRowName(row)} 빠른 보기`}
                      onClick={() => onQuickView(row)}
                      className='w-10 text-muted-foreground hover:text-foreground'>
                      <PanelRight aria-hidden='true' />
                  </Button>
              ),
          }
        : null

    const dataColumns = columns.map(
        ({ key, label: columnLabel, sortKey, firstOrder, align, className, isPriority = false, render }): TableColumn<Row> => {
            const isEndAligned = align === 'end'
            const cellClassName = cn(isEndAligned && 'text-end', className)

            return {
                key,
                align,
                className: cellClassName,
                isPriority,
                head: sortKey ? (
                    <SortHead
                        key={key}
                        pathname={pathname}
                        query={query}
                        label={columnLabel}
                        sortKey={sortKey}
                        sort={sort}
                        firstOrder={firstOrder}
                        isEndAligned={isEndAligned}
                        className={cellClassName}
                    />
                ) : (
                    <TableHead key={key} className={cellClassName}>
                        {columnLabel}
                    </TableHead>
                ),
                renderCell: render,
            }
        },
    )

    const tableColumns = [selectionColumn, ...dataColumns, quickViewColumn].filter((column) => column !== null)
    const hasPriority = dataColumns.some(({ isPriority }) => isPriority)
    const shownColumns = isMobile && hasPriority ? tableColumns.toSorted((a, b) => Number(b.isPriority) - Number(a.isPriority)) : tableColumns

    const renderResult = () => {
        if (rows === undefined && hasFailed)
            return <LoadError {...LOAD_ERROR_LABELS} title='목록을 불러오지 못했습니다' variant='page' nextFocusRef={listRef} onRetry={onRetry} />

        if (rows?.length === 0)
            return hasListConditions(query) ? (
                <EmptyState
                    icon={empty.icon}
                    title='조건에 맞는 항목이 없습니다'
                    action={
                        <Button asChild variant='outline' size='sm'>
                            <Link href={createResetHref({ pathname, query })} scroll={false} prefetch={false}>
                                조건 초기화
                            </Link>
                        </Button>
                    }
                />
            ) : (
                <EmptyState {...empty} />
            )

        return (
            <div className='border-b border-border bg-card'>
                <RowTable aria-label={isLoading ? `${label} 불러오는 중` : label} aria-busy={isLoading || undefined}>
                    <TableHeader>
                        <TableRow>{shownColumns.map(({ head }) => head)}</TableRow>
                    </TableHeader>
                    <TableBody>
                        {rows === undefined ? (
                            <ResourceTableSkeleton columns={shownColumns} rowCount={skeletonRowCount} />
                        ) : (
                            rows.map((row) => {
                                const isSelected = selection?.selectedIds.includes(getRowId(row)) ?? false

                                return (
                                    <TableRow
                                        key={getRowId(row)}
                                        data-state={isSelected ? 'selected' : undefined}
                                        className='data-[state=selected]:bg-muted/60'>
                                        {shownColumns.map(({ key, className, renderCell }) => (
                                            <TableCell key={key} className={className}>
                                                {renderCell(row)}
                                            </TableCell>
                                        ))}
                                    </TableRow>
                                )
                            })
                        )}
                    </TableBody>
                </RowTable>
            </div>
        )
    }

    return (
        <div
            ref={listRef}
            data-slot='resource-table'
            role='group'
            tabIndex={-1}
            aria-label={`${label} 영역`}
            className='flex min-w-0 shrink-0 grow flex-col focus-visible:-outline-offset-1'>
            <RefreshRegion isRefreshing={isRefreshing && !isLoading} className='flex grow flex-col'>
                {renderResult()}
            </RefreshRegion>
        </div>
    )
}
