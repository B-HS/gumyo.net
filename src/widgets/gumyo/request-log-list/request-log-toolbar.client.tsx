'use client'

import type { FC } from 'react'
import { createPeriodConditions } from '@features/gumyo/list-toolbar/create-period-conditions'
import { ListDateRange } from '@features/gumyo/list-toolbar/list-date-range.client'
import { ListToggleGroup } from '@features/gumyo/list-toolbar/list-toggle-group'
import { type ListCondition, ListToolbar } from '@features/gumyo/list-toolbar/list-toolbar'
import type { ListAddress } from '@shared/gumyo/lib/list-query'
import { SearchForm } from '@shared/ui/search-form'
import type { RequestLogListAddress } from '@widgets/gumyo/request-log-list/request-log-list-query'
import { useUserCondition } from '@widgets/gumyo/user-filter/use-user-condition'
import { UserFilter } from '@widgets/gumyo/user-filter/user-filter.client'

export type RequestLogToolbarProps = {
    pathname: string
    query: Omit<RequestLogListAddress, 'path'> & ListAddress['query']
    label: string
    /** Name in the address of the text that is looked for in the requested address. */
    pathParam: string
    /** Conditions that only this kind of request has. */
    conditions?: readonly ListCondition[]
    /** Whether the viewer has `user:list`. */
    canListUsers: boolean
    /** Whether the viewer has `user:get`. */
    canOpenUsers: boolean
}

const STATUS_PARAM = 'status'
const STATUS_LENGTH = 3
const FAILED_LABEL = '실패만'
const FAILED_OPTIONS = [{ value: 'true', label: FAILED_LABEL }]

/** Filters that every list of recorded requests has. */
export const RequestLogToolbar: FC<RequestLogToolbarProps> = ({ pathname, query, label, pathParam, conditions = [], canListUsers, canOpenUsers }) => {
    const userCondition = useUserCondition({ userId: query.userId, canOpenUsers })

    const { status, failedOnly, from, to } = query
    const address = { pathname, query }
    const path = query[pathParam]?.toString()
    const keptParams = Object.fromEntries(Object.entries({ ...query, page: undefined }).map(([name, value]) => [name, value?.toString()]))
    const shownConditions: readonly ListCondition[] = [
        ...(path ? [{ name: '주소', value: path, params: [pathParam], isMono: true }] : []),
        ...(status === undefined ? [] : [{ name: '응답 코드', value: status.toString(), params: [STATUS_PARAM], isMono: true }]),
        ...(failedOnly ? [{ name: '결과', value: FAILED_LABEL, params: ['failedOnly'] }] : []),
        ...conditions,
        ...(userCondition ? [userCondition] : []),
        ...createPeriodConditions({ from, to }),
    ]

    return (
        <ListToolbar {...address} label={label} conditions={shownConditions}>
            <ListToggleGroup {...address} label='결과' param='failedOnly' allLabel='전체' options={FAILED_OPTIONS} />
            <SearchForm
                action={pathname}
                name={pathParam}
                defaultValue={path ?? ''}
                keptParams={keptParams}
                formLabel='주소로 거르기'
                inputLabel='주소'
                placeholder='주소'
                submitLabel='검색'
                className='min-w-52 border-e border-border'
            />
            <SearchForm
                action={pathname}
                name={STATUS_PARAM}
                defaultValue={status?.toString() ?? ''}
                keptParams={keptParams}
                maxLength={STATUS_LENGTH}
                formLabel='응답 코드로 거르기'
                inputLabel='응답 코드'
                placeholder='응답 코드'
                submitLabel='찾기'
                className='min-w-52 flex-none border-e border-border'
            />
            <UserFilter {...address} condition={userCondition} canListUsers={canListUsers && canOpenUsers} />
            <ListDateRange {...address} label='기간' />
        </ListToolbar>
    )
}
