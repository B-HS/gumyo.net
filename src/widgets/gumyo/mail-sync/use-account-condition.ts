'use client'

import { useQuery } from '@tanstack/react-query'
import { adminMailAccountQueryOptions } from '@entities/gumyo/mail-account/mail-account.query'
import type { ListCondition } from '@features/gumyo/list-toolbar/list-toolbar'
import { isNotFoundError } from '@shared/api/api-error'

const ACCOUNT_CONDITION = { name: '계정', params: ['accountId'] } as const
const FIRST_ID = 1

/** Condition of a list that shows one mail account of any user, or `null` without `accountId`. It has the email even when the list is empty. */
export const useAccountCondition = (accountId: number | undefined): ListCondition | null => {
    const { data, error } = useQuery({ ...adminMailAccountQueryOptions(accountId ?? FIRST_ID), enabled: accountId !== undefined })

    if (accountId === undefined) return null
    if (isNotFoundError(error)) return { ...ACCOUNT_CONDITION, value: '없는 계정' }
    return { ...ACCOUNT_CONDITION, value: data?.email ?? '고른 계정' }
}
