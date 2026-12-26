import { getLocale, getTranslations } from 'next-intl/server'
import { notFound } from 'next/navigation'
import type { FC } from 'react'
import { getServerSession } from '@entities/trip/auth/session.server'
import { pageSchema } from '@entities/trip/community/community.validate'
import { getProfileByUsername } from '@entities/trip/profile/profile.server'
import { resolveProfileTab } from '@entities/trip/profile/profile.validate'
import { createProfileJsonLd } from '@features/trip/json-ld/profile-json-ld'
import { isAdminRole } from '@shared/lib/is-admin-role'
import { getProfilePathname } from '@shared/lib/profile-pathname'
import { createPageMetadata, NO_INDEX_ROBOTS } from '@shared/lib/seo/create-page-metadata'
import { getLocalizedUrl } from '@shared/lib/seo/localized-url'
import { getSiteOrigin } from '@shared/server/site-origin'
import { PAGE_PARAM, PROFILE_TAB_PARAM } from '@shared/trip/constants/community'
import { JsonLdScript } from '@shared/ui/json-ld-script'
import { ProfilePage } from '@widgets/trip/profile/profile-page'

type UserProfilePageProps = PageProps<'/sites/trip/[locale]/u/[username]'>

export const generateMetadata = async ({ params }: Pick<UserProfilePageProps, 'params'>) => {
    const [{ username }, locale] = await Promise.all([params, getLocale()])
    const profile = await getProfileByUsername(username)
    const page = { locale, path: getProfilePathname(profile?.username ?? username) }
    if (profile === null) {
        const t = await getTranslations('metadata.profileNotFound')
        return createPageMetadata('trip', { ...page, title: t('title'), robots: NO_INDEX_ROBOTS })
    }

    return createPageMetadata('trip', { ...page, title: profile.name, description: profile.bio ?? undefined })
}

const UserProfilePage: FC<UserProfilePageProps> = async ({ params, searchParams }) => {
    const [{ username: requestedUsername }, search, locale] = await Promise.all([params, searchParams, getLocale()])
    const profile = await getProfileByUsername(requestedUsername)
    if (profile === null) notFound()

    const session = await getServerSession()
    const username = profile.username ?? requestedUsername
    const url = getLocalizedUrl('trip', getProfilePathname(username), { locale, origin: getSiteOrigin('trip') })

    return (
        <>
            <JsonLdScript graph={createProfileJsonLd(profile, url, locale)} />
            <ProfilePage
                profile={profile}
                username={username}
                tab={resolveProfileTab(search[PROFILE_TAB_PARAM])}
                page={pageSchema.parse(search[PAGE_PARAM])}
                viewer={session === null ? null : { id: session.user.id, isAdmin: isAdminRole(session.user.role) }}
            />
        </>
    )
}

export default UserProfilePage
