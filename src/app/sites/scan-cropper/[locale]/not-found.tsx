import { House } from 'lucide-react'
import { hasLocale } from 'next-intl'
import { locale as getRootLocale } from 'next/root-params'
import { Button } from '@sharpening/core/components/button'
import { SITES } from '@shared/constants/site'
import { LOCALES } from '@shared/i18n/locale'
import { getLocalizedPath } from '@shared/lib/seo/localized-url'
import { SCAN_CROPPER_CATALOGS } from '@shared/scan-cropper/i18n/catalogs'
import { NO_INDEX_ROBOTS } from '@shared/lib/seo/create-page-metadata'
import { NotFoundNotice } from '@shared/ui/not-found-notice'
import { ScanCropperHeader } from '@widgets/scan-cropper/site-header/site-header'

const readLocale = async () => {
    const locale = await getRootLocale()
    return hasLocale(LOCALES, locale) ? locale : SITES['scan-cropper'].defaultLocale
}

export const generateMetadata = async () => ({ title: SCAN_CROPPER_CATALOGS[await readLocale()].notFound.title, robots: NO_INDEX_ROBOTS })

const NotFoundPage = async () => {
    const locale = await readLocale()
    const { notFound, ui } = SCAN_CROPPER_CATALOGS[locale]

    return (
        <>
            <ScanCropperHeader />
            <main className='flex min-h-viewport-body flex-col'>
                <NotFoundNotice title={notFound.title} description={notFound.description}>
                    <Button asChild>
                        <a href={getLocalizedPath('scan-cropper', '/', locale)}>
                            <House aria-hidden='true' />
                            {ui.goHome}
                        </a>
                    </Button>
                </NotFoundNotice>
            </main>
        </>
    )
}

export default NotFoundPage
