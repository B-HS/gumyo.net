'use client'

import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import { useMemoState } from '@features/memo/memo-store/use-memo-store'
import { getLocalTimeZone } from '@shared/lib/get-local-time-zone'
import { ConnectionStatus } from '@features/memo/memo-pane/connection-status'

/** Says that nothing can be changed without a connection, or where the clocks are when that is not here. */
export const CalendarStatus: FC<{ timeZone: string }> = ({ timeZone }) => {
    const t = useTranslations('memo')
    const { connection } = useMemoState()

    if (connection !== 'online') return <ConnectionStatus />
    if (timeZone === getLocalTimeZone()) return null
    return <p className='min-w-0 truncate text-2xs leading-normal text-muted-foreground'>{t('event.zone', { zone: timeZone })}</p>
}
