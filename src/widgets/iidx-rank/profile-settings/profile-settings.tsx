'use client'

import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import { useViewerIdentity } from '@entities/iidx-rank/auth/use-viewer-identity'
import type { MyProfile } from '@entities/iidx-rank/profile/profile.dto'
import { useMyProfile } from '@entities/iidx-rank/profile/profile.query'
import { PageFrame } from '@features/app-shell/page-frame'
import { LoadError } from '@shared/ui/load-error'
import { SignInPrompt } from '@widgets/iidx-rank/auth/sign-in-prompt'
import { BlockedUsers } from '@widgets/iidx-rank/blocked-users/blocked-users'
import { EamusementImport } from '@widgets/iidx-rank/eamusement-import/eamusement-import'
import { LoginMethods } from '@widgets/iidx-rank/login-methods/login-methods'
import { ProfileSettingsForm } from '@widgets/iidx-rank/profile-settings/profile-settings-form'
import { ProfileSettingsSkeleton } from '@widgets/iidx-rank/profile-settings/profile-settings-skeleton'

type ProfileSettingsProps = { initialUserId: string | null; initialProfile: MyProfile | null }

/**
 * Settings of the signed-in user, or a request to sign in.
 * @param initialProfile - the profile that the server read. The account menu may already hold the same query as pending, and then the hydrated cache is empty while the server renders.
 */
export const ProfileSettings: FC<ProfileSettingsProps> = ({ initialUserId, initialProfile }) => {
    const t = useTranslations()
    const { isAligned, viewerId } = useViewerIdentity(initialUserId)
    const { data, isError, isFetching, refetch } = useMyProfile(isAligned && viewerId !== null)
    const profile = [data, initialProfile].find((candidate) => candidate?.userId === viewerId)

    if (!isAligned) return <ProfileSettingsSkeleton />

    if (viewerId === null)
        return (
            <PageFrame title={t('settings.title')} description={t('settings.description')}>
                <SignInPrompt title={t('settings.signInTitle')} description={t('settings.signInDescription')} />
            </PageFrame>
        )

    if (profile)
        return (
            <ProfileSettingsForm key={profile.userId} profile={profile}>
                <LoginMethods viewerId={profile.userId} />
                <EamusementImport viewerId={profile.userId} />
                <BlockedUsers />
            </ProfileSettingsForm>
        )

    if (!isError) return <ProfileSettingsSkeleton />

    return (
        <PageFrame title={t('settings.title')} description={t('settings.description')}>
            <LoadError
                variant='page'
                title={t('settings.loadErrorTitle')}
                description={t('settings.loadErrorDescription')}
                retryLabel={t('common.retry')}
                busyLabel={t('ui.loading')}
                isRetrying={isFetching}
                onRetry={refetch}
            />
        </PageFrame>
    )
}
