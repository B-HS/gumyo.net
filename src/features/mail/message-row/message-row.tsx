'use client'

import { Archive, Folder, Mail, MailOpen, Paperclip, Reply, Star, Trash2 } from 'lucide-react'
import { useLocale, useTranslations } from 'next-intl'
import type { FC, PointerEvent, ReactNode } from 'react'
import { Button, type ButtonProps } from '@sharpening/core/components/button'
import { Checkbox } from '@sharpening/core/components/checkbox'
import { ContextMenu, ContextMenuContent, ContextMenuItem, ContextMenuSeparator, ContextMenuTrigger } from '@sharpening/core/components/context-menu'
import { Spinner } from '@sharpening/core/components/spinner'
import { Tooltip, TooltipContent, TooltipTrigger } from '@sharpening/core/components/tooltip'
import { cn } from '@sharpening/core/lib/cn'
import { getSenderName } from '@entities/mailbox/get-sender-name'
import type { MailboxFolder, MailboxMessage } from '@entities/mailbox/mailbox.schema'
import { HighlightText } from '@shared/ui/highlight-text'
import { useLongPress } from '@shared/mail/hooks/use-long-press'
import { useSwipeActions } from '@shared/mail/hooks/use-swipe-actions'
import { formatRelativeTime } from '@shared/mail/lib/format-date'
import { sanitizeSnippet } from '@shared/mail/lib/sanitize-snippet'
import { ContextMenuSub, ContextMenuSubContent, ContextMenuSubTrigger } from '@shared/mail/ui/context-menu-sub'

const DESTRUCTIVE_MENU_ITEM_CLASS = 'text-destructive focus:bg-destructive/10 focus:text-destructive'
const HIDDEN_WHILE_ROW_ACTIONS_CLASS = 'group-hover:invisible [@media(hover:hover)]:group-has-[:focus-visible]:invisible'
const PRIMARY_BUTTON = 0
const ALWAYS_SHOWN_ROW_ACTION_COUNT = 2
const MAX_STACKED_ROW_ACTIONS_WITH_SNIPPET = 3
const MAX_STACKED_ROW_ACTIONS_WITHOUT_SNIPPET = 2
const ROW_ACTION_GRID_ROWS_CLASS: Record<number, string> = {
    2: 'grid-rows-[repeat(2,auto)]',
    3: 'grid-rows-[repeat(3,auto)]',
}

export type MessageRowProps = {
    message: MailboxMessage
    isSelected: boolean
    onSelect: (message: MailboxMessage) => void
    onStar: (message: MailboxMessage) => void
    isSelectionMode?: boolean
    isChecked?: boolean
    onToggleSelect?: (messageId: number) => void
    onLongPress?: (messageId: number) => void
    onReply?: (message: MailboxMessage) => void
    onMarkReadToggle?: (message: MailboxMessage) => void
    onArchive?: (message: MailboxMessage) => void
    onDelete?: (message: MailboxMessage) => void
    onMove?: (message: MailboxMessage, folder: MailboxFolder) => void
    moveTargets?: MailboxFolder[]
    isActionPending?: boolean
    hasContextMenu?: boolean
    isSwipeable?: boolean
    highlightQuery?: string
    isLastRow?: boolean
}

/** One message of the list. Both the hover strip and the context menu need `onMarkReadToggle`; swiping also needs `onArchive` or `onDelete`. */
export const MessageRow: FC<MessageRowProps> = ({
    message,
    isSelected,
    onSelect,
    onStar,
    isSelectionMode,
    isChecked,
    onToggleSelect,
    onLongPress,
    onReply,
    onMarkReadToggle,
    onArchive,
    onDelete,
    onMove,
    moveTargets,
    isActionPending,
    hasContextMenu = true,
    isSwipeable = false,
    highlightQuery,
    isLastRow = false,
}) => {
    const t = useTranslations('mail')
    const tc = useTranslations('common')
    const locale = useLocale()
    const senderName = getSenderName(message) ?? t('unknownSender')
    const subject = message.subject ?? t('noSubject')
    const date = message.receivedAt ?? message.sentAt
    const isUnread = !message.isRead
    const snippetText = message.snippet ? sanitizeSnippet(message.snippet) : ''
    const starLabel = message.isStarred ? t('unstar') : t('star')
    const readToggleLabel = isUnread ? t('markRead') : t('markUnread')
    const ReadToggleIcon = isUnread ? MailOpen : Mail
    const SwipeLeftIcon = onArchive ? Archive : Trash2
    const rowLabel = t('messageRowLabel', { sender: senderName, subject, state: isUnread ? 'unread' : 'read' })

    const hasRowActions = !isSelectionMode && !!onMarkReadToggle
    const rowActionCount = ALWAYS_SHOWN_ROW_ACTION_COUNT + Number(!!onArchive) + Number(!!onDelete)
    const maxStackedRowActions = snippetText ? MAX_STACKED_ROW_ACTIONS_WITH_SNIPPET : MAX_STACKED_ROW_ACTIONS_WITHOUT_SNIPPET
    const rowActionGridRows = Math.ceil(rowActionCount / Math.ceil(rowActionCount / maxStackedRowActions))
    const isContextMenuShown = hasContextMenu && hasRowActions
    const isSwipeEnabled = isSwipeable && !isSelectionMode && !!onMarkReadToggle && (!!onArchive || !!onDelete)

    const handleLongPress = () => {
        onLongPress?.(message.id)
    }

    const handleSwipeLeft = () => {
        if (onArchive) onArchive(message)
        else onDelete?.(message)
    }

    const longPress = useLongPress({ onLongPress: handleLongPress })
    const swipe = useSwipeActions({
        enabled: isSwipeEnabled,
        onSwipeRight: () => onMarkReadToggle?.(message),
        onSwipeLeft: handleSwipeLeft,
    })

    const handleClick = () => {
        const shouldIgnoreLongPress = longPress.shouldIgnoreClick()
        const shouldIgnoreSwipe = swipe.shouldIgnoreClick()
        if (shouldIgnoreLongPress || shouldIgnoreSwipe) return
        if (isSelectionMode) {
            onToggleSelect?.(message.id)
            return
        }
        onSelect(message)
    }

    const handlePointerDown = (event: PointerEvent<HTMLDivElement>) => {
        swipe.onPointerDown(event)
        if (event.button === PRIMARY_BUTTON) longPress.onPointerDown(event)
    }

    const handlePointerMove = (event: PointerEvent<HTMLDivElement>) => {
        if (isSwipeEnabled) swipe.onPointerMove(event)
        longPress.onPointerMove(event)
    }

    const handlePointerEnd = () => {
        swipe.onPointerUp()
        longPress.onPointerUp()
    }

    const renderRowAction = (label: string, icon: ReactNode, onClick: () => void, buttonProps?: Pick<ButtonProps, 'className' | 'aria-pressed'>) => (
        <Tooltip>
            <TooltipTrigger asChild>
                <Button
                    variant='ghost'
                    size='icon-xs'
                    aria-label={label}
                    aria-pressed={buttonProps?.['aria-pressed']}
                    className={buttonProps?.className}
                    onClick={onClick}>
                    {icon}
                </Button>
            </TooltipTrigger>
            <TooltipContent side='left'>{label}</TooltipContent>
        </Tooltip>
    )

    const starIcon = (
        <Star
            aria-hidden='true'
            fill={message.isStarred ? 'currentColor' : 'none'}
            className={message.isStarred ? 'text-signal' : 'text-muted-foreground'}
        />
    )

    const row = (
        <div
            data-selected={isSelected}
            data-unread={isUnread}
            className={cn(
                'group relative flex w-full gap-3 border-b border-border py-2.5 ps-3 pe-3 select-none',
                isSwipeEnabled && 'touch-pan-y',
                isLastRow && 'border-b-0',
                isSelected && 'bg-muted',
                !isSelected && isChecked && 'bg-muted/40',
                !isSelected && !isChecked && 'bg-card hover:bg-[color-mix(in_oklab,var(--sp-muted)_60%,var(--sp-card))]',
            )}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerEnd}
            onPointerLeave={handlePointerEnd}
            onPointerCancel={handlePointerEnd}>
            <button
                type='button'
                aria-label={rowLabel}
                aria-current={isSelected ? 'true' : undefined}
                onClick={handleClick}
                className='absolute inset-0 focus-visible:-outline-offset-1'
            />
            <div className='flex h-5 w-4 shrink-0 items-center justify-center'>
                {isSelectionMode && (
                    <Checkbox
                        checked={isChecked}
                        aria-label={t('selectMessage', { sender: senderName })}
                        onCheckedChange={() => onToggleSelect?.(message.id)}
                        className='relative z-10'
                    />
                )}
                {!isSelectionMode && isUnread && <span aria-hidden='true' data-slot='unread-indicator' className='size-1.5 bg-primary' />}
            </div>
            <div className='pointer-events-none flex min-w-0 flex-1 flex-col gap-0.5'>
                <div className='flex h-5 items-center gap-2'>
                    <span className={cn('min-w-0 flex-1 truncate text-sm leading-5', isUnread ? 'font-semibold' : 'font-normal')}>
                        <HighlightText text={senderName} query={highlightQuery} />
                    </span>
                    {date && (
                        <time
                            dateTime={date}
                            className={cn(
                                'shrink-0 text-2xs leading-5 text-muted-foreground tabular-nums',
                                hasRowActions && HIDDEN_WHILE_ROW_ACTIONS_CLASS,
                            )}>
                            {formatRelativeTime(date, locale)}
                        </time>
                    )}
                </div>
                <div className='flex h-4 items-center gap-2'>
                    <span className={cn('min-w-0 flex-1 truncate text-xs leading-4 text-foreground', isUnread ? 'font-semibold' : 'font-normal')}>
                        <HighlightText text={subject} query={highlightQuery} />
                    </span>
                    {message.hasAttachments && (
                        <Paperclip role='img' aria-label={t('search.filterHasAttachment')} className='size-3.5 shrink-0 text-muted-foreground' />
                    )}
                </div>
                {snippetText && (
                    <p className='h-4 truncate text-2xs leading-4 text-muted-foreground'>
                        <HighlightText text={snippetText} query={highlightQuery} />
                    </p>
                )}
            </div>
            <Button
                variant='ghost'
                size='icon-xs'
                aria-label={starLabel}
                aria-pressed={message.isStarred}
                className={cn('relative z-10 self-end', hasRowActions && HIDDEN_WHILE_ROW_ACTIONS_CLASS)}
                onClick={() => onStar(message)}>
                {starIcon}
            </Button>
            {hasRowActions && (
                <div
                    data-slot='row-actions'
                    className={cn(
                        'pointer-events-none absolute inset-y-0 inset-e-0 z-10 grid grid-flow-col place-content-center border-s border-border px-1 opacity-0 group-hover:pointer-events-auto group-hover:opacity-100 group-has-[:focus-visible]:pointer-events-auto group-has-[:focus-visible]:opacity-100 [@media(hover:none)]:!hidden',
                        ROW_ACTION_GRID_ROWS_CLASS[rowActionGridRows],
                        isSelected ? 'bg-muted' : 'bg-card group-hover:bg-[color-mix(in_oklab,var(--sp-muted)_60%,var(--sp-card))]',
                    )}>
                    {isActionPending ? (
                        <Spinner label={tc('loading')} className='mx-2 size-3.5' />
                    ) : (
                        <>
                            {renderRowAction(starLabel, starIcon, () => onStar(message), { 'aria-pressed': message.isStarred })}
                            {renderRowAction(readToggleLabel, <ReadToggleIcon aria-hidden='true' />, () => onMarkReadToggle?.(message))}
                            {onArchive && renderRowAction(t('archiveAction'), <Archive aria-hidden='true' />, () => onArchive(message))}
                            {onDelete &&
                                renderRowAction(tc('delete'), <Trash2 aria-hidden='true' />, () => onDelete(message), {
                                    className: 'text-destructive hover:text-destructive',
                                })}
                        </>
                    )}
                </div>
            )}
        </div>
    )

    if (isSwipeEnabled) {
        return (
            <div className='relative overflow-hidden'>
                <div aria-hidden='true' className='pointer-events-none absolute inset-0 flex items-stretch justify-between'>
                    <div
                        className={cn(
                            'flex items-center gap-2 bg-primary px-5 text-xs font-medium text-primary-foreground transition-opacity',
                            swipe.direction === 'right' ? 'opacity-100' : 'opacity-0',
                        )}>
                        <ReadToggleIcon className='size-4' />
                        <span>{readToggleLabel}</span>
                    </div>
                    <div
                        className={cn(
                            'flex items-center gap-2 px-5 text-xs font-medium transition-opacity',
                            onArchive ? 'bg-secondary text-secondary-foreground' : 'bg-destructive text-destructive-foreground',
                            swipe.direction === 'left' ? 'opacity-100' : 'opacity-0',
                        )}>
                        <span>{onArchive ? t('archiveAction') : tc('delete')}</span>
                        <SwipeLeftIcon className='size-4' />
                    </div>
                </div>
                <div
                    className={cn('relative bg-card', swipe.offset === 0 && 'transition-transform duration-200 ease-standard')}
                    style={{ transform: `translateX(${swipe.offset}px)` }}>
                    {row}
                </div>
            </div>
        )
    }

    if (!isContextMenuShown) return row

    return (
        <ContextMenu>
            <ContextMenuTrigger asChild>{row}</ContextMenuTrigger>
            <ContextMenuContent className='w-52'>
                {onReply && (
                    <ContextMenuItem onSelect={() => onReply(message)}>
                        <Reply aria-hidden='true' />
                        {t('reply')}
                    </ContextMenuItem>
                )}
                <ContextMenuItem onSelect={() => onStar(message)}>
                    <Star aria-hidden='true' fill={message.isStarred ? 'currentColor' : 'none'} />
                    {starLabel}
                </ContextMenuItem>
                <ContextMenuItem onSelect={() => onMarkReadToggle?.(message)}>
                    <ReadToggleIcon aria-hidden='true' />
                    {readToggleLabel}
                </ContextMenuItem>
                {onMove && moveTargets && moveTargets.length > 0 && (
                    <ContextMenuSub>
                        <ContextMenuSubTrigger>
                            <Folder aria-hidden='true' />
                            {t('moveToFolder')}
                        </ContextMenuSubTrigger>
                        <ContextMenuSubContent className='max-h-72 overflow-y-auto'>
                            {moveTargets.map((folder) => (
                                <ContextMenuItem key={folder.id} onSelect={() => onMove(message, folder)}>
                                    <Folder aria-hidden='true' />
                                    <span className='min-w-0 truncate leading-normal'>{folder.name}</span>
                                </ContextMenuItem>
                            ))}
                        </ContextMenuSubContent>
                    </ContextMenuSub>
                )}
                {onDelete && (
                    <>
                        <ContextMenuSeparator />
                        <ContextMenuItem className={DESTRUCTIVE_MENU_ITEM_CLASS} onSelect={() => onDelete(message)}>
                            <Trash2 aria-hidden='true' />
                            {tc('delete')}
                        </ContextMenuItem>
                    </>
                )}
            </ContextMenuContent>
        </ContextMenu>
    )
}
