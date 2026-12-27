import { getTranslations } from 'next-intl/server'
import { NO_INDEX_ROBOTS } from '@shared/lib/seo/create-page-metadata'
import { ReplayNotFound } from '@widgets/rbms/replays/replay-not-found'

export const generateMetadata = async () => {
    const t = await getTranslations('browse.replay')
    return { title: t('notFoundTitle'), robots: NO_INDEX_ROBOTS }
}

export default ReplayNotFound
