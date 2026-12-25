import type { FC } from 'react'
import { useLocale, useTranslations } from 'next-intl'
import { getWebSiteReference } from '@features/iidx-rank/json-ld/website-reference'
import { createBreadcrumbNode, createCollectionPageNode } from '@shared/lib/seo/json-ld-nodes'
import { getLocalizedUrl } from '@shared/lib/seo/localized-url'
import { JsonLdScript } from '@shared/ui/json-ld-script'

export type CollectionJsonLdProps = {
    pathname: string
    title: string
    description: string
    items: readonly { name: string; pathname: string }[]
}

export const CollectionJsonLd: FC<CollectionJsonLdProps> = ({ pathname, title, description, items }) => {
    const t = useTranslations('navigation')
    const locale = useLocale()
    const website = getWebSiteReference(locale)
    const page = { name: title, url: getLocalizedUrl('iidx-rank', pathname, { locale }) }
    const listedPages = items.map((item) => ({ name: item.name, url: getLocalizedUrl('iidx-rank', item.pathname, { locale }) }))

    return (
        <JsonLdScript
            graph={[
                createCollectionPageNode({ ...page, website, description, inLanguage: locale, items: listedPages }),
                createBreadcrumbNode({ items: [{ name: t('home'), url: website.url }, page] }),
            ]}
        />
    )
}
