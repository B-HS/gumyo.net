'use client'

import { Trash2 } from 'lucide-react'
import { useRouter } from 'next/navigation'
import { type FC, use } from 'react'
import { Button } from '@sharpening/core/components/button'
import { useViewer } from '@entities/auth/session.query'
import { adminDeleteMessageAction } from '@entities/blog-message/blog-message.action'
import { LogFeedContext } from '@features/blog/log/log-feed-context.client'
import { LOG_DELETE_ERROR_FALLBACK, LOG_DELETE_ERROR_MESSAGE, LOG_TOAST } from '@features/blog/log/log-feed.constant'
import { runServerAction, unwrapActionResult } from '@shared/api/action-result'
import { getErrorMessage } from '@shared/api/api-error'
import { useToastMutation } from '@shared/hooks/use-toast-mutation'
import { ConfirmDialog } from '@shared/ui/confirm-dialog'

export type LogEntryDeleteProps = { entryId: string; emptiedPagePath?: string }

/**
 * Delete button of a log, for the administrator only. Give `emptiedPagePath` to the only log of a page after the first,
 * because that page no longer exists once the log is deleted.
 */
export const LogEntryDelete: FC<LogEntryDeleteProps> = ({ entryId, emptiedPagePath }) => {
    const router = useRouter()
    const viewer = useViewer()
    const { removeEntry } = use(LogFeedContext)

    const deleteMutation = useToastMutation({
        mutationFn: async () => unwrapActionResult(await runServerAction(() => adminDeleteMessageAction(entryId))),
        successMessage: LOG_TOAST.DELETED,
        toErrorMessage: (error) => getErrorMessage(error, LOG_DELETE_ERROR_MESSAGE, LOG_DELETE_ERROR_FALLBACK),
        onSuccess: () => {
            removeEntry(entryId)
            if (emptiedPagePath) router.replace(emptiedPagePath)
        },
    })

    const handleConfirm = async () => {
        await Promise.allSettled([deleteMutation.mutateAsync()])
    }

    if (viewer.status !== 'admin') return null

    return (
        <ConfirmDialog
            trigger={
                <Button
                    type='button'
                    variant='ghost'
                    size='icon-xs'
                    data-slot='log-delete'
                    aria-label='메시지 삭제'
                    className='shrink-0 text-muted-foreground hover:text-foreground'>
                    <Trash2 aria-hidden='true' />
                </Button>
            }
            title='로그 삭제'
            description='정말로 이 로그를 삭제하시겠습니까? 이 작업은 되돌릴 수 없습니다.'
            cancelLabel='취소'
            confirmLabel='삭제'
            pendingLabel='메시지 삭제 중'
            confirmSlot='log-delete-confirm'
            onConfirm={handleConfirm}
        />
    )
}
