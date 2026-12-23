import { useTranslations } from 'next-intl'
import { Link } from '@/i18n/navigation'
import { NOT_FOUND_COPY } from '@/shared/constant/marketing'
import { Button } from '@sharpening/core/components/button'
import { TripGlobeLazy } from '@/shared/ui/three/trip-globe-lazy'

const NotFoundPage = () => {
    const t = useTranslations('metadata.notFound')

    return (
        <div className='surface-public flex flex-1 flex-col bg-background'>
            <div className='flex flex-1 flex-col items-center justify-center gap-8 px-6 py-16 text-center'>
                <TripGlobeLazy className='w-full max-w-md' routes={NOT_FOUND_COPY.globeRoutes} variant='panel' />
                <div className='flex max-w-md flex-col gap-2'>
                    <span className='text-2xs font-medium text-muted-foreground'>{t('eyebrow')}</span>
                    <h1 className='text-xl font-semibold tracking-tight text-balance'>{t('title')}</h1>
                    <p className='text-sm leading-relaxed text-muted-foreground'>{t('description')}</p>
                </div>
                <div className='flex flex-wrap justify-center gap-2'>
                    <Button asChild>
                        <Link href={NOT_FOUND_COPY.primaryAction.href}>{t('goHome')}</Link>
                    </Button>
                    <Button variant='outline' asChild>
                        <Link href={NOT_FOUND_COPY.secondaryAction.href}>{t('myTrips')}</Link>
                    </Button>
                </div>
            </div>
        </div>
    )
}

export default NotFoundPage
