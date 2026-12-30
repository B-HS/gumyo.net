'use client'

import type { FC, PropsWithChildren } from 'react'
import { ConnectionStatus } from '@features/memo/memo-pane/connection-status'
import { useMemoState } from '@features/memo/memo-store/use-memo-store'

/** What a column says at its foot, such as how much it holds. Without a connection it says that instead. */
export const PaneStatus: FC<PropsWithChildren> = ({ children }) => {
    const { connection } = useMemoState()

    if (connection !== 'online') return <ConnectionStatus />
    if (children === null || children === undefined) return null
    return <span className='truncate text-2xs leading-normal text-muted-foreground tabular-nums'>{children}</span>
}
