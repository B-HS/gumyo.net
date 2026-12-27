import { House, List } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { getTranslations } from 'next-intl/server'
import { Button } from '@sharpening/core/components/button'
import { PageFrame } from '@features/app-shell/page-frame'
import { SITES } from '@shared/constants/site'
import { Link } from '@shared/i18n/navigation'
import { NO_INDEX_ROBOTS } from '@shared/lib/seo/create-page-metadata'
import { HOME_PATH, TRIPS_PATH } from '@shared/trip/constants/route'
import { NotFoundNotice } from '@shared/ui/not-found-notice'

export const generateMetadata = async () => {
    const t = await getTranslations('metadata.notFound')
    return { title: t('title'), robots: NO_INDEX_ROBOTS }
}

const ShellNotFoundPage = () => {
    const t = useTranslations()

    return (
        <PageFrame title={SITES.trip.name} titleTag='p'>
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
        </PageFrame>
    )
}

export default ShellNotFoundPage
