import { getLocale, getTranslations } from 'next-intl/server'
import { createPageMetadata } from '@shared/lib/seo/create-page-metadata'
import { DEVELOPERS_PATH } from '@shared/trip/constants/route'
import { DevelopersGuide } from '@widgets/trip/developers/developers-guide'

export const generateMetadata = async () => {
    const t = await getTranslations('developerPortal')
    return createPageMetadata('trip', { locale: await getLocale(), path: DEVELOPERS_PATH, title: t('title'), description: t('description') })
}

const DevelopersPage = () => <DevelopersGuide />

export default DevelopersPage
