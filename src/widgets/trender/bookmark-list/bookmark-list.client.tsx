'use client'

import { useQuery } from '@tanstack/react-query'
import { Bookmark, LogIn } from 'lucide-react'
import Link from 'next/link'
import type { FC } from 'react'
import { Button } from '@sharpening/core/components/button'
import { sessionQueryOptions, useViewer } from '@entities/auth/session.query'
import { useBookmarkedArticles } from '@entities/trender/mark/mark.query'
import { createLoginHref } from '@shared/lib/login-path'
import { EmptyState } from '@shared/ui/empty-state'
import { ArticlePageList } from '@widgets/trender/article-list/article-page-list.client'
import { ScreenLoadError } from '@widgets/trender/screen-load-error/screen-load-error.client'

const LOGIN_HREF = createLoginHref('/bookmarks')

/** Bookmarked articles of the visitor, page by page. A guest gets a sign-in link that leads back here, but not while nobody knows whether they are signed in. */
export const BookmarkList: FC = () => {
    const { status, user } = useViewer()
    const session = useQuery(sessionQueryOptions())
    const list = useBookmarkedArticles(user?.id ?? null)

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

    return (
        <ArticlePageList
            list={list}
            label='북마크한 기사'
            loadingLabel='북마크 불러오는 중'
            hasEmptyPages
            isBookmarkedByDefault
            emptyState={<EmptyState title='북마크한 기사가 없습니다' icon={<Bookmark />} />}
        />
    )
}
