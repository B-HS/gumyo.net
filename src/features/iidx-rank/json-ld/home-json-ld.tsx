import type { FC } from 'react'
import { useLocale, useTranslations } from 'next-intl'
import { getWebSiteReference } from '@features/iidx-rank/json-ld/website-reference'
import { createWebSiteNode } from '@shared/lib/seo/json-ld-nodes'
import { JsonLdScript } from '@shared/ui/json-ld-script'

export const HomeJsonLd: FC = () => {
    const t = useTranslations('app')
    const locale = useLocale()

    return <JsonLdScript graph={[createWebSiteNode({ ...getWebSiteReference(locale), description: t('description'), inLanguage: locale })]} />
}
