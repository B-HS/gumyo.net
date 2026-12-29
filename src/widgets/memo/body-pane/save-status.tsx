'use client'

import { useTranslations } from 'next-intl'
import type { FC, PropsWithChildren } from 'react'
import { useMemoState } from '@features/memo/memo-store/use-memo-store'

/** Says where the last edit is while the hub does not have it. Otherwise it shows its children. */
export const SaveStatus: FC<PropsWithChildren> = ({ children }) => {
    const t = useTranslations('memo')
    const { connection, isSlow, waitingCount } = useMemoState()

    const getText = () => {
        if (connection === 'offline') return t('savedOffline')
        if (connection === 'unavailable') return t('savedWithoutServer')
        return isSlow && waitingCount > 0 ? t('saving') : null
    }
    const text = getText()

    if (text === null) return children

    return (
        <p role='status' className='min-w-0 truncate text-2xs leading-normal text-muted-foreground'>
            {text}
        </p>
    )
}
