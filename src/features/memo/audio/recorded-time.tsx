'use client'

import { type FC, useEffect, useState } from 'react'
import { cn } from '@sharpening/core/lib/cn'
import { getRecordedMs, type Recording } from '@features/memo/audio/recorder'
import { formatSoundTime } from '@features/memo/audio/format-sound-time'

type RecordedTimeProps = { recording: Recording; className?: string }

const TICK_MS = 250

/** How long a recording is by now, with the sound that it goes on. */
export const RecordedTime: FC<RecordedTimeProps> = ({ recording, className }) => {
    const [ms, setMs] = useState(() => getRecordedMs(recording))

    useEffect(() => {
        const tick = () => setMs(getRecordedMs(recording))
        tick()
        if (recording.status !== 'recording') return
        const timer = setInterval(tick, TICK_MS)
        return () => clearInterval(timer)
    }, [recording])

    return (
        <span className={cn('flex shrink-0 items-center gap-2 font-mono text-xs leading-5 tabular-nums', className)}>
            <span
                aria-hidden='true'
                className={cn('size-2 shrink-0', recording.status === 'recording' ? 'animate-pulse bg-destructive' : 'bg-muted-foreground')}
            />
            <span role='timer'>{formatSoundTime(ms + (recording.earlier?.durationMs ?? 0))}</span>
        </span>
    )
}
