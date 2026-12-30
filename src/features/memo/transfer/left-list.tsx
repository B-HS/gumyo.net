import type { FC } from 'react'
import { ListRow } from '@shared/ui/list-row'
import { RowList } from '@shared/ui/row-list'
import { ScrollFrame } from '@shared/ui/scroll-frame.client'

type LeftListProps = {
    title: string
    /** What did not come along, each with the reason in words. */
    items: readonly { name: string; reason: string }[]
}

/** Lists what an import or an export has left out, so that nobody finds out later. */
export const LeftList: FC<LeftListProps> = ({ title, items }) => (
    <section className='flex min-h-0 flex-col gap-1.5'>
        <h3 className='text-xs leading-4 font-medium tabular-nums'>{title}</h3>
        <ScrollFrame className='max-h-64 border border-border'>
            <RowList label={title} hasClosingLine={false}>
                {items.map(({ name, reason }, index) => (
                    <ListRow key={index} title={name} description={reason} isWrapped />
                ))}
            </RowList>
        </ScrollFrame>
    </section>
)
