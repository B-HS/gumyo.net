'use client'

import type { FC } from 'react'
import { cn } from '@sharpening/core/lib/cn'
import type { MemoProperty, OptionColor } from '@entities/memo/database/database.schema'
import type { RowLine } from '@entities/memo/database/row-tree'
import { readRowValue } from '@entities/memo/database/row-value'
import type { MemoPage } from '@entities/memo/page/page.schema'
import { RowButton } from '@features/memo/automation/row-button'
import { ValueView } from '@features/memo/database/value-view'
import { BranchToggle } from '@features/memo/database-view/branch-toggle'
import { ROW_COLOR_CLASS } from '@features/memo/database-view/row-color.constant'
import { ActionContextMenu } from '@features/memo/memo-action/action-context-menu'
import type { MemoAction } from '@features/memo/memo-action/memo-action.type'
import { MemoLink } from '@features/memo/memo-link/memo-link'
import { usePageName } from '@features/memo/memo-store/use-page-name'
import { DragRow } from '@widgets/memo/database-pane/drag-row'

type DatabaseListProps = {
    label: string
    lines: readonly RowLine[]
    /** Whether rows can be parts of others. */
    isTree: boolean
    /** What stands at the end of a line. Narrow screens show it below the title. */
    properties: readonly MemoProperty[]
    openedRowId: string | null
    isReadOnly: boolean
    /** Nobody changes the order of the rows. */
    isFixed: boolean
    getRowHref: (rowId: string) => string
    listRowActions: (row: MemoPage) => readonly MemoAction[]
    findColor: (row: MemoPage) => OptionColor | null
    onRowToggle: (rowId: string) => void
}

const DEPTH_STEP_PX = 20
const EDGE_PX = 12

/** The rows of a view as plain lines, which leaves the most room for titles. */
export const DatabaseList: FC<DatabaseListProps> = ({
    label,
    lines,
    isTree,
    properties,
    openedRowId,
    isReadOnly,
    isFixed,
    getRowHref,
    listRowActions,
    findColor,
    onRowToggle,
}) => {
    const getName = usePageName()

    const buttons = properties.filter(({ type }) => type === 'button')

    const renderValues = (page: MemoPage) =>
        properties.flatMap((property) => {
            const value = readRowValue(page, property)
            if (value === null) return []
            return [
                <span key={property.id} className='flex min-w-0 shrink-0 items-center gap-1.5'>
                    <span className='sr-only'>{property.name}</span>
                    <ValueView property={property} value={value} />
                </span>,
            ]
        })

    return (
        <ul aria-label={label} className='flex shrink-0 flex-col'>
            {lines.map(({ page, depth, isOpen }, index) => {
                const color = findColor(page)
                const isOpened = page.id === openedRowId
                return (
                    <ActionContextMenu key={page.id} actions={listRowActions(page)}>
                        <DragRow rowId={page.id} index={index} isFixed={isFixed} className='flex border-b border-border'>
                            {isTree ? (
                                <span style={{ paddingInlineStart: EDGE_PX + depth * DEPTH_STEP_PX }} className='flex h-10 shrink-0 items-center'>
                                    <BranchToggle isOpen={isOpen} name={getName(page)} onToggle={() => onRowToggle(page.id)} />
                                </span>
                            ) : null}
                            <MemoLink
                                href={getRowHref(page.id)}
                                draggable={false}
                                aria-current={isOpened ? 'true' : undefined}
                                className={cn(
                                    'flex min-h-10 min-w-0 flex-1 flex-col justify-center gap-x-4 gap-y-1 px-4 py-2 text-xs transition-colors outline-none hover:bg-muted/40 focus-visible:ring-1 focus-visible:ring-ring focus-visible:ring-inset md:flex-row md:items-center md:justify-between md:px-5',
                                    color !== null && ROW_COLOR_CLASS[color],
                                    isOpened && 'bg-foreground/8',
                                    isTree && 'ps-1.5 md:ps-1.5',
                                )}>
                                <span
                                    className={cn(
                                        'min-w-0 leading-normal font-medium max-md:wrap-anywhere md:flex-1 md:truncate',
                                        page.title === '' && 'text-muted-foreground',
                                    )}>
                                    {getName(page)}
                                </span>
                                <span className='flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1 text-2xs text-muted-foreground md:max-w-3/5 md:flex-nowrap md:overflow-hidden'>
                                    {renderValues(page)}
                                </span>
                            </MemoLink>
                            {buttons.length === 0 ? null : (
                                <span className='flex max-w-2/5 shrink-0 flex-wrap items-center gap-1 px-2 py-1.5 md:pe-5'>
                                    {buttons.map((property) => (
                                        <RowButton key={property.id} page={page} property={property} isDisabled={isReadOnly} />
                                    ))}
                                </span>
                            )}
                        </DragRow>
                    </ActionContextMenu>
                )
            })}
        </ul>
    )
}
