import { House } from 'lucide-react'
import Link from 'next/link'
import { Button } from '@sharpening/core/components/button'
import { STORAGE_CATALOGS } from '@shared/storage/i18n/catalogs'
import { getStorageLocale } from '@shared/storage/i18n/get-storage-locale'
import { NotFoundNotice } from '@shared/ui/not-found-notice'

export const generateMetadata = async () => ({ title: STORAGE_CATALOGS[await getStorageLocale()].notFoundTitle })

const NotFoundPage = async () => {
    const { notFoundTitle, ui } = STORAGE_CATALOGS[await getStorageLocale()]

    return (
        <main className='flex min-h-dvh flex-col'>
            <NotFoundNotice title={notFoundTitle}>
                <Button asChild>
                    <Link href='/'>
                        <House aria-hidden='true' />
                        {ui.goHome}
                    </Link>
                </Button>
            </NotFoundNotice>
        </main>
    )
}

export default NotFoundPage
