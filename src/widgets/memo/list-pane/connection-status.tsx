'use client'

import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import { useMemoState } from '@features/memo/memo-store/use-memo-store'

/** Says why changes are not on their way. It is empty while everything goes well. */
export const ConnectionStatus: FC = () => {
    const t = useTranslations('memo')
    const { connection, waitingCount } = useMemoState()

    if (connection === 'online') return null

    return (
        <p role='status' className='min-w-0 truncate text-2xs leading-normal text-muted-foreground'>
            {t(connection === 'offline' ? 'offline' : 'connectionUnavailable')}
            {waitingCount > 0 ? ` · ${t('waiting', { count: waitingCount })}` : null}
        </p>
    )
}
