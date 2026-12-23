'use client'

import { type FC, useId } from 'react'
import { Progress } from '@sharpening/core/components/progress'
import type { DriveQuota } from '@entities/drive/type'
import { useT } from '@shared/provider/i18n-provider'
import { formatFileSize } from '@shared/util/format-file-size'
import { cn } from '@shared/util/utils'

const QUOTA_WARNING_PERCENT = 80
const QUOTA_CRITICAL_PERCENT = 95

const QUOTA_LEVEL_CLASS = {
    normal: '',
    warning: '[&>[data-slot=progress-indicator]]:bg-warning',
    critical: '[&>[data-slot=progress-indicator]]:bg-destructive',
} as const

const getQuotaLevel = (pct: number) => {
    if (pct >= QUOTA_CRITICAL_PERCENT) return 'critical'
    if (pct >= QUOTA_WARNING_PERCENT) return 'warning'
    return 'normal'
}

type QuotaBarProps = {
    quota: DriveQuota
}

const QuotaBar: FC<QuotaBarProps> = ({ quota }) => {
    const pct = Math.min(Math.round((quota.used / quota.total) * 100), 100)
    const level = getQuotaLevel(pct)

    const { t } = useT()
    const labelId = useId()

    return (
        <div className='flex h-sub-bar shrink-0 flex-col justify-center gap-1.5 border-t border-sidebar-border px-3'>
            <div className='flex items-baseline justify-between gap-2 text-2xs'>
                <span id={labelId} className='truncate font-mono text-muted-foreground tabular-nums'>
                    {formatFileSize(quota.used)} / {formatFileSize(quota.total)}
                </span>
                <span className={cn('shrink-0 font-mono tabular-nums', pct === 0 ? 'text-muted-foreground' : 'text-foreground')}>{pct}%</span>
            </div>
            <Progress value={pct} aria-label={t.storageUsage} aria-describedby={labelId} className={QUOTA_LEVEL_CLASS[level]} />
        </div>
    )
}

export { QuotaBar }
