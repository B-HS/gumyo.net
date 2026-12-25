import { getLocale, getTranslations } from 'next-intl/server'
import { PRIVACY_PATHNAME } from '@shared/iidx-rank/constants/site'
import { createPageMetadata } from '@shared/lib/seo/create-page-metadata'
import { PrivacyPolicy } from '@widgets/iidx-rank/privacy-policy/privacy-policy'

export const generateMetadata = async () => {
    const [locale, t] = await Promise.all([getLocale(), getTranslations('privacy')])

    return createPageMetadata('iidx-rank', { locale, path: PRIVACY_PATHNAME, title: t('title'), description: t('description') })
}

const PrivacyPage = () => <PrivacyPolicy />

export default PrivacyPage
