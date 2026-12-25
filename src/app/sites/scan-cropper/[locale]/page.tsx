import { hasLocale } from 'next-intl'
import type { FC } from 'react'
import { createScanCropperGraph } from '@features/scan-cropper/json-ld/create-scan-cropper-graph'
import { SITES } from '@shared/constants/site'
import { LOCALES } from '@shared/i18n/locale'
import { createPageMetadata } from '@shared/lib/seo/create-page-metadata'
import { SCAN_CROPPER_CATALOGS } from '@shared/scan-cropper/i18n/catalogs'
import { getShareImage } from '@shared/scan-cropper/lib/get-share-image'
import { JsonLdScript } from '@shared/ui/json-ld-script'
import { DocumentScanner } from '@widgets/scan-cropper/document-scanner/document-scanner'

type HomePageProps = PageProps<'/sites/scan-cropper/[locale]'>

const readLocale = async (params: HomePageProps['params']) => {
    const { locale } = await params
    return hasLocale(LOCALES, locale) ? locale : SITES['scan-cropper'].defaultLocale
}

export const generateMetadata = async ({ params }: Pick<HomePageProps, 'params'>) => {
    const locale = await readLocale(params)
    const { title, description } = SCAN_CROPPER_CATALOGS[locale].seo

    return createPageMetadata('scan-cropper', { path: '/', title: { absolute: title }, description, locale, image: getShareImage(locale) })
}

const HomePage: FC<HomePageProps> = async ({ params }) => (
    <>
        <DocumentScanner />
        <JsonLdScript graph={createScanCropperGraph(await readLocale(params))} />
    </>
)

export default HomePage
