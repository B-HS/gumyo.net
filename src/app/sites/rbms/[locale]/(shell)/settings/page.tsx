import { getLocale, getTranslations } from 'next-intl/server'
import { type FC, Suspense } from 'react'
import { requireUser } from '@entities/rbms/auth/session.server'
import { PageFrame } from '@features/app-shell/page-frame'
import { createSearch, readFirstParam } from '@shared/lib/search-params'
import { createPageMetadata, NO_INDEX_ROBOTS } from '@shared/lib/seo/create-page-metadata'
import { SETTINGS_PATH, SETTINGS_TAB_PARAM } from '@shared/rbms/constants/route'
import { ListSkeleton } from '@shared/ui/list-skeleton'
import { SettingsContent } from '@widgets/rbms/settings/settings-content'
import { SettingsGate } from '@widgets/rbms/settings/settings-gate'
import { parseSettingsTab } from '@widgets/rbms/settings/settings-tab.constant'

export const generateMetadata = async () => {
    const [locale, t] = await Promise.all([getLocale(), getTranslations('pages.route.settings')])

    return createPageMetadata('rbms', {
        locale,
        path: SETTINGS_PATH,
        title: t('title'),
        description: t('metaDescription'),
        robots: NO_INDEX_ROBOTS,
    })
}

const SettingsPage: FC<PageProps<'/sites/rbms/[locale]/settings'>> = async ({ searchParams }) => {
    const requestedTab = readFirstParam((await searchParams)[SETTINGS_TAB_PARAM])
    const user = await requireUser(`${SETTINGS_PATH}${createSearch({ [SETTINGS_TAB_PARAM]: requestedTab })}`)
    const t = await getTranslations('pages.route.settings')

    return (
        <PageFrame title={t('title')} description={t('description')}>
            <SettingsGate user={user}>
                <Suspense fallback={<ListSkeleton label={t('loading')} />}>
                    <SettingsContent user={user} initialTab={parseSettingsTab(requestedTab)} />
                </Suspense>
            </SettingsGate>
        </PageFrame>
    )
}

export default SettingsPage
