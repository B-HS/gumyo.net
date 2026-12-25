import type { FC } from 'react'
import { InlineCodeText } from '@features/portfolio/a4/inline-code-text'
import { formatOrdinal } from '@shared/portfolio/lib/format-ordinal'

type NumberedListProps = { items: readonly string[] }

export const NumberedList: FC<NumberedListProps> = ({ items }) => (
    <ol className='flex flex-col gap-1'>
        {items.map((item, index) => (
            <li key={item} className='flex min-w-0 items-start gap-2.5'>
                <span aria-hidden='true' className='shrink-0 pt-0.5 font-mono text-xs leading-[inherit] text-muted-foreground tabular-nums'>
                    {formatOrdinal(index + 1)}
                </span>
                <span className='min-w-0'>
                    <InlineCodeText text={item} />
                </span>
            </li>
        ))}
    </ol>
)
