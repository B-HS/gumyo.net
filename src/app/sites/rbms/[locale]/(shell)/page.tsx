import { useTranslations } from 'next-intl'
import { getLocale, getTranslations } from 'next-intl/server'
import { type FC, Suspense } from 'react'
import { PageFrame } from '@features/app-shell/page-frame'
import { SITES } from '@shared/constants/site'
import { createPageMetadata } from '@shared/lib/seo/create-page-metadata'
import { DASHBOARD_GRID_CLASS_NAME } from '@shared/rbms/constants/dashboard'
import { HomeContent } from '@widgets/rbms/home/home-content'
import { HomeSkeleton } from '@widgets/rbms/home/home-skeleton'

export const generateMetadata = async () => {
    const [locale, t] = await Promise.all([getLocale(), getTranslations('pages.site')])

    return createPageMetadata('rbms', {
        locale,
        path: '/',
        title: { absolute: `${SITES.rbms.name} — ${t('tagline')}` },
        description: t('description'),
    })
}

const HomePage: FC = () => {
    const t = useTranslations('pages.route.home')

    return (
        <PageFrame title={t('title')} description={t('description')} contentClassName='@container/dashboard'>
            <div className={`border-b border-border ${DASHBOARD_GRID_CLASS_NAME}`}>
                <Suspense fallback={<HomeSkeleton />}>
                    <HomeContent />
                </Suspense>
            </div>
        </PageFrame>
    )
}

export default HomePage
