import type { FC, ReactNode } from 'react'
import { cn } from '@sharpening/core/lib/cn'
import { BottomBar, type BottomBarProps } from '@shared/ui/bottom-bar'
import { EmptyState } from '@shared/ui/empty-state'
import { RowList } from '@shared/ui/row-list'
import { Section, type SectionProps } from '@shared/ui/section'

export type PairedListItem = Pick<SectionProps, 'title' | 'count' | 'countUnit' | 'meta' | 'end'> & {
    id: string
    /** `ListRow` elements of one line, each with a key. */
    rows: readonly ReactNode[]
    emptyTitle: string
    /** Replaces the rows while they load or after they failed to load. */
    placeholder?: ReactNode
    foot?: Pick<BottomBarProps, 'status' | 'actions'>
}
export type PairedListProps = {
    lists: readonly PairedListItem[]
    /** Rows drawn in every list. Defaults to the longest list. */
    rowCount?: number
}

const TRIPLE_COUNT = 3

const createFillerKeys = (count: number) => Array.from({ length: Math.max(count, 0) }, (_, index) => `filler-${index}`)

/**
 * Two or three lists whose heads, rows and closing bars line up from 1024px. A shorter list is filled up with empty rows.
 */
export const PairedList: FC<PairedListProps> = ({ lists, rowCount = Math.max(0, ...lists.map(({ rows }) => rows.length)) }) => {
    const hasFoot = lists.some(({ foot }) => foot)

    return (
        <div data-slot='paired-list' className='shrink-0 border-b border-border'>
            <div
                className={cn(
                    'grid gap-px bg-border',
                    lists.length > 1 && 'lg:grid-cols-2',
                    lists.length === TRIPLE_COUNT && 'lg:*:last:col-span-2 min-[160rem]:grid-cols-3 min-[160rem]:*:last:col-span-1',
                )}>
                {lists.map(({ id, rows, emptyTitle, placeholder, foot, ...bar }) => (
                    <Section
                        key={id}
                        {...bar}
                        className='border-b-0'
                        foot={hasFoot ? <BottomBar {...foot} placement='section' className={cn(!foot && 'max-lg:hidden')} /> : undefined}>
                        {placeholder}
                        {!placeholder && rows.length === 0 ? <EmptyState title={emptyTitle} size='inline' className='min-h-27 flex-1' /> : null}
                        {!placeholder && rows.length > 0 ? (
                            <RowList label={bar.title} hasClosingLine={false}>
                                {rows}
                                {createFillerKeys(rowCount - rows.length).map((key) => (
                                    <li key={key} aria-hidden='true' className='h-9 border-b border-border max-lg:hidden' />
                                ))}
                            </RowList>
                        ) : null}
                    </Section>
                ))}
            </div>
        </div>
    )
}
