'use client'

import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import { SortableRows as CommonSortableRows, type SortableRowsProps as CommonSortableRowsProps } from '@features/sortable-rows/sortable-rows'

export type SortableRowsProps = Omit<CommonSortableRowsProps, 'labels'>

export const SortableRows: FC<SortableRowsProps> = (props) => {
    const t = useTranslations('tripEditor.reorder')

    return (
        <CommonSortableRows
            {...props}
            labels={{
                instructions: t('instructions'),
                pickedUp: (place) => t('pickedUp', place),
                moved: (place) => t('moved', place),
                dropped: (place) => t('dropped', place),
                cancelled: (place) => t('cancelled', place),
            }}
        />
    )
}
