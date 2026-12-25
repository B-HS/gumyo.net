import { dehydrate, HydrationBoundary, type QueryClient } from '@tanstack/react-query'
import { useTranslations } from 'next-intl'
import { getLocale, getTranslations } from 'next-intl/server'
import { type FC, Suspense } from 'react'
import { boardPostsQueryOptions, myBoardActivityQueryOptions } from '@entities/iidx-rank/board/board.query-options'
import { getBoardPostList, getBoardViewer, getMyBoardActivity } from '@entities/iidx-rank/board/board.server'
import { catalogQueryOptions } from '@entities/iidx-rank/catalog/catalog.query-options'
import { getCatalogForShell } from '@entities/iidx-rank/catalog/catalog.server'
import { checkerQueryOptions } from '@entities/iidx-rank/checker/checker.query-options'
import { getChecker } from '@entities/iidx-rank/checker/checker.server'
import { importStatusQueryOptions } from '@entities/iidx-rank/eamusement/eamusement.query-options'
import { getImportStatus } from '@entities/iidx-rank/eamusement/eamusement.server'
import { myProfileQueryOptions, profileQueryOptions } from '@entities/iidx-rank/profile/profile.query-options'
import { getMyProfile, getProfile } from '@entities/iidx-rank/profile/profile.server'
import { PageFrame } from '@features/app-shell/page-frame'
import { HomeJsonLd } from '@features/iidx-rank/json-ld/home-json-ld'
import { ApiError, isApiError, toLoggableError } from '@shared/api/api-error'
import { DASHBOARD_BOARD_PAGE } from '@shared/iidx-rank/constants/dashboard'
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
            if (!isApiError(error)) console.error('[iidx-rank] 홈의 자료를 미리 읽지 못했습니다.', toLoggableError(error))
            throw error
        }
    }

const requireProfile = <Data,>(profile: Data | null) => {
    if (profile === null) throw new ApiError('NOT_FOUND')
    return profile
}

const prefetchOwnProfile = async (queryClient: QueryClient, userId: string) => {
    const myProfileOptions = myProfileQueryOptions(logFailure(async () => requireProfile(await getMyProfile(userId))))
    await queryClient.prefetchQuery(myProfileOptions)

    const myProfile = queryClient.getQueryData(myProfileOptions.queryKey)
    if (!myProfile) return null

    const { handle } = myProfile
    await queryClient.prefetchQuery(
        profileQueryOptions(
            handle,
            logFailure(async () => requireProfile(await getProfile(handle, userId))),
        ),
    )

    return myProfile
}

const HomeDashboardDataBoundary = async () => {
    const viewer = await getBoardViewer()
    const queryClient = getQueryClient()

    const [initialProfile] = await Promise.all([
        viewer ? prefetchOwnProfile(queryClient, viewer.id) : null,
        queryClient.prefetchQuery(catalogQueryOptions(logFailure(getCatalogForShell))),
        ...(viewer
            ? [
                  queryClient.prefetchQuery(
                      checkerQueryOptions(
                          viewer.id,
                          logFailure(() => getChecker(viewer.id)),
                      ),
                  ),
                  queryClient.prefetchQuery(importStatusQueryOptions(logFailure(() => getImportStatus(viewer.id)))),
                  queryClient.prefetchQuery(myBoardActivityQueryOptions(logFailure(() => getMyBoardActivity(viewer)))),
              ]
            : [
                  queryClient.prefetchQuery(
                      boardPostsQueryOptions(
                          DASHBOARD_BOARD_PAGE,
                          logFailure(() => getBoardPostList(null, DASHBOARD_BOARD_PAGE)),
                      ),
                  ),
              ]),
    ])

    return (
        <HydrationBoundary state={dehydrate(queryClient)}>
            <HomeDashboard initialUserId={viewer?.id ?? null} initialProfile={initialProfile} />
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

    return createPageMetadata('iidx-rank', { locale, path: '/', title: { absolute: t('title') }, description: t('description') })
}

export default HomePage
