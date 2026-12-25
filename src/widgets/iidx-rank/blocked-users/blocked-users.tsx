'use client'

import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import { useBlockedUsers, useUnblockUser } from '@entities/iidx-rank/block/block.query'
import { BlockedUserList } from '@features/blocked-user-list/blocked-user-list'
import { ListSkeleton } from '@shared/ui/list-skeleton'
import { LoadError } from '@shared/ui/load-error'

const SKELETON_COUNT = 2

/** Render it for a signed-in user only. It reads the list without waiting for the session. */
export const BlockedUsers: FC = () => {
    const t = useTranslations()
    const blockedUsersQuery = useBlockedUsers(true)
    const unblockUser = useUnblockUser()
    const users = blockedUsersQuery.data?.users

    const renderStatus = () => {
        if (users) return null
        if (blockedUsersQuery.isError)
            return (
                <LoadError
                    title={t('board.blockedLoadError')}
                    description={t('common.retryLater')}
                    retryLabel={t('common.retry')}
                    busyLabel={t('ui.loading')}
                    isRetrying={blockedUsersQuery.isFetching}
                    onRetry={blockedUsersQuery.refetch}
                />
            )

        return <ListSkeleton label={t('board.blockedLoading')} variant='user' count={SKELETON_COUNT} hasTrailing />
    }

    return (
        <BlockedUserList
            users={(users ?? []).map(({ handle, name, avatarUrl }) => ({ id: handle, name, handle, imageUrl: avatarUrl }))}
            pendingId={unblockUser.isPending ? unblockUser.variables : null}
            status={renderStatus()}
            labels={{
                title: t('settings.blockedSection'),
                description: t('settings.blockedSectionDescription'),
                unblock: t('board.unblock'),
                unblockName: t.raw('board.unblockName'),
                empty: t('board.blockedEmpty'),
            }}
            onUnblock={unblockUser.mutate}
        />
    )
}
