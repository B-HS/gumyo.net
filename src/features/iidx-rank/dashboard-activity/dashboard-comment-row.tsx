'use client'

import { CornerDownRight } from 'lucide-react'
import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import { Badge } from '@sharpening/core/components/badge'
import { getBoardPostPathname } from '@entities/iidx-rank/board/board-page'
import type { MyPostComment } from '@entities/iidx-rank/board/board.dto'
import { Link } from '@shared/i18n/navigation'
import { ListRow, type ListRowProps } from '@shared/ui/list-row'
import { LIST_ROW_LINK_TITLE_SEPARATOR } from '@shared/ui/list-row-link.constant'
import { Timestamp } from '@shared/ui/timestamp'

export type DashboardCommentRowProps = Pick<ListRowProps, 'isInert'> & {
    comment: MyPostComment
    isNew: boolean
    onOpen: (comment: MyPostComment) => void
}

export const DashboardCommentRow: FC<DashboardCommentRowProps> = ({ comment, isNew, isInert, onOpen }) => {
    const t = useTranslations('home')

    return (
        <ListRow
            href={getBoardPostPathname(comment.postId)}
            linkComponent={Link}
            linkTitle={[comment.excerpt, comment.postTitle].join(LIST_ROW_LINK_TITLE_SEPARATOR)}
            isInert={isInert}
            onClick={() => onOpen(comment)}
            title={
                <span className='flex min-w-0 items-center gap-1.5'>
                    {isNew ? <Badge variant='default'>{t('commentNew')}</Badge> : null}{' '}
                    <span className='max-w-28 shrink-0 truncate'>{comment.author.name}</span>{' '}
                    <span className='min-w-0 flex-1 truncate font-normal text-muted-foreground'>{comment.excerpt}</span>
                </span>
            }
            description={
                <span className='flex min-w-0 items-center gap-1.5'>
                    <CornerDownRight aria-hidden='true' className='size-3 shrink-0' />
                    <span className='min-w-0 truncate'>{comment.postTitle}</span>
                </span>
            }
            trailing={<Timestamp value={comment.createdAt} />}
        />
    )
}
