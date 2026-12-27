import { House } from 'lucide-react'
import type { Metadata } from 'next'
import Link from 'next/link'
import { Button } from '@sharpening/core/components/button'
import { NO_INDEX_ROBOTS } from '@shared/lib/seo/create-page-metadata'
import { NotFoundNotice } from '@shared/ui/not-found-notice'
import { SiteMain } from '@shared/ui/site-main'
import { BadgeSiteHeader } from '@widgets/badge/site-header/site-header'

const TITLE = 'Page not found'

export const metadata: Metadata = { title: TITLE, robots: NO_INDEX_ROBOTS }

const NotFoundPage = () => (
    <>
        <BadgeSiteHeader />
        <SiteMain>
            <NotFoundNotice title={TITLE} description='Check the address and try again.'>
                <Button asChild>
                    <Link href='/'>
                        <House aria-hidden='true' />
                        Go home
                    </Link>
                </Button>
            </NotFoundNotice>
        </SiteMain>
    </>
)

export default NotFoundPage
