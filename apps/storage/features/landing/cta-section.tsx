'use client'

import Link from 'next/link'
import { Button } from '@sharpening/core/components/button'
import { Typography } from '@sharpening/core/components/typography'
import { useT } from '@shared/provider/i18n-provider'

const CtaSection = () => {
    const { t } = useT()

    return (
        <section className='flex flex-col gap-4 border-t border-border bg-background px-6 py-10 md:flex-row md:items-center md:justify-between'>
            <div className='flex flex-col gap-1'>
                <Typography variant='h2'>{t.ctaTitle}</Typography>
                <p className='text-xs text-muted-foreground'>{t.ctaDescription}</p>
            </div>
            <Button asChild size='lg' className='w-full md:w-auto'>
                <Link href='/login'>{t.ctaButton}</Link>
            </Button>
        </section>
    )
}

export { CtaSection }
