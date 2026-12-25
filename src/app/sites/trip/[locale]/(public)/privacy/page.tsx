import { getLocale, getTranslations } from 'next-intl/server'
import { createPageMetadata } from '@shared/lib/seo/create-page-metadata'
import { TripLegalDocument } from '@widgets/trip/legal/trip-legal-document'

export const generateMetadata = async () => {
    const t = await getTranslations('metadata.privacy')
    return createPageMetadata('trip', { locale: await getLocale(), path: '/privacy', title: t('title'), description: t('description') })
}

const PrivacyPage = () => <TripLegalDocument kind='privacy' />

export default PrivacyPage
