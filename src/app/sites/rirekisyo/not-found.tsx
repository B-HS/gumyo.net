import type { Metadata } from 'next'
import { NO_INDEX_ROBOTS } from '@shared/lib/seo/create-page-metadata'
import { RIREKISYO_MESSAGES } from '@shared/rirekisyo/messages/ja'
import { HomeButton } from '@shared/ui/home-button'
import { NotFoundNotice } from '@shared/ui/not-found-notice'

const { goHome, notFoundTitle, notFoundDescription } = RIREKISYO_MESSAGES.common

export const metadata: Metadata = { title: notFoundTitle, robots: NO_INDEX_ROBOTS }

const NotFoundPage = () => (
    <main className='flex min-h-dvh flex-col'>
        <NotFoundNotice title={notFoundTitle} description={notFoundDescription}>
            <HomeButton prefetch={false} label={goHome} />
        </NotFoundNotice>
    </main>
)

export default NotFoundPage
