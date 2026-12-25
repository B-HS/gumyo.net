import type { FC } from 'react'
import { StatusBadge } from '@features/gumyo/status-badge/status-badge'
import { HTTP_STATUS } from '@shared/constants/http-status'

export type RequestStatusProps = { statusCode: number }

const getTone = (statusCode: number) => {
    if (statusCode >= HTTP_STATUS.INTERNAL_SERVER_ERROR) return 'danger'
    return statusCode >= HTTP_STATUS.BAD_REQUEST ? 'warning' : 'neutral'
}

export const RequestStatus: FC<RequestStatusProps> = ({ statusCode }) => (
    <StatusBadge tone={getTone(statusCode)} label={String(statusCode)} className='tabular-nums' />
)
