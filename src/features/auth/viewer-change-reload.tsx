'use client'

import type { FC } from 'react'
import { useReloadOnViewerChange } from '@entities/auth/use-reload-on-viewer-change'

type ViewerChangeReloadProps = { userId: string }

export const ViewerChangeReload: FC<ViewerChangeReloadProps> = ({ userId }) => {
    useReloadOnViewerChange(userId)
    return null
}
