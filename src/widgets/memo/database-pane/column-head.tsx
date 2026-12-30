'use client'

import {
    ArrowDown,
    ArrowLeft,
    ArrowRight,
    ArrowUp,
    Copy,
    EyeOff,
    Group,
    ListFilter,
    Lock,
    Minus,
    Sigma,
    SlidersHorizontal,
    Trash2,
    WandSparkles,
    WrapText,
} from 'lucide-react'
import { useTranslations } from 'next-intl'
import { type FC, type KeyboardEvent, type PointerEvent, use, useRef, useState } from 'react'
import { cn } from '@sharpening/core/lib/cn'
import type { MemoProperty, SortDirection } from '@entities/memo/database/database.schema'
import { PropertyIcon } from '@features/memo/database/property-icon'
import { VisitorContext } from '@features/memo/visitor/visitor-context'
import { clamp } from '@shared/lib/math'
import { ActionMenu, type ActionMenuItem } from '@shared/ui/action-menu'

type ColumnHeadProps = {
    property: MemoProperty
    columnIndex: number
    width: number
    isFrozen: boolean
    isLocked: boolean
    canMoveBack: boolean
    canMoveOn: boolean
    /** `null` while the view does not sort by it. */
    sort: SortDirection | null
    onSort: (direction: SortDirection) => void
    onFilter: () => void
    /** `undefined` for a property that makes no groups. */
    onGroup?: () => void
    /** Only while no column has a calculation. After that the row below the table offers them. */
    onCalculate?: () => void
    /** `undefined` for a property that nobody can write into. */
    onAiFill?: () => void
    onEdit: () => void
    onMove: (step: 1 | -1) => void
    isWrapped: boolean
    /** Shows everything on several lines, or only the beginning. */
    onWrap: (isWrapped: boolean) => void
    onHide: () => void
    onDuplicate: () => void
    onRemove: () => void
    /** While the pointer drags, the width is only shown. */
    onWidthChange: (width: number) => void
    onWidthSave: (width: number) => void
}

const KEY_STEP_PX = 16
const SORT_NAMES = { asc: 'ascending', desc: 'descending' } as const satisfies Record<SortDirection, string>
export const MIN_COLUMN_WIDTH = 64
export const MAX_COLUMN_WIDTH = 800

const clampWidth = (width: number) => Math.round(clamp(width, MIN_COLUMN_WIDTH, MAX_COLUMN_WIDTH))

/** The head of a column, with a menu for the property and an edge that changes the width. */
export const ColumnHead: FC<ColumnHeadProps> = ({
    property,
    columnIndex,
    width,
    isFrozen,
    isLocked,
    canMoveBack,
    canMoveOn,
    sort,
    onSort,
    onFilter,
    onGroup,
    onCalculate,
    onAiFill,
    onEdit,
    onMove,
    isWrapped,
    onWrap,
    onHide,
    onDuplicate,
    onRemove,
    onWidthChange,
    onWidthSave,
}) => {
    const dragRef = useRef<{ x: number; width: number } | null>(null)
    const [isDragging, setIsDragging] = useState(false)
    const t = useTranslations('memo')
    const isVisitor = use(VisitorContext)

    const isTitle = property.type === 'title'
    const SortIcon = sort === 'desc' ? ArrowDown : ArrowUp

    const handlePointerDown = (event: PointerEvent<HTMLElement>) => {
        event.preventDefault()
        event.currentTarget.setPointerCapture(event.pointerId)
        dragRef.current = { x: event.clientX, width }
        setIsDragging(true)
    }

    const getDraggedWidth = ({ clientX }: PointerEvent<HTMLElement>) => {
        const drag = dragRef.current
        return drag === null ? null : clampWidth(drag.width + clientX - drag.x)
    }

    const handlePointerMove = (event: PointerEvent<HTMLElement>) => {
        const next = getDraggedWidth(event)
        if (next !== null) onWidthChange(next)
    }

    const handlePointerUp = (event: PointerEvent<HTMLElement>) => {
        const next = getDraggedWidth(event)
        dragRef.current = null
        setIsDragging(false)
        if (next !== null) onWidthSave(next)
    }

    const handleKeyDown = (event: KeyboardEvent<HTMLElement>) => {
        if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return
        event.preventDefault()
        onWidthSave(clampWidth(width + (event.key === 'ArrowRight' ? KEY_STEP_PX : -KEY_STEP_PX)))
    }

    const items: readonly ActionMenuItem[] = [
        { key: 'edit', label: t('database.propertyEdit'), icon: <SlidersHorizontal />, onSelect: onEdit },
        { key: 'asc', label: t('database.sortByAsc'), icon: <ArrowUp />, onSelect: () => onSort('asc') },
        { key: 'desc', label: t('database.sortByDesc'), icon: <ArrowDown />, onSelect: () => onSort('desc') },
        { key: 'filter', label: t('database.filterBy'), icon: <ListFilter />, onSelect: onFilter },
        ...(onGroup === undefined ? [] : [{ key: 'group', label: t('database.groupBy'), icon: <Group />, onSelect: onGroup }]),
        ...(onCalculate === undefined ? [] : [{ key: 'calculate', label: t('database.calculateAdd'), icon: <Sigma />, onSelect: onCalculate }]),
        ...(onAiFill === undefined ? [] : [{ key: 'ai', label: t('aiFill.menu'), icon: <WandSparkles />, onSelect: onAiFill }]),
        {
            key: 'wrap',
            label: t(isWrapped ? 'database.columnUnwrap' : 'database.columnWrap'),
            icon: isWrapped ? <Minus /> : <WrapText />,
            onSelect: () => onWrap(!isWrapped),
        },
        ...(canMoveBack ? [{ key: 'back', label: t('database.columnBack'), icon: <ArrowLeft />, onSelect: () => onMove(-1) }] : []),
        ...(canMoveOn ? [{ key: 'on', label: t('database.columnOn'), icon: <ArrowRight />, onSelect: () => onMove(1) }] : []),
        ...(isTitle
            ? []
            : [
                  { key: 'hide', label: t('database.columnHide'), icon: <EyeOff />, onSelect: onHide },
                  { key: 'duplicate', label: t('database.propertyDuplicate'), icon: <Copy />, onSelect: onDuplicate },
                  { key: 'remove', label: t('database.propertyRemove'), icon: <Trash2 />, isDestructive: true, onSelect: onRemove },
              ]),
    ]

    const name = (
        <>
            <PropertyIcon type={property.madeBy ?? property.type} className='size-3' />
            <span className='min-w-0 truncate leading-normal'>{property.name}</span>
            {sort === null ? null : <SortIcon aria-hidden='true' className='size-3 shrink-0 text-foreground' />}
            {isLocked && isTitle && !isVisitor ? <Lock aria-hidden='true' className='size-3 shrink-0' /> : null}
        </>
    )
    const nameClass = 'flex h-full w-full min-w-0 items-center gap-1.5 px-2.5 text-start text-2xs font-medium text-muted-foreground'

    return (
        <th
            scope='col'
            aria-colindex={columnIndex}
            aria-sort={sort === null ? undefined : SORT_NAMES[sort]}
            className={cn(
                'relative h-8 border-e border-b border-border bg-[color-mix(in_oklab,var(--sp-muted)_45%,var(--sp-background))] p-0 last:border-e-0',
                isFrozen && 'md:sticky md:start-9 md:z-20',
            )}>
            {isLocked ? (
                <span className={nameClass}>{name}</span>
            ) : (
                <ActionMenu
                    align='start'
                    trigger={
                        <button
                            type='button'
                            className={cn(
                                nameClass,
                                'transition-colors outline-none hover:bg-muted/60 hover:text-foreground focus-visible:ring-1 focus-visible:ring-ring focus-visible:ring-inset data-[state=open]:bg-muted/60 data-[state=open]:text-foreground',
                            )}>
                            {name}
                        </button>
                    }
                    items={items}
                />
            )}
            {isLocked ? null : (
                <span
                    role='separator'
                    aria-orientation='vertical'
                    aria-label={t('database.columnWidth', { name: property.name })}
                    aria-valuenow={width}
                    aria-valuemin={MIN_COLUMN_WIDTH}
                    aria-valuemax={MAX_COLUMN_WIDTH}
                    tabIndex={0}
                    onPointerDown={handlePointerDown}
                    onPointerMove={handlePointerMove}
                    onPointerUp={handlePointerUp}
                    onPointerCancel={handlePointerUp}
                    onKeyDown={handleKeyDown}
                    className={cn(
                        'absolute inset-y-0 -end-1 z-10 w-2 cursor-col-resize touch-none outline-none after:absolute after:inset-y-0 after:start-1/2 after:w-px hover:after:bg-foreground focus-visible:after:bg-ring',
                        isDragging && 'after:bg-foreground',
                    )}
                />
            )}
        </th>
    )
}
