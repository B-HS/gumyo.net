import type { FC } from 'react'
import { cn } from '@sharpening/core/lib/cn'
import { formatFileSize } from '@shared/lib/format-file-size'
import { toPercent } from '@shared/lib/math'
import { LabeledProgress } from '@shared/ui/labeled-progress'

export type QuotaBarProps = { used: number; total: number; label: string; className?: string }

const WARNING_PERCENT = 80
const CRITICAL_PERCENT = 95

const getTone = (percent: number) => {
    if (percent >= CRITICAL_PERCENT) return 'destructive'
    return percent >= WARNING_PERCENT ? 'warning' : 'default'
}

/** Storage use in bytes. The color changes from 80% and again from 95%. */
export const QuotaBar: FC<QuotaBarProps> = ({ used, total, label, className }) => (
    <LabeledProgress
        label={label}
        labelText={<span className='font-mono tabular-nums'>{`${formatFileSize(used)} / ${formatFileSize(total)}`}</span>}
        value={used}
        max={total}
        tone={getTone(Math.round(toPercent(used, total)))}
        className={cn('shrink-0 justify-center', className)}
    />
)
