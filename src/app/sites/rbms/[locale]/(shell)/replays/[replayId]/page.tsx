import { dehydrate, HydrationBoundary } from '@tanstack/react-query'
import { getLocale, getTranslations } from 'next-intl/server'
import { connection } from 'next/server'
import type { FC } from 'react'
import { replayQueryOptions } from '@entities/rbms/replay/replay.query-options'
import { createPageMetadata, NO_INDEX_ROBOTS } from '@shared/lib/seo/create-page-metadata'
import { getQueryClient } from '@shared/query/query-client'
import { fetchRbmsReplay } from '@shared/rbms/api/rbms-server-request'
import { getReplayPath } from '@shared/rbms/constants/route'
import { fetchQueryOrNotFound } from '@shared/rbms/query/fetch-query-or-not-found'
import { ReplayDetail } from '@widgets/rbms/replays/replay-detail'

type ReplayPageProps = Pick<PageProps<'/sites/rbms/[locale]/replays/[replayId]'>, 'params'>

export const generateMetadata = async ({ params }: ReplayPageProps) => {
    const [{ replayId }, locale, t] = await Promise.all([params, getLocale(), getTranslations('pages.route.replay')])

    return createPageMetadata('rbms', {
        locale,
        path: getReplayPath(replayId),
        title: t('title'),
        description: t('metaDescription'),
        robots: NO_INDEX_ROBOTS,
    })
}

const ReplayPage: FC<ReplayPageProps> = async ({ params }) => {
    await connection()
    const { replayId } = await params
    const queryClient = getQueryClient()
    await fetchQueryOrNotFound(queryClient, replayQueryOptions(replayId, fetchRbmsReplay))

    return (
        <HydrationBoundary state={dehydrate(queryClient)}>
            <ReplayDetail replayId={replayId} />
        </HydrationBoundary>
    )
}

export default ReplayPage
