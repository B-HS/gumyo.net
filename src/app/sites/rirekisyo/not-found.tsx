import { House } from 'lucide-react'
import type { Metadata } from 'next'
import Link from 'next/link'
import { Button } from '@sharpening/core/components/button'
import { NO_INDEX_ROBOTS } from '@shared/lib/seo/create-page-metadata'
import { RIREKISYO_MESSAGES } from '@shared/rirekisyo/messages/ja'
import { NotFoundNotice } from '@shared/ui/not-found-notice'

const { goHome, notFoundTitle, notFoundDescription } = RIREKISYO_MESSAGES.common

export const metadata: Metadata = { title: notFoundTitle, robots: NO_INDEX_ROBOTS }

const NotFoundPage = () => (
    <main className='flex min-h-dvh flex-col'>
        <NotFoundNotice title={notFoundTitle} description={notFoundDescription}>
            <Button asChild>
                <Link href='/' prefetch={false}>
                    <House aria-hidden='true' />
                    {goHome}
                </Link>
            </Button>
        </NotFoundNotice>
    </main>
)

export default NotFoundPage
