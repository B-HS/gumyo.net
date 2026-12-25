import { hasLocale } from 'next-intl'
import Link from 'next/link'
import { locale as getRootLocale } from 'next/root-params'
import { Button } from '@sharpening/core/components/button'
import { SITES } from '@shared/constants/site'
import { LOCALES } from '@shared/i18n/locale'
import { getLocalizedPath } from '@shared/lib/seo/localized-url'
import { SCAN_CROPPER_CATALOGS } from '@shared/scan-cropper/i18n/catalogs'
import { PageNotice } from '@shared/ui/page-notice'

const readLocale = async () => {
    const locale = await getRootLocale()
    return hasLocale(LOCALES, locale) ? locale : SITES['scan-cropper'].defaultLocale
}

export const generateMetadata = async () => ({ title: SCAN_CROPPER_CATALOGS[await readLocale()].notFound.title })

const NotFoundPage = async () => {
    const locale = await readLocale()
    const { notFound, ui } = SCAN_CROPPER_CATALOGS[locale]

    return (
        <main className='flex min-h-dvh flex-col'>
            <PageNotice title={notFound.title} description={notFound.description}>
                <Button asChild>
                    <Link href={getLocalizedPath('scan-cropper', '/', locale)}>{ui.goHome}</Link>
                </Button>
            </PageNotice>
        </main>
    )
}

export default NotFoundPage
