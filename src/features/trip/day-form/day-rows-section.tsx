'use client'

import { Plus } from 'lucide-react'
import type { FC, ReactNode } from 'react'
import { SortableRow } from '@features/trip/sortable-rows/sortable-row'
import { SortableRows } from '@features/trip/sortable-rows/sortable-rows'
import { BarButton } from '@shared/ui/bar-button'
import { Section } from '@shared/ui/section'

export type DayRowsSectionProps = {
    title: string
    addLabel: string
    removeLabel: string
    rowKeys: string[]
    onAdd: () => void
    onRemove: (index: number) => void
    onMove: (from: number, to: number) => void
    renderRow: (index: number) => ReactNode
}

export const DayRowsSection: FC<DayRowsSectionProps> = ({ title, addLabel, removeLabel, rowKeys, onAdd, onRemove, onMove, renderRow }) => (
    <Section
        title={title}
        count={rowKeys.length}
        end={<BarButton label={addLabel} icon={<Plus />} onClick={onAdd} />}
        className={rowKeys.length === 0 ? 'border-b-0 last:*:data-[slot=section-bar]:border-b-0' : undefined}>
        {rowKeys.length > 0 ? (
            <SortableRows ids={rowKeys} onReorder={onMove}>
                {rowKeys.map((rowKey, index) => (
                    <SortableRow key={rowKey} id={rowKey} index={index} removeLabel={removeLabel} onRemove={() => onRemove(index)}>
                        {renderRow(index)}
                    </SortableRow>
                ))}
            </SortableRows>
        ) : null}
    </Section>
)
