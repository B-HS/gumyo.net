import { getLocale, getTranslations } from 'next-intl/server'
import { requireUser } from '@entities/trip/auth/session.server'
import { listDeveloperApiTokens } from '@entities/trip/developer-api/token'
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
    const user = await requireUser()
    const tokens = await listDeveloperApiTokens(user.id)

    return (
        <DeveloperApiSettings
            userId={user.id}
            initialTokens={tokens.map(({ id, tokenPrefix, tokenLast4, label, scopes, expiresAt, revokedAt }) => ({
                id,
                tokenPrefix,
                tokenLast4,
                label,
                scopes,
                expiresAt: expiresAt?.toISOString() ?? null,
                revokedAt: revokedAt?.toISOString() ?? null,
            }))}
        />
    )
}

export default DeveloperApiPage
