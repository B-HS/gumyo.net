import { dehydrate, HydrationBoundary } from '@tanstack/react-query'
import { getLocale, getTranslations } from 'next-intl/server'
import { notFound } from 'next/navigation'
import type { FC } from 'react'
import { aiTrainingChartQueryOptions } from '@entities/rbms/ai-training/ai-training.query-options'
import { isAiTrainingChartId } from '@entities/rbms/ai-training/ai-training.schema'
import { requireGameUser } from '@entities/rbms/auth/game-session.server'
import { PageFrame } from '@features/app-shell/page-frame'
import { AiPrincipleNote } from '@features/rbms/ai/ai-principle-note'
import { ViewerGate } from '@features/rbms/viewer-gate/viewer-gate'
import { createPageMetadata, NO_INDEX_ROBOTS } from '@shared/lib/seo/create-page-metadata'
import { getQueryClient } from '@shared/query/query-client'
import { fetchRbmsAsViewer } from '@shared/rbms/api/rbms-server-request'
import { getAiTrainingPath } from '@shared/rbms/lib/ai-path'
import { AiTrainingDetailPanel } from '@widgets/rbms/ai/ai-training-detail-panel'
import { findOrNotFound } from '@widgets/rbms/ai/find-or-not-found.server'

type AiTrainingPageProps = PageProps<'/sites/rbms/[locale]/ai/training/[id]'>

export const generateMetadata = async ({ params }: Pick<AiTrainingPageProps, 'params'>) => {
    const [{ id }, locale, t] = await Promise.all([params, getLocale(), getTranslations('pages.route.aiTraining')])

    return createPageMetadata('rbms', {
        locale,
        path: getAiTrainingPath(id),
        title: t('title'),
        description: t('metaDescription'),
        robots: NO_INDEX_ROBOTS,
    })
}

const AiTrainingPage: FC<AiTrainingPageProps> = async ({ params }) => {
    const [{ id }, t] = await Promise.all([params, getTranslations('ai.trainingDetail')])
    const user = await requireGameUser(getAiTrainingPath(id))
    if (!isAiTrainingChartId(id)) notFound()

    const queryClient = getQueryClient()
    await findOrNotFound(queryClient.fetchQuery(aiTrainingChartQueryOptions(id, fetchRbmsAsViewer)))

    return (
        <PageFrame title={t('title')} description={t('description')}>
            <AiPrincipleNote />
            <ViewerGate userId={user.id} loginId={user.loginId}>
                <HydrationBoundary state={dehydrate(queryClient)}>
                    <AiTrainingDetailPanel chartId={id} />
                </HydrationBoundary>
            </ViewerGate>
        </PageFrame>
    )
}

export default AiTrainingPage
