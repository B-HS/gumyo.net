'use client'

import { FileText, RotateCcw, SearchX } from 'lucide-react'
import Link from 'next/link'
import type { FC } from 'react'
import { Button } from '@sharpening/core/components/button'
import { useViewer } from '@entities/auth/session.query'
import { ARTICLE_UNFILTERED_STATUS, type ArticleListStatus } from '@features/blog/article-list/article-list.constant'
import { FirstPostLinkButton } from '@features/blog/home/first-post-link-button'
import { EmptyState } from '@shared/ui/empty-state'
import { LinkPending } from '@shared/ui/link-pending'

const NO_POSTS_TITLE = {
    all: '아직 쓴 글이 없습니다',
    public: '아직 공개된 글이 없습니다',
    scheduled: '예약한 글이 없습니다',
    draft: '저장된 초안이 없습니다',
    revising: '작업 중인 글이 없습니다',
    hidden: '숨긴 글이 없습니다',
} as const satisfies Record<ArticleListStatus, string>

type ArticleListEmptyProps = { kind: 'no-match'; resetHref: string } | { kind: 'no-posts'; status?: ArticleListStatus; isAdmin: boolean }

export const ArticleListEmpty: FC<ArticleListEmptyProps> = (props) => {
    const viewer = useViewer()

    if (props.kind === 'no-match')
        return (
            <EmptyState
                icon={<SearchX />}
                title='조건에 맞는 글이 없습니다'
                description='조건을 하나씩 빼거나 필터를 초기화해 보세요.'
                action={
                    <Button asChild variant='outline' size='sm'>
                        <Link href={props.resetHref} scroll={false} prefetch={false}>
                            <RotateCcw aria-hidden='true' />
                            필터 초기화
                            <LinkPending />
                        </Link>
                    </Button>
                }
            />
        )

    const canWrite = props.isAdmin || viewer.status === 'admin'

    return (
        <EmptyState
            icon={<FileText />}
            title={NO_POSTS_TITLE[props.status ?? ARTICLE_UNFILTERED_STATUS]}
            description='글이 올라오면 이곳에 최신순으로 쌓입니다.'
            action={canWrite ? <FirstPostLinkButton /> : undefined}
        />
    )
}
