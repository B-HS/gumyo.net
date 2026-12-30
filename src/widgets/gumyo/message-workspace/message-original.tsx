import type { FC } from 'react'
import type { AdminMessageDetail } from '@entities/blog-message/blog-message.schema'
import { StatusBadge } from '@features/gumyo/status-badge/status-badge'
import { EMPTY_BODY_LABEL } from '@shared/gumyo/constants/label'
import { BarButton } from '@shared/ui/bar-button'
import { PlainText } from '@shared/ui/plain-text'
import { Section } from '@shared/ui/section'
import { Timestamp } from '@shared/ui/timestamp'
import { getMessageAuthor } from '@widgets/gumyo/message-workspace/get-message-author'
import { createMessageHref, type MessageListAddress } from '@widgets/gumyo/message-workspace/message-list-query'

type MessageOriginalProps = {
    message: Pick<AdminMessageDetail, 'replyToId' | 'retweetOfId' | 'original'>
    query: MessageListAddress
}

/** Message that the open one replies to or repeats. It draws nothing for a message that refers to none. */
export const MessageOriginal: FC<MessageOriginalProps> = ({ message: { replyToId, retweetOfId, original }, query }) => {
    if (replyToId === null && retweetOfId === null) return null

    const title = replyToId === null ? '다시 올린 원래 글' : '답글을 단 원래 글'
    if (original === null)
        return (
            <Section title={title}>
                <p className='p-3.5 text-xs text-muted-foreground'>원래 글이 완전히 지워져 볼 수 없습니다.</p>
            </Section>
        )

    return (
        <Section
            title={title}
            end={<BarButton label='열기' aria-label='원래 글 열기' href={createMessageHref(original.id, query)} />}
            contentClassName='gap-2 p-3.5'>
            <div className='flex min-w-0 flex-wrap items-center gap-2 text-2xs text-muted-foreground'>
                <span className='min-w-0 font-medium wrap-anywhere text-foreground'>{getMessageAuthor(original)}</span>
                <Timestamp value={original.createdAt} />
                {original.deletedAt === null ? null : <StatusBadge tone='danger' label='삭제됨' />}
            </div>
            <PlainText className='text-xs leading-5'>{original.body.trim() || EMPTY_BODY_LABEL}</PlainText>
        </Section>
    )
}
