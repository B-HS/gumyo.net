import { Images } from 'lucide-react'
import type { FC, ReactNode } from 'react'
import type { AdminMessageRecord } from '@entities/blog-message/blog-message.schema'
import { StatusBadge } from '@features/gumyo/status-badge/status-badge'
import { EMPTY_BODY_LABEL } from '@shared/gumyo/constants/label'
import { IconCount } from '@shared/ui/icon-count'
import { ListRow } from '@shared/ui/list-row'
import { Timestamp } from '@shared/ui/timestamp'
import { getMessageAuthor } from '@widgets/gumyo/message-workspace/get-message-author'

type MessageRowProps = { message: AdminMessageRecord; href: string; isCurrent: boolean; action?: ReactNode }

export const MessageRow: FC<MessageRowProps> = ({ message, href, isCurrent, action }) => {
    const { body, imageCount, createdAt, deletedAt } = message

    return (
        <ListRow
            href={href}
            prefetch={false}
            isCurrent={isCurrent}
            title={
                <span className='flex items-center gap-2'>
                    <span className='min-w-0 truncate'>{getMessageAuthor(message)}</span>
                    <Timestamp value={createdAt} className='font-normal' />
                </span>
            }
            description={body.trim() || EMPTY_BODY_LABEL}
            trailing={
                deletedAt !== null || imageCount > 0 ? (
                    <>
                        {imageCount > 0 ? <IconCount icon={<Images />} label='그림' value={imageCount} /> : null}
                        {deletedAt === null ? null : <StatusBadge tone='danger' label='삭제됨' />}
                    </>
                ) : undefined
            }
            action={action}
        />
    )
}
