import { getLocale, getTranslations } from 'next-intl/server'
import { requireUser } from '@entities/trip/auth/session.server'
import { readApiTokens } from '@entities/trip/developer-api/token.server'
import { createPageMetadata, NO_INDEX_ROBOTS } from '@shared/lib/seo/create-page-metadata'
import { DEVELOPER_API_SETTINGS_PATH } from '@shared/trip/constants/route'
import { DeveloperApiSettings } from '@widgets/trip/developer-api/developer-api-settings'

export const generateMetadata = async () => {
    const t = await getTranslations('developerApi')
    return createPageMetadata('trip', {
        locale: await getLocale(),
        path: DEVELOPER_API_SETTINGS_PATH,
        title: t('title'),
        description: t('description'),
        robots: NO_INDEX_ROBOTS,
    })
}

const DeveloperApiPage = async () => {
    const { id: userId } = await requireUser()

    return <DeveloperApiSettings userId={userId} initialTokens={await readApiTokens()} />
}

export default DeveloperApiPage
