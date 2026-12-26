import { useTranslations } from 'next-intl'
import { getLocale, getTranslations } from 'next-intl/server'
import { PageFrame } from '@features/app-shell/page-frame'
import { SITES } from '@shared/constants/site'
import { createPageMetadata } from '@shared/lib/seo/create-page-metadata'
import { EmptyState } from '@shared/ui/empty-state'

export const generateMetadata = async () => {
    const [locale, t] = await Promise.all([getLocale(), getTranslations('pages.site')])

    return createPageMetadata('rbms', {
        locale,
        path: '/',
        title: { absolute: `${SITES.rbms.name} — ${t('tagline')}` },
        description: t('description'),
    })
}

const HomePage = () => {
    const t = useTranslations('pages')

    return (
        <PageFrame title={t('route.home.title')} description={t('route.home.description')} contentClassName='@container/dashboard'>
            <EmptyState title={t('site.tagline')} description={t('site.description')} />
        </PageFrame>
    )
}

export default HomePage
