'use client'

import { type FC } from 'react'
import { adminMailAccountListQueryOptions } from '@entities/gumyo/mail-account/mail-account.query'
import type { ListCondition } from '@features/gumyo/list-toolbar/list-toolbar'
import { SearchPicker } from '@features/gumyo/search-picker/search-picker.client'
import { useRemoteSearch } from '@features/gumyo/search-picker/use-remote-search'
import { createListHref, type ListAddress } from '@shared/gumyo/lib/list-query'
import { useSearchNavigation } from '@shared/hooks/use-search-navigation'

type SyncAccountFilterProps = ListAddress & {
    /** Result of `useAccountCondition`, whose text the cell shows. */
    condition: ListCondition | null
}

const ACCOUNT_LIMIT = 20
const LABELS = {
    placeholder: '모든 계정',
    search: '계정 찾기',
    searchPlaceholder: '메일 주소',
    list: '찾은 계정',
    empty: '찾는 계정이 없습니다.',
} as const

/** Narrows a list to one mail account, which is found by its email among those of the chosen user. Only `accountId` goes into the address. */
export const SyncAccountFilter: FC<SyncAccountFilterProps> = ({ pathname, query, condition }) => {
    const { navigate } = useSearchNavigation()
    const { data, ...searchProps } = useRemoteSearch({
        createOptions: (text) => adminMailAccountListQueryOptions({ q: text || undefined, userId: query.userId?.toString(), limit: ACCOUNT_LIMIT }),
    })

    const accountId = query.accountId?.toString()

    return (
        <SearchPicker
            label='계정'
            options={data?.data.map(({ id, email }) => ({ value: id.toString(), label: email })) ?? []}
            selected={accountId === undefined || condition === null ? null : { value: accountId, label: condition.value }}
            labels={LABELS}
            {...searchProps}
            onSelect={(nextAccountId) => navigate(createListHref(pathname, query, { accountId: nextAccountId }))}
        />
    )
}
