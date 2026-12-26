import { getLocale, getTranslations } from 'next-intl/server'
import type { FC } from 'react'
import { requireGameUser } from '@entities/rbms/auth/game-session.server'
import { PageFrame } from '@features/app-shell/page-frame'
import { AiPrincipleNote } from '@features/rbms/ai/ai-principle-note'
import { ViewerGate } from '@features/rbms/viewer-gate/viewer-gate'
import { createSearch, readFirstParam } from '@shared/lib/search-params'
import { createPageMetadata, NO_INDEX_ROBOTS } from '@shared/lib/seo/create-page-metadata'
import { AI_HUB_PARAM, AI_PATH } from '@shared/rbms/lib/ai-path'
import { AiHubTabs } from '@widgets/rbms/ai/ai-hub-tabs'

export const generateMetadata = async () => {
    const [locale, t] = await Promise.all([getLocale(), getTranslations()])

    return createPageMetadata('rbms', {
        locale,
        path: AI_PATH,
        title: t('common.nav.ai'),
        description: t('pages.route.ai.metaDescription'),
        robots: NO_INDEX_ROBOTS,
    })
}

const AiPage: FC<PageProps<'/sites/rbms/[locale]/ai'>> = async ({ searchParams }) => {
    const [query, t] = await Promise.all([searchParams, getTranslations()])
    const search = createSearch(Object.fromEntries(Object.values(AI_HUB_PARAM).map((name) => [name, readFirstParam(query[name])])))
    const user = await requireGameUser(`${AI_PATH}${search}`)

    return (
        <PageFrame title={t('common.nav.ai')} description={t('pages.route.ai.description')}>
            <AiPrincipleNote />
            <ViewerGate userId={user.id} loginId={user.loginId}>
                <AiHubTabs />
            </ViewerGate>
        </PageFrame>
    )
}

export default AiPage
