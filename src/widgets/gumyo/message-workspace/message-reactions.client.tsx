'use client'

import { type FC, useId } from 'react'
import { Collapsible, CollapsibleContent } from '@sharpening/core/components/collapsible'
import type { AdminMessageDetail } from '@entities/blog-message/blog-message.schema'
import { CollapsibleBar } from '@shared/ui/collapsible-bar'
import { CountText } from '@shared/ui/count-text'
import { formatCount } from '@shared/ui/format-count'
import { ListRow } from '@shared/ui/list-row'
import { RowList } from '@shared/ui/row-list'
import { Timestamp } from '@shared/ui/timestamp'
import { getMessageAuthor } from '@widgets/gumyo/message-workspace/get-message-author'

type MessageReactionsProps = {
    title: string
    count: number
    /** Latest people only. The hub sends up to 100 of them. */
    reactions: AdminMessageDetail['likes']
    /** Whether the viewer has `user:get`. */
    canOpenUsers: boolean
}

/** People who liked or bookmarked a message, folded until it is pressed. */
export const MessageReactions: FC<MessageReactionsProps> = ({ title, count, reactions, canOpenUsers }) => {
    const titleId = useId()

    const isEmpty = reactions.length === 0

    return (
        <Collapsible asChild>
            <section aria-labelledby={titleId} className='flex shrink-0 flex-col border-b border-border bg-card'>
                <h2>
                    <CollapsibleBar disabled={isEmpty}>
                        <span id={titleId} className='truncate'>
                            {title}
                        </span>
                        <CountText value={count} unit='명' />
                    </CollapsibleBar>
                </h2>
                <CollapsibleContent>
                    {count > reactions.length ? (
                        <p className='border-t border-border px-3.5 py-2 text-2xs leading-normal text-muted-foreground'>
                            최근 {formatCount(reactions.length)}명만 보입니다.
                        </p>
                    ) : null}
                    <RowList labelledBy={titleId} hasClosingLine={false} className='border-t border-border'>
                        {reactions.map((reaction) => (
                            <ListRow
                                key={reaction.userId}
                                title={getMessageAuthor(reaction)}
                                href={canOpenUsers ? `/admin/users/${encodeURIComponent(reaction.userId)}` : undefined}
                                prefetch={false}
                                trailing={<Timestamp value={reaction.createdAt} />}
                            />
                        ))}
                    </RowList>
                </CollapsibleContent>
            </section>
        </Collapsible>
    )
}
