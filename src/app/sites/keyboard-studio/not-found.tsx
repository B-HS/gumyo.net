import type { Metadata } from 'next'
import { NO_INDEX_ROBOTS } from '@shared/lib/seo/create-page-metadata'
import { HomeButton } from '@shared/ui/home-button'
import { NotFoundNotice } from '@shared/ui/not-found-notice'

const TITLE = 'Page not found'

export const metadata: Metadata = { title: TITLE, robots: NO_INDEX_ROBOTS }

const NotFoundPage = () => (
    <main className='flex min-h-dvh flex-col'>
        <NotFoundNotice title={TITLE} description='Check the address and try again.'>
            <HomeButton label='Go home' />
        </NotFoundNotice>
    </main>
)

export default NotFoundPage
