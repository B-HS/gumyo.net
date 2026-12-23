'use client'

import Link from 'next/link'
import { Button } from '@sharpening/core/components/button'
import { Typography } from '@sharpening/core/components/typography'
import { useT } from '@shared/provider/i18n-provider'

const HeroSection = () => {
    const { t } = useT()

    return (
        <section className='flex min-h-[calc(100svh-var(--sp-dim-header-height-mobile))] flex-col items-center justify-center gap-6 bg-background px-6 py-16 text-center md:min-h-[calc(100svh-var(--sp-dim-header-height))]'>
            <p className='text-xs font-medium text-muted-foreground'>{t.heroTagline}</p>
            <Typography variant='display' className='max-w-2xl'>
                {t.heroTitle1}
                <br />
                <span className='text-muted-foreground'>{t.heroTitle2}</span>
            </Typography>
            <p className='max-w-md text-sm leading-relaxed text-muted-foreground'>{t.heroDescription}</p>
            <div className='flex w-full flex-col gap-2 sm:w-auto sm:flex-row'>
                <Button asChild size='lg'>
                    <Link href='/storage'>{t.heroCtaPrimary}</Link>
                </Button>
                <Button asChild variant='outline' size='lg'>
                    <Link href='/login'>{t.heroCtaSecondary}</Link>
                </Button>
            </div>
        </section>
    )
}

export { HeroSection }
