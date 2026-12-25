import type { PublicProfile } from '@entities/trip/profile/profile.type'
import { getSiteConfig } from '@shared/constants/site'
import type { Locale } from '@shared/i18n/locale'
import { createProfilePageNode } from '@shared/lib/seo/json-ld-nodes'
import { getLocalizedPath } from '@shared/lib/seo/localized-url'
import { isSafeLinkUrl } from '@shared/trip/lib/is-safe-link-url'

export const createProfileJsonLd = ({ name, username, bio, image, createdAt }: PublicProfile, url: string, locale: Locale) => [
    createProfilePageNode({
        url,
        website: { name: getSiteConfig('trip').name, url: new URL(getLocalizedPath('trip', '/', locale), url).toString() },
        dateCreated: createdAt,
        person: {
            name,
            ...(username ? { identifier: username } : {}),
            ...(bio ? { description: bio } : {}),
            ...(image && isSafeLinkUrl(image) ? { image } : {}),
        },
    }),
]
