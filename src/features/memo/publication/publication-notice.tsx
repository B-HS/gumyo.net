'use client'

import { Globe } from 'lucide-react'
import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import type { MemoPage } from '@entities/memo/page/page.schema'
import { hasEnded } from '@entities/memo/publication/publication'
import { usePublicationOf } from '@features/memo/publication/use-publication-of'
import { useToday } from '@shared/hooks/use-today'
import { fromDateOnly } from '@shared/lib/date-only'
import { createPublicHref } from '@shared/memo/lib/public-address'

/** Says above a memo that others can read it. */
export const PublicationNotice: FC<{ page: MemoPage }> = ({ page }) => {
    const t = useTranslations('memo')
    const publication = usePublicationOf(page)
    const today = fromDateOnly(useToday())

    if (publication === null || today === undefined) return null

    const isOwn = publication.pageId === page.id
    if (hasEnded(publication, today.getTime())) return isOwn ? <p className='text-2xs leading-4 text-muted-foreground'>{t('publishEnded')}</p> : null

    return (
        <p data-slot='publication-notice' className='flex min-w-0 items-center gap-1.5 text-2xs leading-4 text-muted-foreground print:hidden'>
            <Globe aria-hidden='true' className='size-3.5 shrink-0' />
            <span className='shrink-0'>{t(isOwn ? 'published' : 'publishedAbove')}</span>
            <a
                href={createPublicHref(publication.slug, isOwn ? null : page.id)}
                target='_blank'
                rel='noopener'
                className='truncate font-mono text-foreground underline underline-offset-2 focus-visible:outline-1 focus-visible:outline-ring'>
                {createPublicHref(publication.slug)}
            </a>
        </p>
    )
}
