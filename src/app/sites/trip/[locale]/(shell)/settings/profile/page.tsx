import { getLocale, getTranslations } from 'next-intl/server'
import { requireUser } from '@entities/trip/auth/session.server'
import { getTripCapabilities } from '@entities/trip/capabilities/capabilities.server'
import { readBlockedUsers } from '@entities/trip/community/community.server'
import { readProfileSettings } from '@entities/trip/profile/profile.server'
import { createPageMetadata, NO_INDEX_ROBOTS } from '@shared/lib/seo/create-page-metadata'
import { PROFILE_SETTINGS_PATH } from '@shared/trip/constants/route'
import { ProfileSettingsWidget } from '@widgets/trip/profile-settings/profile-settings-widget'

export const generateMetadata = async () => {
    const t = await getTranslations('metadata.profile')
    return createPageMetadata('trip', {
        locale: await getLocale(),
        path: PROFILE_SETTINGS_PATH,
        title: t('title'),
        description: t('description'),
        robots: NO_INDEX_ROBOTS,
    })
}

const ProfileSettingsPage = async () => {
    await requireUser()
    const [settings, blockedUsers, { uploads: isUploadEnabled }] = await Promise.all([
        readProfileSettings(),
        readBlockedUsers(),
        getTripCapabilities(),
    ])

    return <ProfileSettingsWidget settings={settings} blockedUsers={blockedUsers} isUploadEnabled={isUploadEnabled} />
}

export default ProfileSettingsPage
