'use client'

import { type FC, type PropsWithChildren, type ReactNode, useRef } from 'react'
import { createListHref, createResetHref, type ListAddress } from '@shared/gumyo/lib/list-query'
import { ConditionBar } from '@shared/ui/condition-bar'
import { FilterBar } from '@shared/ui/filter-bar'
import { SearchForm } from '@shared/ui/search-form'
import { useFocusHandoff } from '@shared/ui/use-focus-handoff'

/** A condition that is on. `params` are the names it has in the address, and removing the condition removes all of them. */
export type ListCondition = { name: string; value: string; params: readonly string[]; isMono?: boolean }

export type ListToolbarProps = PropsWithChildren<
    ListAddress & {
        label: string
        search?: { label: string; placeholder: string; maxLength?: number }
        conditions?: readonly ListCondition[]
        /** Cells at the end of the bar, such as a button that creates a record. */
        end?: ReactNode
    }
>

const SEARCH_PARAM = 'q'
const CONTROL_SELECTOR = 'input:not([type=hidden]), select, a, button'
const CONDITION_LABELS = { list: '켜진 조건', remove: '{name} 조건 빼기', reset: '초기화' } as const

/** Filter bar of a list. The controls are `children`, and the conditions that are on follow in a second line. The search word is added to them. */
export const ListToolbar: FC<ListToolbarProps> = ({ pathname, query, label, search, conditions = [], end, children }) => {
    const barRef = useRef<HTMLDivElement>(null)

    const conditionsRef = useFocusHandoff(() => () => barRef.current?.querySelector<HTMLElement>(CONTROL_SELECTOR))

    const keyword = query[SEARCH_PARAM]?.toString() ?? ''
    const keywordConditions: readonly ListCondition[] = search && keyword !== '' ? [{ name: '검색어', value: keyword, params: [SEARCH_PARAM] }] : []
    const keptParams = Object.fromEntries(
        Object.entries(query)
            .filter(([name]) => name !== 'page')
            .map(([name, value]) => [name, value?.toString()]),
    )
    const items = [...keywordConditions, ...conditions].map(({ name, value, params, isMono }) => ({
        id: params.join(),
        label: `${name}: ${value}`,
        name,
        isMono,
        removeHref: createListHref(pathname, query, Object.fromEntries(params.map((param) => [param, undefined]))),
    }))

    return (
        <div data-slot='list-toolbar' className='flex shrink-0 flex-col'>
            <div ref={barRef} role='group' aria-label={label}>
                <FilterBar>
                    {search ? (
                        <SearchForm
                            action={pathname}
                            name={SEARCH_PARAM}
                            defaultValue={keyword}
                            keptParams={keptParams}
                            maxLength={search.maxLength}
                            formLabel={`${label} 검색`}
                            inputLabel={search.label}
                            placeholder={search.placeholder}
                            submitLabel='검색'
                            className='border-e border-border'
                        />
                    ) : null}
                    {children}
                    {end ? <div className='ms-auto flex shrink-0 items-stretch'>{end}</div> : null}
                </FilterBar>
            </div>
            {items.length > 0 ? (
                <div ref={conditionsRef}>
                    <ConditionBar labels={CONDITION_LABELS} items={items} resetHref={createResetHref({ pathname, query })} />
                </div>
            ) : null}
        </div>
    )
}
