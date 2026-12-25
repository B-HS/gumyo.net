'use client'

import { useTranslations } from 'next-intl'
import { useEffect, useEffectEvent, useRef, useState } from 'react'
import { toast } from 'sonner'
import { isMailboxSessionExpired } from '@entities/mailbox/mailbox-request'
import { useSyncMailbox } from '@entities/mailbox/mailbox-sync.query'
import type { MailboxAccount } from '@entities/mailbox/mailbox.schema'
import { useMailboxBackgroundSync } from '@entities/mailbox/use-mailbox-background-sync'
import { useMailboxHistoricalSync } from '@entities/mailbox/use-mailbox-historical-sync'

type SyncControlOptions = {
    accounts: MailboxAccount[]
    selectedAccountId: number | undefined
}

const NO_ACCOUNT_IDS: ReadonlySet<number> = new Set()

/**
 * Runs every sync of the mail screen: one account, all accounts, the automatic one, and the older messages of an account that has never synced.
 * An account syncs once at a time, and `syncingAccountIds` holds the accounts with any sync in progress.
 * @returns `syncAll` reports its own failures and never rejects. `historicalSync` and `isSyncNeeded` are about the selected account
 */
export const useSyncControl = ({ accounts, selectedAccountId }: SyncControlOptions) => {
    const newMessageSyncIdsRef = useRef(NO_ACCOUNT_IDS)
    const [newMessageSyncIds, setNewMessageSyncIds] = useState(NO_ACCOUNT_IDS)

    const t = useTranslations()
    const { mutateAsync: syncMailbox } = useSyncMailbox()
    const historicalSync = useMailboxHistoricalSync(selectedAccountId)
    const { state: historicalState, runningAccountIds } = historicalSync

    const isSyncNeeded = accounts.find(({ id }) => id === selectedAccountId)?.lastSyncAt === null
    const shownHistoricalIds = historicalState === 'syncing' && selectedAccountId !== undefined ? [selectedAccountId] : []
    const historicalSyncIds = new Set([...runningAccountIds, ...shownHistoricalIds])
    const syncingAccountIds: ReadonlySet<number> = new Set([...newMessageSyncIds, ...historicalSyncIds])

    const updateNewMessageSyncIds = (accountIds: ReadonlySet<number>) => {
        newMessageSyncIdsRef.current = accountIds
        setNewMessageSyncIds(accountIds)
    }

    const syncNewMessages = (accountId: number) => {
        updateNewMessageSyncIds(new Set([...newMessageSyncIdsRef.current, accountId]))
        return syncMailbox({ accountId }).finally(() => {
            updateNewMessageSyncIds(new Set([...newMessageSyncIdsRef.current].filter((id) => id !== accountId)))
        })
    }

    const showAddedCount = (count: number) => {
        if (count > 0) toast.success(t('sync.newMessages', { count }))
    }

    const syncAccount = async (accountId: number) => {
        if (newMessageSyncIdsRef.current.has(accountId)) return
        try {
            const { added } = await syncNewMessages(accountId)
            showAddedCount(added)
        } catch {
            toast.error(t('mail.syncFailed'))
        }
    }

    const syncAll = async () => {
        const targets = accounts.filter(
            ({ id, isActive, lastSyncAt }) => isActive && lastSyncAt !== null && !newMessageSyncIdsRef.current.has(id) && !historicalSyncIds.has(id),
        )
        const results = await Promise.allSettled(targets.map(({ id }) => syncNewMessages(id)))
        const failedCount = results.filter((result) => result.status === 'rejected' && !isMailboxSessionExpired(result.reason)).length
        const addedCount = results.reduce((total, result) => (result.status === 'fulfilled' ? total + result.value.added : total), 0)

        if (failedCount > 0) toast.error(t('mail.syncFailedCount', { count: failedCount }))
        showAddedCount(addedCount)
    }

    const startHistoricalSync = useEffectEvent(() => {
        void historicalSync.start()
    })

    useEffect(() => {
        if (isSyncNeeded && historicalState === 'idle') startHistoricalSync()
    }, [isSyncNeeded, historicalState, selectedAccountId])

    useMailboxBackgroundSync(syncAll)

    return { syncingAccountIds, syncAccount, syncAll, historicalSync, isSyncNeeded }
}
