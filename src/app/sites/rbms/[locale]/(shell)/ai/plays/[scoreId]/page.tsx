import { dehydrate, HydrationBoundary } from '@tanstack/react-query'
import { getLocale, getTranslations } from 'next-intl/server'
import { notFound } from 'next/navigation'
import type { FC } from 'react'
import { aiCoachQueryOptions } from '@entities/rbms/ai-play/ai-play.query-options'
import { isAiScoreId } from '@entities/rbms/ai-play/ai-play.schema'
import { requireGameUser } from '@entities/rbms/auth/game-session.server'
import { PageFrame } from '@features/app-shell/page-frame'
import { AiPrincipleNote } from '@features/rbms/ai/ai-principle-note'
import { ViewerGate } from '@features/rbms/viewer-gate/viewer-gate'
import { createPageMetadata, NO_INDEX_ROBOTS } from '@shared/lib/seo/create-page-metadata'
import { getQueryClient } from '@shared/query/query-client'
import { fetchRbmsAsViewer } from '@shared/rbms/api/rbms-server-request'
import { getAiPlayPath } from '@shared/rbms/lib/ai-path'
import { AiCoachPanel } from '@widgets/rbms/ai/ai-coach-panel'
import { AiComparePanel } from '@widgets/rbms/ai/ai-compare-panel'
import { findOrNotFound } from '@widgets/rbms/ai/find-or-not-found.server'

type AiPlayPageProps = PageProps<'/sites/rbms/[locale]/ai/plays/[scoreId]'>

export const generateMetadata = async ({ params }: Pick<AiPlayPageProps, 'params'>) => {
    const [{ scoreId }, locale, t] = await Promise.all([params, getLocale(), getTranslations('pages.route.aiPlay')])

    return createPageMetadata('rbms', {
        locale,
        path: getAiPlayPath(scoreId),
        title: t('title'),
        description: t('metaDescription'),
        robots: NO_INDEX_ROBOTS,
    })
}

const AiPlayPage: FC<AiPlayPageProps> = async ({ params }) => {
    const [{ scoreId }, t] = await Promise.all([params, getTranslations('ai.playDetail')])
    const user = await requireGameUser(getAiPlayPath(scoreId))
    if (!isAiScoreId(scoreId)) notFound()

    const queryClient = getQueryClient()
    await findOrNotFound(queryClient.fetchQuery(aiCoachQueryOptions(scoreId, fetchRbmsAsViewer)))

    return (
        <PageFrame title={t('title')} description={t('description')}>
            <AiPrincipleNote />
            <ViewerGate userId={user.id} loginId={user.loginId}>
                <HydrationBoundary state={dehydrate(queryClient)}>
                    <AiCoachPanel scoreId={scoreId} />
                    <AiComparePanel scoreId={scoreId} />
                </HydrationBoundary>
            </ViewerGate>
        </PageFrame>
    )
}

export default AiPlayPage
