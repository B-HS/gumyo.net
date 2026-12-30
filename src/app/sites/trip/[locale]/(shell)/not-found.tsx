import { getTranslations } from 'next-intl/server'
import { PageFrame } from '@features/app-shell/page-frame'
import { TripNotFoundNotice } from '@features/trip/not-found/trip-not-found-notice'
import { SITES } from '@shared/constants/site'
import { NO_INDEX_ROBOTS } from '@shared/lib/seo/create-page-metadata'

export const generateMetadata = async () => {
    const t = await getTranslations('metadata.notFound')
    return { title: t('title'), robots: NO_INDEX_ROBOTS }
}

const ShellNotFoundPage = () => (
    <PageFrame title={SITES.trip.name} titleTag='p'>
        <TripNotFoundNotice />
    </PageFrame>
)

export default ShellNotFoundPage
