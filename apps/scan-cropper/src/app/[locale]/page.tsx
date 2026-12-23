import { DEFAULT_LOCALE, isLocale, type Locale } from '@shared/i18n/locale'
import { I18nProvider } from '@shared/i18n/i18n-provider'
import { StructuredDataScript } from '@shared/seo/structured-data-script'
import { DocumentScanner } from '@widgets/document-scanner/document-scanner'

type LocalePageProps = {
    params: Promise<{ locale: string }>
}

const LocalePage = async ({ params }: LocalePageProps) => {
    const { locale } = await params
    const resolvedLocale: Locale = isLocale(locale) ? locale : DEFAULT_LOCALE

    return (
        <>
            <I18nProvider initialLocale={resolvedLocale}>
                <DocumentScanner />
            </I18nProvider>
            <StructuredDataScript locale={resolvedLocale} />
        </>
    )
}

export default LocalePage
