'use client'

import { useTranslations } from 'next-intl'
import { type FC, useState } from 'react'
import { MessageDetail, type MessageDetailProps, type ReplyTarget } from '@widgets/mail/message-detail/message-detail.client'
import { ReplySection, type ReplyState } from '@widgets/mail/reply-section/reply-section.client'

export type DetailPaneProps = Pick<MessageDetailProps, 'messageId' | 'isSinglePane' | 'onBack' | 'onCompose' | 'onDeleted'> & {
    replyState: ReplyState | null
    onReplyStateChange: (value: ReplyState | null) => void
}

/** Opened message with the reply bar below it. A reply answers the last message of the thread. */
export const DetailPane: FC<DetailPaneProps> = ({ messageId, replyState, onReplyStateChange, ...detailProps }) => {
    const [replyTarget, setReplyTarget] = useState<ReplyTarget | null>(null)

    const t = useTranslations('mail')

    return (
        <section aria-label={t('detail')} data-mail-pane className='flex h-full min-h-0 flex-1 flex-col bg-card'>
            <MessageDetail
                {...detailProps}
                messageId={messageId}
                onReply={(id) => onReplyStateChange({ mode: 'reply', messageId: id })}
                onForward={(id) => onReplyStateChange({ mode: 'forward', messageId: id })}
                onReplyTargetChange={setReplyTarget}
            />
            {messageId !== undefined && (
                <ReplySection value={replyState} onChange={onReplyStateChange} defaultMessageId={replyTarget?.messageId ?? messageId} />
            )}
        </section>
    )
}
