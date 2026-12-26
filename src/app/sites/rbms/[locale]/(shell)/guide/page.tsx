import { useTranslations } from 'next-intl'
import { getLocale, getTranslations } from 'next-intl/server'
import { PageFrame } from '@features/app-shell/page-frame'
import { ShellSidebarPortal } from '@features/app-shell/shell-sidebar-portal'
import { createPageMetadata } from '@shared/lib/seo/create-page-metadata'
import { GUIDE_PATH } from '@shared/rbms/constants/route'
import { getSiteOrigin } from '@shared/server/site-origin'
import { GuideArticle } from '@widgets/rbms/guide/guide-article'
import { createGuideAdvancedSections, createGuideSections } from '@widgets/rbms/guide/guide-sections'
import { GuideToc } from '@widgets/rbms/guide/guide-toc'

export const generateMetadata = async () => {
    const [locale, t] = await Promise.all([getLocale(), getTranslations('pages.route.guide')])

    return createPageMetadata('rbms', { locale, path: GUIDE_PATH, title: t('title'), description: t('metaDescription') })
}

const GuidePage = () => {
    const t = useTranslations('pages.route.guide')
    const tGuide = useTranslations('browse.guide')

    const serverUrl = `${getSiteOrigin('rbms')}/api`
    const sections = createGuideSections(tGuide, serverUrl)
    const advancedSections = createGuideAdvancedSections(tGuide, serverUrl)

    return (
        <PageFrame title={t('title')} description={t('description')}>
            <GuideArticle sections={sections} advancedSections={advancedSections} />
            <ShellSidebarPortal>
                <GuideToc sections={[...sections, ...advancedSections]} />
            </ShellSidebarPortal>
        </PageFrame>
    )
}

export default GuidePage
