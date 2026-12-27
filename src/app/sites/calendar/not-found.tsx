import { House } from 'lucide-react'
import type { Metadata } from 'next'
import Link from 'next/link'
import { Button } from '@sharpening/core/components/button'
import { NO_INDEX_ROBOTS } from '@shared/lib/seo/create-page-metadata'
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
                <Button asChild>
                    <Link href='/'>
                        <House aria-hidden='true' />
                        홈으로
                    </Link>
                </Button>
            </NotFoundNotice>
        </SiteMain>
    </div>
)

export default NotFoundPage
