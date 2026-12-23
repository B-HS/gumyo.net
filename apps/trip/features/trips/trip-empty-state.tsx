'use client'

import { PlusIcon, SparklesIcon } from 'lucide-react'
import { Link } from '@/i18n/navigation'
import { useTranslations } from 'next-intl'
import type { ComponentProps, FC } from 'react'
import { Button } from '@sharpening/core/components/button'
import { TripGlobeLazy } from '@/shared/ui/three/trip-globe-lazy'

const SAMPLE_ROUTES = [{ from: 'ICN', to: 'KIX' }]

type TripEmptyStateProps = {
    newTripHref: ComponentProps<typeof Link>['href']
    isSamplePending: boolean
    onCreateSample: () => void
}

export const TripEmptyState: FC<TripEmptyStateProps> = ({ newTripHref, isSamplePending, onCreateSample }) => {
    const t = useTranslations('trips.empty')
    return (
        <section className='flex flex-col items-center gap-6 bg-card px-3 py-8 text-center'>
            <TripGlobeLazy className='max-w-md' routes={SAMPLE_ROUTES} variant='panel' interactive={false} />
            <div className='flex flex-col gap-1.5'>
                <h2 className='text-sm font-semibold'>{t('title')}</h2>
                <p className='text-xs text-muted-foreground'>{t('description')}</p>
            </div>
            <div className='flex flex-wrap justify-center gap-2'>
                <Button asChild>
                    <Link href={newTripHref}>
                        <PlusIcon aria-hidden />
                        {t('newTrip')}
                    </Link>
                </Button>
                <Button variant='outline' disabled={isSamplePending} onClick={onCreateSample}>
                    <SparklesIcon aria-hidden />
                    {isSamplePending ? t('creating') : t('template')}
                </Button>
            </div>
        </section>
    )
}
