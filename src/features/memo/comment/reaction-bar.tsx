'use client'

import { SmilePlus } from 'lucide-react'
import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import { Button } from '@sharpening/core/components/button'
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@sharpening/core/components/dropdown-menu'
import { cn } from '@sharpening/core/lib/cn'
import type { MemoReaction } from '@entities/memo/comment/comment.schema'
import { REACTIONS } from '@features/memo/comment/reaction.constant'

type ReactionBarProps = {
    reactions: readonly MemoReaction[]
    /** The user, whose own reactions a press takes back. */
    userId: string | null
    isEditable: boolean
    onReact: (emoji: string, isGiven: boolean) => void
}

/** What people gave a comment, and a button to give something. */
export const ReactionBar: FC<ReactionBarProps> = ({ reactions, userId, isEditable, onReact }) => {
    const t = useTranslations('memo')

    const isGivenBy = ({ people }: MemoReaction) => people.some((person) => person !== null && person.id === userId)
    const given = reactions.filter(isGivenBy).map(({ emoji }) => emoji)
    if (reactions.length === 0 && !isEditable) return null

    return (
        <div data-slot='reaction-bar' className='flex flex-wrap items-center gap-1'>
            {reactions.map((reaction) => {
                const { emoji, people } = reaction
                const isMine = isGivenBy(reaction)
                return (
                    <Button
                        key={emoji}
                        type='button'
                        variant='outline'
                        size='xs'
                        aria-pressed={isMine}
                        aria-label={t('comment.reactionOf', { emoji, count: people.length })}
                        title={people.map((person) => person?.name ?? t('database.somebody')).join(', ')}
                        disabled={!isEditable}
                        onClick={() => onReact(emoji, !isMine)}
                        className={cn('gap-1 px-1.5 disabled:opacity-100', isMine && 'border-foreground bg-muted')}>
                        <span aria-hidden='true'>{emoji}</span>
                        <span className='font-mono text-2xs tabular-nums'>{people.length}</span>
                    </Button>
                )
            })}
            {isEditable ? (
                <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                        <Button
                            type='button'
                            variant='ghost'
                            size='icon-xs'
                            aria-label={t('comment.react')}
                            className={cn('text-muted-foreground', reactions.length === 0 && '-ms-1.5')}>
                            <SmilePlus aria-hidden='true' />
                        </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align='start' className='flex min-w-0 p-1'>
                        {REACTIONS.map((emoji) => (
                            <DropdownMenuItem
                                key={emoji}
                                onSelect={() => onReact(emoji, !given.includes(emoji))}
                                className={cn('size-8 justify-center p-0 text-base', given.includes(emoji) && 'bg-muted')}>
                                {emoji}
                            </DropdownMenuItem>
                        ))}
                    </DropdownMenuContent>
                </DropdownMenu>
            ) : null}
        </div>
    )
}
