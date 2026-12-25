import { dehydrate, HydrationBoundary } from '@tanstack/react-query'
import { getLocale, getTranslations } from 'next-intl/server'
import { notFound } from 'next/navigation'
import type { FC } from 'react'
import { getServerSession, requireUser } from '@entities/trip/auth/session.server'
import { prefetchOpenReports } from '@entities/trip/community/community.prefetch'
import { pageSchema } from '@entities/trip/community/community.validate'
import { isAdminRole } from '@shared/lib/is-admin-role'
import { createPageMetadata, NO_INDEX_ROBOTS } from '@shared/lib/seo/create-page-metadata'
import { getQueryClient } from '@shared/query/query-client'
import { PAGE_PARAM } from '@shared/trip/constants/community'
import { ADMIN_REPORTS_PATH } from '@shared/trip/constants/route'
import { AdminReportsWidget } from '@widgets/trip/report/admin-reports-widget'

type AdminReportsPageProps = PageProps<'/sites/trip/[locale]/admin/reports'>

export const generateMetadata = async () => {
    const [t, session] = await Promise.all([getTranslations('metadata'), getServerSession()])
    if (!isAdminRole(session?.user.role)) return { title: t('notFound.title'), robots: NO_INDEX_ROBOTS }

    return createPageMetadata('trip', {
        locale: await getLocale(),
        path: ADMIN_REPORTS_PATH,
        title: t('adminReports.title'),
        description: t('adminReports.description'),
        robots: NO_INDEX_ROBOTS,
    })
}

const AdminReportsPage: FC<AdminReportsPageProps> = async ({ searchParams }) => {
    const user = await requireUser()
    if (!isAdminRole(user.role)) notFound()

    const page = pageSchema.parse((await searchParams)[PAGE_PARAM])
    const queryClient = getQueryClient()
    await prefetchOpenReports(queryClient, page)

    return (
        <HydrationBoundary state={dehydrate(queryClient)}>
            <AdminReportsWidget initialPage={page} />
        </HydrationBoundary>
    )
}

export default AdminReportsPage
