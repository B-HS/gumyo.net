import type { FC } from 'react'
import { Marker, type MarkerProps } from '@sharpening/core/components/marker'

export type StatusBadgeProps = { tone: 'neutral' | 'signal' | 'success' | 'warning' | 'danger'; label: string; className?: string }

const MARKER_TONE = {
    neutral: 'neutral',
    signal: 'signal',
    success: 'success',
    warning: 'warning',
    danger: 'destructive',
} as const satisfies Record<StatusBadgeProps['tone'], MarkerProps['tone']>

export const StatusBadge: FC<StatusBadgeProps> = ({ tone, label, className }) => (
    <Marker tone={MARKER_TONE[tone]} label={label} className={className} />
)
