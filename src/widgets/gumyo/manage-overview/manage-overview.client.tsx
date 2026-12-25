'use client'

import { useQuery } from '@tanstack/react-query'
import Link from 'next/link'
import type { FC } from 'react'
import type { SessionUser } from '@entities/auth/session.schema'
import { myOverviewQueryOptions } from '@entities/gumyo/my-overview/my-overview.query'
import type { MyOverview } from '@entities/gumyo/my-overview/my-overview.schema'
import { RecordColumns } from '@features/gumyo/record-detail/record-columns'
import { StatusBadge } from '@features/gumyo/status-badge/status-badge'
import { UserRoleBadges } from '@features/gumyo/user-role/user-role-badges'
import { QuotaBar } from '@features/quota-bar/quota-bar'
import { LOAD_ERROR_LABELS } from '@shared/gumyo/constants/label'
import { EmptyState } from '@shared/ui/empty-state'
import { FactList, type FactListItem } from '@shared/ui/fact-list'
import { formatCount } from '@shared/ui/format-count'
import { ListRow } from '@shared/ui/list-row'
import { ListSkeleton } from '@shared/ui/list-skeleton'
import { LoadError } from '@shared/ui/load-error'
import { RowList } from '@shared/ui/row-list'
import { Section } from '@shared/ui/section'
import { Timestamp } from '@shared/ui/timestamp'
import { ConsolePage } from '@widgets/gumyo/console-page/console-page'
import { listOverviewAttention } from '@widgets/gumyo/manage-overview/overview-attention'
import { ServiceRows } from '@widgets/gumyo/manage-overview/service-rows'

export type ManageOverviewProps = { user: Pick<SessionUser, 'name' | 'email' | 'role'>; timezone: string | undefined }

const SKELETON_COUNT = 8
const RESOURCES = [
    { key: 'events', label: '일정', href: '/manage/calendar/events' },
    { key: 'calendarGroups', label: '일정 그룹', href: '/manage/calendar/groups' },
    { key: 'assets', label: '파일', href: '/manage/drive/assets' },
    { key: 'folders', label: '폴더', href: '/manage/drive/folders' },
    { key: 'resumes', label: '이력서', href: '/manage/resume' },
    { key: 'spotifyAccounts', label: 'Spotify 계정', href: '/manage/connections/spotify' },
    { key: 'apiTokens', label: 'API 토큰', href: '/manage/keys?kind=api-token' },
    { key: 'weatherKeys', label: '날씨 키', href: '/manage/keys?kind=weather' },
    { key: 'spotifyKeys', label: 'Spotify 키', href: '/manage/keys?kind=spotify' },
    { key: 'widgetTokens', label: '위젯 토큰', href: '/manage/keys?kind=widget' },
] as const satisfies readonly { key: keyof MyOverview['counts']; label: string; href: string }[]

const createIdentity = ({ user: { name, email, role }, timezone }: ManageOverviewProps): FactListItem[] => [
    { id: 'name', label: '이름', value: name || '이름 없음' },
    { id: 'email', label: '이메일', value: email },
    {
        id: 'role',
        label: '역할',
        isControl: true,
        value: (
            <span className='flex justify-end py-1'>
                <UserRoleBadges role={role || 'user'} />
            </span>
        ),
    },
    { id: 'timezone', label: '시간대', value: timezone ?? '알 수 없음' },
]

const createResources = (counts: MyOverview['counts']): FactListItem[] =>
    RESOURCES.map(({ key, label, href }) => ({
        id: key,
        label,
        value: (
            <Link href={href} prefetch={false} aria-label={`${label} ${formatCount(counts[key])}개 보기`} className='underline underline-offset-4'>
                {formatCount(counts[key])}
            </Link>
        ),
    }))

/** Overview of the signed-in user: what needs attention, every service with its next step, the account, the storage and the resource counts. */
export const ManageOverview: FC<ManageOverviewProps> = ({ user, timezone }) => {
    const { data: overview, error, isFetching, refetch } = useQuery(myOverviewQueryOptions())
    const attentionItems = overview ? listOverviewAttention(overview) : []

    return (
        <ConsolePage title='내 현황'>
            {overview ? (
                <RecordColumns
                    propertiesTitle='내 계정'
                    properties={createIdentity({ user, timezone })}
                    actions={
                        <>
                            <Section title='저장 용량' variant='rail' className='bg-sidebar' contentClassName='px-3.5 py-3'>
                                <QuotaBar {...overview.drive} label='저장 용량' />
                            </Section>
                            <Section title='자원' variant='rail' className='bg-sidebar'>
                                <FactList variant='rail' items={createResources(overview.counts)} />
                            </Section>
                        </>
                    }>
                    <Section title='확인할 연결' count={attentionItems.length}>
                        {attentionItems.length === 0 ? (
                            <EmptyState title='확인할 것이 없습니다.' size='inline' />
                        ) : (
                            <RowList label='확인할 연결' hasClosingLine={false}>
                                {attentionItems.map(({ id, tone, title, stateLabel, href, time }) => (
                                    <ListRow
                                        key={id}
                                        href={href}
                                        title={title}
                                        linkTitle={`${title} · ${stateLabel}`}
                                        trailing={
                                            <>
                                                {time ? <Timestamp value={time.value} format='date' titlePrefix={time.prefix} /> : null}
                                                <StatusBadge tone={tone} label={stateLabel} className='whitespace-nowrap' />
                                            </>
                                        }
                                    />
                                ))}
                            </RowList>
                        )}
                    </Section>
                    <Section title='서비스'>
                        <ServiceRows overview={overview} />
                    </Section>
                </RecordColumns>
            ) : null}
            {!overview && error ? <LoadError {...LOAD_ERROR_LABELS} variant='page' isRetrying={isFetching} onRetry={() => void refetch()} /> : null}
            {!overview && !error ? <ListSkeleton label='불러오는 중' count={SKELETON_COUNT} /> : null}
        </ConsolePage>
    )
}
