'use client'

import { useTranslations } from 'next-intl'
import type { MemoProperty, MemoRowSort } from '@entities/memo/database/database.schema'

/** Names what rows are sorted by. */
export const useSortName = (properties: readonly MemoProperty[]) => {
    const t = useTranslations('memo')

    return (sort: MemoRowSort) => {
        if (!('field' in sort)) return properties.find(({ id }) => id === sort.propertyId)?.name ?? t('conditionUnknown')
        if (sort.field === 'title') return properties.find(({ type }) => type === 'title')?.name ?? t('database.propertyType.title')
        return t(sort.field === 'createdAt' ? 'database.propertyType.created_time' : 'database.propertyType.edited_time')
    }
}
