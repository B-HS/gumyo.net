'use client'

import { useInfiniteQuery } from '@tanstack/react-query'
import { SearchX } from 'lucide-react'
import Link from 'next/link'
import type { FC } from 'react'
import { Button } from '@sharpening/core/components/button'
import { type ArticleListFilter, articleListQueryOptions } from '@entities/trender/article/article.query'
import { EmptyState } from '@shared/ui/empty-state'
import { LinkPending } from '@shared/ui/link-pending'
import { ArticlePageList } from '@widgets/trender/article-list/article-page-list.client'

export type ArticleListProps = {
    filter: ArticleListFilter
    /** Address without the conditions. It is offered when nothing matches, so leave it out when no condition is set. */
    resetHref?: string
}

/** Articles page by page. The server passes the first page with `getArticleListState`. */
export const ArticleList: FC<ArticleListProps> = ({ filter, resetHref }) => {
    const list = useInfiniteQuery(articleListQueryOptions(filter))

    return (
        <ArticlePageList
            list={list}
            label='기사'
            loadingLabel='기사 불러오는 중'
            lang={filter.lang}
            emptyState={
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
            }
        />
    )
}
