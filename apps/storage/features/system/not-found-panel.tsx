'use client'

import { useId } from 'react'
import Link from 'next/link'
import { Button } from '@sharpening/core/components/button'
import { useT } from '@shared/provider/i18n-provider'

const NotFoundPanel = () => {
    const { t } = useT()
    const headingId = useId()

    return (
        <main className='grid min-h-dvh place-items-center bg-background p-4 text-foreground'>
            <section aria-labelledby={headingId} className='w-full max-w-sm border border-border bg-card'>
                <div className='flex h-10 items-center gap-2 border-b border-border px-4'>
                    <span className='font-mono text-2xs text-muted-foreground tabular-nums'>404</span>
                    <h1 id={headingId} className='truncate text-sm font-semibold'>
                        {t.notFoundTitle}
                    </h1>
                </div>
                <div className='flex justify-end p-4'>
                    <Button asChild variant='outline' size='sm'>
                        <Link href='/'>{t.goHome}</Link>
                    </Button>
                </div>
            </section>
        </main>
    )
}

export { NotFoundPanel }
