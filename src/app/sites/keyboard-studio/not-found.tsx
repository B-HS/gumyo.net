import type { Metadata } from 'next'
import Link from 'next/link'
import { Button } from '@sharpening/core/components/button'
import { PageNotice } from '@shared/ui/page-notice'

const TITLE = 'Page not found'

export const metadata: Metadata = { title: TITLE }

const NotFoundPage = () => (
    <main className='flex min-h-dvh flex-col'>
        <PageNotice title={TITLE} description='Check the address and try again.'>
            <Button asChild>
                <Link href='/'>Go home</Link>
            </Button>
        </PageNotice>
    </main>
)

export default NotFoundPage
