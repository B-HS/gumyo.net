'use client'

import { ArrowUpRight } from 'lucide-react'
import { useTranslations } from 'next-intl'
import type { FC, MouseEvent, PropsWithChildren } from 'react'
import { cn } from '@sharpening/core/lib/cn'
import type { PublicTheme } from '@entities/memo/publication/publication.schema'
import { SITES } from '@shared/constants/site'
import { createPublicHref } from '@shared/memo/lib/public-address'

type PublicEmbedFrameProps = PropsWithChildren<{ slug: string; pageId: string | null; theme: PublicTheme }>

/** Stands around a memo inside of another site. Its links open in a tab of their own, because only this page may be shown there. */
export const PublicEmbedFrame: FC<PublicEmbedFrameProps> = ({ slug, pageId, theme, children }) => {
    const t = useTranslations('memo')
    const isThemeChosen = theme !== 'auto'

    const handleClick = ({ target }: MouseEvent) => {
        const link = target instanceof Element ? target.closest('a') : null
        if (link === null || (link.getAttribute('href') ?? '').startsWith('#')) return
        link.target = '_blank'
        link.rel = 'noopener'
    }

    return (
        <div
            data-slot='public-embed'
            {...(isThemeChosen ? { 'data-theme': theme, 'data-palette': 'neutral' } : {})}
            onClickCapture={handleClick}
            className={cn('memo-public flex min-h-dvh flex-col bg-background text-foreground', isThemeChosen && theme)}>
            <main className='flex flex-1 flex-col'>{children}</main>
            <footer className='flex h-8 shrink-0 items-stretch justify-end border-t border-border bg-card'>
                <a
                    href={createPublicHref(slug, pageId)}
                    className='flex items-center gap-1 px-3 text-2xs leading-none text-muted-foreground outline-none hover:text-foreground focus-visible:ring-1 focus-visible:ring-ring focus-visible:ring-inset'>
                    {t('publicOpenIn', { name: SITES.memo.name })}
                    <ArrowUpRight aria-hidden='true' className='size-3' />
                </a>
            </footer>
        </div>
    )
}
