'use client'

import { useTranslations } from 'next-intl'
import { type FC, type PropsWithChildren, useEffect, useEffectEvent, useState } from 'react'
import { toast } from 'sonner'
import { createBrowserMemoStore } from '@entities/memo/sync/create-browser-memo-store'
import { MemoStoreContext } from '@features/memo/memo-store/use-memo-store'
import { createLoginHref } from '@shared/lib/login-path'

type MemoStoreProviderProps = PropsWithChildren<{ userId: string }>

/** Give it the user as `key`, because the memos of one user must not show up for another. */
export const MemoStoreProvider: FC<MemoStoreProviderProps> = ({ userId, children }) => {
    const [store] = useState(() => createBrowserMemoStore(userId))
    const t = useTranslations('memo')

    const handleRefused = useEffectEvent(() => void toast.error(t('changesRefused')))

    useEffect(
        () =>
            store.start({
                onRefused: () => handleRefused(),
                onSignedOut: () => window.location.replace(createLoginHref(`${window.location.pathname}${window.location.search}`)),
            }),
        [store],
    )

    return <MemoStoreContext value={store}>{children}</MemoStoreContext>
}
