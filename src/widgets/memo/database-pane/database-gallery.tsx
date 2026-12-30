'use client'

import type { FC } from 'react'
import { cn } from '@sharpening/core/lib/cn'
import type { MemoCard, MemoProperty, OptionColor } from '@entities/memo/database/database.schema'
import type { MemoPage } from '@entities/memo/page/page.schema'
import { ActionContextMenu } from '@features/memo/memo-action/action-context-menu'
import type { MemoAction } from '@features/memo/memo-action/memo-action.type'
import { DragRow } from '@widgets/memo/database-pane/drag-row'
import { RowCard } from '@widgets/memo/database-pane/row-card'

type DatabaseGalleryProps = {
    label: string
    rows: readonly MemoPage[]
    properties: readonly MemoProperty[]
    card: MemoCard | undefined
    openedRowId: string | null
    isReadOnly: boolean
    /** Nobody changes the order of the rows. */
    isFixed: boolean
    getRowHref: (rowId: string) => string
    listRowActions: (row: MemoPage) => readonly MemoAction[]
    findColor: (row: MemoPage) => OptionColor | null
}

const GRID_CLASS = {
    small: 'grid-cols-[repeat(auto-fill,minmax(min(9rem,100%),1fr))]',
    medium: 'grid-cols-[repeat(auto-fill,minmax(min(13rem,100%),1fr))]',
    large: 'grid-cols-[repeat(auto-fill,minmax(min(19rem,100%),1fr))]',
} as const satisfies Record<MemoCard['size'], string>

/** The rows of a view as cards side by side. */
export const DatabaseGallery: FC<DatabaseGalleryProps> = ({
    label,
    rows,
    properties,
    card,
    openedRowId,
    isReadOnly,
    isFixed,
    getRowHref,
    listRowActions,
    findColor,
}) => (
    <ul aria-label={label} className={cn('grid shrink-0 gap-3 p-4 md:p-5', GRID_CLASS[card?.size ?? 'medium'])}>
        {rows.map((page, index) => (
            <ActionContextMenu key={page.id} actions={listRowActions(page)}>
                <DragRow rowId={page.id} index={index} isFixed={isFixed} isSideways className='flex min-w-0'>
                    <RowCard
                        page={page}
                        href={getRowHref(page.id)}
                        properties={properties}
                        card={card}
                        color={findColor(page)}
                        isOpened={page.id === openedRowId}
                        isReadOnly={isReadOnly}
                    />
                </DragRow>
            </ActionContextMenu>
        ))}
    </ul>
)
