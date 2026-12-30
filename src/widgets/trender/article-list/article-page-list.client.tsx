'use client'

import type { FC, ReactNode } from 'react'
import type { useBookmarkedArticles } from '@entities/trender/mark/mark.query'
import { isApiError } from '@shared/api/api-error'
import { ListSkeleton } from '@shared/ui/list-skeleton'
import { RowList } from '@shared/ui/row-list'
import { ArticleListEnd } from '@widgets/trender/article-list/article-list-end.client'
import { ArticleRowItem, type ArticleRowItemProps } from '@widgets/trender/article-row-item/article-row-item.client'
import { ScreenLoadError } from '@widgets/trender/screen-load-error/screen-load-error.client'

export type ArticlePageListProps = Pick<ArticleRowItemProps, 'isBookmarkedByDefault'> & {
    list: ReturnType<typeof useBookmarkedArticles>
    label: string
    loadingLabel: string
    /** Stands in place of the list when it holds nothing. */
    emptyState: ReactNode
    /** Goes on to the next page when the first ones hold nothing. */
    hasEmptyPages?: boolean
    lang?: string
}

/** Rows of a list of articles that grows page by page, with its first load, its failure and its end. */
export const ArticlePageList: FC<ArticlePageListProps> = ({
    list,
    label,
    loadingLabel,
    emptyState,
    hasEmptyPages = false,
    lang,
    isBookmarkedByDefault,
}) => {
    const { data, error, refetch, hasNextPage } = list

    if (data === undefined) {
        if (error === null) return <ListSkeleton label={loadingLabel} variant='ledger' hasLeading hasAction />

        return (
            <ScreenLoadError
                subject='article'
                {...(isApiError(error) && { status: error.status, details: error.details })}
                onRetry={() => refetch()}
            />
        )
    }

    const articleCount = data.pages.reduce((count, { articles }) => count + articles.length, 0)

    if (articleCount === 0 && !(hasEmptyPages && hasNextPage)) return emptyState

    return (
        <>
            {articleCount > 0 ? (
                <div lang={lang} className='flex shrink-0 flex-col'>
                    <RowList label={label} className='@container/ledger' listClassName='3xl:grid 3xl:grid-cols-2 3xl:*:odd:border-e'>
                        {data.pages.flatMap(({ articles }) => {
                            const groupArticleIds = articles.map(({ id }) => id)
                            return articles.map((article) => (
                                <ArticleRowItem
                                    key={article.id}
                                    article={article}
                                    groupArticleIds={groupArticleIds}
                                    isBookmarkedByDefault={isBookmarkedByDefault}
                                />
                            ))
                        })}
                    </RowList>
                </div>
            ) : null}
            <ArticleListEnd articleCount={articleCount} list={list} />
        </>
    )
}
