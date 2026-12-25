import type { Metadata } from 'next'
import { PageFrame } from '@features/app-shell/page-frame'
import { ConsoleForbidden } from '@features/gumyo/console-forbidden/console-forbidden'
import { withConsoleAccess } from '@widgets/gumyo/console-access/with-console-access'
import { SiteSettings } from '@widgets/gumyo/site-settings/site-settings'
import { SITE_SETTINGS_LABELS } from '@widgets/gumyo/site-settings/site-settings-label.constant'

export const metadata: Metadata = { title: SITE_SETTINGS_LABELS.title }

export default withConsoleAccess({ section: 'admin', path: '/admin/blog/links', permission: 'site:read' }, ({ can }) => {
    if (!can('site:write'))
        return (
            <PageFrame title={SITE_SETTINGS_LABELS.title}>
                <ConsoleForbidden />
            </PageFrame>
        )

    return <SiteSettings canDelete={can('site:delete')} />
})
