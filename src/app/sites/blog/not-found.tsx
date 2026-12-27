import { House, Newspaper } from 'lucide-react'
import type { Metadata } from 'next'
import Link from 'next/link'
import { Button } from '@sharpening/core/components/button'
import { ARTICLE_LIST_PATH } from '@shared/blog/constants/article-path'
import { NO_INDEX_ROBOTS } from '@shared/lib/seo/create-page-metadata'
import { NotFoundNotice } from '@shared/ui/not-found-notice'

const TITLE = '페이지를 찾을 수 없습니다'

export const metadata: Metadata = { title: TITLE, robots: NO_INDEX_ROBOTS }

const NotFoundPage = () => (
    <main className='flex flex-1 flex-col'>
        <NotFoundNotice title={TITLE} description='주소가 바뀌었거나 공개되지 않은 글입니다.'>
            <Button asChild>
                <Link href='/'>
                    <House aria-hidden='true' />
                    홈으로
                </Link>
            </Button>
            <Button asChild variant='outline'>
                <Link href={ARTICLE_LIST_PATH}>
                    <Newspaper aria-hidden='true' />글 목록
                </Link>
            </Button>
        </NotFoundNotice>
    </main>
)

export default NotFoundPage
