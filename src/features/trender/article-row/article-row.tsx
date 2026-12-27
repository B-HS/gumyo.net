import type { FC, ReactNode } from 'react'
import type { ArticleListItem } from '@entities/trender/article/article.schema'
import { ReadMark } from '@features/trender/read-mark/read-mark'
import { getSourceNames } from '@shared/trender/lib/source-label'
import { LedgerRow, type LedgerRowProps } from '@shared/ui/ledger-row'

type ArticleRowProps = Pick<LedgerRowProps, 'headingTag'> & {
    article: ArticleListItem
    isRead: boolean
    action: ReactNode
    onOpen?: () => void
}

/** One article in a list. The list around it needs the `@container/ledger` class. */
export const ArticleRow: FC<ArticleRowProps> = ({ article, isRead, action, onOpen, headingTag }) => {
    const sourceNames = getSourceNames(article)
    const publisher = sourceNames.at(-1)
    const company = sourceNames.length > 1 ? sourceNames[0] : undefined

    return (
        <LedgerRow
            href={`/article/${article.id}`}
            title={article.title}
            titleLang={article.lang}
            publishedAt={article.publishedAt}
            hasTime
            isRead={isRead}
            headingTag={headingTag}
            prefetch={false}
            onClick={onOpen}
            meta={
                <>
                    {isRead ? <ReadMark className='@min-[48rem]/ledger:hidden' /> : null}
                    {company ? <span className='shrink-0 leading-normal font-medium text-foreground'>{company}</span> : null}
                    <span className='min-w-0 truncate leading-normal'>{publisher}</span>
                </>
            }
            cells={<div className='w-12 shrink-0'>{isRead ? <ReadMark /> : null}</div>}
            action={action}
        />
    )
}
