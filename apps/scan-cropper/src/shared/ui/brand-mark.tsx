'use client'

import type { FC, MouseEvent } from 'react'
import { useI18n } from '@shared/i18n/use-i18n'

type BrandMarkProps = {
    href: string
    onClick?: (event: MouseEvent<HTMLAnchorElement>) => void
}

export const BrandMark: FC<BrandMarkProps> = ({ href, onClick }) => {
    const { t } = useI18n()

    return (
        <a
            href={href}
            aria-label={t('brand.name')}
            onClick={onClick}
            className='flex min-w-0 items-center gap-2 text-left transition-opacity hover:opacity-70 focus-visible:outline focus-visible:outline-1 focus-visible:outline-offset-4 focus-visible:outline-signal'>
            <span className='grid size-6 shrink-0 place-items-center rounded-sm bg-foreground text-background'>
                <svg
                    viewBox='0 0 24 24'
                    aria-hidden='true'
                    className='size-3.5'
                    fill='none'
                    stroke='currentColor'
                    strokeWidth='1.9'
                    strokeLinecap='round'
                    strokeLinejoin='round'>
                    <path d='M4 9V5a1 1 0 0 1 1-1h4M15 4h4a1 1 0 0 1 1 1v4M20 15v4a1 1 0 0 1-1 1h-4M9 20H5a1 1 0 0 1-1-1v-4' />
                    <rect x='9' y='9' width='6' height='6' rx='1' />
                </svg>
            </span>
            <span className='max-w-[9rem] text-2xs leading-[1.15] font-semibold tracking-(--sp-tracking-eyebrow) text-foreground uppercase sm:max-w-none'>
                Photo Scanner <span className='text-signal'>&</span> Cropper
            </span>
            <span className='hidden text-3xs tracking-(--sp-tracking-eyebrow) text-muted-foreground uppercase md:inline'>{t('brand.tagline')}</span>
        </a>
    )
}
