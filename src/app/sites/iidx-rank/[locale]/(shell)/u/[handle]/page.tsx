import { dehydrate, HydrationBoundary } from '@tanstack/react-query'
import { getLocale, getTranslations } from 'next-intl/server'
import { notFound } from 'next/navigation'
import type { FC } from 'react'
import { readSession } from '@entities/iidx-rank/auth/session.server'
import { getProfilePageTitle } from '@entities/iidx-rank/profile/profile-page'
import { profileQueryOptions, profileRecordsQueryOptions } from '@entities/iidx-rank/profile/profile.query-options'
import { getProfile, getProfileRecords, getPublicProfile } from '@entities/iidx-rank/profile/profile.server'
import { PageFrame } from '@features/app-shell/page-frame'
import { ProfileJsonLd } from '@features/iidx-rank/json-ld/profile-json-ld'
import { SEO_DESCRIPTION_MAX_LENGTH } from '@shared/iidx-rank/constants/seo'
import { getProfilePathname } from '@shared/lib/profile-pathname'
import { createPageMetadata, NO_INDEX_FOLLOW_ROBOTS } from '@shared/lib/seo/create-page-metadata'
import { getAbsoluteUrl } from '@shared/lib/seo/localized-url'
import { truncateText } from '@shared/lib/truncate-text'
import { getQueryClient } from '@shared/query/query-client'
import { UserPage } from '@widgets/iidx-rank/user-page/user-page'

type UserPageRouteProps = Pick<PageProps<'/sites/iidx-rank/[locale]/u/[handle]'>, 'params'>

export const generateMetadata = async ({ params }: UserPageRouteProps) => {
    const [{ handle }, locale, t] = await Promise.all([params, getLocale(), getTranslations()])
    const profile = await getPublicProfile(handle)

    if (!profile) return { title: t('profile.pageTitle'), robots: NO_INDEX_FOLLOW_ROBOTS }

    return createPageMetadata('iidx-rank', {
        path: getProfilePathname(profile.handle),
        title: getProfilePageTitle(profile),
        description:
            truncateText(profile.bio, SEO_DESCRIPTION_MAX_LENGTH, { ellipsis: '…' }) ||
            t('seo.profileFallbackDescription', { name: profile.name, handle: profile.handle }),
        locale,
        openGraph: { type: 'profile', username: profile.handle },
        twitterCard: 'summary',
        ...(profile.avatarUrl ? { image: { url: getAbsoluteUrl('iidx-rank', profile.avatarUrl) } } : {}),
    })
}

const UserPageRoute: FC<UserPageRouteProps> = async ({ params }) => {
    const [{ handle }, session, t] = await Promise.all([params, readSession(), getTranslations('profile')])
    const profile = await getProfile(handle)

    if (!profile) notFound()

    const records = await getProfileRecords(profile.handle)
    const queryClient = getQueryClient()
    queryClient.setQueryData(profileQueryOptions(profile.handle).queryKey, profile)
    if (records) queryClient.setQueryData(profileRecordsQueryOptions(profile.handle).queryKey, records)

    return (
        <PageFrame title={t('pageTitle')}>
            <ProfileJsonLd profile={profile} />
            <HydrationBoundary state={dehydrate(queryClient)}>
                <UserPage handle={profile.handle} initialUserId={session?.user.id ?? null} />
            </HydrationBoundary>
        </PageFrame>
    )
}

export default UserPageRoute
