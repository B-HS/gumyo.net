'use client'

import { useQuery } from '@tanstack/react-query'
import type { FC } from 'react'
import { logStatsQueryOptions } from '@entities/gumyo/log-event/log-event.query'
import { ListDateRange } from '@features/gumyo/list-toolbar/list-date-range.client'
import { ListSelect } from '@features/gumyo/list-toolbar/list-select.client'
import { ListToggleGroup } from '@features/gumyo/list-toolbar/list-toggle-group'
import { ListToolbar } from '@features/gumyo/list-toolbar/list-toolbar'
import { SearchForm } from '@shared/ui/search-form'
import { getLogEventConditions, SEVERITY_OPTIONS } from '@widgets/gumyo/log-event-list/get-log-event-conditions'
import {
    ALL_STATES,
    createServiceStatsQuery,
    LOG_EVENT_LIST_PATH,
    type LogEventListAddress,
} from '@widgets/gumyo/log-event-list/log-event-list-query'
import { useUserCondition } from '@widgets/gumyo/user-filter/use-user-condition'
import { UserFilter } from '@widgets/gumyo/user-filter/user-filter.client'

export type LogEventToolbarProps = {
    query: LogEventListAddress
    /** Whether the viewer has `user:list`. */
    canListUsers: boolean
    /** Whether the viewer has `user:get`. */
    canOpenUsers: boolean
}

const STATE_OPTIONS = [
    { value: 'unresolved', label: '미해결' },
    { value: 'resolved', label: '해결됨' },
    { value: ALL_STATES, label: '전체' },
]
const TEXT_FILTERS = [
    { param: 'errorCode', label: '오류 코드' },
    { param: 'deviceId', label: '기기' },
] as const

export const LogEventToolbar: FC<LogEventToolbarProps> = ({ query, canListUsers, canOpenUsers }) => {
    const { data: serviceStats = [] } = useQuery(logStatsQueryOptions(createServiceStatsQuery()))
    const userCondition = useUserCondition({ userId: query.userId, canOpenUsers })

    const address = { pathname: LOG_EVENT_LIST_PATH, query }
    const services = [...new Set([...(query.service ? [query.service] : []), ...serviceStats.map(({ key }) => key)])].toSorted()
    const keptParams = Object.fromEntries(Object.entries({ ...query, page: undefined }).map(([name, value]) => [name, value?.toString()]))

    return (
        <ListToolbar {...address} label='로그 이벤트' conditions={getLogEventConditions(query, userCondition)}>
            <ListToggleGroup {...address} label='해결 여부' param='state' options={STATE_OPTIONS} />
            <ListSelect {...address} label='심각도' param='severityGte' allLabel='전체 심각도' options={SEVERITY_OPTIONS} />
            <ListSelect
                {...address}
                label='서비스'
                param='service'
                allLabel='전체 서비스'
                options={services.map((service) => ({ value: service, label: service }))}
            />
            {TEXT_FILTERS.map(({ param, label }) => (
                <SearchForm
                    key={param}
                    action={LOG_EVENT_LIST_PATH}
                    name={param}
                    defaultValue={query[param] ?? ''}
                    keptParams={keptParams}
                    formLabel={`${label}로 거르기`}
                    inputLabel={label}
                    placeholder={label}
                    submitLabel='찾기'
                    className='min-w-52 border-e border-border'
                />
            ))}
            <UserFilter {...address} condition={userCondition} canListUsers={canListUsers} />
            <ListDateRange {...address} label='기간' />
        </ListToolbar>
    )
}
