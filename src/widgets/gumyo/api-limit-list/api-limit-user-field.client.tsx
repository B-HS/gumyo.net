'use client'

import { useQuery } from '@tanstack/react-query'
import { type FC, type Ref, useState } from 'react'
import { userListQueryOptions } from '@entities/gumyo/user/user.query'
import { OptionCombobox } from '@features/option-combobox/option-combobox'
import { useDebounce } from '@shared/hooks/use-debounce'
import { FormField } from '@shared/ui/form-field'

export type ApiLimitUserFieldProps = {
    id: string
    ref: Ref<HTMLButtonElement>
    value: string
    error?: string
    disabled?: boolean
    onChange: (userId: string) => void
}

const SEARCH_DELAY_MS = 300
const USER_LIMIT = 20
const LABELS = { search: '사용자 찾기', searchPlaceholder: '이메일이나 이름', list: '찾은 사용자' } as const

/** Field that finds a user by email or name. */
export const ApiLimitUserField: FC<ApiLimitUserFieldProps> = ({ id, ref, value, error, disabled, onChange }) => {
    const [search, setSearch] = useState('')
    const [email, setEmail] = useState<string | null>(null)

    const debouncedSearch = useDebounce(search, SEARCH_DELAY_MS)
    const { data, isPending, isError } = useQuery({
        ...userListQueryOptions({ q: debouncedSearch === '' ? undefined : debouncedSearch, sort: 'email', order: 'asc', limit: USER_LIMIT }),
    })

    const isSearching = isPending || search !== debouncedSearch
    const users = isSearching || isError ? [] : data.data

    const getEmptyText = () => {
        if (isSearching && !isError) return '찾는 중'
        return isError ? '찾지 못했습니다. 닫았다가 다시 여세요.' : '찾는 사람이 없습니다.'
    }

    const handleChange = (userId: string) => {
        setEmail(users.find((user) => user.id === userId)?.email ?? null)
        onChange(userId)
    }

    return (
        <FormField label='사용자' htmlFor={id} error={error}>
            <OptionCombobox
                ref={ref}
                id={id}
                label='사용자'
                options={users.map((user) => ({ value: user.id, label: user.email, keywords: [search] }))}
                value={value === '' ? null : value}
                triggerText={email ?? undefined}
                placeholder='사용자 고르기'
                labels={{ ...LABELS, empty: getEmptyText() }}
                isDisabled={disabled}
                aria-invalid={error ? true : undefined}
                aria-describedby={error ? `${id}-error` : undefined}
                onChange={handleChange}
                onQueryChange={(query) => setSearch(query.trim())}
            />
        </FormField>
    )
}
