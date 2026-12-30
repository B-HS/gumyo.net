'use client'

import { MessageSquare } from 'lucide-react'
import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import { Button } from '@sharpening/core/components/button'
import { cn } from '@sharpening/core/lib/cn'
import type { MemoProperty } from '@entities/memo/database/database.schema'
import type { PropertyTalk } from '@features/memo/comment/property-talk.type'

type PropertyTalkButtonProps = { property: MemoProperty; talk: PropertyTalk }

/** Leads to what people say about one property of a row. Without a word it only shows where the pointer is, and a press begins one. */
export const PropertyTalkButton: FC<PropertyTalkButtonProps> = ({ property: { id, name }, talk: { threads, onOpen, onStart } }) => {
    const t = useTranslations('memo')
    const [first, ...others] = threads.filter(({ propertyId }) => propertyId === id)
    if (first === undefined && onStart === undefined) return null
    const count = first === undefined ? 0 : others.length + 1

    return (
        <Button
            type='button'
            variant='ghost'
            size='xs'
            aria-label={count === 0 ? t('comment.onPropertyOf', { name }) : t('comment.propertyCount', { name, count })}
            onClick={() => (first === undefined ? onStart?.({ blockId: null, anchor: null, propertyId: id }) : onOpen(first.id))}
            className={cn(
                'shrink-0 self-center px-1.5 text-muted-foreground',
                count === 0 && 'opacity-0 group-focus-within/property:opacity-100 group-hover/property:opacity-100 pointer-coarse:opacity-100',
            )}>
            <MessageSquare aria-hidden='true' className={cn(count > 0 && 'text-signal')} />
            {count === 0 ? null : <span className='font-mono text-2xs tabular-nums'>{count}</span>}
        </Button>
    )
}
