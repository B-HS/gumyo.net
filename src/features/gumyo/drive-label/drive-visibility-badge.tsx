import type { FC } from 'react'
import { DRIVE_VISIBILITY_LABEL } from '@features/gumyo/drive-label/drive-visibility.constant'
import { StatusBadge } from '@features/gumyo/status-badge/status-badge'

export type DriveVisibilityBadgeProps = { isPublic: boolean }

export const DriveVisibilityBadge: FC<DriveVisibilityBadgeProps> = ({ isPublic }) => (
    <StatusBadge tone={isPublic ? 'success' : 'neutral'} label={isPublic ? DRIVE_VISIBILITY_LABEL.PUBLIC : DRIVE_VISIBILITY_LABEL.PRIVATE} />
)
