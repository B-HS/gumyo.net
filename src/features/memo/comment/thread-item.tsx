'use client'

import { Check, Ellipsis, Link2, PenLine, RotateCcw, Trash2 } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { type FC, useEffect, useRef, useState } from 'react'
import { Button } from '@sharpening/core/components/button'
import { cn } from '@sharpening/core/lib/cn'
import type { MemoPerson } from '@entities/memo/access/access.schema'
import { canEdit, hasRole } from '@entities/memo/access/page-rights'
import type { MemoComment, MemoThread } from '@entities/memo/comment/comment.schema'
import type { MemoPage } from '@entities/memo/page/page.schema'
import { CommentBox } from '@features/memo/comment/comment-box'
import { CommentText } from '@features/memo/comment/comment-text'
import { ReactionBar } from '@features/memo/comment/reaction-bar'
import { SuggestionView } from '@features/memo/comment/suggestion-view'
import { useCommentCommands } from '@features/memo/comment/use-comment-commands'
import { useMe } from '@features/memo/database/use-me'
import { MemoTime } from '@features/memo/memo-time/memo-time'
import { copyText } from '@shared/lib/copy-text'
import { createThreadHref } from '@shared/memo/lib/memo-route'
import { ActionMenu, type ActionMenuItem } from '@shared/ui/action-menu'
import { BusyButton } from '@shared/ui/busy-button'
import { UserAvatar } from '@shared/ui/user-avatar'

type ThreadItemProps = {
    page: MemoPage
    thread: MemoThread
    people: readonly MemoPerson[]
    today: string
    isActive: boolean
    /** What it is about, in the words of the text. */
    placeText: string | null
    /** The text is still there. */
    hasText: boolean
    onOpen: () => void
}

/** One conversation: what it is about, what was said, and a box for an answer. */
export const ThreadItem: FC<ThreadItemProps> = ({ page, thread, people, today, isActive, placeText, hasText, onOpen }) => {
    const itemRef = useRef<HTMLLIElement>(null)
    const [editingId, setEditingId] = useState<string | null>(null)
    const [isAnswering, setIsAnswering] = useState(false)
    const [busyKey, setBusyKey] = useState<string | null>(null)

    const t = useTranslations('memo')
    const me = useMe()
    const { reply, change, react, resolve, answerSuggestion, removeComment, removeThread } = useCommentCommands(page.id)

    const { id, blockId, propertyId, suggestion, outcome, author, resolvedAt, comments } = thread
    const isResolved = resolvedAt !== null
    const canTalk = hasRole(page, 'commenter')
    const canManage = hasRole(page, 'manager')
    const filesPageId = canEdit(page) ? page.id : null
    const isMine = author !== null && author.id === me
    const isWaiting = suggestion != null && outcome == null && !isResolved

    useEffect(() => {
        if (isActive) itemRef.current?.scrollIntoView({ block: 'nearest' })
    }, [isActive])

    const run = async (key: string, task: () => Promise<boolean>) => {
        setBusyKey(key)
        await task()
        setBusyKey(null)
    }

    const getPlace = () => {
        if (suggestion != null) return t(`comment.suggested.${suggestion.type}`)
        if (placeText !== null) return placeText
        if (propertyId != null) return t('comment.onProperty')
        return t(blockId == null ? 'comment.onPage' : 'comment.onBlock')
    }

    const listThreadActions = (): ActionMenuItem[] => [
        {
            key: 'link',
            label: t('comment.copyLink'),
            icon: <Link2 />,
            onSelect: () =>
                void copyText(`${window.location.origin}${createThreadHref(page.id, { type: 'all' }, id)}`, {
                    success: t('comment.linkCopied'),
                    error: t('askCopyFailed'),
                }),
        },
        ...(canTalk && (isMine || canManage)
            ? [
                  {
                      key: 'remove',
                      label: t('comment.removeThread'),
                      icon: <Trash2 />,
                      isDestructive: true,
                      onSelect: () => void run('remove', () => removeThread(id)),
                  },
              ]
            : []),
    ]

    const renderComment = (comment: MemoComment) => {
        const { id: commentId, author: writer, text, reactions, editedAt, createdAt } = comment
        const name = writer?.name ?? t('database.somebody')
        const isOwn = writer !== null && writer.id === me
        const actions: ActionMenuItem[] = [
            ...(isOwn ? [{ key: 'edit', label: t('comment.edit'), icon: <PenLine />, onSelect: () => setEditingId(commentId) }] : []),
            ...(isOwn || canManage
                ? [
                      {
                          key: 'remove',
                          label: t('comment.remove'),
                          icon: <Trash2 />,
                          isDestructive: true,
                          onSelect: () => void run(commentId, () => removeComment(id, commentId)),
                      },
                  ]
                : []),
        ]

        return (
            <li key={commentId} data-slot='memo-comment' className='flex min-w-0 gap-2.5'>
                <UserAvatar size={24} name={name} avatarUrl={writer?.image ?? null} />
                <div className='flex min-w-0 flex-1 flex-col gap-1'>
                    <div className='flex min-h-6 min-w-0 items-center gap-2'>
                        <span className='truncate text-xs leading-normal font-semibold'>{name}</span>
                        <MemoTime value={createdAt} today={today} />
                        {editedAt === null ? null : (
                            <span className='shrink-0 text-2xs leading-normal text-muted-foreground'>{t('comment.edited')}</span>
                        )}
                        {canTalk && actions.length > 0 && editingId !== commentId ? (
                            <ActionMenu
                                trigger={
                                    <Button
                                        type='button'
                                        variant='ghost'
                                        size='icon-xs'
                                        aria-label={t('comment.menu', { name })}
                                        className='ms-auto text-muted-foreground'>
                                        <Ellipsis aria-hidden='true' />
                                    </Button>
                                }
                                items={actions}
                            />
                        ) : null}
                    </div>
                    {editingId === commentId ? (
                        <CommentBox
                            isAutoFocused
                            label={t('comment.edit')}
                            placeholder={t('comment.placeholder')}
                            submitLabel={t('comment.save')}
                            people={people}
                            filesPageId={filesPageId}
                            initialText={text}
                            onCancel={() => setEditingId(null)}
                            onSubmit={async (next) => {
                                const isDone = next === text || (await change(commentId, next))
                                if (isDone) setEditingId(null)
                                return isDone
                            }}
                        />
                    ) : (
                        <>
                            <CommentText text={text} />
                            <ReactionBar
                                reactions={reactions}
                                userId={me}
                                isEditable={canTalk && !isResolved}
                                onReact={(emoji, isGiven) => void react(commentId, emoji, isGiven)}
                            />
                        </>
                    )}
                </div>
            </li>
        )
    }

    const renderAnswer = () => {
        if (!canTalk || isResolved) return null
        if (!isAnswering)
            return (
                <Button
                    type='button'
                    variant='ghost'
                    size='xs'
                    className='-ms-2 self-start text-muted-foreground'
                    onClick={() => setIsAnswering(true)}>
                    {t('comment.reply')}
                </Button>
            )
        return (
            <CommentBox
                isAutoFocused
                label={t('comment.reply')}
                placeholder={t(people.length > 0 ? 'comment.placeholderPeople' : 'comment.placeholder')}
                submitLabel={t('comment.reply')}
                people={people}
                filesPageId={filesPageId}
                onCancel={() => setIsAnswering(false)}
                onSubmit={async (text) => {
                    const isDone = await reply(id, { id: crypto.randomUUID(), text })
                    if (isDone) setIsAnswering(false)
                    return isDone
                }}
            />
        )
    }

    return (
        <li
            ref={itemRef}
            data-slot='memo-thread'
            aria-current={isActive ? 'true' : undefined}
            className={cn('flex min-w-0 flex-col gap-3 border-b border-border p-3.5', isActive ? 'bg-foreground/5' : 'bg-card')}>
            <div className='flex min-w-0 items-start gap-1'>
                <button
                    type='button'
                    onClick={onOpen}
                    className='my-1 min-w-0 flex-1 border-s-2 border-signal ps-2 text-start text-2xs leading-4 text-muted-foreground outline-none hover:text-foreground focus-visible:outline-1 focus-visible:outline-ring'>
                    <span className='line-clamp-2 wrap-anywhere'>{getPlace()}</span>
                    {hasText ? null : <span className='block'>{t('comment.textGone')}</span>}
                </button>
                {canTalk && !isWaiting && outcome !== 'accepted' ? (
                    <Button
                        type='button'
                        variant='ghost'
                        size='icon-xs'
                        aria-label={t(isResolved ? 'comment.reopen' : 'comment.resolve')}
                        disabled={busyKey !== null}
                        onClick={() => void run('resolve', () => resolve(id, !isResolved))}
                        className='text-muted-foreground'>
                        {isResolved ? <RotateCcw aria-hidden='true' /> : <Check aria-hidden='true' />}
                    </Button>
                ) : null}
                <ActionMenu
                    trigger={
                        <Button type='button' variant='ghost' size='icon-xs' aria-label={t('comment.threadMenu')} className='text-muted-foreground'>
                            <Ellipsis aria-hidden='true' />
                        </Button>
                    }
                    items={listThreadActions()}
                />
            </div>
            {suggestion == null ? null : <SuggestionView suggestion={suggestion} />}
            {suggestion != null && comments.length === 0 ? (
                <p className='flex items-center gap-2 text-2xs leading-4 text-muted-foreground'>
                    <span className='truncate'>{author?.name ?? t('database.somebody')}</span>
                    <MemoTime value={thread.createdAt} today={today} />
                </p>
            ) : null}
            {comments.length > 0 ? <ul className='flex min-w-0 flex-col gap-3'>{comments.map(renderComment)}</ul> : null}
            {isWaiting && (canEdit(page) || isMine) ? (
                <div className='flex items-center gap-2'>
                    {canEdit(page) ? (
                        <BusyButton
                            isBusy={busyKey === 'accepted'}
                            disabled={busyKey !== null}
                            onClick={() => void run('accepted', () => answerSuggestion(id, 'accepted'))}>
                            {t('comment.accept')}
                        </BusyButton>
                    ) : null}
                    <BusyButton
                        variant='outline'
                        isBusy={busyKey === 'rejected'}
                        disabled={busyKey !== null}
                        onClick={() => void run('rejected', () => answerSuggestion(id, 'rejected'))}>
                        {t(canEdit(page) ? 'comment.reject' : 'comment.withdraw')}
                    </BusyButton>
                </div>
            ) : null}
            {outcome == null ? null : <p className='text-2xs leading-4 text-muted-foreground'>{t(`comment.${outcome}`)}</p>}
            {renderAnswer()}
        </li>
    )
}
