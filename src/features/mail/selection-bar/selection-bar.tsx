'use client'

import { Ellipsis, Folder, Mail, MailOpen, Star, Trash2, X } from 'lucide-react'
import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import { Checkbox } from '@sharpening/core/components/checkbox'
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuGroup,
    DropdownMenuItem,
    DropdownMenuLabel,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from '@sharpening/core/components/dropdown-menu'
import { Spinner } from '@sharpening/core/components/spinner'
import { cn } from '@sharpening/core/lib/cn'
import type { MailboxFolder } from '@entities/mailbox/mailbox.schema'
import { getMoveTargets } from '@features/mail/folder-label/folder-label'
import { MoveMenu } from '@features/mail/move-menu/move-menu'
import { MoveMenuItems } from '@features/mail/move-menu/move-menu-items'
import { useIsCompact } from '@shared/mail/hooks/use-is-compact'
import { BarIconButton } from '@shared/ui/bar-icon-button'
import { DropdownMenuSub, DropdownMenuSubContent, DropdownMenuSubTrigger } from '@shared/ui/dropdown-menu-sub'
import { ScrollFrame } from '@shared/ui/scroll-frame.client'

const CELL_CLASS = 'text-foreground'
const WIDE_CELL_CLASS = 'hidden text-foreground @sm:inline-flex'

export type SelectionBarProps = {
    selectedCount: number
    totalCount: number
    folders: MailboxFolder[]
    currentFolderId?: number
    onClear: () => void
    onSelectAll: () => void
    onMarkRead: () => void
    onMarkUnread: () => void
    onStar: () => void
    onUnstar: () => void
    onMove: (folder: MailboxFolder) => void
    onDelete: () => void
    isBusy?: boolean
    isSelectAllFocused?: boolean
}

/** Bar over the mail list with the actions for the selected messages. On a narrow pane, starring and moving go into the last menu. */
export const SelectionBar: FC<SelectionBarProps> = ({
    selectedCount,
    totalCount,
    folders,
    currentFolderId,
    onClear,
    onSelectAll,
    onMarkRead,
    onMarkUnread,
    onStar,
    onUnstar,
    onMove,
    onDelete,
    isBusy = false,
    isSelectAllFocused = false,
}) => {
    const t = useTranslations()
    const isCompact = useIsCompact()

    const isAllSelected = selectedCount >= totalCount
    const moveTargets = getMoveTargets(folders, currentFolderId)
    const hasMoveTargets = moveTargets.length > 0

    const getCheckState = () => {
        if (selectedCount === 0) return false
        return isAllSelected || 'indeterminate'
    }

    const moveItems = <MoveMenuItems targets={moveTargets} onMove={onMove} />

    return (
        <div data-slot='selection-bar' className='@container flex h-sub-bar shrink-0 items-stretch border-b border-border bg-background'>
            <label className='flex w-10 shrink-0 items-center justify-center border-e border-border'>
                <Checkbox
                    checked={getCheckState()}
                    aria-label={t('mail.selectAll')}
                    autoFocus={isSelectAllFocused}
                    onCheckedChange={() => (isAllSelected ? onClear() : onSelectAll())}
                />
            </label>
            <div className='flex min-w-0 flex-1 items-center gap-2 ps-3'>
                <span className='min-w-0 truncate text-xs leading-normal font-medium tabular-nums'>
                    {t('mail.selectedCount', { count: selectedCount })}
                </span>
                {isBusy ? <Spinner label={t('common.loading')} className='size-3.5 shrink-0' /> : null}
            </div>
            <div className='flex shrink-0 items-stretch'>
                <BarIconButton label={t('mail.markAsRead')} disabled={isBusy} onClick={onMarkRead} className={CELL_CLASS}>
                    <MailOpen aria-hidden='true' />
                </BarIconButton>
                <BarIconButton label={t('mail.markAsUnread')} disabled={isBusy} onClick={onMarkUnread} className={CELL_CLASS}>
                    <Mail aria-hidden='true' />
                </BarIconButton>
                {isCompact ? null : (
                    <>
                        <BarIconButton label={t('mail.star')} disabled={isBusy} onClick={onStar} className={WIDE_CELL_CLASS}>
                            <Star aria-hidden='true' />
                        </BarIconButton>
                        <BarIconButton label={t('mail.unstar')} disabled={isBusy} onClick={onUnstar} className={WIDE_CELL_CLASS}>
                            <Star aria-hidden='true' fill='currentColor' className='text-signal' />
                        </BarIconButton>
                        <MoveMenu folders={folders} currentFolderId={currentFolderId} onMove={onMove} disabled={isBusy} className={WIDE_CELL_CLASS} />
                    </>
                )}
                <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                        <BarIconButton label={t('mail.moreActions')} disabled={isBusy} className={cn(CELL_CLASS, !isCompact && '@sm:hidden')}>
                            <Ellipsis aria-hidden='true' />
                        </BarIconButton>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align='end' className='flex max-h-(--radix-dropdown-menu-content-available-height) w-52 flex-col p-0'>
                        <ScrollFrame contentClassName='p-1'>
                            <DropdownMenuItem onSelect={onStar}>
                                <Star aria-hidden='true' />
                                {t('mail.star')}
                            </DropdownMenuItem>
                            <DropdownMenuItem onSelect={onUnstar}>
                                <Star aria-hidden='true' fill='currentColor' className='text-signal' />
                                {t('mail.unstar')}
                            </DropdownMenuItem>
                            {hasMoveTargets && isCompact ? (
                                <DropdownMenuGroup>
                                    <DropdownMenuSeparator />
                                    <DropdownMenuLabel>{t('mail.moveToFolder')}</DropdownMenuLabel>
                                    {moveItems}
                                </DropdownMenuGroup>
                            ) : null}
                            {hasMoveTargets && !isCompact ? (
                                <DropdownMenuSub>
                                    <DropdownMenuSubTrigger>
                                        <Folder aria-hidden='true' />
                                        {t('mail.moveToFolder')}
                                    </DropdownMenuSubTrigger>
                                    <DropdownMenuSubContent className='flex max-h-72 flex-col p-0'>
                                        <ScrollFrame contentClassName='p-1'>{moveItems}</ScrollFrame>
                                    </DropdownMenuSubContent>
                                </DropdownMenuSub>
                            ) : null}
                        </ScrollFrame>
                    </DropdownMenuContent>
                </DropdownMenu>
                <BarIconButton label={t('common.delete')} disabled={isBusy} onClick={onDelete} className='text-destructive hover:text-destructive'>
                    <Trash2 aria-hidden='true' />
                </BarIconButton>
                <BarIconButton label={t('common.close')} onClick={onClear} className={CELL_CLASS}>
                    <X aria-hidden='true' />
                </BarIconButton>
            </div>
        </div>
    )
}
