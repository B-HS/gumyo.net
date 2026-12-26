'use client'

import { useInfiniteQuery } from '@tanstack/react-query'
import { SearchX } from 'lucide-react'
import Link from 'next/link'
import type { FC } from 'react'
import { Button } from '@sharpening/core/components/button'
import { type ArticleListFilter, articleListQueryOptions } from '@entities/trender/article/article.query'
import { isApiError } from '@shared/api/api-error'
import { EmptyState } from '@shared/ui/empty-state'
import { LinkPending } from '@shared/ui/link-pending'
import { ListSkeleton } from '@shared/ui/list-skeleton'
import { RowList } from '@shared/ui/row-list'
import { ArticleListEnd } from '@widgets/trender/article-list/article-list-end.client'
import { ArticleRowItem } from '@widgets/trender/article-row-item/article-row-item.client'
import { ScreenLoadError } from '@widgets/trender/screen-load-error/screen-load-error.client'

export type ArticleListProps = {
    filter: ArticleListFilter
    /** Address without the conditions. It is offered when nothing matches, so leave it out when no condition is set. */
    resetHref?: string
}

/** Articles page by page. The server passes the first page with `getArticleListState`. */
export const ArticleList: FC<ArticleListProps> = ({ filter, resetHref }) => {
    const list = useInfiniteQuery(articleListQueryOptions(filter))
    const { data, error, refetch } = list

    if (data === undefined) {
        if (error === null) return <ListSkeleton label='기사 불러오는 중' variant='ledger' hasLeading hasAction />

        return (
            <ScreenLoadError
                subject='article'
                {...(isApiError(error) && { status: error.status, details: error.details })}
                onRetry={() => refetch()}
            />
        )
    }

    const articleCount = data.pages.reduce((count, { articles }) => count + articles.length, 0)

    if (articleCount === 0)
        return (
            <EmptyState
                title='조건에 맞는 기사가 없습니다'
                icon={<SearchX />}
                action={
                    resetHref ? (
                        <Button asChild variant='outline' size='sm'>
                            <Link href={resetHref} scroll={false} prefetch={false}>
                                필터 초기화
                                <LinkPending />
                            </Link>
                        </Button>
                    ) : null
                }
            />
        )

    return (
        <>
            <div lang={filter.lang} className='flex shrink-0 flex-col'>
                <RowList label='기사' className='@container/ledger' listClassName='3xl:grid 3xl:grid-cols-2 3xl:*:odd:border-e'>
                    {data.pages.flatMap(({ articles }) => {
                        const groupArticleIds = articles.map(({ id }) => id)
                        return articles.map((article) => <ArticleRowItem key={article.id} article={article} groupArticleIds={groupArticleIds} />)
                    })}
                </RowList>
            </div>
            <ArticleListEnd articleCount={articleCount} list={list} />
        </>
    )
}
