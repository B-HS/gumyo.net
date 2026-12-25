'use client'

import { ChevronDown } from 'lucide-react'
import { type FC, useId } from 'react'
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@sharpening/core/components/collapsible'
import type { AdminMessageDetail } from '@entities/blog-message/blog-message.schema'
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
                <h2 className='flex h-9'>
                    <CollapsibleTrigger
                        disabled={isEmpty}
                        className='flex min-w-0 flex-1 items-center gap-2.5 px-3.5 text-start enabled:hover:bg-muted/45 focus-visible:-outline-offset-1'>
                        <span id={titleId} className='truncate text-xs leading-normal font-semibold text-foreground'>
                            {title}
                        </span>
                        <CountText value={count} unit='명' />
                        {isEmpty ? null : <ChevronDown aria-hidden='true' className='ms-auto size-3.5 shrink-0 text-muted-foreground' />}
                    </CollapsibleTrigger>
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
