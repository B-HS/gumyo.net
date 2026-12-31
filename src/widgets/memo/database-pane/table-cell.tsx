'use client'

import { ExternalLink, PanelRight } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { type FC, type PointerEvent, useEffect, useRef } from 'react'
import { cn } from '@sharpening/core/lib/cn'
import type { MemoProperty, OptionColor } from '@entities/memo/database/database.schema'
import { readRowValue, readText } from '@entities/memo/database/row-value'
import type { MemoValue } from '@entities/memo/database/value.schema'
import type { MemoPage } from '@entities/memo/page/page.schema'
import { RowButton } from '@features/memo/automation/row-button'
import { type EditStep, ValueEditor } from '@features/memo/database/value-editor'
import { ValueView } from '@features/memo/database/value-view'
import { ROW_COLOR_CLASS } from '@features/memo/database-view/row-color.constant'
import { createMapHref } from '@shared/memo/constants/map'
import { MemoLink } from '@features/memo/memo-link/memo-link'
import { BranchToggle } from '@features/memo/database-view/branch-toggle'
import { usePageName } from '@features/memo/memo-store/use-page-name'
import { COARSE_POINTER_TOUCH_TARGET } from '@shared/constants/touch-target'

type TableCellProps = {
    page: MemoPage
    property: MemoProperty
    href: string
    columnIndex: number
    isActive: boolean
    /** Among the chosen cells, of which only one is active. */
    isChosen: boolean
    /** The keyboard comes to this cell first. */
    isTabStop: boolean
    /** The cell takes the focus whenever it becomes active. */
    shouldFocus: boolean
    /** `undefined` while it is only read, and otherwise what was typed to begin with. */
    editingText: string | null | undefined
    isLocked: boolean
    isReadOnly: boolean
    isFrozen: boolean
    /** Shows everything on several lines instead of the beginning on one. */
    isWrapped: boolean
    /** Where the row stands among the ones that it is a part of. `null` in a table without parts, and in the cells after the title. */
    branch: { depth: number; isOpen: boolean | null; onToggle: () => void } | null
    color: OptionColor | null
    /** The corner by which the chosen cells are drawn on over others. */
    hasFillHandle: boolean
    onPress: (event: PointerEvent<HTMLElement>) => void
    onReach: () => void
    onDoublePress: () => void
    onFillStart: (event: PointerEvent<HTMLElement>) => void
    onSave: (value: MemoValue | null) => void
    onEditEnd: (step: EditStep) => void
}

const DEPTH_STEP_PX = 20
const WEB_ADDRESS = /^https?:\/\//i

const getOutsideHref = (value: MemoValue | null) => {
    const text = readText(value)
    if (text === '' || value === null) return null
    if ('email' in value) return `mailto:${text}`
    if ('phone' in value) return `tel:${text}`
    if ('place' in value) return createMapHref(value.place.latitude, value.place.longitude, value.place.name)
    if (!('url' in value)) return null
    return WEB_ADDRESS.test(text) ? text : `https://${text}`
}

/** One cell of the table. A press chooses it, and the title of the row is a link that opens the row. */
export const TableCell: FC<TableCellProps> = ({
    page,
    property,
    href,
    columnIndex,
    isActive,
    isChosen,
    isTabStop,
    shouldFocus,
    editingText,
    isLocked,
    isReadOnly,
    isFrozen,
    isWrapped,
    branch,
    color,
    hasFillHandle,
    onPress,
    onReach,
    onDoublePress,
    onFillStart,
    onSave,
    onEditEnd,
}) => {
    const cellRef = useRef<HTMLTableCellElement>(null)
    const t = useTranslations('memo')
    const getName = usePageName()

    const value = readRowValue(page, property)
    const isTitle = property.type === 'title'
    const isEditing = editingText !== undefined
    const outsideHref = getOutsideHref(value)

    useEffect(() => {
        const cell = cellRef.current
        if (!isActive || !shouldFocus || isEditing || cell === null) return
        cell.focus({ preventScroll: true })
        cell.scrollIntoView({ block: 'nearest', inline: 'nearest' })
    }, [isActive, isEditing, shouldFocus])

    return (
        <td
            ref={cellRef}
            role='gridcell'
            aria-colindex={columnIndex}
            aria-selected={isChosen}
            data-property-id={property.id}
            tabIndex={isTabStop ? 0 : -1}
            onPointerDown={onPress}
            onPointerEnter={onReach}
            onDoubleClick={onDoublePress}
            className={cn(
                'group/cell relative h-9 border-e border-b border-border bg-background px-2.5 align-middle outline-none last:border-e-0 focus-visible:outline-none',
                color !== null && ROW_COLOR_CLASS[color],
                isFrozen && 'md:sticky md:start-9 md:z-10',
                isWrapped && 'py-2',
                isChosen && 'bg-[color-mix(in_oklab,var(--sp-foreground)_6%,var(--sp-background))]',
                isActive && 'z-10 shadow-[inset_0_0_0_1px_var(--sp-foreground)] md:data-[frozen=true]:z-20',
            )}
            data-frozen={isFrozen}>
            <div
                style={branch === null ? undefined : { paddingInlineStart: branch.depth * DEPTH_STEP_PX }}
                className={cn('flex min-w-0 items-center gap-1.5', property.type === 'number' && 'justify-end')}>
                {branch === null ? null : <BranchToggle isOpen={branch.isOpen} name={getName(page)} onToggle={branch.onToggle} />}
                {isTitle ? (
                    <MemoLink
                        href={href}
                        draggable={false}
                        tabIndex={-1}
                        className={cn(
                            'relative min-w-0 leading-normal font-medium underline-offset-2 outline-none hover:underline',
                            isWrapped ? 'wrap-anywhere' : 'truncate',
                            page.title === '' && 'text-muted-foreground',
                            COARSE_POINTER_TOUCH_TARGET,
                        )}>
                        {getName(page)}
                    </MemoLink>
                ) : null}
                {isTitle || property.type === 'button' ? null : <ValueView property={property} value={value} isWrapped={isWrapped} />}
                {property.type === 'button' ? <RowButton page={page} property={property} isDisabled={isReadOnly} tabIndex={-1} /> : null}
                {isTitle ? (
                    <PanelRight aria-hidden='true' className='ms-auto hidden size-3.5 shrink-0 text-muted-foreground group-hover/cell:block' />
                ) : null}
                {outsideHref === null ? null : (
                    <a
                        href={outsideHref}
                        target='_blank'
                        rel='noopener noreferrer'
                        tabIndex={-1}
                        aria-label={t('database.openLink')}
                        className='ms-auto hidden shrink-0 text-muted-foreground group-hover/cell:block hover:text-foreground pointer-coarse:block'>
                        <ExternalLink aria-hidden='true' className='size-3' />
                    </a>
                )}
            </div>
            {isEditing ? (
                <ValueEditor
                    property={property}
                    value={value}
                    initialText={editingText}
                    isLocked={isLocked}
                    rowId={page.id}
                    onSave={onSave}
                    onClose={onEditEnd}
                />
            ) : null}
            {hasFillHandle && !isEditing ? (
                <span
                    aria-hidden='true'
                    data-slot='fill-handle'
                    onPointerDown={onFillStart}
                    className='absolute -end-1 -bottom-1 z-20 size-2 cursor-crosshair touch-none border border-background bg-foreground max-md:hidden'
                />
            ) : null}
        </td>
    )
}
