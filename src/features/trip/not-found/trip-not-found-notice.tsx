import { List } from 'lucide-react'
import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import { Button } from '@sharpening/core/components/button'
import { Link } from '@shared/i18n/navigation'
import { HOME_PATH, TRIPS_PATH } from '@shared/trip/constants/route'
import { HomeButton } from '@shared/ui/home-button'
import { NotFoundNotice } from '@shared/ui/not-found-notice'

export const TripNotFoundNotice: FC = () => {
    const t = useTranslations()

    return (
        <NotFoundNotice title={t('metadata.notFound.title')} description={t('metadata.notFound.description')}>
            <HomeButton href={HOME_PATH} label={t('metadata.notFound.goHome')} linkComponent={Link} />
            <Button asChild variant='outline'>
                <Link href={TRIPS_PATH}>
                    <List aria-hidden='true' />
                    {t('common.nav.trips')}
                </Link>
            </Button>
        </NotFoundNotice>
    )
}
