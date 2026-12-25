import type { Metadata } from 'next'
import { parsePositiveInt } from '@shared/lib/parse-positive-int'
import { withConsoleAccess } from '@widgets/gumyo/console-access/with-console-access'
import { SiteLinkDetail } from '@widgets/gumyo/site-link-detail/site-link-detail'
import { SiteLinkMissing } from '@widgets/gumyo/site-link-detail/site-link-missing'

export const metadata: Metadata = { title: '링크' }

export default withConsoleAccess<{ linkId: string }>(
    { section: 'admin', path: '/admin/blog/links/[linkId]', permission: 'site:read' },
    ({ can, params }) => {
        const linkId = parsePositiveInt(params.linkId)
        if (linkId === null) return <SiteLinkMissing />

        return <SiteLinkDetail linkId={linkId} canWrite={can('site:write')} canDelete={can('site:delete')} />
    },
)
