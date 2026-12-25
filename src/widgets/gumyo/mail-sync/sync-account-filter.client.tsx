'use client'

import { useQuery } from '@tanstack/react-query'
import { type FC, useState } from 'react'
import { adminMailAccountListQueryOptions } from '@entities/gumyo/mail-account/mail-account.query'
import type { ListCondition } from '@features/gumyo/list-toolbar/list-toolbar'
import { SearchPicker } from '@features/gumyo/search-picker/search-picker.client'
import { createListHref, type ListAddress } from '@shared/gumyo/lib/list-query'
import { useDebounce } from '@shared/hooks/use-debounce'
import { useSearchNavigation } from '@shared/hooks/use-search-navigation'

type SyncAccountFilterProps = ListAddress & {
    /** Result of `useAccountCondition`, whose text the cell shows. */
    condition: ListCondition | null
}

const SEARCH_DELAY_MS = 300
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
    const [search, setSearch] = useState<string | null>(null)

    const debouncedSearch = useDebounce(search, SEARCH_DELAY_MS)
    const { navigate } = useSearchNavigation()
    const { data, isPending, isError, refetch } = useQuery({
        ...adminMailAccountListQueryOptions({
            q: search === null || search === '' ? undefined : search,
            userId: query.userId?.toString(),
            limit: ACCOUNT_LIMIT,
        }),
        enabled: search !== null && (search === '' || search === debouncedSearch),
    })

    const accountId = query.accountId?.toString()

    const handleSearch = (nextSearch: string) => {
        setSearch(nextSearch)
        if (isError && nextSearch === search) void refetch()
    }

    return (
        <SearchPicker
            label='계정'
            options={data?.data.map(({ id, email }) => ({ value: id.toString(), label: email })) ?? []}
            selected={accountId === undefined || condition === null ? null : { value: accountId, label: condition.value }}
            labels={LABELS}
            isSearching={isPending}
            hasFailed={isError}
            onSearch={handleSearch}
            onSelect={(nextAccountId) => navigate(createListHref(pathname, query, { accountId: nextAccountId }))}
        />
    )
}
