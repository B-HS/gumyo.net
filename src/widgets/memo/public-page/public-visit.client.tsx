'use client'

import { type FC, useEffect } from 'react'
import { publicationApi } from '@entities/memo/publication/publication.api'

type PublicVisitProps = { slug: string; pageId: string | null }

/** Tells the hub that somebody has opened a published page, once. Nobody misses it when that does not arrive. */
export const PublicVisit: FC<PublicVisitProps> = ({ slug, pageId }) => {
    useEffect(() => {
        publicationApi.countVisit(slug, pageId).catch(() => undefined)
    }, [slug, pageId])

    return null
}
