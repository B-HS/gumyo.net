import type { Metadata } from 'next'
import { requireHubAdmin } from '@entities/auth/require-viewer.server'
import { getAdminSiteSettings } from '@entities/site-settings/site-settings'
import { BlogSettingsForm } from '@widgets/blog/site-settings/blog-settings-form.client'

export const metadata: Metadata = { title: '사이트 설정', robots: { index: false, follow: false } }

const SettingsPage = async () => {
    await requireHubAdmin()

    return <BlogSettingsForm initial={await getAdminSiteSettings()} />
}

export default SettingsPage
