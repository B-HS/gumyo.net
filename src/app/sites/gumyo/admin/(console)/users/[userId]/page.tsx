import type { Metadata } from 'next'
import { requestLogListQueryOptions } from '@entities/gumyo/request-log/request-log.query'
import { userSessionListQueryOptions } from '@entities/gumyo/user-session/user-session.query'
import { userDetailQueryOptions } from '@entities/gumyo/user/user.query'
import { fetchAsViewer } from '@shared/api/hub-server-fetch'
import { parseListQuery } from '@shared/gumyo/lib/list-query'
import { withConsoleAccess } from '@widgets/gumyo/console-access/with-console-access'
import { PrefetchQueries } from '@widgets/gumyo/prefetch-queries/prefetch-queries'
import { createUserSessionQuery, toUserRequestQuery, userDetailAddressSchema } from '@widgets/gumyo/user-detail/user-detail-query'
import { UserDetailScreen } from '@widgets/gumyo/user-detail/user-detail.client'

export const metadata: Metadata = { title: '사용자' }

export default withConsoleAccess<{ userId: string }>(
    { section: 'admin', path: '/admin/users/[userId]', permission: 'user:get' },
    ({ viewer, can, params: { userId }, searchParams }) => {
        const address = parseListQuery(userDetailAddressSchema, searchParams)
        const requestQuery = toUserRequestQuery(userId, address)
        const access = {
            canListUsers: can('user:list'),
            canSetRoles: can('user:set-role'),
            canUpdateQuota: can('user:update'),
            canBan: can('user:ban'),
            canListSessions: can('session:list'),
            canRevokeSessions: can('session:revoke'),
            canReadLogs: can('log:read'),
            canReadMail: can('mail:read'),
            canReadCalendar: can('calendar:read'),
            canReadDrive: can('drive:read'),
            canReadComments: can('comment:read'),
        }

        return (
            <PrefetchQueries
                load={(queryClient) =>
                    Promise.all([
                        queryClient.prefetchQuery(userDetailQueryOptions(userId, fetchAsViewer)),
                        access.canListSessions &&
                            queryClient.prefetchQuery(userSessionListQueryOptions(createUserSessionQuery(userId), fetchAsViewer)),
                        access.canReadLogs &&
                            address.tab === 'requests' &&
                            queryClient.prefetchQuery(requestLogListQueryOptions(requestQuery, fetchAsViewer)),
                    ])
                }>
                <UserDetailScreen userId={userId} isSelf={viewer.user.id === userId} address={address} requestQuery={requestQuery} access={access} />
            </PrefetchQueries>
        )
    },
)
