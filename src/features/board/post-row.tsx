import { Eye, Heart, MessageSquare } from 'lucide-react'
import type { FC, ReactNode } from 'react'
import { IconCount } from '@shared/ui/icon-count'
import { LedgerRow, type LedgerRowProps } from '@shared/ui/ledger-row'

export type PostCount = { label: string; value: number }

export type PostRowProps = Pick<
    LedgerRowProps,
    'href' | 'title' | 'publishedAt' | 'hasTime' | 'excerpt' | 'isNotice' | 'headingTag' | 'linkComponent' | 'className'
> & {
    badges?: ReactNode
    author: ReactNode
    counts: { comments: PostCount; likes?: PostCount; views?: PostCount }
}

const COUNT_CELL_CLASS = 'w-12 justify-end'

/**
 * Row of a board. Every row of a list with excerpts gets `excerpt`, an empty string for a post without one, so that all rows share a height.
 */
export const PostRow: FC<PostRowProps> = ({ excerpt, author, counts: { comments, likes, views }, ...ledgerRowProps }) => (
    <LedgerRow
        {...ledgerRowProps}
        excerpt={excerpt}
        hasExcerptLine={excerpt !== undefined}
        meta={
            typeof author === 'string' ? (
                author
            ) : (
                <div className='flex min-w-0 *:min-w-0 *:truncate *:leading-normal [&>a:hover]:text-foreground'>{author}</div>
            )
        }
        metaPlacement='after-title'
        narrowCount={comments.value > 0 ? <IconCount {...comments} icon={<MessageSquare />} /> : null}
        cells={
            <>
                {views ? <IconCount {...views} icon={<Eye />} hasValueSlot className={COUNT_CELL_CLASS} /> : null}
                {likes ? <IconCount {...likes} icon={<Heart />} hasValueSlot className={COUNT_CELL_CLASS} /> : null}
                <IconCount {...comments} icon={<MessageSquare />} hasValueSlot className={COUNT_CELL_CLASS} />
            </>
        }
    />
)
