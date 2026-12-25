import { getLocale, getTranslations } from 'next-intl/server'
import { notFound } from 'next/navigation'
import { requireUser } from '@entities/trip/auth/session.server'
import { findBlockedUsersForUser } from '@entities/trip/community/block.repository'
import { findProfileSettings } from '@entities/trip/profile/profile.repository'
import { createPageMetadata, NO_INDEX_ROBOTS } from '@shared/lib/seo/create-page-metadata'
import { PROFILE_SETTINGS_PATH } from '@shared/trip/constants/route'
import { isStorageConfigured } from '@shared/trip/server/storage'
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
    const user = await requireUser()
    const [settings, blockedUsers] = await Promise.all([findProfileSettings(user.id), findBlockedUsersForUser(user.id)])
    if (settings === null) notFound()

    return <ProfileSettingsWidget settings={settings} blockedUsers={blockedUsers} isUploadEnabled={isStorageConfigured()} />
}

export default ProfileSettingsPage
