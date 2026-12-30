'use client'

import { useQuery } from '@tanstack/react-query'
import { useTranslations } from 'next-intl'
import { type FC, useRef } from 'react'
import { toast } from 'sonner'
import { mailboxProvidersQueryOptions, useCreateMailboxAccount, useTestNewMailboxAccount } from '@entities/mailbox/mailbox-account.query'
import type { NewMailboxAccount } from '@entities/mailbox/mailbox-connection.schema'
import { useMailAccountFormLabels } from '@features/mail/account-form/use-mail-account-form-labels'
import { MailConnectForm } from '@features/mail-account-form/mail-connect-form.client'
import { isApiError } from '@shared/api/api-error'
import { useMailErrorMessage } from '@shared/mail/hooks/use-mail-error-message'
import { useRouter } from '@shared/mail/i18n/navigation'
import { MailLoadError } from '@shared/mail/ui/mail-load-error'
import { ListSkeleton } from '@shared/ui/list-skeleton'
import { SubmitDialog } from '@shared/ui/submit-dialog'

type AccountAddDialogProps = { open: boolean; onOpenChange: (open: boolean) => void }

/** Adds an account that signs in with a password and opens it. Gmail has its own button, because it is connected at Google. */
export const AccountAddDialog: FC<AccountAddDialogProps> = ({ open, onOpenChange }) => {
    const firstRef = useRef<HTMLButtonElement>(null)

    const t = useTranslations()
    const router = useRouter()
    const labels = useMailAccountFormLabels()
    const getMailErrorMessage = useMailErrorMessage()
    const { data: providers, isError, isRefetching, refetch } = useQuery({ ...mailboxProvidersQueryOptions(), enabled: open })
    const { submit: testAccount, isPending: isTesting } = useTestNewMailboxAccount()
    const { submit: createAccount } = useCreateMailboxAccount()

    const getErrorMessage = (error: unknown, fallback: string) => (isApiError(error) ? getMailErrorMessage(error) : null) ?? fallback

    const create = async (account: NewMailboxAccount) => {
        const { id } = await createAccount(account)
        toast.success(t('settings.accountAdded'))
        router.push(`/mail?accountId=${id}`)
    }

    const renderPending = () =>
        isError ? (
            <MailLoadError title={t('accountForm.loadError')} onRetry={() => refetch()} isRetrying={isRefetching} />
        ) : (
            <ListSkeleton label={t('common.loading')} count={2} />
        )

    return (
        <SubmitDialog
            slot='account-add-dialog'
            open={open}
            title={t('settings.addMailAccount')}
            description={t('settings.addAccountDesc')}
            initialFocusRef={firstRef}
            onOpenChange={onOpenChange}>
            {({ isPending, submit }) =>
                providers ? (
                    <MailConnectForm
                        labels={labels}
                        providers={providers.filter(({ id }) => id !== 'gmail')}
                        firstRef={firstRef}
                        isPending={isPending}
                        isTesting={isTesting}
                        testAccount={testAccount}
                        createAccount={create}
                        getErrorMessage={getErrorMessage}
                        onSubmit={submit}
                    />
                ) : (
                    renderPending()
                )
            }
        </SubmitDialog>
    )
}
