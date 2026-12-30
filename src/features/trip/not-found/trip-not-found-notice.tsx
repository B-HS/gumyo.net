import { House, List } from 'lucide-react'
import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import { Button } from '@sharpening/core/components/button'
import { Link } from '@shared/i18n/navigation'
import { HOME_PATH, TRIPS_PATH } from '@shared/trip/constants/route'
import { NotFoundNotice } from '@shared/ui/not-found-notice'

export const TripNotFoundNotice: FC = () => {
    const t = useTranslations()

    return (
        <NotFoundNotice title={t('metadata.notFound.title')} description={t('metadata.notFound.description')}>
            <Button asChild>
                <Link href={HOME_PATH}>
                    <House aria-hidden='true' />
                    {t('metadata.notFound.goHome')}
                </Link>
            </Button>
            <Button asChild variant='outline'>
                <Link href={TRIPS_PATH}>
                    <List aria-hidden='true' />
                    {t('common.nav.trips')}
                </Link>
            </Button>
        </NotFoundNotice>
    )
}
