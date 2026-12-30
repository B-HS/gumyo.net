import { getTranslations } from 'next-intl/server'
import { TripNotFoundNotice } from '@features/trip/not-found/trip-not-found-notice'
import { NO_INDEX_ROBOTS } from '@shared/lib/seo/create-page-metadata'

export const generateMetadata = async () => {
    const t = await getTranslations('metadata.notFound')
    return { title: t('title'), robots: NO_INDEX_ROBOTS }
}

const NotFoundPage = () => (
    <main className='flex flex-1 flex-col'>
        <TripNotFoundNotice />
    </main>
)

export default NotFoundPage
