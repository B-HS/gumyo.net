import { getLocale, getTranslations } from 'next-intl/server'
import { requireAdmin } from '@entities/rbms/auth/session.server'
import { PageFrame } from '@features/app-shell/page-frame'
import { createPageMetadata, NO_INDEX_ROBOTS } from '@shared/lib/seo/create-page-metadata'
import { ADMIN_AI_PATH } from '@shared/rbms/constants/route'
import { AdminGate } from '@widgets/rbms/admin/admin-gate'
import { AiLimitsPanel } from '@widgets/rbms/admin/ai-limits-panel'

export const generateMetadata = async () => {
    const [locale, t] = await Promise.all([getLocale(), getTranslations('pages.route.adminAi')])

    return createPageMetadata('rbms', {
        locale,
        path: ADMIN_AI_PATH,
        title: t('title'),
        description: t('metaDescription'),
        robots: NO_INDEX_ROBOTS,
    })
}

const AdminAiPage = async () => {
    const user = await requireAdmin(ADMIN_AI_PATH)
    const t = await getTranslations('pages.route.adminAi')

    return (
        <PageFrame title={t('title')} description={t('description')}>
            <AdminGate userId={user.id}>
                <AiLimitsPanel />
            </AdminGate>
        </PageFrame>
    )
}

export default AdminAiPage
