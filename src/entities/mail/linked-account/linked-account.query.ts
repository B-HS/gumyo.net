import { queryOptions } from '@tanstack/react-query'
import { z } from 'zod'
import { authClient } from '@entities/auth/auth-client'
import { ApiError } from '@shared/api/api-error'
import { QUERY_KEY } from '@shared/query/query-key'

const GOOGLE_PROVIDER = 'google'
const GMAIL_SCOPES = ['https://www.googleapis.com/auth/gmail.modify', 'https://www.googleapis.com/auth/gmail.send']

const linkedAccountsSchema = z.array(z.object({ id: z.string(), providerId: z.string(), scopes: z.array(z.string()).default([]) }))

type LinkedAccount = z.infer<typeof linkedAccountsSchema>[number]

export const readLinkedAccounts = async () => {
    const { data, error } = await authClient.listAccounts()
    if (error) throw new ApiError('INTERNAL_ERROR', error.message, { status: error.status })
    return linkedAccountsSchema.parse(data)
}

export const linkedAccountsQueryOptions = (userId: string | undefined) =>
    queryOptions({
        queryKey: [...QUERY_KEY.VIEWER.ALL, 'linked-accounts', userId],
        queryFn: readLinkedAccounts,
        enabled: userId !== undefined,
        refetchOnWindowFocus: false,
    })

/** Whether Google allowed the hub to read and send mail for the account. */
export const hasGmailScopes = ({ scopes }: LinkedAccount) => GMAIL_SCOPES.every((scope) => scopes.includes(scope))

/** Finds the linked Google account, preferring one that may use Gmail. */
export const findGoogleAccount = (accounts: readonly LinkedAccount[]) => {
    const googleAccounts = accounts.filter(({ providerId }) => providerId === GOOGLE_PROVIDER)
    return googleAccounts.find(hasGmailScopes) ?? googleAccounts[0]
}
