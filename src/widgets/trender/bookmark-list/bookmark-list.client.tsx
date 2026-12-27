'use client'

import { useQuery } from '@tanstack/react-query'
import { Bookmark, LogIn } from 'lucide-react'
import Link from 'next/link'
import type { FC } from 'react'
import { Button } from '@sharpening/core/components/button'
import { sessionQueryOptions, useViewer } from '@entities/auth/session.query'
import { useBookmarkedArticles } from '@entities/trender/mark/mark.query'
import { isApiError } from '@shared/api/api-error'
import { createLoginHref } from '@shared/lib/login-path'
import { EmptyState } from '@shared/ui/empty-state'
import { ListSkeleton } from '@shared/ui/list-skeleton'
import { RowList } from '@shared/ui/row-list'
import { ArticleListEnd } from '@widgets/trender/article-list/article-list-end.client'
import { ArticleRowItem } from '@widgets/trender/article-row-item/article-row-item.client'
import { ScreenLoadError } from '@widgets/trender/screen-load-error/screen-load-error.client'

const LOGIN_HREF = createLoginHref('/bookmarks')

/** Bookmarked articles of the visitor, page by page. A guest gets a sign-in link that leads back here, but not while nobody knows whether they are signed in. */
export const BookmarkList: FC = () => {
    const { status, user } = useViewer()
    const session = useQuery(sessionQueryOptions())
    const list = useBookmarkedArticles(user?.id ?? null)
    const { data, error, refetch } = list

    if (status === 'guest' && session.data === undefined) return <ScreenLoadError subject='session' onRetry={() => session.refetch()} />

    if (status === 'guest')
        return (
            <EmptyState
                title='로그인 후 북마크를 확인할 수 있습니다'
                description='로그인하면 이 화면으로 돌아옵니다.'
                icon={<LogIn />}
                action={
                    <Button asChild variant='outline' size='sm'>
                        <Link href={LOGIN_HREF}>
                            <LogIn aria-hidden='true' />
                            로그인
                        </Link>
                    </Button>
                }
            />
        )

    if (data === undefined) {
        if (error === null) return <ListSkeleton label='북마크 불러오는 중' variant='ledger' hasLeading hasAction />

        return (
            <ScreenLoadError
                subject='article'
                {...(isApiError(error) && { status: error.status, details: error.details })}
                onRetry={() => refetch()}
            />
        )
    }

    const articleCount = data.pages.reduce((count, { articles }) => count + articles.length, 0)

    if (articleCount === 0 && !list.hasNextPage) return <EmptyState title='북마크한 기사가 없습니다' icon={<Bookmark />} />

    return (
        <>
            {articleCount > 0 ? (
                <div className='flex shrink-0 flex-col'>
                    <RowList label='북마크한 기사' className='@container/ledger' listClassName='3xl:grid 3xl:grid-cols-2 3xl:*:odd:border-e'>
                        {data.pages.flatMap(({ articles }) => {
                            const groupArticleIds = articles.map(({ id }) => id)
                            return articles.map((article) => (
                                <ArticleRowItem key={article.id} article={article} groupArticleIds={groupArticleIds} isBookmarkedByDefault />
                            ))
                        })}
                    </RowList>
                </div>
            ) : null}
            <ArticleListEnd articleCount={articleCount} list={list} />
        </>
    )
}
