import { House } from 'lucide-react'
import type { Metadata } from 'next'
import Link from 'next/link'
import { Button } from '@sharpening/core/components/button'
import { NO_INDEX_ROBOTS } from '@shared/lib/seo/create-page-metadata'
import { NotFoundNotice } from '@shared/ui/not-found-notice'

const TITLE = 'Page not found'

export const metadata: Metadata = { title: TITLE, robots: NO_INDEX_ROBOTS }

const NotFoundPage = () => (
    <main className='flex min-h-dvh flex-col'>
        <NotFoundNotice title={TITLE} description='Check the address and try again.'>
            <Button asChild>
                <Link href='/'>
                    <House aria-hidden='true' />
                    Go home
                </Link>
            </Button>
        </NotFoundNotice>
    </main>
)

export default NotFoundPage
