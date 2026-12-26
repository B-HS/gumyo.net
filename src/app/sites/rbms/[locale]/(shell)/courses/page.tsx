import { dehydrate, HydrationBoundary } from '@tanstack/react-query'
import { getLocale, getTranslations } from 'next-intl/server'
import { connection } from 'next/server'
import { courseCatalogQueryOptions } from '@entities/rbms/course/course.query-options'
import { PageFrame } from '@features/app-shell/page-frame'
import { createPageMetadata } from '@shared/lib/seo/create-page-metadata'
import { getQueryClient } from '@shared/query/query-client'
import { fetchRbmsCatalog } from '@shared/rbms/api/rbms-server-request'
import { CourseCatalog } from '@widgets/rbms/course/course-catalog'

export const generateMetadata = async () => {
    const [locale, t] = await Promise.all([getLocale(), getTranslations('pages.route.courses')])

    return createPageMetadata('rbms', { locale, path: '/courses', title: t('title'), description: t('metaDescription') })
}

const CoursesPage = async () => {
    await connection()
    const t = await getTranslations('pages.route.courses')
    const queryClient = getQueryClient()
    await queryClient.prefetchQuery(courseCatalogQueryOptions(fetchRbmsCatalog))

    return (
        <PageFrame title={t('title')} description={t('description')}>
            <HydrationBoundary state={dehydrate(queryClient)}>
                <CourseCatalog />
            </HydrationBoundary>
        </PageFrame>
    )
}

export default CoursesPage
