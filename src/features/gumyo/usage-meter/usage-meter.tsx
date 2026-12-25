import type { FC } from 'react'
import { toPercent } from '@shared/lib/math'
import { formatCount } from '@shared/ui/format-count'
import { LabeledProgress } from '@shared/ui/labeled-progress'

export type UsageMeterProps = { used: number; limit: number; label: string }

const WARNING_PERCENT = 80
const FULL_PERCENT = 100

const getTone = (percent: number) => {
    if (percent >= FULL_PERCENT) return 'destructive'
    return percent >= WARNING_PERCENT ? 'warning' : 'default'
}

/** Calls against a limit in one table cell. The color changes from 80% and again once the limit is reached. */
export const UsageMeter: FC<UsageMeterProps> = ({ used, limit, label }) => (
    <LabeledProgress
        layout='inline'
        label={label}
        value={used}
        max={limit}
        valueText={`${formatCount(used)} / ${formatCount(limit)}`}
        tone={getTone(toPercent(used, limit))}
    />
)
