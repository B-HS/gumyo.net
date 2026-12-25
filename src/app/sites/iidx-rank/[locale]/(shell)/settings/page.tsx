import { dehydrate, HydrationBoundary } from '@tanstack/react-query'
import { getTranslations } from 'next-intl/server'
import { Suspense } from 'react'
import { getSession } from '@entities/iidx-rank/auth/auth.server'
import { myProfileQueryOptions } from '@entities/iidx-rank/profile/profile.query-options'
import { getMyProfile } from '@entities/iidx-rank/profile/profile.server'
import { NO_INDEX_FOLLOW_ROBOTS } from '@shared/lib/seo/create-page-metadata'
import { getQueryClient } from '@shared/query/query-client'
import { ProfileSettings } from '@widgets/iidx-rank/profile-settings/profile-settings'
import { ProfileSettingsSkeleton } from '@widgets/iidx-rank/profile-settings/profile-settings-skeleton'

const ProfileSettingsDataBoundary = async () => {
    const session = await getSession()
    const userId = session?.user.id ?? null
    const profile = userId ? await getMyProfile(userId).catch(() => null) : null
    const queryClient = getQueryClient()
    if (profile) queryClient.setQueryData(myProfileQueryOptions().queryKey, profile)

    return (
        <HydrationBoundary state={dehydrate(queryClient)}>
            <ProfileSettings initialUserId={userId} initialProfile={profile} />
        </HydrationBoundary>
    )
}

const SettingsPage = () => (
    <Suspense fallback={<ProfileSettingsSkeleton />}>
        <ProfileSettingsDataBoundary />
    </Suspense>
)

export const generateMetadata = async () => {
    const t = await getTranslations('settings')

    return { title: t('title'), robots: NO_INDEX_FOLLOW_ROBOTS }
}

export default SettingsPage
