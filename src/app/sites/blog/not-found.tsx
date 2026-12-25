import type { Metadata } from 'next'
import Link from 'next/link'
import { Button } from '@sharpening/core/components/button'
import { PageNotice } from '@shared/ui/page-notice'

const TITLE = '페이지를 찾을 수 없습니다'

export const metadata: Metadata = { title: TITLE }

const NotFoundPage = () => (
    <main className='flex flex-1 flex-col'>
        <PageNotice title={TITLE} description='주소가 바뀌었거나 공개되지 않은 글입니다.'>
            <Button asChild>
                <Link href='/'>홈으로</Link>
            </Button>
            <Button asChild variant='outline'>
                <Link href='/article'>글 목록</Link>
            </Button>
        </PageNotice>
    </main>
)

export default NotFoundPage
