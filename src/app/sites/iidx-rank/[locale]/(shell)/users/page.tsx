import { dehydrate, HydrationBoundary } from '@tanstack/react-query'
import { getLocale, getTranslations } from 'next-intl/server'
import { type FC, Suspense } from 'react'
import { getProfilePageTitle, getUserListPathname } from '@entities/iidx-rank/profile/profile-page'
import { userListQueryOptions } from '@entities/iidx-rank/profile/profile.query-options'
import { getUserList } from '@entities/iidx-rank/profile/profile.server'
import { PageFrame } from '@features/app-shell/page-frame'
import { CollectionJsonLd } from '@features/iidx-rank/json-ld/collection-json-ld'
import { IIDX_RANK_OG_IMAGE } from '@shared/iidx-rank/constants/og-image'
import { parsePageParam } from '@shared/lib/pagination'
import { getProfilePathname } from '@shared/lib/profile-pathname'
import { createPageMetadata } from '@shared/lib/seo/create-page-metadata'
import { getQueryClient } from '@shared/query/query-client'
import { UserList } from '@widgets/iidx-rank/user-list/user-list'
import { UserListSkeleton } from '@widgets/iidx-rank/user-list/user-list-skeleton'

type UserListRouteProps = Pick<PageProps<'/sites/iidx-rank/[locale]/users'>, 'searchParams'>

const FIRST_PAGE = 1

const readPage = async (searchParams: UserListRouteProps['searchParams']) => parsePageParam((await searchParams).page) ?? FIRST_PAGE

const UserListDataBoundary: FC<UserListRouteProps> = async ({ searchParams }) => {
    const page = await readPage(searchParams)
    const [userList, t] = await Promise.all([getUserList(page), getTranslations()])
    const queryClient = getQueryClient()
    queryClient.setQueryData(userListQueryOptions(page).queryKey, userList)

    return (
        <HydrationBoundary state={dehydrate(queryClient)}>
            <CollectionJsonLd
                pathname={getUserListPathname(page)}
                title={t('navigation.users')}
                description={t('seo.usersDescription')}
                items={userList.users.map((user) => ({ name: getProfilePageTitle(user), pathname: getProfilePathname(user.handle) }))}
            />
            <UserList page={page} />
        </HydrationBoundary>
    )
}

const UserListPage: FC<UserListRouteProps> = async ({ searchParams }) => {
    const t = await getTranslations()

    return (
        <Suspense
            fallback={
                <PageFrame title={t('navigation.users')} description={t('social.usersDescription')}>
                    <UserListSkeleton />
                </PageFrame>
            }>
            <UserListDataBoundary searchParams={searchParams} />
        </Suspense>
    )
}

export const generateMetadata = async ({ searchParams }: UserListRouteProps) => {
    const [page, locale, t] = await Promise.all([readPage(searchParams), getLocale(), getTranslations()])

    return createPageMetadata('iidx-rank', {
        locale,
        path: getUserListPathname(page),
        title: page > FIRST_PAGE ? t('seo.usersPagedTitle', { page }) : t('navigation.users'),
        description: t('seo.usersDescription'),
        image: IIDX_RANK_OG_IMAGE,
    })
}

export default UserListPage
