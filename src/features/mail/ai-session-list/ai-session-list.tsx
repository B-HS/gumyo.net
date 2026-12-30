'use client'

import { Ellipsis, MessagesSquare, SquarePen, Trash2 } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { type FC, type KeyboardEvent, useState } from 'react'
import { Button } from '@sharpening/core/components/button'
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@sharpening/core/components/dropdown-menu'
import { Input } from '@sharpening/core/components/input'
import { Skeleton } from '@sharpening/core/components/skeleton'
import { cn } from '@sharpening/core/lib/cn'
import type { AiSession } from '@entities/ai/ai.type'
import { isConfirmEnter } from '@shared/lib/keyboard'
import { ConfirmDialog } from '@shared/ui/confirm-dialog'
import { DESTRUCTIVE_MENU_ITEM_CLASS } from '@shared/ui/destructive-menu-item.constant'
import { EmptyState } from '@shared/ui/empty-state'
import { LoadError } from '@shared/ui/load-error'
import { LoadingRegion } from '@shared/ui/loading-region'
import { ScrollFrame } from '@shared/ui/scroll-frame.client'
import { Timestamp } from '@shared/ui/timestamp'

const SKELETON_ROWS = [0, 1, 2, 3, 4]

export type AiSessionListProps = {
    sessions: readonly AiSession[]
    currentSessionId: string | null
    isLoading: boolean
    onSelect: (sessionId: string) => void
    /** The dialog that asks stays open until it settles. */
    onDelete: (sessionId: string) => Promise<void>
    onRename: (sessionId: string, title: string) => void
    isError?: boolean
    onRetry: () => void
    isRetrying?: boolean
}

export const AiSessionList: FC<AiSessionListProps> = ({
    sessions,
    currentSessionId,
    isLoading,
    onSelect,
    onDelete,
    onRename,
    isError = false,
    onRetry,
    isRetrying = false,
}) => {
    const [editingId, setEditingId] = useState<string | null>(null)
    const [deletingId, setDeletingId] = useState<string | null>(null)

    const t = useTranslations('mail.ai')
    const tCommon = useTranslations('common')
    const tUi = useTranslations('ui')

    const submitRename = (value: string) => {
        const trimmed = value.trim()
        if (editingId && trimmed) onRename(editingId, trimmed)
        setEditingId(null)
    }

    const handleRenameKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
        if (isConfirmEnter(event)) submitRename(event.currentTarget.value)
        if (event.key === 'Escape' && !event.nativeEvent.isComposing) setEditingId(null)
    }

    const confirmDelete = async () => {
        if (deletingId) await onDelete(deletingId)
    }

    if (isLoading && sessions.length === 0) {
        return (
            <LoadingRegion label={tCommon('loading')} className='flex min-h-0 flex-1 flex-col'>
                {SKELETON_ROWS.map((row) => (
                    <div key={row} className='flex h-12 shrink-0 flex-col justify-center gap-1.5 border-b border-border ps-3 pe-2'>
                        <Skeleton className='h-3 w-3/4' />
                        <Skeleton className='h-2.5 w-1/3' />
                    </div>
                ))}
            </LoadingRegion>
        )
    }

    if (isError && sessions.length === 0) {
        return <LoadError title={t('historyLoadError')} retryLabel={t('retry')} isRetrying={isRetrying} onRetry={onRetry} />
    }

    if (sessions.length === 0) {
        return <EmptyState className='bg-background' icon={<MessagesSquare />} title={t('historyEmpty')} />
    }

    return (
        <>
            <ScrollFrame className='flex-1'>
                <ul>
                    {sessions.map((session) => {
                        const isCurrent = session.id === currentSessionId
                        return (
                            <li key={session.id} className={cn('flex h-12 items-stretch border-b border-border', isCurrent && 'bg-muted')}>
                                {editingId === session.id ? (
                                    <div className='flex min-w-0 flex-1 items-center ps-3 pe-2'>
                                        <Input
                                            autoFocus
                                            defaultValue={session.title ?? ''}
                                            onKeyDown={handleRenameKeyDown}
                                            aria-label={t('rename')}
                                            className='h-7 text-xs'
                                        />
                                    </div>
                                ) : (
                                    <>
                                        <button
                                            type='button'
                                            aria-current={isCurrent ? 'true' : undefined}
                                            onClick={() => onSelect(session.id)}
                                            className='flex min-w-0 flex-1 flex-col justify-center gap-0.5 ps-3 pe-2 text-start transition-colors hover:bg-muted/60 focus-visible:-outline-offset-1'>
                                            <span className='w-full truncate text-xs leading-normal font-medium'>
                                                {session.title || t('noTitle')}
                                            </span>
                                            <Timestamp value={session.lastMessageAt ?? session.createdAt} />
                                        </button>
                                        <DropdownMenu>
                                            <DropdownMenuTrigger asChild>
                                                <Button
                                                    variant='ghost'
                                                    size='bar-icon'
                                                    className='border-s border-border text-muted-foreground hover:text-foreground'
                                                    aria-label={t('moreActions')}>
                                                    <Ellipsis aria-hidden='true' />
                                                </Button>
                                            </DropdownMenuTrigger>
                                            <DropdownMenuContent align='end'>
                                                <DropdownMenuItem onSelect={() => setEditingId(session.id)}>
                                                    <SquarePen aria-hidden='true' />
                                                    {t('rename')}
                                                </DropdownMenuItem>
                                                <DropdownMenuItem className={DESTRUCTIVE_MENU_ITEM_CLASS} onSelect={() => setDeletingId(session.id)}>
                                                    <Trash2 aria-hidden='true' />
                                                    {t('delete')}
                                                </DropdownMenuItem>
                                            </DropdownMenuContent>
                                        </DropdownMenu>
                                    </>
                                )}
                            </li>
                        )
                    })}
                </ul>
            </ScrollFrame>
            <ConfirmDialog
                open={deletingId !== null}
                onOpenChange={(isOpen) => !isOpen && setDeletingId(null)}
                title={t('deleteConfirmTitle')}
                description={t('deleteConfirmDescription')}
                cancelLabel={tUi('cancel')}
                confirmLabel={t('delete')}
                pendingLabel={tCommon('loading')}
                onConfirm={confirmDelete}
            />
        </>
    )
}
