import { getLocale, getTranslations } from 'next-intl/server'
import { Suspense } from 'react'
import { requireAdmin } from '@entities/rbms/auth/session.server'
import { PageFrame } from '@features/app-shell/page-frame'
import { createPageMetadata, NO_INDEX_ROBOTS } from '@shared/lib/seo/create-page-metadata'
import { ADMIN_BUILDS_PATH } from '@shared/rbms/constants/route'
import { ListSkeleton } from '@shared/ui/list-skeleton'
import { AdminGate } from '@widgets/rbms/admin/admin-gate'
import { BuildListContent } from '@widgets/rbms/admin/build-list-content'

export const generateMetadata = async () => {
    const [locale, t] = await Promise.all([getLocale(), getTranslations('pages.route.adminBuilds')])

    return createPageMetadata('rbms', {
        locale,
        path: ADMIN_BUILDS_PATH,
        title: t('title'),
        description: t('metaDescription'),
        robots: NO_INDEX_ROBOTS,
    })
}

const AdminBuildsPage = async () => {
    const user = await requireAdmin(ADMIN_BUILDS_PATH)
    const t = await getTranslations('pages.route.adminBuilds')

    return (
        <PageFrame title={t('title')} description={t('description')}>
            <AdminGate userId={user.id}>
                <Suspense fallback={<ListSkeleton label={t('loading')} />}>
                    <BuildListContent />
                </Suspense>
            </AdminGate>
        </PageFrame>
    )
}

export default AdminBuildsPage
