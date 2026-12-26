import { getLocale, getTranslations } from 'next-intl/server'
import { connection } from 'next/server'
import { type FC, Suspense } from 'react'
import { courseCatalogEntryQueryOptions, courseQueryOptions, courseRankingQueryOptions } from '@entities/rbms/course/course.query-options'
import { PageLoading } from '@features/rbms/page-loading/page-loading'
import { createPageMetadata, NO_INDEX_ROBOTS } from '@shared/lib/seo/create-page-metadata'
import { getQueryClient } from '@shared/query/query-client'
import { fetchRbmsCatalog, fetchRbmsRecords } from '@shared/rbms/api/rbms-server-request'
import { getCoursePath } from '@shared/rbms/constants/route'
import { readIncludeScratchAutoParam } from '@shared/rbms/lib/scratch-auto-param'
import { fetchQueryOrNotFound } from '@shared/rbms/query/fetch-query-or-not-found'
import { HydratedQueries } from '@shared/rbms/query/hydrated-queries'
import { CourseDetail } from '@widgets/rbms/course/course-detail'

type CoursePageProps = PageProps<'/sites/rbms/[locale]/courses/[courseHash]'>

const RANKING_LIMIT = 50

export const generateMetadata = async ({ params }: Pick<CoursePageProps, 'params'>) => {
    const [{ courseHash }, locale, t] = await Promise.all([params, getLocale(), getTranslations('pages.route.courseDetail')])
    const course = await getQueryClient()
        .fetchQuery(courseQueryOptions(courseHash, fetchRbmsCatalog))
        .catch(() => null)
    if (course === null) return createPageMetadata('rbms', { locale, path: getCoursePath(courseHash), title: t('title'), robots: NO_INDEX_ROBOTS })

    const name = course.name || t('title')

    return createPageMetadata('rbms', {
        locale,
        path: getCoursePath(course.course_hash),
        title: name,
        description: t('metaDescription', { name }),
    })
}

const CoursePage: FC<CoursePageProps> = async ({ params, searchParams }) => {
    await connection()
    const [{ courseHash }, search, t] = await Promise.all([params, searchParams, getTranslations('pages.route.courseDetail')])
    const rankingParams = { limit: RANKING_LIMIT, include_scratch_auto: readIncludeScratchAutoParam(search) }
    const queryClient = getQueryClient()

    const sectionReads = Promise.all([
        queryClient.prefetchQuery(courseRankingQueryOptions(courseHash, rankingParams, fetchRbmsRecords)),
        queryClient.prefetchQuery(courseCatalogEntryQueryOptions(courseHash, fetchRbmsCatalog)),
    ])
    const course = await fetchQueryOrNotFound(queryClient, courseQueryOptions(courseHash, fetchRbmsCatalog))

    return (
        <Suspense fallback={<PageLoading title={course?.name || t('title')} />}>
            <HydratedQueries queryClient={queryClient} reads={sectionReads}>
                <CourseDetail courseHash={courseHash} rankingParams={rankingParams} />
            </HydratedQueries>
        </Suspense>
    )
}

export default CoursePage
