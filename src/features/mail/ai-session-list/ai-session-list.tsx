'use client'

import { Ellipsis, MessagesSquare, RotateCw, SquarePen, Trash2 } from 'lucide-react'
import { useLocale, useTranslations } from 'next-intl'
import { type FC, type KeyboardEvent, useState } from 'react'
import { Alert } from '@sharpening/core/components/alert'
import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
} from '@sharpening/core/components/alert-dialog'
import { Button } from '@sharpening/core/components/button'
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@sharpening/core/components/dropdown-menu'
import { Empty } from '@sharpening/core/components/empty'
import { Input } from '@sharpening/core/components/input'
import { ScrollArea } from '@sharpening/core/components/scroll-area'
import { Skeleton } from '@sharpening/core/components/skeleton'
import { Spinner } from '@sharpening/core/components/spinner'
import { cn } from '@sharpening/core/lib/cn'
import type { AiSession } from '@entities/mail/ai-session/ai-session.schema'
import { isConfirmEnter } from '@shared/lib/keyboard'
import { formatRelativeTime } from '@shared/mail/lib/format-date'
import { LoadingRegion } from '@shared/ui/loading-region'

const SKELETON_ROWS = [0, 1, 2, 3, 4]

export type AiSessionListProps = {
    sessions: readonly AiSession[]
    currentSessionId: string | null
    isLoading: boolean
    onSelect: (sessionId: string) => void
    onDelete: (sessionId: string) => void
    onRename: (sessionId: string, title: string) => void
    isError?: boolean
    onRetry?: () => void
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

    const locale = useLocale()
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

    const confirmDelete = () => {
        if (deletingId) onDelete(deletingId)
        setDeletingId(null)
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
        return (
            <div className='flex min-h-0 flex-1 flex-col p-3'>
                <Alert variant='destructive' className='gap-2'>
                    <p className='text-xs leading-relaxed text-foreground'>{t('historyLoadError')}</p>
                    {onRetry && (
                        <Button variant='outline' size='xs' className='self-start' disabled={isRetrying} onClick={onRetry}>
                            {isRetrying ? <Spinner className='size-3' label={tCommon('loading')} /> : <RotateCw aria-hidden='true' />}
                            {t('retry')}
                        </Button>
                    )}
                </Alert>
            </div>
        )
    }

    if (sessions.length === 0) {
        return <Empty className='flex-1 bg-background' icon={<MessagesSquare aria-hidden='true' className='size-6' />} title={t('historyEmpty')} />
    }

    return (
        <>
            <ScrollArea className='min-h-0 flex-1 [&_[data-slot=scroll-area-viewport]>div]:block!'>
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
                                            <span className='text-2xs text-muted-foreground tabular-nums'>
                                                {formatRelativeTime(session.lastMessageAt ?? session.createdAt, locale)}
                                            </span>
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
                                                <DropdownMenuItem
                                                    className='text-destructive focus:bg-destructive/10 focus:text-destructive'
                                                    onSelect={() => setDeletingId(session.id)}>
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
            </ScrollArea>
            <AlertDialog open={deletingId !== null} onOpenChange={(open) => !open && setDeletingId(null)}>
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>{t('deleteConfirmTitle')}</AlertDialogTitle>
                        <AlertDialogDescription>{t('deleteConfirmDescription')}</AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel>{tUi('cancel')}</AlertDialogCancel>
                        <AlertDialogAction onClick={confirmDelete}>{t('delete')}</AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </>
    )
}
