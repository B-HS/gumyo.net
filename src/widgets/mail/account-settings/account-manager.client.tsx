'use client'

import { useQuery } from '@tanstack/react-query'
import { useTranslations } from 'next-intl'
import { type FC, useState } from 'react'
import { toast } from 'sonner'
import {
    mailboxAccountsQueryOptions,
    useCreateMailboxAccount,
    useDeleteMailboxAccount,
    useTestMailboxAccount,
    useUpdateMailboxAccount,
} from '@entities/mailbox/mailbox-account.query'
import { useSyncMailbox } from '@entities/mailbox/mailbox-sync.query'
import type { MailboxAccount } from '@entities/mailbox/mailbox.schema'
import type { CreateMailboxAccountParams, UpdateMailboxAccountParams } from '@entities/mailbox/mailbox.type'
import { isApiError } from '@shared/api/api-error'
import { useMailErrorMessage } from '@shared/mail/hooks/use-mail-error-message'
import { useRouter } from '@shared/mail/i18n/navigation'
import { Section } from '@shared/ui/section'
import { AccountAddSection } from '@widgets/mail/account-settings/account-add-section.client'
import { AccountEditDialog } from '@widgets/mail/account-settings/account-edit-dialog.client'
import { type AccountAction, AccountList } from '@widgets/mail/account-settings/account-list.client'
import { useGmailReturn } from '@widgets/mail/account-settings/use-gmail-return'
import { useSyncFailureToast } from '@widgets/mail/sync-control/use-sync-failure-toast'

export const AccountManager: FC = () => {
    const [isAddOpen, setIsAddOpen] = useState(false)
    const [editAccount, setEditAccount] = useState<MailboxAccount | null>(null)
    const [runningActions, setRunningActions] = useState<AccountAction[]>([])

    const t = useTranslations()
    const router = useRouter()
    const getMailErrorMessage = useMailErrorMessage()
    const showSyncFailure = useSyncFailureToast()
    const { data: accounts = [], isLoading, isError, isRefetching, refetch } = useQuery(mailboxAccountsQueryOptions())
    const { mutate: createAccount, reset: forgetCreatedAccount, isPending: isCreatePending } = useCreateMailboxAccount()
    const { mutate: updateAccount, isPending: isUpdatePending } = useUpdateMailboxAccount()
    const { mutateAsync: deleteAccount } = useDeleteMailboxAccount()
    const { mutateAsync: testAccount } = useTestMailboxAccount()
    const { mutateAsync: syncMailbox } = useSyncMailbox()

    const isLoadError = isError && accounts.length === 0
    const isAccountCountVisible = !isLoading && !isLoadError

    const readMessage = (error: unknown) => (isApiError(error) ? getMailErrorMessage(error) : null) ?? t('common.error')
    const showActionError = (error: unknown) => toast.error(t('settings.actionFailed', { message: readMessage(error) }))

    const trackAction = (action: AccountAction, work: Promise<unknown>) => {
        setRunningActions((actions) => [...actions, action])
        void work.finally(() => setRunningActions((actions) => actions.filter((item) => item !== action)))
    }

    const handleCreate = (params: CreateMailboxAccountParams) =>
        createAccount(params, {
            onSuccess: ({ id }) => {
                toast.success(t('settings.accountAdded'))
                setIsAddOpen(false)
                router.push(`/mail?accountId=${id}`)
            },
            onError: showActionError,
            onSettled: forgetCreatedAccount,
        })

    const handleUpdate = (accountId: number, params: UpdateMailboxAccountParams) =>
        updateAccount(
            { accountId, params },
            {
                onSuccess: () => {
                    toast.success(t('settings.accountUpdated'))
                    setEditAccount((account) => (account?.id === accountId ? null : account))
                },
                onError: showActionError,
            },
        )

    const handleTest = (accountId: number) =>
        trackAction(
            { accountId, type: 'test' },
            testAccount(accountId).then(
                ({ success, error = '' }) => {
                    if (success) toast.success(t('settings.connectionSuccess'))
                    else toast.error(t('settings.connectionFailed', { error }))
                },
                (error: unknown) => toast.error(t('settings.testFailed', { message: readMessage(error) })),
            ),
        )

    const handleRetrySync = (accountId: number) =>
        trackAction(
            { accountId, type: 'sync' },
            syncMailbox({ accountId }).then(
                ({ added }) => {
                    if (added > 0) toast.success(t('sync.newMessages', { count: added }))
                },
                (error: unknown) => showSyncFailure(t('mail.syncFailed'), [error]),
            ),
        )

    const handleDelete = (accountId: number) =>
        trackAction(
            { accountId, type: 'delete' },
            deleteAccount(accountId).then(() => toast.success(t('settings.accountRemoved')), showActionError),
        )

    useGmailReturn()

    return (
        <>
            <Section title={t('settings.connectedAccounts')} count={isAccountCountVisible ? accounts.length : undefined} className='border-b-0'>
                <AccountList
                    accounts={accounts}
                    isLoading={isLoading}
                    isError={isLoadError}
                    isRetryingLoad={isRefetching}
                    onRetryLoad={() => refetch()}
                    onOpenEdit={setEditAccount}
                    onDelete={handleDelete}
                    onTest={handleTest}
                    onRetrySync={handleRetrySync}
                    runningActions={runningActions}
                />
            </Section>
            <Section title={t('settings.addAccountSection')} className='border-b-0'>
                <AccountAddSection open={isAddOpen} onOpenChange={setIsAddOpen} onCreate={handleCreate} isCreatePending={isCreatePending} />
            </Section>
            <AccountEditDialog account={editAccount} onClose={() => setEditAccount(null)} onUpdate={handleUpdate} isUpdatePending={isUpdatePending} />
        </>
    )
}
