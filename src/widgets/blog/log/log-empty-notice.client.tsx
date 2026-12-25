'use client'

import type { FC } from 'react'
import { useViewer } from '@entities/auth/session.query'
import { LogEmpty } from '@features/blog/log/log-empty'

export const LogEmptyNotice: FC = () => {
    const { status } = useViewer()

    return <LogEmpty canWrite={status === 'admin'} />
}
