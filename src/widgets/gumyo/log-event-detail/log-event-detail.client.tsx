'use client'

import { useQuery } from '@tanstack/react-query'
import { Copy, Ellipsis, Filter } from 'lucide-react'
import Link from 'next/link'
import type { FC, ReactNode } from 'react'
import { logEventListQueryOptions, logEventQueryOptions } from '@entities/gumyo/log-event/log-event.query'
import type { LogEvent } from '@entities/gumyo/log-event/log-event.schema'
import { PageFrame } from '@features/app-shell/page-frame'
import { JsonEditor } from '@features/gumyo/json-editor/json-editor.client'
import { NeighborNav } from '@features/gumyo/neighbor-nav/neighbor-nav'
import { RecordColumns } from '@features/gumyo/record-detail/record-columns'
import { RecordHeader } from '@features/gumyo/record-detail/record-header'
import { SeverityBadge } from '@features/gumyo/severity-badge/severity-badge'
import { StatusBadge } from '@features/gumyo/status-badge/status-badge'
import { LOAD_ERROR_LABELS } from '@shared/gumyo/constants/label'
import { isMissing } from '@shared/gumyo/lib/error-message'
import { createListHref } from '@shared/gumyo/lib/list-query'
import { copyText } from '@shared/lib/copy-text'
import { ActionMenu, type ActionMenuItem } from '@shared/ui/action-menu'
import { BarButton } from '@shared/ui/bar-button'
import { BarIconButton } from '@shared/ui/bar-icon-button'
import { BottomBar } from '@shared/ui/bottom-bar'
import { EmptyState } from '@shared/ui/empty-state'
import { ListSkeleton } from '@shared/ui/list-skeleton'
import { LoadError } from '@shared/ui/load-error'
import { PageBarTrail } from '@shared/ui/page-bar-trail'
import { Section } from '@shared/ui/section'
import { Timestamp } from '@shared/ui/timestamp'
import { LogEventMissing } from '@widgets/gumyo/log-event-detail/log-event-missing'
import { useLogEventResolution } from '@widgets/gumyo/log-event-detail/use-log-event-resolution'
import { LOG_EVENT_LIST_PATH, logEventListSchema, toLogEventListQuery } from '@widgets/gumyo/log-event-list/log-event-list-query'
import { useRecordNeighbors } from '@widgets/gumyo/record-nav/use-record-neighbors'

export type LogEventDetailProps = { eventId: number; listSearch: string | undefined; canWrite: boolean }

const JSON_INDENT = 4
const DETAILS_TITLE = '자세한 내용'

const createFilterHref = (condition: Partial<Pick<LogEvent, 'correlationId' | 'errorCode' | 'deviceId'>>) =>
    createListHref(LOG_EVENT_LIST_PATH, {}, Object.fromEntries(Object.entries(condition).map(([name, value]) => [name, value ?? undefined])))

const hasDetails = (details: LogEvent['details']) => {
    if (details === null || details === '') return false
    return typeof details !== 'object' || Object.keys(details).length > 0
}

const showValue = (value: ReactNode) => value ?? <span className='text-muted-foreground'>없음</span>

const createFacts = ({ occurredAt, createdAt, service, deviceId }: LogEvent) => [
    { id: 'occurred', label: '발생', value: occurredAt === null ? '없음' : <Timestamp value={occurredAt} />, isMuted: occurredAt === null },
    { id: 'received', label: '수신', value: <Timestamp value={createdAt} /> },
    { id: 'service', label: '서비스', value: service },
    { id: 'device', label: '기기', value: deviceId ?? '없음', isMuted: deviceId === null },
]

const createProperties = ({ category, firmwareVersion, source, retryCount, sessionId, correlationId, ingestIp }: LogEvent) => [
    { id: 'category', label: '분류', value: showValue(category) },
    { id: 'firmware', label: '펌웨어', value: showValue(firmwareVersion), isMono: firmwareVersion !== null },
    { id: 'source', label: '출처', value: showValue(source) },
    { id: 'retry', label: '재시도 수', value: showValue(retryCount) },
    { id: 'session', label: '세션 ID', value: showValue(sessionId), isMono: sessionId !== null },
    {
        id: 'correlation',
        label: '상관 ID',
        value: correlationId ? (
            <Link href={createFilterHref({ correlationId })} className='underline underline-offset-4'>
                {correlationId}
            </Link>
        ) : (
            showValue(null)
        ),
        isMono: Boolean(correlationId),
    },
    { id: 'ip', label: '수신 IP', value: showValue(ingestIp), isMono: ingestIp !== null },
]

const createMenuItems = ({ correlationId, errorCode, deviceId }: LogEvent): ActionMenuItem[] => [
    ...(correlationId
        ? [
              {
                  key: 'copy-correlation',
                  label: '상관 ID 복사',
                  icon: <Copy />,
                  onSelect: () => void copyText(correlationId, { success: '상관 ID 복사됨', error: '상관 ID 복사 실패' }),
              },
          ]
        : []),
    { key: 'same-error', label: '이 오류 코드만 보기', icon: <Filter />, href: createFilterHref({ errorCode }) },
    ...(deviceId ? [{ key: 'same-device', label: '이 기기만 보기', icon: <Filter />, href: createFilterHref({ deviceId }) }] : []),
]

export const LogEventDetail: FC<LogEventDetailProps> = ({ eventId, listSearch, canWrite }) => {
    const { data: event, error, isFetching, refetch } = useQuery(logEventQueryOptions(eventId))
    const { listHref, ...neighbors } = useRecordNeighbors({
        recordId: eventId,
        listSearch,
        listPath: LOG_EVENT_LIST_PATH,
        schema: logEventListSchema,
        createOptions: (query) => logEventListQueryOptions(toLogEventListQuery(query)),
        getId: ({ id }: LogEvent) => id,
        createPath: (id) => `${LOG_EVENT_LIST_PATH}/${id}`,
    })
    const { resolve, reopen, isBusy } = useLogEventResolution()

    if (isMissing(error)) return <LogEventMissing listHref={listHref} />

    const isResolved = event !== undefined && event.resolvedAt !== null

    const handleResolutionChange = () => (isResolved ? reopen(eventId) : resolve(eventId))

    return (
        <PageFrame
            back={{ href: listHref, label: '로그 이벤트 목록' }}
            trail={<PageBarTrail label='현재 위치' items={[{ label: '로그', href: listHref }, { label: event?.errorCode ?? '이벤트' }]} />}
            end={
                <>
                    <NeighborNav {...neighbors} />
                    {event ? (
                        <ActionMenu
                            items={createMenuItems(event)}
                            trigger={
                                <BarIconButton label='더보기'>
                                    <Ellipsis aria-hidden='true' />
                                </BarIconButton>
                            }
                        />
                    ) : null}
                </>
            }
            bottom={
                event ? (
                    <BottomBar
                        className='max-md:sticky max-md:bottom-0'
                        status={
                            event.resolvedAt === null ? (
                                <span className='text-2xs text-muted-foreground'>미해결</span>
                            ) : (
                                <>
                                    <span className='text-2xs text-muted-foreground'>해결</span>
                                    <Timestamp value={event.resolvedAt} />
                                </>
                            )
                        }
                        actions={
                            canWrite ? (
                                <BarButton
                                    label={isResolved ? '되돌리기' : '해결 표시'}
                                    tone={isResolved ? 'default' : 'primary'}
                                    isBusy={isBusy}
                                    onClick={handleResolutionChange}
                                />
                            ) : undefined
                        }
                    />
                ) : undefined
            }>
            {event ? (
                <>
                    <RecordHeader
                        title={event.errorCode}
                        description={event.errorDescription}
                        badges={
                            <>
                                <SeverityBadge severity={event.severity} />
                                <StatusBadge tone={isResolved ? 'success' : 'neutral'} label={isResolved ? '해결됨' : '미해결'} />
                            </>
                        }
                        facts={createFacts(event)}
                    />
                    <RecordColumns properties={createProperties(event)}>
                        {hasDetails(event.details) ? (
                            <JsonEditor title={DETAILS_TITLE} value={JSON.stringify(event.details, null, JSON_INDENT)} isReadOnly />
                        ) : (
                            <Section title={DETAILS_TITLE} className='grow'>
                                <EmptyState title='자세한 내용이 없습니다.' size='section' />
                            </Section>
                        )}
                    </RecordColumns>
                </>
            ) : null}
            {!event && error ? (
                <LoadError {...LOAD_ERROR_LABELS} variant='page' headingTag='h1' isRetrying={isFetching} onRetry={() => void refetch()} />
            ) : null}
            {!event && !error ? <ListSkeleton label='불러오는 중' count={8} /> : null}
        </PageFrame>
    )
}
