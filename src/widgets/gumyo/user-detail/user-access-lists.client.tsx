'use client'

import { useQuery } from '@tanstack/react-query'
import type { FC } from 'react'
import { userSessionListQueryOptions } from '@entities/gumyo/user-session/user-session.query'
import type { UserDetail } from '@entities/gumyo/user/user.schema'
import { PairedList, type PairedListItem } from '@features/gumyo/paired-list/paired-list'
import { LOAD_ERROR_LABELS } from '@shared/gumyo/constants/label'
import { useConnectResult } from '@shared/gumyo/hooks/use-connect-result'
import { ListRow } from '@shared/ui/list-row'
import { ListSkeleton } from '@shared/ui/list-skeleton'
import { LoadError } from '@shared/ui/load-error'
import { SectionMoreLink } from '@shared/ui/section-more-link'
import { Timestamp } from '@shared/ui/timestamp'
import { GOOGLE_LINK_ERROR_MESSAGE } from '@widgets/gumyo/user-detail/google-link.constant'
import { createUserSessionQuery } from '@widgets/gumyo/user-detail/user-detail-query'
import type { UserDetailAccess } from '@widgets/gumyo/user-detail/user-detail.type'
import { UserGoogleLink } from '@widgets/gumyo/user-detail/user-google-link.client'
import { UserSessionEnd } from '@widgets/gumyo/user-detail/user-session-end.client'
import { UserSessionRow } from '@widgets/gumyo/user-detail/user-session-row.client'

type UserAccessListsProps = Pick<UserDetail, 'user' | 'accounts'> & {
    isSelf: boolean
    access: Pick<UserDetailAccess, 'canListSessions' | 'canRevokeSessions'>
}

const SKELETON_COUNT = 3
const GOOGLE_PROVIDER = 'google'
const GOOGLE_LINK_RESULT = { successMessage: 'Google 계정을 연결했습니다.', errorMessageByCode: GOOGLE_LINK_ERROR_MESSAGE } as const
const PROVIDER_LABEL = new Map([
    ['github', 'GitHub'],
    [GOOGLE_PROVIDER, 'Google'],
    ['naver', '네이버'],
    ['spotify', 'Spotify'],
    ['credential', '비밀번호'],
])

/** Signed-in devices and login accounts of a user side by side. */
export const UserAccessLists: FC<UserAccessListsProps> = ({ user, accounts, isSelf, access: { canListSessions, canRevokeSessions } }) => {
    const { data, isError, isFetching, refetch } = useQuery({
        ...userSessionListQueryOptions(createUserSessionQuery(user.id)),
        enabled: canListSessions,
    })

    const activeCount = data?.pagination.total
    const hasGoogle = accounts.some(({ providerId }) => providerId === GOOGLE_PROVIDER)
    const canLinkGoogle = isSelf && !hasGoogle

    const renderPlaceholder = () => {
        if (data) return undefined
        if (!isError) return <ListSkeleton label='세션 불러오는 중' count={SKELETON_COUNT} hasTrailing />

        return <LoadError {...LOAD_ERROR_LABELS} title='세션을 불러오지 못했습니다' isRetrying={isFetching} onRetry={() => void refetch()} />
    }

    const sessionList: PairedListItem = {
        id: 'sessions',
        title: '활성 세션',
        count: activeCount,
        rows: (data?.data ?? []).map((session) => <UserSessionRow key={session.id} session={session} canRevoke={canRevokeSessions} />),
        emptyTitle: '로그인된 기기가 없습니다.',
        placeholder: renderPlaceholder(),
        foot: {
            actions: (
                <>
                    <SectionMoreLink variant='cell' href={`/admin/sessions?userId=${encodeURIComponent(user.id)}`} label='세션 보기' />
                    {canRevokeSessions ? <UserSessionEnd user={user} isSelf={isSelf} activeCount={activeCount} /> : null}
                </>
            ),
        },
    }
    const accountList: PairedListItem = {
        id: 'accounts',
        title: '연결된 계정',
        count: accounts.length,
        rows: accounts.map(({ id, providerId, createdAt }) => (
            <ListRow
                key={id}
                title={PROVIDER_LABEL.get(providerId) ?? providerId}
                trailing={<Timestamp value={createdAt} format='date' titlePrefix='연결' />}
            />
        )),
        emptyTitle: '연결된 계정이 없습니다.',
        foot: canLinkGoogle
            ? {
                  status: <span className='truncate text-2xs text-muted-foreground'>{user.email} 만 연결할 수 있습니다.</span>,
                  actions: <UserGoogleLink email={user.email} />,
              }
            : undefined,
    }

    useConnectResult({ ...GOOGLE_LINK_RESULT, isConfirmed: isSelf && hasGoogle })

    return <PairedList lists={canListSessions ? [sessionList, accountList] : [accountList]} />
}
