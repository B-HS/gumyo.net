'use client'

import type { FC } from 'react'
import { toast } from 'sonner'
import { useResolveLogEvents } from '@entities/gumyo/log-event/log-event.query'
import { BarButton } from '@shared/ui/bar-button'
import { formatCount } from '@shared/ui/format-count'

export type LogEventActionsProps = {
    /** Chosen events that are not resolved yet. */
    eventIds: readonly number[]
    /** Resolves a single event, whose toast offers to undo. */
    onResolveOne: (eventId: number) => void
    onResolved: () => void
    isBusy: boolean
}

const LABEL = '해결 표시'

/** Resolves the chosen events at once, without asking. */
export const LogEventActions: FC<LogEventActionsProps> = ({ eventIds, onResolveOne, onResolved, isBusy }) => {
    const { mutate: resolveAll, isPending } = useResolveLogEvents({
        onSuccess: ({ resolved }) => {
            toast.success(`${formatCount(resolved)}개를 해결로 표시했습니다.`)
            onResolved()
        },
    })

    const [firstId, ...otherIds] = eventIds

    const handleResolve = () => {
        if (firstId === undefined) return
        if (otherIds.length === 0) onResolveOne(firstId)
        else resolveAll(eventIds)
    }

    return (
        <BarButton
            label={firstId === undefined ? LABEL : `${formatCount(eventIds.length)}개 ${LABEL}`}
            tone='primary'
            isBusy={isPending || isBusy}
            isBlocked={firstId === undefined}
            onClick={handleResolve}
        />
    )
}
