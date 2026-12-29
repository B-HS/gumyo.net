'use client'

import { useTranslations } from 'next-intl'
import { type FC, type PropsWithChildren, useEffect, useEffectEvent, useState } from 'react'
import { toast } from 'sonner'
import { createBrowserMemoStore } from '@entities/memo/sync/create-browser-memo-store'
import { MemoStoreContext } from '@features/memo/memo-store/use-memo-store'
import { createLoginHref } from '@shared/lib/login-path'
import { forgetShell } from '@shared/memo/lib/forget-shell'

/** What is stored of the memos stays, because the session has only run out. */
const leave = async () => {
    try {
        await forgetShell()
    } finally {
        window.location.replace(createLoginHref(`${window.location.pathname}${window.location.search}`))
    }
}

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
                onSignedOut: () => void leave(),
            }),
        [store],
    )

    return <MemoStoreContext value={store}>{children}</MemoStoreContext>
}
