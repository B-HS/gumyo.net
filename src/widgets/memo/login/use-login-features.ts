'use client'

import { useTranslations } from 'next-intl'

/** What the login pages say about the app. */
export const useLoginFeatures = () => {
    const t = useTranslations('memo')

    return {
        featureTitle: t('features'),
        features: [
            { title: t('featureFolderTitle'), description: t('featureFolderDescription') },
            { title: t('featureOfflineTitle'), description: t('featureOfflineDescription') },
            { title: t('featureDeviceTitle'), description: t('featureDeviceDescription') },
            { title: t('featureTrashTitle'), description: t('featureTrashDescription') },
        ],
    }
}
