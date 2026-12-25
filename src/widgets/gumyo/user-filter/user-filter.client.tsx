'use client'

import { useQuery } from '@tanstack/react-query'
import { type FC, useState } from 'react'
import { userListQueryOptions } from '@entities/gumyo/user/user.query'
import type { ListCondition } from '@features/gumyo/list-toolbar/list-toolbar'
import { SearchPicker } from '@features/gumyo/search-picker/search-picker.client'
import { createListHref, type ListAddress } from '@shared/gumyo/lib/list-query'
import { useDebounce } from '@shared/hooks/use-debounce'
import { useSearchNavigation } from '@shared/hooks/use-search-navigation'

export type UserFilterProps = ListAddress & {
    /** Result of `useUserCondition`, whose text the cell shows. */
    condition: ListCondition | null
    /** Whether the viewer has `user:list`. The cell is left out without it. */
    canListUsers: boolean
}

const SEARCH_DELAY_MS = 300
const USER_LIMIT = 20
const LABELS = {
    placeholder: '모든 사용자',
    search: '사용자 찾기',
    searchPlaceholder: '이메일이나 이름',
    list: '찾은 사용자',
    empty: '찾는 사람이 없습니다.',
} as const

/** Narrows a list to one user, who is found by email or name. Only `userId` goes into the address. */
export const UserFilter: FC<UserFilterProps> = ({ pathname, query, condition, canListUsers }) => {
    const [search, setSearch] = useState<string | null>(null)

    const debouncedSearch = useDebounce(search, SEARCH_DELAY_MS)
    const { navigate } = useSearchNavigation()
    const { data, isPending, isError, refetch } = useQuery({
        ...userListQueryOptions({ q: search === null || search === '' ? undefined : search, sort: 'email', order: 'asc', limit: USER_LIMIT }),
        enabled: canListUsers && search !== null && (search === '' || search === debouncedSearch),
    })

    if (!canListUsers) return null

    const userId = query.userId?.toString()

    const handleSearch = (nextSearch: string) => {
        setSearch(nextSearch)
        if (isError && nextSearch === search) void refetch()
    }

    return (
        <SearchPicker
            label='사용자'
            options={data?.data.map(({ id, email }) => ({ value: id, label: email })) ?? []}
            selected={userId === undefined || condition === null ? null : { value: userId, label: condition.value }}
            labels={LABELS}
            isSearching={isPending}
            hasFailed={isError}
            onSearch={handleSearch}
            onSelect={(nextUserId) => navigate(createListHref(pathname, query, { userId: nextUserId }))}
        />
    )
}
