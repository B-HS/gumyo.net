'use client'

import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import { Marker } from '@sharpening/core/components/marker'
import { getBoardPostPathname } from '@entities/iidx-rank/board/board-page'
import { BOARD_POST_KIND, type PostSummary } from '@entities/iidx-rank/board/board.dto'
import { PostRow } from '@features/board/post-row'
import { Link } from '@shared/i18n/navigation'
import { BoardAuthorMenu } from '@widgets/iidx-rank/board-list/board-author-menu'

type BoardPostListItemProps = {
    post: PostSummary
    viewerId: string | null
}

export const BoardPostListItem: FC<BoardPostListItemProps> = ({ post, viewerId }) => {
    const t = useTranslations('board')
    const isNotice = post.kind === BOARD_POST_KIND.NOTICE

    return (
        <PostRow
            href={getBoardPostPathname(post.id)}
            title={post.title}
            publishedAt={post.createdAt}
            hasTime
            isNotice={isNotice}
            headingTag='h3'
            badges={isNotice ? <Marker label={t('noticeBadge')} className='shrink-0' /> : null}
            author={<BoardAuthorMenu author={post.author} viewerId={viewerId} />}
            counts={{ comments: { label: t('commentCountLabel'), value: post.commentCount } }}
            linkComponent={Link}
        />
    )
}
