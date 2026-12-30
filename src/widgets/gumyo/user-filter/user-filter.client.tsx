'use client'

import { type FC } from 'react'
import { userListQueryOptions } from '@entities/gumyo/user/user.query'
import type { ListCondition } from '@features/gumyo/list-toolbar/list-toolbar'
import { SearchPicker } from '@features/gumyo/search-picker/search-picker.client'
import { useRemoteSearch } from '@features/gumyo/search-picker/use-remote-search'
import { createListHref, type ListAddress } from '@shared/gumyo/lib/list-query'
import { useSearchNavigation } from '@shared/hooks/use-search-navigation'

export type UserFilterProps = ListAddress & {
    /** Result of `useUserCondition`, whose text the cell shows. */
    condition: ListCondition | null
    /** Whether the viewer has `user:list`. The cell is left out without it. */
    canListUsers: boolean
}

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
    const { navigate } = useSearchNavigation()
    const { data, ...searchProps } = useRemoteSearch({
        createOptions: (text) => userListQueryOptions({ q: text || undefined, sort: 'email', order: 'asc', limit: USER_LIMIT }),
        isEnabled: canListUsers,
    })

    if (!canListUsers) return null

    const userId = query.userId?.toString()

    return (
        <SearchPicker
            label='사용자'
            options={data?.data.map(({ id, email }) => ({ value: id, label: email })) ?? []}
            selected={userId === undefined || condition === null ? null : { value: userId, label: condition.value }}
            labels={LABELS}
            {...searchProps}
            onSelect={(nextUserId) => navigate(createListHref(pathname, query, { userId: nextUserId }))}
        />
    )
}
