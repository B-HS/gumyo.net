import { getTranslations } from 'next-intl/server'
import { NO_INDEX_ROBOTS } from '@shared/lib/seo/create-page-metadata'
import { ChartNotFound } from '@widgets/rbms/charts/chart-not-found'

export const generateMetadata = async () => {
    const t = await getTranslations('browse.chart')
    return { title: t('notFoundTitle'), robots: NO_INDEX_ROBOTS }
}

export default ChartNotFound
