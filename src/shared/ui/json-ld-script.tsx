import type { FC } from 'react'
import { type JsonLdNode, serializeJsonLd } from '@shared/lib/seo/serialize-json-ld'

export type JsonLdScriptProps = { graph: readonly JsonLdNode[] }

export const JsonLdScript: FC<JsonLdScriptProps> = ({ graph }) => (
    <script type='application/ld+json' dangerouslySetInnerHTML={{ __html: serializeJsonLd(graph) }} />
)
