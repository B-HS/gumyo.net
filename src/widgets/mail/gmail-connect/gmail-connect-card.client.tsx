'use client'

import { queryOptions, useQuery } from '@tanstack/react-query'
import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import { toast } from 'sonner'
import { z } from 'zod'
import { Button } from '@sharpening/core/components/button'
import { authClient } from '@entities/auth/auth-client'
import { useViewer } from '@entities/auth/session.query'
import { mailboxAccountsQueryOptions, useCreateMailboxAccount } from '@entities/mailbox/mailbox-account.query'
import { ApiError, getServerMessage, isApiError } from '@shared/api/api-error'
import { useRouter } from '@shared/mail/i18n/navigation'
import { QUERY_KEY } from '@shared/query/query-key'

const linkedAccountsSchema = z.array(z.object({ id: z.string(), providerId: z.string() }))

const linkedAccountsQueryOptions = (userId: string | undefined) =>
    queryOptions({
        queryKey: [...QUERY_KEY.VIEWER.ALL, 'linked-accounts', userId],
        queryFn: async () => {
            const { data, error } = await authClient.listAccounts()
            if (error) throw new ApiError('INTERNAL_ERROR', error.message, { status: error.status })
            return linkedAccountsSchema.parse(data)
        },
        enabled: userId !== undefined,
        refetchOnWindowFocus: false,
    })

export const GmailConnectCard: FC = () => {
    const t = useTranslations()
    const router = useRouter()
    const { user } = useViewer()
    const { data: linkedAccounts = [] } = useQuery(linkedAccountsQueryOptions(user?.id))
    const { data: accounts = [] } = useQuery(mailboxAccountsQueryOptions())
    const { mutate: createAccount, isPending } = useCreateMailboxAccount()

    const googleAccount = linkedAccounts.find(({ providerId }) => providerId === 'google')
    const hasGmailAccount = accounts.some(({ provider }) => provider === 'gmail')

    if (user === null || googleAccount === undefined || hasGmailAccount) return null

    const handleConnect = () =>
        createAccount(
            { provider: 'gmail', email: user.email, betterAuthAccountId: googleAccount.id },
            {
                onSuccess: ({ id }) => {
                    toast.success(t('settings.gmailConnected'))
                    router.push(`/mail?accountId=${id}`)
                },
                onError: (error) => toast.error((isApiError(error) ? getServerMessage(error) : null) ?? t('common.error')),
            },
        )

    return (
        <div className='flex flex-col gap-3 border-b border-border p-4 sm:flex-row sm:items-center sm:justify-between'>
            <div className='flex min-w-0 flex-col gap-0.5'>
                <p className='text-xs font-medium text-foreground'>{t('settings.connectGmail')}</p>
                <p className='text-2xs text-muted-foreground'>{t('settings.connectGmailDesc')}</p>
            </div>
            <Button type='button' size='sm' className='shrink-0' onClick={handleConnect} disabled={isPending}>
                {isPending ? t('common.loading') : t('settings.connectGmail')}
            </Button>
        </div>
    )
}
