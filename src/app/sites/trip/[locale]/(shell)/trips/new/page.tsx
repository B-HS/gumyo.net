import { getLocale, getTranslations } from 'next-intl/server'
import { requireUser } from '@entities/trip/auth/session.server'
import { createPageMetadata, NO_INDEX_ROBOTS } from '@shared/lib/seo/create-page-metadata'
import { NEW_TRIP_PATH } from '@shared/trip/constants/route'
import { TripCreateWidget } from '@widgets/trip/trip-create/trip-create-widget'

export const generateMetadata = async () => {
    const t = await getTranslations('metadata.tripNew')
    return createPageMetadata('trip', {
        locale: await getLocale(),
        path: NEW_TRIP_PATH,
        title: t('title'),
        description: t('description'),
        robots: NO_INDEX_ROBOTS,
    })
}

const NewTripPage = async () => {
    await requireUser()

    return <TripCreateWidget />
}

export default NewTripPage
