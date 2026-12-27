import type { Metadata } from 'next'
import { NO_INDEX_ROBOTS } from '@shared/lib/seo/create-page-metadata'
import { NotFoundNotice } from '@shared/ui/not-found-notice'

const TITLE = '페이지를 찾을 수 없습니다'

export const metadata: Metadata = { title: TITLE, robots: NO_INDEX_ROBOTS }

const NotFoundPage = () => (
    <main className='flex min-h-dvh flex-col'>
        <NotFoundNotice title={TITLE} description='주소를 다시 확인해 주세요.' />
    </main>
)

export default NotFoundPage
