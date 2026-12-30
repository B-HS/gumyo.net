import type { Metadata } from 'next'
import { HomeLink } from '@features/luck/episode-link/home-link'
import { NO_INDEX_ROBOTS } from '@shared/lib/seo/create-page-metadata'
import { HomeButton } from '@shared/ui/home-button'
import { NotFoundNotice } from '@shared/ui/not-found-notice'
import { LuckHeader } from '@widgets/luck/site-header/site-header'

const TITLE = '페이지를 찾을 수 없습니다'

export const metadata: Metadata = { title: TITLE, robots: NO_INDEX_ROBOTS }

const NotFoundPage = () => (
    <>
        <LuckHeader />
        <main className='flex flex-1 flex-col'>
            <NotFoundNotice title={TITLE} description='주소를 다시 확인해 주세요.'>
                <HomeButton label='홈으로' linkComponent={HomeLink} />
            </NotFoundNotice>
        </main>
    </>
)

export default NotFoundPage
