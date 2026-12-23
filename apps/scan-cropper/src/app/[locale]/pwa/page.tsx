import type { Metadata } from 'next'
import { resolveLocale } from '@shared/i18n/locale'
import { I18nProvider } from '@shared/i18n/i18n-provider'
import { buildPwaMetadata } from '@shared/seo/metadata'
import { PwaGuide } from '@widgets/pwa-guide/pwa-guide'

type PwaPageProps = {
    params: Promise<{ locale: string }>
}

export const generateMetadata = async ({ params }: PwaPageProps): Promise<Metadata> => {
    const { locale } = await params
    return buildPwaMetadata(resolveLocale(locale))
}

const PwaPage = async ({ params }: PwaPageProps) => {
    const { locale } = await params

    return (
        <I18nProvider initialLocale={resolveLocale(locale)}>
            <PwaGuide />
        </I18nProvider>
    )
}

export default PwaPage
