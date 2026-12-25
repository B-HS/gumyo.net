import type { FC } from 'react'
import { useLocale, useTranslations } from 'next-intl'
import type { Profile } from '@entities/iidx-rank/profile/profile.dto'
import { getProfilePageTitle } from '@entities/iidx-rank/profile/profile-page'
import { createFollowerStatistic } from '@features/iidx-rank/json-ld/follower-statistic'
import { getWebSiteReference } from '@features/iidx-rank/json-ld/website-reference'
import { getProfilePathname } from '@shared/lib/profile-pathname'
import { createBreadcrumbNode, createProfilePageNode } from '@shared/lib/seo/json-ld-nodes'
import { getAbsoluteUrl, getLocalizedUrl } from '@shared/lib/seo/localized-url'
import { JsonLdScript } from '@shared/ui/json-ld-script'

export type ProfileJsonLdProps = {
    profile: Pick<Profile, 'handle' | 'name' | 'bio' | 'avatarUrl' | 'followerCount' | 'isPublic'>
}

export const ProfileJsonLd: FC<ProfileJsonLdProps> = ({ profile }) => {
    const t = useTranslations('navigation')
    const locale = useLocale()

    if (!profile.isPublic) return null

    const website = getWebSiteReference(locale)
    const url = getLocalizedUrl('iidx-rank', getProfilePathname(profile.handle), { locale })
    const person = {
        name: profile.name,
        alternateName: `@${profile.handle}`,
        identifier: profile.handle,
        ...(profile.bio ? { description: profile.bio } : {}),
        ...(profile.avatarUrl ? { image: getAbsoluteUrl('iidx-rank', profile.avatarUrl) } : {}),
        interactionStatistic: createFollowerStatistic(profile.followerCount),
    }

    return (
        <JsonLdScript
            graph={[
                createProfilePageNode({ url, website, inLanguage: locale, person }),
                createBreadcrumbNode({
                    items: [
                        { name: t('home'), url: website.url },
                        { name: getProfilePageTitle(profile), url },
                    ],
                }),
            ]}
        />
    )
}
