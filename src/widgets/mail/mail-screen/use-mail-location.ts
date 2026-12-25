'use client'

import { useQuery } from '@tanstack/react-query'
import { useSearchParams } from 'next/navigation'
import { useState } from 'react'
import { mailboxAccountsQueryOptions } from '@entities/mailbox/mailbox-account.query'
import { mailboxFoldersQueryOptions, useMailboxFolderMap } from '@entities/mailbox/mailbox-folder.query'
import type { MailboxFolder } from '@entities/mailbox/mailbox.schema'
import type { MailboxMessageListParams } from '@entities/mailbox/mailbox.type'
import { parsePositiveInt } from '@shared/lib/parse-positive-int'
import { mergeSearch } from '@shared/lib/search-params'
import { useRouter } from '@shared/mail/i18n/navigation'

const MAIL_PATH = '/mail'
const MESSAGE_PAGE_SIZE = 20
const STARRED_VALUE = 'true'

type LocationChanges = Partial<Record<'accountId' | 'folderId' | 'messageId' | 'starred' | 'q', string | number | undefined>>

const readId = (value: string | null) => parsePositiveInt(value ?? '') ?? undefined

/**
 * Reads the account, folder, message and search of the mail screen from the address, and changes them there.
 * An account or folder that does not exist falls back to the first account or to its inbox. The first account is kept while the accounts are reordered.
 */
export const useMailLocation = () => {
    const [defaultAccountId, setDefaultAccountId] = useState<number>()

    const router = useRouter()
    const searchParams = useSearchParams()
    const { data: accounts = [], isPending: isAccountsPending } = useQuery(mailboxAccountsQueryOptions())
    const { data: foldersByAccount } = useMailboxFolderMap(accounts.map(({ id }) => id))

    const hasAccount = (accountId: number | undefined) => accounts.some(({ id }) => id === accountId)
    const firstAccountId = accounts[0]?.id
    const fallbackAccountId = hasAccount(defaultAccountId) ? defaultAccountId : firstAccountId
    if (fallbackAccountId !== undefined && fallbackAccountId !== defaultAccountId) setDefaultAccountId(fallbackAccountId)

    const requestedAccountId = readId(searchParams.get('accountId'))
    const accountId = hasAccount(requestedAccountId) ? requestedAccountId : fallbackAccountId
    const { data: folders = [], isPending: isFoldersPending, isSuccess: hasLoadedFolders } = useQuery(mailboxFoldersQueryOptions(accountId))

    const requestedFolderId = readId(searchParams.get('folderId'))
    const canUseRequestedFolder = requestedFolderId !== undefined && (!hasLoadedFolders || folders.some(({ id }) => id === requestedFolderId))
    const folderId = canUseRequestedFolder ? requestedFolderId : folders.find(({ type }) => type === 'inbox')?.id
    const isStarredView = searchParams.get('starred') === STARRED_VALUE
    const isFolderResolving = accountId !== undefined && !isStarredView && folderId === undefined && isFoldersPending
    const searchQuery = searchParams.get('q') || undefined

    const listParams: MailboxMessageListParams = isStarredView
        ? { accountId, isStarred: true, limit: MESSAGE_PAGE_SIZE }
        : { accountId: isFolderResolving ? undefined : accountId, folderId, limit: MESSAGE_PAGE_SIZE }

    const move = (changes: LocationChanges, method: 'push' | 'replace' = 'push') =>
        router[method](`${MAIL_PATH}${mergeSearch(searchParams.toString(), changes)}`)

    return {
        accounts,
        account: accounts.find(({ id }) => id === accountId),
        accountId,
        foldersByAccount,
        folderId,
        folderName: folders.find(({ id }) => id === folderId)?.name ?? null,
        messageId: readId(searchParams.get('messageId')),
        isStarredView,
        searchQuery,
        listParams,
        isListPreparing: isAccountsPending || isFolderResolving,
        openFolder: (folder: MailboxFolder) =>
            move({ accountId: folder.accountId, folderId: folder.id, starred: undefined, messageId: undefined, q: undefined }),
        openStarred: (starredAccountId: number) =>
            move({ accountId: starredAccountId, starred: STARRED_VALUE, folderId: undefined, messageId: undefined, q: undefined }),
        openAccount: (nextAccountId: number) => {
            const inbox = foldersByAccount[nextAccountId]?.find(({ type }) => type === 'inbox')
            move({ accountId: nextAccountId, folderId: inbox?.id, starred: undefined, messageId: undefined })
        },
        openMessage: (messageId: number) => move({ messageId }),
        closeMessage: () => move({ messageId: undefined }),
        search: (query: string, options?: { replace?: boolean }) =>
            move({ q: query, messageId: undefined }, options?.replace && searchQuery ? 'replace' : 'push'),
    }
}
