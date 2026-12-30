import type { Metadata } from 'next'
import { NO_INDEX_ROBOTS } from '@shared/lib/seo/create-page-metadata'
import { HomeButton } from '@shared/ui/home-button'
import { NotFoundNotice } from '@shared/ui/not-found-notice'
import { SiteMain } from '@shared/ui/site-main'
import { SiteHeader } from '@widgets/calendar/site-header/site-header'

const TITLE = '페이지를 찾을 수 없습니다'

export const metadata: Metadata = { title: TITLE, robots: NO_INDEX_ROBOTS }

const NotFoundPage = () => (
    <div className='flex min-h-dvh flex-col'>
        <SiteHeader />
        <SiteMain>
            <NotFoundNotice title={TITLE} description='주소를 다시 확인해 주세요.'>
                <HomeButton label='홈으로' />
            </NotFoundNotice>
        </SiteMain>
    </div>
)

export default NotFoundPage
