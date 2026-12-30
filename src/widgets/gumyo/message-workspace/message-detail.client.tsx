'use client'

import { RotateCcw, Trash2 } from 'lucide-react'
import { type FC, useState } from 'react'
import type { AdminMessageDetail } from '@entities/blog-message/blog-message.schema'
import { type AttachmentImage, AttachmentImages } from '@features/attachment-images/attachment-images'
import { NeighborNav } from '@features/gumyo/neighbor-nav/neighbor-nav'
import { SplitPane } from '@features/gumyo/split-view/split-pane'
import { StatusBadge } from '@features/gumyo/status-badge/status-badge'
import { UserCell } from '@features/gumyo/user-cell/user-cell'
import { EMPTY_BODY_LABEL } from '@shared/gumyo/constants/label'
import { createListSearch } from '@shared/gumyo/lib/list-query'
import { BarButton } from '@shared/ui/bar-button'
import { BottomBar } from '@shared/ui/bottom-bar'
import { formatCount } from '@shared/ui/format-count'
import { PlainText } from '@shared/ui/plain-text'
import { Section } from '@shared/ui/section'
import { Timestamp } from '@shared/ui/timestamp'
import { getMessageAuthor } from '@widgets/gumyo/message-workspace/get-message-author'
import { createMessageListHref, type MessageListAddress } from '@widgets/gumyo/message-workspace/message-list-query'
import { MessageOriginal } from '@widgets/gumyo/message-workspace/message-original'
import { MessageReactions } from '@widgets/gumyo/message-workspace/message-reactions.client'
import type { MessageNeighbors } from '@widgets/gumyo/message-workspace/read-message-neighbors'
import { useMessageDelete } from '@widgets/gumyo/message-workspace/use-message-delete'

type MessageDetailProps = {
    message: AdminMessageDetail
    /** Images of the message from `toAttachmentImages`. */
    images: readonly AttachmentImage[]
    /** Conditions of the list next to the message. */
    query: MessageListAddress
    neighbors: MessageNeighbors
    /** Whether the viewer has `message:delete`. */
    canDelete: boolean
    /** Whether the viewer has `message:write`. */
    canRestore: boolean
    /** Whether the viewer has `user:get`. */
    canOpenUsers: boolean
}

/**
 * Open message with its images, the message it refers to, and the people who reacted.
 * The last known neighbors stay when a deletion takes the message out of the list.
 */
export const MessageDetail: FC<MessageDetailProps> = ({ message, images, query, neighbors, canDelete, canRestore, canOpenUsers }) => {
    const [kept, setKept] = useState<{ key: string; neighbors: MessageNeighbors } | null>(null)

    const { remove, restore, isBusy } = useMessageDelete({ canRestore })

    const key = `${message.id}${createListSearch({ ...query, page: 1 })}`
    const shownNeighbors = neighbors.position === null && kept?.key === key ? kept.neighbors : neighbors
    if (neighbors.position !== null && kept?.neighbors !== neighbors) setKept({ key, neighbors })

    const isDeleted = message.deletedAt !== null
    const canChange = isDeleted ? canRestore : canDelete

    return (
        <SplitPane
            label='메시지 본문'
            title={getMessageAuthor(message)}
            titleTag='h2'
            count={isDeleted ? <StatusBadge tone='danger' label='삭제됨' /> : undefined}
            back={{ href: createMessageListHref(query), label: '메시지 목록으로' }}
            scrollKey={message.id}
            end={
                canChange ? (
                    <BarButton
                        label={isDeleted ? '되살리기' : '삭제'}
                        icon={isDeleted ? <RotateCcw /> : <Trash2 />}
                        isBusy={isBusy}
                        onClick={() => (isDeleted ? restore : remove)(message.id)}
                    />
                ) : undefined
            }
            bottom={
                <BottomBar
                    status={
                        shownNeighbors.position ? (
                            <span className='font-mono text-2xs whitespace-nowrap text-muted-foreground tabular-nums md:hidden'>
                                {formatCount(shownNeighbors.position.index)} / {formatCount(shownNeighbors.position.total)}
                            </span>
                        ) : undefined
                    }
                    actions={<NeighborNav {...shownNeighbors} />}
                />
            }>
            <div className='flex flex-col gap-3 border-b border-border bg-card p-3.5'>
                <div className='flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1 text-2xs text-muted-foreground'>
                    <Timestamp value={message.createdAt} />
                    <UserCell userId={message.userId} email={message.userEmail} canOpenUsers={canOpenUsers} />
                </div>
                <PlainText className='text-sm leading-6'>{message.body.trim() || EMPTY_BODY_LABEL}</PlainText>
            </div>
            {images.length > 0 ? (
                <Section title='그림' count={images.length} countUnit='개' contentClassName='p-3.5'>
                    <AttachmentImages label='메시지의 그림' openLabel='{name} 크게 보기' fallbackLabel='그림을 불러오지 못했습니다' images={images} />
                </Section>
            ) : null}
            <MessageOriginal message={message} query={query} />
            <MessageReactions title='좋아요' count={message.likeCount} reactions={message.likes} canOpenUsers={canOpenUsers} />
            <MessageReactions title='북마크' count={message.bookmarkCount} reactions={message.bookmarks} canOpenUsers={canOpenUsers} />
        </SplitPane>
    )
}
