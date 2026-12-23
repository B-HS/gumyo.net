import type { FC } from 'react'
import type { Locale } from '@shared/i18n/locale'
import { buildStructuredData } from '@shared/seo/structured-data'

type StructuredDataScriptProps = {
    locale: Locale
}

export const StructuredDataScript: FC<StructuredDataScriptProps> = ({ locale }) => {
    const json = JSON.stringify(buildStructuredData(locale)).replace(/</g, '\\u003c')

    return <script type='application/ld+json' dangerouslySetInnerHTML={{ __html: json }} />
}
