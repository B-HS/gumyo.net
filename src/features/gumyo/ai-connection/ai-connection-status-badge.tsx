import type { FC } from 'react'
import type { AiConnectionStatus } from '@entities/ai/ai.type'
import { StatusBadge, type StatusBadgeProps } from '@features/gumyo/status-badge/status-badge'

export type AiConnectionStatusBadgeProps = { status: AiConnectionStatus | null }

const STATUS_STYLE = {
    active: { tone: 'success', label: '연결됨' },
    disabled: { tone: 'neutral', label: '사용 중지' },
    reauth_required: { tone: 'warning', label: '다시 로그인 필요' },
} as const satisfies Record<AiConnectionStatus, StatusBadgeProps>

export const AiConnectionStatusBadge: FC<AiConnectionStatusBadgeProps> = ({ status }) => (
    <StatusBadge {...(status === null ? ({ tone: 'neutral', label: '연결 안 됨' } as const) : STATUS_STYLE[status])} />
)
