import { SITES } from '@shared/constants/site'
import { createPageMetadata } from '@shared/lib/seo/create-page-metadata'
import { BadgeWorkspace } from '@widgets/badge/badge-workspace/badge-workspace.client'

export const metadata = createPageMetadata('badge', {
    path: '/',
    title: { absolute: SITES.badge.name },
    description: 'Build a row of README badges in one place and copy them as Markdown, HTML or URLs.',
})

const HomePage = () => <BadgeWorkspace />

export default HomePage
