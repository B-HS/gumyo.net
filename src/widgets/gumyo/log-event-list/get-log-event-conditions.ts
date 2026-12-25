import { withLogEventPeriod } from '@entities/gumyo/log-event/log-event.api'
import { LOG_SEVERITY } from '@entities/gumyo/log-event/log-event.schema'
import { createPeriodConditions } from '@features/gumyo/list-toolbar/create-period-conditions'
import type { ListCondition } from '@features/gumyo/list-toolbar/list-toolbar'
import { hasListConditions } from '@shared/gumyo/lib/list-query'
import { formatDateOnly } from '@shared/lib/date-only'
import { ALL_STATES, type LogEventListAddress } from '@widgets/gumyo/log-event-list/log-event-list-query'

export const SEVERITY_OPTIONS = [
    { value: LOG_SEVERITY.WARN.toString(), label: 'WARN 이상' },
    { value: LOG_SEVERITY.ERROR.toString(), label: 'ERROR 이상' },
    { value: LOG_SEVERITY.FATAL.toString(), label: 'FATAL' },
]

/** Which of its two plain views the list shows, or `null` when the viewer narrowed it further. */
export const getPlainView = ({ state, severityGte, ...query }: LogEventListAddress) => {
    if (hasListConditions(query)) return null
    if (state === 'unresolved' && severityGte === LOG_SEVERITY.ERROR) return 'first'
    return state === ALL_STATES && severityGte === undefined ? 'all' : null
}

/**
 * Conditions of the list that are on. The state is left out, because its control always shows one.
 * A user or a path without a first day is searched for seven days only, and the condition says so.
 */
export const getLogEventConditions = (query: LogEventListAddress, userCondition: ListCondition | null): readonly ListCondition[] => {
    const { severityGte, service, errorCode, deviceId, correlationId, path, from, to } = query
    const severity = SEVERITY_OPTIONS.find(({ value }) => value === severityGte?.toString())
    const searchedFrom = withLogEventPeriod(query).from
    const period = to && searchedFrom ? `${formatDateOnly(searchedFrom)}부터 7일` : '최근 7일'
    const showSearched = (value: string) => (from ? value : `${value} · ${period}`)

    return [
        ...(severity && getPlainView(query) === null ? [{ name: '심각도', value: severity.label, params: ['severityGte'] }] : []),
        ...(service ? [{ name: '서비스', value: service, params: ['service'] }] : []),
        ...(errorCode ? [{ name: '오류 코드', value: errorCode, params: ['errorCode'], isMono: true }] : []),
        ...(deviceId ? [{ name: '기기', value: deviceId, params: ['deviceId'], isMono: true }] : []),
        ...(userCondition ? [{ ...userCondition, value: showSearched(userCondition.value) }] : []),
        ...(correlationId ? [{ name: '상관 ID', value: correlationId, params: ['correlationId'], isMono: true }] : []),
        ...(path ? [{ name: '주소', value: showSearched(path), params: ['path'], isMono: true }] : []),
        ...createPeriodConditions({ from, to }),
    ]
}
