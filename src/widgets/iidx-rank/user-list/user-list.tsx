'use client'

import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import { Button } from '@sharpening/core/components/button'
import { getUserListPathname, USERS_PATHNAME } from '@entities/iidx-rank/profile/profile-page'
import { useUserList } from '@entities/iidx-rank/profile/profile.query'
import { PageFrame } from '@features/app-shell/page-frame'
import { Link } from '@shared/i18n/navigation'
import { getProfilePathname } from '@shared/lib/profile-pathname'
import { EmptyState } from '@shared/ui/empty-state'
import { LoadError } from '@shared/ui/load-error'
import { PageNav } from '@shared/ui/page-nav'
import { RowList } from '@shared/ui/row-list'
import { Timestamp } from '@shared/ui/timestamp'
import { UserRow } from '@shared/ui/user-row'
import { UserListSkeleton } from '@widgets/iidx-rank/user-list/user-list-skeleton'

export type UserListProps = { page: number }

const FIRST_PAGE = 1

export const UserList: FC<UserListProps> = ({ page }) => {
    const t = useTranslations()
    const userListQuery = useUserList(page)
    const userList = userListQuery.data

    const renderContent = () => {
        if (!userList && userListQuery.isError)
            return (
                <LoadError
                    variant='page'
                    title={t('social.usersLoadErrorTitle')}
                    description={t('social.usersLoadErrorDescription')}
                    retryLabel={t('common.retry')}
                    busyLabel={t('ui.loading')}
                    isRetrying={userListQuery.isFetching}
                    onRetry={userListQuery.refetch}
                />
            )
        if (!userList) return <UserListSkeleton />
        if (userList.users.length === 0 && page > FIRST_PAGE)
            return (
                <EmptyState
                    title={t('social.usersPageEmptyTitle')}
                    description={t('social.usersPageEmptyDescription')}
                    action={
                        <Button variant='outline' size='sm' asChild>
                            <Link href={USERS_PATHNAME}>{t('social.usersFirstPage')}</Link>
                        </Button>
                    }
                />
            )
        if (userList.users.length === 0) return <EmptyState title={t('social.usersEmptyTitle')} description={t('social.usersEmptyDescription')} />

        return (
            <RowList label={t('navigation.users')}>
                {userList.users.map(({ handle, name, avatarUrl, updatedAt }) => (
                    <UserRow
                        key={handle}
                        name={name}
                        handle={handle}
                        avatarUrl={avatarUrl}
                        href={getProfilePathname(handle)}
                        isRowLink
                        linkComponent={Link}
                        trailing={
                            <span className='flex flex-col items-end sm:flex-row sm:items-center sm:gap-1.5'>
                                <span>{t('social.usersUpdatedAt')}</span>
                                <Timestamp value={updatedAt} />
                            </span>
                        }
                    />
                ))}
            </RowList>
        )
    }

    return (
        <PageFrame
            title={t('navigation.users')}
            description={t('social.usersDescription')}
            scrollKey={String(page)}
            bottom={
                userList ? (
                    <PageNav
                        page={page}
                        totalPages={userList.pagination.totalPages}
                        getHref={getUserListPathname}
                        linkComponent={Link}
                        labels={{
                            nav: t('social.usersPaginationLabel'),
                            previous: t('board.paginationPrevious'),
                            previousShort: t('board.paginationPreviousShort'),
                            next: t('board.paginationNext'),
                            nextShort: t('ui.next'),
                            page: t.raw('board.paginationPage'),
                        }}
                    />
                ) : null
            }>
            {renderContent()}
        </PageFrame>
    )
}
