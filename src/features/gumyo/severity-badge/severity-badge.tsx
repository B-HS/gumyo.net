import type { FC } from 'react'
import { getSeverityName, type LogSeverityName } from '@entities/gumyo/log-event/log-event.schema'
import { StatusBadge, type StatusBadgeProps } from '@features/gumyo/status-badge/status-badge'

export type SeverityBadgeProps = { severity: number }

const TONE_BY_NAME = {
    DEBUG: 'neutral',
    INFO: 'neutral',
    WARN: 'warning',
    ERROR: 'danger',
    FATAL: 'danger',
} as const satisfies Record<LogSeverityName, StatusBadgeProps['tone']>

export const SeverityBadge: FC<SeverityBadgeProps> = ({ severity }) => {
    const name = getSeverityName(severity)
    return <StatusBadge tone={TONE_BY_NAME[name]} label={name} />
}
