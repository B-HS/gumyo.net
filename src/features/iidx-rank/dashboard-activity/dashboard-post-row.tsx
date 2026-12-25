'use client'

import { MessageSquare } from 'lucide-react'
import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import { Marker } from '@sharpening/core/components/marker'
import { getBoardPostPathname } from '@entities/iidx-rank/board/board-page'
import { BOARD_POST_KIND, type PostSummary } from '@entities/iidx-rank/board/board.dto'
import { Link } from '@shared/i18n/navigation'
import { IconCount } from '@shared/ui/icon-count'
import { ListRow, type ListRowProps } from '@shared/ui/list-row'
import { Timestamp } from '@shared/ui/timestamp'

export type DashboardPostRowProps = Pick<ListRowProps, 'isInert'> & {
    post: Pick<PostSummary, 'id' | 'kind' | 'title' | 'commentCount' | 'createdAt'>
    authorName?: string
}

export const DashboardPostRow: FC<DashboardPostRowProps> = ({ post, authorName, isInert }) => {
    const t = useTranslations('board')

    return (
        <ListRow
            href={getBoardPostPathname(post.id)}
            linkComponent={Link}
            isInert={isInert}
            title={post.title}
            leading={post.kind === BOARD_POST_KIND.NOTICE ? <Marker tone='signal' label={t('noticeBadge')} /> : null}
            description={
                <span className='flex min-w-0 items-center gap-1.5'>
                    {authorName ? <span className='min-w-0 truncate'>{authorName}</span> : null}
                    <Timestamp value={post.createdAt} />
                </span>
            }
            trailing={post.commentCount > 0 ? <IconCount icon={<MessageSquare />} label={t('commentCountLabel')} value={post.commentCount} /> : null}
        />
    )
}
