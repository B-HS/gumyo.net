import { dehydrate, HydrationBoundary, type QueryClient } from '@tanstack/react-query'
import { useTranslations } from 'next-intl'
import { getLocale, getTranslations } from 'next-intl/server'
import { type FC, Suspense } from 'react'
import { readSession } from '@entities/iidx-rank/auth/session.server'
import { boardPostsQueryOptions, myBoardActivityQueryOptions } from '@entities/iidx-rank/board/board.query-options'
import { getBoardPostList, getMyBoardActivity } from '@entities/iidx-rank/board/board.server'
import { catalogQueryOptions } from '@entities/iidx-rank/catalog/catalog.query-options'
import { getCatalog } from '@entities/iidx-rank/catalog/catalog.server'
import { checkerQueryOptions } from '@entities/iidx-rank/checker/checker.query-options'
import { getChecker } from '@entities/iidx-rank/checker/checker.server'
import { importStatusQueryOptions } from '@entities/iidx-rank/eamusement/eamusement.query-options'
import { getImportStatus } from '@entities/iidx-rank/eamusement/eamusement.server'
import { myProfileQueryOptions, profileQueryOptions } from '@entities/iidx-rank/profile/profile.query-options'
import { getMyProfile, getProfile } from '@entities/iidx-rank/profile/profile.server'
import { PageFrame } from '@features/app-shell/page-frame'
import { HomeJsonLd } from '@features/iidx-rank/json-ld/home-json-ld'
import { ApiError } from '@shared/api/api-error'
import { IIDX_RANK_OG_IMAGE } from '@shared/iidx-rank/constants/og-image'
import { DASHBOARD_BOARD_PAGE } from '@shared/iidx-rank/constants/dashboard'
import { logLoadFailure } from '@shared/iidx-rank/server/log-load-failure'
import { createPageMetadata } from '@shared/lib/seo/create-page-metadata'
import { getQueryClient } from '@shared/query/query-client'
import { HomeDashboard } from '@widgets/iidx-rank/home-dashboard/home-dashboard'
import { HomeDashboardSkeleton } from '@widgets/iidx-rank/home-dashboard/home-dashboard-skeleton'

const logFailure =
    <Data,>(load: () => Promise<Data>) =>
    async () => {
        try {
            return await load()
        } catch (error) {
            logLoadFailure('홈의', error)
            throw error
        }
    }

const readProfile = async (handle: string) => {
    const profile = await getProfile(handle)
    if (profile === null) throw new ApiError('NOT_FOUND')
    return profile
}

const prefetchOwnProfile = async (queryClient: QueryClient) => {
    const myProfileOptions = myProfileQueryOptions(logFailure(getMyProfile))
    await queryClient.prefetchQuery(myProfileOptions)

    const myProfile = queryClient.getQueryData(myProfileOptions.queryKey)
    if (!myProfile) return null

    const { handle } = myProfile
    await queryClient.prefetchQuery(
        profileQueryOptions(
            handle,
            logFailure(() => readProfile(handle)),
        ),
    )

    return myProfile
}

const HomeDashboardDataBoundary = async () => {
    const session = await readSession()
    const userId = session?.user.id ?? null
    const queryClient = getQueryClient()

    const [initialProfile] = await Promise.all([
        userId === null ? null : prefetchOwnProfile(queryClient),
        queryClient.prefetchQuery(catalogQueryOptions(logFailure(getCatalog))),
        ...(userId === null
            ? [
                  queryClient.prefetchQuery(
                      boardPostsQueryOptions(
                          DASHBOARD_BOARD_PAGE,
                          logFailure(() => getBoardPostList(DASHBOARD_BOARD_PAGE)),
                      ),
                  ),
              ]
            : [
                  queryClient.prefetchQuery(checkerQueryOptions(userId, logFailure(getChecker))),
                  queryClient.prefetchQuery(importStatusQueryOptions(logFailure(getImportStatus))),
                  queryClient.prefetchQuery(myBoardActivityQueryOptions(logFailure(getMyBoardActivity))),
              ]),
    ])

    return (
        <HydrationBoundary state={dehydrate(queryClient)}>
            <HomeDashboard initialUserId={userId} initialProfile={initialProfile} />
        </HydrationBoundary>
    )
}

const HomePage: FC = () => {
    const t = useTranslations('navigation')

    return (
        <>
            <HomeJsonLd />
            <PageFrame title={t('home')} contentClassName='@container/dashboard'>
                <Suspense fallback={<HomeDashboardSkeleton />}>
                    <HomeDashboardDataBoundary />
                </Suspense>
            </PageFrame>
        </>
    )
}

export const generateMetadata = async () => {
    const [locale, t] = await Promise.all([getLocale(), getTranslations('app')])

    return createPageMetadata('iidx-rank', {
        locale,
        path: '/',
        title: { absolute: t('title') },
        description: t('description'),
        image: IIDX_RANK_OG_IMAGE,
    })
}

export default HomePage
