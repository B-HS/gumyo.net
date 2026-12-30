'use client'

import { Plus } from 'lucide-react'
import type { ComponentProps, FC, PropsWithChildren, ReactNode } from 'react'
import { SortableRow } from '@features/trip/sortable-rows/sortable-row'
import { SortableRows } from '@features/trip/sortable-rows/sortable-rows'
import { BarButton } from '@shared/ui/bar-button'
import { EmptyState } from '@shared/ui/empty-state'
import { Section, type SectionProps } from '@shared/ui/section'

export type SortableRowsSectionProps = PropsWithChildren<
    Pick<SectionProps, 'title' | 'description' | 'foot'> & {
        addLabel: string
        addButtonRef?: ComponentProps<typeof BarButton>['ref']
        /** Without it an empty section is only its title bar. */
        emptyText?: string
        rowKeys: string[]
        onAdd: () => void
        onMove: (from: number, to: number) => void
        /** Left out while no row may be removed, and when the rows have their own button. */
        onRemove?: (index: number) => void
        removeLabel?: string
        /** Stands above the rows, such as an error of the whole list. */
        lead?: ReactNode
        renderRow: (index: number) => ReactNode
    }
>

/** Section of a trip form with rows that can be added, removed and put in another order. `children` stand below the rows. */
export const SortableRowsSection: FC<SortableRowsSectionProps> = ({
    addLabel,
    addButtonRef,
    emptyText,
    rowKeys,
    onAdd,
    onMove,
    onRemove,
    removeLabel,
    lead,
    renderRow,
    children,
    ...sectionProps
}) => {
    const isEmpty = rowKeys.length === 0

    return (
        <Section
            {...sectionProps}
            count={rowKeys.length}
            end={<BarButton ref={addButtonRef} label={addLabel} icon={<Plus />} onClick={onAdd} />}
            className={isEmpty && emptyText === undefined ? 'border-b-0 last:*:data-[slot=section-bar]:border-b-0' : undefined}>
            {lead}
            {isEmpty && emptyText !== undefined ? <EmptyState size='inline' title={emptyText} /> : null}
            {isEmpty ? null : (
                <SortableRows ids={rowKeys} onReorder={onMove}>
                    {rowKeys.map((rowKey, index) => (
                        <SortableRow key={rowKey} id={rowKey} index={index} removeLabel={removeLabel} onRemove={onRemove && (() => onRemove(index))}>
                            {renderRow(index)}
                        </SortableRow>
                    ))}
                </SortableRows>
            )}
            {children}
        </Section>
    )
}
