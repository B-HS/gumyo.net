import type { Metadata } from 'next'
import { PageNotice } from '@shared/ui/page-notice'

const TITLE = '페이지를 찾을 수 없습니다'

export const metadata: Metadata = { title: TITLE }

const NotFoundPage = () => (
    <main className='flex min-h-dvh flex-col'>
        <PageNotice title={TITLE} description='주소를 다시 확인해 주세요.' />
    </main>
)

export default NotFoundPage
