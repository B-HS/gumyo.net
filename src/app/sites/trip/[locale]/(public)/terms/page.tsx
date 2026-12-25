import { getLocale, getTranslations } from 'next-intl/server'
import { createPageMetadata } from '@shared/lib/seo/create-page-metadata'
import { TripLegalDocument } from '@widgets/trip/legal/trip-legal-document'

export const generateMetadata = async () => {
    const t = await getTranslations('metadata.terms')
    return createPageMetadata('trip', { locale: await getLocale(), path: '/terms', title: t('title'), description: t('description') })
}

const TermsPage = () => <TripLegalDocument kind='terms' />

export default TermsPage
