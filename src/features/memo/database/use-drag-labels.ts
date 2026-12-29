'use client'

import { useTranslations } from 'next-intl'
import type { SortableRowsLabels } from '@features/sortable-rows/sortable-rows'

/** What screen readers say while a row is moved. */
export const useDragLabels = (): SortableRowsLabels => {
    const t = useTranslations('memo')
    return {
        instructions: t('database.dragHint'),
        pickedUp: (place) => t('database.dragPicked', place),
        moved: (place) => t('database.dragMoved', place),
        dropped: (place) => t('database.dragDropped', place),
        cancelled: (place) => t('database.dragCancelled', place),
    }
}
