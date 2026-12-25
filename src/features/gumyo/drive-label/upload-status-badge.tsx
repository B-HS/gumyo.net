import type { FC } from 'react'
import type { UploadStatus } from '@entities/drive/drive.type'
import { UPLOAD_STATUS_LABEL } from '@features/gumyo/drive-label/drive-label.constant'
import { StatusBadge, type StatusBadgeProps } from '@features/gumyo/status-badge/status-badge'

export type UploadStatusBadgeProps = { status: UploadStatus }

const TONE_BY_STATUS = {
    preparing: 'neutral',
    uploading: 'warning',
    ready: 'success',
    failed: 'danger',
} as const satisfies Record<UploadStatus, StatusBadgeProps['tone']>

export const UploadStatusBadge: FC<UploadStatusBadgeProps> = ({ status }) => (
    <StatusBadge tone={TONE_BY_STATUS[status]} label={UPLOAD_STATUS_LABEL[status]} />
)
