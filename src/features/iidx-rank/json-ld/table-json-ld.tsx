import type { FC } from 'react'
import { useLocale, useTranslations } from 'next-intl'
import { getWebSiteReference } from '@features/iidx-rank/json-ld/website-reference'
import { createBreadcrumbNode, createWebPageNode } from '@shared/lib/seo/json-ld-nodes'
import { getLocalizedUrl } from '@shared/lib/seo/localized-url'
import { JsonLdScript } from '@shared/ui/json-ld-script'

const TABLE_PATHNAME = '/table'

export const TableJsonLd: FC = () => {
    const t = useTranslations()
    const locale = useLocale()
    const website = getWebSiteReference(locale)
    const page = { name: t('navigation.checker'), url: getLocalizedUrl('iidx-rank', TABLE_PATHNAME, { locale }) }

    return (
        <JsonLdScript
            graph={[
                createWebPageNode({ ...page, website, description: t('checker.description'), inLanguage: locale }),
                createBreadcrumbNode({ items: [{ name: t('navigation.home'), url: website.url }, page] }),
            ]}
        />
    )
}
