'use client'
import type { FC } from 'react'
import { useTranslations } from 'next-intl'
import { Button } from '@sharpening/core/components/button'
import { Empty } from '@sharpening/core/components/empty'
import { useViewerIdentity } from '@entities/auth/use-viewer-identity'
import { useMyProfile } from '@entities/profile/profile.query'
import { AuthDialogWidget } from '@features/auth-dialog/auth-dialog'
import { ProfileSettingsSection } from '@features/profile-settings-section/profile-settings-section'
import { BlockedUsers } from '@widgets/blocked-users/blocked-users'
import { EamusementImport } from '@widgets/eamusement-import/eamusement-import'
import { ProfileSettingsForm } from '@widgets/profile-settings/profile-settings-form'
import { ProfileSettingsSkeleton } from '@widgets/profile-settings/profile-settings-skeleton'

type ProfileSettingsProps = {
    initialUserId: string | null
}

export const ProfileSettings: FC<ProfileSettingsProps> = ({ initialUserId }) => {
    const t = useTranslations()
    const { isAligned, viewerId } = useViewerIdentity(initialUserId)
    const myProfileQuery = useMyProfile(isAligned && viewerId !== null)

    if (!isAligned) return <ProfileSettingsSkeleton />

    if (viewerId === null) {
        return (
            <Empty
                className='min-h-64 flex-1 bg-transparent'
                title={t('settings.signInTitle')}
                description={t('settings.signInDescription')}
                action={
                    <AuthDialogWidget>
                        <Button variant='outline' size='sm'>
                            {t('navigation.signIn')}
                        </Button>
                    </AuthDialogWidget>
                }
            />
        )
    }

    if (myProfileQuery.isError) {
        return (
            <Empty
                className='min-h-64 flex-1 bg-transparent'
                title={t('settings.loadErrorTitle')}
                description={t('settings.loadErrorDescription')}
                action={
                    <Button variant='outline' size='sm' disabled={myProfileQuery.isFetching} onClick={() => void myProfileQuery.refetch()}>
                        {t('common.retry')}
                    </Button>
                }
            />
        )
    }

    const profile = myProfileQuery.data

    if (!profile || profile.userId !== viewerId) return <ProfileSettingsSkeleton />

    return (
        <>
            <ProfileSettingsForm key={profile.userId} profile={profile} />
            <EamusementImport />
            <ProfileSettingsSection title={t('settings.blockedSection')} description={t('settings.blockedSectionDescription')}>
                <BlockedUsers />
            </ProfileSettingsSection>
        </>
    )
}
