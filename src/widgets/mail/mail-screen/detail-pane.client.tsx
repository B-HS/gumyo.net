'use client'

import { useTranslations } from 'next-intl'
import { type FC, useState } from 'react'
import { MessageDetail, type MessageDetailProps, type ReplyTarget } from '@widgets/mail/message-detail/message-detail.client'
import { ReplySection, type ReplyState } from '@widgets/mail/reply-section/reply-section.client'

export type DetailPaneProps = Pick<MessageDetailProps, 'messageId' | 'isSinglePane' | 'onBack' | 'onCompose' | 'onDeleted'> & {
    replyState: ReplyState | null
    /** Reply of a message that the browser left. It stays out of sight, so coming back finds what was written. */
    heldReply?: ReplyState | null
    onReplyStateChange: (value: ReplyState | null) => void
}

/** Opened message with the reply bar below it. A reply answers the last message of the thread. */
export const DetailPane: FC<DetailPaneProps> = ({ messageId, replyState, heldReply = null, onReplyStateChange, ...detailProps }) => {
    const [replyTarget, setReplyTarget] = useState<ReplyTarget | null>(null)

    const t = useTranslations('mail')
    const mountedReply = replyState ?? heldReply
    const defaultMessageId = replyTarget?.messageId ?? messageId

    return (
        <section aria-label={t('detail')} data-mail-pane className='flex h-full min-h-0 flex-1 flex-col bg-card'>
            <MessageDetail
                {...detailProps}
                messageId={messageId}
                onReply={(id) => onReplyStateChange({ mode: 'reply', messageId: id })}
                onForward={(id) => onReplyStateChange({ mode: 'forward', messageId: id })}
                onReplyTargetChange={setReplyTarget}
            />
            {mountedReply && (
                <div className={replyState ? 'contents' : 'hidden'}>
                    <ReplySection value={mountedReply} onChange={onReplyStateChange} defaultMessageId={defaultMessageId} />
                </div>
            )}
            {messageId !== undefined && !replyState && (
                <ReplySection value={null} onChange={onReplyStateChange} defaultMessageId={defaultMessageId} />
            )}
        </section>
    )
}
