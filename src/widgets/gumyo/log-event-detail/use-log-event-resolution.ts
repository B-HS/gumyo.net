'use client'

import { toast } from 'sonner'
import { useReopenLogEvent, useResolveLogEvent } from '@entities/gumyo/log-event/log-event.query'

/** Marks an event as resolved or takes it back without asking. The toast of the first offers the second, even after the screen moved on. */
export const useLogEventResolution = () => {
    const { mutate: reopen, isPending: isReopening } = useReopenLogEvent({
        onSuccess: () => void toast.success('해결 표시를 되돌렸습니다.'),
    })
    const { mutate: resolve, isPending: isResolving } = useResolveLogEvent({
        onSuccess: (_, id) => void toast.success('해결로 표시했습니다.', { action: { label: '되돌리기', onClick: () => reopen(id) } }),
    })

    return { resolve, reopen, isBusy: isResolving || isReopening }
}
