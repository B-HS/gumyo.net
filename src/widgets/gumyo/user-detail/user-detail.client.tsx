'use client'

import { useQuery } from '@tanstack/react-query'
import { Activity, Copy, Ellipsis, MonitorSmartphone, ScrollText } from 'lucide-react'
import { type FC, useState } from 'react'
import type { RequestLogListQuery } from '@entities/gumyo/request-log/request-log.api'
import { userSessionListQueryOptions } from '@entities/gumyo/user-session/user-session.query'
import { isBanActive } from '@entities/gumyo/user/is-ban-active'
import { userDetailQueryOptions, userListQueryOptions } from '@entities/gumyo/user/user.query'
import { type User, userListQuerySchema } from '@entities/gumyo/user/user.schema'
import { PageFrame } from '@features/app-shell/page-frame'
import { NeighborNav } from '@features/gumyo/neighbor-nav/neighbor-nav'
import { RecordHeader } from '@features/gumyo/record-detail/record-header'
import { UserRoleBadges } from '@features/gumyo/user-role/user-role-badges'
import { UserStatus } from '@features/gumyo/user-status/user-status'
import { QuotaBar } from '@features/quota-bar/quota-bar'
import { LOAD_ERROR_LABELS } from '@shared/gumyo/constants/label'
import { isMissing } from '@shared/gumyo/lib/error-message'
import { createListHref } from '@shared/gumyo/lib/list-query'
import { copyText } from '@shared/lib/copy-text'
import { ActionMenu, type ActionMenuItem } from '@shared/ui/action-menu'
import { BarIconButton } from '@shared/ui/bar-icon-button'
import { BarLinkGroup } from '@shared/ui/bar-link-group'
import type { FactTile } from '@shared/ui/fact-tiles'
import { formatCount } from '@shared/ui/format-count'
import { ListSkeleton } from '@shared/ui/list-skeleton'
import { LoadError } from '@shared/ui/load-error'
import { PageBarTrail } from '@shared/ui/page-bar-trail'
import { Timestamp } from '@shared/ui/timestamp'
import { UserAvatar } from '@shared/ui/user-avatar'
import { useRecordNeighbors } from '@widgets/gumyo/record-nav/use-record-neighbors'
import { UserBanAlert } from '@widgets/gumyo/user-detail/user-ban-alert.client'
import { createUserPath, createUserSessionQuery, USER_LIST_PATH, type UserDetailAddress } from '@widgets/gumyo/user-detail/user-detail-query'
import { ID_COPY_MESSAGES } from '@widgets/gumyo/user-detail/user-detail.constant'
import type { UserDetailAccess } from '@widgets/gumyo/user-detail/user-detail.type'
import { UserMissing } from '@widgets/gumyo/user-detail/user-missing'
import { UserOverview } from '@widgets/gumyo/user-detail/user-overview.client'
import { UserRequests } from '@widgets/gumyo/user-detail/user-requests.client'

export type UserDetailScreenProps = {
    userId: string
    /** Whether this is the user who is signed in. */
    isSelf: boolean
    address: UserDetailAddress
    requestQuery: RequestLogListQuery
    access: UserDetailAccess
}

const UNKNOWN_TEXT = '알 수 없음'
const PENDING_TEXT = '불러오는 중'

const createMenuItems = (userId: string, { canListSessions, canReadLogs }: UserDetailAccess): ActionMenuItem[] => {
    const search = `userId=${encodeURIComponent(userId)}`

    return [
        { key: 'copy-id', label: 'ID 복사', icon: <Copy />, onSelect: () => void copyText(userId, ID_COPY_MESSAGES) },
        ...(canListSessions ? [{ key: 'sessions', label: '세션 보기', icon: <MonitorSmartphone />, href: `/admin/sessions?${search}` }] : []),
        ...(canReadLogs
            ? [
                  { key: 'events', label: '로그 이벤트 보기', icon: <ScrollText />, href: `/admin/logs?state=all&${search}` },
                  { key: 'requests', label: '요청 기록 보기', icon: <Activity />, href: `/admin/logs/requests?${search}` },
              ]
            : []),
    ]
}

export const UserDetailScreen: FC<UserDetailScreenProps> = ({ userId, isSelf, address, requestQuery, access }) => {
    const [bottomSlot, setBottomSlot] = useState<HTMLElement | null>(null)

    const { data: detail, dataUpdatedAt, error, isFetching, refetch } = useQuery(userDetailQueryOptions(userId))
    const sessions = useQuery({ ...userSessionListQueryOptions(createUserSessionQuery(userId)), enabled: access.canListSessions })
    const { listHref, ...neighbors } = useRecordNeighbors({
        recordId: userId,
        listSearch: access.canListUsers ? address.list : undefined,
        listPath: USER_LIST_PATH,
        schema: userListQuerySchema,
        createOptions: (query) => userListQueryOptions(query),
        getId: ({ id }: User) => id,
        createPath: createUserPath,
    })

    if (isMissing(error)) return <UserMissing listHref={listHref} />

    const pathname = createUserPath(userId)
    const tab = access.canReadLogs && address.tab === 'requests' ? 'requests' : 'overview'
    const activeSessionCount = sessions.data?.pagination.total
    const isBanned = detail !== undefined && isBanActive(detail.user, dataUpdatedAt)

    const getSessionText = () => {
        if (activeSessionCount !== undefined) return `${formatCount(activeSessionCount)}개`
        return sessions.isError ? UNKNOWN_TEXT : PENDING_TEXT
    }

    const createFacts = ({ createdAt, lastSessionAt, storageUsedBytes, storageQuotaBytes }: User): FactTile[] => [
        { id: 'created', label: '가입일', value: <Timestamp value={createdAt} format='date' /> },
        {
            id: 'last-session',
            label: '최근 접속',
            value: lastSessionAt ? <Timestamp value={lastSessionAt} /> : '접속 없음',
            isMuted: lastSessionAt === null,
        },
        ...(access.canListSessions
            ? [{ id: 'sessions', label: '활성 세션', value: getSessionText(), isMuted: activeSessionCount === undefined }]
            : []),
        { id: 'storage', label: '용량', value: <QuotaBar used={storageUsedBytes} total={storageQuotaBytes} label='용량' /> },
    ]

    return (
        <PageFrame
            back={{ href: listHref, label: '사용자 목록' }}
            trail={
                <PageBarTrail
                    label='현재 위치'
                    items={[{ label: '사용자', href: listHref }, { label: detail ? detail.user.name || detail.user.email : '사용자 상세' }]}
                />
            }
            end={
                <>
                    {access.canListUsers ? <NeighborNav {...neighbors} /> : null}
                    <ActionMenu
                        items={createMenuItems(userId, access)}
                        trigger={
                            <BarIconButton label='더보기'>
                                <Ellipsis aria-hidden='true' />
                            </BarIconButton>
                        }
                    />
                </>
            }
            toolbar={
                access.canReadLogs ? (
                    <BarLinkGroup
                        label='사용자 상세 탭'
                        variant='tab'
                        value={tab}
                        items={[
                            { value: 'overview', label: '개요', href: createListHref(pathname, { list: address.list }, {}) },
                            { value: 'requests', label: '요청', href: createListHref(pathname, { list: address.list }, { tab: 'requests' }) },
                        ]}
                    />
                ) : undefined
            }
            bottom={<div ref={setBottomSlot} className='shrink-0 max-md:sticky max-md:bottom-0 max-md:z-20' />}>
            {detail ? (
                <>
                    {isBanned ? <UserBanAlert user={detail.user} canBan={access.canBan} /> : null}
                    <RecordHeader
                        title={detail.user.name || detail.user.email}
                        description={detail.user.email}
                        media={<UserAvatar name={detail.user.name || detail.user.email} avatarUrl={detail.user.image} size={44} />}
                        badges={
                            <>
                                <UserRoleBadges role={detail.user.roles.join()} />
                                <UserStatus user={detail.user} now={dataUpdatedAt} expiryClassName='hidden' />
                            </>
                        }
                        facts={createFacts(detail.user)}
                    />
                    {tab === 'overview' ? (
                        <UserOverview
                            key={userId}
                            detail={detail}
                            isSelf={isSelf}
                            isBanned={isBanned}
                            activeSessionCount={activeSessionCount}
                            access={access}
                            bottomSlot={bottomSlot}
                        />
                    ) : (
                        <UserRequests key={userId} pathname={pathname} address={address} query={requestQuery} bottomSlot={bottomSlot} />
                    )}
                </>
            ) : null}
            {!detail && error ? (
                <LoadError {...LOAD_ERROR_LABELS} variant='page' headingTag='h1' isRetrying={isFetching} onRetry={() => void refetch()} />
            ) : null}
            {!detail && !error ? <ListSkeleton label='불러오는 중' count={8} /> : null}
        </PageFrame>
    )
}
