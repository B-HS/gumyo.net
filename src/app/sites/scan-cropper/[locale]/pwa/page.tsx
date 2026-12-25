import { hasLocale } from 'next-intl'
import { SITES } from '@shared/constants/site'
import { LOCALES } from '@shared/i18n/locale'
import { createPageMetadata } from '@shared/lib/seo/create-page-metadata'
import { SCAN_CROPPER_CATALOGS } from '@shared/scan-cropper/i18n/catalogs'
import { getShareImage } from '@shared/scan-cropper/lib/get-share-image'
import { PwaGuide } from '@widgets/scan-cropper/pwa-guide/pwa-guide'

type PwaPageProps = PageProps<'/sites/scan-cropper/[locale]/pwa'>

export const generateMetadata = async ({ params }: Pick<PwaPageProps, 'params'>) => {
    const { locale: segment } = await params
    const locale = hasLocale(LOCALES, segment) ? segment : SITES['scan-cropper'].defaultLocale
    const { metaTitle, metaDescription } = SCAN_CROPPER_CATALOGS[locale].pwa

    return createPageMetadata('scan-cropper', {
        path: '/pwa',
        title: { absolute: metaTitle },
        description: metaDescription,
        locale,
        image: getShareImage(locale),
    })
}

const PwaPage = () => <PwaGuide />

export default PwaPage
