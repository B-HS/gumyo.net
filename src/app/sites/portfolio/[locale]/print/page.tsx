import { hasLocale } from 'next-intl'
import { getTranslations } from 'next-intl/server'
import { notFound } from 'next/navigation'
import type { FC } from 'react'
import { createHomeMetadata } from '@features/portfolio/page-metadata/create-home-metadata'
import { PORTFOLIO_LOCALES } from '@shared/portfolio/constants/site'
import { PrintDocument } from '@widgets/portfolio/print-document/print-document'

type PrintPageProps = Pick<PageProps<'/sites/portfolio/[locale]/print'>, 'params'>

export const generateMetadata = async ({ params }: PrintPageProps) => {
    const { locale } = await params
    if (!hasLocale(PORTFOLIO_LOCALES, locale)) return {}

    const t = await getTranslations('metadata')
    return createHomeMetadata(locale, t('description'))
}

const PrintPage: FC<PrintPageProps> = async ({ params }) => {
    const { locale } = await params
    if (!hasLocale(PORTFOLIO_LOCALES, locale)) notFound()

    return <PrintDocument locale={locale} />
}

export default PrintPage
