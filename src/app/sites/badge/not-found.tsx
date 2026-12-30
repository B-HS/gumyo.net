import type { Metadata } from 'next'
import { NO_INDEX_ROBOTS } from '@shared/lib/seo/create-page-metadata'
import { HomeButton } from '@shared/ui/home-button'
import { NotFoundNotice } from '@shared/ui/not-found-notice'
import { SiteMain } from '@shared/ui/site-main'
import { BadgeSiteHeader } from '@widgets/badge/site-header/site-header'

const TITLE = 'Page not found'

export const metadata: Metadata = { title: TITLE, robots: NO_INDEX_ROBOTS }

const NotFoundPage = () => (
    <>
        <BadgeSiteHeader />
        <SiteMain>
            <NotFoundNotice title={TITLE} description='Check the address and try again.'>
                <HomeButton label='Go home' />
            </NotFoundNotice>
        </SiteMain>
    </>
)

export default NotFoundPage
