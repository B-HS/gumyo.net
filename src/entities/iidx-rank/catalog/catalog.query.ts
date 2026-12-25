'use client'

import { useSuspenseQuery } from '@tanstack/react-query'
import { useTranslations } from 'next-intl'
import { syncCatalog } from '@entities/iidx-rank/catalog/catalog.api'
import { catalogQueryOptions } from '@entities/iidx-rank/catalog/catalog.query-options'
import { useToastMutation } from '@shared/hooks/use-toast-mutation'
import { IIDX_QUERY_KEY } from '@shared/iidx-rank/query/query-key'

export const useCatalog = () => useSuspenseQuery(catalogQueryOptions())

export const useSyncCatalog = () => {
    const t = useTranslations('checker')

    return useToastMutation({
        mutationFn: () => syncCatalog(),
        successMessage: t('sourceSyncSuccess'),
        toErrorMessage: () => t('sourceSyncError'),
        invalidate: [IIDX_QUERY_KEY.CATALOG.ALL],
    })
}
